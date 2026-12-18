# T3Code 主题设置功能调研与 dsh-power-ui 实现可行性评估

- 调研日期：2026-12-18
- T3Code 基线：`pingdotgg/t3code` @ `187fa2c62fd05a4e1e2ec5c04cb011072082f22b`（2026-12-09），本地只读快照 `D:\workspace\kcode`
- DSH 基线：本机 `deepseek-harness 0.3.0-rc.4` 安装包内的 `@deepseek-ai/dsh-client-ui-theme` / `@deepseek-ai/dsh-client-ui-layout`
- 调研方式：官方文档 + 双方源码逐行核对（read/grep 的实际输出）；**没有启动 DSH UI 做视觉实测，下文所有 UI 结论均来自源码**
- 状态：调研与方案，未改产品代码

---

## 0. 结论速览

**结论：在 dsh-power-ui 内实现 T3Code 风格的「主题设置」是可行的，推荐做 T3Code 的「主题预设 + 明暗模式 + 轻量自定义」子集，不做全量 1:1 移植。**

依据：

1. **DSH 0.3.0-rc.4 自带一等公民的主题扩展点**：client 侧 `ctx.theme`（`ThemeRuntime`）提供 `register(definition)` 和 `overrideTokens(source, { token: { light, dark } })`。`overrideTokens` 的注释与校验就是为第三方主题覆盖 token 设计的，支持按 source 分层、value 为 light/dark 两份、返回 disposer；不用碰 DOM、不用 `<style>` hack，也不违反「不得 runtime import 私有 client 包」的约束（只需要 type-only 声明）。
2. **T3Code 的主题本体就是 61 个语义色 role 的字典**（`THEME_COLOR_ROLES` 61 项），没有布局/组件级定制；可以静态翻译成 DSH 的 `--dsw-alias-*` token 覆盖层。T3Code 自己的 `applyThemePalette` 也是给 61 个 `--app-theme-*` CSS 变量塞值。
3. **gap 必须正视**：T3Code 的完整主题设置还包括 syntax 高亮、任意 Custom CSS、背景图、Environment Theme 等——DSH 没有对应公共 API，这些只能判为「不做」或「需另案评估」，不能写进首版承诺。而 DSH 原生的 Appearance 行只渲染 light/dark/system 三个方块，不消费 `ThemeSnapshot.themes`（不列第三方主题），所以主题卡片 UI 要由 dsh-power-ui 自己的 Settings 页提供。

### 范围评级表

| 子能力 | 可行性 | 建议 | 依据要点 |
|---|---|---|---|
| 5 个 T3Code 内置主题的色板预设 | 高 | **P0** | 61 色 role 可静态映射到 `--dsw-alias-*`，`overrideTokens` 原生支持 |
| 明/暗/系统模式 | 高 | **P0**（复用 DSH 原生） | DSH `ThemePreference = 'light'\|'dark'\|'system'`，由 `ThemeRuntime` 管 |
| 浅色/深色各选一个主题（pairs） | 高 | **P0/P1** | T3 `theme-halves:v1` 的等价物，用 `active.colorScheme` 选对应色板 |
| 自定义主题 JSON 导入/导出 | 中 | P1 | T3 `ThemeFile` v1 的解析/校验可移植，但必须自己写 UI 和校验 |
| 「两色派生全色板」主题编辑器 | 中 | P1 | `createVividThemeColors` 算法可参考；纯函数易测 |
| VS Code 主题 / OpenVSX 导入 | 中偏难 | P2，不建议首版 | 需解析 VS Code theme JSON、syntax 色无法落地；搜索 fetch 要 host 支持 |
| syntax 高亮主题 | 低 | **不做** | T3 有 `syntax` 字段并注入高亮；DSH 无公开 syntax API |
| Custom CSS | 低 | **不做** | DSH ThemeRuntime 无 CSS 入口，且 `--dsw-*` 类名会构建哈希不可锚 |
| 主题背景图 | 低 | 不做 | T3 的 `--theme-background-image` 靠自身 CSS；DSH 无 |
| Environment Theme / CLI | 低 | 不做（超出插件定位） | 需 host 文件系统、环境通道、跨端发布，DSH 无对应 |
| 字体/字号/动画/对比度等 Appearance 杂项 | — | 不重复实现 | DSH 原生 Appearance 已有字号、字体入口；不抢原生设置 |
| 快捷键 / 命令面板 | — | 不做 | 无验证过的 DSH public 命令注册面，不凭空承诺 |

**工作量估算**：P0 约 1–2 人日 + 测试；P1 约 3–5 人日。工作量最大的是 61→DSH token 的映射调色与视觉验收，不是运行时。

---

## 1. T3Code 的「主题设置」到底有什么

官方文档：<https://t3.codes/docs/appearance>（仓库版 `docs/user/appearance.md`，93 行，commit 同上）。入口全部位于 **Settings → Appearance**（Web/桌面）。

### 1.1 用户可见的功能面

- **主题选择**：选一个主题 + 外观模式（Light / Dark / System，「跟随系统」）。
- **按模式配两张主题卡**：每张主题卡有 light / dark 两个预览；点「浅色预览」或「深色预览」把不同主题配到不同模式（`theme-halves`）。
- **自定义主题**：Create theme → 改 palette（两个颜色 `canvas`、`accent` 就能派生整套色板，再逐个 role 调）；Import 一份 T3 Code / VS Code theme；Export JSON；官方文案说导入 VS Code theme 还会顺带给代码上语法色。
- **Custom CSS**：主题可带 `css` 字符串，文档提示用 `.dark` / `:root:not(.dark)` 区分外观、只锚 `data-slot` 等 data 属性、禁外链资源（`@import`、`image-set()`、非 `data:`/`#id` 的 `url()`）。
- **快捷键**：`Cmd+Option+A`（macOS）/ `Ctrl+Alt+A`（Windows/Linux）= Change theme；再加 Shift = Change appearance；命令面板有同名条目。
- **Environment Theme**：服务端在 `~/.t3/userdata/themes/<id>.json` 发布主题，客户端可「Select」并跟随 server 更新；CLI `t3 theme set <id>` / `t3 theme clear` / `t3 theme show`；`~/.t3/userdata/themes/` 同名 `.jpg/.png/.webp`（≤16 MB）可作背景，CSS 用 `var(--theme-background-image)`。
- **其它 Appearance**：自定义字体族与字号（interface/prompt/code/terminal 分别 12–20/12–20/10–18/8–20）、font smoothing、panel animations 0–400ms、math rendering、composer context strip、glass opacity、appearance contrast、chat width、diff 配色等。
- 文档第一句：「Appearance settings are saved **per device or browser**」——设置是设备本地，不跟账号同步。

