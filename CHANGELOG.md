# Changelog

## 0.10.0 (2026-12-27)

升级引擎重构：**隔离暂存安装 + 停服原子切换 + 零拷贝快照/回滚**，并移除宿主版本上限，避免升级后自身被对齐回退。

- **隔离暂存安装**：先在 `npmPrefix\.dsh-upgrade-staging\run-<pid>` 用 `npm install -g --prefix` 下载并解压目标版本，**全程旧服务保持在线**；校验暂存包 `package.json` 版本与 `lib/bin.js` 后才进入切换。npmjs 失败再试 npmmirror；两者都失败只标 `[下载失败]/[安装失败]`，原安装与旧服务不受影响。
- **停服原子切换（零拷贝）**：不再在请求线程里同步复制 653MB 备份 + 653MB 快照；停服后旧安装目录 `rename` 进版本快照（`snapshot-cli.js adopt`，已有健康快照则复用）或回滚备份，再把暂存包移入原位。停服窗口只覆盖切换+插件对齐+启动。
- **零拷贝回滚**：启动/切换失败时把快照或回滚备份目录直接移回原位（同卷 rename），不再 robocopy 复制；回滚后可立即拉起旧版本。
- **新增 `lib/snapshot-cli.js`** + `snapshot.js#adoptInstallAsSnapshot`：把停服的旧安装原子移入版本快照（校验 name/version、写 meta、失败自动还原），与现有快照恢复/保留策略互通。
- **`engines.dsh` 改为 `>=0.2.3-0`（无上限）**：适配 dsh 0.4.0-rc.1 等新版本，插件对齐不会再因为上限把 dsh-versions 降级到旧的 0.9.1（丢失显式路由准入修复）。
- 测试：新增暂存切换/零拷贝回滚脚本契约与 `adoptInstallAsSnapshot` 用例。

## 0.9.2 (2026-12-22)

接入 DSH 路由准入并声明宿主机兼容下限（满足 awesome-dsh-plugin 的 HTTP 路由安全要求，移除条目的路由披露提示）。

- `lib/index.js`：`/dsh-versions` 前缀路由显式声明 `auth: 'required'`，请求先经 DSH WebServer 路由准入，要求已认证的浏览器 Peer（由 `dsh-client-connection` 的 `webserver/authorize` 校验登录态与来源）；原有回环地址 / Host / Origin 校验保留为纵深防御。
- `package.json`、`dsh.plugin.json`：声明 `engines.dsh: ">=0.2.3-0 <0.4.0-0"`（DSH 0.2.3 引入路由准入；仍支持 0.3.0-rc 系列）。
- 测试：新增路由准入与宿主范围契约用例，共 **83 例**全绿。

## 0.9.1 (2026-12-21)

兼容修复队列改为**自动触发**，界面只展示必要入口（其余收进「高级工具」）。

- **自动触发（`autoRepairTasksFromAlignReport` + `autoEnqueueRepairs`）**
  - 升级脚本或 `POST /plugin-align`（`apply=true`）/ `dsh_versions_align_plugins`（`apply=true`）产出对齐报告后：
    若 `ok=false` 自动入队 `align` 重试（10 分钟内已有失败的 align 任务时不重复入队）；
    若已执行但仍有 `blocked`/`unknown` 插件，已知当前版本的自动入队 `allow` 豁免（profile 已有该豁免则跳过），
    未知版本的入队 `agent` 任务（带修复 prompt）等待 Agent 认领。
  - 插件启动时扫描上次的 `plugin-align.json`，发生升级/重启后自动补入上述修复任务；随后 `kick(3000)` 恢复队列。
  - 仅预演（`applied=false` 且 `ok=true`）不会入队，避免误改 profile。
- **界面精简**
  - 工具卡片默认只显示「兼容修复队列」一行（摘要显示待处理/执行中/Agent 处理中/空闲）；
    「插件对齐 / 安装前兼容性检查 / 快照与回滚 / 升级历史 / 兼容性垫片 / 运行诊断」收进默认折叠的
    「高级工具」分组（桌面版保持展开），不再全部平铺给用户。
  - 移除「插件对齐」「安装前兼容性检查」里的手动「加入修复队列」按钮（改由自动触发）；
    队列介绍更新为自动触发说明。
