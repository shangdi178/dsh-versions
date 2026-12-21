/**
 * dsh 升级 ↔ 插件版本联动对齐。
 *
 * 背景：dsh 升级到新版本线（如 0.2.2-rc.1 → 0.2.2-rc.5）后，profile 里按旧版本线
 * 钉住的第三方插件会集体失效——两类原因：
 *   A. 版本闸门：插件用 peerDependencies / engines.dsh 声明「只适配 dsh X.Y.Z 区间」，
 *      dsh 插件管理器在加载前就把它禁用（例：dsh-browser-use@0.2.2-rc.1 要求 dsh-brand 0.2.2-rc.1）。
 *   B. 导入面断裂：插件静态 import 了某个 @deepseek-ai/dsh-* 包的子路径，
 *      而新版本删掉了该导出（例：dsh-subagent 在 0.2.2-rc.2 起不再导出 ./internal），
 *      插件 import 直接抛 ERR_PACKAGE_PATH_NOT_EXPORTED。
 * 两类都会让「只升 dsh 不动插件」变成半残状态——本模块负责算出该升哪些插件、升到哪个版本。
 *
 * 做法：
 *   1. 读 profile 的 package.json + pnpm-workspace.yaml overrides，取已安装的第三方插件及版本；
 *   2. 对每个插件，用 registry 元数据（peerDependencies / engines.dsh）筛出「适配目标 dsh」的候选版本；
 *   3. 对当前版本做「导入面」体检（B 类），必要时下载候选版本 tarball 复检；
 *   4. 只改「在目标 dsh 下确实坏掉」的插件——已兼容的一律不动，避免把生态跳到最新造成二次事故；
 *   5. 写回 package.json 与 overrides（留备份），跑 pnpm install，失败则回滚文件并复装。
 *
 * 约定：dsh 的子包（dsh-agent / dsh-tools / dsh-subagent …）与 dsh 主程序同版本线发布，
 * 因此约束里 @deepseek-ai/dsh-* 的版本主体一律用目标 dsh 版本代入。
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { request as httpsRequest } from 'node:https'
import { execFile, execFileSync } from 'node:child_process'
import { compareVersions, parseVersion } from './compare.js'
import { satisfies } from './semver-range.js'
import { extractFromTar } from './compat.js'

export const REGISTRY = 'https://registry.npmjs.org'
export const REGISTRY_MIRROR = 'https://registry.npmmirror.com'
/** dsh 官方包前缀：既是框架子包，也是需要随版本线对齐的插件。 */
const DSH_SCOPE = '@deepseek-ai/dsh'
/** 框架主程序本身：由 dsh 升级流程负责，不在插件对齐范围内。 */
const FRAMEWORK_PKG = '@deepseek-ai/dsh'
const USER_AGENT = 'dsh-versions/0.6 (plugin align)'
const DOWNLOAD_TIMEOUT = 30_000

// ---------------------------------------------------------------------------
// profile 读取
// ---------------------------------------------------------------------------

/**
 * 读取 profile 的依赖声明与 overrides 原文。
 *
 * overrides 原文必须原样保留：本模块只做定点替换/插入，不重新序列化 YAML，
 * 避免把用户手写的注释与排版搅乱（这个文件里积累了多轮迁移注释）。
 */
export function readProfile(profileDir) {
	const pkgPath = join(profileDir, 'package.json')
	const pkg = existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, 'utf8')) : {}
	const workspacePath = join(profileDir, 'pnpm-workspace.yaml')
	const workspaceText = existsSync(workspacePath) ? readFileSync(workspacePath, 'utf8') : null
	return { dir: profileDir, pkgPath, pkg, workspacePath, workspaceText }
}

/** 依赖声明是否是「可由 registry 升级」的普通版本范围（排除本地/仓库/别名）。 */
function isUpgradableSpec(spec) {
	if (typeof spec !== 'string') return false
	if (spec === '' || spec === '*' || spec === 'latest') return false
	if (/^(link|file|workspace|git|github|https?|npm):/u.test(spec)) return false
	return true
}

/** 从 node_modules 读已安装版本。 */
function installedVersion(profileDir, name) {
	const path = join(profileDir, 'node_modules', ...name.split('/'), 'package.json')
	if (!existsSync(path)) return null
	try {
		const pkg = JSON.parse(readFileSync(path, 'utf8'))
		return typeof pkg.version === 'string' ? pkg.version : null
	} catch {
		return null
	}
}

