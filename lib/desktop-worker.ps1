$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$statusPath = Join-Path $cfg.root 'status.json'
$cache = Join-Path $cfg.root 'installers'
$backup = Join-Path $cfg.root ('backup-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + $PID)
$publisher = 'SERIALNUMBER=91330105MACPN4X08Y'

function Set-State($status, $message) {
    $state = @{ status = $status; message = $message; at = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }
    if ($status -notin @('done', 'failed')) { $state.worker = $PID }
    $tmp = "$statusPath.$PID"
    [IO.File]::WriteAllText($tmp, ($state | ConvertTo-Json -Compress))
    for ($i = 0; $i -lt 10; $i++) {
        try {
            if ([IO.File]::Exists($statusPath)) { [IO.File]::Replace($tmp, $statusPath, [NullString]::Value) }
            else { [IO.File]::Move($tmp, $statusPath) }
            return
        } catch [IO.IOException] {
            if ($i -eq 9) { throw }
            Start-Sleep -Milliseconds 100
        }
    }
}

function Assert-Signed($path) {
    $sig = Get-AuthenticodeSignature -LiteralPath $path
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notlike "*$publisher*") {
        throw "Invalid DeepSeek Authenticode signature: $path ($($sig.Status))"
    }
}

function Assert-Installer($path, $version) {
    Assert-Signed $path
    if ((Get-Item -LiteralPath $path).VersionInfo.ProductVersion -cne $version) {
        throw "Installer version does not match $version"
    }
}

function Get-Installer($version, [bool]$offline) {
    $name = "deepseek-harness-$version-win-x64.exe"
    $path = Join-Path $cache $name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        if ($offline) { throw "Missing cached installer: $version" }
        $tmp = Join-Path $cache ("download-$PID.exe")
        try {
            $base = 'https://download.deepseek.com/dsh-desk/bin/win-x64'
            try {
                Invoke-WebRequest -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 600 -Uri "$base/stable/$name" -OutFile $tmp
            } catch {
                $response = $_.Exception.Response
                if ($null -eq $response -or [int]$response.StatusCode -ne 404) { throw }
                Invoke-WebRequest -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 600 -Uri "$base/develop/$name" -OutFile $tmp
            }
            Assert-Installer $tmp $version
            [IO.File]::Move($tmp, $path)
        } finally {
            if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force }
        }
    }
    Assert-Installer $path $version
    return $path
}

# Read the bundled core version independently of PE FileVersion (which drops rc suffixes).
function Get-InstalledVersion {
    $resources = Join-Path $cfg.install 'resources'
    $layout = if (Test-Path -LiteralPath (Join-Path $resources 'app.asar')) { 'app.asar' } else { 'app' }
    $env:DSH_VERSIONS_MANIFEST = Join-Path (Join-Path $resources $layout) 'dsh\node_modules\@deepseek-ai\dsh\package.json'
    $env:ELECTRON_RUN_AS_NODE = '1'
    try {
        $version = & $cfg.executable '-p' "JSON.parse(require('node:fs').readFileSync(process.env.DSH_VERSIONS_MANIFEST,'utf8')).version" | Out-String
        if ($LASTEXITCODE -ne 0) { throw 'Could not read the bundled DSH manifest' }
        return $version.Trim()
    } finally {
        $env:DSH_VERSIONS_MANIFEST = $null
        $env:ELECTRON_RUN_AS_NODE = $null
    }
}

function Test-AppRunning {
    return [bool](Get-CimInstance Win32_Process -Filter "Name = 'DeepSeek Harness.exe'" | Where-Object { $_.ExecutablePath -eq $cfg.executable })
}

function Wait-ForExit {
    $deadline = (Get-Date).AddMinutes(10)
    while (Test-AppRunning) {
        if ((Get-Date) -gt $deadline) { throw 'Timed out waiting for a full Desktop exit' }
        Start-Sleep -Seconds 1
    }
}

