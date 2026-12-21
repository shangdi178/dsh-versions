/**
 * 零依赖 semver 范围判定（npm 常用子集）。
 *
 * dsh 第三方插件用 peerDependencies / engines.dsh 声明自己适配的 dsh 版本区间
 * （例：`"@deepseek-ai/dsh-agent": "^0.2.2-rc.1"`、`"engines": {"dsh": ">=0.2.2-rc.3 <0.3.0"}`）。
 * 升级 dsh 后要决定「哪个插件版本还能用」，就必须判断目标 dsh 版本是否落在区间内。
 * compare.js 只比较两个具体版本，这里补上「版本是否满足范围」。
 *
 * 支持：精确版本、^、~、>、>=、<、<=、* / x、通配（1.x、1.2.x）、
 * 空格分隔的 AND、|| 分隔的 OR。
 * 不支持：hyphen 范围（1.2.3 - 2.0.0）、npm 别名（npm:）、git URL。
 *
 * 与 npm 的预发布语义（includePrerelease）对齐：
 *   ^、~ 与通配范围的上界一律按 `<upper-0` 处理，上一级边界的预发布版
 *   （如 0.3.0-rc.x 对 ^0.2.0-rc.2）不命中。
 */
import { parseVersion, compareVersions } from './compare.js'

/** 比较符解析结果：{op, version} —— op 为 '' 表示精确匹配，'any' 表示任意版本。 */
function parseComparator(raw) {
	const text = String(raw).trim()
	if (text === '' || text === '*' || text === 'x' || text === 'X') return { op: 'any' }
	const m = /^(\^|~|>=|<=|>|<|=)?\s*(.+)$/u.exec(text)
	if (m === null) return null
	const op = m[1] ?? ''
	const rest = m[2].trim()
	// 通配版本：1.x / 1.2.x / 1.*（含可选预发布后缀）
	const w = /^(\d+)(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/u.exec(rest)
	if (w !== null) {
		const wildMinor = w[2] !== undefined && /[xX*]/u.test(w[2])
		const wildPatch = w[3] !== undefined && /[xX*]/u.test(w[3])
		if (wildMinor || wildPatch) {
			const major = Number(w[1])
			const minor = wildMinor ? null : Number(w[2])
			const lower = minor === null ? `${major}.0.0` : `${major}.${minor}.0`
			const upper = minor === null ? `${major + 1}.0.0` : `${major}.${minor + 1}.0`
			return { op: 'range', lower, upper }
		}
		// npm 允许省略段：`1` = 1.x，`1.2` = 1.2.x。这里补全后再判，
		// 否则会把合法的 `^0.2` 当成「无法解析」→ 误判插件不适配 → 无谓升级。
		if (w[3] === undefined) {
			const major = Number(w[1])
			const minor = w[2] === undefined ? null : Number(w[2])
			const lower = minor === null ? `${major}.0.0` : `${major}.${minor}.0`
			const upper = minor === null ? `${major + 1}.0.0` : `${major}.${minor + 1}.0`
			// 精确/空操作符按区间；`>` 与 `<=` 的省略写法在 npm 里按区间上界理解
			if (op === '' || op === '=') return { op: 'range', lower, upper }
			if (op === '>') return { op: '>=', version: upper }
			if (op === '<=') return { op: '<', version: upper }
			return { op, version: lower }
		}
	}
	if (parseVersion(rest) === null) return null
	return { op, version: rest }
}

/** caret（^）上界：0.x 收窄到次版本，0.0.x 收窄到补丁位。 */
function caretUpper(version) {
	const parsed = parseVersion(version)
	if (parsed === null) return null
	const [major, minor, patch] = parsed.core
	if (major > 0) return `${major + 1}.0.0`
	if (minor > 0) return `0.${minor + 1}.0`
	return `0.0.${patch + 1}`
}

/** tilde（~）上界：~1.2.3 → <1.3.0。 */
function tildeUpper(version) {
	const parsed = parseVersion(version)
	if (parsed === null) return null
	const [major, minor] = parsed.core
	return `${major}.${minor + 1}.0`
}

function comparatorOk(version, comp) {
	if (comp.op === 'any') return true
	if (comp.op === 'range') {
		// 上界加 -0：npm 把 `0.2.x` 展开为 `>=0.2.0 <0.3.0-0`，0.3.0 的预发布版不算命中
		return compareVersions(version, comp.lower) >= 0 && compareVersions(version, comp.upper + '-0') < 0
	}
	switch (comp.op) {
		case '':
		case '=':
			return compareVersions(version, comp.version) === 0
		case '>':
			return compareVersions(version, comp.version) > 0
		case '>=':
			return compareVersions(version, comp.version) >= 0
		case '<':
			return compareVersions(version, comp.version) < 0
		case '<=':
			return compareVersions(version, comp.version) <= 0
		case '^': {
			const upper = caretUpper(comp.version)
			if (upper === null) return false
			// 与 npm semver 的 includePrerelease 行为一致：^0.2.0-rc.2 的上界是 <0.3.0-0，
			// 不能把 0.3.0-rc.x 误判为满足（回归：dsh-ops@0.4.1 因此被错选为兼容版本）
			return compareVersions(version, comp.version) >= 0 && compareVersions(version, upper + '-0') < 0
		}
		case '~': {
			const upper = tildeUpper(comp.version)
			if (upper === null) return false
			return compareVersions(version, comp.version) >= 0 && compareVersions(version, upper + '-0') < 0
		}
		default:
			return false
	}
}

/**
 * 版本是否落在范围内。
 *
 * @param {string} version 具体版本，如 "0.2.2-rc.5"
 * @param {string} range 范围表达式，如 "^0.2.2-rc.2"、">=0.2.2-rc.3 <0.3.0"
 * @returns {boolean} 解析失败一律判 false（宁可漏判可用，也不误判可用）
 */
export function satisfies(version, range) {
	if (parseVersion(version) === null) return false
	if (typeof range !== 'string') return false
	const text = range.trim()
	if (text === '') return true
	for (const group of text.split('||')) {
		const parts = group.trim().split(/\s+/u).filter((c) => c !== '')
		if (parts.length === 0) continue
		let ok = true
		for (const part of parts) {
			const comp = parseComparator(part)
			// 无法解析的比较符视为不满足：宁可漏判，也不把「看不懂的约束」当成通过
			if (comp === null || !comparatorOk(version, comp)) {
				ok = false
				break
			}
		}
		if (ok) return true
	}
	return false
}

/**
 * 判断一组范围是否全部被满足（AND）。
 *
 * @param {string} version
 * @param {string[]} ranges
 * @returns {boolean}
 */
export function satisfiesAll(version, ranges) {
	return ranges.every((range) => satisfies(version, range))
}