/**
 * 收集 profile 里所有「可对齐」的插件。
 *
 * 覆盖两个来源：package.json 的 dependencies（含用户钉住的 @deepseek-ai/dsh-* 官方插件），
 * 以及 dsh.profile.bundles（框架基座包，随版本线发布）。
 * 本地 link:/file:/ 插件一律跳过——它们由用户自己维护，不该被自动改动。
 */
export function collectPlugins(profile) {
	const deps = { ...(profile.pkg.dependencies ?? {}) }
	const bundles = Array.isArray(profile.pkg?.dsh?.profile?.bundles) ? profile.pkg.dsh.profile.bundles : []
	for (const bundle of bundles) {
		if (typeof bundle === 'string' && deps[bundle] === undefined) deps[bundle] = '*'
	}
	const out = []
	for (const [name, spec] of Object.entries(deps)) {
		if (name === FRAMEWORK_PKG) continue
		if (!isUpgradableSpec(spec)) continue
		const version = installedVersion(profile.dir, name)
		if (version === null) continue
		out.push({ name, spec, version })
	}
	out.sort((a, b) => a.name.localeCompare(b.name))
	return out
}

// ---------------------------------------------------------------------------
// 约束判定
// ---------------------------------------------------------------------------

/**
 * 提取插件对 dsh 版本的全部约束。
 *
 * - peerDependencies 里 @deepseek-ai/dsh* 的条目：要求子包版本落在区间内；
 * - engines.dsh：直接约束 dsh 主程序版本。
 * @returns {{range: string, kind: string}[]}
 */
export function dshConstraints(manifest) {
	const out = []
	const peer = manifest?.peerDependencies ?? {}
	for (const [name, range] of Object.entries(peer)) {
		if (!name.startsWith(DSH_SCOPE)) continue
		if (typeof range !== 'string') continue
		out.push({ range, kind: `peer:${name}` })
	}
	const engines = manifest?.engines ?? {}
	if (typeof engines.dsh === 'string') out.push({ range: engines.dsh, kind: 'engines.dsh' })
	return out
}

/**
 * 判断目标 dsh 版本是否满足全部约束。
 * @returns {{ok: boolean, failed: {range: string, kind: string}[]}}
 */
export function checkConstraints(dshVersion, constraints) {
	const failed = constraints.filter((c) => !satisfies(dshVersion, c.range))
	return { ok: failed.length === 0, failed }
}

/**
 * 在候选版本中挑「最新的、适配目标 dsh 的」那个。
 *
 * @param {Record<string, object>} versions registry 元数据里的 versions 映射
 * @param {string} dshVersion 目标 dsh 版本
 * @returns {{version: string, manifest: object, constraints: object[]}|null}
 */
export function pickCompatibleVersion(versions, dshVersion) {
	const candidates = Object.entries(versions ?? {})
		.filter(([version, manifest]) => parseVersion(version) !== null && manifest !== null && typeof manifest === 'object' && manifest.stub !== true)
		.sort((a, b) => compareVersions(b[0], a[0]) ?? 0)
	for (const [version, manifest] of candidates) {
		const constraints = dshConstraints(manifest)
		if (checkConstraints(dshVersion, constraints).ok) return { version, manifest, constraints }
	}
	return null
}

// ---------------------------------------------------------------------------
// 导入面体检（B 类断裂）
// ---------------------------------------------------------------------------

/**
 * 去掉 JS 的行注释与块注释，保留字符串/模板字面量内部的 `//` 与 `/*`。
 * 导入面扫描前先过一遍，避免注释里的示例说明被误判成真实导入。
 */
