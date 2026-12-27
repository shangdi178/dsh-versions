/**
 * dsh-versions — dsh 主程序版本管理（宿主端）。
 *
 * 环回 HTTP 路由（前缀 /dsh-versions）：
 *   GET  /dsh-versions/state           dsh 主程序版本 + 平台/引擎支持状态
 *   GET  /dsh-versions/releases        dsh 全部已发布版本 + 渠道（dist-tags + 发布时间）
 *   GET  /dsh-versions/upgrade-status  当前升级任务状态（文件态，可断连恢复）
 *   GET  /dsh-versions/history         本地升级历史
 *   GET  /dsh-versions/snapshots       本地版本快照清单（秒级回滚用）
 *   POST /dsh-versions/upgrade         安装指定版本（升级/降级/重装，升级前自动快照 + 失败自动回滚）
 *   POST /dsh-versions/restore         从快照恢复指定版本（免 npm、免网络）
 *   POST /dsh-versions/relaunch        手动重启 dsh web 服务
 *   GET  /dsh-versions/plugin-align?target=   插件对齐预演：算出哪些插件在目标 dsh 下会坏、该升到哪版
 *   POST /dsh-versions/plugin-align    执行插件对齐（改写 profile → pnpm install → 失败自动还原）
 *
 * npm 全局安装引擎：生成 PowerShell 脚本经 schtasks 脱离服务进程树执行——
 * npm 安装指定版本（npmjs → npmmirror 双源，仍失败停服重试一轮），
 * 以磁盘 package.json 版本为准校验，失败则 robocopy 恢复备份（备份无效绝不删目录），
 * 最后停服拉起新版本生效。升级前还会做版本键控的本地快照，支持任意历史版本秒级回滚。
 * 官方桌面版交给 Windows 安装器。路由仅允许本机访问。
 */
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, statSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, delimiter, dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { request as httpsRequest } from 'node:https'
import { execFile } from 'node:child_process'
import { compareVersions, parseVersion } from './compare.js'
import {
	defaultSnapshotsDir,
	listSnapshots,
	removeSnapshot,
	restoreSnapshot,
} from './snapshot.js'
import { applyShim as applyShimById, listShims, removeShim as removeShimById, reconcileShims } from './shim.js'
import { checkCompat } from './compat.js'
import { alignPlugins } from './plugin-align.js'
import { DESKTOP_UNSUPPORTED, desktopRuntime, desktopSnapshots, desktopState, launchDesktopOperation } from './desktop.js'
import { buildAgentTools } from './agent-tools.js'
import { RepairQueue, autoRepairTasksFromAlignReport } from './repair-queue.js'

/** Cordis 插件元信息。 */
export const name = 'dsh-versions'
export const inject = ['webServer', 'loader', 'tools']

const ROUTE_PREFIX = '/dsh-versions'
const FRAMEWORK_PKG = '@deepseek-ai/dsh'
/** 升级/重启引擎依赖 Windows 工具（robocopy/schtasks/powershell 5.1），其他平台仅提供只读能力。 */
const ENGINE_PLATFORMS = ['win32']
const isEnginePlatform = (platform = process.platform) => ENGINE_PLATFORMS.includes(platform)
const ENGINE_PLATFORM_NOTE = '升级/重启引擎当前仅支持 Windows（依赖 robocopy / schtasks / Windows PowerShell 5.1）；版本查看与更新检查在所有平台可用。'
const REGISTRY = 'https://registry.npmjs.org'
const REGISTRY_MIRROR = 'https://registry.npmmirror.com'
const OWN_PKG = join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json')
/** 插件自身版本（/state 与诊断展示）；读取失败不致命。 */
let PLUGIN_VERSION = null
try { PLUGIN_VERSION = JSON.parse(readFileSync(OWN_PKG, 'utf8')).version ?? null } catch {}
const UA = `dsh-versions/${PLUGIN_VERSION ?? '0.0'} (local dsh web instance)`
const RELEASES_TTL = 10 * 60_000
const UPDATES_TIMEOUT = 8_000
const UPGRADE_DEADLINE_MIN = 15
const STATE_STALE_MS = 15 * 60_000
/** 插件对齐报告：升级脚本在「安装完成 → 重启」之间跑对齐，结果写这里供 UI 展示。 */
const PLUGIN_ALIGN_TIMEOUT_MIN = 20

const dshHome = () => process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')
const dataDir = () => join(dshHome(), 'dsh-versions')
const stateFile = () => join(dataDir(), 'upgrade-state.txt')
const historyFile = () => join(dataDir(), 'history.jsonl')
const backupRoot = () => join(dataDir(), 'backups')
/** 快照根目录：随 DSH_HOME 走（便携部署时状态目录整体可迁移）。 */
const snapshotsDir = () => join(dataDir(), 'snapshots')
const pluginAlignFile = () => join(dataDir(), 'plugin-align.json')
const SNAPSHOT_KEEP = 5

/**
 * 当前运行的 profile 名。
 *
 * 优先环境变量（dsh 启动器会带上）；否则从插件自身安装路径反推：
 * `~/.dsh/profiles/<name>/node_modules/dsh-versions/...` 或
 * `~/.dsh/profiles/<name>/node_modules/...`（link 安装）。
 * 反推失败时退回 'web'——本机实际只有 web profile 在跑。
 */
function activeProfile() {
	const fromEnv = process.env.DSH_PROFILE?.trim()
	if (fromEnv) return fromEnv
	try {
		const parts = fileURLToPath(import.meta.url).split(/[\\/]/u)
		const idx = parts.lastIndexOf('profiles')
		if (idx !== -1 && idx + 1 < parts.length) return parts[idx + 1]
	} catch {}
	return 'web'
}

/**
 * 读最近一次插件对齐报告（升级脚本与 CLI 都会写这个文件）。
 *
 * 只回传「给界面看」的字段：报告里的 `plugins` 带 registry 原始元数据，
 * 直接塞进 state 接口会把体积顶爆；这里映射成与 `plugins` 同形的精简项。
 */
function readPluginAlignReport() {
	try {
		const raw = JSON.parse(readFileSync(pluginAlignFile(), 'utf8'))
		if (raw === null || typeof raw !== 'object') return null
		const plans = Array.isArray(raw.plugins) ? raw.plugins : []
		return {
			ok: raw.ok !== false,
			at: typeof raw.at === 'number' ? raw.at : null,
			target: typeof raw.target === 'string' ? raw.target : null,
			profile: typeof raw.profile === 'string' ? raw.profile : null,
			applied: raw.applied === true,
			error: typeof raw.error === 'string' ? raw.error : null,
			plugins: plans.map((p) => ({
				name: p?.name ?? '',
				current: p?.current ?? null,
				candidate: p?.candidate ?? null,
				action: p?.action ?? 'keep',
				reason: p?.reason ?? null,
			})),
		}
	} catch {
		return null
	}
}

// ---------------------------------------------------------------------------
// 通用小件
// ---------------------------------------------------------------------------

/** 定位 dsh 主程序：优先宿主 baseUrl 解析，失败回退插件自身目录。 */
function resolveFramework(baseUrl) {
	const desktop = desktopRuntime()
	if (desktop?.runtimeDir) {
		const pkgPath = join(desktop.runtimeDir, 'node_modules', FRAMEWORK_PKG, 'package.json')
		try { return frameworkManifest(pkgPath) } catch { return null }
	}
	for (const base of [baseUrl, OWN_PKG]) {
		if (!base) continue
		try {
			const require = createRequire(base)
			return frameworkManifest(require.resolve(`${FRAMEWORK_PKG}/package.json`))
		} catch {}
	}
	return null
}

function frameworkManifest(pkgPath) {
	const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
	const dshDir = dirname(pkgPath)
	return { pkgPath, dshDir, binPath: join(dshDir, 'lib', 'bin.js'), version: pkg.version ?? null }
}

const npmEntry = (directory) => join(directory, 'node_modules', 'npm', 'bin', 'npm-cli.js')

function pathDirectories() {
	return (process.env.PATH ?? '').split(delimiter).map((dir) => dir.replace(/^"|"$/gu, '')).filter(isAbsolute)
}

function runProbe(file, args) {
	return new Promise((resolveProbe) => {
		execFile(file, args, { windowsHide: true, timeout: 10_000 }, (error, stdout) => {
			resolveProbe(error ? { error: String(error.code ?? error.message) } : { output: stdout.trim() })
		})
	})
}

async function desktopDiagnostics(ctx, desktop) {
	const path = pathDirectories()
	const directories = process.platform === 'win32' && process.env.ProgramFiles
		? [...path, join(process.env.ProgramFiles, 'nodejs')] : path
	const nodeName = process.platform === 'win32' ? 'node.exe' : 'node'
	const systemNode = directories.map((dir) => join(dir, nodeName)).find((node) => node !== process.execPath && existsSync(node))
	const systemNpm = systemNode && [npmEntry(dirname(systemNode)), ...directories.map(npmEntry)].find(existsSync)
	const [node, npm] = await Promise.all([
		systemNode ? runProbe(systemNode, ['--version']) : null,
		systemNode && systemNpm ? runProbe(systemNode, [systemNpm, '--version']) : null,
	])
	const legacyNpmCliJs = npmEntry(dirname(process.execPath))
	return {
		plugin: { path: OWN_PKG, version: JSON.parse(readFileSync(OWN_PKG, 'utf8')).version },
		process: { execPath: process.execPath, cwd: process.cwd(), PATH: process.env.PATH ?? null,
			versions: { electron: process.versions.electron ?? null, node: process.versions.node }, resourcesPath: process.resourcesPath ?? null },
		desktop, framework: resolveFramework(ctx.baseUrl),
		legacyNpmCliJs, legacyNpmCliExists: existsSync(legacyNpmCliJs),
		systemNode: systemNode ?? null, node, systemNpmCliJs: systemNpm ?? null, npm,
		snapshotsDir: snapshotsDir(),
	}
}

function fetchJsonUrl(url, timeoutMs = UPDATES_TIMEOUT) {
	return new Promise((resolve, reject) => {
		const req = httpsRequest(url, {
			method: 'GET',
			headers: { 'user-agent': UA, accept: 'application/json' },
			timeout: timeoutMs,
		}, (res) => {
			const chunks = []
			res.on('data', (chunk) => chunks.push(chunk))
			res.on('end', () => {
				try {
					resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
				} catch {
					reject(new Error('registry 返回不是 JSON'))
				}
			})
		})
		req.on('error', reject)
		req.on('timeout', () => req.destroy(new Error('registry 查询超时')))
		req.end()
	})
}