### 1.2 主题数据模型（`packages/shared/src/themePalettes.ts`）

- `THEME_COLOR_ROLES`：**61 个**颜色 role，按顺序从 `canvas` 到 `terminalScrollbarHover`。完整清单见附录 A。这是 T3Code 主题的全部颜色面，没有组件级 token。
- 核心类型（原样字段）：

```ts
export type ThemeAppearance = "light" | "dark";
export type ThemeColors = Readonly<Record<ThemeColorRole, string>>;
export type ThemeVariants = Readonly<Partial<Record<ThemeAppearance, ThemeColors>>>;
export type ThemeDefinition = Readonly<{
  id: string; label: string; appearance: ThemeAppearance;
  colors: ThemeColors; variants?: ThemeVariants;
  syntax?: Readonly<Partial<Record<ThemeAppearance, ThemeSyntax>>>;
  collection?: Readonly<{ id: string; label: string }>;
  sidebarArtwork?: boolean; managed?: boolean; css?: string;
}>;

export type ThemeFile = Readonly<{
  version: typeof THEME_FILE_VERSION;   // THEME_FILE_VERSION = 1
  id: string; name: string; appearance: ThemeAppearance;
  colors: ThemeColorOverrides;           // Partial<Record<ThemeColorRole,string>>
  variants?: ThemeVariantOverrides; collection?: ThemeCollection;
  managed?: boolean; css?: string; syntax?: ThemeDefinition["syntax"];
}>;
```

- 内置 id：`BUILT_IN_THEME_IDS = ["t3-chat", "grove", "ocean", "ember", "iris"]`（5 个）+ 默认主题 T3 Code；`MOBILE_DEFAULT_THEME_ID = "t3-code"`。`RESERVED_THEME_IDS` 还收 `system/light/dark` 和 legacy `t3-chat-dark` 等别名，防止自定义主题抢占 stored preference。
- `THEME_FILE_VERSION = 1`；`MAX_THEME_FILE_BYTES = 616,384`，单主题文件上限约 602 KB；全量 `t3code:themes:v1` ≤ 2 MiB、≤32 个文件；`THEME_CSS_MAX_LENGTH = 100,000` 字符。背景 ≤16 MiB 单独存文件。
- 颜色值是什么格式：`ThemeColors` 的 value 是 CSS 颜色字符串（T3 builtin 用 hex），`themePalette.ts` 会规范化（`parseThemeFile` 的输入可能是用户 JSON，要校验 role 白名单/长度）。DSH CSS 变量接受任何有效 CSS 颜色。**可原样用 hex**。

### 1.3 应用链路（`apps/web/src/themePalette.ts` 1,935 行）

- `applyThemePalette(theme, appearance)`（:1781）把 61 个 role 逐个 `root.style.setProperty(APP_THEME_VARIABLES[role], value)`；`APP_THEME_VARIABLES` 是 role→`--app-theme-<kebab>` 的 1:1 表（:1725-1787，如 `canvas → --app-theme-canvas`）。同时 `document.documentElement.dataset.themeId = palette.id`、`applyThemeCss(palette.css)`、`applyThemeBackground(palette.id)`。
- `useTheme.ts:306-348` 的切换顺序：`classList.add("no-transitions")` → `applyThemePalette(...)` → `classList.toggle("dark", resolvedAppearance === "dark")` → `syncBrowserChromeTheme(); syncDesktopTheme(...)` → 强制 reflow → rAF 移除 `no-transitions`。**没有 reload**，纯 CSS 变量原地改。`index.css:1205-1212` 的 `.no-transitions` 把 transition/animation duration 置 0s，防闪。
- `index.css:1431` 把 `--app-theme-canvas` 等接到 app 自己的 `--background` 等；即 T3App 的整个 UI 消费的是这 61 个变量。`useTheme.ts:394-396` 在模块导入时即 `applyTheme(getStored())`。
- **首屏防闪**：`apps/web/index.html:13-394` `<head>` 第一个 inline `<script>`（同步 IIFE）读 localStorage + `prefers-color-scheme`，在 React 挂载前设 `dataset.themeId`、`dataset.themeSelected="true"`、`classList.toggle("dark", isDark)`、`style.backgroundColor`、`--boot-background/--boot-foreground/--boot-accent`、theme-color meta。`themeBoot.test.ts` 用 `new Function("window","document","CSS",bootScript)` 验其结果与 runtime 的 `resolveThemeAppearance` 一致。
- **system 模式**：`MEDIA_QUERY = "(prefers-color-scheme: dark)"`，`matchMedia(...).matches`；`addEventListener("change", handleSystemAppearanceChange)` 只在 appearance mode 为 system 时 `applyTheme(storedTheme, {suppressTransitions:true})`。桌面还 `desktopBridge.setTheme(...)` → Electron `nativeTheme.themeSource`。
- **自定义 CSS**：`new CSSStyleSheet()` → `document.adoptedStyleSheets = [...document.adoptedStyleSheets, themeSheet]` → `replaceSync(...)`（`themeCss.ts`），不是 `<style>`；有安全清洗（禁外链、@import 等）。
- **背景**：`--theme-background-image` 仅 environment theme 有；按 `[environmentId, themeId, revision]` 缓存 objectURL；重试 [1000,2000,4000,8000] ms；`MAX_THEME_BACKGROUND_BYTES=16*1024*1024`。

### 1.4 存储、默认值与同步（重点）

localStorage key 清单（`themePalette.ts` 顶部常量）：

| key | 形状 / 含义 |
|---|---|
| `t3code:theme` | 原始 preference 字符串：`light` / `dark` / `system` / `<themeId>`；未知 id → 回退 system |
| `t3code:theme-appearance-mode` | light / dark / system（另一套现代 mode 字段） |
| `t3code:theme-follow-system` | 旧版 boolean `"true"` / `"false"`，legacy 兼容 |
| `t3code:theme-halves:v1` | JSON `{ light?: themeId, dark?: themeId }`：两模式各自主题 |
| `t3code:themes:v1` | 自定义 `ThemeFile[]` |
| `t3code:environment-themes:v1` | 服务端下发的环境主题缓存 |
| `t3code:typography-advanced` | 高级字体设置 |