function stripComments(src) {
	let out = ''
	let i = 0
	let quote = null // "'" | '"' | "`" | null
	let braceDepth = 0 // 模板字面量里 ${} 的嵌套深度
	while (i < src.length) {
		const ch = src[i]
		const next = src[i + 1]
		if (quote === null) {
			if (ch === '/' && next === '/') {
				i += 2
				while (i < src.length && src[i] !== '\n') { out += ' '; i += 1 }
				continue
			}
			if (ch === '/' && next === '*') {
				i += 2
				while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
					out += src[i] === '\n' ? '\n' : ' '
					i += 1
				}
				i += 2
				continue
			}
			if (ch === "'" || ch === '"') { quote = ch; out += ch; i += 1; continue }
			if (ch === '`') { quote = '`'; braceDepth = 0; out += ch; i += 1; continue }
			out += ch; i += 1; continue
		}
		if (ch === '\\') { out += ch + (next ?? ''); i += 2; continue }
		if (quote === '`' && ch === '$' && next === '{') {
			braceDepth += 1; out += ch + next; i += 2; continue
		}
		if (quote === '`' && ch === '}' && braceDepth > 0) {
			braceDepth -= 1; out += ch; i += 1; continue
		}
		if (ch === quote && braceDepth === 0) { quote = null; out += ch; i += 1; continue }
		out += ch; i += 1
	}
	return out
}

/** 扫描源码中真正作为模块说明符出现的 @deepseek-ai/dsh* 导入（含子路径）。 */
export function scanDshImports(source) {
	const found = new Set()
	const text = stripComments(String(source))
	// 只认四种真实模块位置：from 'x' / import('x') / require('x') / import 'x'。
	// 不能匹配任意字符串字面量——插件里把包名当普通常量串用是很常见的（描述符、日志前缀等）。
	const re = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s*)(['"])(@deepseek-ai\/dsh[^'"]*)\1/gu
	let m
	while ((m = re.exec(text)) !== null) found.add(m[2])
	return found
}

/** 把导入说明符拆成 {pkg, subpath}：'@deepseek-ai/dsh-subagent/internal' → pkg + './internal'。 */
export function splitSpecifier(specifier) {
	const parts = specifier.split('/')
	const pkg = parts.slice(0, 2).join('/')
	const rest = parts.slice(2).join('/')
	return { pkg, subpath: rest === '' ? '.' : './' + rest }
}

/**
 * 目标版本的导出表是否仍允许该子路径。
 *
 * 只判「键是否存在」，不展开条件（import/require/types）——对断裂检测来说足够了：
 * 我们要回答的是「这个子路径还在不在」，而不是「哪个条件下走哪个文件」。
 * @returns {boolean|null} null = 无法判定（没有 exports 字段等），调用方应放行
 */
export function exportsAllows(manifest, subpath) {
	const exportsMap = manifest?.exports
	if (exportsMap === undefined || exportsMap === null) return null
	// 字符串/数组形式只覆盖 "." 一个入口
	if (typeof exportsMap === 'string' || Array.isArray(exportsMap)) return subpath === '.'
	if (typeof exportsMap !== 'object') return null
	const keys = Object.keys(exportsMap)
	// 条件对象（{"import": "...", "require": "..."}）而不是子路径映射 → 只覆盖 "."
	const isConditionObject = keys.length > 0 && keys.every((key) => !key.startsWith('.'))
	if (isConditionObject) return subpath === '.'
	if (subpath === '.') return Object.prototype.hasOwnProperty.call(exportsMap, '.')
	if (Object.prototype.hasOwnProperty.call(exportsMap, subpath)) return true
	for (const key of keys) {
		if (key.endsWith('/*') && subpath.startsWith(key.slice(0, -1))) return true
	}
	return false
}

/** 读取本地插件包里的 JS 源码（lib/ 与根 index.js）。 */
export function readLocalSources(pkgDir) {
	const files = []
	const collect = (dir) => {
		if (!existsSync(dir)) return
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const full = join(dir, entry.name)
			if (entry.isDirectory()) {
				if (entry.name === 'node_modules') continue
				collect(full)
			} else if (entry.isFile() && /\.m?js$/u.test(entry.name)) {
				try {
					files.push(readFileSync(full, 'utf8'))
				} catch {}
			}
		}
	}
	collect(join(pkgDir, 'lib'))
	for (const name of ['index.js', 'main.js']) {
		const path = join(pkgDir, name)
		if (existsSync(path)) {
			try {
				files.push(readFileSync(path, 'utf8'))
			} catch {}
		}
	}
	return files.join('\n')
}

// ---------------------------------------------------------------------------
// 网络
// ---------------------------------------------------------------------------

