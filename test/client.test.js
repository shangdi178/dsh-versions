import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

/** 用最小化的假 React（不渲染 DOM）加载 lib/client.js，验证模块结构、词典与组件初始渲染。 */
function loadClient() {
	const code = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
	const fakeReact = {
		createElement(type, props, ...children) {
			return { type, props: props ?? {}, children }
		},
		useState(init) {
			return [typeof init === 'function' ? init() : init, () => {}]
		},
		useEffect() {},
		useCallback(fn) {
			return fn
		},
		useRef(value) {
			return { current: value }
		},
	}
	let loaded = null
	const document = {
		querySelector: () => null,
		createElement: () => ({ dataset: {}, textContent: '' }),
		head: { appendChild() {} },
	}
	const window = {
		__ModuleLoader__: {
			load(entry) {
				loaded = entry
			},
		},
	}
	vm.runInNewContext(code, { window, document, console, setTimeout, clearInterval, setInterval })
	assert.ok(loaded !== null, 'client.js 应通过 __ModuleLoader__.load 注册')
	assert.equal(loaded.id, 'dsh-versions')
	const mod = loaded.factory((name) => {
		if (name === 'react') return fakeReact
		throw new Error('unexpected require: ' + name)
	})
	return mod
}

function walk(node, visit) {
	if (node === null || node === undefined || node === false || node === true) return
	if (Array.isArray(node)) {
		for (const child of node) walk(child, visit)
		return
	}
	if (typeof node !== 'object') {
		visit({ text: String(node) })
		return
	}
	visit(node)
	if (typeof node.type === 'function') {
		walk(node.type(node.props), visit)
		return
	}
	for (const child of node.children ?? []) walk(child, visit)
}

function textOf(node) {
	const parts = []
	walk(node, (item) => {
		if (item.text !== undefined) parts.push(item.text)
	})
	return parts.join(' ')
}

function findNodes(node, predicate) {
	const found = []
	walk(node, (item) => {
		if (item.text === undefined && predicate(item)) found.push(item)
	})
	return found
}

const mod = loadClient()
const zh = mod.__dicts.zh
const en = mod.__dicts.en
const t = (key) => (zh[key] !== undefined ? zh[key] : key)

test('词典：中英 key 完全对齐，历史结果嵌套 key 也一致', () => {
	const zhKeys = Object.keys(zh).sort()
	const enKeys = Object.keys(en).sort()
	assert.deepEqual(enKeys, zhKeys, 'zh / en 词典 key 必须一一对应')
	assert.deepEqual(Object.keys(en.historyResult).sort(), Object.keys(zh.historyResult).sort())
	for (const key of zhKeys) {
		if (key === 'historyResult') continue
		assert.equal(typeof zh[key], 'string', `zh.${key} 应为字符串`)
		assert.equal(typeof en[key], 'string', `en.${key} 应为字符串`)
		assert.ok(zh[key].length > 0 || key === 'bannerIdle', `zh.${key} 不应为空`)
		assert.ok(en[key].length > 0 || key === 'bannerIdle', `en.${key} 不应为空`)
	}
})

test('apply：注册中英词典与 settings.section 独立分区', () => {
	const calls = { locale: null, slot: null, effect: 0 }
	const ctx = {
		effect(fn) { calls.effect += 1; fn() },
		locale: {
			register(ns, dicts) { calls.locale = { ns, dicts } },
			bind() { return t },
		},
		slots: {
			inject(name, fn) { assert.equal(name, 'settings.section'); fn() },
			register(options, component) { calls.slot = { options, component } },
		},
	}
	mod.apply(ctx)
	assert.equal(calls.effect, 1)
	assert.equal(calls.locale.ns, 'dsh-versions')
	assert.equal(calls.locale.dicts.zh, zh)
	assert.equal(calls.locale.dicts.en, en)
	assert.equal(calls.slot.options.id, 'versions')
	assert.equal(calls.slot.options.name, 'settings.section')
	assert.equal(typeof calls.slot.component, 'function')
})

test('VersionTab 初始渲染不抛错，包含各卡片标题与能力/工具栏', () => {
	const tree = mod.__components.VersionTab({ t })
	const text = textOf(tree)
	for (const key of ['framework', 'releases', 'pluginAlign', 'compatTool', 'repairQueue', 'advancedTools', 'snapshots', 'history', 'shims', 'diagnostics', 'checkUpdates', 'relaunch', 'platformFootnote', 'subtitle']) {
		assert.ok(text.includes(zh[key]), `初始渲染应包含「${zh[key]}」`)
	}
})

