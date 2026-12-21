import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAgentTools, AGENT_TOOL_NAMES } from '../lib/agent-tools.js'

function makeDeps(overrides = {}) {
	return {
		status: async () => ({
			pluginVersion: '0.8.0',
			profile: 'web',
			engineSupported: true,
			desktop: false,
			framework: { name: '@deepseek-ai/dsh', version: '0.3.0-rc.4' },
			latest: '0.3.0-rc.4',
			updateAvailable: false,
			aheadOfLatest: false,
			upgrade: { status: 'idle' },
			pluginAlign: {
				ok: true,
				applied: true,
				target: '0.3.0-rc.4',
				at: 1766300000000,
				plugins: [
					{ name: 'dshmarket', action: 'upgrade' },
					{ name: 'dsh-ops', action: 'blocked' },
				],
			},
			shims: [{ id: 'legacy-settings-api', name: '旧版设置分区 API 垫片', applicable: false, applied: false, enabled: true }],
			snapshots: [{ version: '0.2.2-rc.1', usable: true }],
			exemptions: { 'dsh-ops@0.5.7': ['0.3.0-rc.4'] },
			history: [{ at: 1766300000000, from: '0.2.2-rc.1', to: '0.3.0-rc.4', result: 'success' }],
		}),
		compatCheck: async (target) => ({
			target,
			settingsVersion: target,
			scanned: 3,
			incompatible: [{ name: 'old-plugin', version: '1.0.0', missing: ['settingsNamespace', 'installSettingsSection'] }],
		}),
		align: async (target, apply) => ({
			ok: true,
			applied: apply,
			target,
			plugins: [
				{ name: 'foo', current: '1.0.0', candidate: '2.0.0', action: 'upgrade', reason: 'peer mismatch' },
				{ name: 'bar', current: '1.0.0', candidate: null, action: 'blocked', reason: 'no compatible version' },
			],
			installOutput: 'line1\nline2\nline3',
		}),
		upgradeBusy: () => false,
		shims: () => [
			{ id: 'legacy-settings-api', name: '旧版设置分区 API 垫片', applicable: false, applied: false, enabled: true },
			{ id: 'restore-host-apiproxy', name: '恢复 dsh-host-apiproxy 包', applicable: false, applied: false, enabled: false },
		],
		applyShim: () => ({ ok: true, standby: true, message: '当前框架版本不需要此垫片，已记为启用（版本变化时自动生效）' }),
		removeShim: () => ({ ok: true }),
		history: () => [{ at: 1766300000000, from: '0.2.2-rc.1', to: '0.3.0-rc.4', result: 'success' }],
		snapshots: () => [{ version: '0.2.2-rc.1', usable: true }, { version: '0.2.1-rc.2', usable: false }],
		diagnostics: async () => ({
			plugin: { version: '0.8.0', path: 'C:/plugins/dsh-versions/package.json' },
			process: { versions: { node: '24.15.0' } },
			desktop: null,
			framework: { version: '0.3.0-rc.4', dshDir: 'C:/dsh' },
			legacyNpmCliJs: 'C:/npm/bin/npm-cli.js',
			legacyNpmCliExists: true,
			systemNode: null,
			node: { error: 'ENOENT' },
			snapshotsDir: 'C:/snaps',
		}),
		...overrides,
	}
}

function byName(tools) {
	return Object.fromEntries(tools.map((tool) => [tool.name, tool]))
}

test('agent 工具：名称、描述、参数与输出 schema 结构完整', () => {
	const tools = buildAgentTools(makeDeps())
	assert.deepEqual(tools.map((t) => t.name), AGENT_TOOL_NAMES)
	for (const tool of tools) {
		assert.equal(typeof tool.description, 'string')
		assert.ok(tool.description.length > 10, `${tool.name} 应有说明`)
		assert.equal(tool.parameters.type, 'object')
		assert.equal(typeof tool.output.render, 'function')
		assert.equal(tool.output.schema.type, 'object')
		assert.deepEqual(tool.output.schema.required, ['ok', 'text'])
		for (const key of tool.parameters.required ?? []) {
			assert.ok(Object.hasOwn(tool.parameters.properties, key), `${tool.name} required ${key} 必须出现在 properties`)
		}
		assert.equal(typeof tool.execute, 'function')
	}
	const shims = tools.find((t) => t.name === 'dsh_versions_shims')
	assert.deepEqual(shims.parameters.properties.action.enum, ['list', 'apply', 'remove'])
})

