import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { RepairQueue, autoRepairTasksFromAlignReport } from '../lib/repair-queue.js'

function tempDir() {
	return mkdtempSync(join(tmpdir(), 'dshv-rq-'))
}
function makeAgent(id, status = 'idle') {
	return {
		id,
		status,
		holds: 0,
		whenIdle: async () => {},
		async runMaintenance(job) {
			if (this.status !== 'idle') throw new Error(`agent "${this.id}" already has active work`)
			this.status = 'maintenance'
			this.holds += 1
			try {
				return await job()
			} finally {
				this.status = 'idle'
			}
		},
	}
}

test('入队校验、去重与列出顺序；持久化落盘', async () => {
	const dir = tempDir()
	const queue = new RepairQueue({ dataDir: dir, runTask: async () => ({ ok: true }) })
	try {
		assert.equal(queue.enqueue({ kind: 'nope' }).ok, false)
		assert.equal(queue.enqueue({ kind: 'align' }).ok, false)
		assert.equal(queue.enqueue({ kind: 'allow', plugin: 'x' }).ok, false)
		assert.equal(queue.enqueue({ kind: 'shim' }).ok, false)
		const a = queue.enqueue({ kind: 'align', target: '0.3.0-rc.4', reason: 'test' })
		assert.equal(a.ok, true)
		assert.equal(a.deduped, false)
		assert.equal(a.task.status, 'queued')
		assert.ok(a.task.title.includes('0.3.0-rc.4'))
		assert.ok(a.task.prompt.includes('dsh_versions_align_plugins'))
		const dup = queue.enqueue({ kind: 'align', target: '0.3.0-rc.4' })
		assert.equal(dup.deduped, true)
		assert.equal(dup.task.id, a.task.id)
		const b = queue.enqueue({ kind: 'allow', plugin: 'dsh-ops', version: '0.5.7', target: '0.3.0-rc.4' })
		assert.equal(b.ok, true)
		const list = queue.list()
		assert.equal(list.length, 2)
		assert.equal(list[0].id, b.task.id, '新任务应排在活动队列前面')
		const doc = JSON.parse(readFileSync(join(dir, 'repair-queue.json'), 'utf8'))
		assert.equal(doc.tasks.length, 2)
		// 取消与重试
		const cancelled = queue.cancel(b.task.id)
		assert.equal(cancelled.ok, true)
		assert.equal(cancelled.task.status, 'cancelled')
		const retried = queue.retry(b.task.id)
		assert.equal(retried.ok, true)
		assert.equal(retried.task.status, 'queued')
		const cleared = queue.clearSettled()
		assert.equal(cleared.removed, 0, '重新排队后的任务不是已结束状态')
	} finally {
		queue.dispose()
		rmSync(dir, { recursive: true, force: true })
	}
})

test('无 agents 服务时任务直接串行执行并记录结果', async () => {
	const dir = tempDir()
	const ran = []
	const queue = new RepairQueue({
		dataDir: dir,
		runTask: async (task) => {
			ran.push(task.kind)
			if (task.kind === 'allow') return { ok: true, note: 'allowed', result: { code: 0 } }
			return { ok: false, error: 'boom' }
		},
	})
	try {
		const a = queue.enqueue({ kind: 'allow', plugin: 'dsh-ops', version: '0.5.7', target: '0.3.0-rc.4' })
		const b = queue.enqueue({ kind: 'shim', shimId: 'legacy-settings-api' })
		await queue.drain()
		assert.deepEqual(ran.sort(), ['allow', 'shim'])
		const byId = Object.fromEntries(queue.list().map((t) => [t.id, t]))
		assert.equal(byId[a.task.id].status, 'done')
		assert.equal(byId[a.task.id].note, 'allowed')
		assert.equal(byId[a.task.id].attempts, 1)
		assert.deepEqual(byId[a.task.id].result, { code: 0 })
		assert.equal(byId[b.task.id].status, 'failed')
		assert.equal(byId[b.task.id].error, 'boom')
	} finally {
		queue.dispose()
		rmSync(dir, { recursive: true, force: true })
	}
})

test('有 Agent 运行中时任务等待；空闲后取得 runMaintenance 占用再执行并释放', async () => {
	const dir = tempDir()
	const agent = makeAgent('chief', 'running')
	let maintenanceDuringTask = null
	let sawRunningNote = null
	const queue = new RepairQueue({
		dataDir: dir,
		agents: () => ({ list: () => [agent] }),
		runTask: async () => {
			maintenanceDuringTask = { status: agent.status, holds: agent.holds }
			return { ok: true, note: 'done' }
		},
	})
	try {
		const { task } = queue.enqueue({ kind: 'align', target: '0.3.0-rc.4' })
		await queue.drain()
		let current = queue.list().find((t) => t.id === task.id)
		assert.equal(current.status, 'waiting')
		sawRunningNote = current.note
		assert.ok(sawRunningNote.includes('chief'), '等待说明应列出运行中的 Agent')
		// Agent 空闲后（由事件/kick 或轮询触发）再次排空
		agent.status = 'idle'
		await queue.drain()
		current = queue.list().find((t) => t.id === task.id)
		assert.equal(current.status, 'done')
		assert.deepEqual(maintenanceDuringTask, { status: 'maintenance', holds: 1 }, '任务执行期间空闲 Agent 应处于维护占用状态')
		assert.equal(agent.status, 'idle', '任务结束后应释放维护占用')
		assert.equal(agent.holds, 1)
	} finally {
		queue.dispose()
		rmSync(dir, { recursive: true, force: true })
	}
})