- 测试：新增 `autoRepairTasksFromAlignReport` 用例（预演不入队 / 失败重试 / blocked→allow+agent / 缺 target），共 **82 例**全绿。

## 0.9.0 (2026-12-21)

**兼容修复队列（agent-aware repair queue）**：参考 dsh-market 的 Agent 安全队列 / drain 模型，
把需要在 profile / node_modules 上落盘的兼容修复动作排队，等所有运行中的 Agent 空闲并取得
`runMaintenance()` 维护占用后串行执行，完成后自动释放。

- **队列引擎**（`lib/repair-queue.js`）：
  - 持久化 `<DSH_HOME>/dsh-versions/repair-queue.json`；状态 `queued → waiting → running → done/failed`，
    可 `cancel`（排队/等待中）/ `retry`（失败或已取消）/ `clearSettled`；重启后 `running` 标记失败、`waiting` 重新排队。
  - 四类修复任务：`align`（执行插件对齐，`apply=true`）、`allow`（`dsh plugin allow-version` 授权 exact-version 豁免）、
    `shim`（应用可逆兼容垫片）由队列自动排空；`agent`（带修复 prompt，需 Agent 推理/人工决策的任务）不自动执行，
    由 Agent 用 `dsh_versions_repair_queue {action:"claim"}` 认领、`{action:"report", id, ok, note}` 汇报结果。
    同参数活动任务自动去重。
  - Agent 协调：有 Agent `status === "running"` 时任务停在 `waiting` 并写等待说明；全部空闲后对每个空闲 Agent 调
    `runMaintenance()` 占住维护窗口再执行；空闲但正被其他维护任务占用的 Agent（`runMaintenance` 抛
    "already has active work"）会被跳过并在任务说明/日志中标注，不阻塞队列；宿主没有 `agents` 服务时直接执行（fail open）。
  - 监听 `agent/status` / `agent/disposed` / `agent/created` 立即尝试排空，并有 2 秒轮询兜底；启动后 3 秒恢复未完成任务。
- **HTTP API**：`GET /dsh-versions/repair-queue`、`POST /repair-queue/enqueue|cancel|retry|clear`；
  入队响应带 `deduped` 与最新队列快照。
- **Agent 工具**：新增 `dsh_versions_repair_queue`（`list/enqueue/cancel/retry/clear/claim/report`）；
  `dsh_versions_status` 增加修复队列摘要（待处理/执行中/完成/失败与运行中的 Agent 数）。
- **UI**：工具区新增「兼容修复队列」手风琴项：摘要显示待处理/执行中/空闲，任务列表含状态徽章、原因/执行说明/错误、
  次数与取消/重试/清空按钮，每 2.5 秒轮询；「插件对齐」结果提供「加入修复队列」（`align` + 无法对齐插件的 `allow` 任务），
  「安装前兼容性检查」发现风险时提供一键入队（`align`）。
- 测试：新增 `test/repair-queue.test.js`（6 例：入队校验/去重/持久化/取消重试、串行执行、Agent 运行中等待与
  `runMaintenance` 占用释放、其他维护中 Agent 跳过、agent 任务 claim/report、重启恢复与清理）与 `dsh_versions_repair_queue` 用例，共 **81 例**全绿。

## 0.8.1 (2026-12-21)

修复兼容性垫片在「不适用当前版本」时的状态与动作文案错乱：

- 区分 5 种垫片状态并各自给出正确徽章与按钮：
  - `applied` 已生效 → 「停用并还原」；
  - `pending` 已启用待应用 → 「停用」；
  - `standby` 已启用但当前版本不适用（待命）→ 徽章「待命（版本变化时自动生效）」，按钮改为 **「取消待命」**（此前误显示「停用并还原」）；
  - `available` 当前版本可启用但未启用 → 徽章「可启用」，按钮「启用」；
  - `not-applicable` 不适用且未启用 → 徽章「当前版本不适用」，按钮「启用（待命）」。
- 移除待命垫片时提示改为「已取消启用（当前版本不适用，未修改框架文件）」，不再谎称还原了框架文件；应用返回的 standby 说明直接展示。
- 工具摘要行补充「n 待命」计数（与「n 生效」并列）。
- 测试：新增垫片状态映射用例，共 **72 例**全绿。

## 0.8.0 (2026-12-21)

