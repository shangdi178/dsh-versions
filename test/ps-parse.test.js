import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { __builders } from '../lib/index.js'

const { buildUpgradeScript, buildRelaunchScript } = __builders

const p = {
	stateFile: 'C:\\Users\\t\\.dsh\\dsh-versions\\upgrade-state.txt',
	logFile: 'C:\\Users\\t\\.dsh\\dsh-versions\\upgrade.log',
	historyFile: 'C:\\Users\\t\\.dsh\\dsh-versions\\history.jsonl',
	dshDir: 'C:\\Users\\t\\AppData\\Roaming\\npm\\node_modules\\@deepseek-ai\\dsh',
	rollbackDir: 'C:\\Users\\t\\.dsh\\dsh-versions\\backups\\0.1.1-rc.2-2026-01-01\\dsh-package-backup',
	backupDir: 'C:\\Users\\t\\.dsh\\dsh-versions\\backups\\0.1.1-rc.2-2026-01-01',
	snapshotsDir: 'C:\\Users\\t\\.dsh\\dsh-versions\\snapshots',
	snapshotCliJs: 'C:\\Users\\t\\dsh-versions\\lib\\snapshot-cli.js',
	snapshotKeep: 5,
	nodePath: 'C:\\Program Files\\nodejs\\node.exe',
	npmCliJs: 'C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js',
	npmPrefix: 'C:\\Users\\t\\AppData\\Roaming\\npm',
	shimCliJs: 'C:\\Users\\t\\dsh-versions\\lib\\shim-cli.js',
	dshHome: 'C:\\Users\\t\\.dsh',
	dataDir: 'C:\\Users\\t\\.dsh\\dsh-versions',
	backupRoot: 'C:\\Users\\t\\.dsh\\dsh-versions\\backups',
	binPath: 'C:\\Users\\t\\AppData\\Roaming\\npm\\node_modules\\@deepseek-ai\\dsh\\lib\\bin.js',
	port: 3080,
	target: '0.1.2-alpha.3',
	from: '0.1.1-rc.2',
	taskName: 'DSH-VER-Upgrade-123',
	alignCliJs: 'C:\\Users\\t\\dsh-versions\\lib\\plugin-align-cli.js',
	alignReport: 'C:\\Users\\t\\.dsh\\dsh-versions\\plugin-align.json',
	profileName: 'web',
	profileDir: 'C:\\Users\\t\\.dsh\\profiles\\web',
}

/**
 * 用 PowerShell 自带 AST 解析器做纯语法校验（不执行脚本）。
 *
 * 脚本内容走 stdin 交给 ParseInput，**不落盘**：本机安全软件会拦截并删除新写出的
 * `.ps1`（实测写完后文件直接消失、或读时报 Access denied），落盘方案会给出与语法无关的假失败。
 */
function assertParses(source) {
	const command = [
		'[Console]::InputEncoding = New-Object System.Text.UTF8Encoding $false',
		'$src = [Console]::In.ReadToEnd()',
		'$tokens = $null; $errors = $null',
		'[System.Management.Automation.Language.Parser]::ParseInput($src, [ref]$tokens, [ref]$errors) | Out-Null',
		'if ($errors.Count -gt 0) { $errors | ForEach-Object { $_.Extent.StartLineNumber.ToString() + ": " + $_.Message }; exit 1 }',
	].join('; ')
	try {
		execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { input: source, stdio: ['pipe', 'pipe', 'pipe'] })
	} catch (error) {
		if (error?.code === 'EPERM') throw error
		const detail = String(error?.stdout ?? '') + String(error?.stderr ?? '')
		throw new Error(`PowerShell AST 解析失败：${detail.trim() || error.message}`)
	}
}

test('PowerShell 5.1 可解析 CLI 和桌面脚本', { skip: process.platform !== 'win32' }, (t) => {
	const desktop = readFileSync(new URL('../lib/desktop-worker.ps1', import.meta.url), 'utf8')
	for (const [label, source] of [['升级', buildUpgradeScript({ ...p, npmPrefix: 'C:\\with spaces' })], ['重启', buildRelaunchScript(p)], ['桌面', desktop]]) {
		try {
			assertParses(source)
		} catch (error) {
			// 受限沙箱会禁止 spawn 子进程：此时跳过，不把环境限制误报成脚本语法错误
			if (error?.code === 'EPERM') {
				t.skip('当前沙箱禁止启动 PowerShell 子进程，跳过 AST 校验')
				return
			}
			throw new Error(`${label}脚本语法错误：${error.message}`)
		}
	}
})

test('升级脚本包含插件对齐阶段（在 shim 之后、重启之前）', () => {
	const script = buildUpgradeScript(p)
	const align = script.indexOf("SetState 'aligning'")
	assert.ok(align > 0, '缺少 aligning 阶段')
	assert.ok(script.indexOf("SetState 'shim'") < align, '插件对齐应在垫片应用之后')
	assert.ok(align < script.indexOf("SetState 'relaunching'"), '插件对齐应在重启之前')
	assert.ok(script.includes('plugin-align-cli.js'), '未调用插件对齐 CLI')
	assert.ok(script.includes("'--target'"), '未传 --target')
	assert.ok(script.includes('plugin-align.json'), '未传报告文件路径')
})

test('未配置对齐参数时降级为注释，不产生半截脚本', () => {
	const script = buildUpgradeScript({ ...p, alignCliJs: undefined, profileDir: undefined })
	assert.ok(script.includes('插件对齐 CLI 未配置'), '缺少降级注释')
	assert.ok(!script.includes("SetState 'aligning'"), '不应出现半截对齐阶段')
})
