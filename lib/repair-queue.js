/**
 * dsh-versions — 兼容修复队列（agent-aware repair queue）。
 *
 * 参考 dsh-market 的 drain 模型：会修改 profile / node_modules 的修复动作
 * （插件对齐、启用垫片、授权 exact-version 豁免）不在 Agent 回合中途执行。
 * 队列串行处理任务；执行前确认没有运行中的 Agent，并对空闲 Agent 调用
 * `runMaintenance()` 取得维护占用，完成后释放。宿主没有 agents 服务时直接执行
 * （fail open，与 dsh-market 的 agent guard 一致）。
 *
 * 队列持久化在 <DSH_HOME>/dsh-versions/repair-queue.json；任务状态：
 *   queued → waiting（等待 Agent 空闲）→ running → done / failed
 *   queued/waiting 可取消（cancelled）；failed/cancelled 可重试。
 */
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { join } from 'node:path'

export const REPAIR_TASK_KINDS = ['align', 'allow', 'shim', 'agent']
const AUTO_KINDS = new Set(['align', 'allow', 'shim'])
const TERMINAL = new Set(['done', 'failed', 'cancelled'])
const MAX_TASKS = 60

let idSeq = 0
function nextId(now) {
	idSeq = (idSeq + 1) % 10000
	return `rq-${now}-${idSeq}`
}
function cleanText(value, max = 400) {
	return typeof value === 'string' ? value.trim().slice(0, max) : ''
}
function clone(value) {
	try { return JSON.parse(JSON.stringify(value ?? null)) } catch { return null }
}

export function taskTitle(task) {
	if (task.kind === 'align') return `插件对齐 → ${task.target}`
	if (task.kind === 'allow') return `授权豁免 ${task.plugin}@${task.version} → ${task.target}`
	if (task.kind === 'shim') return `启用兼容垫片 ${task.shimId}`
	if (task.kind === 'agent') {
		const what = task.plugin ? (task.plugin + (task.version ? '@' + task.version : '')) : (task.target ? 'dsh ' + task.target : '兼容性')
		const brief = String(task.reason ?? task.prompt ?? '').replace(/\s+/gu, ' ').slice(0, 48)
		return `Agent 修复：${what}${brief ? ' — ' + brief : ''}`
	}
	return `修复任务 ${task.kind}`
}

export function taskPrompt(task) {
	if (task.kind === 'agent') return task.prompt ?? task.reason ?? ''
	if (task.kind === 'align') {
		return `对 dsh ${task.target} 执行插件对齐：dsh_versions_align_plugins {"target":"${task.target}","apply":true}。失败时先查 dsh_versions_status 与 dsh_versions_diagnostics。`
	}
	if (task.kind === 'allow') {
		return `为 ${task.plugin}@${task.version} 在 dsh ${task.target} 上授权精确版本豁免。若仍无法加载，检查是否有兼容版本可升级，或用 dsh_versions_shims 启用兼容垫片。`
	}
	if (task.kind === 'shim') {
		return `启用可逆兼容垫片 ${task.shimId}：dsh_versions_shims {"action":"apply","id":"${task.shimId}"}。`
	}
	return ''
}

/**
 * 根据一次插件对齐报告推导出应当自动排队的修复任务（纯函数，供服务端封装入队）。
 * - 对齐失败（ok=false）→ 重试一次 align（由调用方按最近失败时间限流，避免死循环）
 * - 已执行（applied=true）但仍有 blocked 插件 → 已知当前版本入 allow 豁免任务，未知则入 agent 任务
 * - 仅预演（applied=false 且 ok=true）→ 不自动入队
 */
