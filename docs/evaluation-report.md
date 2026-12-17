# `dsh-power-ui` 项目评估分析报告（流光与动效 & 侧栏与布局专项）

> **插件命名**：`dsh-power-ui`（DeepSeek Harness 插件包与 Cordis 条目 ID）  
> **目标形态**：DeepSeek Harness (`DSH`) 插件（仅复刻 `agy-powertools` 的「**流光与动效 (`beams-effects`)**」与「**侧栏与布局 (`beams-sidebar`)**」两大核心模块及 DSH 原生风格设置页）  
> **参考项目**：`reference/agy-powertools`（v2.20.7，MIT，Antigravity 增强插件，Git 忽略且不提交）  
> **目标平台实测版本（历史评估时点）**：`deepseek-harness-pre` v0.3.0-rc.2（Node `24.22.3`，pnpm `11.28.5`，基于 `@deepseek-ai/cordis` 双半边插件体系）
> **配套规范文档**：[AGENTS.md](../AGENTS.md) · [DSH 插件开发规范](dsh-plugin-spec.md) · [代码编写规范](coding-standards.md)

> **文档状态（2026-12-17）**：本报告是 `0.3.0-rc.2` 时点的历史评估基线，不含后来接入的 Codex Effort Slider，也不代表后续的设置收缩（已删除 `language`、标题仅 `MM-DD`）与 rc.3 锚点修复。当前口径见 [rc3-feature-audit.md](rc3-feature-audit.md) 与 [development-plan.md](development-plan.md) §9。

---

## 1. 评估范围与需求边界

根据项目范围约束，本项目**不做多账号切换，也不迁移统计面板、外部子智能体、文档/HTML 预览、AI 翻译/润色、代理与同步等其余模块**；严格聚焦 **`reference/agy-powertools` 中「流光与动效 (`beams-effects`)」与「侧栏与布局 (`beams-sidebar`)」两大模块**，以及严格遵循 DSH 插件规范所需的原生风格设置页（`settings.section` + `settings.section.icon`）、轻量配置持久化、中英双语包及插件详情展示资源。

### 1.1 参考模块精确配置清点

在 `reference/agy-powertools/lib/native-panels.js` 中，`category: 'beams'` 包含两个子分区、13 个设置项群组（对应 `lib/settings.mjs` 与两段 `resetKeys` 中共 **24 个配置键**）：

