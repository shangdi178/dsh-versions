/**
 * dsh-versions — agent 工具接口。
 *
 * 把版本管理 / 兼容性能力暴露成 dsh agent 工具，让用户会话里的 agent 在遇到
 * 插件不兼容、升级失败、垫片问题时可以自己查询与处理：
 *
 *   dsh_versions_status          当前版本 / 更新可用性 / 升级状态 / 上次对齐 / 垫片 / 快照 / 豁免
 *   dsh_versions_compat_check    安装前兼容性预检（目标 dsh-settings 导出 vs 已装插件具名导入）
 *   dsh_versions_align_plugins   预演或执行插件对齐（apply=false 预演，apply=true 改 profile）
 *   dsh_versions_shims           列出 / 应用 / 移除可逆兼容垫片
 *   dsh_versions_history         升级历史 + 本地快照
 *   dsh_versions_diagnostics     插件 / 框架 / npm / Node 路径诊断
 *
 * 只暴露可逆或只读操作；升级/恢复/重启会重启宿主服务，仍由 UI 或 HTTP 接口触发，
 * 避免 agent 在回合中途把自身宿主重启掉。
 *
 * 工具定义遵循 ctx.tools.register 的原始 JSON Schema 子集（同 dsh-graded-mode）。
 */

const TEXT = (text) => [{ type: 'text', text: String(text) }]

function outputSpec(description) {
	return {
		schema: {
			type: 'object',
			additionalProperties: false,
			required: ['ok', 'text'],
			properties: {
				ok: { type: 'boolean', description: 'Whether the operation succeeded.' },
				text: { type: 'string', description: 'Human-readable summary for the agent.' },
				data: { type: 'object', description: description ?? 'Structured result data.' },
			},
		},
		render: (_args, value) => TEXT(value.text),
	}
}

function plainData(value) {
	try {
		const parsed = JSON.parse(JSON.stringify(value ?? {}))
		return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : { value: parsed }
	} catch {
		return {}
	}
}

function fmtTime(value) {
	const d = new Date(value)
	if (Number.isNaN(d.getTime())) return String(value ?? '—')
	return d.toISOString().replace('T', ' ').slice(0, 16) + 'Z'
}

function errText(error) {
	return error instanceof Error ? error.message : String(error ?? '')
}

/**
 * 构建 agent 工具定义。
 * @param {{
 *   status: () => Promise<object>,
 *   compatCheck: (target: string) => Promise<object>,
 *   align: (target: string, apply: boolean) => Promise<object>,
 *   upgradeBusy: () => boolean,
 *   shims: () => object[],
 *   applyShim: (id: string) => object,
 *   removeShim: (id: string) => object,
 *   history: () => object[],
 *   snapshots: () => object[],
 *   diagnostics: () => Promise<object>,
 * }} deps
 * @returns {object[]} tool definitions ready for ctx.tools.register
 */