export function autoRepairTasksFromAlignReport(report, fallbackTarget) {
	if (report === null || report === undefined || typeof report !== 'object') return []
	const target = cleanText(report.target ?? fallbackTarget ?? '', 60)
	if (target === '') return []
	if (report.ok === false) {
		return [{ kind: 'align', target, reason: '自动：上次插件对齐失败，重试对齐' }]
	}
	if (report.applied !== true) return []
	const plans = Array.isArray(report.plugins) ? report.plugins : []
	const blocked = plans.filter((p) => p !== null && typeof p === 'object' && (p.action === 'blocked' || p.action === 'unknown'))
	const tasks = []
	const seen = new Set()
	for (const p of blocked) {
		const name = cleanText(p.name, 160)
		if (name === '' || seen.has(name)) continue
		seen.add(name)
		const reason = cleanText(p.reason, 400) || '无法对齐（无兼容版本）'
		const current = cleanText(p.current, 60)
		if (current !== '') {
			tasks.push({ kind: 'allow', plugin: name, version: current, target, reason: '自动：' + reason })
		} else {
			tasks.push({
				kind: 'agent',
				plugin: name,
				target,
				reason,
				prompt: `插件 ${name} 在 dsh ${target} 下无法自动对齐：${reason}。请检查该插件是否有兼容版本、是否可授权 exact-version 豁免，或用 dsh_versions_shims 评估兼容垫片；处理后调用 dsh_versions_repair_queue report 汇报。`,
			})
		}
	}
	return tasks
}

export class RepairQueue {
	/**
	 * @param {{
	 *   dataDir: string,
	 *   runTask: (task: object) => Promise<{ ok: boolean, note?: string, error?: string, result?: object }>,
	 *   agents?: () => object | undefined,
	 *   now?: () => number,
	 *   onLog?: (entry: object) => void,
	 * }} options
	 */
	constructor(options) {
		this.dataDir = options.dataDir
		this.runTask = options.runTask
		this.agents = options.agents ?? (() => undefined)
		this.now = options.now ?? (() => Date.now())
		this.onLog = options.onLog ?? (() => {})
		this.tasks = this.load()
		this.draining = false
		this.drainTimer = null
		this.disposed = false
	}

	file() {
		return join(this.dataDir, 'repair-queue.json')
	}

	log(level, event, detail = {}) {
		try { this.onLog({ at: this.now(), level, event, ...detail }) } catch {}
	}

	load() {
		try {
			const doc = JSON.parse(readFileSync(this.file(), 'utf8'))
			const tasks = Array.isArray(doc?.tasks) ? doc.tasks.filter((t) => t !== null && typeof t === 'object') : []
			for (const task of tasks) {
				if (task.status === 'running') {
					task.status = 'failed'
					task.error = '上次进程退出时执行中断，已标记失败；可手动重试'
					task.updatedAt = this.now()
				} else if (task.status === 'waiting') {
					task.status = 'queued'
					task.note = '上次进程退出时未完成，已重新排队'
					task.updatedAt = this.now()
				}
			}
			return tasks
		} catch {
			return []
		}
	}

	save() {
		try {
			mkdirSync(this.dataDir, { recursive: true })
			const tmp = this.file() + '.tmp'
			writeFileSync(tmp, JSON.stringify({ version: 1, tasks: this.tasks.slice(0, MAX_TASKS) }, null, 2) + '\n', 'utf8')
			renameSync(tmp, this.file())
		} catch (error) {
			this.log('warn', 'save-failed', { error: error instanceof Error ? error.message : String(error) })
		}
	}

	counts() {
		const out = { queued: 0, waiting: 0, running: 0, claimed: 0, done: 0, failed: 0, cancelled: 0, total: this.tasks.length }
		for (const task of this.tasks) {
			if (Object.hasOwn(out, task.status)) out[task.status] += 1
		}
		out.active = out.queued + out.waiting + out.running + out.claimed
		return out
	}

	list() {
		const active = this.tasks.filter((t) => !TERMINAL.has(t.status))
		const settled = this.tasks.filter((t) => TERMINAL.has(t.status))
		return [...active, ...settled].map((t) => clone(t))
	}