- 服务端默认只采纳一次：`t3code:default-theme-applied:v2:<envId>`、`t3code:default-appearance-applied:v1:<envId>`。
- 实际 `C:\Users\DatagoKindi\.t3\userdata\client-settings.json` **没有 theme 字段**——T3 的主题是**每设备 localStorage**，不走 settings 文件。其中 appearanceContrast=100、panelAnimationDurationMs=0、browserDefaultAppearance="system"、glassOpacity=80、fontSizeInterface/Prompt/Code/Terminal=16/14/13/12、四个 fontFamily=""、fontSmoothing=true、persistComposerContextStrip=false、mathRenderingEnabled=false。
- 跨 tab / 跨窗口：`storage` event；desktop 同步 Electron 窗口 chrome（`setBackgroundColor`、`setTitleBarOverlay({height:win32?40:52, symbolColor:dark?"#f8fafc":"#1f2937"})`）。
- 生命周期：无 reload，切换纯同步；字体/字号、`panelAnimationDurationMs` 0–400（默认 0）→ `--panel-animation-duration`；glassOpacity 40–100（80）；appearanceContrast 50–200（100）。

### 1.5 校验与安全边界

- `parseThemeFile(value)`（`themePalette.ts:1609`）：必须 object；`version` 必须 1；`appearance` 只能是 "light"|"dark"（原错误：`Theme files need an appearance of "light" or "dark".`）；`id` 不能是 RESERVED；colors 只允许 61 role 的 `ThemeColorRole` 白名单、值要合法 CSS；缺的 role 从 canvas/accent 两色派生补全（`createVividThemeColors`，:879）。
- `serializeThemeFile(theme)`（:1708）输出 canonical 2 空格 JSON + 换行，回写 import 可 round-trip。
- CSS 安全：`themeCss.ts` 用 CSSOM 遍历，删 @import、image-set、非 data/# 的 url、@font-face 等；`themeCss.ts:158` 人读注释 "Theme CSS comes from imported files and from agents, so it must not fetch"；失败时 `themeSheet.replaceSync("")` 并 rethrow。**这是 T3 自己浏览器内的清洗，不能当成可照搬的安全模型给 DSH**。
- 环境主题来自 server：`~/.t3/userdata/themes/*.json`，文件名即 id（`nightfall.json` → `t3 theme set nightfall`）；上限 32 文件/2MiB，`MAX_THEME_FILE_BYTES=616384`。
- 主题卡 UI：`ThemeSettings.tsx` 主题网格 `repeat(auto-fit,minmax(min(100%,16rem),1fr))`；6 张内置卡（T3 Code + t3-chat/grove/ocean/ember/iris）；每卡 `data-theme-library-card={theme.id}` + 两个 68px `ThemePreviewCircles`（light/dark button）→ 点 preview 配 theme-halves。`ThemeEditorPanel.tsx` 49,624 bytes / 1,394 行——全量编辑器很大，**不要直接 port**。

### 1.6 可借鉴的前端算法

- `createVividThemeColors(canvas, accent)`（:879）：从两个 hex 用 Oklab 合成 full 61 role 调色板——这是低成本「Create theme」的基础，纯函数可以移植到 dsh-power-ui 的共享 utils 并单测。
- `getThemeColorsForAppearance(theme, appearance)`：有 `variants[appearance]` 用 variants，否则用 `colors` 的 memo；`themeSurface`/对比度派生等（详见原码）。
- T3 还会对 `--app-theme-*` 做 `document.documentElement.dataset.themeId` 的 CSS 选择器（主题 CSS）；DSH 不要用 dataset 作为样式依据（不是 DSH token）。

---

## 2. DSH 0.3.0-rc.4：插件可用的主题能力

以下全部是**安装包实际源码**（`<dsh>/node_modules/@deepseek-ai/dsh-client-ui-theme/src/client/index.ts`，681 行）核对，不是对旧版文档的推断。

### 2.1 ThemeRuntime（`export class ThemeRuntime`, :198）

| API | 签名 / 语义 |
|---|---|
| `getTheme()` | `(): ThemeSnapshot`（:246） |
| `exportInspectTokens()` | `(): ThemeTokenInspection[]`（:254）—— 14 个公开可检 token（见下） |
| `setTheme(id: string)` | :275。若 id 既不是 `system` 也不在已注册主题中，抛错 `theme "<id>" is not registered`；当前相同则 return；`this.preference = id as ThemePreference`；**只有 `isThemePreference(id)`（light/dark/system）才 `this.host.set(THEME_PREFERENCE_FIELD, id)` 持久化**；随后 `publish()` |
| `setFontSize(role, px)` / `setFontFamily(role, value)` | :291 / :329，有校验与 range 常量 |
| `register(definition: ThemeDefinition): () => void` | :371。`id === 'system'` → `"system" is a preference, not a registrable theme id`；重复 id → `theme "..." is already registered`；validateIcons；`this.themes=[...this.themes, Object.freeze(...)]`；publish；disposer 若当前 preference===该 id → 设回 `DEFAULT_PREFERENCE='system'` |
| `overrideTokens(source: string, tokens: ThemeTokenOverrides): () => void` | :405，**推荐路径**。`validateOverrides` → layer `{seq: this.overrideSeq++, tokens}` → `this.overrides.set(source, layer)` → `publish()`。disposer：只有 `this.overrides.get(source) === layer` 才 delete+publish（被同 source 新层替换后旧 disposer 是 no-op） |
| 事件 | `ctx.emit('theme/change', snapshot)`；declare module '@deepseek-ai/cordis' Events `'theme/change'(snapshot: ThemeSnapshot): void` |
| 声明合并 | `declare module '@deepseek-ai/cordis' { interface Context { theme: ThemeRuntime } }` |

**关键类型（原样）**：

```ts
type ThemeTokens = Record<string, string>;
type ThemeTokenModes = { light: string; dark: string };
type ThemeTokenOverrides = Record<string, ThemeTokenModes>;
type ThemeDefinition = { id; colorScheme: 'light'|'dark'; tokens: ThemeTokens; icons?: IconReplacements };
type ThemeSnapshot = { preference: ThemePreference; fontSizes; fontFamilies;
  active: ThemeDefinition; themes: readonly ThemeDefinition[]; revision: number };
type ThemeTokenInspection = { name; description; valueType; requiresLightAndDark; cssVariable? };
```

- `ThemeDefinition.colorScheme` 决定 `body[data-ds-dark-theme]`，**never from id**；`tokens` 是 inline override。
- `BUILTIN_THEMES` 只有两个：`light`（colorScheme 'light', tokens {}）、`dark`（'dark', {}）——基础 token 值来自 `design-platform.css`，两个内置主题只做卡片/底色切换。
- `BUILTIN_INSPECT_TOKENS`（14）：`--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1`、`--dsw-alias-bg-layer-2`、`--dsw-alias-bg-overlay`、`--dsw-alias-border-l1`、`--dsw-alias-border-l2`、`--dsw-alias-brand-primary`、`--dsw-alias-label-primary`、`--dsw-alias-label-secondary`、`--dsw-alias-state-error-primary`、`--dsw-alias-state-idle-primary`、`--dsw-alias-state-success-primary`、`--dsw-alias-state-warn-primary`、`--dsw-specific-sidebar-fill`。`exportInspectTokens()` 的每项带 name/description/valueType。