function Copy-Backup($source, $name) {
    if (-not (Test-Path -LiteralPath $source -PathType Container)) { return }
    $destination = Join-Path $backup $name
    & (Join-Path $env:SystemRoot 'System32\robocopy.exe') $source $destination /E /SL /SJ /R:1 /W:1 /NP `
        ("/UNILOG+:" + (Join-Path $backup 'copy.log')) | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Backup failed ($LASTEXITCODE): $source" }
}

function Assert-SeparatePaths {
    $comparison = [StringComparison]::OrdinalIgnoreCase
    $install = [IO.Path]::GetFullPath($cfg.install).TrimEnd('\') + '\'
    foreach ($source in @($cfg.dshHome, $cfg.dataHome, $cfg.userData)) {
        $data = [IO.Path]::GetFullPath($source).TrimEnd('\') + '\'
        if ($data.StartsWith($install, $comparison) -or $install.StartsWith($data, $comparison)) {
            throw "Desktop installation and data directories overlap: $source"
        }
        if (($cfg.root + '\').StartsWith($data, $comparison)) { throw "Backup destination is inside $source" }
    }
    if (($cfg.root + '\').StartsWith($install, $comparison)) { throw 'Backup destination is inside the Desktop installation' }
}

function Invoke-Installer($path, $version) {
    if (Test-AppRunning) { throw 'Desktop reopened before the installer could start' }
    Assert-Installer $path $version
    # NSIS requires /D= last and unquoted, including paths containing spaces.
    $setup = Start-Process -FilePath $path -ArgumentList ('/S /D=' + $cfg.install) -PassThru -Wait
    if ($setup.ExitCode -ne 0) { throw "Installer $version returned $($setup.ExitCode)" }
    Assert-Signed $cfg.executable
    if ((Get-InstalledVersion) -cne $version) { throw "Bundled DSH version does not match $version after installation" }
}

function Start-Desktop {
    $env:ELECTRON_RUN_AS_NODE = $null
    $env:DSH_DESKTOP_NODE_EXECUTABLE = $null
    $env:DSH_HOME = $cfg.dshHome
    $null = Start-Process -FilePath $cfg.executable
}

try {
    $lock = [IO.File]::Open((Join-Path $cfg.root 'operation.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
} catch [IO.IOException] {
    Unregister-ScheduledTask -TaskName $cfg.taskName -Confirm:$false -ErrorAction SilentlyContinue
    exit 1
}

$attempted = $false
try {
    Set-State 'starting' '[Desktop] Preparing signed installers and checking the current application...'
    Assert-Signed $cfg.executable
    if ((Get-InstalledVersion) -cne $cfg.from) { throw 'The running and installed DSH versions differ' }
    if ($cfg.operation -ne 'restart') {
        Assert-SeparatePaths
        $null = New-Item -ItemType Directory -Path $cache -Force
        $targetInstaller = Get-Installer $cfg.target ($cfg.operation -eq 'restore')
        $previousInstaller = Get-Installer $cfg.from ($cfg.operation -eq 'restore')
    }
    Set-State 'stopped' $cfg.quitMessage
    Wait-ForExit
    if ($cfg.operation -eq 'restart') {
        Start-Desktop
        Set-State 'done' '[Desktop] Restart requested.'
    } else {
        Set-State 'installing' "[Desktop] Creating backups in $backup"
        $null = New-Item -ItemType Directory -Path $backup
        Copy-Backup $cfg.install 'installation'
        Copy-Backup $cfg.dshHome 'dsh-home'
        if ($cfg.dataHome -ne $cfg.dshHome) { Copy-Backup $cfg.dataHome 'plugin-data-home' }
        Copy-Backup $cfg.userData 'desktop-user-data'
        if (Test-AppRunning) { throw 'Desktop reopened during backup; installation cancelled' }
        if ((Get-InstalledVersion) -cne $cfg.from) { throw 'Desktop changed during backup; installation cancelled' }
        $attempted = $true
        Invoke-Installer $targetInstaller $cfg.target
        Start-Desktop
        $entry = @{ at = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); from = $cfg.from; to = $cfg.target; result = 'success' }
        try {
            $null = New-Item -ItemType Directory -Force -Path (Split-Path -Parent $cfg.historyFile)
            [IO.File]::AppendAllText($cfg.historyFile, (($entry | ConvertTo-Json -Compress) + "`n"))
        } catch { }
        Set-State 'done' "[Desktop] Verified $($cfg.target) on disk and requested launch. Backup: $backup"
    }
} catch {
    $message = $_.Exception.Message
    Add-Content -LiteralPath (Join-Path $cfg.root 'worker.log') -Value $_.ToString() -Encoding UTF8 -ErrorAction SilentlyContinue
    if ($attempted) {
        try {
            Set-State 'rollback' "[Desktop] Installer failed; checking the previous installation. Backup: $backup"
            $originalIntact = $false
            try { Assert-Signed $cfg.executable; $originalIntact = (Get-InstalledVersion) -ceq $cfg.from } catch { }
            if (-not $originalIntact) { Invoke-Installer $previousInstaller $cfg.from }
            if (-not (Test-AppRunning)) { Start-Desktop }
            $message += ' Previous version is on disk and launch was requested.'
        } catch { $message += ' Recovery failed: ' + $_.Exception.Message }
        $message += " Backup: $backup"
    }
    Set-State 'failed' "[Desktop] $message"
} finally {
    $lock.Dispose()
    Unregister-ScheduledTask -TaskName $cfg.taskName -Confirm:$false -ErrorAction SilentlyContinue
}
