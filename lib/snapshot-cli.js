/**
 * dsh-versions 快照 CLI —— 供升级脚本在停服切换阶段调用：
 * 把已停止服务的旧安装目录原子移入版本快照（零拷贝），成功升级后快照保留，
 * 启动失败时由脚本把快照/备份移回。输出一行 JSON；用 exit 码表达结果。
 *
 * 用法：
 *   node snapshot-cli.js adopt --version <版本> --install-dir <dsh 安装目录>
 *                              --snapshots-dir <快照根> [--keep <保留数>]
 */
import { adoptInstallAsSnapshot } from './snapshot.js'

function arg(name) {
	const flag = '--' + name
	const i = process.argv.indexOf(flag)
	return i !== -1 ? process.argv[i + 1] : undefined
}

const cmd = process.argv[2]
const version = arg('version')
const installDir = arg('install-dir')
const snapshotsDir = arg('snapshots-dir')
const keepRaw = arg('keep')
const keep = keepRaw !== undefined && Number.isFinite(Number(keepRaw)) ? Number(keepRaw) : 5

if (cmd !== 'adopt' || !version || !installDir || !snapshotsDir) {
	console.log(JSON.stringify({ ok: false, moved: false, error: '用法：snapshot-cli.js adopt --version <v> --install-dir <dir> --snapshots-dir <dir> [--keep <n>]' }))
	process.exit(1)
}

try {
	const result = adoptInstallAsSnapshot({ installDir, snapshotsDir, version, keep })
	console.log(JSON.stringify(result))
	process.exit(result.ok ? 0 : 1)
} catch (error) {
	console.log(JSON.stringify({ ok: false, moved: false, error: error instanceof Error ? error.message : String(error) }))
	process.exit(1)
}