// ---------------------------------------------------------------------------
// dsh 版本发布数据（渠道 + 全量版本）
// ---------------------------------------------------------------------------

let releasesCache = null
async function fetchReleases(force = false) {
	if (!force && releasesCache !== null && Date.now() - releasesCache.at < RELEASES_TTL) return releasesCache
	let doc = null
	let lastError = null
	for (const base of [REGISTRY, REGISTRY_MIRROR]) {
		try {
			doc = await fetchJsonUrl(`${base}/${FRAMEWORK_PKG.replace('/', '%2F')}`, UPDATES_TIMEOUT)
			break
		} catch (error) {
			lastError = error
		}
	}
	if (doc === null) throw lastError ?? new Error('registry 不可达')
	const distTags = doc['dist-tags'] ?? {}
	const time = doc['time'] ?? {}
	const channels = ['latest', 'next', 'alpha']
	const releases = Object.keys(doc.versions ?? {})
		.filter((v) => typeof time[v] === 'string' && v !== 'created' && v !== 'modified')
		.map((v) => ({
			version: v,
			date: time[v],
			channels: channels.filter((c) => distTags[c] === v),
		}))
	releases.sort((a, b) => {
		const c = compareVersions(b.version, a.version)
		return c ?? String(b.date).localeCompare(String(a.date))
	})
	releasesCache = { at: Date.now(), distTags, releases }
	return releasesCache
}

/**
 * 根据 dist-tags 与当前运行版本计算更新状态。
 * 纯函数，导出给单测；任一版本缺失或不可解析时一律按「无更新」处理，避免误报。
 */
function releaseSummary(distTags, current) {
	const latest = typeof distTags?.latest === 'string' ? distTags.latest : null
	const cmp = latest !== null && typeof current === 'string' ? compareVersions(latest, current) : null
	return { latest, updateAvailable: cmp !== null && cmp > 0, aheadOfLatest: cmp !== null && cmp < 0 }
}

// ---------------------------------------------------------------------------
// 升级引擎
// ---------------------------------------------------------------------------

/**
 * PowerShell 双引号字符串字面量。
 *
 * 不用 JSON.stringify：它按 JSON 规则转义，而 PowerShell 规则不同——
 * 反斜杠在 PS 里是普通字符；双引号串里 ` 是转义符、$ 触发变量展开，
 * 路径含这两个字符会静默改变语义（JSON 也不会处理它们）。
 */