	runningAgents() {
		let service
		try { service = this.agents() } catch { service = undefined }
		if (!service || typeof service.list !== 'function') return []
		let listed
		try { listed = service.list() } catch { return [] }
		if (!Array.isArray(listed)) return []
		const ids = []
		for (const agent of listed) {
			if (agent === null || typeof agent !== 'object' || agent.status !== 'running') continue
			const id = typeof agent.id === 'string' && agent.id !== '' ? agent.id : 'agent'
			if (!ids.includes(id)) ids.push(id)
		}
		return ids
	}

	/**
	 * 对空闲 Agent 取维护占用（runMaintenance），返回 { release, held, refused }。
	 * 空闲却正被其他维护任务占用的 Agent（status 仍为 idle，但 runMaintenance 抛
	 * "already has active work"）不阻塞队列：跳过并在任务说明中标注（它们不在回合中）。
	 */
	async acquireHolds() {
		let service
		try { service = this.agents() } catch { service = undefined }
		if (!service || typeof service.list !== 'function') return { release: async () => {}, held: 0, refused: [] }
		let listed
		try { listed = service.list() } catch { listed = [] }
		if (!Array.isArray(listed)) listed = []
		const idle = listed.filter((agent) => agent !== null && typeof agent === 'object'
			&& agent.status === 'idle'
			&& typeof agent.runMaintenance === 'function'
			&& typeof agent.whenIdle === 'function')
		const holdings = []
		const refused = []
		const release = async () => {
			for (const h of holdings) { try { h.resolve() } catch {} }
			await Promise.allSettled(holdings.map((h) => h.done))
		}
		for (const agent of idle) {
			let resolveGate
			const gate = new Promise((resolve) => { resolveGate = resolve })
			let done
			try {
				done = Promise.resolve(agent.runMaintenance(() => gate))
			} catch (error) {
				refused.push({
					id: typeof agent.id === 'string' && agent.id !== '' ? agent.id : 'agent',
					error: error instanceof Error ? error.message : String(error),
				})
				continue
			}
			done.catch(() => {})
			holdings.push({ resolve: resolveGate, done })
		}
		return { release, held: holdings.length, refused }
	}

	scheduleDrain(delay = 0) {
		if (this.disposed || this.drainTimer !== null) return
		this.drainTimer = setTimeout(() => {
			this.drainTimer = null
			if (this.draining) { this.scheduleDrain(50); return }
			this.drain().catch((error) => this.log('error', 'drain-failed', { error: error instanceof Error ? error.message : String(error) }))
		}, Math.max(0, delay))
		this.drainTimer.unref?.()
	}

	kick(delay = 0) {
		this.scheduleDrain(delay)
	}

	enqueue(input) {
		const kind = cleanText(input?.kind, 20)
		if (!REPAIR_TASK_KINDS.includes(kind)) return { ok: false, error: '未知任务类型（支持 align / allow / shim / agent）' }
		const target = cleanText(input?.target, 60)
		const plugin = cleanText(input?.plugin, 160)
		const version = cleanText(input?.version, 60)
		const shimId = cleanText(input?.shimId, 60)
		const reason = cleanText(input?.reason, 400)
		const promptText = cleanText(input?.prompt, 4000)
		if (kind === 'align' && target === '') return { ok: false, error: 'align 任务需要 target（目标 dsh 版本）' }
		if (kind === 'allow' && (plugin === '' || version === '' || target === '')) return { ok: false, error: 'allow 任务需要 plugin、version 与 target' }
		if (kind === 'shim' && shimId === '') return { ok: false, error: 'shim 任务需要 shimId' }
		if (kind === 'agent' && promptText === '' && reason === '') return { ok: false, error: 'agent 任务需要 prompt 或 reason' }
		const effectivePrompt = kind === 'agent' ? (promptText !== '' ? promptText : reason) : ''
		const existing = this.tasks.find((t) => !TERMINAL.has(t.status) && t.kind === kind && t.target === target && t.plugin === plugin && t.shimId === shimId && (kind !== 'agent' || (t.prompt ?? '') === effectivePrompt))
		if (existing !== undefined) return { ok: true, task: clone(existing), deduped: true }
		const now = this.now()
		const task = {
			id: nextId(now),
			createdAt: now,
			updatedAt: now,
			kind,
			target,
			plugin,
			version,
			shimId,
			reason,
			status: 'queued',
			attempts: 0,
			note: null,
			error: null,
			result: null,
			startedAt: null,
			finishedAt: null,
		}
		if (kind === 'agent') task.prompt = effectivePrompt
		task.title = taskTitle(task)
		if (kind !== 'agent') task.prompt = taskPrompt(task)
		this.tasks.unshift(task)
		// 只保留最近 MAX_TASKS 条：优先丢弃最旧的已结束任务
		while (this.tasks.length > MAX_TASKS) {
			let dropIndex = -1
			for (let i = this.tasks.length - 1; i >= 0; i -= 1) {
				if (TERMINAL.has(this.tasks[i].status)) { dropIndex = i; break }
			}
			if (dropIndex === -1) this.tasks.pop()
			else this.tasks.splice(dropIndex, 1)
		}
		this.save()
		this.log('info', 'enqueued', { id: task.id, kind, target, plugin, shimId })
		if (AUTO_KINDS.has(kind)) this.scheduleDrain(50)
		return { ok: true, task: clone(task), deduped: false }
	}

