/**
 * dsh-versions 插件对齐 CLI —— 供升级脚本在「旧服务已停」与「新服务拉起」之间调用，
 * 把 profile 里的第三方插件对齐到新 dsh 版本（否则新 dsh 起来后是一堆加载不了的插件）。
 *
 * 用法：
 *   node plugin-align-cli.js align --target <版本> --profile <profile 名>
 *                                  [--profile-dir <目录>] [--dsh-bin <dsh bin.js>]
 *                                  [--report <报告文件>] [--dry-run]
 *
 * 输出一行 JSON；绝不抛异常（用 exit 码表达结果）。
 */
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'
import { writeFileSync, mkdirSync } from 'node:fs'
import { alignPlugins, resolveDshBin } from './plugin-align.js'

function arg(name) {
	const flag = '--' + name
	const i = process.argv.indexOf(flag)
	return i !== -1 ? process.argv[i + 1] : undefined
}

const target = arg('target')
const profile = arg('profile') ?? 'web'
const dshHome = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')
const profileDir = arg('profile-dir') ?? join(dshHome, 'profiles', profile)
const reportFile = arg('report')
const dryRun = process.argv.includes('--dry-run')

if (!target) {
	console.log(JSON.stringify({ ok: false, error: '缺少参数：--target' }))
	process.exit(1)
}

try {
	// 只预演时不需要装，也就不用解析 dsh 入口；真要对齐时找不到入口必须报错，
	// 而不是拿占位路径去跑一个注定失败的 install。
	const dshBin = dryRun ? arg('dsh-bin') : resolveDshBin(arg('dsh-bin'))
	if (!dryRun && !dshBin) {
		console.log(JSON.stringify({ ok: false, error: '找不到 dsh 入口（可用 --dsh-bin 指定）' }))
		process.exit(1)
	}
	const report = await alignPlugins({
		profileDir,
		profile,
		dshVersion: target,
		dshBin: dshBin ?? undefined,
		apply: !dryRun,
		log: (msg) => console.log('[align] ' + msg),
	})
	if (reportFile) {
		try {
			mkdirSync(dirname(reportFile), { recursive: true })
			writeFileSync(reportFile, JSON.stringify(report, null, 2), 'utf8')
		} catch {}
	}
	console.log(JSON.stringify(report))
	process.exit(report.ok === false ? 1 : 0)
} catch (error) {
	console.log(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }))
	process.exit(1)
}