**Agent 工具接口**：把版本管理与兼容性能力开放给 dsh agent，让用户会话里的 agent 自己处理插件兼容问题。

- 新增 `lib/agent-tools.js`，通过 `ctx.tools.register` 注册 6 个全局工具（`inject` 增加 `tools`）：
  - `dsh_versions_status`：只读总览 —— 当前 dsh 版本、latest 与更新可用性、升级中状态、上次插件对齐摘要、
    兼容性垫片状态、版本豁免（`compatibility.json`）、本地快照与升级历史条数、引擎平台支持。
  - `dsh_versions_compat_check`：安装前兼容性预检（`@deepseek-ai/dsh-settings` 导出 vs 已装插件具名导入），
    返回扫描数与无法加载的插件及缺失导出。
  - `dsh_versions_align_plugins`：插件对齐，默认 `apply=false` 仅预演；显式 `apply=true` 才写回 profile 并执行
    `dsh plugin install`（失败自动还原）；升级任务进行中拒绝执行。
  - `dsh_versions_shims`：`list` / `apply` / `remove` 管理可逆兼容垫片（不适用版本只记为待命）。
  - `dsh_versions_history`：升级历史（可设 `limit`）+ 本地快照列表。
  - `dsh_versions_diagnostics`：插件 / dsh 核心 / npm 入口 / 系统 Node.js / 快照目录路径诊断。
- 安全边界：agent 工具只暴露只读与可逆操作；升级 / 快照恢复 / 重启会重启宿主服务，仍由设置面板或 HTTP 接口
  显式触发，避免 agent 在回合中途重启自身宿主。
- 工具定义遵循 `ctx.tools.register` 的原始 JSON Schema 子集（与 `dsh-graded-mode` 相同的
  `{ name, description, parameters, output: { schema, render }, execute }` 结构）；注册失败写入
  `<DSH_HOME>/dsh-versions/agent-tools.log` 而不影响插件其它功能。
- `dsh.plugin.json` 的 `contributes.tools` 列出 6 个工具名。
- 测试：新增 `test/agent-tools.test.js`（6 例：结构契约、status、compat_check、align、shims、history/diagnostics），
  共 **71 例**全绿。

## 0.7.1 (2026-12-21)

界面排版与动效打磨：信息去重（详略得当）、实时升级进度条，并让设计能力在界面上直接可见。

- **排版重构（去重、详略得当）**
  - 去掉设置页里重复的页面标题（应用已有「版本管理」H1）；顶部改为一行状态栏：`dsh-versions 版本 · 配置 · 仅限本机访问` + 「检查更新 / 重启服务」。
  - 概览卡只保留一次当前版本号：大号版本 + 状态（已是最新 / 发现新版本 / 高于 latest）+ 渠道标签 + 右侧「更新到 x.y.z」；移除重复的「最新/当前/稳定版」瓦片与重复版本号。
  - npm 版本列表：渠道标签并入版本列，移除大面积空白的「渠道」列；表格改为「版本 / 发布时间 / 操作」，日期统一 `YYYY-MM-DD HH:mm` 等宽数字对齐，操作列右对齐、旧版本改用安静文本按钮，最新可更新行保留主按钮；默认显示 8 行 + 「显示全部（N）」虚线按钮。
  - 筛选器改为带计数的下划线页签（全部 / 当前系列 / 稳定版），与标签语义区分。
  - 次级功能收进一个「工具」手风琴卡片（插件对齐 / 安装前兼容性检查 / 快照与回滚 / 升级历史 / 兼容性垫片 / 运行诊断），摘要行显示关键状态（上次对齐、结果、数量与生效垫片数），展开后渐显。
- **动效**
  - 面板入场逐块上浮淡入、手风琴展开渐显 + 箭头旋转、按钮按压缩放与主按钮悬停光晕、进度条宽度平滑过渡与对齐阶段流光、发现新版本时的脉冲圆点、标签/行悬停过渡；`prefers-reduced-motion` 下全部关闭。
- **实时更新条**
  - 升级进度卡：四阶段步骤（安装核心 → 应用垫片 → 对齐插件 → 重启生效）+ 实时进度条 + 每秒刷新的已用时；升级中每 1 秒轮询状态、空闲每 6 秒轻量轮询，终态后自动刷新版本、状态与历史。
  - 更新可用性实时化：每 60 秒后台刷新一次 releases（跳过隐藏页），页面重新可见时立即刷新状态与 releases；「检查更新」仍可手动强制刷新。