	cancel(id) {
		const task = this.tasks.find((t) => t.id === id)
		if (task === undefined) return { ok: false, error: '任务不存在' }
		if (TERMINAL.has(task.status)) return { ok: false, error: '任务已结束' }
		if (task.status === 'running') return { ok: false, error: '任务正在执行中，无法取消' }
		const now = this.now()
		task.status = 'cancelled'
		task.note = '已取消'
		task.updatedAt = now
		task.finishedAt = now
		this.save()
		this.log('info', 'cancelled', { id })
		this.scheduleDrain(50)
		return { ok: true, task: clone(task) }
	}

	/** Agent 认领一个排队中的 agent 任务（最早入队的优先）。 */
	claim(claimedBy = 'agent') {
		const candidates = this.tasks
			.filter((t) => t.kind === 'agent' && t.status === 'queued')
			.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
		const task = candidates[0]
		if (task === undefined) return { ok: false, error: '没有待认领的 Agent 修复任务' }
		const now = this.now()
		task.status = 'claimed'
		task.claimedBy = cleanText(String(claimedBy ?? 'agent'), 120) || 'agent'
		task.claimedAt = now
		task.attempts = (task.attempts ?? 0) + 1
		task.updatedAt = now
		this.save()
		this.log('info', 'claimed', { id: task.id, by: task.claimedBy })
		return { ok: true, task: clone(task) }
	}

	/** Agent 报告处理结果：ok=false 记失败（error / note），否则记完成。 */
	report(id, outcome) {
		const task = this.tasks.find((t) => t.id === id)
		if (task === undefined) return { ok: false, error: '任务不存在' }
		if (task.status !== 'claimed' && task.status !== 'queued' && task.status !== 'running') {
			return { ok: false, error: '任务不在可报告状态（需要先 claim）' }
		}
		const ok = outcome?.ok !== false
		const now = this.now()
		task.status = ok ? 'done' : 'failed'
		task.error = ok ? null : (cleanText(outcome?.error, 800) || cleanText(outcome?.note, 800) || 'Agent 报告失败')
		task.note = cleanText(outcome?.note, 800) || null
		if (outcome?.result !== undefined) task.result = clone(outcome.result)
		task.reportedBy = task.claimedBy ?? 'agent'
		task.finishedAt = now
		task.updatedAt = now
		this.save()
		this.log('info', 'reported', { id: task.id, status: task.status })
		return { ok: true, task: clone(task) }
	}

	retry(id) {
		const task = this.tasks.find((t) => t.id === id)
		if (task === undefined) return { ok: false, error: '任务不存在' }
		if (task.status !== 'failed' && task.status !== 'cancelled') return { ok: false, error: '只有失败或已取消的任务可以重试' }
		task.status = 'queued'
		task.error = null
		task.note = null
		task.result = null
		task.startedAt = null
		task.finishedAt = null
		task.updatedAt = this.now()
		this.save()
		this.log('info', 'retried', { id })
		this.scheduleDrain(50)
		return { ok: true, task: clone(task) }
	}