function download(url, timeoutMs = DOWNLOAD_TIMEOUT) {
	return new Promise((resolve, reject) => {
		const req = httpsRequest(url, { method: 'GET', headers: { 'user-agent': USER_AGENT, accept: '*/*' }, timeout: timeoutMs }, (res) => {
			if (res.statusCode >= 300 && res.statusCode <= 308 && typeof res.headers.location === 'string') {
				res.resume()
				const next = new URL(res.headers.location, url).toString()
				resolve(download(next, timeoutMs))
				return
			}
			if (res.statusCode !== 200) {
				res.resume()
				reject(new Error(`HTTP ${res.statusCode}`))
				return
			}
			const chunks = []
			res.on('data', (chunk) => chunks.push(chunk))
			res.on('end', () => resolve(Buffer.concat(chunks)))
		})
		req.on('error', reject)
		req.on('timeout', () => req.destroy(new Error('下载超时')))
		req.end()
	})
}

async function downloadJson(url) {
	const buf = await download(url)
	try {
		return JSON.parse(buf.toString('utf8'))
	} catch {
		throw new Error('registry 返回不是 JSON')
	}
}

/** packument 缓存：同一插件的元数据在一次对齐流程里只取一次。 */
const packumentCache = new Map()

export async function fetchPackument(name, registries = [REGISTRY, REGISTRY_MIRROR]) {
	if (packumentCache.has(name)) return packumentCache.get(name)
	const encoded = name.replace('/', '%2F')
	let lastError = null
	for (const base of registries) {
		try {
			const doc = await downloadJson(`${base}/${encoded}`)
			packumentCache.set(name, doc)
			return doc
		} catch (error) {
			lastError = error
		}
	}
	throw lastError ?? new Error('registry 不可达')
}

/** 下载插件某个版本的 tarball，解出入口源码。 */
export async function fetchPluginSource(name, version) {
	const encoded = name.replace('/', '%2F')
	// tarball 文件名只取包名最后一段：@scope/pkg → pkg-1.0.0.tgz，pkg → pkg-1.0.0.tgz
	const leaf = name.split('/').pop()
	const file = `${leaf}-${version}.tgz`
	let lastError = null
	for (const base of [REGISTRY, REGISTRY_MIRROR]) {
		try {
			const buf = await download(`${base}/${encoded}/-/${file}`)
			const tar = gunzipSync(buf)
			for (const path of ['package/lib/index.js', 'package/index.js', 'package/lib/main.js']) {
				const source = extractFromTar(tar, path)
				if (source !== null) return source
			}
			return ''
		} catch (error) {
			lastError = error
		}
	}
	throw lastError ?? new Error('插件 tarball 下载失败')
}

/** 取目标 dsh 版本下某个 @deepseek-ai/dsh-* 子包的导出表。 */
export async function fetchSubPackageManifest(pkg, dshVersion) {
	try {
		const doc = await fetchPackument(pkg)
		return doc?.versions?.[dshVersion] ?? null
	} catch {
		return null
	}
}

// ---------------------------------------------------------------------------
// 计划
// ---------------------------------------------------------------------------

/**
 * 为单个插件算出「目标 dsh 版本下该用哪个版本」。
 *
 * 只在当前版本确实坏掉时才给出升级建议——已兼容的插件一律保持不动，
 * 避免一次 dsh 升级顺带把整个生态跳到最新版（那是另一次事故的配方）。
 *
 * @param {{name: string, version: string}} plugin
 * @param {string} dshVersion
 * @param {{log?: (msg: string) => void}} opts
 */
