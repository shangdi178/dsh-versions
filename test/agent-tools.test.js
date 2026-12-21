import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAgentTools, AGENT_TOOL_NAMES } from '../lib/agent-tools.js'

function makeDeps(overrides = {}) {
	const repairQueueStub = makeQueueStub()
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
			repairQueue: { counts: { queued: 1, waiting: 0, running: 0, done: 2, failed: 1, cancelled: 0, active: 1, total: 4 }, runningAgents: ['chief'] },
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
		repairQueue: () => repairQueueStub,
		...overrides,
	}
}

function makeQueueStub() {
	const tasks = []
	const counts = () => {
		const out = { queued: 0, waiting: 0, running: 0, claimed: 0, done: 0, failed: 0, cancelled: 0, total: tasks.length, active: 0 }
		for (const t of tasks) out[t.status] = (out[t.status] ?? 0) + 1
		out.active = out.queued + out.waiting + out.running + out.claimed
		return out
	}
	return {
		list: () => tasks.map((t) => ({ ...t })),
		counts,
		runningAgents: () => [],
		enqueue(input) {
			if (!['align', 'allow', 'shim', 'agent'].includes(input.kind)) return { ok: false, error: 'bad kind' }
			if (input.kind === 'align' && !input.target) return { ok: false, error: 'need target' }
			if (input.kind === 'agent' && !input.prompt && !input.reason) return { ok: false, error: 'need prompt' }
			const title = input.kind === 'align'
				? `插件对齐 → ${input.target ?? ''}`
				: (input.kind === 'allow' ? `授权豁免 ${input.plugin}@${input.version} → ${input.target ?? ''}` : (input.kind === 'shim' ? `启用兼容垫片 ${input.shimId ?? ''}` : `Agent 修复：${String(input.prompt ?? input.reason ?? '').slice(0, 30)}`))
			const task = { id: 'rq-t' + (tasks.length + 1), kind: input.kind, target: input.target ?? '', plugin: input.plugin ?? '', version: input.version ?? '', shimId: input.shimId ?? '', prompt: input.prompt ?? '', status: 'queued', attempts: 0, title, note: null, error: null }
			tasks.push(task)
			return { ok: true, task: { ...task }, deduped: false }
		},
		cancel(id) {
			const t = tasks.find((x) => x.id === id)
			if (!t) return { ok: false, error: '任务不存在' }
			t.status = 'cancelled'
			return { ok: true, task: t }
		},
		retry(id) {
			const t = tasks.find((x) => x.id === id)
			if (!t) return { ok: false, error: '任务不存在' }
			if (t.status !== 'failed' && t.status !== 'cancelled') return { ok: false, error: '只有失败或已取消的任务可以重试' }
			t.status = 'queued'
			return { ok: true, task: t }
		},
		claim(claimedBy = 'agent') {
			const t = tasks.find((x) => x.kind === 'agent' && x.status === 'queued')
			if (!t) return { ok: false, error: '没有待认领的 Agent 修复任务' }
			t.status = 'claimed'
			t.claimedBy = claimedBy
			return { ok: true, task: { ...t } }
		},
		report(id, outcome) {
			const t = tasks.find((x) => x.id === id)
			if (!t) return { ok: false, error: '任务不存在' }
			t.status = outcome?.ok === false ? 'failed' : 'done'
			t.note = outcome?.note ?? null
			t.error = outcome?.ok === false ? (outcome?.error ?? 'failed') : null
			return { ok: true, task: { ...t } }
		},
		clearSettled() {
			const before = tasks.length
			for (let i = tasks.length - 1; i >= 0; i -= 1) {
				if (['done', 'failed', 'cancelled'].includes(tasks[i].status)) tasks.splice(i, 1)
			}
			return { ok: true, removed: before - tasks.length }
		},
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
	assert.ok(result.text.includes('兼容修复队列: 待处理 1 · 执行中 0'))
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

test('repair_queue 工具：enqueue / list / cancel / retry / clear', async () => {
	const tools = byName(buildAgentTools(makeDeps()))
	const tool = tools.dsh_versions_repair_queue
	const bad = await tool.execute({ action: 'enqueue', kind: 'align' })
	assert.equal(bad.ok, false)
	const added = await tool.execute({ action: 'enqueue', kind: 'allow', plugin: 'dsh-ops', version: '0.5.7', target: '0.3.0-rc.4', reason: 'no compatible version' })
	assert.equal(added.ok, true)
	assert.ok(added.text.includes('已加入队列'))
	const id = added.data.result.task.id
	const list = await tool.execute({ action: 'list' })
	assert.ok(list.text.includes('排队 1'))
	assert.ok(list.text.includes('dsh-ops@0.5.7'))
	const cancelled = await tool.execute({ action: 'cancel', id })
	assert.equal(cancelled.data.result.task.status, 'cancelled')
	assert.ok(cancelled.text.includes('已取消任务'))
	const retried = await tool.execute({ action: 'retry', id })
	assert.equal(retried.data.result.task.status, 'queued')
	const cleared = await tool.execute({ action: 'clear' })
	assert.ok(cleared.text.includes('已清空 0 个已结束任务'))
	const badAction = await tool.execute({ action: 'drop' })
	assert.equal(badAction.ok, false)
})

test('repair_queue 工具：agent 任务认领（claim）与报告（report）', async () => {
	const tool = byName(buildAgentTools(makeDeps())).dsh_versions_repair_queue
	const none = await tool.execute({ action: 'claim' })
	assert.equal(none.ok, false)
	const added = await tool.execute({ action: 'enqueue', kind: 'agent', prompt: '检查 dsh-ops 的兼容性并给出处理方案', target: '0.3.0-rc.4', plugin: 'dsh-ops' })
	assert.equal(added.ok, true)
	const claimed = await tool.execute({ action: 'claim' }, { agent: { session: { id: 'sess-1' } } })
	assert.equal(claimed.ok, true)
	assert.ok(claimed.text.includes('已认领任务'))
	assert.ok(claimed.text.includes('检查 dsh-ops 的兼容性'))
	assert.equal(claimed.data.result.task.status, 'claimed')
	assert.ok(claimed.data.result.task.claimedBy.startsWith('agent:'))
	const reported = await tool.execute({ action: 'report', id: claimed.data.task.id, ok: true, note: '已处理' })
	assert.equal(reported.ok, true)
	assert.ok(reported.text.includes('已报告任务'))
	assert.equal(reported.data.result.task.status, 'done')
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
