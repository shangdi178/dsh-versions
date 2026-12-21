window.__ModuleLoader__.load({
	id: "dsh-versions",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		const react = require("react");
		const h = react.createElement;

		//#region styles
		const css = ".dv_section{width:100%;max-width:820px;color:var(--dsw-alias-label-primary);flex-direction:column;gap:14px;display:flex}"
			+ ".dv_head{align-items:flex-start;justify-content:space-between;display:flex;gap:12px;flex-wrap:wrap}"
			+ ".dv_titleGroup{display:flex;flex-direction:column;gap:2px;min-width:0}"
			+ ".dv_head h3{margin:0;font-size:15px;font-weight:650;line-height:22px}"
			+ ".dv_card h3.dv_cardTitle{margin:0;font-size:13px;font-weight:600;line-height:20px}"
			+ ".dv_sub{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;margin:0}"
			+ ".dv_headActions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}"
			+ ".dv_note{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;margin:0}"
			+ ".dv_message{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;margin:0}"
			+ ".dv_message[data-error=true]{color:var(--dsw-alias-state-error-primary)}"
			+ ".dv_btn{border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);background:0 0;font:inherit;font-size:12px;line-height:18px;cursor:pointer;border-radius:8px;padding:4px 14px;flex:none;transition:border-color .15s ease,background-color .15s ease,color .15s ease,filter .15s ease}"
			+ ".dv_btn:hover:not(:disabled){border-color:var(--dsw-alias-state-business-primary)}"
			+ ".dv_btn:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}"
			+ ".dv_btn:disabled{opacity:.5;cursor:default}"
			+ ".dv_btn[data-confirm=true]{border-color:var(--dsw-alias-state-warning-primary);color:var(--dsw-alias-state-warning-primary)}"
			+ ".dv_btnSmall{padding:2px 10px}"
			+ ".dv_btnGhost{border-color:transparent}"
			+ ".dv_btnGhost:hover:not(:disabled){border-color:var(--dsw-alias-border-l2)}"
			+ ".dv_btnPrimary{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary);color:#fff}"
			+ ".dv_btnPrimary:hover:not(:disabled){border-color:var(--dsw-alias-state-business-primary);filter:brightness(1.08)}"
			+ ".dv_btnPrimary[data-confirm=true]{border-color:var(--dsw-alias-state-warning-primary);background:var(--dsw-alias-state-warning-primary);color:#fff}"
			+ ".dv_card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;padding:14px;flex-direction:column;gap:10px;display:flex}"
			+ ".dv_hero{border-color:var(--dsw-alias-state-business-primary);background:linear-gradient(135deg,var(--dsw-alias-bg-layer-3) 0%,var(--dsw-alias-bg-layer-2) 100%)}"
			+ ".dv_heroGrid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px;align-items:start}"
			+ "@media (max-width:640px){.dv_heroGrid{grid-template-columns:1fr}}"
			+ ".dv_heroMain{display:flex;flex-direction:column;gap:8px;min-width:0}"
			+ ".dv_heroSide{display:flex;flex-direction:column;gap:8px;min-width:0}"
			+ ".dv_eyebrow{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary);font-weight:600}"
			+ ".dv_heroVerRow{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}"
			+ ".dv_verBig{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:24px;font-weight:650;line-height:30px}"
			+ ".dv_verError{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:15px;font-weight:650;line-height:22px;text-decoration:line-through;opacity:.75}"
			+ ".dv_metaRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap}"
			+ ".dv_grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}"
			+ ".dv_tile{border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:6px 10px;background:var(--dsw-alias-bg-layer-2);display:flex;flex-direction:column;gap:2px;min-width:0}"
			+ ".dv_tileLabel{font-size:10px;letter-spacing:.03em;color:var(--dsw-alias-label-tertiary);white-space:nowrap}"
			+ ".dv_tileValue{font-size:12px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
			+ ".dv_row{align-items:center;gap:10px;display:flex}"
			+ ".dv_rowWrap{flex-wrap:wrap}"
			+ ".dv_spacer{flex:1}"
			+ ".dv_name{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}"
			+ ".dv_ver{color:var(--dsw-alias-label-secondary);font-size:12px;flex:none}"
			+ ".dv_banner{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);border-radius:10px;padding:8px 12px;align-items:center;gap:10px;display:flex}"
			+ ".dv_banner[data-active=true]{border-color:var(--dsw-alias-state-business-primary)}"
			+ ".dv_banner[data-state=failed],.dv_banner[data-state=rollback]{border-color:var(--dsw-alias-state-error-primary)}"
			+ ".dv_banner[data-state=done]{border-color:var(--dsw-alias-state-success-primary)}"
			+ ".dv_spinner{width:14px;height:14px;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-state-business-primary);border-radius:50%;animation:dvspin 1s linear infinite;flex:none}"
			+ "@keyframes dvspin{to{transform:rotate(360deg)}}"
			+ ".dv_bannerText{font-size:12px;line-height:18px;flex:1;min-width:0;word-break:break-word}"
			+ ".dv_tableWrap{overflow-x:auto;margin:0 -2px;padding:0 2px}"
			+ ".dv_table{width:100%;border-collapse:collapse;font-size:12px}"
			+ ".dv_table th{color:var(--dsw-alias-label-tertiary);font-size:11px;font-weight:500;text-align:left;padding:4px 8px;border-bottom:1px solid var(--dsw-alias-border-l2);white-space:nowrap}"
			+ ".dv_table td{padding:6px 8px;border-bottom:1px solid var(--dsw-alias-border-l2);vertical-align:middle}"
			+ ".dv_table tr:last-child td{border-bottom:0}"
			+ ".dv_table tbody tr[data-current=true] td{background:var(--dsw-alias-bg-layer-2)}"
			+ ".dv_mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px}"
			+ ".dv_nameCell{max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
			+ ".dv_chipCell{display:flex;gap:4px;flex-wrap:wrap}"
			+ ".dv_chip{border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-tertiary);border-radius:999px;padding:1px 8px;font-size:11px;line-height:16px;display:inline-block;white-space:nowrap}"
			+ ".dv_chip[data-kind=channel]{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary)}"
			+ ".dv_chip[data-kind=ok]{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}"
			+ ".dv_chip[data-kind=update]{border-color:var(--dsw-alias-state-warning-primary);color:var(--dsw-alias-state-warning-primary)}"
			+ ".dv_chip[data-kind=current]{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}"
			+ ".dv_chip[data-kind=error]{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}"
			+ ".dv_chip[data-kind=muted]{opacity:.75}"
			+ ".dv_toolbar{align-items:center;gap:6px;flex-wrap:wrap;display:flex}"
			+ ".dv_pill{border:1px solid var(--dsw-alias-border-l2);background:0 0;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;border-radius:999px;padding:2px 10px;cursor:pointer}"
			+ ".dv_pill:hover{border-color:var(--dsw-alias-state-business-primary)}"
			+ ".dv_pill:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}"
			+ ".dv_pill[data-active=true]{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary)}"
			+ ".dv_details{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;padding:10px 14px}"
			+ ".dv_details>summary{cursor:pointer;font-size:12px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-secondary);display:flex;align-items:center;gap:6px;flex-wrap:wrap;list-style-position:outside}"
			+ ".dv_details>summary:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;border-radius:4px}"
			+ ".dv_details[open]{padding-bottom:14px}"
			+ ".dv_detailsInner{margin-top:10px;flex-direction:column;gap:10px;display:flex}"
			+ ".dv_summaryCount{color:var(--dsw-alias-label-tertiary);font-weight:400;font-size:11px}"
			+ ".dv_histRow{align-items:center;gap:10px;display:flex;font-size:12px}"
			+ ".dv_histText{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
			+ ".dv_input{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;border-radius:6px;padding:3px 8px;width:140px;flex:none}"
			+ ".dv_input:focus{outline:0;border-color:var(--dsw-alias-state-business-primary)}"
			+ ".dv_kv{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 14px;font-size:12px;align-items:start}"
			+ ".dv_kvKey{color:var(--dsw-alias-label-tertiary);white-space:nowrap}"
			+ ".dv_kvVal{word-break:break-all}"
			+ ".dv_code{margin:0;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:8px 10px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto}"
			+ ".dv_raw{border-top:1px dashed var(--dsw-alias-border-l2);padding-top:8px}"
			+ ".dv_raw>summary{cursor:pointer;font-size:11px;color:var(--dsw-alias-label-tertiary)}"
			+ ".dv_raw[open]>summary{margin-bottom:8px}"
			+ ".dv_footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}";
		if (typeof document !== "undefined" && document.querySelector('style[data-plugin="dsh-versions"]') === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-versions";
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		//#endregion

		const NS = "dsh-versions";
		const zh = {
			nav: "版本管理",
			tab: "版本管理",
			title: "dsh 版本管理",
			subtitle: "本地版本管理 · 仅限本机访问",
			relaunch: "重启服务",
			desktopMode: "使用 DeepSeek 官方签名安装包切换桌面版。下方版本号来自 npm，能否安装以官方桌面包为准。请等到出现退出提示，再从「应用」菜单完全退出。切换前会备份应用和本地数据。",
			desktopBlocked: "当前桌面环境不支持此 Windows x64 安装流程。",
			desktopPending: "正在准备桌面操作，请等待退出提示。",
			desktopSnapshots: "已缓存的桌面安装包",
			desktopSnapshotsIntro: "离线恢复使用已缓存的整套签名安装包，并在开始前重新验签。",
			diagnostics: "运行诊断",
			relaunchStarted: "重启已发起：页面稍后会短暂断连，属正常现象；几秒后刷新即可。",
			loadError: "暂时无法读取版本信息。",
			platformBlocked: "当前平台不支持在线升级/重启（仅 Windows）：引擎依赖 robocopy / schtasks / Windows PowerShell 5.1。版本查看与更新检查不受影响。",
			framework: "dsh 主程序",
			currentVersion: "当前版本",
			unknown: "未知",
			channels: "渠道",
			profileLabel: "配置",
			releases: "npm 版本列表",
			releasesLoading: "正在读取 npm 版本列表…",
			releasesError: "暂时无法读取 npm 版本列表。",
			releasesEmpty: "当前筛选条件下没有版本。",
			releasesCount: "{n} 个版本",
			colVersion: "版本",
			colDate: "发布时间",
			colChannel: "渠道",
			colAction: "操作",
			install: "安装",
			reinstall: "重装",
			update: "更新",
			confirmInstall: "确认安装？",
			compatConfirm: "⚠ 跨次版本安装：{from} → {to} 可能包含破坏性变更，已安装的第三方插件（Web UI 套件、市场等）可能暂时无法加载。再次点击确认以继续。",
			compatChecking: "正在检查插件兼容性…",
			compatCheckFailed: "插件兼容性检查失败（不影响安装本身）。",
			compatFound: "⚠ 发现不兼容插件，升级后它们将无法加载（可先停用或等兼容版本）：",
			compatAllOk: "兼容性检查通过：已安装插件与目标版本兼容。",
			installedMarker: "当前",
			upgrading: "升级中",
			bannerIdle: "",
			stageStarting: "准备中",
			stageInstalling: "安装中",
			stageStopped: "服务已停止",
			stageShim: "应用垫片",
			stageAligning: "对齐插件",
			stageRollback: "回滚中",
			stageRelaunching: "重启中",
			stageDone: "完成",
			stageFailed: "失败",
			history: "升级历史",
			historyEmpty: "还没有升级记录。",
			historyResult: { success: "成功", "rolled-back": "已回滚", failed: "失败" },
			restore: "恢复",
			upgradeStarted: "升级脚本已启动，进度如下（完成前后会自动重启服务）。",
			upgradeFailed409: "已有升级任务在运行。",
			snapshots: "快照与回滚",
			snapshotsIntro: "每次升级前会自动为当前版本做本地快照，可随时秒级回滚（免 npm、免网络）。",
			snapshotsEmpty: "还没有快照。升级过一次后这里会出现可回滚的历史版本。",
			snapshotsLoading: "正在读取快照…",
			snapshotsError: "暂时无法读取快照。",
			colSnapshot: "版本",
			colSnapshotAt: "快照时间",
			colSnapshotState: "状态",
			snapshotUsable: "可用",
			snapshotBroken: "已损坏",
			snapshotRestore: "回滚到此版本",
			snapshotRestoring: "恢复中…",
			snapshotConfirm: "确认回滚？",
			restoreStarted: "已从快照恢复，正在重启服务使新版本生效…",
			restoreResultOk: "已从快照恢复",
			shims: "兼容性垫片",
			shimsIntro: "垫片会把被新版 dsh 删除的旧 API 移植回框架文件，让按旧 API 构建的第三方插件继续加载。框架级修补：升级覆盖框架文件后会自动重新应用，可随时停用还原。仅在你明确需要时启用。",
			shimsLoading: "正在读取垫片状态…",
			shimsEmpty: "当前没有可用垫片。",
			shimEnable: "启用",
			shimDisable: "停用并还原",
			shimConfirm: "确认？",
			shimWorking: "处理中…",
			shimApplied: "垫片已应用（升级后也会自动重新应用）。",
			shimRemoved: "垫片已停用并还原框架文件。",
			shimActive: "已生效",
			shimStandby: "待命（当前版本不需要）",
			shimNotApplicable: "当前版本不适用",
			pluginAlign: "插件对齐",
			pluginAlignIntro: "dsh 升到新版本后，按旧版本线钉住的第三方插件可能加载不了：要么版本闸门不认，要么依赖的子路径导出被删。这里可以预演并一键把受影响的插件升到兼容版本；安装失败会自动还原 profile 文件。",
			pluginAlignTarget: "目标 dsh 版本",
			pluginAlignPreview: "预演",
			pluginAlignApply: "执行对齐",
			pluginAlignConfirm: "确认执行？",
			pluginAlignWorking: "对齐中…",
			pluginAlignEmpty: "所有插件在目标版本下都可用，无需对齐。",
			pluginAlignUpgraded: "待对齐插件",
			pluginAlignBlocked: "无法对齐",
			pluginAlignLast: "上次对齐",
			pluginAlignLastAt: "上次对齐于 {time}",
			pluginAlignNoReport: "尚未执行过对齐。",
			pluginAlignApplied: "已执行",
			pluginAlignNotApplied: "仅预演",
			pluginAlignDone: "插件对齐完成。",
			pluginAlignFailed: "插件对齐失败，profile 文件已还原。",
			pluginAlignNeedTarget: "请填写目标 dsh 版本。",
			pluginAlignFrom: "当前",
			pluginAlignTo: "目标",
			pluginAlignSummary: "{u} 个待升级 · {b} 个无法对齐",
			colPlugin: "插件",
			colReason: "原因",
			checkUpdates: "检查更新",
			checking: "检查中…",
			checkedAt: "检查于 {time}",
			latest: "最新",
			upToDate: "已是最新版本",
			updateAvailable: "发现新版本 {v}",
			aheadOfLatest: "当前版本高于 latest 渠道",
			updateTo: "更新到 {v}",
			filterAll: "全部",
			filterLine: "当前系列",
			filterStable: "稳定版",
			showAll: "显示全部（{n}）",
			showLess: "收起",
			diagIntro: "检查插件、运行环境、框架路径与系统 Node.js / npm。",
			diagRunning: "诊断中…",
			diagCopy: "复制 JSON",
			diagCopied: "已复制",
			diagPlugin: "插件",
			diagRuntime: "运行环境",
			diagFramework: "dsh 核心",
			diagNpm: "npm 入口",
			diagNode: "系统 Node.js",
			diagSnapshots: "快照目录",
			diagRaw: "原始 JSON",
			diagDesktop: "Windows 桌面版",
			diagCli: "Node.js {v}",
			diagPresent: "存在",
			diagMissing: "缺失",
			diagNoData: "—",
		};
		const en = {
			nav: "Versions",
			tab: "Versions",
			title: "dsh version manager",
			subtitle: "Local version manager · localhost only",
			relaunch: "Restart service",
			desktopMode: "Switch Desktop using signed DeepSeek installers. Versions below are from npm and require a matching official Desktop installer. Wait for the exit prompt, then use Application → Exit. The application and local data are backed up before any switch.",
			desktopBlocked: "This desktop environment does not support the Windows x64 installer workflow.",
			desktopPending: "Preparing the Desktop operation. Wait for the exit prompt.",
			desktopSnapshots: "Cached Desktop installers",
			desktopSnapshotsIntro: "Offline restore uses a complete cached installer and verifies its signature again before starting.",
			diagnostics: "Run diagnostics",
			relaunchStarted: "Restart initiated: the page will disconnect briefly, which is normal; refresh in a few seconds.",
			loadError: "Failed to load version info.",
			platformBlocked: "Online upgrade/restart is not supported on this platform (Windows only): the engine relies on robocopy / schtasks / Windows PowerShell 5.1. Version listing and update checks still work.",
			framework: "dsh host",
			currentVersion: "Current version",
			unknown: "unknown",
			channels: "Channels",
			profileLabel: "Profile",
			releases: "Published versions",
			releasesLoading: "Loading npm versions…",
			releasesError: "Failed to load npm versions.",
			releasesEmpty: "No versions match this filter.",
			releasesCount: "{n} versions",
			colVersion: "Version",
			colDate: "Published",
			colChannel: "Channel",
			colAction: "Action",
			install: "Install",
			reinstall: "Reinstall",
			update: "Update",
			confirmInstall: "Confirm install?",
			compatConfirm: "⚠ Cross-minor install: {from} → {to} may contain breaking changes; installed third-party plugins (Web UI suites, market, etc.) may fail to load. Click confirm again to proceed.",
			compatChecking: "Checking plugin compatibility…",
			compatCheckFailed: "Plugin compatibility check failed (does not affect the install itself).",
			compatFound: "⚠ Incompatible plugins found — they will fail to load after the upgrade (disable them or wait for compatible releases):",
			compatAllOk: "Compatibility check passed: installed plugins are compatible with the target version.",
			installedMarker: "current",
			upgrading: "Upgrading",
			bannerIdle: "",
			stageStarting: "Starting",
			stageInstalling: "Installing",
			stageStopped: "Service stopped",
			stageShim: "Applying shims",
			stageAligning: "Aligning plugins",
			stageRollback: "Rolling back",
			stageRelaunching: "Relaunching",
			stageDone: "Done",
			stageFailed: "Failed",
			history: "Upgrade history",
			historyEmpty: "No upgrades yet.",
			historyResult: { success: "success", "rolled-back": "rolled back", failed: "failed" },
			restore: "Restore",
			upgradeStarted: "Upgrade script started; progress below (the service restarts automatically at the end).",
			upgradeFailed409: "An upgrade is already running.",
			snapshots: "Snapshots & rollback",
			snapshotsIntro: "Before every upgrade a local snapshot of the current version is taken, so any previous version can be restored in seconds (no npm, no network).",
			snapshotsEmpty: "No snapshots yet. One appears after the first upgrade.",
			snapshotsLoading: "Loading snapshots…",
			snapshotsError: "Failed to load snapshots.",
			colSnapshot: "Version",
			colSnapshotAt: "Snapshot time",
			colSnapshotState: "State",
			snapshotUsable: "usable",
			snapshotBroken: "broken",
			snapshotRestore: "Roll back to this version",
			snapshotRestoring: "Restoring…",
			snapshotConfirm: "Confirm rollback?",
			restoreStarted: "Restored from snapshot; restarting the service to activate…",
			restoreResultOk: "Restored from snapshot",
			shims: "Compatibility shims",
			shimsIntro: "Shims port APIs removed by newer dsh back into framework files, so third-party plugins built against the old API keep loading. These are framework-level patches: they re-apply automatically after upgrades and can be disabled/restored anytime. Enable only when needed.",
			shimsLoading: "Loading shim status…",
			shimsEmpty: "No shims available.",
			shimEnable: "Enable",
			shimDisable: "Disable & restore",
			shimConfirm: "Confirm?",
			shimWorking: "Working…",
			shimApplied: "Shim applied (it re-applies automatically after upgrades).",
			shimRemoved: "Shim disabled and framework files restored.",
			shimActive: "Active",
			shimStandby: "Standby (not needed on this version)",
			shimNotApplicable: "Not applicable",
			pluginAlign: "Plugin alignment",
			pluginAlignIntro: "After dsh moves to a new version line, third-party plugins pinned to the old line may fail to load: either the version gate rejects them, or a subpath export they import was removed. Preview and align the affected plugins here; profile files are restored automatically if the install fails.",
			pluginAlignTarget: "Target dsh version",
			pluginAlignPreview: "Preview",
			pluginAlignApply: "Align",
			pluginAlignConfirm: "Confirm?",
			pluginAlignWorking: "Aligning…",
			pluginAlignEmpty: "All plugins work on the target version — nothing to align.",
			pluginAlignUpgraded: "Plugins to align",
			pluginAlignBlocked: "Cannot align",
			pluginAlignLast: "Last alignment",
			pluginAlignLastAt: "Last aligned at {time}",
			pluginAlignNoReport: "No alignment has been run yet.",
			pluginAlignApplied: "applied",
			pluginAlignNotApplied: "preview only",
			pluginAlignDone: "Plugin alignment finished.",
			pluginAlignFailed: "Plugin alignment failed; profile files were restored.",
			pluginAlignNeedTarget: "Enter a target dsh version.",
			pluginAlignFrom: "from",
			pluginAlignTo: "to",
			pluginAlignSummary: "{u} to upgrade · {b} blocked",
			colPlugin: "Plugin",
			colReason: "Reason",
			checkUpdates: "Check for updates",
			checking: "Checking…",
			checkedAt: "Checked {time}",
			latest: "latest",
			upToDate: "Up to date",
			updateAvailable: "Update available: {v}",
			aheadOfLatest: "Ahead of the latest channel",
			updateTo: "Update to {v}",
			filterAll: "All",
			filterLine: "Same line",
			filterStable: "Stable",
			showAll: "Show all ({n})",
			showLess: "Show less",
			diagIntro: "Inspect plugin, runtime, framework paths and system Node.js / npm.",
			diagRunning: "Running…",
			diagCopy: "Copy JSON",
			diagCopied: "Copied",
			diagPlugin: "Plugin",
			diagRuntime: "Runtime",
			diagFramework: "dsh core",
			diagNpm: "npm entry",
			diagNode: "System Node.js",
			diagSnapshots: "Snapshots dir",
			diagRaw: "Raw JSON",
			diagDesktop: "Windows Desktop",
			diagCli: "Node.js {v}",
			diagPresent: "present",
			diagMissing: "missing",
			diagNoData: "—",
		};

		async function call(path, body) {
			const response = await fetch(path, body === undefined
				? {}
				: { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
			let data = null;
			try {
				data = await response.json();
			} catch {}
			if (!response.ok || (data !== null && data.ok === false)) {
				throw new Error(data !== null && typeof data.error === "string" ? data.error : "HTTP " + response.status);
			}
			return data;
		}

		const ACTIVE_STATES = ["starting", "installing", "stopped", "shim", "aligning", "rollback", "relaunching"];
		const isActiveStatus = (s) => typeof s === "string" && ACTIVE_STATES.includes(s);
		const STAGE_KEYS = {
			starting: "stageStarting",
			installing: "stageInstalling",
			stopped: "stageStopped",
			shim: "stageShim",
			aligning: "stageAligning",
			rollback: "stageRollback",
			relaunching: "stageRelaunching",
			done: "stageDone",
			failed: "stageFailed",
		};
		/** 跨次版本判断：major.minor 任一不同即视为破坏性风险（0.1.1-rc.2 → 0.1.2-alpha.4 = true）。 */
		const isCrossMinor = (a, b) => {
			const pa = String(a ?? "").split("-")[0].split(".");
			const pb = String(b ?? "").split("-")[0].split(".");
			return pa.length >= 2 && pb.length >= 2 && (pa[0] !== pb[0] || pa[1] !== pb[1]);
		};
		/** "0.3.0-rc.4" → "0.3"；用于「当前系列」筛选。 */
		const parseLine = (v) => String(v ?? "").split("-")[0].split(".").slice(0, 2).join(".");

		function chip(kind, text) {
			return h("span", { className: "dv_chip", "data-kind": kind }, text);
		}
		function fmtDate(value) {
			try { return new Date(value).toLocaleString(); } catch { return String(value ?? "—"); }
		}
		function errorText(error) {
			return error !== null && error !== undefined && typeof error.message === "string" ? error.message : String(error ?? "");
		}

		/** 渠道芯片行：latest/next/alpha 各一枚，当前所在渠道高亮。 */
		function channelChips(distTags, current) {
			const names = ["latest", "next", "alpha"];
			return h("div", { className: "dv_row dv_rowWrap" },
				names.map((name) => {
					const v = distTags?.[name];
					const isCurrent = v !== undefined && v === current;
					return chip(isCurrent ? "ok" : "channel", name + " " + (v ?? "—") + (isCurrent ? " ✓" : ""));
				}));
		}

		function Tile({ label, value, mono }) {
			return h("div", { className: "dv_tile" },
				h("span", { className: "dv_tileLabel" }, label),
				h("span", { className: "dv_tileValue" + (mono ? " dv_mono" : ""), title: typeof value === "string" ? value : undefined }, value));
		}

		/** 概览卡：当前版本 + 更新状态 + 渠道 + 一键更新。 */
		function OverviewCard({ t, state, releases, busy, engineOk, onInstall, confirmTarget }) {
			const current = state?.framework?.version ?? null;
			const distTags = releases?.distTags ?? null;
			const latest = releases?.latest ?? distTags?.latest ?? null;
			const updateAvailable = releases?.updateAvailable === true;
			const ahead = releases?.aheadOfLatest === true;
			const isConfirm = latest !== null && confirmTarget === latest;
			let statusChip = null;
			if (releases !== null && releases !== undefined && current !== null) {
				if (updateAvailable && latest !== null) statusChip = chip("update", t("updateAvailable").replace("{v}", latest));
				else if (ahead) statusChip = chip("channel", t("aheadOfLatest"));
				else if (releases !== null) statusChip = chip("ok", t("upToDate"));
			}
			const canUpdate = updateAvailable && latest !== null && !busy && engineOk;
			const latestKnown = latest ?? (distTags !== null ? distTags.latest ?? "—" : "—");
			const stableCount = Array.isArray(releases?.releases) ? releases.releases.filter((r) => !String(r.version).includes("-")).length : null;
			return h("div", { className: "dv_card dv_hero" },
				h("div", { className: "dv_heroGrid" },
					h("div", { className: "dv_heroMain" },
						h("span", { className: "dv_eyebrow" }, t("framework")),
						h("div", { className: "dv_heroVerRow" },
							h("span", { className: "dv_verBig dv_mono" }, current ?? t("unknown")),
							statusChip),
						releases !== null && releases !== undefined ? channelChips(distTags, current) : null,
						h("div", { className: "dv_metaRow" },
							state?.profile ? chip("muted", t("profileLabel") + " " + state.profile) : null,
							state?.pluginVersion ? chip("muted", "dsh-versions " + state.pluginVersion) : null)),
					h("div", { className: "dv_heroSide" },
						h("div", { className: "dv_grid" },
							h(Tile, { label: t("latest"), value: latestKnown, mono: true }),
							h(Tile, { label: t("currentVersion"), value: current ?? t("unknown"), mono: true }),
							stableCount !== null ? h(Tile, { label: t("filterStable"), value: String(stableCount) }) : null),
						updateAvailable && latest !== null
							? h("div", { className: "dv_row dv_rowWrap" },
								h("span", { className: "dv_note" }, t("updateAvailable").replace("{v}", latest)),
								h("span", { className: "dv_spacer" }),
								h("button", {
									className: "dv_btn dv_btnPrimary",
									"data-confirm": isConfirm ? "true" : null,
									disabled: !canUpdate,
									onClick: () => onInstall(latest),
								}, isConfirm ? t("confirmInstall") : t("updateTo").replace("{v}", latest)))
							: null)));
		}

		function ReleasesCard({ t, releases, releasesError, current, busy, onInstall, confirmTarget, onRefresh, refreshing }) {
			const [filter, setFilter] = react.useState("all");
			const [expanded, setExpanded] = react.useState(false);
			const rows = Array.isArray(releases?.releases) ? releases.releases : [];
			const latest = releases?.latest ?? releases?.distTags?.latest ?? null;
			const updateAvailable = releases?.updateAvailable === true;
			const line = current !== null ? parseLine(current) : null;
			const filtered = rows.filter((r) => {
				if (filter === "line") return line !== null && parseLine(r.version) === line;
				if (filter === "stable") return !String(r.version).includes("-");
				return true;
			});
			const visible = expanded ? filtered : filtered.slice(0, 12);
			const hiddenCount = filtered.length - visible.length;
			const checked = releases?.checkedAt ? t("checkedAt").replace("{time}", fmtDate(releases.checkedAt)) : null;
			let body;
			if (releases === null || releases === undefined) {
				body = releasesError !== null && releasesError !== undefined
					? h("p", { className: "dv_message", "data-error": "true" }, t("releasesError") + (typeof releasesError.message === "string" ? "（" + releasesError.message + "）" : ""))
					: h("p", { className: "dv_message" }, t("releasesLoading"));
			} else if (filtered.length === 0) {
				body = h("p", { className: "dv_message" }, t("releasesEmpty"));
			} else {
				body = h("div", { className: "dv_tableWrap" },
					h("table", { className: "dv_table" },
						h("thead", null,
							h("tr", null,
								h("th", null, t("colVersion")),
								h("th", null, t("colDate")),
								h("th", null, t("colChannel")),
								h("th", null, t("colAction")))),
						h("tbody", null, visible.map((r) => {
							const isCurrent = r.version === current;
							const isLatest = latest !== null && r.version === latest;
							const isConfirm = confirmTarget === r.version;
							const label = isCurrent ? t("reinstall") : (isLatest && updateAvailable ? t("update") : t("install"));
							const btnClass = isLatest && updateAvailable && !isCurrent ? "dv_btn dv_btnSmall dv_btnPrimary" : "dv_btn dv_btnSmall";
							return h("tr", { key: r.version, "data-current": isCurrent ? "true" : null },
								h("td", { className: "dv_mono" },
									r.version, " ",
									isCurrent ? chip("current", t("installedMarker")) : null, " ",
									isLatest && !isCurrent ? chip("update", t("latest")) : null),
								h("td", { className: "dv_note" }, fmtDate(r.date)),
								h("td", { className: "dv_chipCell" }, r.channels.length > 0
									? r.channels.map((c) => chip("channel", c))
									: h("span", { className: "dv_note" }, "—")),
								h("td", null,
									h("button", {
										className: btnClass,
										"data-confirm": isConfirm ? "true" : null,
										disabled: busy,
										onClick: () => onInstall(r.version),
									}, isConfirm ? t("confirmInstall") : label)));
						}))));
			}
			return h("div", { className: "dv_card" },
				h("div", { className: "dv_row dv_rowWrap" },
					h("h3", { className: "dv_cardTitle" }, t("releases")),
					rows.length > 0 ? h("span", { className: "dv_note" }, t("releasesCount").replace("{n}", String(rows.length))) : null,
					h("span", { className: "dv_spacer" }),
					checked !== null ? h("span", { className: "dv_note" }, checked) : null,
					h("button", { className: "dv_btn dv_btnSmall", disabled: refreshing, onClick: onRefresh },
						refreshing ? t("checking") : t("checkUpdates"))),
				h("div", { className: "dv_toolbar" },
					[["all", t("filterAll")], ["line", t("filterLine")], ["stable", t("filterStable")]].map(([key, label]) =>
						h("button", {
							key,
							className: "dv_pill",
							"data-active": filter === key ? "true" : null,
							onClick: () => { setFilter(key); setExpanded(false); },
						}, label))),
				releasesError !== null && releasesError !== undefined && releases !== null && releases !== undefined
					? h("p", { className: "dv_message", "data-error": "true" }, t("releasesError") + (typeof releasesError.message === "string" ? "（" + releasesError.message + "）" : ""))
					: null,
				body,
				hiddenCount > 0
					? h("button", { className: "dv_btn dv_btnSmall dv_btnGhost", onClick: () => setExpanded(true) },
						t("showAll").replace("{n}", String(filtered.length)))
					: (expanded && filtered.length > 12
						? h("button", { className: "dv_btn dv_btnSmall dv_btnGhost", onClick: () => setExpanded(false) }, t("showLess"))
						: null));
		}

		function HistorySection({ t, history, busy, onRestore, confirmTarget }) {
			const items = history ?? [];
			return h("details", { className: "dv_details" },
				h("summary", null, t("history"), items.length > 0 ? h("span", { className: "dv_summaryCount" }, `(${items.length})`) : null),
				h("div", { className: "dv_detailsInner" },
					items.length === 0 ? h("p", { className: "dv_message" }, t("historyEmpty")) : null,
					items.map((entry, index) => {
						const resultText = t("historyResult")[entry.result] ?? entry.result;
						const resultKind = entry.result === "success" ? "ok" : entry.result === "rolled-back" ? "update" : "error";
						return h("div", { className: "dv_histRow", key: index },
							h("span", { className: "dv_note" }, fmtDate(entry.at)),
							h("span", { className: "dv_histText dv_mono" }, `${entry.from} → ${entry.to}`),
							chip(resultKind, resultText),
							h("button", {
								className: "dv_btn dv_btnSmall",
								"data-confirm": confirmTarget === "history:" + entry.from ? "true" : null,
								disabled: busy,
								onClick: () => onRestore(entry.from),
							}, (confirmTarget === "history:" + entry.from ? t("confirmInstall") : t("restore")) + " " + entry.from));
					})));
		}

		function SnapshotsSection({ t, desktop, busy, onStarted }) {
			const [snaps, setSnaps] = react.useState(null);
			const [snapsError, setSnapsError] = react.useState(null);
			const [confirmVersion, setConfirmVersion] = react.useState(null);
			const [restoring, setRestoring] = react.useState(false);
			const [result, setResult] = react.useState(null);
			const refresh = react.useCallback(() => {
				call("/dsh-versions/snapshots").then(
					(d) => { setSnaps(d); setSnapsError(null); },
					(e) => setSnapsError(e),
				);
			}, []);
			react.useEffect(() => { refresh(); }, [refresh, busy]);
			const onRestore = (version) => {
				if (confirmVersion !== version) {
					setConfirmVersion(version);
					return;
				}
				setConfirmVersion(null);
				setRestoring(true);
				setResult(null);
				call("/dsh-versions/restore", { version }).then(
					(d) => {
						if (desktop) onStarted();
						setResult(d?.relaunched === false ? d.message : t(desktop ? "desktopPending" : "restoreStarted"));
						setRestoring(false);
					},
					(e) => { setResult(null); setRestoring(false); setSnapsError(e); },
				);
			};
			const items = Array.isArray(snaps?.snapshots) ? snaps.snapshots : null;
			let body;
			if (snapsError !== null) {
				body = h("p", { className: "dv_message", "data-error": "true" }, errorText(snapsError));
			} else if (items === null) {
				body = h("p", { className: "dv_message" }, t("snapshotsLoading"));
			} else if (items.length === 0) {
				body = h("p", { className: "dv_message" }, t("snapshotsEmpty"));
			} else {
				body = h("div", { className: "dv_tableWrap" },
					h("table", { className: "dv_table" },
						h("thead", null,
							h("tr", null,
								h("th", null, t("colSnapshot")),
								h("th", null, t("colSnapshotAt")),
								h("th", null, t("colSnapshotState")),
								h("th", null, t("colAction")))),
						h("tbody", null, items.map((s) => {
							const isConfirm = confirmVersion === s.version;
							const label = restoring
								? t("snapshotRestoring")
								: (isConfirm ? t("snapshotConfirm") : t("snapshotRestore"));
							return h("tr", { key: s.version },
								h("td", { className: "dv_mono" }, s.version),
								h("td", { className: "dv_note" }, s.at !== undefined ? fmtDate(s.at) : "—"),
								h("td", null, s.usable ? chip("ok", t("snapshotUsable")) : chip("muted", t("snapshotBroken"))),
								h("td", null,
									h("button", {
										className: "dv_btn dv_btnSmall",
										"data-confirm": isConfirm ? "true" : null,
										disabled: busy || snaps?.busy || restoring || !s.usable,
										onClick: () => onRestore(s.version),
									}, label)));
						}))));
			}
			return h("details", { className: "dv_details" },
				h("summary", null, t(desktop ? "desktopSnapshots" : "snapshots"), items !== null && items.length > 0 ? h("span", { className: "dv_summaryCount" }, `(${items.length})`) : null),
				h("div", { className: "dv_detailsInner" },
					h("p", { className: "dv_note" }, t(desktop ? "desktopSnapshotsIntro" : "snapshotsIntro")),
					result !== null ? h("p", { className: "dv_message" }, result) : null,
					body));
		}

		function ShimsSection({ t }) {
			const [shims, setShims] = react.useState(null);
			const [shimsError, setShimsError] = react.useState(null);
			const [confirmId, setConfirmId] = react.useState(null);
			const [working, setWorking] = react.useState(null);
			const [result, setResult] = react.useState(null);
			const refresh = react.useCallback(() => {
				call("/dsh-versions/shims").then(
					(d) => { setShims(d); setShimsError(null); },
					(e) => setShimsError(e),
				);
			}, []);
			react.useEffect(() => { refresh(); }, [refresh]);
			const onToggle = (shim) => {
				const key = shim.id + (shim.enabled ? ":disable" : ":enable");
				if (confirmId !== key) {
					setConfirmId(key);
					return;
				}
				setConfirmId(null);
				setWorking(shim.id);
				setResult(null);
				const verb = shim.enabled ? "remove" : "apply";
				call(`/dsh-versions/shims/${verb}`, { id: shim.id }).then(
					(d) => {
						setResult(d.standby === true ? d.message : (shim.enabled ? t("shimRemoved") : t("shimApplied")));
						setWorking(null);
						refresh();
					},
					(e) => { setResult(null); setWorking(null); setShimsError(e); },
				);
			};
			const items = Array.isArray(shims?.shims) ? shims.shims : null;
			let body;
			if (shimsError !== null) {
				body = h("p", { className: "dv_message", "data-error": "true" }, errorText(shimsError));
			} else if (items === null) {
				body = h("p", { className: "dv_message" }, t("shimsLoading"));
			} else if (items.length === 0) {
				body = h("p", { className: "dv_message" }, t("shimsEmpty"));
			} else {
				body = h("div", { className: "dv_detailsInner" },
					items.map((s) => {
						const isConfirm = confirmId === s.id + (s.enabled ? ":disable" : ":enable");
						const label = working === s.id
							? t("shimWorking")
							: (isConfirm ? t("shimConfirm") : (s.enabled ? t("shimDisable") : t("shimEnable")));
						const statusChip = s.applied
							? chip("ok", t("shimActive"))
							: (s.applicable ? chip("update", t("shimStandby")) : chip("muted", t("shimNotApplicable")));
						return h("div", { className: "dv_card", key: s.id },
							h("div", { className: "dv_row" },
								h("strong", { className: "dv_name" }, s.name),
								statusChip,
								h("button", {
									className: "dv_btn dv_btnSmall",
									"data-confirm": isConfirm ? "true" : null,
									disabled: working !== null,
									onClick: () => onToggle(s),
								}, label)),
							h("p", { className: "dv_note" }, s.description));
					}));
			}
			return h("details", { className: "dv_details" },
				h("summary", null, t("shims"), items !== null && items.length > 0 ? h("span", { className: "dv_summaryCount" }, `(${items.length})`) : null),
				h("div", { className: "dv_detailsInner" },
					h("p", { className: "dv_note" }, t("shimsIntro")),
					result !== null ? h("p", { className: "dv_message" }, result) : null,
					body));
		}

		function PluginAlignSection({ t, current, state, distTags, onAligned }) {
			const lastReport = state?.pluginAlign ?? null;
			const defaultTarget = distTags?.latest ?? current ?? "";
			const [target, setTarget] = react.useState(defaultTarget);
			const [report, setReport] = react.useState(lastReport);
			const [error, setError] = react.useState(null);
			const [working, setWorking] = react.useState(null);
			const [confirmApply, setConfirmApply] = react.useState(false);
			const [result, setResult] = react.useState(null);
			react.useEffect(() => {
				if (target === "" && defaultTarget !== "") setTarget(defaultTarget);
			}, [defaultTarget, target]);
			react.useEffect(() => {
				if (lastReport !== null) setReport((prev) => (prev === null ? lastReport : prev));
			}, [lastReport]);
			const pickTarget = (version) => {
				setTarget(version);
				setReport(null);
				setResult(null);
				setConfirmApply(false);
				setError(null);
			};
			const run = (apply) => {
				const version = target.trim();
				if (version === "") {
					setError(t("pluginAlignNeedTarget"));
					return;
				}
				if (apply && !confirmApply) {
					setConfirmApply(true);
					return;
				}
				setConfirmApply(false);
				setWorking(apply ? "apply" : "preview");
				setError(null);
				setResult(null);
				call("/dsh-versions/plugin-align" + (apply ? "" : "?target=" + encodeURIComponent(version)), apply ? { target: version, apply: true } : undefined).then(
					(d) => {
						setReport(d);
						setWorking(null);
						if (apply) {
							setResult(d?.ok === false ? t("pluginAlignFailed") : t("pluginAlignDone"));
							if (d?.ok !== false && typeof onAligned === "function") onAligned();
						}
					},
					(e) => { setWorking(null); setError(errorText(e)); },
				);
			};
			const upgrades = Array.isArray(report?.plugins) ? report.plugins.filter((p) => p.action === "upgrade") : [];
			const blocked = Array.isArray(report?.plugins) ? report.plugins.filter((p) => p.action === "blocked" || p.action === "unknown") : [];
			let body = null;
			if (report === null || report === undefined) {
				body = h("p", { className: "dv_message" }, t("pluginAlignNoReport"));
			} else if (upgrades.length === 0 && blocked.length === 0) {
				body = h("p", { className: "dv_message" }, t("pluginAlignEmpty"));
			} else {
				body = h("div", { className: "dv_detailsInner" },
					h("p", { className: "dv_note" }, t("pluginAlignSummary").replace("{u}", String(upgrades.length)).replace("{b}", String(blocked.length))),
					upgrades.length > 0 ? h("div", { className: "dv_tableWrap" },
						h("table", { className: "dv_table" },
							h("thead", null, h("tr", null,
								h("th", null, t("colPlugin")),
								h("th", null, t("pluginAlignFrom")),
								h("th", null, t("pluginAlignTo")))),
							h("tbody", null, upgrades.map((p) => h("tr", { key: p.name },
								h("td", { className: "dv_nameCell dv_mono" }, p.name),
								h("td", { className: "dv_mono" }, p.current ?? "—"),
								h("td", { className: "dv_mono" }, p.candidate ?? "—"))))))
						: null,
					blocked.length > 0 ? h("div", { className: "dv_tableWrap" },
						h("table", { className: "dv_table" },
							h("thead", null, h("tr", null,
								h("th", null, t("colPlugin")),
								h("th", null, t("colReason")))),
							h("tbody", null, blocked.map((p) => h("tr", { key: p.name },
								h("td", { className: "dv_nameCell dv_mono" }, p.name),
								h("td", { className: "dv_note" }, p.reason ?? "—"))))))
						: null);
			}
			const picks = [];
			for (const name of ["latest", "next", "alpha"]) {
				const v = distTags?.[name];
				if (typeof v === "string" && !picks.some((p) => p.v === v)) picks.push({ name, v });
			}
			if (current !== null && current !== undefined && !picks.some((p) => p.v === current)) picks.push({ name: t("installedMarker"), v: current });
			const last = report?.applied === true
				? chip("ok", t("pluginAlignApplied"))
				: (report !== null && report !== undefined ? chip("muted", t("pluginAlignNotApplied")) : null);
			const failDetail = report?.ok === false && typeof report.error === "string" ? report.error : null;
			return h("details", { className: "dv_details" },
				h("summary", null, t("pluginAlign"), last, report?.at ? h("span", { className: "dv_summaryCount" }, t("pluginAlignLastAt").replace("{time}", fmtDate(report.at))) : null),
				h("div", { className: "dv_detailsInner" },
					h("p", { className: "dv_note" }, t("pluginAlignIntro")),
					h("div", { className: "dv_row dv_rowWrap" },
						h("span", { className: "dv_note" }, t("pluginAlignTarget")),
						h("input", {
							className: "dv_input dv_mono",
							value: target,
							placeholder: current ?? "0.3.0",
							onChange: (e) => { setTarget(e.target.value); setReport(null); setResult(null); setConfirmApply(false); },
						}),
						h("button", { className: "dv_btn dv_btnSmall", disabled: working !== null, onClick: () => run(false) },
							working === "preview" ? t("pluginAlignWorking") : t("pluginAlignPreview")),
						h("button", {
							className: "dv_btn dv_btnSmall dv_btnPrimary",
							"data-confirm": confirmApply ? "true" : null,
							disabled: working !== null || (report !== null && report !== undefined && upgrades.length === 0),
							onClick: () => run(true),
						}, working === "apply" ? t("pluginAlignWorking") : (confirmApply ? t("pluginAlignConfirm") : t("pluginAlignApply")))),
					picks.length > 0 ? h("div", { className: "dv_toolbar" },
						picks.map((p) => h("button", {
							key: p.name + p.v,
							className: "dv_pill",
							"data-active": target === p.v ? "true" : null,
							onClick: () => pickTarget(p.v),
						}, p.name + " " + p.v))) : null,
					result !== null ? h("p", { className: "dv_message" }, result) : null,
					failDetail !== null ? h("p", { className: "dv_message", "data-error": "true" }, failDetail) : null,
					error !== null ? h("p", { className: "dv_message", "data-error": "true" }, error) : null,
					body));
		}

		function DiagnosticsCard({ t }) {
			const [diag, setDiag] = react.useState(null);
			const [error, setError] = react.useState(null);
			const [working, setWorking] = react.useState(false);
			const [copied, setCopied] = react.useState(false);
			const run = () => {
				setWorking(true);
				setError(null);
				setCopied(false);
				call("/dsh-versions/diagnostics", {}).then(
					(d) => { setDiag(d); setWorking(false); },
					(e) => { setError(e); setWorking(false); },
				);
			};
			const copy = () => {
				try {
					const text = JSON.stringify(diag, null, 2);
					if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
						navigator.clipboard.writeText(text).then(() => setCopied(true), () => {});
					}
				} catch {}
			};
			let body = null;
			if (error !== null) {
				body = h("p", { className: "dv_message", "data-error": "true" }, errorText(error));
			} else if (working) {
				body = h("p", { className: "dv_message" }, t("diagRunning"));
			} else if (diag !== null) {
				const proc = diag.process ?? {};
				const fw = diag.framework ?? {};
				const plugin = diag.plugin ?? {};
				const runtime = diag.desktop ? t("diagDesktop") : t("diagCli").replace("{v}", proc.versions?.node ?? "?");
				const electron = proc.versions?.electron ? " · Electron " + proc.versions.electron : "";
				const frameworkText = fw.version ? fw.version + " · " + (fw.dshDir ?? fw.pkgPath ?? "—") : t("diagNoData");
				const npmText = (diag.legacyNpmCliJs ?? "—") + " (" + (diag.legacyNpmCliExists ? t("diagPresent") : t("diagMissing")) + ")";
				const nodeMeta = diag.node?.output ?? diag.node?.error ?? "";
				const nodeText = diag.systemNode ? diag.systemNode + (nodeMeta !== "" ? " · " + nodeMeta : "") : t("diagNoData");
				const rows = [
					[t("diagPlugin"), (plugin.version ?? "?") + " · " + (plugin.path ?? "—")],
					[t("diagRuntime"), runtime + electron],
					[t("diagFramework"), frameworkText],
					[t("diagNpm"), npmText],
					[t("diagNode"), nodeText],
					[t("diagSnapshots"), diag.snapshotsDir ?? "—"],
				];
				body = h("div", { className: "dv_detailsInner" },
					h("div", { className: "dv_kv" },
						rows.map(([k, v]) => [
							h("span", { className: "dv_kvKey", key: k + ":k" }, k),
							h("span", { className: "dv_kvVal", key: k + ":v" }, String(v)),
						])),
					h("details", { className: "dv_raw" },
						h("summary", null, t("diagRaw")),
						h("pre", { className: "dv_mono dv_code" }, JSON.stringify(diag, null, 2))),
					h("div", { className: "dv_footer" },
						h("button", { className: "dv_btn dv_btnSmall", onClick: copy }, copied ? t("diagCopied") : t("diagCopy"))));
			}
			return h("details", { className: "dv_details", open: diag !== null ? true : undefined },
				h("summary", null, t("diagnostics")),
				h("div", { className: "dv_detailsInner" },
					h("p", { className: "dv_note" }, t("diagIntro")),
					h("div", { className: "dv_footer" },
						h("button", { className: "dv_btn dv_btnSmall", disabled: working, onClick: run }, working ? t("diagRunning") : t("diagnostics"))),
					body));
		}

		function VersionTab({ t }) {
			const [state, setState] = react.useState(null);
			const [loadError, setLoadError] = react.useState(null);
			const [releases, setReleases] = react.useState(null);
			const [releasesError, setReleasesError] = react.useState(null);
			const [refreshing, setRefreshing] = react.useState(false);
			const [upStatus, setUpStatus] = react.useState(null);
			const [history, setHistory] = react.useState(null);
			const [confirmTarget, setConfirmTarget] = react.useState(null);
			const [notice, setNotice] = react.useState(null);
			const [actionError, setActionError] = react.useState(null);
			const [compatCheck, setCompatCheck] = react.useState(null);
			const refreshMeta = react.useCallback(() => {
				call("/dsh-versions/state").then((d) => setState(d), (e) => setLoadError(e));
				call("/dsh-versions/history").then((d) => setHistory(d.history ?? []), () => {});
			}, []);
			const refreshReleases = react.useCallback((force) => {
				setRefreshing(true);
				call("/dsh-versions/releases" + (force ? "?refresh=1" : "")).then(
					(d) => { setReleases(d); setReleasesError(null); setRefreshing(false); },
					(e) => { setReleasesError(e); setRefreshing(false); },
				);
			}, []);
			react.useEffect(() => {
				let alive = true;
				refreshMeta();
				call("/dsh-versions/releases").then((d) => { if (alive) setReleases(d); }, (e) => { if (alive) setReleasesError(e); });
				call("/dsh-versions/upgrade-status").then((d) => { if (alive) setUpStatus(d); }, () => {});
				return () => { alive = false; };
			}, [refreshMeta]);
			// 升级进行中每 3 秒轮询；到达终态时刷新清单与历史并停止轮询
			const active = isActiveStatus(upStatus?.status);
			react.useEffect(() => {
				if (!active) return;
				const timer = setInterval(() => {
					call("/dsh-versions/upgrade-status").then((d) => {
						setUpStatus((prev) => {
							if (isActiveStatus(d?.status)) return d;
							clearInterval(timer);
							refreshMeta();
							return d;
						});
					}, () => {});
				}, 3000);
				return () => clearInterval(timer);
			}, [active, refreshMeta]);
			// 二次确认目标版本时，自动运行插件兼容性检查（目标 dsh-settings 是否缺少插件依赖的导出）
			react.useEffect(() => {
				if (typeof confirmTarget !== "string") return;
				const version = confirmTarget.startsWith("history:") ? confirmTarget.slice("history:".length) : confirmTarget;
				let alive = true;
				setCompatCheck({ loading: true });
				call(`/dsh-versions/compat?target=${encodeURIComponent(version)}`).then(
					(d) => { if (alive) setCompatCheck({ data: d }); },
					(e) => { if (alive) setCompatCheck({ error: e }); },
				);
				return () => { alive = false; };
			}, [confirmTarget]);
			if (loadError !== null) {
				const msg = loadError !== null && typeof loadError.message === "string" ? `（${loadError.message}）` : "";
				return h("section", { className: "dv_section" },
					h("p", { className: "dv_message", "data-error": "true" }, t("loadError") + msg));
			}
			const busy = active;
			const engineOk = state?.engineSupported ?? false;
			const desktop = state?.desktop === true;
			const pendingMessage = t(desktop ? "desktopPending" : "upgradeStarted");
			const onInstall = (version) => {
				if (confirmTarget !== version) {
					setConfirmTarget(version);
					return;
				}
				setConfirmTarget(null);
				setActionError(null);
				setNotice(pendingMessage);
				call("/dsh-versions/upgrade", { target: version }).then(
					() => setUpStatus({ status: "starting", message: pendingMessage }),
					(e) => {
						setNotice(null);
						setActionError(e);
						setUpStatus({ status: "idle" });
					},
				);
			};
			const onRestore = (version) => {
				const key = "history:" + version;
				if (confirmTarget !== key) {
					setConfirmTarget(key);
					return;
				}
				setConfirmTarget(null);
				setActionError(null);
				setNotice(pendingMessage);
				call(desktop ? "/dsh-versions/restore" : "/dsh-versions/upgrade", desktop ? { version } : { target: version }).then(
					() => setUpStatus({ status: "starting", message: pendingMessage }),
					(e) => {
						setNotice(null);
						setActionError(e);
						setUpStatus({ status: "idle" });
					},
				);
			};
			const onRelaunch = () => {
				setActionError(null);
				call("/dsh-versions/relaunch", {}).then(
					() => desktop ? setUpStatus({ status: "starting", message: pendingMessage }) : setNotice(t("relaunchStarted")),
					(e) => setActionError(e),
				);
			};
			const current = state?.framework?.version ?? null;
			const distTags = releases?.distTags ?? null;
			// 二次确认若为跨次版本安装/回滚，给出醒目兼容性警告（对齐 alpha.4 事故教训）
			const pendingVersion = typeof confirmTarget === "string"
				? (confirmTarget.startsWith("history:") ? confirmTarget.slice("history:".length) : confirmTarget)
				: null;
			const compatWarn = pendingVersion !== null && current !== null && isCrossMinor(current, pendingVersion)
				? t("compatConfirm").replace("{from}", current).replace("{to}", pendingVersion)
				: null;
			const statusKey = typeof upStatus?.status === "string" ? STAGE_KEYS[upStatus.status] : undefined;
			const statusKind = upStatus?.status === "failed" || upStatus?.status === "rollback"
				? "error"
				: (upStatus?.status === "done" ? "ok" : "channel");
			return h("section", { className: "dv_section" },
				h("div", { className: "dv_head" },
					h("div", { className: "dv_titleGroup" },
						h("h3", null, t("title")),
						h("p", { className: "dv_sub" }, t("subtitle"))),
					h("div", { className: "dv_headActions" },
						h("button", { className: "dv_btn dv_btnSmall", onClick: onRelaunch, disabled: busy || !engineOk }, t("relaunch")))),
				state !== null && !engineOk ? h("p", { className: "dv_message", "data-error": "true" }, t(desktop ? "desktopBlocked" : "platformBlocked")) : null,
				desktop && engineOk ? h("p", { className: "dv_note" }, t("desktopMode")) : null,
				h(OverviewCard, { t, state, releases, busy, engineOk, onInstall, confirmTarget }),
				upStatus !== null && upStatus.status !== "idle" && upStatus.status !== undefined
					? h("div", { className: "dv_banner", "data-active": active ? "true" : "false", "data-state": upStatus.status },
						active ? h("span", { className: "dv_spinner" }) : null,
						statusKey !== undefined ? chip(statusKind, t(statusKey)) : null,
						h("span", { className: "dv_bannerText" }, (upStatus.message ?? upStatus.status)))
					: null,
				notice !== null ? h("p", { className: "dv_message" }, notice) : null,
				compatWarn !== null ? h("p", { className: "dv_message", "data-error": "true" }, compatWarn) : null,
				compatCheck !== null && compatCheck.loading
					? h("p", { className: "dv_message" }, t("compatChecking"))
					: null,
				compatCheck !== null && compatCheck.error
					? h("p", { className: "dv_message", "data-error": "true" }, t("compatCheckFailed"))
					: null,
				compatCheck !== null && compatCheck.data && Array.isArray(compatCheck.data.incompatible) && compatCheck.data.incompatible.length > 0
					? h("div", { className: "dv_banner", "data-state": "failed" },
						h("span", { className: "dv_bannerText" },
							t("compatFound") + " " + compatCheck.data.incompatible.map((r) => `${r.name}（缺 ${r.missing.join("/")}）`).join("；")))
					: null,
				compatCheck !== null && compatCheck.data && Array.isArray(compatCheck.data.incompatible) && compatCheck.data.incompatible.length === 0
					? h("p", { className: "dv_message" }, t("compatAllOk"))
					: null,
				actionError !== null
					? h("p", { className: "dv_message", "data-error": "true" }, errorText(actionError))
					: null,
				h(ReleasesCard, {
					t, releases, releasesError, current,
					busy: busy || !engineOk,
					onInstall, confirmTarget,
					onRefresh: () => refreshReleases(true),
					refreshing,
				}),
				!desktop ? h(PluginAlignSection, { t, current, state, distTags, onAligned: refreshMeta }) : null,
				h(SnapshotsSection, { t, desktop, busy: busy || (desktop && !engineOk), onStarted: () => setUpStatus({ status: "starting", message: pendingMessage }) }),
				h(HistorySection, { t, history, busy: busy || !engineOk, onRestore, confirmTarget }),
				!desktop ? h(ShimsSection, { t }) : null,
				h(DiagnosticsCard, { t }));
		}

		const inject = ["slots", "locale"];
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-versions: dictionaries");
			const t = ctx.locale.bind(NS);
			// 独立设置分区（与 General / Plugins / Models 同级），不内嵌在「插件」区内，
			// 使 dsh 主程序版本管理不再是“插件分区里的一个子标签”，避免职责重叠。
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "versions",
				order: 20,
				label: () => t("nav"),
				locale: NS,
				inject: () => ({}),
			}, VersionTab));
		}
		exports.NS = NS;
		exports.apply = apply;
		exports.inject = inject;
		exports.__components = { OverviewCard, ReleasesCard, HistorySection, SnapshotsSection, ShimsSection, PluginAlignSection, DiagnosticsCard, VersionTab, channelChips };
		exports.__dicts = { zh, en };
		return module.exports;
	}
});
