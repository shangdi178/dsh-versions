# dsh-versions

DeepSeek Harness（dsh）主程序版本管理插件：在 **设置 → 版本管理**（与
General / Plugins / Models 同级的独立分区）里，查看 dsh 主程序版本，一键检查 npm 更新，
并支持**在线升级 dsh 主程序**（升级/降级/重装、备份回滚、升级历史、手动重启服务）以及
**升级后自动对齐第三方插件**（把因 dsh 版本变化而断裂的插件换到兼容版本）。

Windows 官方 x64 桌面版通过官方签名安装包切换版本。Windows npm 全局安装版通过
`npm install -g @deepseek-ai/dsh@<版本>` 切换，备份回滚点完整复制框架目录。
版本管理服务仅限本机访问。

```
设置 → 版本管理

┌──────────────────────────────────────────────────────────────┐
│ dsh-versions 0.9.1 · 配置 web · 仅限本机访问 [检查更新][重启服务]│
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ DSH 主程序                                  latest · …   │ │
│ │ 0.3.0-rc.4  ● 已是最新版本                              │ │
│ │ [latest 0.3.0-rc.4 ✓] [next 0.3.0-rc.4 ✓] [alpha …]     │ │
│ └──────────────────────────────────────────────────────────┘ │
│ npm 版本列表  55 个版本                     检查于 2026-12-21 16:13 │
│  全部 55   当前系列 5   稳定版 0                             │
│ ┌ 升级进度 ────────────────────────────────────────────────┐ │
│ │ ⏳ 安装中 安装 dsh …（已等待 120 秒）            已用时 2:05 │ │
│ │ ▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░                        │ │
│ │ ● 安装核心   ○ 应用垫片   ○ 对齐插件   ○ 重启生效        │ │
│ └──────────────────────────────────────────────────────────┘ │
│ 版本                发布时间           操作                  │
│ 0.3.0-rc.4 当前    2026-12-17 20:17   重装                  │
│ 0.3.0-rc.3         2026-12-16 16:47   安装                  │
│ …                                                   [显示全部] │
│ ▸ 兼容修复队列  [空闲]                                       │
│ ▸ 高级工具   诊断与手动维护（通常自动处理）                  │
│   （插件对齐 / 兼容性预检 / 快照与回滚 / 历史 / 垫片 / 诊断）│
│ 引擎：升级 / 恢复 / 重启仅 Windows 可用；版本查看与更新检查各平台通用。│
└──────────────────────────────────────────────────────────────┘
```

## 功能

- **版本总览**：概览卡展示当前 dsh 版本、渠道（`latest` / `next` / `alpha`）、更新状态芯片
  （已是最新 / 发现新版本 / 高于 latest）、稳定版数量，并提供一键「更新到 x.y.z」
- **一键检查更新**：查询 dsh 主程序在 npm registry 上的最新版本（10 分钟缓存；面板「检查更新」可 `?refresh=1` 强制刷新）
- **npm 版本列表**：dsh 已发布版本与渠道，支持「全部 / 当前系列 / 稳定版」筛选与折叠；桌面版会寻找同版本的官方 Windows 安装包
- **Windows 桌面版**：官方安装包切换、离线安装包恢复、整个桌面应用重启，见下节
- **运行诊断**：结构化展示插件、运行环境、dsh 核心、npm、系统 Node.js 与快照目录，原始 JSON 可一键复制
- **实时升级进度**：四阶段步骤（安装核心 → 应用垫片 → 对齐插件 → 重启生效）+ 进度条 + 已用时，
  升级中每秒轮询；更新可用性每 60 秒后台刷新并可手动强制刷新
- **安装前兼容性检查**：跨次版本安装前比对目标版本 `@deepseek-ai/dsh-settings` 的导出与已装插件具名导入，
  标出升级后将无法加载的插件；可逆兼容垫片把被移除的旧 API 移植回框架文件，可随时启用 / 停用还原
- **Agent 工具接口**（0.8.0）：让会话里的 agent 自己处理兼容问题 —— `dsh_versions_status` /
  `dsh_versions_compat_check` / `dsh_versions_align_plugins` / `dsh_versions_shims` /
  `dsh_versions_repair_queue` / `dsh_versions_history` / `dsh_versions_diagnostics`，见下节
- **兼容修复队列**（0.9.0）：类似 dsh-market 的 Agent 安全队列 —— 插件对齐 / exact-version 豁免 / 启用垫片等修复动作
  入队后，等所有运行中的 Agent 空闲并取得 `runMaintenance` 维护占用再串行执行，完成后释放；面板可查看、取消、重试

以下操作用于 npm 全局安装版。