**组合语义（必须记住）**：

- `buildSnapshot()`：`resolvedId = preference === 'system' ? (media?.matches === true ? 'dark' : 'light') : preference`；`active = themes.find(resolvedId)`；返回 `{preference, fontSizes, fontFamilies, active: composeActive(active), themes, revision}`。
- `composeActive(active)`（:441-449）：`if (this.overrides.size === 0) return active`；否则 `tokens = {...active.tokens}`，把各 layer 按 seq 升序逐 token 写 `tokens[name] = modes[active.colorScheme]`；返回冻结的新 active。**snapshot.active.tokens 是「已经合成后的本 appearance 一份值」。** 没有 override 时 `active.tokens` 只是 definition 的 tokens（builtin 是 `{}`）→ 读现用色要用 computed style 而不是 snapshot。
- `overrideTokens` 校验：每个 token 的 value 必须是 `{light: string, dark: string}` 的 modes 对象；给 bare string 会 throw（错误原文包含 `is a bare string — pass { light: "...", dark: "..." }`）。**两个键都要字符串**。
- 同 source 再调一次 = **整层替换，不合并**；想加 token 要传完整新对象。不同 source 的层每次 publish 排序 restack（后 seq 的胜）。
- `revision` 每次 publish ++；`overrideTokens` 会 publish 触发 `theme/change`，所以刷新时可能多次回调（注意幂等/防环）。
- 初始 `bootstrapPreference()` 读 `document.documentElement.dataset.dsThemeSource`；默认 `DEFAULT_PREFERENCE = 'system'`；`media` 是 `window.matchMedia('(prefers-color-scheme: dark)')`，仅 preference==='system' 时响应 change 并 publish。
- 生命周期：runtime 是 DSH 核心 `dsh-client-ui-theme` 的 client plugin 提供（`ctx.provide('theme', theme)`），插件可用 `ctx.inject(['theme'], ...)` 拿。当前我们的 `dsh-contracts.d.ts` 没声明 `theme`/`on` → **必须增补 optional 局部接口**，绝不能 `import` 私有 client 包（lint/AGENTS 守卫）。
- **重要坑**：`setTheme(customThemeId)` 的 preference 值会写 `this.preference` 但 `isThemePreference(id)` 为 false，**不会持久化**，刷新即丢；而且未 register 的 id 会 throw。因此「把用户选的 T3 主题存进 DSH 自己的 `ui-theme` settings」这条路线不通，**主题预设必须存在 dsh-power-ui 自己的 settings 里**（现有 SettingsSection 已读写 plugin settings）。
- `register()` 方式（注册一个 `ThemeDefinition`）同样是进程内 registered theme，**不能持久化**且需要管 register/dispose。**推荐 `overrideTokens`：它的 source 层是叠加在 active（无论 light/dark/system）上的，可以同时给 light/dark 两份颜色，切系统自动换，完全不需要改 DSH 的 ThemePreference**。这比 register 一个只适用于单一 colorScheme 的主题好。
- `overrideTokens` 不是「所有权开关」：层会在整个客户端所有页面生效，直到 disposer。必须放 `ctx.effect` 的 teardown 里，插件禁用/卸载/热重载时 `disposeLayer()`。注意 HMR 时旧层 disposer 先跑。
- `snapshot.themes` 包含 builtins+registered，但 DSH 原生 Appearance 设置完全不读它（见 §2.3）。
- 还有 `ThemeTokenInspection` 用于展示可调 token；`exportInspectTokens()` 可直接作为我们「高级自定义」列的字段来源，别硬编码猜测。

### 2.2 CSS token 面（`@deepseek-ai/dsh-client-ui-theme/src/styles/design-platform.css`，517 行）

- `body { --dsw-static-...; --dsw-alias-...; ... }` 的 light 值从第 4 行起；`body[data-ds-dark-theme] { ... }` 的 dark 覆盖从 90 起（另有 331 起）。`html[data-platform='darwin'] body` 485-509。
- 全文件 **240 个不同的 `--dsw-*` custom property**。命名分两族：`--dsw-static-*`（原始色阶，不要动：改了会破坏所有派生）和 `--dsw-alias-*`（语义 alias，**只覆盖这族**：bg-base / bg-layer-1..3 / bg-overlay / bg-document-preview / border-l1..l4 / border-inverted / border-selected / brand-primary / brand-text / label-primary/secondary/tertiary/dimmed/deep-diving/on-color / state-{error,warn,success,idle,business,done} / link / markdown-code-block / markdown-inline-code / scrollbar-* / interactive-bg-* / button-* / card-fill* / chart-* / hovercard-* / toast-* / tooltip-* / switch-thumb / turn-trigger-* ...）。具体候选见 §3.4。
- 不要用 `--dsw-radius-*`/`--dsw-elevation-*` 来套 T3（主题是色，不是形）。
- 变量写在 `body` 上（不是 :root）；`ThemePresenter.apply` 把 `snapshot.active.tokens` 写 `document.body.style.setProperty`（先删上次 applied）。所以 `overrideTokens` 的层值最终落 body inline style，优先级压过 stylesheet 的 body[data-ds-dark-theme] 值。

### 2.3 原生 Appearance 设置 / ThemePresenter 的实际行为

- `ThemePresenter`（`@deepseek-ai/dsh-client-ui-layout/src/client/theme-presenter.ts`，128 行）`apply(snapshot)`：设 `document.documentElement.style.colorScheme`；`data-ds-theme-source` = preference === 'system' ? 'system' : active.colorScheme；`document.body.toggleAttribute('data-ds-dark-theme', active.colorScheme === 'dark')`；对 body.style 写 `--dsw-font-size-*` 等；**先清 prev applied token 再遍历 `snapshot.active.tokens` 写 body.style.setProperty**；`refreshThemeColor` 从 body computed backgroundColor 写 `meta[name=theme-color]`。`dispose()` 全部撤。
- DSH 原生 `AppearanceRow.tsx` 只渲染固定三块 CUBES（light/dark/system），**完全不读 `snapshot.themes`** → 第三方的主题不存在原生入口。它用 `useTheme`（slots root hook）拿 snapshot + `setTheme`。**结论：我们的主题卡片必须放进 dsh-power-ui 现有 Settings 页的 section。**
- `theme-settings.ts` 的 host 配置存 `ui-theme` namespace：`themePreference`、`fontSize...` 等（`DEFAULT_PREFERENCE='system'`）。原生设置是 `settings.general.item` slot 的若干行。
- 原生已有：`setFontSize`/`setFontFamily` 的 3 个 role 与范围常量；theme 默认 `system`。
- ThemeRuntime 的 `ThemeSnapshot` 没有暴露 computed CSS 值；要读 `getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base')`。

