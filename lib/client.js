window.__ModuleLoader__.load({
	id: "dsh-versions",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		const react = require("react");
		const h = react.createElement;

		//#region styles
		const css = "/* dsh-versions UI v0.7.1 */"
			+ ".dv_section{--dv-blue:var(--dsw-alias-state-business-primary,#4176e6);--dv-green:var(--dsw-alias-state-success-primary,#22c55e);--dv-amber:#d97706;--dv-red:var(--dsw-alias-state-error-primary,#ec1313);--dv-border:var(--dsw-alias-border-l2,rgba(0,0,0,.1));--dv-border-soft:var(--dsw-alias-border-l1,rgba(0,0,0,.04));--dv-surface:var(--dsw-alias-bg-layer-3,#fff);--dv-surface-2:var(--dsw-alias-bg-layer-2,#fff);--dv-text:var(--dsw-alias-label-primary,#1f1e1b);--dv-text-2:var(--dsw-alias-label-secondary,rgba(31,30,27,.74));--dv-muted:var(--dsw-alias-label-tertiary,rgba(31,30,27,.6));width:100%;max-width:820px;color:var(--dv-text);flex-direction:column;gap:12px;display:flex}"
			// motion
			+ "@keyframes dvRise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}"
			+ "@keyframes dvReveal{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}"
			+ "@keyframes dvspin{to{transform:rotate(360deg)}}"
			+ "@keyframes dvPulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--dv-amber) 45%,transparent)}70%{box-shadow:0 0 0 6px transparent}100%{box-shadow:0 0 0 0 transparent}}"
			+ ".dv_section>*{animation:dvRise .34s cubic-bezier(.22,.8,.26,1) both}"
			+ ".dv_section>*:nth-child(2){animation-delay:.03s}.dv_section>*:nth-child(3){animation-delay:.06s}.dv_section>*:nth-child(4){animation-delay:.09s}.dv_section>*:nth-child(5){animation-delay:.12s}.dv_section>*:nth-child(6){animation-delay:.15s}.dv_section>*:nth-child(7){animation-delay:.18s}"
			// header bar
			+ ".dv_bar{align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;display:flex}"
			+ ".dv_barText{color:var(--dv-muted);font-size:11px;line-height:16px;letter-spacing:.01em;font-variant-numeric:tabular-nums}"
			+ ".dv_barActions{align-items:center;gap:8px;display:flex;flex-wrap:wrap}"
			// buttons
			+ ".dv_btn{border:1px solid var(--dv-border);color:var(--dv-text);background:var(--dv-surface);font:inherit;font-size:12px;line-height:18px;cursor:pointer;border-radius:8px;padding:4px 12px;flex:none;transition:border-color .16s ease,background-color .16s ease,color .16s ease,box-shadow .16s ease,transform .08s ease}"
			+ ".dv_btn:hover:not(:disabled){border-color:var(--dv-blue)}"
			+ ".dv_btn:active:not(:disabled){transform:translateY(1px)}"
			+ ".dv_btn:focus-visible{outline:2px solid var(--dv-blue);outline-offset:1px}"
			+ ".dv_btn:disabled{opacity:.5;cursor:default}"
			+ ".dv_btn[data-confirm=true]{border-color:var(--dv-amber);color:var(--dv-amber)}"
			+ ".dv_btnSmall{padding:2px 10px}"
			+ ".dv_btnGhost{border-color:transparent;background:0 0;color:var(--dv-text-2)}"
			+ ".dv_btnGhost:hover:not(:disabled){border-color:var(--dv-border);color:var(--dv-text);background:color-mix(in srgb,var(--dv-text) 4%,transparent)}"
			+ ".dv_btnQuiet{border-color:transparent;background:0 0;color:var(--dv-text-2);padding:2px 8px}"
			+ ".dv_btnQuiet:hover:not(:disabled){border-color:color-mix(in srgb,var(--dv-blue) 35%,transparent);color:var(--dv-blue);background:color-mix(in srgb,var(--dv-blue) 6%,transparent)}"
			+ ".dv_btnPrimary{border-color:var(--dv-blue);background:var(--dv-blue);color:#fff;font-weight:550}"
			+ ".dv_btnPrimary:hover:not(:disabled){border-color:var(--dv-blue);color:#fff;box-shadow:0 4px 12px color-mix(in srgb,var(--dv-blue) 30%,transparent)}"
			+ ".dv_btnPrimary[data-confirm=true]{border-color:var(--dv-amber);background:var(--dv-amber);color:#fff}"
			// cards
			+ ".dv_card{border:1px solid var(--dv-border);background:var(--dv-surface);border-radius:12px;padding:14px 16px;flex-direction:column;gap:10px;display:flex;box-shadow:0 1px 2px rgba(0,0,0,.02)}"
			+ ".dv_hero{position:relative;overflow:hidden;flex-direction:row;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 18px 16px 20px;background:var(--dv-surface);background-image:linear-gradient(120deg,color-mix(in srgb,var(--dv-blue) 7%,transparent),transparent 55%)}"
			+ ".dv_hero::before{content:\"\";position:absolute;left:0;top:0;bottom:0;width:3px;background:linear-gradient(180deg,var(--dv-blue),color-mix(in srgb,var(--dv-blue) 30%,transparent))}"
			+ ".dv_heroMain{display:flex;flex-direction:column;gap:6px;min-width:0}"
			+ ".dv_heroVerRow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}"
			+ ".dv_heroChannels{display:flex;flex-direction:column;align-items:flex-end;gap:4px}"
			+ "@media (max-width:560px){.dv_heroChannels{align-items:flex-start}}"
			+ ".dv_heroSide{display:flex;flex-direction:column;align-items:flex-end;gap:6px;text-align:right;flex:none}"
			+ ".dv_eyebrow{font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--dv-text-2)}"
			+ ".dv_verBig{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:28px;font-weight:700;line-height:32px;letter-spacing:-.01em;font-variant-numeric:tabular-nums}"
			+ ".dv_status{display:inline-flex;align-items:center;gap:5px;font-size:11px;line-height:16px;font-weight:550;white-space:nowrap;color:var(--dv-text-2)}"
			+ ".dv_statusOk{color:color-mix(in srgb,var(--dv-green) 70%,var(--dv-text))}"
			+ ".dv_statusUpdate{color:var(--dv-amber)}"
			+ ".dv_dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none;display:inline-block}"
			+ ".dv_dotPulse{animation:dvPulse 1.8s ease-out infinite}"
			// tags
			+ ".dv_tag{border:1px solid var(--dv-border);color:var(--dv-text-2);background:var(--dv-surface-2);border-radius:6px;padding:1px 7px;font-size:11px;line-height:16px;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;font-weight:500}"
			+ ".dv_tag[data-kind=channel]{border-color:color-mix(in srgb,var(--dv-blue) 28%,transparent);color:var(--dv-blue);background:color-mix(in srgb,var(--dv-blue) 7%,transparent)}"
			+ ".dv_tag[data-kind=ok]{border-color:color-mix(in srgb,var(--dv-green) 32%,transparent);color:color-mix(in srgb,var(--dv-green) 70%,var(--dv-text));background:color-mix(in srgb,var(--dv-green) 10%,transparent)}"
			+ ".dv_tag[data-kind=update]{border-color:color-mix(in srgb,var(--dv-amber) 36%,transparent);color:var(--dv-amber);background:color-mix(in srgb,var(--dv-amber) 10%,transparent)}"
			+ ".dv_tag[data-kind=current]{border-color:color-mix(in srgb,var(--dv-green) 32%,transparent);color:color-mix(in srgb,var(--dv-green) 70%,var(--dv-text));background:color-mix(in srgb,var(--dv-green) 10%,transparent)}"
			+ ".dv_tag[data-kind=error]{border-color:color-mix(in srgb,var(--dv-red) 32%,transparent);color:var(--dv-red);background:color-mix(in srgb,var(--dv-red) 8%,transparent)}"
			+ ".dv_tag[data-kind=muted]{opacity:.8}"
			// tabs
			+ ".dv_tabs{display:flex;gap:16px;border-bottom:1px solid var(--dv-border-soft);margin:0 -2px}"
			+ ".dv_tab{border:0;background:0 0;font:inherit;font-size:12px;line-height:18px;color:var(--dv-text-2);padding:4px 2px 6px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .15s ease,border-color .15s ease}"
			+ ".dv_tab:hover:not(:disabled){color:var(--dv-text)}"
			+ ".dv_tab:disabled{opacity:.5;cursor:default}"
			+ ".dv_tab[data-active=true]{color:var(--dv-blue);border-bottom-color:var(--dv-blue);font-weight:600}"
			+ ".dv_tab:focus-visible{outline:2px solid var(--dv-blue);outline-offset:2px;border-radius:3px}"
			+ ".dv_tabCount{font-size:10px;opacity:.75;margin-left:4px;font-variant-numeric:tabular-nums;font-weight:400}"
			// table
			+ ".dv_cardHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}"
			+ ".dv_cardTitle{font-size:13px;font-weight:600;line-height:20px;margin:0}"
			+ ".dv_cardMeta{font-size:11px;line-height:16px;color:var(--dv-muted);font-variant-numeric:tabular-nums;margin-left:auto;white-space:nowrap}"
			+ ".dv_tableWrap{overflow-x:auto;margin:0 -4px;padding:0 4px}"
			+ ".dv_table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}"
			+ ".dv_table th{color:var(--dv-muted);font-size:11px;font-weight:500;text-align:left;padding:4px 8px;border-bottom:1px solid var(--dv-border);white-space:nowrap}"
			+ ".dv_table td{padding:5px 8px;border-bottom:1px solid var(--dv-border-soft);vertical-align:middle}"
			+ ".dv_table th:last-child,.dv_table td:last-child{text-align:right;padding-right:0}"
			+ ".dv_table tbody tr{transition:background-color .15s ease}"
			+ ".dv_table tbody tr:hover{background:color-mix(in srgb,var(--dv-text) 3%,transparent)}"
			+ ".dv_table tbody tr[data-current=true]{background:color-mix(in srgb,var(--dv-blue) 5%,transparent)}"
			+ ".dv_table tbody tr[data-current=true] td{border-bottom-color:var(--dv-border)}"
			+ ".dv_table tr:last-child td{border-bottom:0}"
			+ ".dv_mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px}"
			+ ".dv_verText{font-size:12px;font-weight:550}"
			+ ".dv_verCell{display:flex;align-items:center;gap:6px;flex-wrap:wrap}"
			+ ".dv_date{color:var(--dv-text-2);font-size:11px;white-space:nowrap}"
			+ ".dv_nameCell{max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
			+ ".dv_more{width:100%;border:1px dashed var(--dv-border);border-radius:8px;background:0 0;color:var(--dv-text-2);font:inherit;font-size:11px;line-height:16px;padding:6px 8px;cursor:pointer;transition:border-color .15s ease,color .15s ease,background-color .15s ease}"
			+ ".dv_more:hover{border-color:color-mix(in srgb,var(--dv-blue) 40%,transparent);color:var(--dv-blue);background:color-mix(in srgb,var(--dv-blue) 4%,transparent)}"
			+ ".dv_more:focus-visible{outline:2px solid var(--dv-blue);outline-offset:1px}"
			// tools accordion
			+ ".dv_tools{padding:2px 16px;gap:0}"
			+ ".dv_tool{border-top:1px solid var(--dv-border-soft)}"
			+ ".dv_tool:first-child{border-top:0}"
			+ ".dv_tool>summary{list-style:none;display:flex;align-items:center;gap:8px;cursor:pointer;padding:11px 0;font-size:12px;font-weight:600;line-height:18px;color:var(--dv-text);border-radius:6px;user-select:none;transition:color .15s ease}"
			+ ".dv_tool>summary::-webkit-details-marker{display:none}"
			+ ".dv_tool>summary:hover{color:var(--dv-blue)}"
			+ ".dv_tool>summary:focus-visible{outline:2px solid var(--dv-blue);outline-offset:2px}"
			+ ".dv_tool[open]>summary{padding-bottom:8px;border-bottom:1px dashed var(--dv-border-soft)}"
			+ ".dv_chev{display:inline-block;width:12px;flex:none;font-size:14px;line-height:14px;color:var(--dv-muted);transition:transform .2s cubic-bezier(.22,.8,.26,1),color .15s ease}"
			+ ".dv_tool[open]>summary .dv_chev{transform:rotate(90deg);color:var(--dv-blue)}"
			+ ".dv_toolMeta{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font-weight:400;color:var(--dv-muted);font-size:11px;line-height:16px;white-space:nowrap;font-variant-numeric:tabular-nums}"
			+ ".dv_toolBody{padding:10px 0 14px;flex-direction:column;gap:10px;display:flex;animation:dvReveal .22s cubic-bezier(.22,.8,.26,1) both}"
			+ ".dv_stack{flex-direction:column;gap:10px;display:flex}"
			// live upgrade progress
			+ "@keyframes dvIndeterminate{0%{transform:translateX(-100%)}100%{transform:translateX(320%)}}"
			+ ".dv_live{position:relative;overflow:hidden;gap:8px}"
			+ ".dv_live[data-active=true]{border-color:color-mix(in srgb,var(--dv-blue) 40%,transparent)}"
			+ ".dv_live[data-state=failed],.dv_live[data-state=rollback]{border-color:color-mix(in srgb,var(--dv-red) 40%,transparent)}"
			+ ".dv_live[data-state=done]{border-color:color-mix(in srgb,var(--dv-green) 40%,transparent)}"
			+ ".dv_liveHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}"
			+ ".dv_liveTitle{font-size:12px;font-weight:600;line-height:18px;white-space:nowrap}"
			+ ".dv_liveMsg{font-size:12px;line-height:18px;color:var(--dv-text-2);flex:1;min-width:120px;word-break:break-word}"
			+ ".dv_liveElapsed{font-size:11px;line-height:16px;color:var(--dv-muted);white-space:nowrap;font-variant-numeric:tabular-nums}"
			+ ".dv_progress{height:6px;border-radius:999px;background:color-mix(in srgb,var(--dv-text) 8%,transparent);overflow:hidden;position:relative}"
			+ ".dv_progressBar{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--dv-blue),color-mix(in srgb,var(--dv-blue) 55%,var(--dv-green)));transition:width .6s cubic-bezier(.22,.8,.26,1);position:relative}"
			+ ".dv_progressBar[data-state=failed]{background:var(--dv-red)}"
			+ ".dv_progressBar[data-indeterminate=true]{width:35%!important;animation:dvIndeterminate 1.3s ease-in-out infinite}"
			+ ".dv_steps{display:flex;gap:14px;flex-wrap:wrap}"
			+ ".dv_step{display:inline-flex;align-items:center;gap:5px;font-size:11px;line-height:16px;color:var(--dv-muted);white-space:nowrap;transition:color .2s ease}"
			+ ".dv_stepDot{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.45;flex:none;transition:background-color .2s ease,opacity .2s ease,transform .2s ease}"
			+ ".dv_step[data-state=done]{color:color-mix(in srgb,var(--dv-green) 70%,var(--dv-text))}"
			+ ".dv_step[data-state=done] .dv_stepDot{opacity:1;background:var(--dv-green)}"
			+ ".dv_step[data-state=active]{color:var(--dv-blue);font-weight:600}"
			+ ".dv_step[data-state=active] .dv_stepDot{opacity:1;background:var(--dv-blue);transform:scale(1.25)}"
			+ ".dv_live[data-state=done] .dv_step[data-state=done]{color:color-mix(in srgb,var(--dv-green) 70%,var(--dv-text))}"
			+ ".dv_live[data-state=failed] .dv_step,.dv_live[data-state=rollback] .dv_step{color:var(--dv-muted)}"
			+ ".dv_footNote{color:var(--dv-muted);font-size:10.5px;line-height:15px;margin:0;padding:0 2px;letter-spacing:.01em}"
			+ ".dv_okMsg{color:color-mix(in srgb,var(--dv-green) 70%,var(--dv-text))}"
			+ ".dv_okBanner{border:1px solid color-mix(in srgb,var(--dv-green) 32%,transparent);background:color-mix(in srgb,var(--dv-green) 8%,transparent);color:color-mix(in srgb,var(--dv-green) 68%,var(--dv-text));border-radius:8px;padding:6px 10px;font-size:12px;line-height:18px;margin:0}"
			+ ".dv_groupTitle{font-size:12px;font-weight:600;line-height:18px;margin:2px 2px -2px;color:var(--dv-text-2)}"
			+ ".dv_colDate{width:150px;white-space:nowrap}"
			+ ".dv_colAction{width:96px;white-space:nowrap}"
			// messages / banner
			+ ".dv_note{color:var(--dv-muted);font-size:11px;line-height:16px;margin:0}"
			+ ".dv_message{color:var(--dv-text-2);font-size:12px;line-height:18px;margin:0}"
			+ ".dv_message[data-error=true]{color:var(--dv-red)}"
			+ ".dv_banner{border:1px solid var(--dv-border);background:var(--dv-surface);border-radius:10px;padding:8px 12px;align-items:center;gap:10px;display:flex;animation:dvReveal .25s cubic-bezier(.22,.8,.26,1) both}"
			+ ".dv_banner[data-active=true]{border-color:color-mix(in srgb,var(--dv-blue) 45%,transparent)}"
			+ ".dv_banner[data-state=failed],.dv_banner[data-state=rollback]{border-color:color-mix(in srgb,var(--dv-red) 45%,transparent)}"
			+ ".dv_banner[data-state=done]{border-color:color-mix(in srgb,var(--dv-green) 45%,transparent)}"
			+ ".dv_spinner{width:14px;height:14px;border:2px solid var(--dv-border);border-top-color:var(--dv-blue);border-radius:50%;animation:dvspin 1s linear infinite;flex:none}"
			+ ".dv_bannerText{font-size:12px;line-height:18px;flex:1;min-width:0;word-break:break-word}"
			// misc
			+ ".dv_row{align-items:center;gap:10px;display:flex}"
			+ ".dv_rowWrap{flex-wrap:wrap}"
			+ ".dv_spacer{flex:1}"
			+ ".dv_histRow{align-items:center;gap:10px;display:flex;font-size:12px}"
			+ ".dv_histText{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
			+ ".dv_input{border:1px solid var(--dv-border);background:var(--dv-surface-2);color:var(--dv-text);font:inherit;font-size:12px;border-radius:6px;padding:3px 8px;width:140px;flex:none}"
			+ ".dv_input:focus{outline:0;border-color:var(--dv-blue)}"
			+ ".dv_pick{border:1px solid var(--dv-border);background:var(--dv-surface-2);border-radius:999px;font:inherit;font-size:11px;line-height:16px;padding:1px 9px;cursor:pointer;color:var(--dv-text-2);transition:border-color .15s ease,color .15s ease,background-color .15s ease}"
			+ ".dv_pick:hover{border-color:color-mix(in srgb,var(--dv-blue) 45%,transparent);color:var(--dv-blue)}"
			+ ".dv_pick[data-active=true]{border-color:var(--dv-blue);color:var(--dv-blue);background:color-mix(in srgb,var(--dv-blue) 7%,transparent)}"
			+ ".dv_pick:focus-visible{outline:2px solid var(--dv-blue);outline-offset:1px}"
			+ ".dv_kv{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 14px;font-size:12px;align-items:start}"
			+ ".dv_kvKey{color:var(--dv-muted);white-space:nowrap}"
			+ ".dv_kvVal{word-break:break-all;font-variant-numeric:tabular-nums}"
			+ ".dv_taskRow{display:flex;align-items:flex-start;gap:10px}"
			+ ".dv_taskMain{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}"
			+ ".dv_taskTitle{font-size:12px;font-weight:600;line-height:18px;word-break:break-word}"
			+ ".dv_taskMeta{font-size:11px;line-height:16px;color:var(--dv-muted);word-break:break-word;font-variant-numeric:tabular-nums}"
			+ ".dv_taskError{font-size:11px;line-height:16px;color:var(--dv-red);word-break:break-word}"
			+ ".dv_code{margin:0;background:var(--dv-surface-2);border:1px solid var(--dv-border-soft);border-radius:8px;padding:8px 10px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto}"
			+ ".dv_raw{border-top:1px dashed var(--dv-border);padding-top:8px}"
			+ ".dv_raw>summary{cursor:pointer;font-size:11px;color:var(--dv-muted)}"
			+ ".dv_raw[open]>summary{margin-bottom:8px}"
			+ ".dv_footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}"
			+ "@media (prefers-reduced-motion:reduce){.dv_section,.dv_section *{animation:none!important;transition:none!important}}";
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
			subtitle: "仅限本机访问",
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
			shimsIntro: "可逆兼容垫片：把被新版 dsh 移除的旧 API 移植回框架文件，让按旧 API 构建的第三方插件继续加载。框架级修补，升级覆盖框架文件后会自动重新应用，可随时停用并还原。仅在你明确需要时启用。",
			shimActiveCount: "{n} 生效",
			shimStandbyCount: "{n} 待命",
			shimsLoading: "正在读取垫片状态…",
			shimsEmpty: "当前没有可用垫片。",
			shimEnable: "启用",
			shimEnableStandby: "启用（待命）",
			shimDisable: "停用并还原",
			shimDisablePlain: "停用",
			shimCancelStandby: "取消待命",
			shimConfirm: "确认？",
			shimWorking: "处理中…",
			shimApplied: "垫片已应用（升级后也会自动重新应用）。",
			shimRemoved: "垫片已停用并还原框架文件。",
			shimCancelled: "已取消启用（当前版本不适用，未修改框架文件）。",
			shimActive: "已生效",
			shimEnabledPending: "待应用",
			shimStandby: "待命（版本变化时自动生效）",
			shimAvailable: "可启用",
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
			compatTool: "安装前兼容性检查",
			compatToolIntro: "跨次版本安装前，比对目标版本 @deepseek-ai/dsh-settings 的导出与已装插件的具名导入，标出升级后将无法加载的插件。",
			compatRun: "开始检查",
			compatRunning: "检查中…",
			compatNeedTarget: "请填写目标 dsh 版本。",
			compatPass: "兼容性通过：已扫描 {n} 个插件，均未引用被移除的导出。",
			compatRisk: "{n} 个插件将无法加载",
			compatPassShort: "通过",
			compatRiskShort: "{n} 个风险",
			compatScanned: "已扫描 {n} 个插件",
			compatMissing: "缺失的具名导入",
			liveTitle: "升级进度",
			liveStepInstall: "安装核心",
			liveStepShim: "应用垫片",
			liveStepAlign: "对齐插件",
			liveStepRelaunch: "重启生效",
			liveElapsed: "已用时 {s}",
			platformFootnote: "引擎：升级 / 恢复 / 重启仅 Windows 可用；版本查看与更新检查各平台通用。",
			toolsTitle: "工具",
			quickPick: "快捷",
			repairQueue: "兼容修复队列",
			repairQueueIntro: "把插件对齐、exact-version 豁免、启用垫片等兼容修复动作排队。与 dsh-market 的 Agent 安全队列一致：执行前等待所有运行中的 Agent 空闲并取得维护占用（runMaintenance），完成后释放；任务串行执行，失败可重试。",
			repairQueueEmpty: "队列为空。可在「插件对齐」或「安装前兼容性检查」里把修复动作加入队列。",
			repairQueueLoading: "正在读取修复队列…",
			repairQueueError: "无法读取修复队列。",
			repairQueueEnqueue: "加入修复队列",
			repairQueueEnqueued: "已加入修复队列（{n} 项）。",
			repairQueueEnqueuedDedup: "已在队列中或已加入（{n} 项）。",
			repairQueueStatusQueued: "排队中",
			repairQueueStatusWaiting: "等待 Agent 空闲",
			repairQueueStatusRunning: "执行中",
			repairQueueStatusDone: "完成",
			repairQueueStatusFailed: "失败",
			repairQueueStatusCancelled: "已取消",
			repairQueueCancel: "取消",
			repairQueueRetry: "重试",
			repairQueueClear: "清空已结束",
			repairQueueIdle: "空闲",
			repairQueueAgentsRunning: "{n} 个 Agent 运行中",
			repairQueueCounts: "待处理 {q} · 执行中 {r} · 完成 {d} · 失败 {f}",
			repairQueueAttempts: "第 {n} 次尝试",
			repairQueueKindAlign: "对齐",
			repairQueueKindAllow: "豁免",
			repairQueueKindShim: "垫片",
			repairQueueKindAgent: "Agent",
			repairQueueAdding: "加入中…",
			repairQueueStatusClaimed: "Agent 处理中",
		};
		const en = {
			nav: "Versions",
			tab: "Versions",
			title: "dsh version manager",
			subtitle: "localhost only",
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
			shimsIntro: "Reversible shims port APIs removed by newer dsh back into framework files, so third-party plugins built against the old API keep loading. Framework-level patches: they re-apply automatically after upgrades and can be disabled and restored anytime. Enable only when needed.",
			shimActiveCount: "{n} active",
			shimStandbyCount: "{n} standby",
			shimsLoading: "Loading shim status…",
			shimsEmpty: "No shims available.",
			shimEnable: "Enable",
			shimEnableStandby: "Enable (standby)",
			shimDisable: "Disable & restore",
			shimDisablePlain: "Disable",
			shimCancelStandby: "Cancel standby",
			shimConfirm: "Confirm?",
			shimWorking: "Working…",
			shimApplied: "Shim applied (it re-applies automatically after upgrades).",
			shimRemoved: "Shim disabled and framework files restored.",
			shimCancelled: "Standby cancelled (not applicable on this version; no framework files changed).",
			shimActive: "Active",
			shimEnabledPending: "Pending apply",
			shimStandby: "Standby (activates on matching version)",
			shimAvailable: "Available",
			shimNotApplicable: "Not applicable on this version",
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
			compatTool: "Pre-install compatibility check",
			compatToolIntro: "Before a cross-minor install, compares the exports of the target @deepseek-ai/dsh-settings with named imports in installed plugins, flagging plugins that will fail to load after the upgrade.",
			compatRun: "Run check",
			compatRunning: "Checking…",
			compatNeedTarget: "Enter a target dsh version.",
			compatPass: "Compatible: scanned {n} plugins; none import removed exports.",
			compatRisk: "{n} plugins will fail to load",
			compatPassShort: "Passed",
			compatRiskShort: "{n} at risk",
			compatScanned: "Scanned {n} plugins",
			compatMissing: "Missing named imports",
			liveTitle: "Upgrade progress",
			liveStepInstall: "Install core",
			liveStepShim: "Apply shims",
			liveStepAlign: "Align plugins",
			liveStepRelaunch: "Relaunch",
			liveElapsed: "Elapsed {s}",
			platformFootnote: "Engine: upgrade / restore / restart are Windows-only; version listing and update checks work on every platform.",
			toolsTitle: "Tools",
			quickPick: "Quick",
			repairQueue: "Compatibility repair queue",
			repairQueueIntro: "Queues compatibility repairs (plugin alignment, exact-version exemptions, enabling shims). Like dsh-market's agent-safe queue: each task waits until every running agent is idle and holds idle agents via runMaintenance before mutating profile / node_modules, then releases. Tasks run serially and can be retried.",
			repairQueueEmpty: "The queue is empty. Enqueue repairs from Plugin alignment or the Pre-install compatibility check.",
			repairQueueLoading: "Loading repair queue…",
			repairQueueError: "Failed to load the repair queue.",
			repairQueueEnqueue: "Add to repair queue",
			repairQueueEnqueued: "Added {n} task(s) to the repair queue.",
			repairQueueEnqueuedDedup: "Already queued or added ({n} task(s)).",
			repairQueueStatusQueued: "Queued",
			repairQueueStatusWaiting: "Waiting for idle agents",
			repairQueueStatusRunning: "Running",
			repairQueueStatusDone: "Done",
			repairQueueStatusFailed: "Failed",
			repairQueueStatusCancelled: "Cancelled",
			repairQueueCancel: "Cancel",
			repairQueueRetry: "Retry",
			repairQueueClear: "Clear finished",
			repairQueueIdle: "Idle",
			repairQueueAgentsRunning: "{n} agent(s) running",
			repairQueueCounts: "pending {q} · running {r} · done {d} · failed {f}",
			repairQueueAttempts: "attempt {n}",
			repairQueueKindAlign: "align",
			repairQueueKindAllow: "exempt",
			repairQueueKindShim: "shim",
			repairQueueKindAgent: "agent",
			repairQueueAdding: "Adding…",
			repairQueueStatusClaimed: "Claimed by agent",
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
		/** 跨次版本判断：major.minor 任一不同即视为破坏性风险（0.1.1-rc.2 → 0.1.2-alpha.4 = true）。 */
		const isCrossMinor = (a, b) => {
			const pa = String(a ?? "").split("-")[0].split(".");
			const pb = String(b ?? "").split("-")[0].split(".");
			return pa.length >= 2 && pb.length >= 2 && (pa[0] !== pb[0] || pa[1] !== pb[1]);
		};
		/** "0.3.0-rc.4" → "0.3"；用于「当前系列」筛选。 */
		const parseLine = (v) => String(v ?? "").split("-")[0].split(".").slice(0, 2).join(".");

		function chip(kind, text) {
			return h("span", { className: "dv_tag", "data-kind": kind }, text);
		}
		const pad2 = (n) => (n < 10 ? "0" + n : String(n));
		function fmtDate(value) {
			const d = new Date(value);
			if (Number.isNaN(d.getTime())) return String(value ?? "—");
			return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
		}
		function errorText(error) {
			return error !== null && error !== undefined && typeof error.message === "string" ? error.message : String(error ?? "");
		}

		/** 渠道标签行：latest/next/alpha 各一枚，当前所在渠道高亮。 */
		function channelChips(distTags, current) {
			const names = ["latest", "next", "alpha"];
			return names.map((name) => {
				const v = distTags?.[name];
				const isCurrent = v !== undefined && v === current;
				return chip(isCurrent ? "ok" : "channel", name + " " + (v ?? "—") + (isCurrent ? " ✓" : ""));
			});
		}

		function Chevron() {
			return h("span", { className: "dv_chev", "aria-hidden": "true" }, "›");
		}

		/** 垫片展示状态：applied 已生效 / pending 已启用待应用 / standby 待命（不适用当前版本）/ available 可启用 / not-applicable 不适用。 */
		function shimState(shim) {
			if (shim.applied) return "applied";
			if (shim.enabled) return shim.applicable ? "pending" : "standby";
			return shim.applicable ? "available" : "not-applicable";
		}
		const SHIM_CHIP = {
			applied: ["ok", "shimActive"],
			pending: ["update", "shimEnabledPending"],
			standby: ["muted", "shimStandby"],
			available: ["update", "shimAvailable"],
			"not-applicable": ["muted", "shimNotApplicable"],
		};
		const SHIM_ACTION = {
			applied: ["disable", "shimDisable"],
			pending: ["disable", "shimDisablePlain"],
			standby: ["disable", "shimCancelStandby"],
			available: ["enable", "shimEnable"],
			"not-applicable": ["enable", "shimEnableStandby"],
		};

		const LIVE_STEPS = [
			["install", "liveStepInstall"],
			["shim", "liveStepShim"],
			["align", "liveStepAlign"],
			["relaunch", "liveStepRelaunch"],
		];
		const liveStepIndex = (status) => {
			if (status === "starting" || status === "installing" || status === "stopped") return 0;
			if (status === "shim") return 1;
			if (status === "aligning") return 2;
			if (status === "relaunching" || status === "done") return 3;
			return -1;
		};
		/** 实时进度条百分比：安装阶段按日志里的「已等待 N 秒」估算，其余阶段按步进值。 */
		const livePercent = (status, message) => {
			if (status === "starting") return 4;
			if (status === "installing") {
				const m = /已等待\s*(\d+)\s*秒/.exec(String(message ?? ""));
				const sec = m ? Number(m[1]) : 0;
				return Math.min(62, Math.round(8 + (sec / 900) * 54));
			}
			if (status === "stopped" || status === "shim") return 64;
			if (status === "aligning") return 74;
			if (status === "relaunching") return 92;
			if (status === "done" || status === "failed" || status === "rollback") return 100;
			return 0;
		};
		const fmtElapsed = (ms) => {
			const total = Math.max(0, Math.round(ms / 1000));
			const m = Math.floor(total / 60);
			const s = total % 60;
			return m > 0 ? m + ":" + pad2(s) : s + "s";
		};

		function LiveStatusCard({ t, status, message, active, elapsedMs }) {
			const failed = status === "failed" || status === "rollback";
			const current = liveStepIndex(status);
			const pct = livePercent(status, message);
			const indeterminate = active && status === "aligning";
			const elapsed = elapsedMs !== null && elapsedMs !== undefined && active
				? t("liveElapsed").replace("{s}", fmtElapsed(elapsedMs))
				: null;
			return h("div", { className: "dv_card dv_live", "data-state": status, "data-active": active ? "true" : "false" },
				h("div", { className: "dv_liveHead" },
					active ? h("span", { className: "dv_spinner" }) : chip(failed ? "error" : "ok", t(failed ? "stageFailed" : "stageDone")),
					h("span", { className: "dv_liveTitle" }, t("liveTitle")),
					h("span", { className: "dv_liveMsg" }, message ?? status),
					elapsed !== null ? h("span", { className: "dv_liveElapsed" }, elapsed) : null),
				h("div", { className: "dv_progress" },
					h("div", { className: "dv_progressBar", "data-state": failed ? "failed" : null, "data-indeterminate": indeterminate ? "true" : null, style: { width: pct + "%" } })),
				h("div", { className: "dv_steps" },
					LIVE_STEPS.map(([key, labelKey], i) => {
						const state = status === "done" || (current >= 0 && i < current)
							? "done"
							: (current === i && active ? "active" : "pending");
						return h("span", { key, className: "dv_step", "data-state": state },
							h("span", { className: "dv_stepDot" }), t(labelKey));
					})));
		}

		/** 概览卡：当前版本 + 状态 + 渠道 + 一键更新（只显示一次版本号，避免重复）。 */
		function OverviewCard({ t, state, releases, busy, engineOk, onInstall, confirmTarget }) {
			const current = state?.framework?.version ?? null;
			const distTags = releases?.distTags ?? null;
			const latest = releases?.latest ?? distTags?.latest ?? null;
			const updateAvailable = releases?.updateAvailable === true;
			const ahead = releases?.aheadOfLatest === true;
			const isConfirm = latest !== null && confirmTarget === latest;
			let status = null;
			if (releases !== null && releases !== undefined && current !== null) {
				if (updateAvailable && latest !== null) {
					status = h("span", { className: "dv_status dv_statusUpdate" },
						h("span", { className: "dv_dot dv_dotPulse" }), t("updateAvailable").replace("{v}", latest));
				} else if (ahead) {
					status = h("span", { className: "dv_status" }, h("span", { className: "dv_dot" }), t("aheadOfLatest"));
				} else {
					status = h("span", { className: "dv_status dv_statusOk" }, h("span", { className: "dv_dot" }), t("upToDate"));
				}
			}
			const canUpdate = updateAvailable && latest !== null && !busy && engineOk;
			return h("div", { className: "dv_card dv_hero" },
				h("div", { className: "dv_heroMain" },
					h("span", { className: "dv_eyebrow" }, t("framework")),
					h("div", { className: "dv_heroVerRow" },
						h("span", { className: "dv_verBig dv_mono" }, current ?? t("unknown")),
						status)),
				releases !== null && releases !== undefined
					? h("div", { className: "dv_heroSide" },
						h("div", { className: "dv_heroChannels" }, channelChips(distTags, current)),
						updateAvailable && latest !== null
							? h("button", {
								className: "dv_btn dv_btnPrimary",
								"data-confirm": isConfirm ? "true" : null,
								disabled: !canUpdate,
								onClick: () => onInstall(latest),
							}, isConfirm ? t("confirmInstall") : t("updateTo").replace("{v}", latest))
							: null)
					: null);
		}

		function ReleasesCard({ t, releases, releasesError, current, busy, onInstall, confirmTarget }) {
			const [filter, setFilter] = react.useState("all");
			const [expanded, setExpanded] = react.useState(false);
			const rows = Array.isArray(releases?.releases) ? releases.releases : [];
			const latest = releases?.latest ?? releases?.distTags?.latest ?? null;
			const updateAvailable = releases?.updateAvailable === true;
			const line = current !== null ? parseLine(current) : null;
			const byAll = rows;
			const byLine = line !== null ? rows.filter((r) => parseLine(r.version) === line) : rows;
			const byStable = rows.filter((r) => !String(r.version).includes("-"));
			const filtered = filter === "line" ? byLine : (filter === "stable" ? byStable : byAll);
			const limit = 8;
			const visible = expanded ? filtered : filtered.slice(0, limit);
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
								h("th", { className: "dv_colDate" }, t("colDate")),
								h("th", { className: "dv_colAction" }, t("colAction")))),
						h("tbody", null, visible.map((r) => {
							const isCurrent = r.version === current;
							const isLatest = latest !== null && r.version === latest;
							const isConfirm = confirmTarget === r.version;
							const label = isCurrent ? t("reinstall") : (isLatest && updateAvailable ? t("update") : t("install"));
							const btnClass = isLatest && updateAvailable && !isCurrent
								? "dv_btn dv_btnSmall dv_btnPrimary"
								: "dv_btn dv_btnSmall dv_btnQuiet";
							return h("tr", { key: r.version, "data-current": isCurrent ? "true" : null },
								h("td", null,
									h("div", { className: "dv_verCell" },
										h("span", { className: "dv_mono dv_verText" }, r.version),
										isCurrent ? chip("current", t("installedMarker")) : null,
										isLatest && !isCurrent ? chip("update", t("latest")) : null,
										r.channels.map((c) => chip(isCurrent ? "ok" : "channel", isCurrent ? c + " ✓" : c)))),
								h("td", { className: "dv_date dv_colDate" }, fmtDate(r.date)),
								h("td", { className: "dv_colAction" },
									h("button", {
										className: btnClass,
										"data-confirm": isConfirm ? "true" : null,
										disabled: busy,
										onClick: () => onInstall(r.version),
									}, isConfirm ? t("confirmInstall") : label)));
						}))));
			}
			const tabs = [
				["all", t("filterAll"), byAll.length],
				["line", t("filterLine"), byLine.length],
				["stable", t("filterStable"), byStable.length],
			];
			return h("div", { className: "dv_card" },
				h("div", { className: "dv_cardHead" },
					h("h3", { className: "dv_cardTitle" }, t("releases")),
					checked !== null ? h("span", { className: "dv_cardMeta" }, checked) : null),
				h("div", { className: "dv_tabs", role: "tablist" },
					tabs.map(([key, label, count]) => h("button", {
						key,
						role: "tab",
						"aria-selected": filter === key ? "true" : "false",
						className: "dv_tab",
						"data-active": filter === key ? "true" : null,
						onClick: () => { setFilter(key); setExpanded(false); },
					}, label, h("span", { className: "dv_tabCount" }, String(count))))),
				releasesError !== null && releasesError !== undefined && releases !== null && releases !== undefined
					? h("p", { className: "dv_message", "data-error": "true" }, t("releasesError") + (typeof releasesError.message === "string" ? "（" + releasesError.message + "）" : ""))
					: null,
				body,
				hiddenCount > 0
					? h("button", { className: "dv_more", onClick: () => setExpanded(true) },
						t("showAll").replace("{n}", String(filtered.length)))
					: (expanded && filtered.length > limit
						? h("button", { className: "dv_more", onClick: () => setExpanded(false) }, t("showLess"))
						: null));
		}

		function HistorySection({ t, history, busy, onRestore, confirmTarget }) {
			const items = history ?? [];
			return h("details", { className: "dv_tool" },
				h("summary", null,
					h(Chevron),
					h("span", null, t("history")),
					items.length > 0 ? h("span", { className: "dv_toolMeta" }, `(${items.length})`) : null),
				h("div", { className: "dv_toolBody" },
					items.length === 0 ? h("p", { className: "dv_message" }, t("historyEmpty")) : null,
					items.map((entry, index) => {
						const resultText = t("historyResult")[entry.result] ?? entry.result;
						const resultKind = entry.result === "success" ? "ok" : entry.result === "rolled-back" ? "update" : "error";
						return h("div", { className: "dv_histRow", key: index },
							h("span", { className: "dv_note" }, fmtDate(entry.at)),
							h("span", { className: "dv_histText dv_mono" }, `${entry.from} → ${entry.to}`),
							chip(resultKind, resultText),
							h("button", {
								className: "dv_btn dv_btnSmall dv_btnQuiet",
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
								h("td", { className: "dv_mono dv_verText" }, s.version),
								h("td", { className: "dv_date" }, s.at !== undefined ? fmtDate(s.at) : "—"),
								h("td", null, s.usable ? chip("ok", t("snapshotUsable")) : chip("muted", t("snapshotBroken"))),
								h("td", null,
									h("button", {
										className: "dv_btn dv_btnSmall dv_btnQuiet",
										"data-confirm": isConfirm ? "true" : null,
										disabled: busy || snaps?.busy || restoring || !s.usable,
										onClick: () => onRestore(s.version),
									}, label)));
						}))));
			}
			return h("details", { className: "dv_tool" },
				h("summary", null,
					h(Chevron),
					h("span", null, t(desktop ? "desktopSnapshots" : "snapshots")),
					items !== null && items.length > 0 ? h("span", { className: "dv_toolMeta" }, `(${items.length})`) : null),
				h("div", { className: "dv_toolBody" },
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
				const wasApplied = shim.applied === true;
				call(`/dsh-versions/shims/${verb}`, { id: shim.id }).then(
					(d) => {
						setResult(d.standby === true
							? d.message
							: (shim.enabled
								? (wasApplied ? t("shimRemoved") : t("shimCancelled"))
								: (typeof d.message === "string" && d.message !== "" ? d.message : t("shimApplied"))));
						setWorking(null);
						refresh();
					},
					(e) => { setResult(null); setWorking(null); setShimsError(e); },
				);
			};
			const items = Array.isArray(shims?.shims) ? shims.shims : null;
			const activeShims = items !== null ? items.filter((s) => s.applied).length : 0;
			const standbyShims = items !== null ? items.filter((s) => s.enabled && !s.applied).length : 0;
			let body;
			if (shimsError !== null) {
				body = h("p", { className: "dv_message", "data-error": "true" }, errorText(shimsError));
			} else if (items === null) {
				body = h("p", { className: "dv_message" }, t("shimsLoading"));
			} else if (items.length === 0) {
				body = h("p", { className: "dv_message" }, t("shimsEmpty"));
			} else {
				body = h("div", { className: "dv_stack" },
					items.map((s) => {
						const state = shimState(s);
						const chipDef = SHIM_CHIP[state];
						const actionDef = SHIM_ACTION[state];
						const isConfirm = confirmId === s.id + (s.enabled ? ":disable" : ":enable");
						const label = working === s.id
							? t("shimWorking")
							: (isConfirm ? t("shimConfirm") : t(actionDef[1]));
						const statusChip = chip(chipDef[0], t(chipDef[1]));
						return h("div", { className: "dv_row", key: s.id },
							h("div", { style: { flex: 1, minWidth: 0 } },
								h("div", { className: "dv_row", style: { gap: 6 } },
									h("strong", { style: { fontSize: 12 } }, s.name),
									statusChip),
								h("p", { className: "dv_note" }, s.description)),
							h("button", {
								className: "dv_btn dv_btnSmall dv_btnQuiet",
								"data-confirm": isConfirm ? "true" : null,
								disabled: working !== null,
								onClick: () => onToggle(s),
							}, label));
					}));
			}
			const shimMeta = items !== null && items.length > 0
				? "(" + items.length + ")"
					+ (activeShims > 0 ? " · " + t("shimActiveCount").replace("{n}", String(activeShims)) : "")
					+ (standbyShims > 0 ? " · " + t("shimStandbyCount").replace("{n}", String(standbyShims)) : "")
				: null;
			return h("details", { className: "dv_tool" },
				h("summary", null,
					h(Chevron),
					h("span", null, t("shims")),
					shimMeta !== null ? h("span", { className: "dv_toolMeta" }, shimMeta) : null),
				h("div", { className: "dv_toolBody" },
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
			const [queueBusy, setQueueBusy] = react.useState(false);
			const [queueMsg, setQueueMsg] = react.useState(null);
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
				body = h("div", { className: "dv_stack" },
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
			const lastAt = report?.at ? t("pluginAlignLastAt").replace("{time}", fmtDate(report.at)) : null;
			const failDetail = report?.ok === false && typeof report.error === "string" ? report.error : null;
			const canEnqueue = report !== null && report !== undefined
				&& (upgrades.length > 0 || blocked.some((p) => typeof p.current === "string" && p.current !== ""));
			const enqueueFixes = () => {
				if (report === null || report === undefined) return;
				const version = String(report.target ?? target ?? "").trim();
				const tasks = [];
				if (upgrades.length > 0 && version !== "") {
					tasks.push({ kind: "align", target: version, reason: "对齐 " + upgrades.length + " 个待升级插件" });
				}
				for (const p of blocked) {
					if (typeof p.current === "string" && p.current !== "" && version !== "") {
						tasks.push({
							kind: "allow",
							plugin: p.name,
							version: p.current,
							target: version,
							reason: typeof p.reason === "string" && p.reason !== "" ? p.reason : "无兼容版本，授权 exact-version 豁免",
						});
					} else if (version !== "") {
						tasks.push({
							kind: "agent",
							plugin: p.name,
							target: version,
							reason: typeof p.reason === "string" ? p.reason : "无法自动对齐",
							prompt: `插件 ${p.name} 在 dsh ${version} 下无法通过自动对齐修复：${typeof p.reason === "string" ? p.reason : "无兼容版本"}。请检查该插件是否需要升级/替换/授权豁免，或用 dsh_versions_shims 评估兼容垫片，处理后用 dsh_versions_repair_queue report 汇报。`,
						});
					}
				}
				if (tasks.length === 0) return;
				setQueueBusy(true);
				setQueueMsg(null);
				Promise.all(tasks.map((task) => call("/dsh-versions/repair-queue/enqueue", task).then((d) => d, (e) => ({ ok: false, error: errorText(e) })))).then((results) => {
					const okCount = results.filter((r) => r && r.ok !== false).length;
					const dedup = results.some((r) => r && r.deduped === true);
					setQueueMsg((dedup ? t("repairQueueEnqueuedDedup") : t("repairQueueEnqueued")).replace("{n}", String(okCount)));
					setQueueBusy(false);
				});
			};
			return h("details", { className: "dv_tool" },
				h("summary", null,
					h(Chevron),
					h("span", null, t("pluginAlign")),
					last !== null ? h("span", { className: "dv_toolMeta" }, last) : null),
				h("div", { className: "dv_toolBody" },
					h("p", { className: "dv_note" }, t("pluginAlignIntro")),
					lastAt !== null ? h("p", { className: "dv_note" }, lastAt) : null,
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
						}, working === "apply" ? t("pluginAlignWorking") : (confirmApply ? t("pluginAlignConfirm") : t("pluginAlignApply"))),
						picks.length > 0 ? h("span", { className: "dv_row dv_rowWrap", style: { gap: 6, marginLeft: 4 } },
							h("span", { className: "dv_note" }, t("quickPick")),
							picks.map((p) => h("button", {
								key: p.name + p.v,
								className: "dv_pick",
								"data-active": target === p.v ? "true" : null,
								onClick: () => pickTarget(p.v),
							}, p.name + " " + p.v))) : null),
					result !== null ? h("p", { className: "dv_message" }, result) : null,
					failDetail !== null ? h("p", { className: "dv_message", "data-error": "true" }, failDetail) : null,
					error !== null ? h("p", { className: "dv_message", "data-error": "true" }, error) : null,
					canEnqueue ? h("div", { className: "dv_row dv_rowWrap" },
						h("button", { className: "dv_btn dv_btnSmall", disabled: queueBusy, onClick: enqueueFixes },
							queueBusy ? t("repairQueueAdding") : t("repairQueueEnqueue")),
						queueMsg !== null ? h("span", { className: "dv_note" }, queueMsg) : null) : null,
					body));
		}

		function CompatTool({ t, current, distTags }) {
			const defaultTarget = distTags?.latest ?? current ?? "";
			const [target, setTarget] = react.useState(defaultTarget);
			const [result, setResult] = react.useState(null);
			const [error, setError] = react.useState(null);
			const [working, setWorking] = react.useState(false);
			const [queueBusy, setQueueBusy] = react.useState(false);
			const [queueMsg, setQueueMsg] = react.useState(null);
			const autoRan = react.useRef(false);
			const run = (version) => {
				const v = String(version ?? target).trim();
				if (v === "") {
					setError(t("compatNeedTarget"));
					return;
				}
				setWorking(true);
				setError(null);
				call("/dsh-versions/compat?target=" + encodeURIComponent(v)).then(
					(d) => { setResult(d); setWorking(false); },
					(e) => { setError(errorText(e)); setWorking(false); },
				);
			};
			react.useEffect(() => {
				if (target === "" && defaultTarget !== "") setTarget(defaultTarget);
			}, [defaultTarget, target]);
			react.useEffect(() => {
				if (!autoRan.current && defaultTarget !== "") {
					autoRan.current = true;
					run(defaultTarget);
				}
			}, [defaultTarget]);
			const incompatible = Array.isArray(result?.incompatible) ? result.incompatible : null;
			const enqueueAlign = () => {
				const v = String(result?.target ?? target ?? "").trim();
				if (v === "") return;
				setQueueBusy(true);
				setQueueMsg(null);
				call("/dsh-versions/repair-queue/enqueue", {
					kind: "align",
					target: v,
					reason: "兼容性预检发现 " + String(incompatible?.length ?? 0) + " 个插件将无法加载",
				}).then(
					(d) => {
						setQueueMsg((d?.deduped === true ? t("repairQueueEnqueuedDedup") : t("repairQueueEnqueued")).replace("{n}", "1"));
						setQueueBusy(false);
					},
					(e) => { setQueueMsg(errorText(e)); setQueueBusy(false); },
				);
			};
			const picks = [];
			for (const name of ["latest", "next"]) {
				const v = distTags?.[name];
				if (typeof v === "string" && !picks.some((p) => p.v === v)) picks.push({ name, v });
			}
			if (current !== null && current !== undefined && !picks.some((p) => p.v === current)) picks.push({ name: t("installedMarker"), v: current });
			const summaryMeta = working
				? h("span", { className: "dv_toolMeta" }, t("compatRunning"))
				: (result !== null && incompatible !== null
					? h("span", { className: "dv_toolMeta" }, incompatible.length === 0
						? chip("ok", t("compatPassShort"))
						: chip("update", t("compatRiskShort").replace("{n}", String(incompatible.length))))
					: null);
			let body = null;
			if (result !== null && incompatible !== null) {
				body = incompatible.length === 0
					? h("p", { className: "dv_okBanner" }, "✓ " + t("compatPass").replace("{n}", String(result.scanned ?? 0)))
					: h("div", { className: "dv_stack" },
						h("p", { className: "dv_message", "data-error": "true" },
							t("compatRisk").replace("{n}", String(incompatible.length)) + " · " + t("compatScanned").replace("{n}", String(result.scanned ?? 0))),
						h("div", { className: "dv_tableWrap" },
							h("table", { className: "dv_table" },
								h("thead", null, h("tr", null,
									h("th", null, t("colPlugin")),
									h("th", null, t("colVersion")),
									h("th", null, t("compatMissing")))),
								h("tbody", null, incompatible.map((r) => h("tr", { key: r.name },
									h("td", { className: "dv_nameCell dv_mono" }, r.name),
									h("td", { className: "dv_mono" }, r.version ?? "—"),
									h("td", { className: "dv_mono" }, r.missing.join(", "))))))));
			}
			return h("details", { className: "dv_tool" },
				h("summary", null,
					h(Chevron),
					h("span", null, t("compatTool")),
					summaryMeta),
				h("div", { className: "dv_toolBody" },
					h("p", { className: "dv_note" }, t("compatToolIntro")),
					h("div", { className: "dv_row dv_rowWrap" },
						h("span", { className: "dv_note" }, t("pluginAlignTarget")),
						h("input", {
							className: "dv_input dv_mono",
							value: target,
							placeholder: current ?? "0.3.0",
							onChange: (e) => { setTarget(e.target.value); setResult(null); setError(null); },
						}),
						h("button", { className: "dv_btn dv_btnSmall", disabled: working, onClick: () => run(target) },
							working ? t("compatRunning") : t("compatRun")),
						picks.length > 0 ? h("span", { className: "dv_row dv_rowWrap", style: { gap: 6, marginLeft: 4 } },
							h("span", { className: "dv_note" }, t("quickPick")),
							picks.map((p) => h("button", {
								key: p.name + p.v,
								className: "dv_pick",
								"data-active": target === p.v ? "true" : null,
								onClick: () => { setTarget(p.v); setResult(null); setError(null); },
							}, p.name + " " + p.v))) : null),
					error !== null ? h("p", { className: "dv_message", "data-error": "true" }, error) : null,
					body,
					incompatible !== null && incompatible.length > 0 ? h("div", { className: "dv_row dv_rowWrap" },
						h("button", { className: "dv_btn dv_btnSmall", disabled: queueBusy, onClick: enqueueAlign },
							queueBusy ? t("repairQueueAdding") : t("repairQueueEnqueue")),
						queueMsg !== null ? h("span", { className: "dv_note" }, queueMsg) : null) : null));
		}

		const REPAIR_STATUS_KEYS = {
			queued: ["muted", "repairQueueStatusQueued"],
			waiting: ["channel", "repairQueueStatusWaiting"],
			running: ["channel", "repairQueueStatusRunning"],
			claimed: ["channel", "repairQueueStatusClaimed"],
			done: ["ok", "repairQueueStatusDone"],
			failed: ["error", "repairQueueStatusFailed"],
			cancelled: ["muted", "repairQueueStatusCancelled"],
		};
		const REPAIR_KIND_KEYS = { align: "repairQueueKindAlign", allow: "repairQueueKindAllow", shim: "repairQueueKindShim", agent: "repairQueueKindAgent" };

		function RepairQueueSection({ t }) {
			const [queue, setQueue] = react.useState(null);
			const [error, setError] = react.useState(null);
			const [workingId, setWorkingId] = react.useState(null);
			const refresh = react.useCallback(() => {
				call("/dsh-versions/repair-queue").then(
					(d) => { setQueue(d); setError(null); },
					(e) => setError(e),
				);
			}, []);
			react.useEffect(() => { refresh(); }, [refresh]);
			react.useEffect(() => {
				const timer = setInterval(() => {
					if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
					call("/dsh-versions/repair-queue").then((d) => { setQueue(d); setError(null); }, () => {});
				}, 2500);
				return () => clearInterval(timer);
			}, []);
			const act = (action, id) => {
				setWorkingId(id ?? "clear");
				setError(null);
				call("/dsh-versions/repair-queue/" + action, action === "clear" ? {} : { id }).then(
					(d) => { setQueue(d); setWorkingId(null); },
					(e) => { setError(e); setWorkingId(null); },
				);
			};
			const tasks = Array.isArray(queue?.tasks) ? queue.tasks : null;
			const counts = queue?.counts ?? null;
			const runningAgents = Array.isArray(queue?.runningAgents) ? queue.runningAgents : [];
			const activeCount = counts ? (counts.queued ?? 0) + (counts.waiting ?? 0) + (counts.claimed ?? 0) : 0;
			const settledCount = counts ? (counts.done ?? 0) + (counts.failed ?? 0) + (counts.cancelled ?? 0) : 0;
			let meta = null;
			if (counts !== null) {
				meta = counts.active > 0
					? h("span", { className: "dv_toolMeta" }, `${activeCount} ${t("repairQueueStatusQueued")}${(counts.running ?? 0) > 0 ? " · " + (counts.running ?? 0) + " " + t("repairQueueStatusRunning") : ""}${runningAgents.length > 0 ? " · " + t("repairQueueAgentsRunning").replace("{n}", String(runningAgents.length)) : ""}`)
					: h("span", { className: "dv_toolMeta" }, chip("ok", t("repairQueueIdle")));
			}
			let body;
			if (error !== null && queue === null) {
				body = h("p", { className: "dv_message", "data-error": "true" }, errorText(error));
			} else if (tasks === null) {
				body = h("p", { className: "dv_message" }, t("repairQueueLoading"));
			} else if (tasks.length === 0) {
				body = h("p", { className: "dv_message" }, t("repairQueueEmpty"));
			} else {
				body = h("div", { className: "dv_stack" },
					tasks.map((task) => {
						const st = REPAIR_STATUS_KEYS[task.status] ?? ["muted", "repairQueueStatusQueued"];
						const kindLabel = t(REPAIR_KIND_KEYS[task.kind] ?? "repairQueue");
						const canCancel = task.status === "queued" || task.status === "waiting" || task.status === "claimed";
						const canRetry = task.status === "failed" || task.status === "cancelled";
						const detail = [];
						if (task.plugin) detail.push(task.plugin + (task.version ? "@" + task.version : ""));
						if (task.shimId) detail.push(task.shimId);
						if (task.target) detail.push("dsh " + task.target);
						if (task.attempts > 0) detail.push(t("repairQueueAttempts").replace("{n}", String(task.attempts)));
						detail.push(task.id);
						return h("div", { className: "dv_taskRow", key: task.id },
							h("div", { className: "dv_taskMain" },
								h("div", { className: "dv_row", style: { gap: 6, flexWrap: "wrap" } },
									chip(st[0], t(st[1])),
									chip("muted", kindLabel),
									h("span", { className: "dv_taskTitle" }, task.title ?? task.id)),
								task.reason ? h("span", { className: "dv_taskMeta" }, task.reason) : null,
								task.note ? h("span", { className: "dv_taskMeta" }, task.note) : null,
								task.error ? h("span", { className: "dv_taskError" }, task.error) : null,
								h("span", { className: "dv_taskMeta" }, detail.join(" · "))),
							canCancel ? h("button", { className: "dv_btn dv_btnSmall dv_btnQuiet", disabled: workingId !== null, onClick: () => act("cancel", task.id) }, t("repairQueueCancel")) : null,
							canRetry ? h("button", { className: "dv_btn dv_btnSmall dv_btnQuiet", disabled: workingId !== null, onClick: () => act("retry", task.id) }, t("repairQueueRetry")) : null);
					}));
			}
			return h("details", { className: "dv_tool" },
				h("summary", null,
					h(Chevron),
					h("span", null, t("repairQueue")),
					meta),
				h("div", { className: "dv_toolBody" },
					h("p", { className: "dv_note" }, t("repairQueueIntro")),
					counts !== null ? h("div", { className: "dv_row dv_rowWrap" },
						h("span", { className: "dv_note" }, t("repairQueueCounts").replace("{q}", String(activeCount)).replace("{r}", String(counts.running ?? 0)).replace("{d}", String(counts.done ?? 0)).replace("{f}", String(counts.failed ?? 0))),
						settledCount > 0 ? h("button", { className: "dv_btn dv_btnSmall dv_btnQuiet", disabled: workingId !== null, onClick: () => act("clear") }, t("repairQueueClear")) : null) : null,
					error !== null && queue !== null ? h("p", { className: "dv_message", "data-error": "true" }, errorText(error)) : null,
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
				body = h("div", { className: "dv_stack" },
					h("div", { className: "dv_kv" },
						rows.map(([k, v]) => [
							h("span", { className: "dv_kvKey", key: k + ":k" }, k),
							h("span", { className: "dv_kvVal", key: k + ":v" }, String(v)),
						])),
					h("details", { className: "dv_raw" },
						h("summary", null, t("diagRaw")),
						h("pre", { className: "dv_mono dv_code" }, JSON.stringify(diag, null, 2))),
					h("div", { className: "dv_footer" },
						h("button", { className: "dv_btn dv_btnSmall dv_btnQuiet", onClick: copy }, copied ? t("diagCopied") : t("diagCopy"))));
			}
			return h("details", { className: "dv_tool" },
				h("summary", null,
					h(Chevron),
					h("span", null, t("diagnostics")),
					working ? h("span", { className: "dv_toolMeta" }, t("diagRunning")) : null),
				h("div", { className: "dv_toolBody" },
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
			const startedAtRef = react.useRef(0);
			const [, setTick] = react.useState(0);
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
			// 实时升级进度：进行中每 1 秒轮询，空闲时每 6 秒轮询以发现其他页面/终端发起的升级；
			// 到达终态时刷新版本、状态与历史。
			const active = isActiveStatus(upStatus?.status);
			react.useEffect(() => {
				let alive = true;
				const interval = active ? 1000 : 6000;
				const timer = setInterval(() => {
					call("/dsh-versions/upgrade-status").then((d) => {
						if (!alive) return;
						setUpStatus((prev) => {
							if (prev !== null && prev.status === d.status && prev.message === d.message && prev.at === d.at) return prev;
							if (!isActiveStatus(d?.status) && isActiveStatus(prev?.status)) {
								refreshMeta();
								call("/dsh-versions/releases").then((r) => { if (alive) setReleases(r); }, () => {});
							}
							return d;
						});
					}, () => {});
				}, interval);
				return () => { alive = false; clearInterval(timer); };
			}, [active, refreshMeta]);
			react.useEffect(() => {
				if (upStatus === null || upStatus.status === "idle" || upStatus.status === undefined) startedAtRef.current = 0;
			}, [upStatus?.status]);
			react.useEffect(() => {
				if (!active) return undefined;
				if (startedAtRef.current === 0) startedAtRef.current = Date.now();
				const timer = setInterval(() => setTick((n) => (n + 1) % 1000000), 1000);
				return () => clearInterval(timer);
			}, [active]);
			// 更新检查实时化：每 60 秒后台刷新一次 releases（跳过隐藏页），页面重新可见时立即刷新
			react.useEffect(() => {
				const backgroundRefresh = () => {
					if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
					call("/dsh-versions/releases?refresh=1").then((d) => { setReleases(d); setReleasesError(null); }, () => {});
				};
				const onVisible = () => {
					if (typeof document === "undefined" || document.visibilityState === "hidden") return;
					refreshMeta();
					backgroundRefresh();
				};
				const timer = setInterval(backgroundRefresh, 60000);
				if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("visibilitychange", onVisible);
				return () => {
					clearInterval(timer);
					if (typeof document !== "undefined" && typeof document.removeEventListener === "function") document.removeEventListener("visibilitychange", onVisible);
				};
			}, [refreshMeta]);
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
				startedAtRef.current = Date.now();
				call("/dsh-versions/upgrade", { target: version }).then(
					() => setUpStatus({ status: "starting", message: pendingMessage }),
					(e) => {
						setNotice(null);
						setActionError(e);
						startedAtRef.current = 0;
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
				startedAtRef.current = Date.now();
				call(desktop ? "/dsh-versions/restore" : "/dsh-versions/upgrade", desktop ? { version } : { target: version }).then(
					() => setUpStatus({ status: "starting", message: pendingMessage }),
					(e) => {
						setNotice(null);
						setActionError(e);
						startedAtRef.current = 0;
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
			const metaParts = ["dsh-versions " + (state?.pluginVersion ?? "?")];
			if (state?.profile) metaParts.push(t("profileLabel") + " " + state.profile);
			metaParts.push(t("subtitle"));
			const updateAvailable = releases?.updateAvailable === true;
			return h("section", { className: "dv_section" },
				h("div", { className: "dv_bar" },
					h("span", { className: "dv_barText" }, metaParts.join(" · ")),
					h("div", { className: "dv_barActions" },
						h("button", {
							className: "dv_btn dv_btnSmall" + (updateAvailable ? "" : " dv_btnPrimary"),
							disabled: refreshing,
							onClick: () => refreshReleases(true),
						}, refreshing ? t("checking") : t("checkUpdates")),
						h("button", { className: "dv_btn dv_btnSmall dv_btnGhost", onClick: onRelaunch, disabled: busy || !engineOk }, t("relaunch")))),
				state !== null && !engineOk ? h("p", { className: "dv_message", "data-error": "true" }, t(desktop ? "desktopBlocked" : "platformBlocked")) : null,
				desktop && engineOk ? h("p", { className: "dv_note" }, t("desktopMode")) : null,
				h(OverviewCard, { t, state, releases, busy, engineOk, onInstall, confirmTarget }),
				upStatus !== null && upStatus.status !== "idle" && upStatus.status !== undefined
					? h(LiveStatusCard, {
						t,
						status: upStatus.status,
						message: upStatus.message,
						active,
						elapsedMs: startedAtRef.current > 0 ? Date.now() - startedAtRef.current : null,
					})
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
				}),
				h("h3", { className: "dv_groupTitle" }, t("toolsTitle")),
				h("div", { className: "dv_card dv_tools" },
					!desktop ? h(PluginAlignSection, { t, current, state, distTags, onAligned: refreshMeta }) : null,
					!desktop ? h(CompatTool, { t, current, distTags }) : null,
					!desktop ? h(RepairQueueSection, { t }) : null,
					h(SnapshotsSection, { t, desktop, busy: busy || (desktop && !engineOk), onStarted: () => setUpStatus({ status: "starting", message: pendingMessage }) }),
					h(HistorySection, { t, history, busy: busy || !engineOk, onRestore, confirmTarget }),
					!desktop ? h(ShimsSection, { t }) : null,
					h(DiagnosticsCard, { t })),
				h("p", { className: "dv_footNote" }, t("platformFootnote")));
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
		exports.__components = { OverviewCard, ReleasesCard, HistorySection, SnapshotsSection, ShimsSection, PluginAlignSection, CompatTool, RepairQueueSection, DiagnosticsCard, LiveStatusCard, VersionTab, channelChips };
		exports.__helpers = { shimState, SHIM_CHIP, SHIM_ACTION, livePercent, liveStepIndex, fmtDate };
		exports.__dicts = { zh, en };
		return module.exports;
	}
});