	clearSettled() {
		const before = this.tasks.length
		this.tasks = this.tasks.filter((t) => !TERMINAL.has(t.status))
		const removed = before - this.tasks.length
		if (removed > 0) this.save()
		return { ok: true, removed }
	}

	async drain() {
		if (this.draining || this.disposed) return
		this.draining = true
		try {
			for (;;) {
				if (this.disposed) break
				const task = this.tasks.find((t) => AUTO_KINDS.has(t.kind) && (t.status === 'queued' || t.status === 'waiting'))
				if (task === undefined) break
				if (task.status === 'queued') {
					task.status = 'waiting'
					task.updatedAt = this.now()
					this.save()
				}
				const busy = this.runningAgents()
				if (busy.length > 0) {
					const note = `等待 ${busy.length} 个运行中的 Agent 空闲（${busy.slice(0, 3).join(', ')}）…`
					if (task.note !== note) { task.note = note; task.updatedAt = this.now(); this.save() }
					this.scheduleDrain(2000)
					break
				}
				let holds
				try {
					holds = await this.acquireHolds()
				} catch (error) {
					task.note = '等待空闲 Agent 的维护占用：' + (error instanceof Error ? error.message : String(error))
					task.updatedAt = this.now()
					this.save()
					this.scheduleDrain(600)
					break
				}
				// 取占用后再次确认没有新启动的 Agent
				const busyNow = this.runningAgents()
				if (busyNow.length > 0) {
					await holds.release()
					task.note = `等待 ${busyNow.length} 个运行中的 Agent 空闲（${busyNow.slice(0, 3).join(', ')}）…`
					task.updatedAt = this.now()
					this.save()
					this.scheduleDrain(1500)
					break
				}
				const startedAt = this.now()
				task.status = 'running'
				task.startedAt = startedAt
				task.updatedAt = startedAt
				task.attempts = (task.attempts ?? 0) + 1
				const skipped = Array.isArray(holds.refused) && holds.refused.length > 0
					? ` · 跳过 ${holds.refused.length} 个其他维护中的 Agent（${holds.refused.slice(0, 2).map((r) => r.id).join(', ')}）`
					: ''
				task.note = (holds.held > 0 ? `执行中（已占用 ${holds.held} 个空闲 Agent 维护窗口）…` : '执行中…') + skipped
				task.error = null
				this.save()
				this.log('info', 'task-start', { id: task.id, kind: task.kind, attempts: task.attempts, held: holds.held, skipped: holds.refused?.length ?? 0 })
				let outcome
				try {
					outcome = await this.runTask(clone(task))
				} catch (error) {
					outcome = { ok: false, error: error instanceof Error ? error.message : String(error) }
				}
				await holds.release()
				const finishedAt = this.now()
				if (outcome === null || outcome === undefined || outcome.ok === false) {
					task.status = 'failed'
					task.error = cleanText(outcome?.error, 800) || '执行失败'
					task.note = cleanText(outcome?.note, 400) || null
				} else {
					task.status = 'done'
					task.error = null
					task.note = cleanText(outcome.note, 400) || null
					if (outcome.result !== undefined) task.result = clone(outcome.result)
				}
				task.finishedAt = finishedAt
				task.updatedAt = finishedAt
				this.save()
				this.log('info', 'task-settled', { id: task.id, status: task.status })
			}
		} finally {
			this.draining = false
			if (!this.disposed && this.tasks.some((t) => AUTO_KINDS.has(t.kind) && (t.status === 'queued' || t.status === 'waiting'))) this.scheduleDrain(100)
		}
	}

	dispose() {
		this.disposed = true
		if (this.drainTimer !== null) {
			clearTimeout(this.drainTimer)
			this.drainTimer = null
		}
	}
}