### 2.4 dsh-power-ui 现有集成点（这次落地必须复用）

- `src/client/index.ts`：`export const inject = ['slots'] as const`（L43）；`export function apply(ctx: ClientContextLike): () => void`（L68）里 `const store = createClientStore(ctx)`。已有多个 `ctx.inject([...], (subCtx) => {...})` 的嵌套 service 用法（L127-153，`effortSliderInject`）；`mountScopedStyle(styleName, cssText)` L47-66 本地 helper；`bound` components L211-217；`ctx.slots.inject('settings.section', () => ctx.slots.register({ name:'settings.section', id:'dsh-power-ui', order:80, label:()=>store.t('nav.label') }, BoundSettingsSection))` L242-255（同 id 还有 `settings.section.icon` L257-268）；`apply` 末尾逆序执行 disposers L319-328。→ **主题设置的 UI 就放在 `SettingsSection.tsx` 里**；无需任何新 slot。
- `src/shared/settings.ts`：`SETTINGS_SCHEMA_VERSION = 1`（L8）；`interface PowerUiSettings`（L22，37 个字段，`beams`/`sidebar`/`effort` 等组）；`DEFAULT_SETTINGS`（L123）、`ALL_SETTING_KEYS`（L215）、`normalizeSettings()`（L271 逐字段校验）、`mergeSettingsPatch`、partial reset、migrate。`SettingsResetGroup = 'effects'|'sidebar'|'effort'|'effortAppearance'|'all'`。新增设置要自加：type + default + normalize + reset 分组，**`SETTINGS_SCHEMA_VERSION` 1→2 + 升级/规范化测试 + CHANGELOG**（`docs/versioning-and-upgrade.md` 要求）。
- `src/client/components/SettingsSection.tsx` L56 是 `export function SettingsSection({...})`，L130 `<h2 className="dsh-pui-page-title">{t('page.title')}</h2>`；全 `dsh-pui-*` class。各 group 用 `dsh-pui-*` 且禁止 DSH 的 hash class。
- `src/client/dsh-contracts.d.ts` 的 `ClientContextLike` 目前**没有 `theme` 也没有 `on`** → 需要加 `theme?: ThemeLike`、`on?` 的本地 structural 类型（只 type-only，不 import 真实包）。
- `package.json`: name `dsh-power-ui`, version `0.1.0`; scripts `typecheck: tsc --noEmit` / `build: node scripts/build.mjs` / `audit: node scripts/audit-bundle.mjs` / `test: node --test test/*.test.mjs` / `check: npm run typecheck && npm run build && npm run audit && npm test`。改完必跑 `npm run check`（AGENTS 的 Verification Bar）。
- 必读文档：`docs/dsh-plugin-spec.md`（Settings CSS/JS）、`docs/coding-standards.md`（TS/CSS/observer/dispose/fail-open/test gates）、`docs/development-plan.md`（架构）、`docs/versioning-and-upgrade.md`。插件原则：fail-open（每个入口 try/catch）、全 cleanup、host top-level `inject` 不放 optional service（用 nested `ctx.inject`）。
- 注意当前工作区有大量 prior uncommitted changes（不是本任务产物），不要覆盖/回滚。

---

## 3. 可行性判断（逐条）

### 3.1 能直接做的（有官方 API）

1. **预设主题替换 DSH 颜色**：`ctx.theme.overrideTokens('dsh-power-ui/t3-theme', maker(themeId))`。
   - Layer 的每个 value 是 `{light, dark}`；`composeActive` 按 `active.colorScheme` 挑 → 仍由 DSH 的 light/dark/system 机制决定。用户照常用 DSH 原生 Appearance。
   - 只覆盖 `--dsw-alias-*`，保留 DSH 的 layout/spacing/elevation 与字体 → 主题是「T3Code 色板」不是「T3Code 整个 CSS」。
2. **5 个内置 T3 主题的静态色板**：从 T3 `ThemeDefinition.colors`/`variants` 生成。数据来自源：`THEME_COLOR_ROLES`（61）×5×2 appearance = 610 色值，完全可控。建议放 `src/shared/t3-theme-palettes.ts`（纯数据 + 类型），不运行时读 T3 源。
3. **light/dark 分别选主题**：dsh-power-ui 自己的 `t3ThemeLight`/`t3ThemeDark` 两个 enum；在 build overrides 时 `light` 取 t3ThemeLight 的 light colors，`dark` 取 t3ThemeDark 的 dark colors。`snapshot.active.colorScheme` / CSS `[data-ds-dark-theme]` 自动选边，无需监听 matchMedia。
4. **开关/默认/重置**：新增 settings 字段 + 一个 group 的「T3Code 主题设置」卡片。默认 `'off'`（完全回归 DSH 原生）。
5. **可访问/可撤销**：disposer 在 plugin teardown `ctx.effect` 里执行，回到原生。
6. **页面内预览**：在 Settings 页内用同一 `buildTokenOverrides` 生成页面内展示的色块样例，不必改全局 theme。全局 hover 预览要临时 overrideTokens 再在 mouseleave dispose，有闪烁风险，可不做。

### 3.2 要自建、不是 DSH 现成的（可做 P1）

- `ThemeFile` JSON import/export 的 UI 与解析：T3 的 `parseThemeFile` / `serializeThemeFile` 可改写一个精简版（只接受 `version:1`, `appearance`, `colors`(61 role), `variants`, `name`）。**不要带 `css`/`syntax`** → 不做；不认识的字段 ignore 并提示。这属于自写校验，不调 DSH。
- 「两色派生全色板」编辑器：`createVividThemeColors` 是纯函数，可抽到 shared 并测试；输入 `canvas`/`accent` 两个 hex → 61 role。也可以先只提供「选预置」。
- 预览：用 palette 的 5–10 role 渲染一个自包含 swatch。

### 3.3 不能 / 不应做（明确 no-go）