export function buildAgentTools(deps) {
	const tools = []

	tools.push({
		name: 'dsh_versions_status',
		description: '查看 dsh 主程序与 dsh-versions 插件状态：当前版本、latest 与更新可用性、升级中状态、上次插件对齐结果、兼容性垫片（可逆）、快照数量、版本豁免与引擎平台支持（升级/恢复/重启仅 Windows 可用）。排查 dsh 版本或插件兼容问题前先调用。',
		parameters: { type: 'object', additionalProperties: false, properties: {} },
		output: outputSpec('Status snapshot, including framework, upgrade, pluginAlign, shims, snapshots, exemptions.'),
		timeoutMs: 30000,
		async execute() {
			try {
				const s = await deps.status()
				const fw = s.framework ?? {}
				const releaseText = fw.version && s.latest
					? (s.updateAvailable ? `（发现新版本 ${s.latest}）` : (s.aheadOfLatest ? '（高于 latest 渠道）' : '（已是最新）'))
					: ''
				const lines = [
					`dsh 主程序: ${fw.version ?? '未知'}${releaseText} · latest: ${s.latest ?? '未知'}`,
					`dsh-versions 插件: ${s.pluginVersion ?? '?'} · profile: ${s.profile ?? '?'} · 引擎支持: ${s.engineSupported ? '是（Windows）' : '否（仅版本查看/更新检查）'}${s.desktop ? ' · 桌面版' : ''}`,
				]
				if (s.upgrade && s.upgrade.status && s.upgrade.status !== 'idle') {
					lines.push(`升级状态: ${s.upgrade.status} — ${s.upgrade.message ?? ''}`)
				}
				if (s.pluginAlign) {
					const plans = Array.isArray(s.pluginAlign.plugins) ? s.pluginAlign.plugins : []
					const up = plans.filter((p) => p.action === 'upgrade').length
					const blocked = plans.filter((p) => p.action === 'blocked' || p.action === 'unknown').length
					const how = s.pluginAlign.ok === false ? '失败' : (s.pluginAlign.applied ? '已执行' : '仅预演')
					lines.push(`上次插件对齐: ${how} → ${s.pluginAlign.target ?? '?'}（${up} 个待升级 / ${blocked} 个无法对齐）${s.pluginAlign.at ? ' · ' + fmtTime(s.pluginAlign.at) : ''}`)
				} else {
					lines.push('上次插件对齐: 无')
				}
				const shims = Array.isArray(s.shims) ? s.shims : []
				lines.push('兼容性垫片: ' + (shims.length === 0
					? '无'
					: shims.map((x) => `${x.id}=${x.applied ? '已生效' : (x.enabled ? (x.applicable ? '已启用' : '待命') : '未启用')}${x.applicable ? '' : '[不适用]'}`).join('、')))
				const exemptions = Object.entries(s.exemptions ?? {})
				lines.push('版本豁免: ' + (exemptions.length === 0 ? '无' : exemptions.map(([pkg, vs]) => `${pkg}（${(vs ?? []).join(', ')}）`).join('；')))
				if (s.repairQueue && s.repairQueue.counts) {
					const qc = s.repairQueue.counts
					const runningIds = Array.isArray(s.repairQueue.runningAgents) ? s.repairQueue.runningAgents : []
					lines.push(`兼容修复队列: 待处理 ${(qc.queued ?? 0) + (qc.waiting ?? 0)} · 执行中 ${qc.running ?? 0} · 完成 ${qc.done ?? 0} · 失败 ${qc.failed ?? 0}${runningIds.length > 0 ? ' · 运行中的 Agent ' + runningIds.length : ''}`)
				}
				lines.push(`本地快照: ${(s.snapshots ?? []).length} 个 · 升级历史: ${(s.history ?? []).length} 条`)
				return { ok: true, text: lines.join('\n'), data: plainData(s) }
			} catch (error) {
				return { ok: false, text: '读取 dsh-versions 状态失败：' + errText(error), data: {} }
			}
		},
	})

	tools.push({
		name: 'dsh_versions_compat_check',
		description: '安装前兼容性预检：下载目标版本 @deepseek-ai/dsh-settings 的导出表，与已安装第三方插件的具名导入比对，列出升级后将因导出缺失而无法加载的插件。只读、无副作用；target 为目标 dsh 版本号（如 "0.3.0-rc.4"）。',
		parameters: {
			type: 'object',
			additionalProperties: false,
			required: ['target'],
			properties: {
				target: { type: 'string', description: '目标 dsh 版本号（npm 上已发布的版本，如 0.3.0-rc.4）' },
			},
		},
		output: outputSpec('Compatibility check result: target, scanned, incompatible[{name, version, missing}], checkedAt.'),
		timeoutMs: 60000,
		async execute(args) {
			const target = String(args?.target ?? '').trim()
			if (target === '') return { ok: false, text: '缺少 target（目标 dsh 版本号）。', data: {} }
			try {
				const r = await deps.compatCheck(target)
				const bad = Array.isArray(r.incompatible) ? r.incompatible : []
				const lines = bad.length === 0
					? [`✓ 兼容性通过：目标 ${target}，已扫描 ${r.scanned ?? 0} 个插件，未发现引用被移除导出的插件。`]
					: [`⚠ 目标 ${target}：已扫描 ${r.scanned ?? 0} 个插件，${bad.length} 个升级后将无法加载：`]
				for (const p of bad) lines.push(`- ${p.name}@${p.version ?? '?'} 缺: ${(p.missing ?? []).join(', ')}`)
				return { ok: true, text: lines.join('\n'), data: plainData(r) }
			} catch (error) {
				return { ok: false, text: '兼容性检查失败：' + errText(error), data: {} }
			}
		},
	})

	tools.push({
		name: 'dsh_versions_align_plugins',
		description: '插件对齐：为目标 dsh 版本计算哪些第三方插件需要升级（预演），或真正执行对齐（写回 profile 的 package.json 与 pnpm-workspace.yaml overrides，并运行 dsh plugin install；失败自动还原）。默认仅预演；只有用户明确同意修改 profile 时才传 apply=true。升级任务进行中会拒绝。',
		parameters: {
			type: 'object',
			additionalProperties: false,
			required: ['target'],
			properties: {
				target: { type: 'string', description: '目标 dsh 版本号' },
				apply: { type: 'boolean', description: 'true=真正执行对齐；默认 false 仅预演（只读）' },
			},
		},
		output: outputSpec('Alignment plan or execution report: ok, applied, plugins[{name, current, candidate, action, reason}], error, rollbackOk.'),
		timeoutMs: 1500000,
		async execute(args) {
			const target = String(args?.target ?? '').trim()
			if (target === '') return { ok: false, text: '缺少 target（目标 dsh 版本号）。', data: {} }
			const apply = args?.apply === true
			if (apply && deps.upgradeBusy()) return { ok: false, text: '升级任务进行中，暂不能执行插件对齐。', data: {} }
			try {
				const r = await deps.align(target, apply)
				const plans = Array.isArray(r.plugins) ? r.plugins : []
				const upgrades = plans.filter((p) => p.action === 'upgrade')
				const blocked = plans.filter((p) => p.action === 'blocked' || p.action === 'unknown')
				const lines = []
				if (!apply) lines.push(`插件对齐预演（目标 ${target}）：${upgrades.length} 个待升级，${blocked.length} 个无法对齐。`)
				else if (r.ok === false) lines.push(`插件对齐失败（目标 ${target}）${r.error ? '：' + r.error : ''}`)
				else lines.push(`插件对齐已执行（目标 ${target}）：${upgrades.length} 个待升级，${blocked.length} 个无法对齐。`)
				for (const p of upgrades) lines.push(`- 升级 ${p.name}: ${p.current ?? '?'} → ${p.candidate ?? '?'}`)
				for (const p of blocked) lines.push(`- 阻断 ${p.name}: ${p.reason ?? '无兼容版本'}`)
				const payload = plainData(r)
				delete payload.installOutput
				if (typeof r.installOutput === 'string' && r.installOutput !== '') {
					payload.installOutputTail = r.installOutput.split(/\r?\n/u).slice(-8).join('\n')
				}
				return { ok: r.ok !== false, text: lines.join('\n'), data: payload }
			} catch (error) {
				return { ok: false, text: '插件对齐失败：' + errText(error), data: {} }
			}
		},
	})

	tools.push({
		name: 'dsh_versions_shims',
		description: '管理可逆兼容垫片：把被新版 dsh 删除的旧 API 移植回框架文件（或从本地备份恢复旧包），让旧插件继续加载。action=list 查看状态；action=apply 启用并应用（需 id）；action=remove 停用并还原框架文件（需 id）。垫片只在适用版本系列生效，不适用版本只记为待命。',
		parameters: {
			type: 'object',
			additionalProperties: false,
			required: ['action'],
			properties: {
				action: { type: 'string', enum: ['list', 'apply', 'remove'], description: 'list 查看 / apply 启用并应用 / remove 停用并还原' },
				id: { type: 'string', description: '垫片 id（apply / remove 必填；list 可查看已有 id）' },
			},
		},
		output: outputSpec('Shim list and the effect of the requested action: ok, shims[{id, name, description, applicable, applied, enabled}], result.'),
		timeoutMs: 30000,
		async execute(args) {
			const action = String(args?.action ?? 'list')
			const id = typeof args?.id === 'string' ? args.id.trim() : ''
			let result = null
			try {
				if (action === 'apply' || action === 'remove') {
					if (id === '') return { ok: false, text: '缺少 id（垫片 id），可先用 action=list 查看。', data: {} }
					result = action === 'apply' ? deps.applyShim(id) : deps.removeShim(id)
					if (result?.ok === false) return { ok: false, text: `垫片 ${action} 失败（${id}）：${result.error ?? '未知错误'}`, data: plainData({ result }) }
				} else if (action !== 'list') {
					return { ok: false, text: 'action 必须是 list / apply / remove。', data: {} }
				}
				const shims = deps.shims()
				const lines = [`兼容性垫片（${shims.length}）：`]
				if (shims.length === 0) lines.push('- 无')
				for (const s of shims) {
					const state = s.applied ? '已生效' : (s.enabled ? (s.applicable ? '已启用' : '待命') : '未启用')
					lines.push(`- ${s.id}（${s.name}）: ${state}${s.applicable ? '' : ' · 当前 dsh 版本不适用'}`)
				}
				if (result !== null) {
					const head = result.standby === true
						? (result.message ?? '当前版本不需要此垫片，已记为启用（版本变化时自动生效）。')
						: `已${action === 'apply' ? '启用' : '停用'}垫片 ${id}。`
					lines.unshift(head)
				}
				return { ok: true, text: lines.join('\n'), data: plainData({ action, result, shims }) }
			} catch (error) {
				return { ok: false, text: `垫片操作失败：${errText(error)}`, data: {} }
			}
		},
	})

	tools.push({
		name: 'dsh_versions_repair_queue',
		description: '兼容修复队列（类似 dsh-market 的 Agent 安全队列）：把需要修改 profile / node_modules 的修复动作排队，等所有运行中的 Agent 空闲并取得 runMaintenance 维护占用后串行执行。action=list 查看；action=enqueue 入队（kind=align 需 target；kind=allow 需 plugin、version、target 授权 exact-version 豁免；kind=shim 需 shimId；kind=agent 需 prompt/reason，留给 Agent 认领）；action=claim 认领最早的 agent 任务并拿到 prompt；action=report 报告结果（id、ok、note、error）；action=cancel / retry 需要 id；action=clear 清空已结束任务。',
		parameters: {
			type: 'object',
			additionalProperties: false,
			required: ['action'],
			properties: {
				action: { type: 'string', enum: ['list', 'enqueue', 'claim', 'report', 'cancel', 'retry', 'clear'], description: 'list / enqueue / claim / report / cancel / retry / clear' },
				kind: { type: 'string', enum: ['align', 'allow', 'shim', 'agent'], description: 'enqueue 时的任务类型' },
				target: { type: 'string', description: '目标 dsh 版本号（align / allow 需要）' },
				plugin: { type: 'string', description: '插件包名（allow / agent 可选）' },
				version: { type: 'string', description: '插件当前版本（allow 需要）' },
				shimId: { type: 'string', description: '垫片 id（shim 需要）' },
				id: { type: 'string', description: '任务 id（report / cancel / retry 需要）' },
				reason: { type: 'string', description: '可选：入队原因说明' },
				prompt: { type: 'string', description: 'agent 任务的修复说明（kind=agent 时与 reason 至少一项）' },
				note: { type: 'string', description: 'report：结果说明' },
				error: { type: 'string', description: 'report：失败原因（ok=false 时）' },
				ok: { type: 'boolean', description: 'report：true（默认）=完成，false=失败' },
			},
		},
		output: outputSpec('Repair queue snapshot: busy, counts, runningAgents, tasks[{id, kind, title, status, note, error, target, plugin, version, shimId, prompt, attempts}].'),
		timeoutMs: 15000,
		async execute(args, exec) {
			const queue = deps.repairQueue?.()
			if (!queue) return { ok: false, text: '兼容修复队列不可用。', data: {} }
			const action = String(args?.action ?? 'list')
			let result = null
			try {
				if (action === 'enqueue') {
					result = queue.enqueue({ kind: args?.kind, target: args?.target, plugin: args?.plugin, version: args?.version, shimId: args?.shimId, reason: args?.reason, prompt: args?.prompt })
					if (result.ok === false) return { ok: false, text: '加入修复队列失败：' + (result.error ?? '参数无效'), data: {} }
				} else if (action === 'claim') {
					const sessionId = exec?.agent?.session?.id ?? exec?.agent?.id ?? 'agent'
					result = queue.claim('agent:' + String(sessionId))
					if (result.ok === false) return { ok: false, text: '认领失败：' + (result.error ?? '没有待认领的任务'), data: {} }
				} else if (action === 'report') {
					const id = typeof args?.id === 'string' ? args.id.trim() : ''
					if (id === '') return { ok: false, text: '缺少 id。', data: {} }
					result = queue.report(id, { ok: args?.ok !== false, note: args?.note, error: args?.error })
					if (result.ok === false) return { ok: false, text: '报告失败：' + (result.error ?? '未知错误'), data: {} }
				} else if (action === 'cancel') {
					const id = typeof args?.id === 'string' ? args.id.trim() : ''
					if (id === '') return { ok: false, text: '缺少 id。', data: {} }
					result = queue.cancel(id)
					if (result.ok === false) return { ok: false, text: '取消失败：' + (result.error ?? '未知错误'), data: {} }
				} else if (action === 'retry') {
					const id = typeof args?.id === 'string' ? args.id.trim() : ''
					if (id === '') return { ok: false, text: '缺少 id。', data: {} }
					result = queue.retry(id)
					if (result.ok === false) return { ok: false, text: '重试失败：' + (result.error ?? '未知错误'), data: {} }
				} else if (action === 'clear') {
					result = queue.clearSettled()
				} else if (action !== 'list') {
					return { ok: false, text: 'action 必须是 list / enqueue / claim / report / cancel / retry / clear。', data: {} }
				}
				const tasks = queue.list()
				const counts = queue.counts()
				const lines = []
				if (action === 'enqueue' && result?.deduped === true) lines.push(`已在队列中：${result.task.title}（${result.task.id}）`)
				else if (action === 'enqueue' && result?.task) lines.push(`已加入队列：${result.task.title}（${result.task.id}）`)
				else if (action === 'clear') lines.push(`已清空 ${result?.removed ?? 0} 个已结束任务。`)
				else if (action === 'report' && result?.task) lines.push(`已报告任务 ${result.task.id}：${result.task.status === 'done' ? '完成' : '失败'}`)
				else if (action === 'cancel' && result?.task) lines.push(`已取消任务 ${result.task.id}`)
				else if (action === 'retry' && result?.task) lines.push(`已重试任务 ${result.task.id}`)
				if (action === 'claim' && result?.task) {
					lines.length = 0
					lines.push(`已认领任务 ${result.task.id}：${result.task.title}`)
					if (result.task.prompt) lines.push('修复说明：' + result.task.prompt)
					if (result.task.reason) lines.push('原因：' + result.task.reason)
					lines.push('完成后调用 dsh_versions_repair_queue {action:"report", id:"' + result.task.id + '", ok:true, note:"..."} 报告结果。')
					return { ok: true, text: lines.join('\n'), data: plainData({ action, task: result.task, counts, runningAgents: queue.runningAgents(), tasks, result }) }
				}
				lines.push(`修复队列：排队 ${counts.queued} · 等待 Agent 空闲 ${counts.waiting} · 执行中 ${counts.running} · Agent 处理中 ${counts.claimed ?? 0} · 完成 ${counts.done} · 失败 ${counts.failed} · 已取消 ${counts.cancelled}`)
				const running = queue.runningAgents()
				if (running.length > 0 && (counts.queued + counts.waiting) > 0) {
					lines.push(`运行中的 Agent（${running.length}）：${running.slice(0, 5).join(', ')} —— 队列会在它们空闲后自动继续。`)
				}
				const active = tasks.filter((t) => ['queued', 'waiting', 'running', 'claimed'].includes(t.status))
				for (const t of active) lines.push(`- [${t.status}] ${t.title}${t.note ? ' · ' + t.note : ''}（${t.id}）`)
				if (active.length === 0) lines.push('（当前没有待处理的修复任务）')
				return { ok: true, text: lines.join('\n'), data: plainData({ action, counts, runningAgents: running, tasks, result }) }
			} catch (error) {
				return { ok: false, text: '修复队列操作失败：' + errText(error), data: {} }
			}
		},
	})

	tools.push({
		name: 'dsh_versions_history',
		description: '读取 dsh 版本升级历史与本地版本快照列表（只读，用于排查或决定回滚目标）。',
		parameters: {
			type: 'object',
			additionalProperties: false,
			properties: {
				limit: { type: 'integer', description: '返回最近多少条升级历史，默认 10，最大 50' },
			},
		},
		output: outputSpec('Upgrade history entries and local snapshots.'),
		timeoutMs: 15000,
		async execute(args) {
			try {
				const raw = Number.isFinite(args?.limit) ? Math.floor(args.limit) : 10
				const limit = Math.max(1, Math.min(50, raw))
				const history = deps.history().slice(0, limit)
				const snapshots = deps.snapshots()
				const lines = [`升级历史（最近 ${history.length} 条）：`]
				if (history.length === 0) lines.push('- 无')
				for (const h of history) lines.push(`- ${fmtTime(h.at)} ${h.from} → ${h.to} [${h.result}]`)
				lines.push('本地快照: ' + (snapshots.length === 0 ? '无' : snapshots.map((s) => `${s.version}${s.usable ? '' : '（损坏）'}`).join('、')))
				return { ok: true, text: lines.join('\n'), data: plainData({ history, snapshots }) }
			} catch (error) {
				return { ok: false, text: '读取历史失败：' + errText(error), data: {} }
			}
		},
	})

	tools.push({
		name: 'dsh_versions_diagnostics',
		description: '读取 dsh-versions 插件、dsh 主程序、npm 入口与系统 Node.js 的路径/版本诊断信息（只读，用于排查无法升级或插件对齐失败的原因）。',
		parameters: { type: 'object', additionalProperties: false, properties: {} },
		output: outputSpec('Diagnostics: plugin, process, desktop, framework, npm entry, system Node.js, snapshots dir.'),
		timeoutMs: 40000,
		async execute() {
			try {
				const d = await deps.diagnostics()
				const proc = d.process ?? {}
				const fw = d.framework ?? {}
				const plugin = d.plugin ?? {}
				const nodeMeta = d.node?.output ?? d.node?.error ?? ''
				const lines = [
					`插件: ${plugin.version ?? '?'}（${plugin.path ?? '?'}）`,
					`运行环境: ${proc.versions?.node ? 'Node.js ' + proc.versions.node : '?'}${proc.versions?.electron ? ' · Electron ' + proc.versions.electron : ''}${d.desktop ? ' · Windows 桌面版' : ''}`,
					`dsh 核心: ${fw.version ?? '?'}（${fw.dshDir ?? fw.pkgPath ?? '?'}）`,
					`npm 入口: ${d.legacyNpmCliJs ?? '?'}（${d.legacyNpmCliExists ? '存在' : '缺失'}）`,
					`系统 Node.js: ${d.systemNode ?? '未找到'}${nodeMeta !== '' ? ' · ' + nodeMeta : ''}`,
					`快照目录: ${d.snapshotsDir ?? '?'}`,
				]
				return { ok: true, text: lines.join('\n'), data: plainData(d) }
			} catch (error) {
				return { ok: false, text: '诊断失败：' + errText(error), data: {} }
			}
		},
	})

	return tools
}

export const AGENT_TOOL_NAMES = [
	'dsh_versions_status',
	'dsh_versions_compat_check',
	'dsh_versions_align_plugins',
	'dsh_versions_shims',
	'dsh_versions_repair_queue',
	'dsh_versions_history',
	'dsh_versions_diagnostics',
]