export async function planPlugin(plugin, dshVersion, opts = {}) {
	const log = opts.log ?? (() => {})
	const result = { name: plugin.name, current: plugin.version, action: 'keep', candidate: null, reason: '', missingSubpaths: [] }
	// 闸门 A：当前版本的声明是否仍适配目标 dsh
	let currentManifest = null
	try {
		const doc = await fetchPackument(plugin.name)
		currentManifest = doc?.versions?.[plugin.version] ?? null
	} catch (error) {
		result.action = 'unknown'
		result.reason = `读取 ${plugin.name} 的 registry 元数据失败：${error instanceof Error ? error.message : String(error)}`
		return result
	}
	const currentConstraints = dshConstraints(currentManifest ?? {})
	const gateA = checkConstraints(dshVersion, currentConstraints)
	// 闸门 B：当前版本导入的 dsh 子路径是否还在
	const missing = await findMissingSubpaths(plugin, dshVersion, opts)
	result.missingSubpaths = missing
	if (gateA.ok && missing.length === 0) {
		result.reason = '当前版本在目标 dsh 下可用'
		return result
	}
	// 需要升级：找一个既满足闸门 A、又通过闸门 B 的候选版本
	const doc = await fetchPackument(plugin.name)
	const versions = doc?.versions ?? {}
	const ordered = Object.entries(versions)
		.filter(([version, manifest]) => parseVersion(version) !== null && manifest?.stub !== true)
		.sort((a, b) => compareVersions(b[0], a[0]) ?? 0)
	let fallback = null
	for (const [version, manifest] of ordered) {
		const constraints = dshConstraints(manifest)
		const ok = checkConstraints(dshVersion, constraints)
		if (!ok.ok) continue
		if (fallback === null) fallback = { version, manifest }
		if (version === plugin.version) continue
		const stillBroken = await findMissingSubpaths({ ...plugin, version }, dshVersion, { ...opts, sourceOverride: await fetchPluginSource(plugin.name, version) })
		if (stillBroken.length === 0) {
			result.action = 'upgrade'
			result.candidate = version
			result.reason = gateA.ok
				? `当前版本导入了已被新 dsh 删除的子路径（${missing.join('、')}）`
				: `当前版本声明的 dsh 适配区间与目标版本不符（${gateA.failed.map((f) => f.kind + ' ' + f.range).join('；')}）`
			return result
		}
	}
	if (fallback !== null && fallback.version !== plugin.version) {
		result.action = 'blocked'
		result.candidate = fallback.version
		result.reason = '没有找到同时通过版本闸门与导入面检查的版本；最新可用候选仍存在导入面断裂'
		return result
	}
	result.action = 'blocked'
	result.reason = gateA.ok
		? `当前版本导入了已被新 dsh 删除的子路径（${missing.join('、')}），且没有更高版本可换`
		: `当前版本不适配目标 dsh（${gateA.failed.map((f) => f.kind + ' ' + f.range).join('；')}），且没有更高版本可换`
	return result
}

/**
 * 找出该插件版本在目标 dsh 下会断裂的导入子路径。
 *
 * @param {{name: string, version: string}} plugin
 * @param {string} dshVersion
 * @param {{sourceOverride?: string, log?: (msg: string) => void}} opts
 * @returns {Promise<string[]>} 断裂的说明符列表（空数组 = 没断裂）
 */
export async function findMissingSubpaths(plugin, dshVersion, opts = {}) {
	let source = opts.sourceOverride
	if (source === undefined) {
		const pkgDir = join(opts.profileDir ?? '', 'node_modules', ...plugin.name.split('/'))
		if (pkgDir === '' || !existsSync(pkgDir)) return []
		source = readLocalSources(pkgDir)
	}
	const specifiers = scanDshImports(source)
	if (specifiers.size === 0) return []
	const missing = []
	for (const specifier of specifiers) {
		const { pkg, subpath } = splitSpecifier(specifier)
		if (pkg === FRAMEWORK_PKG) continue
		const manifest = await fetchSubPackageManifest(pkg, dshVersion)
		if (manifest === null) continue
		const allowed = exportsAllows(manifest, subpath)
		if (allowed === false) missing.push(specifier)
	}
	return missing
}

// ---------------------------------------------------------------------------
// 写回 profile
// ---------------------------------------------------------------------------

/** 保持原有写法风格：原值是精确版本就写精确版本，是 ^ 就仍写 ^。 */
export function nextSpec(currentSpec, version) {
	if (typeof currentSpec === 'string' && currentSpec.startsWith('^')) return '^' + version
	if (typeof currentSpec === 'string' && currentSpec.startsWith('~')) return '~' + version
	return version
}

/**
 * 更新 pnpm-workspace.yaml 的 overrides。
 *
 * 只做定点替换/插入，不重新序列化 YAML——文件里有用户手写的迁移注释，重新序列化会毁掉它们。
 * 键的引号风格也原样保留（用户写 `dsh-x: 1.0.0` 就还写不带引号的）。
 * 只在 overrides: 块内动手，避免误改 packages: / peerDependencyRules: 里的同名键。
 *
 * @param {string} text
 * @param {Record<string, string>} changes 包名 → 目标版本
 * @returns {string}
 */
