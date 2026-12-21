import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'

export const DESKTOP_UNSUPPORTED = '此桌面运行环境没有可用的 Windows x64 官方安装器切换流程。'
export const DESKTOP_QUIT = '已准备好。请用桌面版「应用 → 退出」完全退出（关闭窗口可能只会隐藏）；完成后会自动重开。'
export const desktopVersion = (value) => typeof value === 'string' && value.length <= 80 && value.trim() === value
	&& /^\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/u.test(value)

export function desktopRuntime(runtime = process) {
	const [entry, runtimeDir] = runtime.argv.slice(1)
	const installedHost = typeof entry === 'string' && typeof runtimeDir === 'string' && isAbsolute(runtimeDir)
		&& entry === join(runtimeDir, 'node_modules', '@deepseek-ai', 'dsh-desktop-host', 'lib', 'index.js')
	const detected = installedHost || Boolean(runtime.versions.electron)
		|| (runtime.env.ELECTRON_RUN_AS_NODE === '1' && runtime.env.DSH_DESKTOP_NODE_EXECUTABLE === runtime.execPath)
	if (!detected) return null
	const install = dirname(runtime.execPath)
	const resources = join(install, 'resources')
	const supported = installedHost && runtime.platform === 'win32' && runtime.arch === 'x64'
		&& basename(runtime.execPath).toLowerCase() === 'deepseek harness.exe'
		&& [join(resources, 'app.asar', 'dsh'), join(resources, 'app', 'dsh')].includes(runtimeDir)
		&& Boolean(runtime.env.LOCALAPPDATA && runtime.env.APPDATA && runtime.env.SystemRoot)
	return { supported, runtimeDir: installedHost ? runtimeDir : null, resources, install }
}

function directory() {
	return join(process.env.LOCALAPPDATA, 'dsh-versions', 'desktop')
}

export function desktopState() {
	try {
		const state = JSON.parse(readFileSync(join(directory(), 'status.json'), 'utf8').replace(/^\uFEFF/u, ''))
		if (state.status === 'starting' && !state.worker && Date.now() - state.at > 30_000) {
			return { status: 'failed', message: '[桌面] 切换助手未启动，请检查 PowerShell 和应用控制策略。', at: state.at }
		}
		if (state.worker) {
			try { process.kill(state.worker, 0) } catch (error) {
				if (error.code === 'ESRCH') return { status: 'failed', message: '[桌面] 切换助手已退出，请检查备份目录与桌面安装状态。', at: state.at }
			}
		}
		return state
	} catch { return { status: 'idle' } }
}

function installerName(version) {
	return `deepseek-harness-${version}-win-x64.exe`
}

export function desktopSnapshots() {
	try {
		return readdirSync(join(directory(), 'installers'), { withFileTypes: true }).flatMap((entry) => {
			const version = /^deepseek-harness-(.+)-win-x64\.exe$/u.exec(entry.name)?.[1]
			return entry.isFile() && desktopVersion(version) ? [{ version, usable: true }] : []
		})
	} catch { return [] }
}

let starting = false

export async function launchDesktopOperation({ desktop, operation, from, target, dshHome, historyFile }) {
	if (!desktop.supported || !desktopVersion(from)) throw new Error(DESKTOP_UNSUPPORTED)
	if (operation !== 'restart' && !desktopVersion(target)) throw new Error('桌面目标版本号无效')
	const root = directory()
	const status = desktopState().status
	if (starting || !['idle', 'done', 'failed'].includes(status)) throw new Error('已有桌面版本操作在运行')
	if (operation === 'restore' && !existsSync(join(root, 'installers', installerName(target)))) throw new Error('没有此版本的桌面安装包快照')
	const profileHome = resolve(process.cwd(), '..', '..')
	if (process.cwd() !== join(profileHome, 'profiles', 'desktop')) throw new Error('无法验证当前桌面 profile 路径')
	const config = {
		operation, from, target, install: desktop.install, executable: process.execPath, root, historyFile,
		dshHome: profileHome, dataHome: dshHome,
		userData: join(process.env.APPDATA, '@deepseek-ai', 'dsh-desktop'),
		quitMessage: DESKTOP_QUIT,
		taskName: `DSH-Versions-Desktop-${process.pid}-${Date.now()}`,
	}
	const payload = Buffer.from(JSON.stringify(config), 'utf8').toString('base64')
	const script = readFileSync(new URL('./desktop-worker.ps1', import.meta.url), 'utf8')
	const command = `$cfg = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${payload}')) | ConvertFrom-Json\n${script}`
	const encoded = Buffer.from(command, 'utf16le').toString('base64')
	const powershell = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
	if (encoded.length + powershell.length + 100 >= 32767) throw new Error('路径太长，无法启动桌面切换助手')
	// Desktop can own the entire Host process tree on shutdown. Launch the worker in
	// the signed-in user's Windows session through Task Scheduler instead.
	const schedule = [
		"$ErrorActionPreference = 'Stop'",
		'$task = $env:DSH_VERSIONS_TASK',
		"$arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand ' + $env:DSH_VERSIONS_WORKER",
		'$action = New-ScheduledTaskAction -Execute $env:DSH_VERSIONS_POWERSHELL -Argument $arguments -WorkingDirectory $env:SystemRoot',
		'$principal = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited',
		'$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)',
		'Register-ScheduledTask -TaskName $task -Action $action -Principal $principal -Settings $settings | Out-Null',
		'try { Start-ScheduledTask -TaskName $task } catch { Unregister-ScheduledTask -TaskName $task -Confirm:$false; throw }',
	].join('\n')
	starting = true
	try {
		mkdirSync(root, { recursive: true })
		const statusPath = join(root, 'status.json')
		writeFileSync(statusPath, JSON.stringify({ status: 'starting', message: '正在准备桌面版本操作…', at: Date.now() }))
		await new Promise((resolveLaunch, reject) => {
			execFile(powershell, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(schedule, 'utf16le').toString('base64')], {
				cwd: process.env.SystemRoot, windowsHide: true,
				env: { ...process.env, DSH_VERSIONS_TASK: config.taskName, DSH_VERSIONS_WORKER: encoded, DSH_VERSIONS_POWERSHELL: powershell },
			}, (error, _stdout, stderr) => {
				if (error) reject(new Error(`无法启动 Windows 桌面切换任务：${stderr.trim() || error.message}`))
				else resolveLaunch()
			})
		})
	} catch (error) {
		try { writeFileSync(join(root, 'status.json'), JSON.stringify({ status: 'failed', message: error.message, at: Date.now() })) } catch {}
		throw error
	} finally { starting = false }
}