test('OverviewCard：有更新时显示新版本芯片与一键更新按钮', () => {
	const tree = mod.__components.OverviewCard({
		t,
		state: { framework: { version: '0.2.2-rc.1' }, profile: 'web', pluginVersion: '0.7.0' },
		releases: {
			latest: '0.3.0-rc.4',
			updateAvailable: true,
			aheadOfLatest: false,
			distTags: { latest: '0.3.0-rc.4', next: '0.3.0-rc.4' },
			releases: [{ version: '0.3.0-rc.4', date: '2026-12-21', channels: ['latest', 'next'] }],
		},
		busy: false,
		engineOk: true,
		onInstall() {},
		confirmTarget: null,
	})
	const text = textOf(tree)
	assert.ok(text.includes('发现新版本 0.3.0-rc.4'))
	assert.ok(text.includes('0.2.2-rc.1'))
	const buttons = findNodes(tree, (n) => n.type === 'button')
	assert.ok(buttons.some((b) => textOf(b).includes('更新到 0.3.0-rc.4')), '应有一键更新按钮')
})

test('OverviewCard：当前版本高于 latest 时提示 ahead，不显示更新按钮', () => {
	const tree = mod.__components.OverviewCard({
		t,
		state: { framework: { version: '0.3.0-rc.5' } },
		releases: { latest: '0.3.0-rc.4', updateAvailable: false, aheadOfLatest: true, distTags: { latest: '0.3.0-rc.4' }, releases: [] },
		busy: false,
		engineOk: true,
		onInstall() {},
		confirmTarget: null,
	})
	const text = textOf(tree)
	assert.ok(text.includes('当前版本高于 latest 渠道'))
	assert.equal(findNodes(tree, (n) => n.type === 'button').length, 0)
})

test('ReleasesCard：当前版本行标记当前、最新行显示更新按钮、筛选页签带计数', () => {
	const tree = mod.__components.ReleasesCard({
		t,
		releases: {
			latest: '0.3.0-rc.4',
			updateAvailable: true,
			checkedAt: Date.now(),
			distTags: { latest: '0.3.0-rc.4' },
			releases: [
				{ version: '0.3.0-rc.4', date: '2026-12-21T00:00:00Z', channels: ['latest'] },
				{ version: '0.2.2-rc.1', date: '2026-11-01T00:00:00Z', channels: [] },
			],
		},
		releasesError: null,
		current: '0.2.2-rc.1',
		busy: false,
		onInstall() {},
		confirmTarget: null,
		onRefresh() {},
		refreshing: false,
	})
	const text = textOf(tree)
	assert.ok(text.includes('0.3.0-rc.4'))
	assert.ok(text.includes('0.2.2-rc.1'))
	const buttons = findNodes(tree, (n) => n.type === 'button')
	assert.ok(buttons.some((b) => textOf(b).trim() === zh.update), '最新版应显示「更新」按钮')
	assert.ok(text.includes(zh.filterAll) && text.includes(zh.filterLine) && text.includes(zh.filterStable))
	const tabs = findNodes(tree, (n) => n.type === 'button' && n.props.className === 'dv_tab')
	assert.equal(tabs.length, 3, '应有 3 个筛选页签')
	assert.ok(textOf(tabs[0]).includes('2'), '全部页签应带总数计数')
	const rows = findNodes(tree, (n) => n.type === 'tr' && n.props['data-current'] === 'true')
	assert.equal(rows.length, 1, '只应高亮当前版本行')
})

test('PluginAlignSection：预载 /state 的上次对齐报告并渲染升级/阻断表格', () => {
	const tree = mod.__components.PluginAlignSection({
		t,
		current: '0.3.0-rc.4',
		state: {
			pluginAlign: {
				ok: true,
				at: 1766300000000,
				target: '0.3.0-rc.4',
				applied: true,
				error: null,
				plugins: [
					{ name: 'dshmarket', current: '1.86.1', candidate: '1.88.8', action: 'upgrade', reason: 'peer mismatch' },
					{ name: 'dsh-ops', current: '0.5.7', candidate: null, action: 'blocked', reason: 'no compatible version' },
				],
			},
		},
		distTags: { latest: '0.3.0-rc.4', next: '0.3.0-rc.4' },
		onAligned() {},
	})
	const text = textOf(tree)
	assert.ok(text.includes('dshmarket'))
	assert.ok(text.includes('1.88.8'))
	assert.ok(text.includes('dsh-ops'))
	assert.ok(text.includes('no compatible version'))
	assert.ok(text.includes(zh.pluginAlignApplied))
	assert.ok(text.includes(zh.pluginAlignSummary.replace('{u}', '1').replace('{b}', '1')))
	const pills = findNodes(tree, (n) => n.type === 'button' && n.props.className === 'dv_pick')
	assert.ok(pills.some((b) => textOf(b).includes('latest 0.3.0-rc.4')), '应有 latest 快捷目标版本')
})