test('agent 任务不会被自动排空；由 Agent claim → report 完成', async () => {
	const dir = tempDir()
	let ran = 0
	const queue = new RepairQueue({ dataDir: dir, runTask: async () => { ran += 1; return { ok: true } } })
	try {
		assert.equal(queue.enqueue({ kind: 'agent' }).ok, false)
		const a = queue.enqueue({ kind: 'agent', prompt: '检查 dsh-ops 是否有兼容版本', plugin: 'dsh-ops', target: '0.3.0-rc.4' })
		assert.equal(a.ok, true)
		assert.ok(a.task.title.startsWith('Agent 修复：dsh-ops'))
		assert.equal(a.task.prompt, '检查 dsh-ops 是否有兼容版本')
		await queue.drain()
		assert.equal(ran, 0, 'agent 任务不应被自动执行')
		assert.equal(queue.list().find((t) => t.id === a.task.id).status, 'queued')
		const claim = queue.claim('agent:sess-1')
		assert.equal(claim.ok, true)
		assert.equal(claim.task.status, 'claimed')
		assert.equal(claim.task.attempts, 1)
		assert.equal(queue.counts().claimed, 1)
		assert.equal(queue.claim().ok, false, '没有更多可认领任务')
		const report = queue.report(a.task.id, { ok: false, error: '不兼容无法修复' })
		assert.equal(report.ok, true)
		assert.equal(report.task.status, 'failed')
		assert.equal(report.task.error, '不兼容无法修复')
		assert.equal(queue.clearSettled().removed, 1)
	} finally {
		queue.dispose()
		rmSync(dir, { recursive: true, force: true })
	}
})

test('空闲但被其他维护任务占用的 Agent 不阻塞队列：跳过并标注', async () => {
	const dir = tempDir()
	const stuck = {
		id: 'stuck-session',
		status: 'idle',
		whenIdle: async () => {},
		runMaintenance() { throw new Error('agent "stuck-session" already has active work') },
	}
	let ran = false
	const logs = []
	const queue = new RepairQueue({ dataDir: dir, agents: () => ({ list: () => [stuck] }), onLog: (entry) => logs.push(entry), runTask: async () => { ran = true; return { ok: true, note: 'ok' } } })
	try {
		const { task } = queue.enqueue({ kind: 'shim', shimId: 'legacy-settings-api' })
		await queue.drain()
		const current = queue.list().find((t) => t.id === task.id)
		assert.equal(ran, true, '维护占用中的空闲 Agent 不应让队列永久等待')
		assert.equal(current.status, 'done')
		assert.equal(current.note, 'ok')
		const start = logs.find((e) => e.event === 'task-start')
		assert.ok(start, '应记录 task-start 日志')
		assert.equal(start.held, 0)
		assert.equal(start.skipped, 1, '应记录被跳过的维护中 Agent 数')
	} finally {
		queue.dispose()
		rmSync(dir, { recursive: true, force: true })
	}
})

test('autoRepairTasksFromAlignReport：从对齐报告推导自动修复任务', () => {
	// 仅预演 → 不自动入队
	assert.deepEqual(autoRepairTasksFromAlignReport({ ok: true, applied: false, target: '0.3.0-rc.4', plugins: [
		{ name: 'a', action: 'upgrade', current: '1.0.0', candidate: '2.0.0' },
		{ name: 'b', action: 'blocked', current: '1.0.0', reason: 'no compatible' },
	] }), [])
	// 失败 → 重试 align
	const failed = autoRepairTasksFromAlignReport({ ok: false, applied: false, target: '0.3.0-rc.4', plugins: [] }, null)
	assert.equal(failed.length, 1)
	assert.equal(failed[0].kind, 'align')
	assert.ok(failed[0].reason.includes('重试'))
	// 已执行但仍有 blocked：已知版本 → allow；未知版本 → agent
	const applied = autoRepairTasksFromAlignReport({ ok: true, applied: true, target: '0.3.0-rc.4', plugins: [
		{ name: 'dsh-ops', action: 'blocked', current: '0.5.7', reason: 'no compatible' },
		{ name: 'mystery', action: 'unknown', current: null, reason: 'check failed' },
		{ name: 'ok', action: 'keep' },
	] }, null)
	assert.equal(applied.length, 2)
	assert.equal(applied[0].kind, 'allow')
	assert.equal(applied[0].plugin, 'dsh-ops')
	assert.equal(applied[0].version, '0.5.7')
	assert.equal(applied[1].kind, 'agent')
	assert.ok(applied[1].prompt.includes('mystery'))
	// 缺 target 无法推导
	assert.deepEqual(autoRepairTasksFromAlignReport({ ok: true, applied: true, plugins: [{ name: 'x', action: 'blocked', current: '1.0.0' }] }, ''), [])
})

test('重启恢复：running 标记失败、waiting 重新排队；clearSettled 清理已结束任务', () => {
	const dir = tempDir()
	try {
		const first = new RepairQueue({ dataDir: dir, runTask: async () => ({ ok: true }) })
		const a = first.enqueue({ kind: 'align', target: '0.3.0-rc.4' })
		const b = first.enqueue({ kind: 'shim', shimId: 'x' })
		// 模拟落盘时的中间状态
		first.tasks.find((t) => t.id === a.task.id).status = 'running'
		first.tasks.find((t) => t.id === b.task.id).status = 'waiting'
		first.save()
		first.dispose()
		const second = new RepairQueue({ dataDir: dir, runTask: async () => ({ ok: true }) })
		const byId = Object.fromEntries(second.list().map((t) => [t.id, t]))
		assert.equal(byId[a.task.id].status, 'failed')
		assert.ok(byId[a.task.id].error.includes('中断'))
		assert.equal(byId[b.task.id].status, 'queued')
		assert.equal(second.clearSettled().removed, 1)
		assert.equal(second.list().length, 1)
		second.dispose()
	} finally {
		rmSync(dir, { recursive: true, force: true })
	}
})