export function updateWorkspaceOverrides(text, changes) {
	const lines = text.split('\n')
	const start = lines.findIndex((line) => /^overrides:[ \t]*$/u.test(line))
	if (start === -1) return text
	// 块结束：下一条顶格且不是注释/空行的行
	let end = lines.length
	for (let i = start + 1; i < lines.length; i += 1) {
		const line = lines[i]
		if (line.trim() === '' || line.trimStart().startsWith('#')) continue
		if (!/^\s/u.test(line)) {
			end = i
			break
		}
	}
	const missing = []
	for (const [name, version] of Object.entries(changes)) {
		const line = new RegExp(`^(\\s*)('${escapeRe(name)}'|"${escapeRe(name)}"|${escapeRe(name)})(\\s*:\\s*)([^#\\n]*)$`, 'u')
		let replaced = false
		for (let i = start + 1; i < end; i += 1) {
			const hit = line.exec(lines[i])
			if (hit === null) continue
			lines[i] = `${hit[1]}${hit[2]}${hit[3]}${version}`
			replaced = true
			break
		}
		if (!replaced) missing.push({ name, version })
	}
	if (missing.length > 0) {
		// 统一插到 overrides: 块首行，保持 changes 的键序（逐个插入会让顺序反过来）
		const block = missing.map(({ name, version }) => `  '${name}': ${version}`)
		lines.splice(start + 1, 0, ...block)
	}
	return lines.join('\n')
}

function escapeRe(s) {
	return String(s).replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
}

/**
 * 把对齐结果写进 profile 文件（package.json + pnpm-workspace.yaml）。
 * @returns {{files: {path: string, before: string|null, after: string|null}[]}}
 */
export function writeProfileUpdates(profile, changes) {
	const files = []
	if (Object.keys(changes).length === 0) return { files }
	const deps = { ...(profile.pkg.dependencies ?? {}) }
	let pkgChanged = false
	for (const [name, version] of Object.entries(changes)) {
		const spec = nextSpec(deps[name], version)
		if (deps[name] === spec) continue
		deps[name] = spec
		pkgChanged = true
	}
	if (pkgChanged) {
		const before = readFileSync(profile.pkgPath, 'utf8')
		const after = JSON.stringify({ ...profile.pkg, dependencies: deps }, null, 2) + '\n'
		writeFileSync(profile.pkgPath, after, 'utf8')
		files.push({ path: profile.pkgPath, before, after })
	}
	if (profile.workspaceText !== null && profile.workspacePath !== null) {
		const after = updateWorkspaceOverrides(profile.workspaceText, changes)
		if (after !== profile.workspaceText) {
			writeFileSync(profile.workspacePath, after, 'utf8')
			files.push({ path: profile.workspacePath, before: profile.workspaceText, after })
		}
	}
	return { files }
}

/** 还原写回前的文件内容。 */
export function restoreProfileFiles(files) {
	for (const file of files) {
		if (file.before === null) continue
		try {
			writeFileSync(file.path, file.before, 'utf8')
		} catch {}
	}
}

// ---------------------------------------------------------------------------
// 安装
// ---------------------------------------------------------------------------

/**
 * 解析 dsh 主程序入口（lib/bin.js）。
 *
 * 升级脚本会显式传进来；但 CLI 也可能被手工调用（`node plugin-align-cli.js align ...`），
 * 此时必须自己找得到——找不到就直接报错，绝不拿一个占位路径去跑安装。
 *
 * 查找顺序：显式入参 → 环境变量 DSH_BIN → 常见全局安装位置 → `npm root -g`。
 *
 * @param {string} [explicit]
 * @returns {string|null}
 */