test('CompatTool：展示安装前兼容性检查说明与目标版本输入', () => {
	const tree = mod.__components.CompatTool({
		t,
		current: '0.2.2-rc.1',
		distTags: { latest: '0.3.0-rc.4', next: '0.3.0-rc.4' },
	})
	const text = textOf(tree)
	assert.ok(text.includes(zh.compatTool))
	assert.ok(text.includes(zh.compatToolIntro))
	assert.ok(text.includes(zh.compatRun))
	const input = findNodes(tree, (n) => n.type === 'input')
	assert.ok(input.length === 1 && input[0].props.value === '0.3.0-rc.4', '默认目标应跟随 latest')
})

test('垫片状态映射：已生效 / 待命 / 可启用 / 不适用 / 待应用 的徽章与动作', () => {
	const { shimState, SHIM_CHIP, SHIM_ACTION } = mod.__helpers
	assert.equal(shimState({ applied: true, enabled: true, applicable: true }), 'applied')
	assert.equal(shimState({ applied: false, enabled: true, applicable: false }), 'standby')
	assert.equal(shimState({ applied: false, enabled: true, applicable: true }), 'pending')
	assert.equal(shimState({ applied: false, enabled: false, applicable: true }), 'available')
	assert.equal(shimState({ applied: false, enabled: false, applicable: false }), 'not-applicable')
	assert.equal(SHIM_ACTION.standby[1], 'shimCancelStandby', '不适用且已启用 → 取消待命，而非「停用并还原」')
	assert.equal(SHIM_CHIP.standby[1], 'shimStandby')
	assert.equal(SHIM_ACTION.available[1], 'shimEnable')
	assert.equal(SHIM_ACTION['not-applicable'][1], 'shimEnableStandby')
	assert.equal(SHIM_ACTION.applied[1], 'shimDisable')
})

test('LiveStatusCard：进行中显示实时阶段、进度条与用时，完成时显示完成状态', () => {	const running = mod.__components.LiveStatusCard({
		t,
		status: 'installing',
		message: '安装 dsh 0.2.2-rc.1 -> 0.3.0-rc.4（已等待 120 秒）',
		active: true,
		elapsedMs: 125000,
	})
	const runningText = textOf(running)
	assert.ok(runningText.includes(zh.liveTitle))
	assert.ok(runningText.includes('安装核心'))
	assert.ok(runningText.includes(zh.liveElapsed.replace('{s}', '2:05')))
	const bar = findNodes(running, (n) => n.props && n.props.className === 'dv_progressBar')[0]
	assert.ok(bar, '应有进度条')
	assert.equal(bar.props.style.width, '15%', '安装阶段进度应按已等待秒数计算')
	const steps = findNodes(running, (n) => n.props && n.props.className === 'dv_step')
	assert.equal(steps.length, 4)
	assert.equal(steps[0].props['data-state'], 'active')
	const done = mod.__components.LiveStatusCard({ t, status: 'done', message: '已切换到 dsh 0.3.0-rc.4', active: false, elapsedMs: null })
	const doneText = textOf(done)
	assert.ok(doneText.includes(zh.liveTitle))
	assert.ok(doneText.includes(zh.stageDone))
})

test('RepairQueueSection 初始渲染不抛错', () => {
	const tree = mod.__components.RepairQueueSection({ t })
	const text = textOf(tree)
	assert.ok(text.includes(zh.repairQueue))
	assert.ok(text.includes(zh.repairQueueIntro))
	assert.ok(text.includes(zh.repairQueueLoading))
})

test('DiagnosticsCard 初始渲染不抛错', () => {
	const tree = mod.__components.DiagnosticsCard({ t })
	const text = textOf(tree)
	assert.ok(text.includes(zh.diagnostics))
	assert.ok(text.includes(zh.diagIntro))
})