- **升级引擎**：升级前自动做**本地版本快照** + 备份框架目录 → `npm install -g`
  （npmjs → npmmirror 双源，仍失败停服重试一轮）→ 以磁盘 package.json 版本为准校验
  → 失败先暂存校验再恢复备份（失败也保留原目录）→ 停服拉起新版本生效；新版本启动失败会自动回滚并拉起旧版本
- **失败可诊断**：升级状态区分 `[下载失败]` / `[安装失败]` / `[启动失败]` / `[恢复失败]`，并给出备份路径
- **快照秒级回滚**：每次升级前自动为当前版本存本地快照（`~/.dsh/dsh-versions/snapshots/`），
  可恢复仍保留在磁盘上的历史版本（免 npm、免网络；自动保留 5 个）
- **升级历史**：本地 `history.jsonl` 记录每次升级/回滚的 from/to/结果，可一键恢复到历史版本
- **升级后自动对齐插件**：升级脚本在应用垫片之后、拉起新版本之前执行插件对齐。两道闸门：
  插件声明的 dsh 版本区间（`@deepseek-ai/dsh*` peers / `engines.dsh`）与导入面（是否静态导入了
  目标 dsh 子包已删除的 exports 子路径，如 `dsh-subagent/internal`）。只换掉真正断裂的插件，
  从 registry 选同时满足两道闸门的候选版本，按原 spec 风格写回 `pnpm-workspace.yaml` 的
  `overrides` 与 profile 的 `package.json` 并调用 `dsh plugin install`；安装失败自动还原。
  对齐有 20 分钟超时，失败/超时不阻塞 dsh 主程序升级；也可在设置面板手动预览和执行
- **手动重启**：重启 dsh web 服务（schtasks 脱离服务进程树执行，日志写入 `~/.dsh/dsh-versions/`）