| 项 | 为什么 |
|---|---|
| 完整 Custom CSS 编辑器 | DSH 主题包没有公共 CSS 注入；dsh-power-ui 只能自己的 `dsh-pui-*` 类，碰不到其他宿主组件的 hash 类。硬写 `<style>` 全局会违反「不碰 DSH 内部 hash class」边界；且 T3 的 CSS 白名单/cleaner 不能保护 DSH |
| Syntax 高亮主题 | `ThemeDefinition.syntax` 只是 T3 给自己 Highlight 的 token；DSH 的高亮未发现可注册 token 的公共 API，无法验证 |
| 背景图 | 需要 T3 式 `--theme-background-image` 和其自己 `[data-workspace-area]` 选择器；DSH 无该 token，实际 DOM 结构也未验证 |
| Environment Theme / CLI / server 目录 | 需 host 文件监控 + 环境会话协议，超出 dsh-power-ui；不承诺 |
| 任意 theme id 走 DSH `setTheme` | 未注册的会 throw；注册的 custom id 不写 host settings（`isThemePreference` 只认三值），reload 恢复原值。必须自己存 + 重放层 |
| 直接给 `document.documentElement.style.setProperty('--dsw-alias-*')` 写内联样式 | 能做但没有主题系统的分层/冲突/cleanup；DSH 官方 `overrideTokens` 已做。仅在「theme service 不在的 DSH 旧版」的 fallback 才考虑，且 fail-open |
| 按 T3 的 61 个 `--app-theme-*` 变量名写 CSS | DSH 没这些名字；必须翻译成 DSH 的约 240 个 `--dsw-*` alias 名 |
| 认为 `ThemeDefinition.tokens` 里可以给单值 | 是 `Record<string,string>` 单值，只对一个 colorScheme；跨明暗必须用 `overrideTokens` 的 `{light,dark}` 或注册两个定义 |

### 3.4 61 → 240 的映射（初版工作方法，不是强制全表）

方法：只写 `--dsw-alias-*`，不要写 `--dsw-static-*`；只映射能确认语义的，其余保留 DSH 默认（不会崩）。建议先做 **14 个 inspect token 全确认**，再把 ~30 个常用 alias 加进清单；**不要求 61 覆盖满**（T3 的 61 里有 terminal 等，DSH 对应没有或公共 inspect 不列）。

首批可直接试的候选（**落地前用 `exportInspectTokens()` 的 description 核验**；表内带 * 的是 14 个公开 probe）：

| T3 role | DSH token 候选 |
|---|---|
| canvas | `--dsw-alias-bg-base` * |
| surface | `--dsw-alias-bg-layer-1` * |
| surfaceRaised | `--dsw-alias-bg-layer-2` * |
| surfaceOverlay | `--dsw-alias-bg-overlay` * |
| border | `--dsw-alias-border-l1` * / `--dsw-alias-border-l2` * |
| text | `--dsw-alias-label-primary` * |
| textMuted / placeholder / iconMuted | `--dsw-alias-label-secondary` * / `--dsw-alias-label-tertiary` |
| accent / focus | `--dsw-alias-brand-primary` * |
| accentForeground | `--dsw-alias-label-on-color` |
| error / warning | `--dsw-alias-state-error-primary` * / `--dsw-alias-state-warn-primary` * |
| 无直接 T3 role（参考） | `--dsw-alias-state-success-primary` * |
| sidebar | `--dsw-specific-sidebar-fill` * |
| codeBackground / codeForeground | `--dsw-alias-markdown-code-block` + `--dsw-alias-label-primary` |
| secondary / muted / accentSurface / messageSurface | `--dsw-alias-bg-layer-1` / `--dsw-alias-bg-layer-2`（先看语义） |
| terminal* | 无公共 alias（不强制） |

- 映射表建立后做成纯 `t3ToDshTokenRoles: Partial<Record<ThemeColorRole,string>>` 的 const，运行时 `Object.entries` → `ThemeTokenOverrides`：给每个 role 的 light 和 dark 值。未映射 role 不写。
- 校验：每次 build 在测试里 `exportInspectTokens()` 的 14 个名必须全部被写值；`getComputedStyle(body)` 的值应等于 T3 palette 值；把每个 alias 名 grep 在 design-platform.css 是否存在（防 typo）。**未验证的候选不要 commit 为「官方语义」**。
- 视觉：先看 DSH 画面所有层级是否还分得清。风险：同一个 T3 的 `canvas` 给 DSH `--dsw-alias-bg-base` 会改所有 base；如果和 DSH 别的 alias 的派生（它们很多 alias 是 var() 链，未必被 inline token 值追到）会留旧色，需实际看一下。可改用一组多 token 覆盖（继承链：`--dsw-alias-bg-layer-1` 等逐层写）。
- **绝不能覆盖 `--dsw-static-*`**：它们被很大范围 alias var() 引用，破坏回退且不是 theme contract。以及不要碰 `--dsw-radius`/elevation。

---

## 4. 推荐实现方案

### 4.1 架构（方案 A：只做 token 覆盖层）

```
src/shared/t3-theme-palettes.ts      # T3 5 个内置主题色（61×2）→ 生成用的只读数据 + t3ToDsh 映射表
src/client/t3-theme.ts               # apply/remove overrideTokens 层；订阅 store；fail-open；dispose
src/client/components/T3ThemeSettings.tsx  # 主题卡片 (P0) + 自定义 (P1) UI
src/shared/settings.ts               # 加 t3ThemePreset 等 + bump schema
src/client/dsh-contracts.d.ts        # ThemeSnapshotLike/ThemeRuntimeLike 的 structural type
src/client/index.ts                  # 在 apply()/disposer 接入
locale / i18n, SettingsSection       # 文案与 section group
test/t3-theme.test.mjs, settings tests  # pure map + state machine
```

不新增 host；全部 client-only。接入方式：沿用现有 `ctx.inject([...], sub => ...)` 的嵌套写法（`src/client/index.ts:127-153` 的 effortSliderInject 就是范例），在 subCtx 上调用 theme 服务；调用 `overrideTokens` 前仍用 `typeof subCtx.theme?.overrideTokens === 'function'` + try/catch 做 fail-open。服务未就绪时由 `ctx.inject` 等待，不阻塞插件。**不要顶层 `inject` 加 `theme`**（AGENTS：#2 optional services must nest）。

### 4.2 设置模型建议（P0）

在 `PowerUiSettings` 增加（名称示意；若按现有命名规则定）：

```ts
type T3ThemePreset = 'off' | 't3-chat' | 'grove' | 'ocean' | 'ember' | 'iris';

t3ThemePreset: T3ThemePreset;       // P0，默认 'off'
t3ThemeLightPreset?: T3ThemePreset; // P1，默认跟随 t3ThemePreset
t3ThemeDarkPreset?: T3ThemePreset;  // P1，默认跟随 t3ThemePreset
```