- **设计能力在界面中体现**
  - 新增「安装前兼容性检查」工具：页面打开时自动用 latest 为目标执行一次检查，展示「比较目标版本 @deepseek-ai/dsh-settings 导出与已装插件具名导入」的说明、目标版本输入与快捷选择、通过/风险结果与缺失导出清单；跨次版本安装确认时仍会显示同一预检结果。
  - 「兼容性垫片」说明改为可逆垫片语义，摘要行显示已生效数量，展开可启用 / 停用并还原框架文件。
  - 底部能力脚注：「引擎：升级 / 恢复 / 重启仅 Windows 可用；版本查看与更新检查各平台通用。」
- 测试：新增 CompatTool / LiveStatusCard 用例并更新既有断言，共 **65 例**全绿。

## 0.7.0 (2026-12-21)

> 感谢 [@Aurelucien](https://github.com/Aurelucien) 的 [PR #2](https://github.com/shangdi178/dsh-versions/pull/2)
> —— Windows 官方桌面版版本管理。本版本合入该贡献，并在其上继续修复插件对齐与重做界面。

- **Windows 官方桌面版支持（PR #2，@Aurelucien）**
  - 桌面 Host（Electron）走 DeepSeek 官方签名安装包切换版本：校验 Authenticode / 发布者 / 确切版本，
    等待完全退出后备份安装目录、DSH Home 与桌面用户数据，再调用官方安装器并核对磁盘核心版本。
  - 支持升级 / 降级 / 重装、离线回滚（`%LOCALAPPDATA%\dsh-versions\desktop\installers` 缓存安装包并重启验签）、
    整个桌面应用重启；安装失败时检查原版本并按需用已验签的旧版安装器恢复。
  - 新增 `POST /dsh-versions/diagnostics` 运行诊断（插件 / Host / 资源目录 / 系统 Node.js 与 npm 路径）。
  - 桌面版与 CLI 版能力隔离：桌面版隐藏插件对齐 / 垫片入口，改由官方安装器与「插件」页管理。
- **npm 全局版升级引擎（PR #2 修复与加固）**
  - 修复升级脚本未给 `npm-cli.js` 路径加引号导致 `C:\Program Files\...` 被截断为 `C:\Program`、
    每次更新都报 `Cannot find module` 并回滚的问题。
  - 安装前校验 npm 全局安装目标与当前运行的 dsh 目录一致，并用 `--prefix` 显式指定安装位置。
- **插件对齐可靠性修复**
  - 修复 `semver-range` 预发布上界判定：`^` / `~` / 通配范围的上界按 `<upper-0` 处理，
    `0.3.0-rc.x` 不再被误判为满足 `^0.2.x`（此前因此错选 `dsh-ops@0.4.1`，安装被 dsh 拒绝）。
  - 忽略 registry 里的 `stub` 占位包（如 `dsh-ops@0.0.0-stage`），不再把它当成可用候选版本。
- **界面重做（UI）**
  - 概览卡：当前版本大号显示 + 更新状态芯片（已是最新 / 发现新版本 / 高于 latest）+ 渠道芯片 +
    latest / 当前版本 / 稳定版数量瓦片 + 一键「更新到 x.y.z」（复用二次确认与兼容性检查）。
  - npm 版本列表：新增「全部 / 当前系列 / 稳定版」筛选、默认 12 行折叠（可展开/收起）、
    「检查更新」强制刷新（绕过 10 分钟缓存）、检查时间、当前行高亮、「最新」芯片与「更新/安装/重装」按钮区分。
  - 插件对齐：自动预载 `/state` 中上次对齐报告，目标版本默认跟随 latest 并提供 latest / next / alpha / 当前
    快捷芯片，显示「待升级 / 无法对齐」汇总与失败详情，执行成功后自动刷新状态。
  - 升级状态横幅：增加阶段芯片（准备中 / 安装中 / 对齐插件 / 重启中 …）与成功/失败配色。
  - 「运行诊断」改为结构化卡片（插件、运行环境、dsh 核心、npm、系统 Node.js、快照目录），
    原始 JSON 折叠 + 一键复制。
  - 统一卡片 / 主按钮 / 幽灵按钮 / 焦点可见样式，小屏适配（概览两列在窄屏折叠为单列）。
- **接口与能力**
  - `GET /dsh-versions/releases` 新增 `latest` / `updateAvailable` / `aheadOfLatest`，支持 `?refresh=1` 强制刷新。
  - `GET /dsh-versions/state` 新增 `pluginVersion`。
- 测试：新增 `test/releases.test.js`（2 例）与 `test/client.test.js`（8 例：词典对齐、注册、初始渲染、
  一键更新、版本筛选、对齐报告、诊断卡），共 **63 例**全绿。

## 0.6.0 (2026-12-03)

- **dsh 升级后自动对齐第三方插件**（升级脚本内新增 `aligning` 阶段，位于垫片应用之后、重启之前）：
  - 只对**确实不兼容**目标 dsh 的插件动手；已兼容的一律保持原版本，避免一次升级把整个生态拖到最新版。
  - 两道兼容闸门：声明约束（`peerDependencies` 中的 `@deepseek-ai/dsh*` 与 `engines.dsh`）+ 导入面检查
    （插件是否静态导入了目标 dsh 子包中已删除的 exports 子路径，如 rc.1 之后被删掉的 `dsh-subagent/internal`）。
  - 通过 registry packument 挑选同时满足两道闸门的版本，按原 spec 风格（`^` / `~` / 精确）写回
    `pnpm-workspace.yaml` 的 `overrides` 与 profile 的 `package.json`；安装失败自动还原文件并重装。
  - 对齐由独立 CLI（`lib/plugin-align-cli.js`）执行，带 20 分钟超时与进程树终止；对齐失败/超时**不阻塞** dsh 主程序升级。
  - 新增 `GET /dsh-versions/plugin-align?target=`（预览）与 `POST /dsh-versions/plugin-align`（body `{target, apply}`）；
    `/state` 返回最近一次对齐报告；设置面板「版本管理」新增「插件对齐」卡片（预览表格 + 二次确认执行）。
- **零依赖 semver 子集**（`lib/semver-range.js`）：`=`/`^`/`~`/比较符/通配/空格 AND/`||` OR/省略段写法；
  无法解析时保守判不兼容，不让格式奇怪的版本号误放行。
- **修复导入面误报**：只扫描真实的模块说明符位置（from/import()/require()/import 'x'），
  不再把插件里作为普通常量字符串出现的 `@deepseek-ai/dsh-*/子路径` 当成导入。
  此前这会把 `dsh-client-auto-continue@0.22.0` 误判为断裂并建议降到 `0.15.0`。
- **修复 registry tarball URL**：无 scope 的插件包此前拼成 `/-/undefined-1.0.0.tgz`；现在按包名最后一段拼接。
- 测试：新增 `test/semver-range.test.js`（8 例）与 `test/plugin-align.test.js`（10 例），
  `test/ps-parse.test.js` 改用 PowerShell AST 从 stdin 解析（规避安全软件对新写 `.ps1` 的拦截）；
  共 51 例全绿。

## 0.5.2 (2026-11-09)

- **P0 升级/回滚/重启可靠性**
  - 修复重启脚本的重复语句与多余大括号（PowerShell 语法错误会直接导致“重启按钮无反应”）。
  - PowerShell 字符串/参数转义改为按 PS 规则处理 `$`、反引号与含空格路径（不再套用 JSON 转义）。
  - 快照恢复改为“暂存副本 + 校验 + 旧目录让开 + 整目录换入”；无法安全替换时放弃恢复并保留原安装，
    绝不把快照直接盖到现目录上生成新旧混合版本。
  - 升级安装改用 `Start-Process` 参数数组（去掉 cmd 批处理），超时按 PID 结束进程树，避免 npm 残留进程
    与新升级任务并发写同一目录。
  - 安装成功但新版本无法重新上线时，自动回滚并尝试拉起旧版本；回滚前先暂存并校验，失败时保留原目录。
  - 停服/探活前校验监听进程确实是 dsh；端口取自实际监听端口，避免误杀占用同一端口的其他程序。
- **P1 兼容性与易用性**
  - 修复版本离开 0.1.2 系列后已启用的兼容垫片未自动卸载的问题；版本不适用时也不会再向新版本重新打补丁。
  - 升级失败信息区分 `[下载失败]` / `[安装失败]` / `[启动失败]` / `[恢复失败]`。
  - 升级/重启脚本改存插件数据目录 `<DSH_HOME>/dsh-versions/tmp`，不再依赖系统 TEMP。
- 测试：新增重启脚本、垫片卸载、快照恢复与 PowerShell AST 语法校验；`npm test` 补跑此前遗漏的 snapshot 测试。

## 0.4.0 (2026-09-02)

- **快照秒级回滚（全新）**：每次升级前自动为当前版本做**本地快照**（`~/.dsh/dsh-versions/snapshots/<版本>/`），
  回滚 = 本地复制（免 npm、免网络、通常数秒），可回滚到任意历史版本，不再只依赖「上一版本」的 robocopy 备份。
  - 快照目录带 `meta.json` 校验，残缺/损坏快照绝不覆盖可用安装；创建走「临时目录 + rename」避免崩溃残留。
  - 回滚先「改名旧目录让开」再复制，失败自动还原原目录，保持机器继续运行原有代码。
  - 按配置数量自动修剪（默认保留 5 个）；损坏快照优先清除。
- **回滚与升级互斥**：升级进行中禁止恢复（409）。
- **新接口**：`GET /dsh-versions/snapshots`（快照清单 + 忙态）、`POST /dsh-versions/restore`（从快照恢复；引擎平台自动重启，其余平台提示手动重启）。
- **UI**：设置面板「版本管理」新增「快照与回滚」卡片（列表 + 二次确认回滚）。
- 借鉴说明：机制思路参考 SuCriss/dsh-version-update（Apache-2.0），**代码为本项目原创 MIT 实现**；详见 `STUDY.md`。
- 测试：新增 `test/snapshot.test.js`（7 用例），共 19 用例全绿。

## 0.3.0 (unreleased)

- **架构调整：独立设置分区**：UI 从「插件」设置分区内的子标签（`settings.plugins.tab`）
  提升为与 General / Plugins / Models **同级的独立设置分区**（`settings.section`，
  导航名「版本管理」）。dsh 主程序版本管理不再嵌套在插件页里，职责更清晰。
- **去重：移除其它插件的 npm 更新检查**：删除 `/dsh-versions/updates` 端点及
  「其他插件版本速览 / 检查插件更新」界面块——它只读提示可更新却无法操作其它插件，
  与 dsh 版本管理定位重叠。`/state` 精简为框架版本 + 平台/引擎支持状态。
  其它插件的安装/更新仍由 `dsh plugin` 负责，本插件只专注 dsh 主程序版本。
- 重构服务端：移除已装插件清单（`listPackages`/`pkgMeta`）相关死代码。

## 0.2.1 (2026-09-02)

- **平台防护**：升级/重启引擎仅 Windows 可用（依赖 robocopy / schtasks / Windows PowerShell 5.1）；
  非 Windows 时 `/state` 返回 `engineSupported: false`，UI 禁用升级/重装/恢复/重启按钮并提示，
  服务端 `/upgrade`、`/relaunch` 拒绝并返回 501；版本查看与更新检查在所有平台可用。
- **修复**：插件启动时清除上次运行残留的 terminal `failed` 状态（此前 `failed` 被标记为终态
  永不过期，UI 会一直显示旧「拉起失败」提示）。
- **文档**：README 安装节改为三种真实可用的方式（npm 发布 / git clone / 离线 tarball），
  标注平台限制。

## 0.2.0 (2026-09-01)

- 升级引擎三处致命 bug 修复：
  - `$cmdLines` 用括号包裹 registry 拼接（PS 数组字面量 + 拼接被拆行 → cmd 退出码 9009）
  - 端口工具加 `netstat` 回退 + HTTP 就绪探测（`Get-NetTCPConnection` 看不到高完整性监听者 → 假拉起失败）
  - 重启脚本 `Start-Process` 补 `-WorkingDirectory` 与标准输出/错误重定向
- 升级/重启脚本生成器以 `__builders` 导出，新增脚本回归测试（registry 同行、端口工具、重定向）。

## 0.1.0 (2026-08-30)

- 最简 dsh 版本管理：dsh 主程序 + 全部已装插件版本总览、一键 npm 更新检查、
  dsh 全部已发布版本列表（dist-tags 渠道）、在线升级/降级/重装（备份 + 失败自动回滚）、
  升级历史、手动重启服务。