const ps = (s) => '"' + String(s)
	.replace(/[`$"]/gu, (c) => (c === '"' ? '""' : '`' + c))
	.replace(/\r/gu, '`r')
	.replace(/\n/gu, '`n')
	.replace(/\t/gu, '`t')
	+ '"'
/** PowerShell 单引号字符串字面量（内容中的单引号按 PS 规则加倍转义）。 */
const psq = (s) => "'" + String(s).replace(/'/gu, "''") + "'"
/** Start-Process -ArgumentList 元素：路径含空格时参数值自带引号，PS 5.1 才不会拆断。 */
const psArg = (s) => `'"` + String(s).replace(/'/gu, "''") + `"'`

/**
 * 升级与重启脚本共用的端口/进程工具。
 *
 * 安全要点：Stop-Listener 只停止「确实是 dsh 的 node 进程」的监听者；
 * 端口被其他程序占用时返回 -1 拒绝停止，避免误杀。Test-DshUp 同样先校验
 * 进程身份再做 HTTP 探活，避免把别的服务的 200 当成 dsh 启动成功。
 */
function portToolLines() {
	return [
		'function Get-ListenerPid($port) {',
		'  $c = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue',
		'  if ($c) { return ($c | Select-Object -First 1).OwningProcess }',
		'  try {',
		`    $needle = [regex]::Escape(':' + $port) + '\\s*$'`,
		'    foreach ($line in (netstat -ano -n)) {',
		`      if ($line -notmatch '\\sLISTENING\\s') { continue }`,
		`      $parts = @(($line -split '\\s+') | Where-Object { $_ -ne '' })`,
		'      if ($parts.Length -lt 5) { continue }',
		'      if ($parts[1] -match $needle) { return [int]$parts[-1] }',
		'    }',
		'  } catch {}',
		'  return $null',
		'}',
		'function Test-DshProcess($procId) {',
		'  try {',
		`    $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $procId) -ErrorAction Stop`,
		'    if (-not $p) { return $false }',
		`    return ($p.Name -match '^node(\\.exe)?$' -and $p.CommandLine -match '@deepseek-ai[\\\\/]dsh' -and $p.CommandLine -match 'bin\\.js')`,
		'  } catch { return $false }',
		'}',
		'function Stop-Listener($port) {',
		'  $lp = Get-ListenerPid $port',
		'  if (-not $lp) { return $null }',
		'  if (-not (Test-DshProcess $lp)) { return -1 }',
		'  try { Stop-Process -Id $lp -Force -ErrorAction SilentlyContinue; Start-Sleep -Seconds 2 } catch {}',
		'  return $lp',
		'}',
		'function Test-Port($port) {',
		'  try {',
		"    $r = Invoke-WebRequest -Uri ('http://127.0.0.1:' + $port) -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop",
		'    if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { return $true }',
		'  } catch {',
		'    $resp = $_.Exception.Response',
		'    if ($resp -and [int]$resp.StatusCode -ge 200 -and [int]$resp.StatusCode -lt 500) { return $true }',
		'  }',
		'  return $false',
		'}',
		'function Test-DshUp($port) {',
		'  $lp = Get-ListenerPid $port',
		'  if (-not $lp) { return $false }',
		'  if (-not (Test-DshProcess $lp)) { return $false }',
		'  return (Test-Port $port)',
		'}',
	]
}

function readUpgradeState() {
	try {
		const raw = readFileSync(stateFile(), 'utf8').replace(/^\uFEFF/u, '')
		const idx = raw.indexOf('|')
		if (idx === -1) return null
		const status = raw.slice(0, idx)
		const message = raw.slice(idx + 1)
		const at = statSync(stateFile()).mtimeMs
		const terminal = status === 'done' || status === 'failed'
		const stale = !terminal && Date.now() - at > STATE_STALE_MS
		return { status, message, at, terminal, stale }
	} catch {
		return null
	}
}

function readHistory() {
	try {
		return readFileSync(historyFile(), 'utf8')
			.split(/\r?\n/u)
			.filter((line) => line.trim() !== '')
			.map((line) => {
				try { return JSON.parse(line) } catch { return null }
			})
			.filter(Boolean)
			.reverse()
	} catch {
		return []
	}
}

/** 是否有升级任务在跑（非终态且未超时）：垫片/快照变更与升级互斥。 */
function upgradeBusy() {
	const st = readUpgradeState()
	return st !== null && !st.terminal && !st.stale
}

async function readBody(req, maxBytes = 64 * 1024) {
	const chunks = []
	let total = 0
	for await (const chunk of req) {
		total += chunk.length
		if (total > maxBytes) throw new Error('请求体过大')
		chunks.push(chunk)
	}
	if (chunks.length === 0) return {}
	try {
		return JSON.parse(Buffer.concat(chunks).toString('utf8'))
	} catch {
		throw new Error('请求体不是合法 JSON')
	}
}

/**
 * 生成升级 PowerShell 脚本（0.10.0 起：隔离暂存安装 + 停服原子切换 + 零拷贝快照/回滚）。
 *
 * 流程：
 * 1. 旧服务在线时把目标版本 npm install 到隔离 prefix（`--prefix <stage>`），
 *    不写入正在运行的 dsh 安装目录：不会 EBUSY、失败也不影响旧服务；npmjs 失败再试 npmmirror。
 * 2. 校验暂存包 package.json / lib/bin.js 后停服；旧安装目录直接「移动」成版本快照或回滚备份
 *    （同卷 rename，零拷贝，不再先花两分钟复制两份 653MB）。
 * 3. 新包移入原位 → 垫片 → 插件对齐 → 启动新服务；启动失败把快照/备份移回即可回滚。
 */
function buildUpgradeScript(p) {
	const backupDir = p.backupDir ?? dirname(p.rollbackDir)
	const snapshotsDir = p.snapshotsDir ?? ''
	const snapshotCliJs = p.snapshotCliJs ?? ''
	const snapshotKeep = p.snapshotKeep ?? 5
	const npmPrefix = p.npmPrefix ?? dirname(dirname(dirname(p.dshDir)))
	const stagingRoot = join(npmPrefix, '.dsh-upgrade-staging')
	const L = [
		`$state = ${ps(p.stateFile)}`,
		`$log = ${ps(p.logFile)}`,
		`$hist = ${ps(p.historyFile)}`,
		`$dshDir = ${ps(p.dshDir)}`,
		`$binPath = ${ps(p.binPath)}`,
		`$rollbackDir = ${ps(p.rollbackDir)}`,
		`$backupDir = ${ps(backupDir)}`,
		`$snapshotsDir = ${ps(snapshotsDir)}`,
		`$stageRoot = ${ps(stagingRoot)}`,
		`$stagePrefix = Join-Path $stageRoot ('run-' + $PID)`,
		`$stagedPkg = Join-Path (Join-Path (Join-Path $stagePrefix 'node_modules') '@deepseek-ai') 'dsh'`,
		"function Log($m) { try { Add-Content -Path $log -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $m) -Encoding UTF8 } catch {} }",
		"function SetState($s, $m) { try { Set-Content -Path $state -Value ($s + '|' + $m) -Encoding UTF8 } catch {} }",
		`function AddHistory($result) { try { Add-Content -Path $hist -Value ('{"at":' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds() + ',"from":"' + '${p.from}' + '","to":"' + '${p.target}' + '","result":"' + $result + '"}') -Encoding UTF8 } catch {} }`,
		...portToolLines(),
		// 目录移动：同卷走 Directory.Move（瞬时、零拷贝）；跨卷等失败才 robocopy 回退
		'function Move-Dir($src, $dst) {',
		'  try {',
		'    $parent = Split-Path -Parent $dst',
		'    if ($parent -and -not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }',
		'    [System.IO.Directory]::Move($src, $dst)',
		'    return $true',
		'  } catch {',
		'    $first = $_.Exception.Message',
		'    try {',
		'      $parent = Split-Path -Parent $dst',
		'      if ($parent -and -not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }',
		'      robocopy $src $dst /E /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null',
		'      if (Test-Path -LiteralPath (Join-Path (Join-Path $dst \'lib\') \'bin.js\')) {',
		'        try { Remove-Item -LiteralPath $src -Recurse -Force -ErrorAction Stop } catch {}',
		'        if (-not (Test-Path -LiteralPath $src)) { return $true }',
		'      }',
		'      Log (\'移动失败（跨卷复制不完整或源目录被占用）：\' + $src + \' -> \' + $dst + \'：\' + $first)',
		'      return $false',
		'    } catch {',
		'      Log (\'移动失败：\' + $src + \' -> \' + $dst + \'：\' + $first)',
		'      return $false',
		'    }',
		'  }',
		'}',
		// 全局异常兜底：脚本任何未捕获异常都写 failed + 尝试拉起现有安装 + 自删任务
		'trap {',
		`  try { SetState 'failed' ('升级脚本异常终止：' + $_.Exception.Message); AddHistory 'failed' } catch {}`,
		`  try { Log ('升级脚本异常终止：' + $_.Exception.Message) } catch {}`,
		`  try { if ((Test-Path -LiteralPath $binPath) -and -not (Test-DshUp ${p.port})) { Start-Process -FilePath ${ps(p.nodePath)} -ArgumentList @(${psArg(p.binPath)}, 'web') -WorkingDirectory $env:USERPROFILE -WindowStyle Hidden -RedirectStandardOutput ${ps(p.logFile + '.out')} -RedirectStandardError ${ps(p.logFile + '.err')} } } catch {}`,
		`  schtasks /delete /f /tn ${p.taskName} 2>$null`,
		'  exit 1',
		'}',
		"SetState 'starting' '升级脚本启动'",
		`SetState 'installing' '下载并准备 dsh ${p.target}（隔离暂存，服务保持在线）…'`,
		`try { if (Test-Path -LiteralPath $stageRoot) { Remove-Item -LiteralPath $stageRoot -Recurse -Force -ErrorAction SilentlyContinue } } catch {}`,
		`function Install-Staged($reg) {`,
		`  $startAt = Get-Date`,
		`  $deadline = $startAt.AddMinutes(${UPGRADE_DEADLINE_MIN})`,
		`  $outFile = ${ps(p.logFile + '.npm.out')}`,
		`  $errFile = ${ps(p.logFile + '.npm.err')}`,
		`  try { Remove-Item $outFile, $errFile -Force -ErrorAction SilentlyContinue } catch {}`,
		`  try { if (Test-Path -LiteralPath $stagePrefix) { Remove-Item -LiteralPath $stagePrefix -Recurse -Force -ErrorAction SilentlyContinue } } catch {}`,
		`  $script:failKind = 'install'`,
		`  $proc = $null`,
		`  $outTask = $null`,
		`  $errTask = $null`,
		`  try {`,
		`    $psi = New-Object System.Diagnostics.ProcessStartInfo`,
		`    $psi.FileName = ${ps(p.nodePath)}`,
		`    $psi.Arguments = ${psArg(p.npmCliJs)} + ' install -g ${FRAMEWORK_PKG}@${p.target} --force --prefix "' + $stagePrefix + '" --registry ' + $reg + ' --no-audit --no-fund --fetch-retries=5 --fetch-retry-mintimeout=2000 --fetch-retry-maxtimeout=20000'`,
		`    $psi.UseShellExecute = $false`,
		`    $psi.RedirectStandardOutput = $true`,
		`    $psi.RedirectStandardError = $true`,
		`    $psi.CreateNoWindow = $true`,
		`    $proc = New-Object System.Diagnostics.Process`,
		`    $proc.StartInfo = $psi`,
		`    $null = $proc.Start()`,
		`    $outTask = $proc.StandardOutput.ReadToEndAsync()`,
		`    $errTask = $proc.StandardError.ReadToEndAsync()`,
		`  } catch { Log ('启动暂存安装进程失败：' + $_.Exception.Message); return 1 }`,
		`  if (-not $proc) { Log '启动暂存安装进程失败：未取得进程句柄'; return 1 }`,
		`  $exited = $false`,
		`  while (-not $exited -and (Get-Date) -lt $deadline) {`,
		`    $exited = $proc.WaitForExit(5000)`,
		`    if (-not $exited) {`,
		`      $sec = [int]((Get-Date) - $startAt).TotalSeconds`,
		`      $pct = [int](10 + [Math]::Min(45, $sec * 45 / (${UPGRADE_DEADLINE_MIN} * 60)))`,
		`      SetState 'installing' ('正在下载 dsh ${p.target} 到隔离暂存目录（服务保持在线，已等待 ' + $sec + ' 秒）') $pct`,
		`    }`,
		`  }`,
		`  if (-not $exited) {`,
		`    Log 'npm 超过 ${UPGRADE_DEADLINE_MIN} 分钟未完成，强制结束暂存安装进程树'`,
		`    try { taskkill /F /T /PID $proc.Id 2>$null | Out-Null } catch {}`,
		`    try { $proc.WaitForExit(5000) | Out-Null } catch {}`,
		`    try { $null = $errTask.Wait(2000) } catch {}`,
		`    try { Set-Content -Path $errFile -Value $errTask.Result -Encoding UTF8 } catch {}`,
		`    return 1`,
		`  }`,
		`  try { $proc.WaitForExit() } catch {}`,
		`  try { Set-Content -Path $outFile -Value $outTask.Result -Encoding UTF8 } catch {}`,
		`  try { Set-Content -Path $errFile -Value $errTask.Result -Encoding UTF8 } catch {}`,
		`  $code = $proc.ExitCode`,
		`  if ($code -ne 0) {`,
		`    $tail = ''`,
		`    try { $tail = (Get-Content $errFile -Tail 80 -ErrorAction SilentlyContinue) -join ' ' } catch {}`,
		`    if ($tail -match 'EAI_AGAIN|ENOTFOUND|ETIMEDOUT|ECONNREFUSED|ECONNRESET|ERR_SOCKET|network|fetch failed') { $script:failKind = 'download' }`,
		`    Log ('npm 退出码 ' + $code + '（暂存安装；' + $script:failKind + '）')`,
		`    return $code`,
		`  }`,
		`  # 退出码 0 不可信：校验隔离暂存目录中的 package.json 版本与入口文件`,
		`  try {`,
		`    $spkg = Get-Content -LiteralPath (Join-Path $stagedPkg 'package.json') -Raw | ConvertFrom-Json`,
		`    if ($spkg.name -ne '${FRAMEWORK_PKG}' -or $spkg.version -ne '${p.target}') { Log ('暂存包版本不符（期望 ${p.target}，实际 ' + $spkg.name + '@' + $spkg.version + '）'); return 1 }`,
		`    if (-not (Test-Path -LiteralPath (Join-Path (Join-Path $stagedPkg 'lib') 'bin.js'))) { Log '暂存包缺少 lib/bin.js，按失败处理'; return 1 }`,
		`  } catch { Log ('校验暂存包失败：' + $_.Exception.Message); return 1 }`,
		`  return 0`,
		`}`,
		// 回滚：把停服后移走的旧目录（快照或备份）原子移回原位；零拷贝优先
		`function Invoke-Rollback {`,
		`  SetState 'rollback' '安装失败，正在恢复原版本…'`,
		`  Log '安装失败，正在恢复原版本…'`,
		`  $src = $script:rollbackSource`,
		`  if (-not $src -or -not (Test-Path -LiteralPath (Join-Path (Join-Path $src 'lib') 'bin.js'))) { Log ('回滚失败：回滚点缺失（' + $src + '），原版本未改动'); $script:rollbackFailed = $true; return }`,
		`  $st = Stop-Listener ${p.port}`,
		`  if ($st -eq -1) { Log '端口被其他程序占用，无法停服回滚（不误杀）'; $script:rollbackFailed = $true; return }`,
		`  $failedDir = $dshDir + '.failed-' + $PID`,
		`  if (Test-Path -LiteralPath $dshDir) {`,
		`    try {`,
		`      if (Test-Path -LiteralPath $failedDir) { Remove-Item -LiteralPath $failedDir -Recurse -Force -ErrorAction SilentlyContinue }`,
		`      [System.IO.Directory]::Move($dshDir, $failedDir)`,
		`    } catch { Log ('回滚失败：无法移开当前安装目录（' + $_.Exception.Message + '）'); $script:rollbackFailed = $true; return }`,
		`  }`,
		`  if (Move-Dir $src $dshDir) {`,
		`    if (Test-Path -LiteralPath (Join-Path (Join-Path $dshDir 'lib') 'bin.js')) {`,
		`      $script:rolledBack = $true`,
		`      Log '回滚完成（框架目录已恢复）'`,
		`      try { if (Test-Path -LiteralPath $failedDir) { Remove-Item -LiteralPath $failedDir -Recurse -Force -ErrorAction SilentlyContinue } } catch {}`,
		`    } else { Log '回滚失败：恢复后缺少 lib/bin.js'; $script:rollbackFailed = $true }`,
		`  } else {`,
		`    try { if ((Test-Path -LiteralPath $failedDir) -and -not (Test-Path -LiteralPath $dshDir)) { [System.IO.Directory]::Move($failedDir, $dshDir) } } catch {}`,
		`    Log '回滚失败：无法把旧版本移回原位（已尽力还原）'`,
		`    $script:rollbackFailed = $true`,
		`  }`,
		`}`,
		`$script:rolledBack = $false`,
		`$script:rollbackFailed = $false`,
		`$script:rollbackReason = 'install'`,
		`$script:rollbackSource = ''`,
		`$script:failKind = 'install'`,
		// 1) 先隔离暂存下载：旧服务一直在线，下载/解压失败完全不碰现网
		`$code = Install-Staged '${REGISTRY}'`,
		`if ($code -ne 0) { Log ('npmjs 暂存安装失败（exit=' + $code + '），切换 npmmirror 重试一次'); $code = Install-Staged '${REGISTRY_MIRROR}' }`,
		`if ($code -ne 0) {`,
		`  try { Remove-Item -LiteralPath $stageRoot -Recurse -Force -ErrorAction SilentlyContinue } catch {}`,
		`  $label = '[安装失败]'`,
		`  if ($script:failKind -eq 'download') { $label = '[下载失败]' }`,
		`  SetState 'failed' ($label + ' 无法准备 dsh ${p.target}；原安装未改动，旧服务保持运行') 100`,
		`  AddHistory 'failed'`,
		`  Log ($label + ' 隔离暂存安装失败，原安装未改动')`,
		`  schtasks /delete /f /tn ${p.taskName} 2>$null`,
		`  exit 1`,
		`}`,
		// 2) 切换：停服 → 旧目录移动为快照/回滚备份 → 新包移入
		`SetState 'cutover' '安装包已下载，正在停服切换版本（短暂中断）…'`,
		`$stop = Stop-Listener ${p.port}`,
		`if ($stop -eq -1) {`,
		`  Log '端口被其他程序占用，放弃切换（原安装未改动）'`,
		`  try { Remove-Item -LiteralPath $stageRoot -Recurse -Force -ErrorAction SilentlyContinue } catch {}`,
		`  SetState 'failed' '[安装失败] 端口被其他程序占用，未执行切换（原安装未改动）' 100`,
		`  AddHistory 'failed'`,
		`  schtasks /delete /f /tn ${p.taskName} 2>$null`,
		`  exit 1`,
		`} elseif ($stop) { Log ('旧服务已停止（pid ' + $stop + '）') } else { Log '旧服务未在监听（继续切换）' }`,
		`try {`,
		`  if (-not (Test-Path -LiteralPath $backupDir)) { New-Item -ItemType Directory -Path $backupDir -Force | Out-Null }`,
		`  try { Copy-Item -LiteralPath ${ps(join(p.profileDir ?? p.dshHome, 'cordis.patch.yml'))} -Destination (Join-Path $backupDir 'cordis.patch.yml') -Force -ErrorAction SilentlyContinue } catch {}`,
		`  try { Copy-Item -LiteralPath ${ps(join(p.profileDir ?? p.dshHome, 'package.json'))} -Destination (Join-Path $backupDir 'profile-package.json') -Force -ErrorAction SilentlyContinue } catch {}`,
		`} catch {}`,
		// 旧安装原子移入版本快照（快照 CLI 同卷 rename；已有健康快照则复用）
		...(snapshotCliJs && snapshotsDir ? [
		`$adoptOut = & ${ps(p.nodePath)} ${ps(snapshotCliJs)} adopt --version ${psq(p.from)} --install-dir $dshDir --snapshots-dir $snapshotsDir --keep ${snapshotKeep} 2>&1`,
		`foreach ($line in @($adoptOut)) { Log ('snapshot: ' + $line) }`,
		] : ['# snapshot CLI 未配置，跳过版本快照迁移']),
		`$cutoverOk = $true`,
		`if (Test-Path -LiteralPath $dshDir) {`,
		`  if (Move-Dir $dshDir $rollbackDir) { $script:rollbackSource = $rollbackDir; Log '旧安装已移入回滚备份（零拷贝）' } else { Log '无法移出旧安装（可能仍被占用）'; $cutoverOk = $false }`,
		`} else {`,
		`  $snapCandidate = Join-Path $snapshotsDir ${psq(p.from)}`,
		`  if (Test-Path -LiteralPath (Join-Path (Join-Path $snapCandidate 'lib') 'bin.js')) { $script:rollbackSource = $snapCandidate; Log '旧安装已原子移入本地版本快照（零拷贝）' } else { Log '旧安装目录消失但快照不可用，停止切换'; $cutoverOk = $false }`,
		`}`,
		`if ($cutoverOk -and $script:rollbackSource -ne '' -and (Move-Dir $stagedPkg $dshDir)) {`,
		`  $code = 0`,
		`  Log '新版本安装包已就位'`,
		`} else {`,
		`  $code = 1`,
		`  Log '切换阶段未能就位新版本'`,
		`}`,
		`if ($code -eq 0) {`,
		`  try { Remove-Item -LiteralPath $stageRoot -Recurse -Force -ErrorAction SilentlyContinue } catch {}`,
		`  Log 'dsh 本体安装完成'`,
		`}`,
		...(p.shimCliJs && p.dataDir ? [
		// 安装成功后、重启前：应用已启用的兼容性垫片（必须在第一次重启前写入，否则跨次版本首次启动可能崩溃）
		`if ($code -eq 0) {`,
		`  SetState 'shim' '应用兼容性垫片（如已启用）…'`,
		`  if (Test-Path ${ps(p.shimCliJs)}) {`,
		`    try {`,
		`      $env:DSH_HOME = ${ps(p.dshHome)}`,
		`      $out = & ${ps(p.nodePath)} ${ps(p.shimCliJs)} reconcile --fw '${p.target}' --dsh-dir ${ps(p.dshDir)} --data-dir ${ps(p.dataDir)} --backup-root ${ps(p.backupRoot)} --node ${ps(p.nodePath)} 2>&1`,
		`      foreach ($line in @($out)) { Log ('shim: ' + $line) }`,
		`    } catch { Log ('垫片应用失败（不影响升级本身）：' + $_.Exception.Message) }`,
		`  } else { Log '垫片 CLI 缺失，跳过垫片应用' }`,
		`}`,
		] : ['# dsh-versions: shim CLI 未配置，跳过兼容性垫片']),
		...(p.alignCliJs && p.profileDir ? [
		// 关键一步：新 dsh 的插件闸门比旧版严（peerDependencies / engines.dsh / 子路径导出），
		// 不对齐的话新服务起来后是一堆加载不了的插件。对齐失败不阻塞升级——宁可插件暂时缺，
		// 也不能让服务起不来；报告写盘供 UI 展示具体哪些插件没对齐。
		`if ($code -eq 0) {`,
		`  SetState 'aligning' '对齐第三方插件到 dsh ${p.target}…'`,
		`  $alignOut = ${ps(p.alignReport + '.out')}`,
		`  $alignErr = ${ps(p.alignReport + '.err')}`,
		`  try { Remove-Item $alignOut, $alignErr -Force -ErrorAction SilentlyContinue } catch {}`,
		`  $alignOk = $false`,
		`  try {`,
		`    $env:DSH_HOME = ${ps(p.dshHome)}`,
		`    $alignProc = Start-Process -FilePath ${ps(p.nodePath)} -ArgumentList @(${psArg(p.alignCliJs)}, 'align', '--target', ${psArg(p.target)}, '--profile', ${psArg(p.profileName)}, '--profile-dir', ${psArg(p.profileDir)}, '--dsh-bin', ${psArg(p.binPath)}, '--report', ${psArg(p.alignReport)}) -WorkingDirectory ${ps(p.dshHome)} -WindowStyle Hidden -PassThru -RedirectStandardOutput $alignOut -RedirectStandardError $alignErr`,
		`    if ($alignProc.WaitForExit(${PLUGIN_ALIGN_TIMEOUT_MIN} * 60 * 1000)) { $alignOk = ($alignProc.ExitCode -eq 0) } else { Log '插件对齐超时，强制结束'; try { taskkill /F /T /PID $alignProc.Id 2>$null | Out-Null } catch {} }`,
		`  } catch { Log ('插件对齐异常（不影响升级本身）：' + $_.Exception.Message) }`,
		`  if ($alignOk) { Log '插件对齐完成' } else { Log '插件对齐未完全成功（见 plugin-align.json，升级继续）' }`,
		`}`,
		] : ['# dsh-versions: 插件对齐 CLI 未配置，跳过插件对齐']),
		// 3) 切换失败（已停服后有回滚点）先回滚，再进入统一拉起逻辑
		`if ($code -ne 0 -and $script:rollbackSource -ne '') { Invoke-Rollback }`,
		`SetState 'relaunching' '重启 DSH 服务生效…'`,
		`$stop = Stop-Listener ${p.port}`,
		`if ($stop -eq -1) { Log '端口被其他程序占用，无法停止并重启 DSH（请检查端口冲突）' } elseif ($stop) { Log '旧服务已停止（重启生效）' } else { Log '旧服务未在监听（重启生效）' }`,
		// schtasks 任务环境不带 DSH_HOME，显式补上
		`$env:DSH_HOME = ${ps(p.dshHome)}`,
		`$ok = $false`,
		`$started = $false`,
		`for ($i = 0; $i -lt 24; $i++) {`,
		`  try { if (Test-DshUp ${p.port}) { $ok = $true; break } } catch {}`,
		`  if (-not $ok -and -not $started) {`,
		`    try {`,
		`      Start-Process -FilePath ${ps(p.nodePath)} -ArgumentList @(${psArg(p.binPath)}, 'web') -WorkingDirectory $env:USERPROFILE -WindowStyle Hidden -RedirectStandardOutput ${ps(p.logFile + '.out')} -RedirectStandardError ${ps(p.logFile + '.err')}`,
		`      $started = $true; Log '已发起拉起服务'`,
		`    } catch { Log ('拉起异常：' + $_.Exception.Message) }`,
		`  }`,
		`  Start-Sleep -Seconds 5`,
		`  if (-not $ok) { $wpct = [int](85 + [Math]::Min(12, ($i * 5 + 5) * 12 / 100)); if ($script:rolledBack) { SetState 'relaunching' ('等待回滚后的旧版本上线…（已等待 ' + ($i * 5 + 5) + ' 秒）') $wpct } else { SetState 'relaunching' ('等待服务上线…（已等待 ' + ($i * 5 + 5) + ' 秒）') $wpct } }`,
		`}`,
		`if (-not $ok) {`,
		`  if ($code -eq 0 -and -not $script:rolledBack -and $script:rollbackSource -ne '') {`,
		`    $script:rollbackReason = 'start'`,
		`    SetState 'rollback' '[启动失败] 新版本未能上线，正在回滚…' 90`,
		`    Log '[启动失败] 新版本未能上线，正在回滚…'`,
		`    Invoke-Rollback`,
		`    if ($script:rolledBack) {`,
		`      $started = $false`,
		`      for ($j = 0; $j -lt 12; $j++) {`,
		`        try { if (Test-DshUp ${p.port}) { $ok = $true; break } } catch {}`,
		`        if (-not $started) { try { Start-Process -FilePath ${ps(p.nodePath)} -ArgumentList @(${psArg(p.binPath)}, 'web') -WorkingDirectory $env:USERPROFILE -WindowStyle Hidden -RedirectStandardOutput ${ps(p.logFile + '.out')} -RedirectStandardError ${ps(p.logFile + '.err')}; $started = $true; Log '已拉起回滚后的旧版本' } catch { Log ('拉起旧版本异常：' + $_.Exception.Message) } }`,
		`        Start-Sleep -Seconds 5`,
		`      }`,
		`    }`,
		`  }`,
		`}`,
		`if ($ok) {`,
		`  if ($script:rolledBack) {`,
		`    $label = '[安装失败]'`,
		`    if ($script:rollbackReason -eq 'start') { $label = '[启动失败]' }`,
		`    SetState 'failed' ($label + ' 已自动回滚到 ${p.from}（服务已恢复）') 100`,
		`    AddHistory 'rolled-back'`,
		`    Log ($label + ' 已自动回滚，服务已恢复')`,
		`  } elseif ($code -eq 0) {`,
		`    SetState 'done' '已切换到 dsh ${p.target}，服务已监听 ${p.port}' 100`,
		`    AddHistory 'success'`,
		`    Log '服务已监听 ${p.port}，升级完成'`,
		`  } else {`,
		`    $label = '[安装失败]'`,
		`    if ($script:failKind -eq 'download') { $label = '[下载失败]' }`,
		`    SetState 'failed' ($label + ' 切换未完成，原安装未改动（服务已恢复）') 100`,
		`    AddHistory 'failed'`,
		`    Log ($label + ' 切换失败，原服务已恢复')`,
		`  }`,
		`} else {`,
		`  $label = '[安装失败]'`,
		`  if ($script:rollbackFailed -or $script:rolledBack) { $label = '[恢复失败]' }`,
		`  elseif ($script:failKind -eq 'download') { $label = '[下载失败]' }`,
		`  SetState 'failed' ($label + ' 自动恢复未成功：请手动运行 node ${ps(p.binPath)} web；原版本位置：' + $script:rollbackSource) 100`,
		`  AddHistory 'failed'`,
		`  Log ($label + ' 自动恢复未成功')`,
		`}`,
		`try { schtasks /delete /f /tn ${p.taskName} 2>$null } catch {}`,
		`try { Remove-Item -LiteralPath $stageRoot -Recurse -Force -ErrorAction SilentlyContinue } catch {}`,
	]
	return '\uFEFF' + L.filter((l) => l !== '').join('\r\n')
}

/** 生成仅重启服务的 PowerShell 脚本（手动拉起）。 */
function buildRelaunchScript(p) {
	const L = [
		`$state = ${ps(p.stateFile)}`,
		`$log = ${ps(p.logFile)}`,
		"function Log($m) { try { Add-Content -Path $log -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $m) -Encoding UTF8 } catch {} }",
		"function SetState($s, $m) { try { Set-Content -Path $state -Value ($s + '|' + $m) -Encoding UTF8 } catch {} }",
		...portToolLines(),
		'trap {',
		`  try { SetState 'failed' ('重启脚本异常终止：' + $_.Exception.Message) } catch {}`,
		`  try { Log ('重启脚本异常终止：' + $_.Exception.Message) } catch {}`,
		`  schtasks /delete /f /tn ${p.taskName} 2>$null`,
		'  exit 1',
		'}',
		`SetState 'relaunching' '手动重启 DSH 服务…'`,
		`$stopped = Stop-Listener ${p.port}`,
		`if ($stopped -eq -1) { Log '端口被其他程序占用，拒绝停止（不误杀）' } elseif ($stopped) { Log ('旧服务已停止（pid ' + $stopped + '）') } else { Log '未发现旧监听服务' }`,
		`SetState 'relaunching' '旧服务已处理，正在拉起新服务…'`,
		'$ok = $false',
		'$started = $false',
		`for ($i = 0; $i -lt 20; $i++) {`,
		`  try { if (Test-DshUp ${p.port}) { $ok = $true; break } } catch {}`,
		`  if (-not $ok -and -not $started) {`,
		`    try {`,
		`      Start-Process -FilePath ${ps(p.nodePath)} -ArgumentList @(${psArg(p.binPath)}, 'web') -WorkingDirectory $env:USERPROFILE -WindowStyle Hidden -RedirectStandardOutput ${ps(p.logFile + '.out')} -RedirectStandardError ${ps(p.logFile + '.err')}`,
		`      $started = $true; Log '已发起拉起服务'`,
		`    } catch { Log ('拉起异常：' + $_.Exception.Message) }`,
		`  }`,
		'  Start-Sleep -Seconds 5',
		`  if (-not $ok) { SetState 'relaunching' ('等待服务上线…（已等待 ' + ($i * 5 + 5) + ' 秒）') }`,
		`}`,
		`if ($ok) { SetState 'done' '服务已重启，已监听 ${p.port}' 100; Log '服务已监听 ${p.port}' } else { SetState 'failed' '拉起失败：请手动运行 node ${p.binPath} web' 100; Log '拉起失败：请手动运行 node ${p.binPath} web' }`,
		`try { schtasks /delete /f /tn ${p.taskName} 2>$null } catch {}`,
	]
	return '\uFEFF' + L.filter((l) => l !== '').join('\r\n')
}

/** schtasks 启动脚本（脱离服务进程树）；schtasks 不可用时退回 detached。 */
function launchDetachedScript(ps1, taskName) {
	return new Promise((resolve) => {
		const ps1Posix = ps1.replace(/\\/gu, '/')
		// 无引号 /tr：Task Scheduler 对带引号命令的解析会把 Command 拆坏（任务 Ready 但永不执行）
		const tr = / /.test(ps1Posix)
			? `"C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \\"${ps1Posix}\\""`
			: 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ' + ps1Posix
		execFile('schtasks.exe', ['/create', '/f', '/tn', taskName, '/tr', tr, '/sc', 'once', '/st', '00:00'], { windowsHide: true }, (error) => {
			const detachedFallback = () => {
				try { execFile('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', ps1], { windowsHide: true, detached: true, stdio: 'ignore' }, () => {}) } catch {}
				resolve()
			}
			if (error) {
				detachedFallback()
				return
			}
			// create 回调里立即 /run 会因任务注册未完成而静默失败：延迟 800ms 再 run
			setTimeout(() => {
				execFile('schtasks.exe', ['/run', '/tn', taskName], { windowsHide: true }, (runError) => {
					if (runError) detachedFallback()
					else resolve()
				})
			}, 800)
		})
	})
}

/**
 * 脚本落盘位置：插件数据目录（持久区），不再写系统 TEMP。
 * Windows 上 TEMP 可能被清理/安全软件扫描，脚本创建后随即消失 → 任务 exit 1 且无日志。
 */
function scriptPathFor(kind) {
	const dir = join(dataDir(), 'tmp')
	mkdirSync(dir, { recursive: true })
	return join(dir, `dsh-versions-${kind}-${process.pid}.ps1`)
}

async function handleUpgrade(ctx, req, res) {
	if (!isEnginePlatform()) {
		sendError(res, 501, ENGINE_PLATFORM_NOTE)
		return
	}
	const port = webPort(ctx, req)
	if (port === null) {
		sendError(res, 500, '无法解析 dsh web 实际监听端口，已取消升级（避免停止/探活错误端口）')
		return
	}
	const body = await readBody(req)
	const target = typeof body?.target === 'string' ? body.target.trim() : ''
	if (parseVersion(target) === null) {
		sendError(res, 400, '目标版本号无效')
		return
	}
	const existing = readUpgradeState()
	if (existing !== null && !existing.terminal && !existing.stale) {
		sendError(res, 409, `已有升级任务在运行（${existing.status}），请等待其完成`)
		return
	}
	let doc = null
	let precheckError = null
	// 与安装引擎同一套双源策略：npmjs 不可达/缺少目标版本时，继续问镜像
	for (const base of [REGISTRY, REGISTRY_MIRROR]) {
		try {
			const candidate = await fetchJsonUrl(`${base}/${FRAMEWORK_PKG.replace('/', '%2F')}`, UPDATES_TIMEOUT)
			doc = candidate
			if (candidate?.versions?.[target] !== undefined) break
		} catch (error) {
			precheckError = error
		}
	}
	if (doc === null) {
		sendError(res, 502, `[下载失败] 无法读取 npm registry（${precheckError instanceof Error ? precheckError.message : String(precheckError)}），已取消升级`)
		return
	}
	if (doc?.versions?.[target] === undefined) {
		sendError(res, 400, `目标版本 ${target} 在 npm 上不存在`)
		return
	}
	const fw = resolveFramework(ctx.baseUrl)
	if (fw === null || !existsSync(fw.dshDir) || !existsSync(fw.binPath)) {
		sendError(res, 500, '无法定位 dsh 安装目录（框架安装可能不完整），已取消升级')
		return
	}
	const nodePath = process.execPath
	// npm 的 lib/cli.js 是「函数模块」，直跑会假成功 exit 0；唯一正确入口是 bin/npm-cli.js
	const npmCliJs = [npmEntry(dirname(nodePath)), ...pathDirectories().map(npmEntry)].find(existsSync)
	if (!npmCliJs) {
		sendError(res, 500, '未找到当前 Node.js 可调用的 npm-cli.js')
		return
	}
	const npmRoot = await runProbe(nodePath, [npmCliJs, 'root', '--global'])
	const npmDir = npmRoot.output && isAbsolute(npmRoot.output) ? join(npmRoot.output, FRAMEWORK_PKG) : null
	if (!npmDir || !existsSync(npmDir) || realpathSync(npmDir).toLowerCase() !== realpathSync(fw.dshDir).toLowerCase()) {
		sendError(res, 409, 'npm 全局安装目标与当前运行的 dsh 不一致，已取消升级')
		return
	}
	const from = fw.version ?? 'unknown'
	// 兼容性提示：跨次版本（major.minor 不同）可能含破坏性变更——
	// 按旧次版本构建的第三方插件（Web UI 套件、市场等）可能无法加载（alpha/next 渠道尤其如此）
	let compatWarning = null
	const fromCore = parseVersion(from)?.core
	const targetCore = parseVersion(target)?.core
	if (fromCore && targetCore && (fromCore[0] !== targetCore[0] || fromCore[1] !== targetCore[1])) {
		compatWarning = `目标版本 ${target} 与当前 ${from} 不在同一个次版本系列（${fromCore[0]}.${fromCore[1]} → ${targetCore[0]}.${targetCore[1]}），可能包含破坏性变更：已安装的第三方插件可能暂时无法加载。`
	}
	// 升级路径不在请求线程里做任何大目录复制：脚本先隔离暂存下载（服务保持在线），
	// 停服切换时再把旧安装目录原子移动为版本快照/回滚备份（同卷 rename，零拷贝）。
	const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
	const backupDir = join(backupRoot(), `${from}-${stamp}`)
	const rollbackDir = join(backupDir, 'dsh-package-backup')
	// 生成并启动升级脚本
	mkdirSync(dataDir(), { recursive: true })
	const taskName = `DSH-VER-Upgrade-${process.pid}`
	const logFile = join(dataDir(), 'upgrade.log')
	const scriptPath = scriptPathFor('upgrade')
	try { writeFileSync(stateFile(), 'starting|升级脚本已启动（隔离暂存下载，服务保持在线）…', 'utf8') } catch {}
	const script = buildUpgradeScript({
		stateFile: stateFile(),
		logFile,
		historyFile: historyFile(),
		dshDir: fw.dshDir,
		rollbackDir,
		backupDir,
		snapshotsDir: snapshotsDir(),
		snapshotCliJs: join(dirname(fileURLToPath(import.meta.url)), 'snapshot-cli.js'),
		snapshotKeep: SNAPSHOT_KEEP,
		nodePath,
		npmCliJs,
		npmPrefix: dirname(npmRoot.output),
		shimCliJs: join(dirname(fileURLToPath(import.meta.url)), 'shim-cli.js'),
		alignCliJs: join(dirname(fileURLToPath(import.meta.url)), 'plugin-align-cli.js'),
		alignReport: pluginAlignFile(),
		profileName: activeProfile(),
		profileDir: join(dshHome(), 'profiles', activeProfile()),
		dshHome: dshHome(),
		dataDir: dataDir(),
		backupRoot: backupRoot(),
		binPath: fw.binPath,
		port,
		target,
		from,
		taskName,
	})
	try {
		await launchDetachedScriptScript(script, scriptPath, taskName)
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		try { writeFileSync(stateFile(), `failed|[启动失败] 无法启动升级脚本：${message}`, 'utf8') } catch {}
		sendError(res, 500, `[启动失败] 无法启动升级脚本（${message}）`)
		return
	}
	sendJson(res, 200, { ok: true, started: true, from, target, backupDir, compatWarning })
}

/** 兼容旧命名：写入脚本文件后启动。 */
async function launchDetachedScriptScript(script, scriptPath, taskName) {
	writeFileSync(scriptPath, script, 'utf8')
	await launchDetachedScript(scriptPath, taskName)
}

/**
 * 从本地快照恢复指定版本。恢复是纯本地文件复制（免 npm、免网络），全平台可用；
 * 恢复成功后若在引擎平台则自动重启让新代码生效，否则提示手动重启。
 */
async function handleRestore(ctx, req, res) {
	const body = await readBody(req)
	const version = typeof body?.version === 'string' ? body.version.trim() : ''
	if (version === '') {
		sendError(res, 400, '缺少版本号')
		return
	}
	const fw = resolveFramework(ctx.baseUrl)
	if (fw === null || !existsSync(fw.dshDir)) {
		sendError(res, 500, '无法定位 dsh 安装目录，无法恢复')
		return
	}
	const active = readUpgradeState()
	if (active !== null && !active.terminal && !active.stale) {
		sendError(res, 409, '升级进行中，禁止恢复')
		return
	}
	const target = listSnapshots(snapshotsDir()).find((s) => s.version === version)
	if (target === undefined) {
		sendError(res, 404, `没有 ${version} 的快照`)
		return
	}
	if (!target.usable) {
		sendError(res, 400, `快照 ${version} 已损坏，无法恢复`)
		return
	}
	const result = restoreSnapshot({ installDir: fw.dshDir, snapshotsDir: snapshotsDir(), version })
	if (!result.ok) {
		sendError(res, 500, `[恢复失败] ${String(result.error)}`)
		return
	}
	// 记入升级历史（result=restore）
	try {
		appendFileSync(historyFile(), `${JSON.stringify({ at: Date.now(), from: fw.version ?? 'unknown', to: version, result: 'restore' })}\n`, 'utf8')
	} catch {}
	if (isEnginePlatform()) {
		await handleRelaunch(ctx, req, res)
		return
	}
	sendJson(res, 200, { ok: true, restored: true, version, relaunched: false, message: '已从快照恢复，请手动重启 dsh 服务生效' })
}

async function handleRelaunch(ctx, req, res) {
	if (!isEnginePlatform()) {
		sendError(res, 501, ENGINE_PLATFORM_NOTE)
		return
	}
	const port = webPort(ctx, req)
	if (port === null) {
		sendError(res, 500, '无法解析 dsh web 实际监听端口，已取消重启（避免停止/探活错误端口）')
		return
	}
	if (upgradeBusy()) {
		sendError(res, 409, '升级进行中，禁止重启（避免中断安装/回滚）')
		return
	}
	const fw = resolveFramework(ctx.baseUrl)
	if (fw === null || !existsSync(fw.binPath)) {
		sendError(res, 500, '无法定位 dsh bin.js，无法重启')
		return
	}
	mkdirSync(dataDir(), { recursive: true })
	const taskName = `DSH-VER-Relaunch-${process.pid}`
	const logFile = join(dataDir(), 'relaunch.log')
	const scriptPath = scriptPathFor('relaunch')
	try { writeFileSync(stateFile(), 'relaunching|手动重启 DSH 服务…', 'utf8') } catch {}
	const script = buildRelaunchScript({
		stateFile: stateFile(),
		logFile,
		nodePath: process.execPath,
		binPath: fw.binPath,
		port,
		taskName,
	})
	try {
		await launchDetachedScriptScript(script, scriptPath, taskName)
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		try { writeFileSync(stateFile(), `failed|[启动失败] 无法启动重启脚本：${message}`, 'utf8') } catch {}
		sendError(res, 500, `[启动失败] 无法启动重启脚本（${message}）`)
		return
	}
	sendJson(res, 200, { ok: true, started: true })
}

// ---------------------------------------------------------------------------
// HTTP 基础件
// ---------------------------------------------------------------------------

function isLoopback(address) {
	return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1'
}

/**
 * 解析 dsh web 实际监听端口。
 *
 * 首选 req.socket.localPort：那是 Node http server 实际监听的端口，天然正确。
 * 退而求其次读 loader 配置；`!!js` 表达式求值后可能是函数，需要执行取数字。
 * 绝不能用硬编码端口去停止/探活——那会停错程序并把别人的 200 当成启动成功。
 */
function webPort(ctx, req) {
	const actual = req?.socket?.localPort
	if (typeof actual === 'number' && actual > 0) return actual
	// 退化路径：从 Host 头取端口；仍拿不到就返回 null，绝不猜 3080 去停别人的进程
	const host = req?.headers?.host
	if (typeof host === 'string') {
		const match = /:(\d+)$/u.exec(host)
		if (match !== null) {
			const port = Number(match[1])
			if (port > 0) return port
		}
	}
	for (const entry of ctx.loader.entries()) {
		if (entry.options?.name !== '@deepseek-ai/dsh-host-webserver') continue
		let port = entry.options?.config?.port
		if (typeof port === 'function') {
			try {
				port = port()
			} catch {
				port = null
			}
		}
		if (typeof port === 'number' && port > 0) return port
	}
	return null
}

function allowedLocalOrigins(port) {
	return new Set([
		`http://127.0.0.1:${port}`,
		`http://localhost:${port}`,
		`http://[::1]:${port}`,
	])
}

/** 写请求跨站防护：校验 Origin / Sec-Fetch-Site（非浏览器客户端无这些头，放行）。 */
function isAllowedWriteOrigin(req, port) {
	const origin = typeof req.headers?.origin === 'string' ? req.headers.origin : null
	const site = typeof req.headers?.['sec-fetch-site'] === 'string' ? req.headers['sec-fetch-site'] : null
	if (origin !== null && origin !== '' && !allowedLocalOrigins(port).has(origin)) return false
	if (site !== null && site !== 'same-origin' && site !== 'none') return false
	return true
}

function sendJson(res, status, body) {
	res.writeHead(status, {
		'content-type': 'application/json; charset=utf-8',
		'cache-control': 'no-store',
	})
	res.end(JSON.stringify(body))
}

function sendError(res, status, message) {
	sendJson(res, status, { ok: false, error: message })
}

/** 收集当前 profile 已安装的第三方插件（名称+版本），供兼容性检查扫描。 */
function collectPackages(ctx) {
	const seen = new Set()
	const packages = []
	for (const entry of ctx.loader.entries()) {
		if (entry.options?.group) continue
		const name = entry.options?.name
		if (typeof name !== 'string' || name === '' || name.startsWith('cordis:') || name.startsWith('@deepseek-ai/') || seen.has(name)) continue
		seen.add(name)
		let version = null
		try {
			const require = createRequire(ctx.baseUrl ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'))
			version = JSON.parse(readFileSync(require.resolve(`${name}/package.json`), 'utf8')).version ?? null
		} catch {}
		if (version === null) continue
		packages.push({ name, version })
	}
	packages.sort((a, b) => a.name.localeCompare(b.name))
	return packages
}

async function handle(ctx, req, res) {
	const url = new URL(req.url ?? '/', 'http://x')
	const pathname = url.pathname
	const method = req.method ?? 'GET'
	const desktop = desktopRuntime()

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/diagnostics`) {
		sendJson(res, 200, { ok: true, ...await desktopDiagnostics(ctx, desktop) })
		return
	}

	if (desktop && method === 'POST') {
		const operation = {
			[`${ROUTE_PREFIX}/upgrade`]: 'install',
			[`${ROUTE_PREFIX}/restore`]: 'restore',
			[`${ROUTE_PREFIX}/relaunch`]: 'restart',
		}[pathname]
		if (operation) {
			if (!desktop.supported) { sendError(res, 501, DESKTOP_UNSUPPORTED); return }
			const body = await readBody(req)
			const target = operation === 'restore' ? body?.version : body?.target
			await launchDesktopOperation({ desktop, operation, from: resolveFramework(ctx.baseUrl)?.version, target,
				dshHome: dshHome(), historyFile: historyFile() })
			sendJson(res, 200, { ok: true, started: true })
			return
		}
		if (pathname.startsWith(`${ROUTE_PREFIX}/shims/`) || pathname === `${ROUTE_PREFIX}/plugin-align`) {
			sendError(res, 501, '桌面版请在「插件」页管理插件，应用程序打包文件由官方安装器维护。')
			return
		}
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/state`) {
		sendJson(res, 200, {
			ok: true,
			platform: process.platform,
			engineSupported: desktop ? desktop.supported : isEnginePlatform(),
			desktop: Boolean(desktop),
			framework: { name: FRAMEWORK_PKG, version: resolveFramework(ctx.baseUrl)?.version ?? null },
			profile: activeProfile(),
			pluginVersion: PLUGIN_VERSION,
			pluginAlign: readPluginAlignReport(),
		})
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/releases`) {
		try {
			const force = url.searchParams.get('refresh') === '1'
			const data = await fetchReleases(force)
			const current = resolveFramework(ctx.baseUrl)?.version ?? null
			sendJson(res, 200, {
				ok: true,
				checkedAt: data.at,
				current,
				...releaseSummary(data.distTags, current),
				distTags: data.distTags,
				releases: data.releases,
			})
		} catch (error) {
			sendError(res, 502, `无法读取 npm registry（${error instanceof Error ? error.message : String(error)}）`)
		}
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/upgrade-status`) {
		if (desktop) {
			sendJson(res, 200, { ok: true, ...(desktop.supported ? desktopState() : { status: 'idle' }) })
			return
		}
		const st = readUpgradeState()
		// 终态（done/failed）只作为"最近一次操作"展示 30 分钟，之后回归 idle——
		// 否则昨天的升级横幅会一直挂在面板上，与当前实际版本自相矛盾
		const terminalExpired = st !== null && st.terminal && Date.now() - st.at > 30 * 60_000
		if (st === null || terminalExpired) sendJson(res, 200, { ok: true, status: 'idle' })
		else if (st.stale) sendJson(res, 200, { ok: true, status: 'failed', message: '升级状态残留超时（疑似中断），可重新发起', at: st.at })
		else sendJson(res, 200, { ok: true, status: st.status, message: st.message, at: st.at })
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/history`) {
		sendJson(res, 200, { ok: true, history: readHistory() })
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/repair-queue`) {
		sendJson(res, 200, { ok: true, ...repairQueueSnapshot(ctx) })
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/repair-queue/enqueue`) {
		if (desktop) { sendError(res, 501, '桌面版不走兼容修复队列（由官方安装器与插件页管理）'); return }
		const body = await readBody(req)
		const result = repairQueueFor(ctx).enqueue(body ?? {})
		if (result.ok === false) sendError(res, 400, result.error ?? '加入修复队列失败')
		else sendJson(res, 200, { ok: true, task: result.task, deduped: result.deduped === true, ...repairQueueSnapshot(ctx) })
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/repair-queue/cancel`) {
		const body = await readBody(req)
		const id = typeof body?.id === 'string' ? body.id : ''
		const result = repairQueueFor(ctx).cancel(id)
		if (result.ok === false) sendError(res, result.error === '任务不存在' ? 404 : 400, result.error)
		else sendJson(res, 200, { ok: true, task: result.task, ...repairQueueSnapshot(ctx) })
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/repair-queue/retry`) {
		const body = await readBody(req)
		const id = typeof body?.id === 'string' ? body.id : ''
		const result = repairQueueFor(ctx).retry(id)
		if (result.ok === false) sendError(res, result.error === '任务不存在' ? 404 : 400, result.error)
		else sendJson(res, 200, { ok: true, task: result.task, ...repairQueueSnapshot(ctx) })
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/repair-queue/clear`) {
		const result = repairQueueFor(ctx).clearSettled()
		sendJson(res, 200, { ok: true, removed: result.removed, ...repairQueueSnapshot(ctx) })
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/snapshots`) {
		if (desktop) {
			const busy = desktop.supported && !['idle', 'done', 'failed'].includes(desktopState().status)
			sendJson(res, 200, { ok: true, snapshots: desktop.supported ? desktopSnapshots() : [], busy })
			return
		}
		const snapshots = listSnapshots(snapshotsDir())
		const active = readUpgradeState()
		const busy = active !== null && !active.terminal && !active.stale
		sendJson(res, 200, { ok: true, snapshots, busy, keep: SNAPSHOT_KEEP })
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/restore`) {
		await handleRestore(ctx, req, res)
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/compat`) {
		const target = url.searchParams.get('target') ?? ''
		if (parseVersion(target) === null) {
			sendError(res, 400, 'target 版本号无效')
			return
		}
		try {
			const result = await checkCompat(collectPackages(ctx), target, ctx.baseUrl)
			sendJson(res, 200, { ok: true, ...result })
		} catch (error) {
			sendError(res, 502, `兼容性检查失败：${error instanceof Error ? error.message : String(error)}`)
		}
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/shims`) {
		const fw = resolveFramework(ctx.baseUrl)
		const busy = upgradeBusy()
		sendJson(res, 200, {
			ok: true,
			platform: process.platform,
			shims: listShims({
				fwVersion: fw?.version ?? null,
				dshDir: fw?.dshDir ?? null,
				nodePath: process.execPath,
				backupRoot: backupRoot(),
				dataDir: dataDir(),
			}),
			busy,
		})
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/shims/apply`) {
		if (upgradeBusy()) {
			sendError(res, 409, '升级进行中，暂不能变更垫片')
			return
		}
		const body = await readBody(req)
		const id = typeof body?.id === 'string' ? body.id : ''
		const fw = resolveFramework(ctx.baseUrl)
		const result = applyShimById(id, {
			fwVersion: fw?.version ?? null,
			dshDir: fw?.dshDir ?? null,
			nodePath: process.execPath,
			backupRoot: backupRoot(),
			dataDir: dataDir(),
		})
		if (result.ok === false) sendError(res, 500, result.error ?? '垫片应用失败')
		else sendJson(res, 200, { ok: true, ...result })
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/shims/remove`) {
		if (upgradeBusy()) {
			sendError(res, 409, '升级进行中，暂不能变更垫片')
			return
		}
		const body = await readBody(req)
		const id = typeof body?.id === 'string' ? body.id : ''
		const result = removeShimById(id, {
			fwVersion: resolveFramework(ctx.baseUrl)?.version ?? null,
			dshDir: resolveFramework(ctx.baseUrl)?.dshDir ?? null,
			nodePath: process.execPath,
			backupRoot: backupRoot(),
			dataDir: dataDir(),
		})
		if (result.ok === false) sendError(res, 500, result.error ?? '垫片移除失败')
		else sendJson(res, 200, { ok: true, ...result })
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/upgrade`) {
		await handleUpgrade(ctx, req, res)
		return
	}

	if (method === 'GET' && pathname === `${ROUTE_PREFIX}/plugin-align`) {
		const target = url.searchParams.get('target') ?? ''
		if (parseVersion(target) === null) {
			sendError(res, 400, 'target 版本号无效')
			return
		}
		try {
			const report = await alignPlugins({
				profileDir: join(dshHome(), 'profiles', activeProfile()),
				profile: activeProfile(),
				dshVersion: target,
				apply: false,
			})
			sendJson(res, 200, report)
		} catch (error) {
			sendError(res, 502, `插件对齐预演失败：${error instanceof Error ? error.message : String(error)}`)
		}
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/plugin-align`) {
		if (upgradeBusy()) {
			sendError(res, 409, '升级进行中，禁止同时对齐插件')
			return
		}
		const body = await readBody(req)
		const target = typeof body?.target === 'string' ? body.target.trim() : ''
		if (parseVersion(target) === null) {
			sendError(res, 400, 'target 版本号无效')
			return
		}
		const fw = resolveFramework(ctx.baseUrl)
		try {
			const report = await alignPlugins({
				profileDir: join(dshHome(), 'profiles', activeProfile()),
				profile: activeProfile(),
				dshVersion: target,
				dshBin: fw?.binPath ?? join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
				apply: body?.apply === true,
			})
			if (body?.apply === true) autoEnqueueRepairs(ctx, report, target)
			sendJson(res, report.ok === false ? 500 : 200, report)
		} catch (error) {
			sendError(res, 500, `插件对齐失败：${error instanceof Error ? error.message : String(error)}`)
		}
		return
	}

	if (method === 'POST' && pathname === `${ROUTE_PREFIX}/relaunch`) {
		await handleRelaunch(ctx, res)
		return
	}

	sendError(res, 404, '未知路径')
}

// 供测试/调试使用的生成器（不随路由暴露）。
export const __builders = { buildUpgradeScript, buildRelaunchScript, scriptPathFor, webPort, isEnginePlatform, ENGINE_PLATFORM_NOTE, releaseSummary }

/**
 * 插件此刻能加载，说明服务已在本进程上线：上次运行的 terminal 失败
 * （含「拉起失败：请手动运行…」提示）已成历史，重置为 idle 避免 UI 永远挂着旧错误。
 * 只在 terminal 失败时重置；done 保留展示，非终态由 stale 超时机制处理。
 */
/** 读取当前 profile 的 exact-version 兼容豁免（compatibility.json，只读）。 */
function readProfileExemptions() {
	try {
		const raw = JSON.parse(readFileSync(join(dshHome(), 'profiles', activeProfile(), 'compatibility.json'), 'utf8'))
		return raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
	} catch {
		return {}
	}
}

/** 垫片引擎依赖（供 agent 工具复用）。 */
function shimDepsOf(ctx) {
	const fw = resolveFramework(ctx.baseUrl)
	return {
		fwVersion: fw?.version ?? null,
		dshDir: fw?.dshDir ?? null,
		nodePath: process.execPath,
		backupRoot: backupRoot(),
		dataDir: dataDir(),
	}
}

/** 修复队列需要修改 profile / node_modules：等 Agent 空闲并取得 runMaintenance 占用后再执行。 */
function runDshPluginCli(ctx, args) {
	return new Promise((resolve) => {
		const binPath = resolveFramework(ctx.baseUrl)?.binPath
		if (!binPath) { resolve({ code: null, stdout: '', stderr: '找不到 dsh 入口（bin.js）' }); return }
		execFile(process.execPath, [binPath, 'plugin', '--profile', activeProfile(), ...args], {
			cwd: dshHome(),
			env: { ...process.env, DSH_HOME: dshHome() },
			timeout: 120000,
			windowsHide: true,
			maxBuffer: 16 * 1024 * 1024,
		}, (error, stdout, stderr) => {
			resolve({
				code: error ? (typeof error.code === 'number' ? error.code : 1) : 0,
				stdout: String(stdout ?? ''),
				stderr: String(stderr ?? ''),
			})
		})
	})
}

async function runRepairTask(ctx, task) {
	const fw = resolveFramework(ctx.baseUrl)
	if (task.kind === 'align') {
		const report = await alignPlugins({
			profileDir: join(dshHome(), 'profiles', activeProfile()),
			profile: activeProfile(),
			dshVersion: task.target,
			dshBin: fw?.binPath,
			apply: true,
		})
		const plans = Array.isArray(report.plugins) ? report.plugins : []
		const upgrades = plans.filter((p) => p.action === 'upgrade')
		const blocked = plans.filter((p) => p.action === 'blocked' || p.action === 'unknown')
		const ok = report.ok !== false
		return {
			ok,
			note: ok ? `已对齐：${upgrades.length} 个升级，${blocked.length} 个仍无法对齐` : null,
			error: ok ? null : (report.error ?? '插件对齐失败'),
			result: {
				applied: report.applied === true,
				upgraded: upgrades.map((p) => `${p.name} ${p.current ?? '?'}→${p.candidate ?? '?'}`),
				blocked: blocked.map((p) => p.name),
				rollbackOk: report.rollbackOk ?? null,
			},
		}
	}
	if (task.kind === 'shim') {
		const result = applyShimById(task.shimId, shimDepsOf(ctx))
		if (result?.ok === false) return { ok: false, error: result.error ?? '垫片应用失败' }
		return {
			ok: true,
			note: result?.standby === true ? (result.message ?? '当前版本不需要此垫片，已记为启用（版本变化时自动生效）') : '垫片已应用（升级后自动重新应用）',
			result: { standby: result?.standby === true, reused: result?.reused === true },
		}
	}
	if (task.kind === 'allow') {
		if (!fw?.binPath) return { ok: false, error: '找不到 dsh 入口（bin.js）' }
		const out = await runDshPluginCli(ctx, ['allow-version', `${task.plugin}@${task.version}`, '--dsh-version', task.target, '--accept-risk'])
		const ok = out.code === 0
		const tail = (out.stderr || out.stdout || '').trim().split(/\r?\n/u).slice(-6).join('\n')
		return {
			ok,
			note: ok ? `已允许 ${task.plugin}@${task.version} 在 dsh ${task.target} 上运行` : null,
			error: ok ? null : (tail || `allow-version 退出码 ${out.code ?? '?'}`),
			result: { code: out.code, output: (out.stdout || '').trim().slice(0, 400) },
		}
	}
	return { ok: false, error: '未知任务类型：' + String(task.kind) }
}

const repairQueues = new WeakMap()
function repairQueueFor(ctx) {
	let queue = repairQueues.get(ctx)
	if (queue !== undefined) return queue
	queue = new RepairQueue({
		dataDir: dataDir(),
		agents: () => { try { return ctx.get('agents') } catch { return undefined } },
		runTask: (task) => runRepairTask(ctx, task),
		onLog: (entry) => { try { appendFileSync(join(dataDir(), 'repair-queue.log'), JSON.stringify(entry) + '\n', 'utf8') } catch {} },
	})
	repairQueues.set(ctx, queue)
	return queue
}
function repairQueueSnapshot(ctx) {
	const queue = repairQueueFor(ctx)
	return {
		busy: queue.draining,
		counts: queue.counts(),
		runningAgents: queue.runningAgents(),
		tasks: queue.list(),
	}
}

/**
 * 自动修复触发：根据一次插件对齐报告把可自动处理的项加入修复队列。
 * - ok=false → 重试对齐（10 分钟内已有失败的 align 任务时不重复自动入队）
 * - applied=true 且仍有 blocked → 已知版本自动入 allow 豁免（已有豁免则跳过），未知版本入 agent 任务
 * - 仅预演 → 不动
 */
function autoEnqueueRepairs(ctx, report, fallbackTarget) {
	try {
		const tasks = autoRepairTasksFromAlignReport(report, fallbackTarget)
		if (tasks.length === 0) return []
		const queue = repairQueueFor(ctx)
		const exemptions = readProfileExemptions()
		const added = []
		for (const input of tasks) {
			if (input.kind === 'align') {
				const recentFailed = queue.list().some((t) => t.kind === 'align' && t.target === input.target && t.status === 'failed' && (Date.now() - (t.finishedAt ?? t.updatedAt ?? 0)) < 10 * 60_000)
				if (recentFailed) continue
			}
			if (input.kind === 'allow') {
				const allowed = Array.isArray(exemptions[input.plugin + '@' + input.version]) && exemptions[input.plugin + '@' + input.version].includes(input.target)
				if (allowed) continue
			}
			const result = queue.enqueue(input)
			if (result.ok && result.deduped !== true) added.push(result.task)
		}
		return added
	} catch {
		return []
	}
}

/** 构建 agent 工具所需的操作集合。只包含只读/可逆操作；升级与重启宿主的动作不进 agent 工具。 */
function createAgentToolDeps(ctx) {
	return {
		async status() {
			const fw = resolveFramework(ctx.baseUrl)
			const desktop = desktopRuntime()
			let releases = null
			try { releases = await fetchReleases(false) } catch {}
			const current = fw?.version ?? null
			const summary = releaseSummary(releases?.distTags, current)
			const upgrade = readUpgradeState()
			return {
				pluginVersion: PLUGIN_VERSION,
				profile: activeProfile(),
				desktop: Boolean(desktop),
				engineSupported: desktop ? desktop.supported : isEnginePlatform(),
				framework: { name: FRAMEWORK_PKG, version: current, dshDir: fw?.dshDir ?? null },
				...summary,
				checkedAt: releases?.at ?? null,
				upgrade: upgrade === null
					? { status: 'idle' }
					: { status: upgrade.status, message: upgrade.message, at: upgrade.at, terminal: upgrade.terminal },
				pluginAlign: readPluginAlignReport(),
				shims: listShims(shimDepsOf(ctx)),
				snapshots: listSnapshots(snapshotsDir()),
				exemptions: readProfileExemptions(),
				history: readHistory().slice(0, 10),
				repairQueue: repairQueueSnapshot(ctx),
			}
		},
		compatCheck: (target) => checkCompat(collectPackages(ctx), target, ctx.baseUrl),
		align: async (target, apply) => {
			const report = await alignPlugins({
				profileDir: join(dshHome(), 'profiles', activeProfile()),
				profile: activeProfile(),
				dshVersion: target,
				dshBin: resolveFramework(ctx.baseUrl)?.binPath,
				apply,
			})
			if (apply) autoEnqueueRepairs(ctx, report, target)
			return report
		},
		upgradeBusy,
		shims: () => listShims(shimDepsOf(ctx)),
		applyShim: (id) => applyShimById(id, shimDepsOf(ctx)),
		removeShim: (id) => removeShimById(id, shimDepsOf(ctx)),
		history: () => readHistory(),
		snapshots: () => listSnapshots(snapshotsDir()),
		diagnostics: () => desktopDiagnostics(ctx, desktopRuntime()),
		repairQueue: () => repairQueueFor(ctx),
	}
}

function resetStaleFailureState() {
	try {
		const st = readUpgradeState()
		// 带 [分类] 前缀的失败是升级脚本在本轮结束前写入的（含“已自动回滚”），
		// 新进程启动时不能当成历史残留清掉，否则用户永远看不到失败原因。
		if (st !== null && st.terminal && st.status === 'failed' && !/^\[/u.test(st.message)) {
			writeFileSync(stateFile(), 'idle', 'utf8')
		}
	} catch {}
}

/** 应用插件：注册 /dsh-versions 路由。 */
export function apply(ctx) {
	ctx.effect(() => {
		const desktop = desktopRuntime()
		if (!desktop) resetStaleFailureState()
		// 启动时对已启用垫片做一致性整理：升级覆盖框架文件后自动恢复垫片；
		// 回滚到旧版本系列后自动卸载（防止与框架自带导出重复）。尽力而为，绝不阻塞启动。
		if (!desktop) try {
			const fw = resolveFramework(ctx.baseUrl)
			const results = reconcileShims({
				fwVersion: fw?.version ?? null,
				dshDir: fw?.dshDir ?? null,
				nodePath: process.execPath,
				backupRoot: backupRoot(),
				dataDir: dataDir(),
			})
			for (const r of results) {
				try {
					appendFileSync(join(dataDir(), 'shims.log'), JSON.stringify({ at: Date.now(), ...r }) + '\n', 'utf8')
				} catch {}
			}
		} catch {}
		const route = {
			kind: 'prefix',
			path: ROUTE_PREFIX,
			// 显式接入 DSH 路由准入：要求已认证的浏览器 Peer（由 dsh-client-connection
			// 的 webserver/authorize 事件校验登录态与来源）；下方回环/Host/Origin 校验保留为纵深防御。
			auth: 'required',
			handler: async (req, res) => {
				if (!isLoopback(req.socket?.remoteAddress ?? '')) {
					sendError(res, 403, '仅允许本机访问')
					return
				}
				const port = webPort(ctx, req)
				const host = typeof req.headers?.host === 'string' ? req.headers.host : ''
				if (![`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`].includes(host)) {
					sendError(res, 403, 'Host 校验失败（仅允许本机访问）')
					return
				}
				const method = req.method ?? 'GET'
				if (method === 'POST' && !isAllowedWriteOrigin(req, port)) {
					sendError(res, 403, '跨站请求被拒绝（Origin/Sec-Fetch-Site 校验）')
					return
				}
				try {
					await handle(ctx, req, res)
				} catch (error) {
					sendError(res, 500, error instanceof Error ? error.message : String(error))
				}
			},
		}
		return ctx.webServer.register(route)
	}, 'dsh-versions: routes')
	// agent 工具接口：让用户会话里的 agent 自己查询版本/兼容性、预检并对齐插件、管理可逆垫片。
	ctx.effect(() => {
		const disposers = []
		let defs = []
		try {
			defs = buildAgentTools(createAgentToolDeps(ctx))
		} catch (error) {
			console.warn('[dsh-versions] build agent tools failed:', error instanceof Error ? error.message : String(error))
		}
		for (const def of defs) {
			try {
				const dispose = ctx.tools.register(def)
				if (typeof dispose === 'function') disposers.push(dispose)
			} catch (error) {
				try {
					appendFileSync(join(dataDir(), 'agent-tools.log'), JSON.stringify({ at: Date.now(), tool: def.name, error: error instanceof Error ? error.message : String(error) }) + '\n', 'utf8')
				} catch {}
			}
		}
		return () => {
			for (const dispose of disposers) {
				try { dispose() } catch {}
			}
		}
	}, 'dsh-versions: agent tools')
	// 兼容修复队列：Agent 状态变化时立即尝试排空；启动后延迟恢复上次未完成的任务。
	ctx.effect(() => {
		const queue = repairQueueFor(ctx)
		const wake = () => queue.kick(100)
		const offs = []
		try {
			for (const event of ['agent/status', 'agent/disposed', 'agent/created']) {
				const off = ctx.on(event, wake)
				if (typeof off === 'function') offs.push(off)
			}
		} catch {}
		try { autoEnqueueRepairs(ctx, readPluginAlignReport(), null) } catch {}
		queue.kick(3000)
		return () => {
			for (const off of offs) { try { off() } catch {} }
			queue.dispose()
			repairQueues.delete(ctx)
		}
	}, 'dsh-versions: repair queue')
}