- P0 单字段 `t3ThemePreset`：对 light 用该主题的 light 色、dark 用该主题的 dark 色，自动随 DSH 的 light/dark/system。**默认 `off` 不注册层**（重要：不动用户的 DSH 外观）。
- P1 两字段可分别覆盖：`buildOverrides(presetLight, presetDark)` 的 `{light: palette(presetLight).light, dark: palette(presetDark).dark}`。若只配一个，另一个取同 preset。**必须保留 `theme-halves` 语义**。
- schema 变更：`SETTINGS_SCHEMA_VERSION` 1 → 2；`normalizeSettings` 未知/旧值默认 off；new settings reset group（`t3Theme`）；`docs/versioning-and-upgrade.md` + CHANGELOG；对应 `test/settings.test.mjs`。
- 与 DSH 原生 theme preference 的关系：**不调用 `ctx.theme.setTheme`**（那是 DSH 自己的），只读 `ctx.theme.getTheme().preference`/`active.colorScheme`；用户自然可用原生 light/dark/system。文档要写清楚「本功能只上色，不改 DSH 的 Appearance 模式」。
- 设置存放：dsh-power-ui 自己的 settings（同现有 `createClientStore`）→ 跨 DSH 重启持久（由 DSH settings store 负责）。不要再用 localStorage。

### 4.3 apply 流程（伪代码，可直接照此写）

```ts
const T3_THEME_SOURCE = 'dsh-power-ui/t3-theme';

let disposeLayer: (() => void) | null = null;
function syncTheme(store, ctx) {
  try {
    const preset = store.get().t3ThemePreset;
    if (preset === 'off') { disposeLayer?.(); disposeLayer = null; return; }
    const palette = T3_PALETTES[preset];
    if (!palette) return;
    const overrides = buildOverrides(palette);   // { '--dsw-alias-bg-base': { light:'#..', dark:'#..' }, ... }
    // 同 source 再调 = 整层替换；不需要先 dispose（旧层自动被淘汰）
    disposeLayer = ctx.theme.overrideTokens(T3_THEME_SOURCE, overrides);
  } catch (err) { /* 只记一次；fail-open */ disposeLayer?.(); disposeLayer = null; }
}
const offStore = store.subscribe(() => syncTheme(store, ctx));
const offEvent = ctx.on('theme/change', () => syncTheme(store, ctx)); // guard no-loop
// ctx.effect(() => () => { offStore(); offEvent(); disposeLayer?.(); disposeLayer=null; })
```

- **反复 `syncTheme` 会每次 `overrideTokens` 建新 layer/seq → publish → theme/change → 又 syncTheme**：必须 guard（比较上次 preset 是否变化，只在变化时调用）或按 `snapshot.revision` 去重；实现时务必缓存。
- 初始：`ctx.inject(['theme'], sub => { ... syncTheme(...) ... ctx.effect(...) })` → 在 service 就绪之后。若 theme service 不存在：不抛错，直接 no-op；在 Settings 页卡片显示 unavailable 提示（不能装假）。
- 卸载：`ctx.effect(() => () => { disposeLayer?.(); ... })` 会被 `apply` 返回的 disposer 调；`overrideTokens` disposer 只删自己层，不动 DSH 原生。
- 切换预设/清空：调用 `overrideTokens(source, new complete map)` 会替换整个 layer（不能传部分）；切回 `off` 时 dispose old → snapshot 回 builtin values → theme/change 再 sync → no layer。
- 不要 `ctx.theme.register` 每个预设成 ThemeDefinition（没 UI 会展示，`preference` 非三值不持久；`setTheme` 不会接受未注册; 要 register+dispose 更脆）。若要做「在原生主题选择列表中可见」未来另议。
- **预算**：5 张卡 × 61 colors；构建时嵌入数据；避免 runtime 读取源。
- 同源冲突：任何其他插件也可能用 `overrideTokens`。DSH 按 seq 后调用 wins；我们 source 唯一、调用较后。文档承认不保证跨插件；如果别人覆盖同一 token 只能接受。

### 4.4 设置页 UI（在现有 `SettingsSection.tsx` 内）

- 新增 group 标题 **「T3Code 主题」**，位于「效果 / 侧栏 / 推理等级」组旁。
- 开关：`T3Code 主题预设` 下拉（关闭（默认） + 5 个名字），说明文字「仅覆盖部分 DSH 颜色 token，不改布局」。
- 卡片式：5 个主题各一张（小 swatch 用该主题的 canvas/accent/text 三块），选中态 `aria-pressed`；风格复用现有 dsh-pui button utility 和 `--dsw-radius-*`；支持 `:focus-visible`。
- P1：light / dark 两列预览选配（t3-theme-halves 等价）；「导入 JSON」「导出 JSON」按钮；编辑器只暴露 canvas/accent 的简化版 + role 预览。
- 无障碍：radio group (role=radiogroup / input radio) 或 button aria-pressed；键盘可选； locale: 加到 `locale/*.json` 现有 i18n 词典（不要硬编码中文，沿用 store.t）；`prefers-reduced-motion` 无动画。
- 文案不要声称「完整 T3Code 主题」；叫「T3Code 主题色板（预览）」。
- 注意：`overrideTokens` 层是全局的，dsh-power-ui 自己的 Settings 页也会随之变色（ThemeRuntime 没有 scope 可隔离）。文档要写明这是预期行为。

### 4.5 测试 / 验收（按 AGENTS Verification Bar）

1. `npm run check`：`tsc --noEmit` + build + `node scripts/audit-bundle.mjs` + `node --test test/*.test.mjs` 全绿。新增 `test/t3-theme.test.mjs`：每个 preset 的 overrides 含合法 `{light,dark}` 字符串；14 个 inspect token 至少有值；`off` 返回 null；未知 id → off；build 无 hash class；不得 import 私有包（audit 脚本会抓）。`test/settings.test.mjs` 增 schema v1→v2 normalise/migrate。
2. 无 DSH 运行时的单测：给 mock ThemeRuntime `overrideTokens` 记录调用次数，断言 disposer 被调；重入不无限循环。
3. 手动 visual（实施阶段，**本报告未运行**）：启动 DSH Web → settings → 各 theme，截屏 light/dark 至少一对；system mode + 模拟 prefers-color-scheme change；切 preset/切 off 后颜色回原生；刷新保持；禁用插件后全部恢复；`document.body.style` 无残留 `--dsw-alias-*`；DevTools getComputedStyle 抽样验证；控制台无错。**没有实际跑就写 unverified**。
4. 负面/回退：theme service 缺失 → Settings 仍可开，卡片 disabled/unknown; preset 名为旧版本无效 → 按 off 处理；set store 抛错 → catch; HMR 重载不叠层。
5. 文档：`docs/development-plan.md` 增加「T3Code Theme Settings（P0）」；`CHANGELOG.md` 未发布节；README 功能清单/设置截图放新增特性。

### 4.6 实施排期（建议）

