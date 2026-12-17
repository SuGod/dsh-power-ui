# DSH 0.3.0-rc.3 功能可行性核对（2026-12-17）

核对对象：本机 `deepseek-harness-pre 0.3.0-rc.3` 的 `@deepseek-ai/dsh-client-ui-*` 源码、CSS 与已安装 profile。

> **文档状态（2026-12-17 验收修复后）**：本文件是 rc.3 源码级核对记录。其中 `keepTurnOutline`、`pinOverview` 的锚点修正与候选清理项（移除 `composerQuotaHalo*` 与 `composerHideVoiceButton`）均已落实。

## 结论

- **`keepTurnOutline` / 始终显示会话目录**：`dsh-client-ui-chat` 的 `TurnNavigator` 已无 `data-turn-navigator` 属性；真实 DOM 为 `div.slot > nav.frame > div.scroller > div.marks > button[data-index][aria-describedby]`，旧选择器（`[data-turn-navigator]` 与三跳 `:has(...)`）匹配不到。已改为 `[data-conversation-content] nav:has(> div > div > button[data-index][aria-describedby])`。可行，保留。
- **`pinOverview` / 窄窗口固定概览面板**：rc.3 把 `--panel-clear` / `--panel-edge` / `--panel-min-width` 直接定义在 `.dockProbe` 与 `.panel` 元素上（`dsh-client-ui-session-panel` 的 `SessionPanel.module.css` 顶部）。只覆写 `[data-conversation-content]` 上的变量不会覆盖子元素自己的声明，旧实现实际不生效。已补上 `[data-session-panel-probe]` / `[data-session-panel]` 上的直接覆写（这两个 data 属性由源码稳定输出）。可行，保留。
- **`composerGitBar` / 输入框工作树与分支提示**：`[data-composer-card]`、`[data-composer-dock]` 等锚点仍在，宿主 route 与 Git 探测实现可继续用；DSH 输入区目前没有原生等价物。可行且有价值，保留。
- **`composerHideVoiceButton` / 隐藏输入框语音模式按钮**：`data-voice-activity` 只由可选的官方 `@deepseek-ai/dsh-experimental-voice-input` bundle 输出；当前 desktop/web profile 的 bundle 列表都没有它，`conversation.input.activity` 槽位默认不渲染任何内容。判定：默认无意义，已按确认删除。
- **`composerQuotaHalo*` 3 个隐藏键与 `quota` 配色**：`docs/evaluation-report.md` 已指出 DSH 没有 5h/weekly 桶式配额源，代码里没有渲染器、也没有设置 UI 行，属于永远不显示的预留键。判定：无实际功能，已按确认删除。

## 仍可用的锚点（rc.3 实查）

- `[data-conversation-content]`、`[data-conversation-variant]`、`[data-conversation-scroll]`：`dsh-client-ui-conversation`。
- `[data-composer-card]`：composer；官方槽 `conversation.input.activity` 的 outlet 带 `data-slot`。
- `[data-session-panel]` / `[data-session-panel-probe]` / `[data-session-panel-reserve]`：`dsh-client-ui-session-panel`。
- `[data-row-key^="session:"]`、`[data-sidebar-list-area]`：`dsh-client-ui-workspace` / sidebar。

以上为源码级结论。2026-12-17 后续已在 DSH 0.3.0-rc.3 Desktop + Web 实机复验（截图与记录见 [development-plan.md](development-plan.md) §9）。