| 子分区 | 配置键 | 类型/可选范围 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **流光与动效**<br>(`beams-effects`) | `animationFps` | `15 \| 24 \| 30 \| 45 \| 60 \| 0` | `0`（跟随屏幕） | 全局状态动效与流光帧率上限 |
| ^ | `composerWorkingBeam` | `boolean` | `false` | AI 工作时输入框边框流光 |
| ^ | `composerWorkingBeamPalette` | `'gemini' \| 'aurora' \| 'colorful' \| 'neon' \| 'accent' \| 'quota'` | `'gemini'` | 输入框流光配色方案 |
| ^ | `composerWorkingBeamSpeed` | `25..200` (整数%) | `100` | 输入框流光旋转速度 |
| ^ | `composerWorkingBeamThickness` | `25..200` (整数%) | `100` | 输入框流光粗细与光晕幅度 |
| ^ | `composerQuotaHalo` ⚠️ | `boolean` | `false` | 输入框外框剩余额度光环（含配额依赖，见下文边界说明） |
| ^ | `composerQuotaHaloWindow` ⚠️ | `'auto' \| 'weekly' \| '5h'` | `'auto'` | 追踪 5 小时或周限额窗口 |
| ^ | `composerQuotaHaloTone` ⚠️ | `'semantic' \| 'monochrome'` | `'semantic'` | 语义彩色（青绿/琥珀/红）或静谧单色 |
| ^ | `sidebarRunningBeam` | `boolean` | `false` | 侧栏运行中会话流光边框 |
| ^ | `sidebarRunningBeamStyle` | `'sweep' \| 'pulse-inner' \| 'pulse-outside'` | `'sweep'` | 侧栏流光样式（扫光/内脉冲/外脉冲） |
| ^ | `sidebarRunningBeamPalette` | `'sync' \| 'gemini' \| 'aurora' \| 'colorful' \| 'neon' \| 'accent'` | `'sync'` | 侧栏流光配色（默认同步输入框配色；含 `'quota'` 扩展兼容逻辑） |
| ^ | `sidebarRunningBeamSpeed` | `25..200` (整数%) | `100` | 侧栏流光与脉冲速度 |
| ^ | `sidebarHideNativeSpinner` | `boolean` | `true` | 侧栏流光开启时隐藏原生加载旋转指示器 |
| **侧栏与布局**<br>(`beams-sidebar`) | `sidebarTitleContext` | `boolean` | `false` | 侧栏会话标题前显示 `MM-DD` 创建日期（历史评估；2026-12-17 已改为仅显示 `MM-DD`，不再附带项目名） |
| ^ | `sidebarRunningGroup` | `boolean` | `false` | 侧栏顶部“进行中会话监控分组” |
| ^ | `sidebarRunningGroupKeepUnread` | `boolean` | `false` | 在顶部分组保留未读完成/手动标未读的会话 |
| ^ | `sidebarRunningGroupKeepRead` | `boolean` | `false` | 在顶部分组保留已查看会话（支持逐条移除与清空已读） |
| ^ | `sidebarProjectLimit` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 10 \| -1` | `0`（原生默认） | 控制侧栏每个项目默认展示的会话数 |
| ^ | `taskbarBadge` | `boolean` | `true` | 后台会话完成时在窗口标题/任务栏显示 `(N)` 未读数 |
| ^ | `keepTurnOutline` | `boolean` | `true` | 在窄宽度下依然保持右侧/侧边轮次跳转目录可见 |
| ^ | `keepOverviewOpen` | `boolean` | `true` | 切换会话时保持右侧概览面板开启状态 |
| ^ | `pinOverview` | `boolean` | `false` | 窄窗口时强制右侧概览保持侧停不自动退化为悬浮/隐藏 |
| ^ | `composerGitBar` | `boolean` | `false` | 输入框上方显示工作树与 Git 分支胶囊，点击可查看目录及切分支 |
| ^ | `composerHideVoiceButton` | `boolean` | `false` | 隐藏输入框空闲状态下的语音模式触发按钮 |

> **⚠️ 范围排除与配额依赖特别说明**：
> 1. `composerQuotaHalo`、`composerQuotaHaloWindow`、`composerQuotaHaloTone` 以及流光配色中的 `'quota'` 选项在原版中通过 `resolveComposerQuota()` 读取 Antigravity 的 `5h / weekly` 限额桶 (`currentQuota()?.response?.groups`)。
> 2. **DSH 原生架构差异**：已核查 `@deepseek-ai/dsh-deepseek-account` 与 `@deepseek-ai/dsh-client-ui-chat/src/client/chat/QuotaNoticeHost.tsx`，DSH 使用 DeepSeek 平台账号与按量计费/配额错误提醒机制，**不存在 Antigravity 的 `5h / weekly` 桶式配额结构**；且本次明确**不做多账号切换模块**。
> 3. **处理建议**：首期交付中，不伪造虚假 `5h/weekly` 配额百分比，建议**对 `composerQuotaHalo`（含其 `Window`/`Tone` 共 3 个配置键）与 `'quota'` 配色项做“优雅收敛/默认隐藏或预留通用预算数据源扩展接口 (`BudgetProvider`)”**；待后续若有 DeepSeek 平台钱包余额/日消费阈值接口时，即可直接复用同一 SVG 光环渲染组件开启“预算光环”。扣除这组强依赖账号配额的设置后，其余全部 **12 项设置群组（21 个核心配置键，含设置面板双向实时流光预览）均可在 DSH 中高保真 1:1 复刻**。

---

## 2. 参考项目模块技术拆解 (`reference/agy-powertools`)

尽管 `agy-powertools` 整体包含大量重型能力，但「动效与侧栏」模块本身非常内聚，主要分布在以下 6 个源码文件中：

1. **`lib/native-motion.mjs`（172 行）**：
   - `createMotionController(document, window, platform)`：通过统一时钟收敛动画渲染频率，支持 `[15, 24, 30, 45, 60, 0]` 档位；在页面隐藏 (`document.hidden`) 时自动挂起循环；暴露 `motion.requestFrame()` 给 WebGL/JS 帧动画使用，同时支持对注册的 CSS 关键帧动画按目标 FPS 计算并写入降频延迟/时长。
2. **`lib/native-ui.js` 中的流光、布局与 Git 胶囊**：
   - **WebGL SDF 流光渲染器 (`ComposerWorkingBeam`)**：使用内置顶点与片元着色器 (`BEAM_VERT_SRC` / `BEAM_FRAG_SRC`) 编写圆角矩形有向距离场 (`sdRoundedBox`)，支持 2~6 个色标的连续环绕插值、边框粗细 (`0.25..2.0`) 与旋转速度调节、平滑淡入淡出 (`st.fade`)；附带完善的资源防泄漏保护：
     - `ResizeObserver` 追踪 `.surface-composer-card` 宽高与 `borderRadius`；
     - `IntersectionObserver` 在输入框移出视口时自动停帧；
     - `window` `blur` 失焦时自动降频至 20fps，`visibilitychange` 隐藏即停；
     - WebGL 上下文丢失 (`webglcontextlost`) 或创建失败时无缝回退至 **SVG `<path pathLength="100" strokeDasharray="32 68">` + CSS 动画**。
   - **工作树/Git 分支胶囊 (`ComposerGitPill` / `ComposerGitBranchPopover`)**：结合 `lib/git-context.mjs`（`DEFAULT_GIT_CACHE_TTL_MS = 12_000`，检测当前仓库分支、Detached HEAD / 操作状态如 `rebase`/`merge`/`cherry-pick`/`revert`/`bisect`、Git Worktree 路径与占用提示），提供多目录展示、一键打开本地目录及热切换分支。
   - **布局与标题增强**：`followOverview` / `syncOverviewPin`（跨会话维持并强行钉住宽/窄窗口下的右概览面板）；`syncNativeOutlineTips` + `MutationObserver`/`ResizeObserver` + `[data-agy-keep-outline]`（确保轮次目录在窄容器不消失）；`syncTaskbarBadge`（`titleSyncing` 守卫 + `MutationObserver` on `<title>` 维持 `(N) ` 未读前缀）；`[data-agy-hide-voice]` CSS 选择器隐藏空闲语音按钮。
3. **`lib/native-sidebar-monitor.js`（3,199 行）**：
   - **侧栏监控分组 (`RunningGroup`)**：位于侧栏列表顶部、空闲时返回 `null` 彻底零占位；聚合“运行中 / 待确认 (`waiting`) / 子任务 (`activeSubagents`) / 后台未读完成 (`unread`) / 已查看暂留 (`read`)”会话；提供可折叠计数头、清空已读按钮、单行 `×` 移除、鼠标滞留防误消 (`pointerInGroup` 保护)、可记忆高度的底部分隔拖拽条（支持双击复位及键盘 `ArrowUp`/`ArrowDown`/`Home`/`0` 微调），以及 400ms 防抖悬停摘要浮卡。
   - **侧栏运行流光 (`mountBeam` + CSS)**：通过 CSS `@property` 角度/渐进变量（`sweep`、`pulse-inner`、`pulse-outside`）与 `--agy-sb-beam-speed` 控制行边框动画；遇到 `waiting`（等待审批/用户确认）状态时自动切换琥珀警示色；启用 `sidebarHideNativeSpinner` 时通过 `findNativeSpinners` 隐藏原生加载小点以免视觉重叠。
   - **标题日期前缀 (`syncTitlePrefixes`)**：通过计算 `MM-DD` 日期并写入元素 `data-*` 属性，再经 CSS `::before` 伪元素渲染前置标签，彻底不污染宿主持久化会话标题。
4. **`lib/native-client.js` 中的 `setSidebarProjectLimit`**：
   - 由于 Antigravity 硬编码每个项目默认只显示 6 条会话，参考项目不得不使用 `writeNativeHook` 劫持/包装其前端内部的 `sidebarItems` 函数来实现 `1..10` 与 `-1`（全部展开）。
5. **`lib/native-panels.js`（`beams-effects` & `beams-sidebar`）**：
   - 提供完整的设置 UI 控件、关键词中英检索、`beams-effects` / `beams-sidebar` 各自独立的「恢复默认 (`resetKeys`)」按钮，以及开启设置页时可直接点亮输入框和侧栏流光的**实时预览 (`beamPreview` / `sidebarBeamPreview`)**开关。

---

## 3. 目标平台 DSH (`0.3.0-rc.2`) 插件生态与原生基线对比

通过检查本机 DSH `0.3.0-rc.2` 的 `resources/app.asar` 源码及已安装真实插件（`dsh-codex-effort-slider`、`billion-context`），得出以下关键架构事实：

| 对比维度 | Antigravity (`agy-powertools`) | DeepSeek Harness (`DSH 0.3.0-rc.2`) | 对本模块开发的影响 |
| :--- | :--- | :--- | :--- |
| **扩展机制** | 无官方插件系统；需修改宿主安装目录 `patch/inject` 或 CDP 注入打包后的 JS | 原生 `@deepseek-ai/cordis` 插件系统：`package.json` 声明 `engines.dsh`、`dsh.bundle.patch` + `dsh.client`，`window.__ModuleLoader__.load` 加载并配齐 `locale/*.json`、`icon.svg`、`docs/DETAIL*.md` | **无需修改任何 DSH 安装包文件**，完全以标准 DSH 插件规范形态安装，支持 Electron Desktop 与 Web 模式，并通过 `settings.section` 自动融入原生设置中心与插件详情页 |
| **宿主与前端通信** | Electron `postMessage` / Patch WebSocket / 独立本地 HTTP 端口 | `ctx.inject(['webServer'], ...)` 注册 `/__pui/*` 路由 + `webserver/index-inject` 注入首屏配置；Electron 通过 Fetch IPC 桥透明转发相对路径请求 | 可复用 DSH `webServer` 暴露配置读写与 Git 命令接口，同时严格遵守“不在顶层 `inject` 声明可选服务”的防阻塞纪律 |
| **运行状态与未读数据源** | 逆向 Hook Redux `trajectorySummaries` 与 React Fiber，结构脆弱 | `@deepseek-ai/dsh-client-ui-session-status` 原生提供 `UiSessionStatus` (`useSessionStatus`)，直接输出 `{ running, pendingInteraction, completionUnread, completionFailed }` | **极大简化且高度稳定**：`RunningGroup`、侧栏流光、待确认高亮、任务栏未读数均可直接消费官方状态流 |
| **输入区 DOM 与扩展槽** | `.surface-composer-card` + Fiber 探测 | `[data-composer-card]`、`[data-composer-dock]`、官方槽位 `conversation.input.overlay/left/right/activity`、`conversation.composer.dock` | 可用 `data-*` 稳定属性与官方槽位精准挂载流光与 Git 胶囊；注意 **CSS Modules 类名在构建时已被哈希化，严禁依赖混淆类名** |
| **侧栏树与项目折叠** | 原生硬编码每项目 6 条 | `@deepseek-ai/dsh-client-ui-workspace` (`WorkspaceBrowser.tsx`) 原生存在硬编码 `SESSION_WATERMARK_BASE = 5`（注意状态会自动升至上限 `50`）与 `data-row-key="overflow:..."` 展开按钮；行节点具备稳定 `data-row-key="session:${id}"` | 流光与标题前缀可稳定锚定 `[data-row-key^="session:"]`；`sidebarProjectLimit` 在无法直接修改编译常量的前提下需采用 UI 辅助收敛/自动展开适配层 |
| **原生旋转动画** | 四圆点 CSS spinner | `@deepseek-ai/dsh-client-ui-primitives` 的 `StateDot` `<OngoingLoader>`（通过 `OngoingLoaderClock` 对齐相位） | `sidebarHideNativeSpinner` 语义适配为隐藏运行态的 `<OngoingLoader>` 指示器，保留 `warning`/`error` 指示点避免漏检 |
| **右栏概览与轮次目录** | Overview 面板（固定 336px reserve）与 `conversation-navigator`（隐藏加 `.invisible`） | `dsh-client-ui-session-panel`（`PINNED_STORAGE_KEY='dsh.sessionPanel.pinned'`，宽窗要求 `--panel-min-width: 300px` 合计 `348px` gutter 才能 dock，否则切为单会话 `overlay`）；`TurnNavigator` 通过 `@container (width < 48px/74px)` 隐藏 | 1. 宽窗下概览展开记忆 DSH 原生已支持，仅需补齐**窄窗 `overlay` 切换续开**；<br>2. 窄窗固定可通过覆写 CSS `--panel-min-width` / `--dsh-session-panel-reserve-room` 复用 DSH 原生 dock 探测；<br>3. `keepTurnOutline` 需针对 `TurnNavigator` 的容器查询与稳定标识适配 |
| **主题与原生设置 UI** | 自定义深浅色，设置页独立自成一派 | `--dsw-*` 语义 CSS 变量 + `body[data-ds-dark-theme]`；官方规定插件**不得运行时 `require('@deepseek-ai/dsh-client-ui-primitives')`**，需按 `GeneralSection`/`Switch` 规格自绘控件 | 设置页与全部新增 UI（监控分组、悬停浮卡、Git 胶囊、Popover）必须自绘轻量控件并绑定 `--dsw-alias-*` / `--dsw-radius-*` / `--dsw-elevation-*` Tokens，在视觉和交互上与 DSH 原生 100% 统一 |

---

## 4. 1:1 功能级可行性与迁移评估矩阵

下表按原版 `beams-effects` 与 `beams-sidebar` 逐项评估在 DSH 内的可行性、技术落点与保真度：

| 序号 | 功能 / 配置项 | 原版机制 (`agy-powertools`) | DSH 原生现状 | DSH 复刻方案与锚点 | 保真度 | 风险与说明 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `animationFps` (`15/24/30/45/60/0`) | `createMotionController` 节流 RAF 与 macOS 状态 CSS 时钟 | DSH 遵循系统高刷或 `prefers-reduced-motion` | 对插件自身 WebGL/RAF 完整实现帧率上限 + 后台挂起 + 失焦降频；CSS 动画通过动画时长/步进变体对齐 | **高 (95%)** | 仅节流本插件渲染层及可观测动效，不强行全局覆写宿主非本模块组件生命周期，防卡顿副作用 |
| 2 | `composerWorkingBeam` + 配色/速度/粗细 + 实时预览 | WebGL2/1 SDF Shader (`sdRoundedBox`) + SVG 降级环绕 `.surface-composer-card` | 无内置边框流光 | **1:1 完整复刻**：挂载至 `[data-composer-card]`（通过 Slot 联动会话运行态），完整移植 WebGL SDF + SVG fallback + Preview | **极高 (100%)** | 核心依赖 Canvas `ResizeObserver` 与 DSH 圆角 `borderRadius` 实时同步，需隔离 `pointer-events: none` |
| 3 | `composerQuotaHalo` + `quota` 配色 | 读取 `5h/weekly` 配额比例绘制彩色/单色外框进度环 | 无 5h/周配额模型（仅平台账号与余额告警） | **默认收敛/留扩展接口**：因排除多账号配额系统，不在首版显示虚假配额环；保留 `Quota/BudgetProvider` 接口与 SVG 组件代码 | **边界项（待定）** | 若用户后续确定按 Token 窗口占用或平台钱包阈值替代，可低成本激活为「预算光环」 |
| 4 | `sidebarRunningBeam` + 样式/配色/速度 + 实时预览 | 环绕 `.agy-sidebar-row` 的 `sweep`/`pulse-inner`/`pulse-outside` 渐变 | 仅靠 10px `<StateDot>` 显示状态 | **1:1 完整复刻**：通过 `useSessionStatus` + `[data-row-key^="session:"]` 注入流光层，完整复刻 3 种动画与等待确认琥珀色切换 | **极高 (100%)** | 注意在侧栏滚动容器与裁剪上下文中处理 `pulse-outside` 外发光不被兄弟元素遮挡 |
| 5 | `sidebarHideNativeSpinner` | 流光开启时隐藏原生四点 spinner | DSH 行首 `<StateDot>` 包含运行态旋转环与完成/警告点 | 流光开启时隐藏该行内运行态旋转加载器，但保留 `warning`/`error`/`unread` 提示点 | **高 (95%)** | 文案本地化建议写为“隐藏原生运行指示器”，精确反映 DSH UI 形态 |
| 6 | `sidebarTitleContext` | CSS `[data-agy-title-prefix]::before` 插入 `MM-DD` 与项目名 | 行右侧显示相对时间，左侧仅标题无创建日期 | 读取 `SessionSummary.createdAt` 计算 `MM-DD` 写入行标题宿主属性，平铺列表无项目分组时附带工作区名，不修改会话真实标题 | **高 (95%)** | 需适配 DSH 标题的 `MarqueeText` 悬停跑马灯效果，确保前置伪元素不随内部文本二次错位或破坏省略号 |
| 7 | `sidebarRunningGroup` + `KeepUnread` / `KeepRead` | 顶部独立折叠区展示运行/待确认/子任务/未读/已读；支持拖拽调高与悬停浮卡 | 会话全部平铺/按工作区折叠，运行会话仅在工作区内浮升排序，无顶置聚合区 | **1:1 完整复刻**：利用 DSH `UiSessionStatus` 与 `useSessions`，在 `[data-sidebar-list-area]` 顶部挂载 `.dsh-pui-run-group`，完整实现状态机、清理控制、高度拖拽与悬停卡片 | **极高 (98%)** | 悬停浮卡需避免与 DSH 自带 `Rows.tsx` `HoverCard` 双重弹出冲突（顶部组内禁用原生浮卡或独立延时的位置错开） |
| 8 | `sidebarProjectLimit` | Hook 前端内部 `sidebarItems` 覆盖默认 `6` 条 | `WorkspaceBrowser` 硬编码 `SESSION_WATERMARK_BASE = 5` 与 `overflow:${groupKey}` 按钮 | **兼容层实现**：`1..4` 在 DOM 层对超过阈值的非活跃行做折叠/提示；`10 / -1` 自动触发原生 `data-row-key="overflow:*"` 展开并记忆分组展开态 | **中高 (80%)** | 因无法安全热改已打包 DSH 模块内部常量 `5`，在超过 5 条且精确指定 `10` 时依赖自动点击原生更多按钮或渐进隐藏多出项；已完整标注限制 |
| 9 | `taskbarBadge` | 监听 `<title>` 并加 `(N) ` 前缀 | `DocumentTitle.tsx` 仅写标题，Electron 主进程无原生角标 API | **1:1 复刻**：订阅 `sessionStatus.completionUnread` + 窗口焦点事件，通过 `MutationObserver` 守卫 `<title>` 维持 `(N) ` 前缀 | **高 (95%)** | Windows 任务栏标题文本与 Electron 窗口/浏览器标签页同步生效；若未来需要原生任务栏红点图标 (`setOverlayIcon`)，仅靠 Web Client 无法完成需额外宿主扩展 |
| 10 | `keepTurnOutline` | `[data-agy-keep-outline]` 取消 `.invisible` 与宽度保留 | `TurnNavigator.module.css` 通过 `@container (width < 48px/74px)` 隐藏 `.frame` | 通过根标记 `data-dsh-pui-keep-outline` 覆盖容器隐藏规则并预留窄通道，保留轮次标记导航条可见且不遮挡消息区 | **高 (90%)** | 因 DSH CSS Modules 类名编译哈希，需基于稳定结构/ARIA 选择器（如包含轮次按钮 `[data-index][aria-describedby]` 的父轨）注入稳健覆盖样式 |
| 11 | `keepOverviewOpen` | 记录 `overviewSnapshot` 并在路由切换后自动重新展开 | 宽窗原生持久化 `dsh.sessionPanel.pinned`；窄窗切会话清空 `overlay` 导致面板关闭 | **精准补齐窄窗缺口**：宽窗复用原生持久化；窄窗监听会话切换并在上个会话为展开态时自动触发当前会话的面板开关 | **高 (95%)** | 需对自动触发做 50~150ms 等待新会话 DOM 挂载重试与手动关闭尊重防回弹 |
| 12 | `pinOverview` | 修改 `--overview-panel-reserve: clamp(220px,28vw,320px)` + 强制 medium 断点 + 图钉按钮 | 需 ≥ `348px` gutter 才 dock；不足则退化隐藏或浮层 | 通过 CSS 覆写 `[data-conversation-content]` 与 `--panel-min-width` 夹逼到 `clamp(220px,28vw,320px)` 让 `dockProbe` 在窄窗继续判定可 dock，并在右上 utilities 补加图钉快捷切换 | **高 (92%)** | 需精细测算 `--dsh-chat-content-width` 交互，避免窄窗强停导致对话正文区被压缩过窄（设置合理最小窗口保护阈值） |
| 13 | `composerGitBar` | `git-context.mjs` 后端探测 + `.surface-composer-card` 上方分支胶囊与切换弹窗 | 仅后台有实验性 `worktree` 工具，输入区无任何 Git/分支 UI | **1:1 完整复刻**：宿主复用 `git-context` 经 `/__pui/git/*` 提供分支/操作态/Worktree/打开目录；客户端在 `[data-composer-card]` 上方渲染胶囊与分支切换 Popover | **极高 (100%)** | 需结合当前会话关联 Workspace 路径（`WorkspaceView.path`）或会话 `cwd`，兼容多文件夹展示，排除非本地路径场景 |
| 14 | `composerHideVoiceButton` | CSS 隐藏空闲态语音药丸，保留录音态 | `voice-input` 挂在 `conversation.input.activity` 槽位内，录音中会切为 `.activityExpanded` | **1:1 完整复刻**：通过 `html[data-dsh-pui-hide-voice]` 在空闲态隐藏语音触发器；当活动工具条激活（存在录制状态/波形/取消或停止按钮）时自动放行显示 | **极高 (100%)** | 即使已禁用官方语音插件也安全无副作用（选择器零命中即无事发生） |

---

## 5. 关键技术风险与规避策略

1. **风险一：CSS Modules 哈希类名不可移植**
   - **现象**：DSH 的 `@deepseek-ai/dsh-client-ui-*` 构建产物使用 CSS Modules 哈希类名（如 `_card_xxxx`），版本升级会变动，直接抄用 `agy-powertools` 的类名（如 `.surface-composer-card`）或猜测哈希类名必然失效。
   - **规避**：全部锚点优先采用 DSH 源码中明确写死的 **`data-*` 属性、ARIA 语义属性与官方 Slot 边界**（如 `[data-composer-card]`、`[data-composer-dock]`、`[data-row-key^="session:"]`、`[data-sidebar-list-area]`、`[data-sidebar-workspace-header]`、`[data-conversation-content]`、`[aria-describedby]` + `[data-index]`）；完全不依赖混淆类名。
2. **风险二：Cordis 生命周期阻塞与私有客户端包引入崩溃**
   - **现象**：在 DSH 插件顶层导出中若将 `webServer`、`settings` 等服务列入强制 `inject`，在无 Web Server 的 CLI/后台 Profile 中会使插件 Fiber 永久卡在 `PENDING`；此外 DSH 官方明文禁止插件在客户端运行时引入 `@deepseek-ai/dsh-client-ui-primitives` 等内部包，违者会在控制台报错 `slot entry crashed in '<slot>'`。
   - **规避**：严格遵循 [dsh-plugin-spec.md](dsh-plugin-spec.md)——顶层宿主零阻塞导出，内部使用嵌套 `ctx.inject(['webServer'], ...)` 动态挂载路由；客户端 `dist/client.js` 仅通过 `__ModuleLoader__` 请求 `react` / `react-dom`，并本地自绘对齐 `--dsw-*` Tokens 的设置与交互组件；所有 `apply()` 均包裹 `try/catch` 实现 **fail-open**。
3. **风险三：多画布 / 频繁重排引发性能回退**
   - **现象**：同时开启输入流光、侧栏多条会话流光、监控分组与悬停卡片时，如果频繁触发 React 全树重渲染或放任多个高频 RAF 运行，会导致风扇起飞或文字输入掉帧。
   - **规避**：
     - 状态订阅使用 `useSyncExternalStore` 细粒度切片签名对比（沿用参考项目 `sig` 机制）；
     - 同一时间仅当前视口内可见的激活输入框挂载 WebGL Canvas（最多 1 个活跃 WebGL 上下文，切会话复用或销毁时调用 `WEBGL_lose_context`），侧栏多行流光全部走低开销 CSS 合成层动画（`transform`/`opacity`/渐变位移），受限于全局 `animationFps`；
     - 页面隐藏 (`visibilitychange`)、输入框滚出可视区 (`IntersectionObserver`) 或窗口失焦 (`blur`) 时自动休眠或降频至 20fps。
4. **风险四：对 DSH 原生交互与布局样式的侵入冲突**
   - **现象**：强制 `keepTurnOutline` 或 `pinOverview` 可能在极窄屏幕导致正文区域挤压；隐藏 `StateDot` 可能掩盖重要报错；监控分组内悬浮卡片可能和原生 `Rows.tsx` `HoverCard` 重叠。
   - **规避**：所有样式覆写严格限定在 `html[data-dsh-pui-*]` 前缀属性下，开关关闭或插件禁用时实时移除属性与挂载节点，恢复 100% DSH 原生样式；隐藏原生旋转动画仅限 `running` 进行中状态，`warning`/`error` 强制透出；极窄视口（如移动端抽屉态 `< 768px`）下暂停 `pinOverview` 强制侧停。

---

## 6. 评估结论

1. **技术可行性极高，工作量聚焦且干净**：剥离多账号切换及其他非相关模块后，项目体量从“跨多端的庞大工具箱”收敛为一个**高内聚的 UI 动效与工作区增强插件**。DSH 原生自带的 Cordis 插槽、`UiSessionStatus` 状态聚合与 `webServer` IPC 桥使我们可以抛弃 Antigravity 时代大量脆弱的 Fiber/Redux/CDP Hack。
2. **核心体验可实现接近 100% 1:1 复刻**：最核心的视觉与效率卖点——**WebGL SDF 输入框流光、3 种侧栏运行流光、顶部进行中/未读/已读监控分组（含滞留防跳变与拖拽调高）、标题 `MM-DD` 前缀、任务栏 `(N)` 提醒、轮次目录与窄窗概览固定、Git 分支与工作树胶囊、语音按钮隐藏以及设置页实时预览**——均可在不修改 DSH 核心安装包的前提下独立完成。
3. **唯二需显式约定边界的特性**：
   - `composerQuotaHalo` / `'quota'` 配色因不含账号配额模块且 DSH 计费模型不同，建议首期在 UI 中收敛或保留为“预算扩展接口”；
   - `sidebarProjectLimit` 在 DSH 原生硬编码上限 `5` 上采用“DOM 展开/收起兼容层”，足以覆盖日常需求，且保持零宿主入侵性。