| 阶段 | 内容 | 估算 |
|---|---|---:|
| P0-a | `t3-theme-palettes.ts` 数据 + `t3-theme.ts` + 契约类型 + 单测（mock） | 0.5–1 天 |
| P0-b | Settings 组 + 持久化 schema 2 + i18n + 文案 + CSS | 0.5–1 天 |
| P0-c | 视觉验证 + 调 61→alias 映射 + 回归 `npm run check` | 0.5 天 |
| P1 | theme halves、import/export JSON、两色派生编辑器、轻量预览 | 3–5 天 |
| P2 | VS Code 导入/OpenVSX（可借用其 parser 的开源逻辑但需重写）、环境主题 —— 另案 | 数天起 |

**建议先交付 P0 可逆的预设层，再按用户使用反馈决定 P1。** 这不是「半成品」：核心 T3Code 体验（选主题 + light/dark/system）已经完整。

---

## 5. 风险清单（按严重度）

1. **“部分 token 覆盖”视觉不完整**（中）：DSH 240 个 alias，映射几十个后，未覆盖的 hover/disabled/chart 等仍沿用 DSH 原色。对策：用 `exportInspectTokens()` 描述、实际截图校验；先选小范围预设、别宣称全量；缺失时保留 DSH 默认而不是乱填。
2. **全局层污染/不回收**（中）：忘了 disposer → 卸载插件仍上色。对策：单一 disposer 进 `ctx.effect`；重入 guard；测试断言。
3. **跨插件 override 竞争**（低）：同一 token 可能被别的 source 更晚的层覆盖；接受 DSH seq 规则，不抢。
4. **候选 token 名猜错 / 没注释**（中）：`--dsw-alias-*` 列表 240 个，只有 14 个有 description 注释。靠 exportInspectTokens+CSS 全量扫描+视觉，不把猜测当官方。
5. **DSH 版本漂移**（中）：`ThemeRuntime` 是 0.3.0-rc.4 实测、非公开 stability 承诺，升级可能改签名。做 dynamic shape check (`typeof ctx.theme?.overrideTokens === 'function'`) + fail-open；文档记录「只验证 0.3.0-rc.4」。
6. **不要在 runtime import @deepseek-ai/dsh-client-ui-theme**：AGENTS 硬性禁止；只用 type (dsh-contracts 本地的 `ThemeRuntimeLike`) + 运行时从 ctx 拿服务。
7. **许可证**：T3Code 是开源但抄 610 个色值/算法需保留出处（source commit + repo URL）；落地时在文件头注 attribution；不整段拷 1,394 行的编辑器。
8. **“T3Code” 商标**：命名说「T3Code 主题（非官方）」避免误导，不要写“官方 T3Code 主题”。

---

## 6. 来源（主要）

- T3 Code 官方文档：<https://t3.codes/docs/appearance>；仓库版 <https://github.com/pingdotgg/t3code/blob/187fa2c62fd05a4e1e2ec5c04cb011072082f22b/docs/user/appearance.md>（93 行）
- T3 Code source @ `187fa2c62fd05a4e1e2ec5c04cb011072082f22b`:
  - `packages/shared/src/themePalettes.ts`（`BUILT_IN_THEME_IDS`、`THEME_COLOR_ROLES` 61、types）L1-116
  - `apps/web/src/themePalette.ts`（`themePalette.ts:879 createVividThemeColors`、:1609 parseThemeFile、:1708 serializeThemeFile、:1725 APP_THEME_VARIABLES、:1781 applyThemePalette）1,935 行
  - `apps/web/src/hooks/useTheme.ts` :306-348/:394-396
  - `apps/web/index.html` :13-394；`apps/web/src/themeBoot.test.ts`
  - `apps/web/src/themeCss.ts`（CSS 清洗）；`apps/web/src/components/settings/ThemeSettings.tsx`、`ThemeEditorPanel.tsx`（1,394 行）、`packages/shared/src/themeCss.ts`、`apps/server/src/environmentTheme.ts`、`apps/server/src/cli/theme.ts`
- DSH 0.3.0-rc.4 安装包: `@deepseek-ai/dsh-client-ui-theme/src/client/index.ts`（ThemeRuntime 198-681，`overrideTokens` 405, `register` 371, `setTheme` 275）、`.../src/theme-settings.ts`、`.../src/styles/design-platform.css`（517 行/240 tokens）、`@deepseek-ai/dsh-client-ui-layout/src/client/theme-presenter.ts`（128 行）、`.../AppearanceRow.tsx`
- dsh-power-ui：`src/client/index.ts`、`src/shared/settings.ts`、`src/client/components/SettingsSection.tsx`、`src/client/dsh-contracts.d.ts`、`package.json`（2026-12-18 工作区）

---

## 附录 A：`THEME_COLOR_ROLES`（61 项，`packages/shared/src/themePalettes.ts:30-92`）

```
canvas, chrome, toolbar, toolbarForeground, toolbarBorder, toolbarControl,
toolbarControlForeground, toolbarControlHover, surface, surfaceRaised, surfaceOverlay,
text, textMuted, border, input, focus, accent, accentForeground, secondary,
secondaryForeground, muted, mutedForeground, placeholder, secondaryLabel, iconMuted,
error, errorForeground, errorSurface, warning, warningForeground, warningSurface,
update, updateForeground, updateSurface, accentSurface, accentSurfaceForeground,
messageSurface, messageForeground, messageAction, messageActionForeground, messageActionHover,
codeBackground, codeForeground, searchMatchBackground, searchMatchForeground,
searchMatchActiveBackground, searchMatchActiveForeground, sidebar, sidebarForeground,
sidebarMutedForeground, sidebarControlSurface, sidebarRowHover, sidebarRowActive,
sidebarRowSelected, sidebarBorder, terminalBackground, terminalForeground, terminalCursor,
terminalSelection, terminalScrollbar, terminalScrollbarHover
```

## 附录 B：T3Code 自有变量与 DSH 变量的命名对照（不能直接照抄）

- T3: `--app-theme-<role kebab>`，例：`canvas → --app-theme-canvas`，`toolbarForeground → --app-theme-toolbar-foreground`，`terminalSelection → --app-theme-terminal-selection-background`（少数例外）；`data-theme-id` 上 css 选择器；`data-ds-dark-theme` 是 DSH 的（不是 T3 的）。
- DSH: `--dsw-alias-bg-base` / `--dsw-alias-label-primary` / `--dsw-alias-border-l1` / `--dsw-specific-sidebar-fill`... 无 `--app-theme-*` 名称；运行时由 `ThemeRuntime.composeActive` 的 token object 传 `document.body.style.setProperty`，不是 CSS 文件。
- 所以「照 T3 的 61 个 CSS 变量名写一份 CSS 给 DSH」是无效的；只能走 `overrideTokens` 的 alias 重命名表。