> 插件对齐只动**确实不兼容**目标 dsh 版本的插件；其它插件的安装/更新仍由 `dsh plugin` 负责。
> 快照/回滚机制的设计思路参考了 [SuCriss/dsh-version-update](https://github.com/SuCriss/dsh-version-update)
> （Apache-2.0），代码为本项目原创 MIT 实现，见 [STUDY.md](./STUDY.md)。

## 兼容修复队列（0.9.0 / 自动触发 0.9.1，agent-aware）

借鉴 dsh-market 的 Agent 安全队列 / drain 模型：修复动作需要改 profile / node_modules，不能在其他 Agent 回合中途执行。

1. **自动入队（0.9.1）**：`POST /plugin-align {apply:true}`、`dsh_versions_align_plugins {apply:true}` 以及升级脚本产出的
   对齐报告（含启动时读取的 `plugin-align.json`）若 `ok=false` → 自动入队 `align` 重试（10 分钟内已有失败不重复）；
   若已执行但仍有无法对齐插件 → 版本已知自动入队 `allow` 豁免（profile 已有该豁免则跳过），未知版本入队 `agent` 任务
   （带修复 prompt 留给 Agent 认领）。仅预演不会入队。
   也可由 agent / HTTP 手动调用 `dsh_versions_repair_queue` 入队 `shim` / `agent` 等。
   - `align` / `allow` / `shim` 由队列自动排空；
   - `agent` 任务不会被自动执行。Agent 用 `dsh_versions_repair_queue {action:"claim"}` 认领最早的一条（拿到 prompt），
     处理完用 `{action:"report", id, ok:true|false, note|error}` 汇报完成/失败。
2. 队列持久化在 `<DSH_HOME>/dsh-versions/repair-queue.json`，串行执行：
   - 有 Agent `status === "running"` → 任务停在 `waiting`（写明等待哪些 Agent）；
   - 全部空闲 → 对每个空闲 Agent 调 `runMaintenance()` 占住维护窗口再执行，完成后释放；空闲但正被其他维护任务占用的
     Agent 会被跳过并在任务说明/`repair-queue.log` 中标注，不阻塞队列；
   - 宿主没有 `agents` 服务时直接执行（fail open）；重启后 `running` 标记失败、`waiting` 重新排队。
3. 面板「工具 → 兼容修复队列」每 2.5 秒刷新：状态徽章（排队中 / 等待 Agent 空闲 / 执行中 / 完成 / 失败 / 已取消）、
   原因 / 说明 / 错误、尝试次数、取消 / 重试 / 清空已结束。

| 路由 | 说明 |
| --- | --- |
| `GET  /dsh-versions/repair-queue` | 队列快照：`busy`、`counts`、`runningAgents`、`tasks` |
| `POST /dsh-versions/repair-queue/enqueue` | `{kind:"align", target}` / `{kind:"allow", plugin, version, target}` / `{kind:"shim", shimId}` / `{kind:"agent", prompt, reason?, target?, plugin?}`；同参数活动任务去重 |
| `POST /dsh-versions/repair-queue/cancel` | `{id}`（排队/等待中可取消） |
| `POST /dsh-versions/repair-queue/retry` | `{id}`（失败或已取消可重试） |
| `POST /dsh-versions/repair-queue/clear` | 清空已结束任务 |

## Agent 工具接口（0.8.0）

插件通过 `ctx.tools.register` 向所有 dsh agent 会话注册 7 个全局工具（`dsh_versions_*`），让用户的 agent
在遇到插件不兼容、升级失败或垫片问题时可以自行查询与处理：

| 工具 | 作用 | 写操作？ |
| --- | --- | --- |
| `dsh_versions_status` | 版本 / 更新可用性 / 升级状态 / 上次对齐 / 垫片 / 豁免 / 快照与历史条数 / 引擎平台支持 | 只读 |
| `dsh_versions_compat_check` | 安装前兼容性预检：比对目标 `@deepseek-ai/dsh-settings` 导出与已装插件具名导入 | 只读 |
| `dsh_versions_align_plugins` | 插件对齐：默认 `apply=false` 预演；`apply=true` 才写回 profile 并安装（失败还原） | 需显式 `apply=true` |
| `dsh_versions_shims` | `list` / `apply` / `remove` 可逆兼容垫片（不适用版本只记为待命） | 可逆 |
| `dsh_versions_repair_queue` | 兼容修复队列：`list` / `enqueue`（align / allow / shim / agent）/ `claim` / `report` / `cancel` / `retry` / `clear` | 入队 / 认领 / 调度 |
| `dsh_versions_history` | 升级历史（`limit` 默认 10）+ 本地快照列表 | 只读 |
| `dsh_versions_diagnostics` | 插件 / 核心 / npm / 系统 Node.js / 快照目录诊断 | 只读 |

> 安全边界：升级、快照恢复、重启会重启宿主服务，**不**放进 agent 工具，仍由设置面板或 HTTP 接口显式触发，
> 避免 agent 在回合中途重启自身宿主。工具注册失败只写 `<DSH_HOME>/dsh-versions/agent-tools.log`，不影响其它功能。

## Windows 官方桌面版

用桌面应用菜单的 **管理 dsh 命令** 注册桌面版命令。完全退出应用后，用该命令向
`desktop` profile 添加插件，例如 `dsh plugin --profile desktop add C:\path\dsh-versions-0.9.1.tgz`。
已有插件时，先备份整个 Desktop profile，再在退出后使用桌面版的命令移除旧包并添加修复包。
也可用桌面版「插件」页添加本地 tarball。安装后重开桌面版。

1. 进入 **设置 → 版本管理**，选目标版本并确认。可点 **运行诊断**，检查当前插件、Host、资源目录与系统 Node.js/npm 的实际路径。
2. 等待退出提示，再用 **应用 → 退出** 完全退出。保持应用关闭，助手完成后会请求启动桌面版。关闭窗口可能会让应用继续在托盘运行。
3. 重开后核对「关于」和版本管理里的版本，打开原会话和插件列表。升级、降级和重装使用同一流程。
4. 需要离线恢复时，在 **已缓存的桌面安装包** 选择版本。恢复前会重新验证目标和当前版安装包的签名。旧版插件留下的核心 npm 快照只适用于原 CLI 安装。

切换使用 `download.deepseek.com` 的版本化 Windows x64 安装器，先查 stable，未发布时再查 develop。Windows 任务计划程序以当前用户启动助手，助手校验 Authenticode、DeepSeek 发布者和确切版本。等待应用退出后，助手在 `%LOCALAPPDATA%\dsh-versions\desktop\backup-*` 保存安装目录、DSH Home 和桌面用户数据，再调用官方安装器。安装器处理正在运行的实例、目录占用以及目录替换。助手校验磁盘上的核心包版本，再请求重开桌面版。首次启动结果可在桌面窗口验证。

下载、签名或备份失败时，助手在替换前退出。安装失败时，助手检查原版本并在需要时调用已验签的旧版安装器。若应用仍未启动，查看 `%LOCALAPPDATA%\dsh-versions\desktop\status.json` 和相邻的备份，完全退出桌面版后用 `installers` 下的原版签名安装器恢复到原路径。若需恢复用户数据，先关闭桌面版，把现有数据目录移到另一个名字，再把对应备份目录复制回原位置。`dsh-home` 对应启动使用的 `DSH_HOME`（默认 `%USERPROFILE%\.dsh`），`desktop-user-data` 对应 `%APPDATA%\@deepseek-ai\dsh-desktop`。应用重新启动并核对数据后，再清理不再需要的旧备份。

## npm 全局版安装

需要 dsh ≥ 0.1.0（`dsh plugin` 命令自 0.1.x 提供）。三种方式任选其一：

```sh
# 方式一：npm 包（发布后，推荐）
dsh plugin --profile web add dsh-versions

# 方式二：从源码目录（未发布 / 自编译时）
git clone https://github.com/shangdi178/dsh-versions
dsh plugin --profile web add ./dsh-versions

# 方式三：离线 tarball
npm pack                       # 在 dsh-versions 仓库根目录执行
dsh plugin --profile web add ./dsh-versions-0.9.1.tgz
```

装完重启 dsh web，进 **设置 → 版本管理**。

> 维护者发布到 npm / GitHub 的完整清单见 [PUBLISH.md](./PUBLISH.md)。

> **平台限制**：**版本查看 / 更新检查在所有平台可用**；但**升级 / 重装 / 恢复 / 手动重启**引擎
> 依赖 Windows 工具（`robocopy` / `schtasks` / Windows PowerShell 5.1），仅在 Windows 上提供——
> 其他平台对应按钮会禁用并提示原因（服务端同样拒绝并返回 501）。
> 非 Windows 用户如需升级 dsh，请手动执行 `npm install -g @deepseek-ai/dsh@<版本>`。

## HTTP 接口（环回，仅限本机访问）

| 路由 | 说明 |
| --- | --- |
| `GET  /dsh-versions/state` | dsh 主程序版本 + 插件版本 + 平台/引擎/桌面支持状态 |
| `GET  /dsh-versions/releases` | dsh 全部已发布版本 + 渠道（dist-tags + 发布时间）+ `latest` / `updateAvailable` / `aheadOfLatest`；`?refresh=1` 跳过缓存 |
| `GET  /dsh-versions/upgrade-status` | 当前升级任务状态（文件态，可断连恢复） |
| `GET  /dsh-versions/history` | 本地升级历史 |
| `GET  /dsh-versions/snapshots` | 本地版本快照清单（usable/at + 是否忙态） |
| `GET  /dsh-versions/plugin-align?target=<v>` | 预览插件对齐计划（哪些插件需换版本 / 被阻断） |
| `POST /dsh-versions/plugin-align` | 执行插件对齐，body `{target, apply: true}`；升级中拒绝（409） |
| `POST /dsh-versions/upgrade` | 安装指定版本（升级/降级/重装，升级前自动快照 + 失败自动回滚），body `{target}` |
| `POST /dsh-versions/restore` | 从快照恢复指定版本（免 npm/网络；升级中拒绝），body `{version}` |
| `POST /dsh-versions/relaunch` | 重启 dsh web 服务，或准备重启桌面应用 |
| `POST /dsh-versions/diagnostics` | 读取 Host、框架和插件路径，并尝试执行系统 Node.js 与 npm 的版本查询 |

写接口带跨站防护：环回地址 + Host 白名单 + Origin / Sec-Fetch-Site 校验。

## 开发

零依赖、零构建：`lib/` 即产物，直接可跑。

```sh
npm test        # 82 例：版本比较 + 升级/重启脚本生成回归 + 快照回滚 + 插件对齐 + 更新状态 + 客户端词典/组件 + agent 工具 + 修复队列
```

- 服务端（`lib/index.js`）：cordis 插件，`inject: ['webServer', 'loader']`，
  经 `ctx.webServer.register` 挂载环回路由；升级/重启脚本生成器
  `buildUpgradeScript` / `buildRelaunchScript` 以 `__builders` 导出供单测断言
  （已覆盖 PS 数组字面量拼接拆行、监听进程可见性、输出重定向等历史回归）
- 快照模块（`lib/snapshot.js`）：升级前自动建版本键控本地快照、校验、秒级恢复、修剪；
  纯 `node:fs` 同步实现，可独立测试
- 客户端（`lib/client.js`）：`__ModuleLoader__` 包装，`ctx.slots.inject("settings.section", …)`
  注册与 General / Plugins / Models 同级的「版本管理」独立设置分区，
  中英双语词典经 `ctx.locale.register` 注册
- 升级引擎产物：`~/.dsh/dsh-versions/`（状态、日志、备份、快照、历史）
- agent 工具（`lib/agent-tools.js`）：`buildAgentTools(deps)` 生成 `dsh_versions_*` 工具定义，
  `apply(ctx)` 里经 `ctx.tools.register` 注册；测试用假 deps 直接验证各工具输出

## 贡献者

- **[@Aurelucien](https://github.com/Aurelucien)** — [PR #2](https://github.com/shangdi178/dsh-versions/pull/2)：
  Windows 官方桌面版版本管理（签名安装包切换 / 离线回滚 / 桌面助手）、运行诊断、
  npm 全局目标校验与 `--prefix`、`npm-cli.js` 路径引号修复（合入 0.7.0）。
- **[SuCriss/dsh-version-update](https://github.com/SuCriss/dsh-version-update)** — 快照/回滚机制的设计思路参考
  （Apache-2.0；本项目代码为原创 MIT 实现，见 [STUDY.md](./STUDY.md)）。

## License

[MIT](./LICENSE)