export function resolveDshBin(explicit) {
	if (typeof explicit === 'string' && explicit.trim() !== '' && existsSync(explicit)) return explicit
	const fromEnv = process.env.DSH_BIN?.trim()
	if (fromEnv && existsSync(fromEnv)) return fromEnv
	const rel = join('@deepseek-ai', 'dsh', 'lib', 'bin.js')
	const candidates = [
		join(dirname(process.execPath), 'node_modules', rel),
		join(dirname(process.execPath), '..', 'lib', 'node_modules', rel),
		process.env.APPDATA ? join(process.env.APPDATA, 'npm', 'node_modules', rel) : null,
		'/usr/local/lib/node_modules/@deepseek-ai/dsh/lib/bin.js',
		'/usr/lib/node_modules/@deepseek-ai/dsh/lib/bin.js',
	]
	for (const candidate of candidates) {
		if (candidate !== null && existsSync(candidate)) return candidate
	}
	try {
		const root = execFileSync('npm', ['root', '-g'], { encoding: 'utf8', timeout: 15_000, windowsHide: true }).trim()
		const found = join(root, rel)
		if (existsSync(found)) return found
	} catch {}
	return null
}

/**
 * 跑 pnpm install 装好对齐后的插件。
 *
 * @param {{dshBin: string, profile: string, cwd: string, timeoutMs?: number}} opts
 * @returns {Promise<{ok: boolean, code: number|null, output: string}>}
 */
export function runInstall(opts) {
	return new Promise((resolve) => {
		if (typeof opts.dshBin !== 'string' || opts.dshBin === '' || !existsSync(opts.dshBin)) {
			resolve({ ok: false, code: null, output: `找不到 dsh 入口（${opts.dshBin ?? '未提供'}），无法执行插件安装` })
			return
		}
		const args = [opts.dshBin, 'plugin', '--profile', opts.profile, 'install']
		execFile(process.execPath, args, { cwd: opts.cwd, timeout: opts.timeoutMs ?? 15 * 60_000, windowsHide: true, maxBuffer: 32 * 1024 * 1024 }, (error, stdout, stderr) => {
			resolve({
				ok: !error,
				code: error?.code ?? 0,
				output: `${stdout ?? ''}\n${stderr ?? ''}`.trim(),
			})
		})
	})
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------

/**
 * 对齐 profile 插件到目标 dsh 版本。
 *
 * @param {{
 *   profileDir: string, profile?: string, dshVersion: string, dshBin?: string,
 *   apply?: boolean, log?: (msg: string) => void
 * }} opts
 * @returns {Promise<object>} 报告
 */
export async function alignPlugins(opts) {
	const log = opts.log ?? (() => {})
	const profile = readProfile(opts.profileDir)
	const plugins = collectPlugins(profile)
	const results = []
	for (const plugin of plugins) {
		let plan
		try {
			plan = await planPlugin(plugin, opts.dshVersion, { log, profileDir: opts.profileDir })
		} catch (error) {
			plan = { name: plugin.name, current: plugin.version, action: 'unknown', candidate: null, reason: `检查失败：${error instanceof Error ? error.message : String(error)}`, missingSubpaths: [] }
		}
		results.push(plan)
	}
	const changes = {}
	for (const plan of results) {
		if (plan.action === 'upgrade' && plan.candidate !== null) changes[plan.name] = plan.candidate
	}
	const report = {
		ok: true,
		at: Date.now(),
		target: opts.dshVersion,
		profile: opts.profile ?? 'web',
		applied: false,
		plugins: results,
		changes,
	}
	if (opts.apply !== true || Object.keys(changes).length === 0) {
		report.ok = true
		return report
	}
	// 写回文件 → 装 → 复检；任一步失败就还原文件并复装回原状态
	const { files } = writeProfileUpdates(profile, changes)
	log(`已改写 ${files.length} 个 profile 文件，准备安装`)
	const install = await runInstall({ dshBin: opts.dshBin, profile: report.profile, cwd: opts.profileDir })
	if (!install.ok) {
		restoreProfileFiles(files)
		const revert = await runInstall({ dshBin: opts.dshBin, profile: report.profile, cwd: opts.profileDir })
		report.ok = false
		report.applied = false
		report.error = '插件安装失败，已回滚 profile 文件'
		report.installOutput = install.output
		report.rollbackOk = revert.ok
		return report
	}
	report.applied = true
	report.installOutput = install.output
	// 复检：装完再判一次，确认真的对齐了
	const after = readProfile(opts.profileDir)
	for (const plan of results) {
		if (plan.action !== 'upgrade') continue
		const now = installedVersion(opts.profileDir, plan.name)
		plan.installed = now
		plan.applied = now === plan.candidate
	}
	return report
}