test('status 工具：汇总版本、上次对齐、垫片与豁免', async () => {
	const tool = byName(buildAgentTools(makeDeps())).dsh_versions_status
	const result = await tool.execute({})
	assert.equal(result.ok, true)
	assert.ok(result.text.includes('0.3.0-rc.4'))
	assert.ok(result.text.includes('已是最新'))
	assert.ok(result.text.includes('1 个待升级 / 1 个无法对齐'))
	assert.ok(result.text.includes('legacy-settings-api'))
	assert.ok(result.text.includes('dsh-ops@0.5.7'))
	assert.ok(result.text.includes('本地快照: 1 个'))
	assert.deepEqual(tool.output.render({}, result), [{ type: 'text', text: result.text }])
})

test('compat_check 工具：有风险列出缺失导出，缺 target 返回失败', async () => {
	const tool = byName(buildAgentTools(makeDeps())).dsh_versions_compat_check
	const risk = await tool.execute({ target: '0.3.0-rc.4' })
	assert.equal(risk.ok, true)
	assert.ok(risk.text.includes('old-plugin@1.0.0'))
	assert.ok(risk.text.includes('settingsNamespace'))
	assert.equal(risk.data.scanned, 3)
	const pass = await byName(buildAgentTools(makeDeps({
		compatCheck: async (target) => ({ target, scanned: 39, incompatible: [] }),
	}))).dsh_versions_compat_check.execute({ target: '0.3.0-rc.4' })
	assert.ok(pass.text.includes('兼容性通过'))
	assert.ok(pass.text.includes('39'))
	const missing = await tool.execute({})
	assert.equal(missing.ok, false)
})

test('align_plugins 工具：默认预演，apply=true 才执行，升级中拒绝', async () => {
	let called = null
	const deps = makeDeps({
		align: async (target, apply) => {
			called = { target, apply }
			return { ok: true, applied: apply, target, plugins: [
				{ name: 'foo', current: '1.0.0', candidate: '2.0.0', action: 'upgrade' },
				{ name: 'bar', current: '1.0.0', candidate: null, action: 'blocked', reason: 'no compatible version' },
			], installOutput: 'a\nb' }
		},
	})
	const tool = byName(buildAgentTools(deps)).dsh_versions_align_plugins
	const preview = await tool.execute({ target: '0.3.0-rc.4' })
	assert.equal(called.apply, false)
	assert.ok(preview.text.includes('预演'))
	assert.ok(preview.text.includes('foo'))
	assert.ok(preview.text.includes('1.0.0 → 2.0.0'))
	assert.ok(preview.text.includes('bar'))
	assert.equal(preview.data.installOutput, undefined)
	assert.equal(preview.data.installOutputTail, 'a\nb')
	const applied = await tool.execute({ target: '0.3.0-rc.4', apply: true })
	assert.equal(called.apply, true)
	assert.ok(applied.text.includes('已执行'))
	const busy = byName(buildAgentTools({ ...deps, upgradeBusy: () => true })).dsh_versions_align_plugins
	const refused = await busy.execute({ target: '0.3.0-rc.4', apply: true })
	assert.equal(refused.ok, false)
})

test('shims 工具：list / apply / remove 与缺 id 校验', async () => {
	const tool = byName(buildAgentTools(makeDeps())).dsh_versions_shims
	const list = await tool.execute({ action: 'list' })
	assert.equal(list.ok, true)
	assert.ok(list.text.includes('legacy-settings-api'))
	assert.ok(list.text.includes('待命'))
	const noId = await tool.execute({ action: 'apply' })
	assert.equal(noId.ok, false)
	const apply = await tool.execute({ action: 'apply', id: 'legacy-settings-api' })
	assert.equal(apply.ok, true)
	assert.ok(apply.text.includes('不需要此垫片'))
	const removed = await tool.execute({ action: 'remove', id: 'restore-host-apiproxy' })
	assert.equal(removed.ok, true)
	const badAction = await tool.execute({ action: 'drop' })
	assert.equal(badAction.ok, false)
})

test('history / diagnostics 工具返回可读摘要', async () => {
	const tools = byName(buildAgentTools(makeDeps()))
	const history = await tools.dsh_versions_history.execute({ limit: 5 })
	assert.equal(history.ok, true)
	assert.ok(history.text.includes('0.2.2-rc.1 → 0.3.0-rc.4'))
	assert.ok(history.text.includes('0.2.1-rc.2（损坏）'))
	const diag = await tools.dsh_versions_diagnostics.execute({})
	assert.equal(diag.ok, true)
	assert.ok(diag.text.includes('Node.js 24.15.0'))
	assert.ok(diag.text.includes('0.3.0-rc.4'))
	assert.ok(diag.text.includes('npm-cli.js'))
})
