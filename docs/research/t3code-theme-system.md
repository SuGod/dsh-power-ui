# T3 Code「Appearance & themes」源码级技术笔记

> 调研对象：GitHub `pingdotgg/t3code` 的本地浅克隆 HEAD。所有 `path:line` 都相对仓库根；行号以本次读取的 HEAD 为准。
> 这是给实现者看的机制笔记，不是用户文档。

## 0. 结论摘要（10 条）

1. **颜色模型只有一张 61 项的 `THEME_COLOR_ROLES` 表**（`packages/shared/src/themePalettes.ts:30-95`）。`ThemeDefinition.colors` 是 base appearance 的全量 61 色；另一 appearance 放 `variants[appearance]` 的**另一份全量**。磁盘/导出的 `ThemeFile` 是稀疏覆盖：`colors`（≥1 个 role）+ 可选 `canvas`/`accent` 种子。
2. **DOM 的唯一总入口是 `applyThemePalette(theme, appearance?)`**（`apps/web/src/themePalette.ts:1819-1847`）：61 个 role → `document.documentElement.style` 的 `--app-theme-*`、`data-theme-id`，并联动 syntax / themeCss / themeBackground / context-chip 派生变量。**它不碰 `.dark` class**——`.dark` 在 `useTheme.ts:312-341` 的 `applyTheme` 里 toggle。
3. **第一帧防闪靠 `apps/web/index.html:13-394` 的同步 inline `<script>`**：读 localStorage、在 `<head>` 里复刻一遍 `resolveThemeAppearance` 的所有分支、写 `data-theme-id`、`data-theme-selected`、`.dark`、`style.backgroundColor`、`--boot-*` 和 meta theme-color。它是 TS 逻辑的**第二实现**，`themeBoot.test.ts` 用 7 组 parity case + built-in splash 色断言钉住一致。
4. **localStorage 分层**：`t3code:theme`（当前主题偏好）、`t3code:theme-halves:v1`（light/dark 两个 themeId 的混搭槽）、`t3code:theme-appearance-mode`（新三态 light/dark/system）、`t3code:theme-follow-system`（旧布尔，仅兼容读）、`t3code:themes:v1`（自定义主题库 JSON 数组）、`t3code:environment-themes:v1`（服务端主题的本地快照 fallback）以及两个 `t3code:default-*-applied:v*:<environmentId>` 一代性标记。
5. **`getThemeDefinition` 的优先级固定为 built-in → `getCustomThemes()` → `getEnvironmentThemes()`**（themePalette.ts:1281-1289）：built-in 永远先；saved custom 同名会压过 published；`applyThemeBackground` 还专门规定 saved custom 不显示同名 published 的背景图。
6. **CSS 安全是两层两阶段**：`packages/shared/src/themeCss.ts` 的文本正则/词法分析只是 early feedback（注释自认 escapes 可绕）；真防线在 `apps/web/src/themeCss.ts:121-142` 的 CSSOM：先 `replaceSync(withoutFetchingShorthands(next))` 从源码删掉可能被覆盖藏掉的 `var()` shorthand 候选，再 `stripFetches(themeSheet)` 在规范化后的 CSSOM 上删声明——覆盖 escape、`@property` initial-value、`@keyframes`、未知 at-rule。
7. **浅/深预览 halves 不是装饰**：卡片两个色块分别调 `setThemeHalf(appearance, themeId)` 写 `theme-halves`。`resolveThemeAppearance` 先看 `halves[当前 appearance]`；单外观主题（无对应 variant）会被 `getThemeColorsForMode===null` 拉回 `definition.appearance`（themePalette.ts:1849-1873）。
8. **服务端环境主题是一套独立系统**：`~/.t3/userdata/themes/<id>.json` + 同名 `<id>.jpg|png|webp`，`EnvironmentThemeService` 文件监视热更新；`version` 可省、支持 `canvas`+`accent` 种子（`createVividThemeColors`）而非必须 61 色；client 只拿到 `background`（revision），再去 asset URL fetch→blob→objectURL。CLI `t3 theme set/clear/show` 和 MCP `t3_theme_read`/`t3_theme_set` 都改这条线。
9. **UI：`_chat.settings.appearance.tsx`（11 行）→ `AppearanceSettingsPanel`**。前半是 `ThemeLibrary` 主题卡片网格（System/Light/Dark 三按钮、Create theme、Import、Export、Search）；Interface 区是 Contrast、Glass opacity、布局、effort、Math 等；编辑器不是 modal，是 `ThemeEditorHost` 挂载的常驻浮层（`themeEditorStore` zustand session）。
10. **可移植性分割线**：纯逻辑可直接拿走——`toCanonicalThemeColor`/OKLCH 解算/对比度、`ThemeFile` schema/parse、`themeCss` 清洗算法、`palette→CSS 变量` 映射表。强耦合的——`--app-theme-*` 变量名 + `index.css:1450-1514` 的整块 token 映射、Tailwind/shadcn 的 `data-slot` selector、`window.desktopBridge.setTheme`、Electron `nativeTheme`、OpenVSX 下载与 server asset 签名 URL。

---

## 1. 数据模型

### 1.1 类型定义

`packages/shared/src/themePalettes.ts:26-116`（shared 的运行时类型）：

```ts
export type ThemeAppearance = "light" | "dark";                       // :28
export const THEME_COLOR_ROLES = [ /* 61 个字符串，:31-91 */ ] as const; // :30-92
export type ThemeColorRole = (typeof THEME_COLOR_ROLES)[number];        // :94
export type ThemeColors = Readonly<Record<ThemeColorRole, string>>;     // :95
export type ThemeVariants = Readonly<Partial<Record<ThemeAppearance, ThemeColors>>>; // :96
export type ThemeSyntax = Readonly<Record<string,
  Readonly<{ color?: string; font_style?: "italic" | "normal"; font_weight?: 400 | 700 }>>>; // :98-103
export type ThemeDefinition = Readonly<{
  id: string; label: string; appearance: ThemeAppearance; colors: ThemeColors;
  variants?: ThemeVariants;
  syntax?: Readonly<Partial<Record<ThemeAppearance, ThemeSyntax>>>;    // 按 appearance 分两套
  collection?: Readonly<{ id: string; label: string }>;
  sidebarArtwork?: boolean; managed?: boolean;
  css?: string;                                                        // Custom styles for web and desktop.
}>;                                                                    // :104-116
```

`apps/web/src/themePalette.ts:52-80` 的**文件/导出 schema**（`ThemeFile`）：

```ts
export const THEME_FILE_VERSION = 1 as const;                 // :52
export type ThemeFile = Readonly<{
  version: typeof THEME_FILE_VERSION;  // 必填，只能 1
  id: string; name: string;            // 注意：文件里叫 name，不是 label
  appearance: ThemeAppearance;
  colors: ThemeColorOverrides;         // Partial<Record<ThemeColorRole,string>>，至少 1 项
  variants?: ThemeVariantOverrides;     // Partial<Record<ThemeAppearance, ThemeColorOverrides>>
  collection?: ThemeCollection; managed?: boolean; css?: string;
  syntax?: ThemeDefinition["syntax"];
}>;                                                             // :69-80
export type ThemeColorOverrides = Readonly<Partial<Record<ThemeColorRole, string>>>;     // :65
export type ThemeVariantOverrides = Readonly<Partial<Record<ThemeAppearance, ThemeColorOverrides>>>; // :66
export type ThemePreference = Schema.String;                  // :61-62（不是枚举）
```

- **文件是稀疏的，解析后是满的**：`parseThemeFile` 的 fallback 是 `value.canvas && value.accent ? createVividThemeColors(appearance, canvas, accent) : getDefaultThemeColors(appearance)`，然后 `colors: {...fallback, ...overrides}`、variants 也先 `getDefaultThemeColors(variantAppearance)` 再叠 overrides（`themePalette.ts:1651-1686`）。
- `ThemeDefinition.syntax` 是 `Partial<Record<ThemeAppearance, ThemeSyntax>>`（:110）：**代码高亮也随 light/dark 两套**。`ThemeSyntax` 的 key 是 highlight token 名（如 `keyword`），`foreground` 是 unscoped code 的注释（shared:97）。值可含 `color`、`font_style`、`font_weight`。
- `label` 来自 ThemeFile 的 `name.trim()`（:1683）；`id` 可省，走 `themeIdFromName(name)`（:1629、:1335-1356），有 `withInstalledThemeId` 的同名冲突加后缀处理（:1358-1371，reserved 加 `-vscode`）。
- **`managed: true`** 是“guided 配色”标记（只保留字面 true，:1689）：从 `canvas`+`accent` 两个种子派生整套 61 色（`createVividThemeColors`），编辑器据此进入 seed 编辑态；非 managed 是 advanced 逐 role 调色。`environmentThemeDefinition`:345-354 只在 `canvas` 和 `accent` 都有且 `colors===undefined && variants===undefined` 的 pure seed 形态才自动置 managed。`sidebarArtwork` 只有 built-in 的 `sidebarArtwork:true` 才允许（`themeAllowsSidebarArtwork`:1291-1297），custom 默认没有；预览时 `getThemePreviewSidebarArtwork(): false`（:122-124）。
- **`collection: {id,label}`**：VS Code 扩展导入的多主题共用同一 collection id；UI `CustomThemeCollectionCard`（ThemeSettings.tsx:463-540）合成一组；`replaceCustomThemeCollection`/`removeCustomThemes` 整组替换/删除（:1498-1578）。
- **`ThemePreference`**：`"system"|"light"|"dark"| theme id | legacy alias`。`LEGACY_THEME_ID_ALIASES`（:463-468）含 `t3-chat-dark→t3-chat`、`t3-grove→grove`、`t3-ocean→ocean`、`t3-ember→ember`、`t3-iris→iris`；`legacyThemeMode("t3-chat-dark") === "dark"`（:485-487）；`canonicalThemePreference` :477-479 做 normalization。
- **内置 id 集合**：`BUILT_IN_THEME_IDS = ["t3-chat","grove","ocean","ember","iris"]`（shared:1）；`MOBILE_DEFAULT_THEME_ID = "t3-code"`，`MOBILE_THEME_IDS = [t3-code, ...BUILT_IN]`（:3-5）——**`t3-code` 只是 mobile 的 default，不是 web 的 ThemeDefinition built-in**（web 的 stock 用 `getStandardThemeColors`，themePalette:489-508）。`RESERVED_THEME_IDS` :8-18 = system/light/dark + 5 built-in + 5 legacy；`UNPUBLISHABLE_THEME_IDS` = RESERVED + t3-code（:21-24）。`isReservedThemeId` :426-427。

### 1.2 61 个 color role 的分组与用途

全表照 `THEME_COLOR_ROLES`（shared:30-92）。数量确实是 **61**；组名/用途是读 `index.css` 映射与角色名归纳的：

| 组（数量） | role | 用途 |
|---|---|---|
| Chrome / toolbar（8） | canvas, chrome, toolbar, toolbarForeground, toolbarBorder, toolbarControl, toolbarControlForeground, toolbarControlHover | `canvas`→`--background`（页面底）；`chrome` 是窗口 chrome 表面（`--app-chrome-background` 的来源）；toolbar 是顶栏及按钮态 |
| 基础表面 / 文字（8） | surface, surfaceRaised, surfaceOverlay, text, textMuted, border, input, focus | 卡片、浮层、输入框、正文；`focus`→`--ring`（index.css:1498） |
| 语义强调基（9） | accent, accentForeground, secondary, secondaryForeground, muted, mutedForeground, placeholder, secondaryLabel, iconMuted | accent 是品牌色。**易错：Tailwind 的 `--accent` 被映射为 `--app-theme-accent-surface`，不是 accent（index.css:1478-1479）** |
| 状态 / 强调面（11） | error, errorForeground, errorSurface, warning, warningForeground, warningSurface, update, updateForeground, updateSurface, accentSurface, accentSurfaceForeground | `--destructive`←error；update←更新；accentSurface 是 accent 的浅底 |
| Message（5） | messageSurface, messageForeground, messageAction, messageActionForeground, messageActionHover | 消息气泡/操作按钮；**`--primary` ← messageAction（index.css:1465-1470），不是 accent** |
| 代码 / 搜索（6） | codeBackground, codeForeground, searchMatchBackground, searchMatchForeground, searchMatchActiveBackground, searchMatchActiveForeground | code block / find 高亮（bg+fg 成对，对比度有测试） |
| Sidebar（8） | sidebar, sidebarForeground, sidebarMutedForeground, sidebarControlSurface, sidebarRowHover, sidebarRowActive, sidebarRowSelected, sidebarBorder | 侧栏三态/边框；`--sidebar-stage-fade`←sidebar（index.css:1507） |
| Terminal（6） | terminalBackground, terminalForeground, terminalCursor, terminalSelection, terminalScrollbar, terminalScrollbarHover | 终端专用；THEME_GUIDE 说 CSS 够不到 terminal 的文本，只能靠这些 role |

`APP_THEME_VARIABLES`（themePalette.ts:1725-1787）把 role→CSS 变量几乎机械 kebab-case 成 `--app-theme-<role>`；**唯一例外** `terminalSelection` → `--app-theme-terminal-selection-background`（:1784）。`getThemeColorVariable(role)` :1789-1791。该表逐条枚举 61 项，没有“差一两个”的漏。

### 1.3 校验 / 解析（`parseThemeFile`）

`apps/web/src/themePalette.ts:1609-1692`：
- 非对象→"Theme files must contain a JSON object."；`version !== 1`→"This theme file uses an unsupported version. Expected 1."（:1613-1617）。
- `name` `isThemeLabel`＝trim 非空、≤48 字符；`appearance` 必须 light|dark；`colors` 必须 record（:1622-1627）。无 `id` 时 `themeIdFromName(name)`；有 `id` 则 `isThemeId` 小写字母/数字/连字符类规则 + ≤48、不能 `RESERVED_THEME_IDS`（:1629-1637）。
- `parseThemeColorOverrides`（:1580-1600）：未知 role → "is not a supported theme color role"；`toCanonicalThemeColor(color)` 失败 → "must be a literal CSS color such as oklch(0.62 0.2 280)"；数量 0 → "Add at least one color role to the theme file."。
- `variants` 只能 `light`/`dark`，**不能重复基础 appearance**（:1663-1671）；每个 variant 用 `getDefaultThemeColors(variantAppearance)` 全量铺底后叠 `parseThemeColorOverrides`（:1672-1676）。
- `css` 经 `isThemeCss`＝string 且 `value.length <= THEME_CSS_MAX_LENGTH`（:157-159）；`THEME_CSS_MAX_LENGTH = 100_000`（`packages/contracts/src/server.ts:1047`）。空 css 不保留（:1690）。
- `syntax` via `parseThemeSyntax` :207-229；`collection` via `parseThemeCollection` :161-169。
- `parseThemeFile` 返回 `label: name.trim(), colors: {...fallback, ...overrides}, ...(variants), ...(syntax), ...(collection), ...(managed===true), ...(value.css ? {css} : {})`（:1681-1691）。
- 两个契约差异：`EnvironmentThemeColor` 只接受 `#rgb|#rrggbb`（contracts:1031-1033），`EnvironmentThemeColors`=`Record<string, TrimmedNonEmptyString.max(64)>`（:1042-1045）；而 web 的 `toCanonicalThemeColor` 接受任意 literal CSS color 并规格化（如 oklch）。`EnvironmentThemeFile.version` 是 `Schema.optional(Schema.Literal(1))`（:1050）。`environmentThemeFileHasColors(file)` :1078-1083 判定：canvas+accent 或 colors 非空。
- `serializeThemeFile` :1708-1723 输出 `JSON.stringify(file,null,2)+"\n"`，写全量 `colors`（非 sparse）、variants、collection、managed、css、syntax。`renameTheme` :1695-1706 是 duplicate（去掉 collection 重新 parse）。`canonicalizeThemeDefinition` :613-628 / `decodeThemeColors` :599-611 做 normalize。

### 1.4 variants（light/dark 双份）与单外观（single-appearance）

- `getThemeColorsForAppearance(theme,appearance)`（shared:929-934）＝ `theme.appearance===appearance ? theme.colors : theme.variants?.[appearance] ?? null`。**没有对应 variant 就是单外观**。
- `getThemeColorsForMode`（web:1305-1311）同义；`getThemeModes(theme)`（:1313-1315）＝`["light","dark"].filter(m=>getThemeColorsForMode(theme,m)!==null)`；`singleAppearanceOf(theme)`（:1300-1303）＝ modes 长度 1 时返回该唯一 mode，否则 null。
- `getThemePreferenceMode(theme)`（:1317-1323）：`"system"`→null；`"light"|"dark"`→字面；legacy→`legacyThemeMode`；否则 `getThemeDefinition(theme)?.appearance ?? null`。
- `ThemeHalves = Readonly<{light?:string; dark?:string}>`（:1907）。`parseThemeHalves(raw)`（:1909-1927）只接受“该 theme 在该 appearance 确实有 palette”的 id（否则丢该项）；空掉返回 null。`resolveThemeHalf(theme,halves,appearance) = halves?.[appearance] ?? theme`（:1929-1935）。
- 两个 half 各自是**完整主题**（整个 theme id），不是 theme 的颜色片段。设 half 走 `useTheme.setThemeHalf`（useTheme.ts:591-619），保存 `JSON.stringify({...raw})` 到 `t3code:theme-halves:v1`（空则 remove）。
- `setTheme(next)` 会先把当前 `appearanceMode` 写回（`pipe(getStored(), readAppearanceModePreference, writeAppearanceModePreference)` :528-529 的注释：“Save the current mode first; inferring it from the new theme can switch dark to light.”），随后 **`localStorage.removeItem(THEME_HALVES_STORAGE_KEY)`**（:531-532）并写 theme；写失败回滚 halves（:535-541）。**选整主题会把 light/dark 混搭清掉**。
- `resolveThemeAppearance(theme,systemDark,followSystem?,appearanceMode?,halves?)`（:1849-1873）：
  - `mode = appearanceMode ?? ((followSystem ?? theme === "system") ? "system" : null)`
  - `system` 分支：`halves?.[systemAppearance]` 存在→直接返回 `systemAppearance`；否则 `definition=getThemeDefinition(theme)`，若 `definition && getThemeColorsForMode(definition,systemAppearance) === null` 返回 `definition.appearance`，否则 `systemAppearance`。
  - `light|dark` 分支：`halves?.[mode]`→直接 `mode`；否则同上单外观则 `definition.appearance`，否则 `mode`。
  - 无 mode：`getThemePreferenceMode(theme) ?? "light"`。
- `resolveDesktopTheme(...): "light"|"dark"|"system"`（:1875-1900）：system 时若 `hasLightMode/hasDarkMode` 任一为 false（`halves` 对应项或 `getThemeColorsForMode` 为 null）→返回 `definition.appearance`；否则 "system"。无 mode→`getThemePreferenceMode(theme) ?? "system"`。**单外观不能跟随 OS**。
- 测试证据：`themePalette.test.ts:163-191` 验 `getThemeModes(T3_CHAT_THEME)=["light","dark"]`、`resolveThemeAppearance(T3_CHAT_THEME.id,true,true)==="dark"`、`resolveDesktopTheme(T3_CHAT_THEME.id,true)==="system"` 等。

### 1.5 syntax 的装载与消费

- 类型见 1.1；`parseThemeSyntax` :207-229（失败容错），`ThemeDefinition.syntax` 可选。
- module 状态：`appliedThemeSyntax`（:97）、`getAppliedThemeSyntax(appearance)` :99-101 返回 `appliedThemeSyntax?.[appearance]`、`subscribeToThemeSyntax` :103-106、`notifyThemeSyntaxListeners` :108-110、`setAppliedThemeSyntax` :112-116（同一引用短 return）。
- `applyThemePalette` 调 `setAppliedThemeSyntax(palette?.syntax)` :1827；`applyThemeColorPreview` 第三参 syntax :1815。消费：`apps/web/src/lib/readableSyntaxTheme.ts`（把 ThemeSyntax→highlight 主题）；编辑器 draft `previewSyntax` 从当前颜色/主题算。
- 导入：`vscodeThemeImport.ts` 从 VS Code `tokenColors`（scope 匹配）生成 syntax；详见 §5.4。`THEME_GUIDE` 不涉及 syntax 的 CSS 文档（syntax JSON 只在 ThemeFile schema 可见）。
- **没有专门的“对比度提示”UI**：全仓 grep `contrast` 未见主题编辑器里的 contrast warning 组件，只有 `appearanceContrast` 设置（appearanceContrast.ts:1-10 的 CSS 计算）和生成色 `solveOklchLightness` 的保证（§6）。这一点常被误以为有实时 WCAG 提示。

### 1.6 css / wallpaper / collection / managed 速查

- `css?: string`：ThemeDefinition:115、ThemeFile:78，≤100,000 字符（见 §1.3）。web+desktop 生效；mobile 不用（THEME_GUIDE:156）。
- **没有 wallpaper/background 字段在 ThemeDefinition/ThemeFile 里**。环境主题才有 `EnvironmentTheme.background?: TrimmedNonEmptyString(max64)`（contracts:1070-1076：“Revision of the image file published beside the theme; absent without one”）。图片就是 `<themesDir>/<themeId>.jpg|.png|.webp`（同名）；CSS 用 `var(--theme-background-image)` 展示（themeBackground.ts:12 的 `THEME_BACKGROUND_VARIABLE`）。详见 §3.4。
- `collection`：shared ThemeDefinition:111。`managed`:113（见 1.1 末）；`sidebarArtwork`:112（仅 built-in）。

---

## 2. 应用机制

### 2.1 `applyThemePalette` 逐步拆解

`apps/web/src/themePalette.ts:1819-1847`（摘骨架，行号为原码）：

```ts
export function applyThemePalette(theme: ThemePreference, appearance?: ThemeAppearance): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!root?.style) return;

  setThemePreviewAppearance(null);                         // :1825
  const palette = getThemeDefinition(theme);               // :1826
  setAppliedThemeSyntax(palette?.syntax);                   // :1827
  applyThemeCss(palette?.css);                              // :1828
  applyThemeBackground(palette?.id);                        // :1829

  if (palette) {
    root.dataset.themeId = palette.id;                      // :1832
    const mode = appearance ?? legacyThemeMode(theme) ?? palette.appearance;
    const colors = getThemeColorsForMode(palette, mode) ?? palette.colors;
    for (const [role, value] of Object.entries(colors))
      root.style.setProperty(APP_THEME_VARIABLES[role], value);
    applyContextChipVariables(root, colors);                // :1838
    return;
  }

  delete root.dataset.themeId;                               // :1842
  for (const variable of Object.values(APP_THEME_VARIABLES)) root.style.removeProperty(variable);
  applyContextChipVariables(root, getStandardPaintedThemeColors(appearance ?? "light"));
}
```

1. **清 preview 标记** `setThemePreviewAppearance(null)`（:1825）。
2. **`getThemeDefinition(theme)`**（:1281-1289）＝`BUILT_IN_THEME_DEFINITIONS.find(d=>d.id===themeId) ?? getCustomThemes().find(d=>d.id===themeId) ?? getEnvironmentThemes().find(d=>d.id===themeId) ?? null`。有前向 alias：`themeId` 先 `normalizeThemeId`（:471-475）→ `canonicalThemePreference` 对 legacy 做映射；`BUILT_IN_THEME_DEFINITIONS = BUILT_IN_THEMES`（:1279）。没有 definition（`"system"`/`"light"`/`"dark"`/未知）→ 走「无定义」分支：删 dataset、清 61 个 inline var，context chip 用 `getStandardPaintedThemeColors(appearance??"light")`（:506-508 的 `STANDARD_WEB_PAINTED_COLORS` 覆盖标准 T3 色；`getStandardThemeColors` :489-508 是标准 T3 色板）。
3. **syntax**：`setAppliedThemeSyntax(palette?.syntax)`（整体替换，不是 merge）→ 订阅者重算；`getAppliedThemeSyntax(appearance)` 取当前模式。
4. **themeCss**：`applyThemeCss(palette?.css)`（§4.2，独立 CSSStyleSheet，与主题色无关）。
5. **themeBackground**：`applyThemeBackground(palette?.id)`（§3.4，异步，先清后取）。
6. **写 61 个 inline CSS var**：`root.style.setProperty(APP_THEME_VARIABLES[role], value)`。inline style 优先级压过 `:root`/`.dark`。`mode = appearance ?? legacyThemeMode(theme) ?? palette.appearance`；`getThemeColorsForMode(palette, mode) ?? palette.colors`：**若 mode 没有该主题的 palette（单外观）就回退 base `colors`**，不是不设。`APP_THEME_VARIABLES` 完整表在 :1725-1787（唯一不规则 `terminalSelection`→`--app-theme-terminal-selection-background`:1784）；`getThemeColorVariable`:1789。
7. **context chip 变量** `applyContextChipVariables(root, colors)`（:824-830）→ `contextChipVariables(colors)`（:786-822）：`CONTEXT_CHIP_CONTRAST=5`（:782），`--context-chip-message`/`--context-chip-invalid`（:783-784）**不在 61 role 中，是派生的**。算法：canvas 的 OKLCH → surfaces `[canvas,surface,surfaceRaised]` + 同极性时 messageSurface；对 accent 求 `solveOklchLightness` 使对所有 surface 的对比度 ≥5；`messageMatchesCanvas` 为假时 message 用 `colors.messageForeground`；对 `error` 同理算 invalid。`contextChipAccentWithHueOf` :772-780、`solveOklchLightness` :726-754。这是“context chip 变量”。
8. **不碰 `.dark`**：`applyThemePalette` 无 `classList` 调用。真正的 `.dark` 在 `useTheme.applyTheme` :329-333：`document.documentElement.classList.toggle("dark", resolvedTheme==="dark")`。同一函数还 `syncBrowserChromeTheme()`、`syncDesktopTheme(snapshot)`（:332-333）并做 `no-transitions` 包裹（:326-340）。
9. **`data-theme-id` 是 CSS 覆盖的开关**：`apps/web/src/index.css:1450-1514` 的 `html[data-theme-id]:not([data-theme-id=""]) { --background: var(--app-theme-canvas); ... }` 大片把既有 shadcn/Tailwind tokens 指到 app-theme variable（另有 :1516-1523 的 probe 规则）。无 dataset → 走 :root/.dark 原值。特殊映射必须知道：`--primary←messageAction`（:1465-1470）、`--accent←accentSurface`（:1478-1479）、`--ring←focus`（:1498）、`--sidebar-stage-fade←sidebar`（:1507）、`--destructive←error`（:1489）；其余见文件。
10. **`applyThemeColorPreview(colors,appearance,syntax,css?)`**（:1796-1817）只用于编辑器草稿：`root.dataset.themeId = THEME_PREVIEW_ID`（`"__preview"`:1793）、`classList.toggle("dark",appearance==="dark")`、逐 role **`isThemeColor(value)` 才 setProperty**、`applyContextChipVariables`、`applyThemeCss(css)`、`applyThemeBackground(undefined)`（:1813-1814 注释：draft 没 wallpaper，不能露 stored theme 的）、`setAppliedThemeSyntax(syntax)`、`setThemePreviewAppearance(appearance)`。关闭时必须 `refreshTheme()` 还原（:1795 注释）。`useTheme.applyTheme` 的 guard：`if (preservePreview && document.documentElement.dataset.themeId === THEME_PREVIEW_ID) return;`（useTheme.ts:317-319）→ 否则外部 state 变更会把草稿冲掉。

### 2.2 `useTheme`：snapshot、订阅、启动运行时侧

`apps/web/src/hooks/useTheme.ts` 677 行（是客户端主题的第一层状态机；`themePalette` 是纯 DOM 层）：
- `ThemeSnapshot = {theme, resolvedTheme, systemDark, followSystem, appearanceMode, themeHalves}`（:30-37）；`DEFAULT_THEME_SNAPSHOT = {theme:"system",resolvedTheme:"light",systemDark:false,followSystem:true,appearanceMode:"system",themeHalves:null}`（:43-50）。`useTheme()` :650-677 = `useSyncExternalStore(subscribe,getSnapshot,getServerSnapshot)` + 方法；返回 `{theme,setTheme,setAppearanceMode,setFollowSystem,setThemeHalf,clearThemeHalves,refreshTheme,followSystem,appearanceMode,resolvedTheme,themeHalves}`。**`setThemeHalf`/`clearThemeHalves` 不是从外部 import 的公共函数，只能从 `useTheme()` 返回值拿**（文件里它们是 `function` 不是 export，:591/:621）。
- `readSnapshot()` :413-443：`theme=getStored()`→`appearanceMode=readAppearanceModePreference(theme)`→`followSystem=appearanceMode==="system"`→`systemDark = followSystem ? getSystemDark() : false`（:419 关键：非 system 模式强制 false）→`themeHalves=readStoredThemeHalves()`→`resolvedTheme=resolveThemeAppearance(theme,systemDark,followSystem,appearanceMode,themeHalves)`；浅比较 6 字段（含 halves signature）返回同一 lastSnapshot 对象否则新对象。
- **`readAppearanceModePreference(theme)`**（:163-178）优先级：① localStorage `t3code:theme-appearance-mode` 为 light|dark|system → 原样；② 否则 `readStoredFollowSystem`（:145-157）读 `t3code:theme-follow-system` 的 "true"/"false"（读异常也 onReadFailure）；③ 否则 `theme==="system"` → "system"；④ 否则 `getThemePreferenceMode(theme) ?? "light"`。`isThemePreferenceMode` :159-161。
- `applyTheme(snapshot,{suppressTransitions=false,preservePreview=true})` :312-341：若 preservePreview 且 `document.documentElement.dataset.themeId===THEME_PREVIEW_ID` → return（:317-319）；`lastAppliedTheme===snapshot` → 只 `syncDesktopTheme` return；suppressTransition 加 `no-transitions` class→`applyThemePalette(resolveThemeHalf(theme,themeHalves,resolvedTheme), resolvedTheme)`（:329）→ toggle `.dark`→`lastAppliedTheme=snapshot`→`syncBrowserChromeTheme()`→`syncDesktopTheme(snapshot)`→强制 reflow `void document.documentElement.offsetHeight` + rAF 去 `no-transitions`（:334-339）。
- **启动** :387-405：module 顶层 `initial=readSnapshot({onReadFailure(){failed=true}}); applyTheme(initial);` 若读失败 `requestAnimationFrame` 重试一次（只有 lastSnapshot===initial 才）。load order：index.html 第一帧后 bundle 的 useTheme import 时再走同一 `resolveThemeAppearance`。
- **订阅** :473-494：有第一个 listener 才 `matchMedia('(prefers-color-scheme: dark)').addEventListener('change', handleSystemAppearanceChange)` 和 `window.addEventListener('storage', handleStorageChange)`，listener 清 0 移除。`handleSystemAppearanceChange` :449-452 → `applyTheme(readSnapshot(),{suppressTransitions:true}); emitChange()`。`handleStorageChange` :454-469：四个 key（theme、follow-system、appearance-mode、halves）→ 同上；**另 for `CUSTOM_THEMES_STORAGE_KEY` 或 e.key===null → `invalidateCustomThemes(); lastAppliedTheme=null; applyTheme(...); emitChange()`** 使其它 tab 改主题库实时生效。
- **写入**：`setTheme(next)` :525-565 流程（先 write 当前 mode→记录 previousHalvesRaw→remove halves→writeThemePreference→失败时恢复 halves→catch 打 ThemeStorageError→`applyTheme(readSnapshot({theme:canonicalThemePreference(next)}),{suppressTransitions:true})`→emit→return bool）；`setAppearanceMode(next)` :567-589；`setThemeHalf` :591-619、`clearThemeHalves` :621-641；`refreshTheme({preservePreview=false})` :643-648 把 `lastAppliedTheme=null` 后 `applyTheme(readSnapshot(),{suppressTransitions:true,preservePreview})`→emit（编辑器关闭还原用）；`useTheme` 的 `setFollowSystem(next)` :654-662：true→`setAppearanceMode("system")`；false→若当前是 system 则 `getThemePreferenceMode(theme) ?? "light"`，否则保持当前 mode。
- **rendered appearance**：`getRenderedAppearance()` :511-513 = `getThemePreviewAppearance() ?? getSnapshot().resolvedTheme`；`useRenderedAppearance` :515-523 `useSyncExternalStore` 同时订阅 theme 和 preview；`subscribeRenderedAppearance` :502-509 给 worker/pool。`getThemePreviewAppearance` themePalette:118-120。
- **`syncBrowserChromeTheme`** :285-310：只有 `document.documentElement.dataset.themeId` 非空才从 computed style 取 `--app-chrome-background`；fallback：`main[data-slot='sidebar-inset']`→`[data-slot='sidebar-inner']`→`document.body` 的 backgroundColor→body computed；写 `document.documentElement.style.backgroundColor` 和 `document.body.style.backgroundColor`；所有 `meta[name=theme-color]` 的 content（无则 `ensureThemeColorMetaTag()` 建 `data-dynamic-theme-color="true"` meta，:250-261）。`normalizeThemeColor` :263-275 把 transparent 过滤。
- 错误类：`ThemeStorageError` :97-109（TaggedError，operation, storageKey, theme?, cause）；`DesktopThemeSyncError` :113-123。

### 2.3 系统跟随解析 & `resolveThemeAppearance` / `resolveDesktopTheme` 的细节

`apps/web/src/themePalette.ts:1849-1900`：
```ts
const systemAppearance = systemDark ? "dark" : "light";
const mode = appearanceMode ?? ((followSystem ?? theme === "system") ? "system" : null);
if (mode === "system") {
  if (halves?.[systemAppearance]) return systemAppearance;            // half 直接接管
  const definition = getThemeDefinition(theme);
  return definition && getThemeColorsForMode(definition, systemAppearance) === null
    ? definition.appearance : systemAppearance;                        // 单外观只能回自身
}
if (mode === "light" || mode === "dark") {
  if (halves?.[mode]) return mode;
  const definition = getThemeDefinition(theme);
  return definition && getThemeColorsForMode(definition, mode) === null ? definition.appearance : mode;
}
return getThemePreferenceMode(theme) ?? "light";
```
- 「系统跟随」实现链路：`appearanceMode==="system"` → `useTheme.readSnapshot` 里的 `systemDark=getSystemDark()`（:137-143，`matchMedia(MEDIA_QUERY)`，`MEDIA_QUERY="(prefers-color-scheme: dark)"` :42）→ `resolveThemeAppearance(...)`；`matchMedia change` 事件→handleSystemAppearanceChange→suppressTransitions。（监听仅在有订阅者时挂：:477-480）。
- `resolveDesktopTheme` 的 `system` 分支另算 `hasLightMode = halves?.light !== undefined || (definition!==null && getThemeColorsForMode(definition,"light")!==null)`，`hasDarkMode` 同；`return definition && (!hasLightMode || !hasDarkMode) ? definition.appearance : "system"`（:1884-1890）。**单外观→返回该唯一 appearance，把 Electron `nativeTheme.themeSource` 锁死，不交给 OS**。无 mode→`getThemePreferenceMode(theme) ?? "system"`。
- 未给 `appearanceMode` 的旧调用：`followSystem ?? (theme==="system")` 决定是否 system。
- `isKnownThemePreference(theme)` :1902-1905：`light|dark|system` 或 `getThemeDefinition(theme)!==null`。

### 2.4 启动期防闪烁：`apps/web/index.html:13-394` 的 boot 脚本

- 位置：`<head>` 内同步 inline `<script>`（在 Vite 入口/module 执行之前，解析 HTML 时就跑，所以首帧 CSS 已经能用上 dataset/class）。整文件 :1-11 有 `<style>` 兜底，:390-419 有 meta/favicon。
- 它**复制实现**：常量 `THEME_STORAGE_KEY="t3code:theme"`、`THEME_APPEARANCE_MODE_STORAGE_KEY`、`THEME_HALVES_STORAGE_KEY`、`THEME_FOLLOW_SYSTEM_STORAGE_KEY`；内置 T3_CODE 的少量浅/深色值（canvas/chrome 等）的 local 副本；一个精简 `parseThemeHalves`；一个 `resolveThemeAppearance` 的等价判定（含 halves 和 single-appearance fallback）。
- 实际顺序（结合 `themeBoot.test.ts` 的 7 个 parity case）：
  1. try/catch 读 localStorage；`theme` 若是 known→canonical alias normalise，否则默认 `"system"`。
  2. `appearanceMode` 按新版 key → legacy follow flag → `theme==="system"` → `getThemePreferenceMode(theme)??"light"` 的同款优先链（`themeBoot.test.ts:112-123` 逐 case 对照 `readAppearanceModePreference`）。
  3. `systemDark = matchMedia("(prefers-color-scheme: dark)").matches`；按 `resolveThemeAppearance` 得出 `resolvedTheme`。
  4. 有主题时：`document.documentElement.dataset.themeId = <有效 theme id>`；`dataset.themeSelected = "true"`（**只有有自定义/内置 theme 选择时**，不是任何时候）——CSS 的 `[data-theme-selected]` 条件用来挡白闪。`classList.toggle("dark", isDark)`。
  5. `document.documentElement.style.backgroundColor = chromeColor`（来自 palette 的 chrome/默认 chrome，否则取标准）——让首帧最底层背景与主题同色。写 `--boot-background` / `--boot-foreground` / `--boot-accent` 三个 boot CSS 变量（CSS 的 boot splash 用）；更新 `meta[name="theme-color"]` 的 content（setThemeColor(meta)）。
- `apps/web/src/themeBoot.test.ts`（225 行）：
  - 用 `new Function` + 注入 fake `window`,`document`,`localStorage`,`matchMedia` 来**把 index.html 的真实脚本文本跑起来**（不是 copy 的函数）。
  - 定义 7 组 parity case（theme×appearanceMode×followSystem×systemDark×halves），断言 boot 的 `resolvedTheme` 与 `resolveThemeAppearance(...)` 结果一致（防止双实现漂移）。
  - 断言 boot 的 built-in splash 色（`--boot-*`）与 `getThemeColorsForMode(BUILT_IN[k],"light"/"dark")` 的 `canvas`/`chrome` 一致（T3 code light colors / dark）; `data-theme-selected` 判定; legacy 的 readAppearanceModePreference 分支。
  - 该文件是改 themeBoot/resolver 的必须回归。
- 为什么必须两套：`themePalette.ts` 的 module 代码只有在 Vite bundle 加载后才跑，来不及；inline 无 import 限制。改 `resolveThemeAppearance` 忘记同步 boot 会闪烁（test 抓）。
- 运行时第二次：`useTheme.ts:387-405` import 时 `applyTheme(readSnapshot())`（幂等；`lastAppliedTheme` 相同就仅 syncDesktop）；不会覆盖 preview（guard）。

### 2.5 桌面端原生主题（Electron）

- 渲染侧：`useTheme.ts:343-385` 的 `syncDesktopTheme(snapshot)` → `window.desktopBridge?.setTheme(resolveDesktopTheme(theme,followSystem,appearanceMode,themeHalves))`；`lastDesktopTheme` 缓存同值跳过；`syncDesktopThemePreference` await，catch → `DesktopThemeSyncError({theme,cause})` + console.error + 若仍是同值置回 null 供下次重试；无 bridge 或无 setTheme function 直接 return。`DesktopThemeBridge = Pick<DesktopBridge,"setTheme">` :39。
- 主进程：`apps/desktop/src/electron/ElectronTheme.ts` 的 `ElectronTheme` 服务持有 Electron `nativeTheme`：
  - `apply(source)`：source 为 "system" 时用实际系统方案（`nativeTheme.shouldUseDarkColors`/system source），然后设置 `nativeTheme.themeSource = ...`；订阅 `nativeTheme.on("updated")`，把 shouldUseDarkColors 的变化广播给 windows（channels）。
  - Linux 有 `watchLinuxColorScheme` 注入：Electron 在 Linux 常忽略 portal 的 color-scheme，需额外轮询 `gsettings`/portal的 watcher，`make()` 的 options 决定是否挂。文件内有注释（*Linux*）。
  - Electron 的 `nativeTheme.themeSource` 决定原生 UI 的 dark 标志（标题栏/窗口按钮/系统菜单）；window creation 读 `nativeTheme.shouldUseDarkColors`。这就是「原生标题栏跟随」——不是 CSS titlebar。
- **单外观语义**：`resolveDesktopTheme` 对 single-appearance 返回具体 light/dark 而不是 "system"（§2.3），不然 OS 切换会让 native 与固定 web 调色板不一致。
- 主/渲染 via IPC bridge 只在 preload 定义；`window.desktopBridge` 仅 Electron 环境存在。web 下 `syncDesktopTheme` 立即 return。

---

## 3. 持久化与主题来源

### 3.1 localStorage 键总表

| key | 写入值 | 读/写位置与备注 |
|---|---|---|
| `t3code:theme` | 主题偏好串：themeId 或 `system|light|dark` | `useTheme.ts:41 STORAGE_KEY`；`readThemePreference()` :193-209 只认 `isKnownThemePreference` → 否则 `.theme` 默认 `"system"`（DEFAULT :43-50）；`writeThemePreference` :211-223；写失败 ThemeStorageError |
| `t3code:theme-halves:v1` | `JSON.stringify({light?: themeId, dark?: themeId})` | `THEME_HALVES_STORAGE_KEY` themePalette:56；`parseThemeHalves` :1909-1927 **校验该 theme 有该 appearance 的 palette**，否则丢；`useTheme.readThemeHalvesRaw` :73-88 不校验（为保留 unresolved published id，:72 注释）；`setThemeHalf` 写、`setTheme` 整主题删除 |
| `t3code:theme-appearance-mode` | `light|dark|system` | `THEME_APPEARANCE_MODE_STORAGE_KEY` themePalette:55；`readAppearanceModePreference` :169-174 第一优先；写 :180-191 |
| `t3code:theme-follow-system` | `"true"|"false"` | `THEME_FOLLOW_SYSTEM_STORAGE_KEY` themePalette:54；只在没有新 key 时的 legacy 回退读 :145-157,176 |
| `t3code:themes:v1` | 自定义主题库的 JSON **数组** | `CUSTOM_THEMES_STORAGE_KEY` themePalette:53；详见 3.2 |
| `t3code:environment-themes:v1` | 环境主题的已解析 `ThemeDefinition[]` 快照 | themePalette:57 `ENVIRONMENT_THEMES_STORAGE_KEY`；`readStoredEnvironmentThemes`:389-403；`storePublishedEnvironmentThemes`:413-420；server 不可达时的 fallback（`environmentThemeDefinitionsAtom`:405-411） |
| `t3code:default-theme-applied:v2:<environmentId>` / `t3code:default-appearance-applied:v1:<environmentId>` | 一次性消费 token（generation） | `useDefaultTheme.ts:69` 等；见 3.4 |

所有 localStorage 读都在 try/catch→`onReadFailure`→`ThemeStorageError`（`useTheme.ts:97-109`），启动读失败下一帧只重试一次（:387-405）：`loggedThemeReadFailure` :131/:225-248 去重日志。`localStorage` 拒绝（隐私）不能阻塞：`getStored` 返回 default `system`。

### 3.2 自定义主题库 `t3code:themes:v1`：读写、校验、错误态

`apps/web/src/themePalette.ts` 的 custom library 子系统（:82-92、:266-312、:1373-1578）：
- 模块级 cache `customThemeLibrarySnapshot: CustomThemeLibrarySnapshot | null`（:92）+ `customThemeListeners: Set`（:82）；`subscribeToCustomThemes` :438。
- 类型（:83-90）：
  - `{status:"ready", storedThemes: readonly unknown[], themes: readonly ThemeDefinition[]}`
  - `{status:"unavailable", reason:"malformed"}`
  - `{status:"unavailable", reason:"storage-unavailable", cause}`
- `readCustomThemeLibrarySnapshot()` :266-288：`localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY)` → JSON.parse/非数组 → malformed；getItem 抛 → storage-unavailable (cause)；成功逐项 `parseStoredTheme` :231-253（容错，坏项丢）→ ready。**读取缓存只读一次**：`getCustomThemeLibrarySnapshot` :290-295 只在 cache null 时读；`invalidateCustomThemes()` :301-304 清 cache+notify（storage 事件里调用）。`getCustomThemes()` :308-311：非 ready 返回 frozen `EMPTY_CUSTOM_THEMES`（:306），不 throw。
- **写**：`getWritableCustomThemeLibrary()` :1428-1430/`requireWritable...`:1414-1426：status unavailable→`throw new ThemeLibraryStorageError({storageKey:CUSTOM_THEMES_STORAGE_KEY, operation:"read", reason, cause?})`。`saveCustomThemes` :1395-1412：`localStorage.setItem(JSON.stringify(storedThemes))` 失败→`ThemeLibraryStorageError(... operation:"write", reason:"storage-unavailable", cause)`；成功更新 cache+notify。`ThemeLibraryStorageError` 定义 :1373-1393（TaggedError，`message`: "Failed to read/write the theme library to `<storageKey>`." 见 :1380-1390）。
- **API**：`installCustomTheme(theme)` :1451-1466：拒 `RESERVED_THEME_IDS`→translatableError("The theme id ... reserved.")；built-in 同名或 library 已有同 id→"A theme named ... is already installed."；canonicalize→`saveCustomThemes([...library.storedThemes, canonicalTheme], [...themes, canonicalTheme])`。`updateCustomTheme` :1468-1496：找不到→not installed，替换匹配 id（保留 raw stored 数组顺序/未知字段），返回 canonical。`replaceCustomThemeCollection(collectionId,themes,{expectedCollection?})` :1498-1557：批量 import 用；校验 collection 一致/同 id 唯一、occupied 冲突；比较 expectedCollection 防并发；整 collection 替换（stale variants 清）；`removeCustomTheme(s)` :1559-1578（按 ids 过滤）。`storedThemes` 保留原 raw objects（保留未知字段）；`themes` 是 parse 后。`getStoredCustomThemeCollection` :430。
- 相关 hook `apps/web/src/hooks/useCustomThemes.ts`：用 `useSyncExternalStore(subscribeToCustomThemes, getCustomThemes)` 订阅模块内的 custom library store。
- **UI 报错**：ThemeSettings.tsx:588-599 的 toast "Couldn’t save theme selection Try again." "Couldn’t remove theme Try again."；`ThemeLibraryStorageError` 的 message。读失败时 `getCustomThemes()` 空表（UI 无主题库，不崩）；status `malformed` 供 UI 提示。

### 3.3 服务端环境主题：`apps/server/src/environmentTheme.ts`

- 位置：`~/.t3/userdata/themes`（服务构造 `themesDir`；`resolveSettingsPaths`/默认 userdata 同）；文件名=`<id>.json`（`THEME_FILE_SUFFIX`）。图片同 basename：`<id>.jpg|png|webp`（`THEME_BACKGROUND_EXTENSIONS` 顺序 `.webp`,` .png`,` .jpg`,` .jpeg`）。
- `EnvironmentThemeService`（Effect service）：`refresh()` 扫描目录、`stat` 文件，逐文件 read + JSON + `EnvironmentThemeFile` 校验→ `EnvironmentTheme`（id=文件名无后缀；`background` 若有图=revision 字符串）；坏文件/过大跳过。`list()`/`read(themeId?)`/`apply(input)`/订阅变更；文件 watcher 触发时发 `ServerConfigStreamEnvironmentThemesUpdatedEvent` 广播（contracts:1359-1371）。
- 限额（environmentTheme.ts 顶部 `MAX_THEME_FILES=32`、`MAX_THEME_BYTES=6*100_000+16_000=616_000`、`MAX_THEMES_TOTAL_BYTES=2_000_000`、`MAX_THEME_BACKGROUND_BYTES=16_000_000` 之类，见 :17-55）：`MAX_THEME_FILES` 至多 32 个；theme json ≤ 616,000（给 6×CSS 上限 + 元数据）；总≤2MB；背景≤16MB。revision 由 file stat 的 ino/size/mtime 生成；`findThemeBackground` 返回 path。
- 错误类：`EnvironmentThemeRefusedError`（invalid_request 带 problem）、`EnvironmentThemeNotSelectedError`、`ThemeFileTooLargeError`、`ThemeFileColorlessError`、`ThemeFileInvalidError`、`ThemeFileUnreadableError`。
- **`EnvironmentThemeFile` 与 web ThemeFile 不同**（contracts:1049-1068）：`version?` optional；有 **`canvas`/`accent` optional**（#hex），`colors` 可缺、可为部分（`EnvironmentThemeColors` 的值是任意非空≤64字符串，不是 canonical 限定）；`variants.light/.dark?`；`css?` ≤100,000。`environmentThemeFileHasColors` = canvas+accent OR colors 非空。
- **转 ThemeDefinition**：`environmentThemeDefinition(theme)` :328-356 → `publishedThemeColors` :313-327 —— 有 canvas+accent 时 `createVividThemeColors(theme.appearance, canvas, accent)` 作为 base，然后按 colors/variants/缺项补 default；`...(theme.canvas!==undefined && theme.accent!==undefined && theme.colors===undefined && theme.variants===undefined ? {managed:true}: {})`（只在 pure seed 形态；带显式 override 的 seed 走 advanced，:345-354 注释）；非 base 的 variant 用 `getDefaultThemeColors(appearance)` 而不是 vivid（:318-325 注释）。`id=theme.id`；`label=theme.name`; `css`。`publishedThemeDefinitions` :365-381 全列表。`environmentThemeDefinitionsAtom` :405-411 与 `publishedThemesAtom` :383-387（`Atom.make` 的 server atom 是响应式的源）`storePublishedEnvironmentThemes` :413-420 写 localStorage 快照。`readStoredEnvironmentThemes` :389-403 读快照。`getEnvironmentThemes` :422-424 取 atom 值。
- `useEnvironmentTheme.ts` 订阅 server config atom / definitions → 变化时 `refreshTheme()`；`useDefaultTheme.ts` 读取 server `defaultTheme` 并 first-use per environment 应用（见 3.4）。hook 的 test：useEnvironmentTheme.test.ts / useDefaultTheme.test.ts。

### 3.4 环境默认主题（useDefaultTheme）与环境背景（themeBackground）

**useDefaultTheme.ts**：
- server settings 可设 `defaultTheme`（一个 theme id；""=none）、`defaultThemeSetAt` 等；`useDefaultTheme`（hook）在环境连接时对比。
- localStorage token: `t3code:default-theme-applied:v2:<environmentId>`（存已应用的 `defaultThemeSetAt`/generation）与 `t3code:default-appearance-applied:v1:<environmentId>`；**每个 environment 一代只消费一次**：若 fresh 且 env default 非空 → `setTheme(default)`；若 defaultAppearance → `setAppearanceMode`；写 token。**用户后来手动修改不会被 server 默认反复覆盖**（token 挡），除非 server 的 default 时间戳变了。
- `useDefaultTheme.test.ts` / `useEnvironmentTheme.test.ts` 有。

**`apps/web/src/themeBackground.ts`（127 行）**：
- 常量：`THEME_BACKGROUND_VARIABLE = "--theme-background-image"`（:12）；`RETRY_DELAYS_MS=[1000,2000,4000,8000]`（:13）。
- `applyThemeBackground(themeId?)` :58-109：`themeId==null`→`show(null)`；若被 custom theme 同名赢得（saved custom）→直接不读 published background（revision undefined）；否则 `themeServerEnvironmentThemesAtom` 找 `theme.background`（revision）→ `key=JSON.stringify([environmentId,themeId,revision])`，若 `shownKey===key` return；先 `show(null)` 防旧图闪现；AbortController→`loadBackground(environmentId,themeId,signal)`；失败按 RETRY_DELAYS_MS 指数重试（到哪次放弃，用尽后 shownKey=null 等下次 repaint/online）。cleanup cancellations。
- `loadBackground(environmentId,themeId,signal)`：`executeAtomQuery(assetEnvironment.createUrl({environmentId, input:{resource:{_tag:"environment-theme-background", themeId}}}),{label:"theme background",reportFailure:false,refresh:true,signal})` → URL（相对）；`connection.httpBaseUrl` 用 `resolveAssetUrl`；`fetch(url,{signal})` → `response.ok` → blob → 验 `blob.type.startsWith("image/")`→`URL.createObjectURL(blob)`。
- `show(nextUrl|null)` set/remove root style `--theme-background-image: url("${nextUrl}")`；revoke 旧 object URL。
- `startThemeBackground()` :115-127：订阅 atom（reapply）、window `online`（reapply）、cleanup abort/listener/remove show(null)。`themeBackground.test.ts`。
- **仅环境主题有背景**：ThemeDefinition/ThemeFile 无 background；本地 custom 要背景只能用 data: URI CSS（但 100,000 字上限）——THEME_GUIDE 推荐 server themesDir 的 sidecar 文件方式。`EnvironmentTheme.background` 是 revision 不是 URL（contracts:1073-1074）。

### 3.5 CLI：`t3 theme set / clear / show`

`apps/server/src/cli/theme.ts` 599 行：
- `theme set <theme|file> [--id <id>] [--base-dir <dir>]`：参数若是 built-in id 或本机已发布 id → 直接用；**看起来像路径的（`.json`/含 `/`/`~`）→ `publishThemeFile({themesDir,filePath,explicitId})` → 返回 id**；然后 `writeDefaultTheme`→ server settings 的 `defaultTheme`。`publishThemeFile` 是事务：写完 publish copy，出错 revert/cleanup；`ThemeFileUnreadableError` 文件读不到。
- `theme clear`：`defaultTheme: ""` 只清除 *环境默认*，不是修改客户端当前 theme（注释原文“clients keep what they have”）。
- `theme show`：打印 `Environment theme: <x>` + published 列表。
- `themeCommand = Command.make("theme").withSubcommands([set,clear,show])`；`resolvableThemeIds` = `BUILT_IN_THEME_IDS + published`（**不含移动端 t3-code**，因为 web/desktop 无法解析它：`UNPUBLISHABLE_THEME_IDS` 注释 shared:21-24）。`resolveSettingsPaths`→settingsPath；`writeDefaultTheme`。
- 帮助文本强调：只对本 server 的 web app + 本机 desktop 生效；别的机器的 desktop 不会。CLI 还有 `--base-dir`/settings path 等 plumbing。
- 代码点：`themeSetCommand` :455-644 之内（描述/ handler）；`publishThemeFile`、`defaultTheme` 写；`parseThemeFile` 的 errors import 来自 themePalette 等。成功输出 themeId。

### 3.6 MCP 工具（agent 改主题）

`apps/server/src/mcp/toolkits/theme/tools.ts`（74 行，`:28-74`）与 `handlers.ts`（108 行）：
- `t3_theme_read(themeId?: string)`：description：`Read T3 Code's own themes, sidebar row layout, and the guide to change them: color roles, CSS selectors, row items. Call before t3_theme_set.` 只读。handler 返回：`current`（DefaultThemePreference）+ `sidebarRowLayout`（空→`DEFAULT_STORED_SIDEBAR_ROW_LAYOUT`）+ `builtIn: MOBILE_THEME_IDS` + `published: [{id,name,hasCss,hasBackground}]` + `theme?: EnvironmentThemeFile` + `themesDir` + `guide`。
  - **`theme` 返回前 `Struct.omit(theme,["id","background"])`**——因为 id 已 path 给、background 是内部 revision；不泄露 URL。
  - `guide = ${THEME_GUIDE}\n\n${SIDEBAR_ROW_LAYOUT_GUIDE}`（THEME_GUIDE 见 §4.4）。
  - 捕获 `EnvironmentThemeRefusedError`→`OrchestratorMcpFailure invalid_request`；`ServerSettingsError`→unavailable。
- `t3_theme_set({themeId?, theme?, appearance?, sidebarRowLayout?})`：Destructive。语义：至少给一项；**带 `theme` 必须同时 `themeId`**（同 id 即 update 该 published、发布并切换 this server 的 web+this machine desktop）；不给 theme 就是切换 built-in/published themeId；`appearance` light|dark|system；`sidebarRowLayout` 可选。默认只有 full-access / caller thread only。
  - 校验：`sidebarRowLayoutProblem`；构造 `{themeId,theme,appearance,sidebarRowLayout}`；若有 `McpInvocationContext.scope.thread` → `ThreadCommandExecutor.withLock(threadId,set)` 串行（锁后重 check 权限）；`themes.apply(input)` 捕 `EnvironmentThemeRefusedError`→invalid_request、`EnvironmentThemeNotSelectedError`→unavailable；返回 `{themeId?,appearance?,published: theme !== undefined}`。
  - `ThemeToolkit = Toolkit.make(ThemeReadTool,ThemeSetTool)` :74；`layer=McpToolAccess.toLayer(ThemeToolkit); reads(...)/writesEnvironment(...)` :93-108。
- MCP 的 read/handler 是让 agent 只见 `EnvironmentThemeFile` schema，不见 web 的 ThemeDefinition internal fields（managed/sidebarArtwork 等）；这约束 agent 输出的 theme JSON 必须是 EnvironmentThemeFile（version 可省？结构上 struct 解析）。写入前 handler 做 `EnvironmentThemeFile` 的 schema 验证。

### 3.7 优先级（合并）

- `theme = readThemePreference()`→ invalid→system。
- `getThemeDefinition`: `BUILT_IN_THEME_DEFINITIONS.find` → `getCustomThemes().find` → `getEnvironmentThemes().find` → null（**顺序就是优先级**，:1281-1289）。
- `halves`: `resolveThemeHalf(theme,halves,resolved)` 在 `useTheme.applyTheme` 时先于 palette 取（useTheme:329）。`resolveThemeAppearance` 的 system/light/dark 分支也先 `halves?.[...]` return（:1859、:1866）；仅无 half 时才 `getThemeDefinition(theme)`（可能 null→返回 mode）。**所以 halves 可以引用 environment/custom id、也可绕开主 theme**。
- 系统跟随只在 `appearanceMode==="system"`；`systemDark` 只在 follow 时读（否则 false）。`resolveDesktopTheme` 对单外观不返回 system。

---

## 4. CSS 安全模型

> 威胁模型（`apps/web/src/themeCss.ts:3-6` 注释）：theme CSS 来自导入文件与 agent，**不能 fetch**——在 attribute selector 上的 `url()` 可把屏上内容外发到别的主机。所有可加载的声明必须删。

### 4.1 `packages/shared/src/themeCss.ts`：文本级检查（只是 early feedback）

- `FETCHES_BY_STRING = /image-set\(|\bsrc\(/i`（:3）；`URL_NOT_LOCAL = /url\((?![ \t\n\f\r]*["']?(?:data:|#))/i`（:5）。注释：只有 CSS whitespace 后跟 `data:`/`#` 是本地；用 `\s` 会包含 U+00A0 使地址变相对，所以明确 `[ \t\n\f\r]`。
- 词法：`ESCAPE` :9、`STRING` :10、`URL_OR_STRING` :11、`CSS_TOKENS` :12。`withoutStrings(code,isStylesheet)` :19-31：从左到右像 CSS 一样读——**字符串/注释里的 url( 不是加载**；unquoted url 内的引号/反斜杠不算 string；引号包裹的非 data/# url 保留 `url(` 交给 check。Comment 带反斜杠则保留（给 var escape 检测）。
- `themeCssValueFetches(value)` :42-45：`code=withoutStrings(value,false)` → `code.includes("\\") || fetchesOutsideStrings(code)`。**含反斜杠的声明一律拒绝**（escapes 可拼 `var`/`url` 绕过 plain text）。`fetchesOutsideStrings` :33-35。
- `themeCssWithoutDeclarations(css,drop)` :75-107：BLOCK_TOKENS 逐 token 跟踪 `()`/`[]`/`{}`/string/comment；candidate 只有含 `\` 或 fetchesOutsideStrings 才调 `drop(candidate)` 决定整个 candidate 删不删（候选可能跨多声明，保守）；UNQUOTED_URL :55 把未引 url 当一个 token；NAME_ESCAPES :56-59 的 `isUrlFunction` :62-67 处理转义后的 `url` 函数名。
- `themeCssLoadsRemoteFiles(css)` :110-113：`withoutStrings(css,true)` 后 `/@import/i` 或 fetchesOutsideStrings。**注释原话： "A text check for early feedback. CSS escapes can dodge it; the client check is the guard."** → 不能当边界。
- `THEME_CSS_HOOKS` :119-152（29 条）；`THEME_GUIDE` :155-174 见 §4.4。

### 4.2 `apps/web/src/themeCss.ts`：CSSOM 清洗（真防线，142 行）

`applyThemeCss(css?: string)` :121-142 全流程：
1. `next = css ?? ""`；`if (next === appliedCss) return`（同引用 string 短路）；`themeSheet` 初始 null，第一次 `new CSSStyleSheet()` → **`document.adoptedStyleSheets = [...document.adoptedStyleSheets, themeSheet]`**（:125-129；注释：adopted sheet 顺序在 document 自有之后，且不能含 @import）。每 document 一份（thread pop-out 各自 document）。
2. `themeSheet.replaceSync(withoutFetchingShorthands(next))` → 浏览器 parse/normalize（escape 还原、longhand 展开）→ 再 **`stripFetches(themeSheet)`**（CSSOM 的 normalized value 上判断，CSS escape 在 function 名里诈骗不过 :5-7）。
3. `stripFetches(parent)` :83-104 从后往前：
   - `stripDeclarations(rule)` :68-80：rule.style 存在→倒序 `for item=style.length-1..0` 取 property，`themeCssValueFetches(style.getPropertyValue(property))` 真→`style.removeProperty(property)`；然后 `pendingShorthandFetches(style,false)` 真→删所有 pendingLonghands。
   - `CSSKeyframesRule`：每 frame `stripDeclarations(frame)` :88-89（因为 keyframes 也有 style 但 deleteRule 的签名不同，`isRuleParent`:14-15 排除）。
   - `isRuleParent(rule)`（"cssRules" in rule && "deleteRule" in rule && !(rule instanceof CSSKeyframesRule)）→递归 stripFetches :90-91。
   - `CSSPropertyRule`（@property）：`themeCssValueFetches(rule.initialValue ?? "")`→`parent.deleteRule(index)` :92-94 **原因：注册属性的 initial value 会在 var() 被读时使用**。
   - 非 style 且非 `CSSLayerStatementRule`、非 `CSSNamespaceRule` 的**未知 at-rule → deleteRule** :95-102（白名单；CSSNamespaceRule 有 style rule 存在时 CSSOM 不让 delete，且它不加载）。
4. catch：若 `replaceSync`/strip 抛 → `themeSheet.replaceSync("")` → `appliedCss=""` → 通知所有 listeners → rethrow（:133-139，半清洗 sheet 可能仍 fetch，务必清空）。
5. 成功：`appliedCss=next`→notify（:140-141）。`themeCssListeners` Set（:106）；`subscribeThemeCss` :116-119；`readAppliedThemeCss()` :112-114 返回清洗后的 rule.cssText join("\n")；`themeSheet` module global（:8-9）。
6. 一切 `applyThemeCss` 由 `applyThemePalette` :1828、`applyThemeColorPreview` :1812 调。

### 4.3 `var()` shorthand 绕过（最绕的机制）

问题（`apps/web/src/themeCss.ts:17-23, 40-53, 55-66`）：shorthand 含 `var()` 时 longhand 还没 substitution，`style.getPropertyValue(longhand)===""`（pending）；浏览器在后面的 declaration 覆盖一个 longhand 时，会把原 shorthand 的 `cssText` 藏掉（只有 source 有）。只看 CSSOM 漏掉。处理：
- `pendingLonghands(style)` :19-23：`Array.from({length:style.length},(_,i)=>style.item(i))`（**必须 item()**：Chromium 的 CSSPositionTryDescriptors 按 index 返 undefined）→ filter 非 custom prop 且 getPropertyValue==""。
- `pendingShorthandFetches(style,hiddenFetches)` :45-53：pending 空 false；`themeCssValueFetches(style.cssText)` true→true；`hiddenFetches=false`→false；true 时 `parsedStyles('x{'+style.cssText+'}')` 重新 parse 看哪些 pending longhand 消失（`shown` Set）→有消失→true。
- `parsedStyles(text)` :26-38：new CSSStyleSheet().replaceSync(text) → 收集全部 rule.style（递归 cssRules）。
- `withoutFetchingShorthands(css)` :60-66：**在源码阶段** `themeCssWithoutDeclarations(css, candidate => [...parsedStyles(candidate), ...parsedStyles('x{'+candidate+'}')].some(style=>pendingShorthandFetches(style,true)))` → 把候选（可能带 var shorthand 的声明）整段从 source 删。`replaceSync(withoutFetchingShorthands(next))` 之后再 `stripFetches` 的 `pendingShorthandFetches(style,false)` 收尾。

### 4.4 THEME_CSS_HOOKS（29 条）与 THEME_GUIDE

`packages/shared/src/themeCss.ts:119-152` 的 29 条 selector（title/说明原文）：
`[data-slot="sidebar"]`（app sidebar）、`[data-slot="sidebar-inner"]`（sidebar surface）、`[data-thread-item]`（sidebar thread row）、`[data-slot="project-monogram"]`（project icon letters, svg holds the tile）、`[data-chat-header]`（chat header）、`[data-workspace-area="conversation"]`（chat area behind messages）、`.messages-timeline-scroll`（chat scroller）、`[data-timeline-row-kind]`（chat row such as ="message" or ="work"）、`[data-message-role="user"]`、`[data-user-message-bubble]`、`[data-message-role="assistant"]`、`.chat-markdown`、`.chat-markdown-codeblock`、`[data-chat-composer-form]`、`[data-slot="composer-host"]`、`.composer-tiptap`、`[data-thread-details-card]`、`[data-thread-terminal-drawer]`、`[data-settings-page-scroll]`、`[data-slot="button"]`、`[data-slot="input"]`、`[data-slot="switch"]`、`[data-slot="select-trigger"]`、`[data-slot="dialog-popup"]`、`[data-slot="popover-popup"]`、`[data-slot="menu-popup"]`、`[data-slot="tooltip-popup"]`、`[data-slot="scroll-area-scrollbar"]`、`[data-slot="scroll-area-thumb"]`。
- 注释 :115-118：其他 class 名是 Tailwind utilities 会变；`apps/web` 的 themeCss.test.ts 在某个 hook 从源码消失时会 fail。`themeCssHooks.test.ts` 存在同验。
- `THEME_GUIDE`（shared:155-174）要点原文：themes 只 web+desktop，**mobile 不用**；`canvas`+`accent`（hex）derive full palette，`colors` 覆盖 single roles，`variants.light/.dark` 另一 appearance，**prefer colors over CSS**；CSS 在 app 样式之后；`.dark` 或 `:root:not(.dark)` 分浅深；**不能加载文件**：无 @import，无 image-set()，url() 只有 data:/#id；**背景图**：JPEG/PNG/WebP ≤16MB 放 `<themesDir>/<themeId>.jpg`（或 png/webp）在旁边，CSS 用 `var(--theme-background-image)`，例 `[data-workspace-area="conversation"] { background: var(--theme-background-image) center / cover no-repeat; }`，删文件就没了；**别 embed image in css**（css 限 100,000 字符）；app 规则更 specific 时加 `!important`；**够不到 terminal text、file tree、diff internals**（用 color roles）；native scrollbar 用 `::-webkit-scrollbar(-thumb)`；icons 是 `svg.lucide` 可改 stroke-width/linecap/linejoin；"You cannot see the result. Make small changes, then ask the user how it looks."；撤销：设 `t3-code`（stock）或任意 built-in，空 `current` 指 stock 或无 env theme。`THEME_GUIDE` 由 `t3_theme_read` 的 `guide` 返回。
- 测试：`themeCss.browser.test.ts`（真浏览器/e2e 的 CSSOM 边界：var shorthand、@property、escape、unknown at-rule）、`themeCssHooks.test.ts`（hooks 列表与源码对齐）、`packages/shared/src/themeCss.test.ts`（shared 的文本检查单测）。

---

## 5. UI 与交互

### 5.1 路由、`AppearanceSettingsPanel`（560 行）

- `apps/web/src/routes/_chat.settings.appearance.tsx:1-11`：`createFileRoute("/_chat/settings/appearance")`，`SettingsAppearanceRoute(){return <AppearanceSettingsPanel/>}`。
- `AppearanceSettingsPanel()` :96-560：
  - `useTheme` 解构：`appearanceMode,resolvedTheme,setAppearanceMode,setTheme,setThemeHalf,theme,themeHalves,refreshTheme`（taken into `ThemeLibrary` props :162-174）；`useCustomThemes()`→`customThemes`；`isImportThemeOpen` state :111。
  - **Colors & themes**：`<SettingsSection id="appearance" title={gt\`Colors & themes\`} variant="plain" hideTitle>` → `<div id={searchableSetting("theme").id}>` → `<ThemeLibrary ...>` :160-176。
  - **Interface** :178-555 顺序：
    - **Contrast** slider :179-225：`settings.appearanceContrast`，`MIN/MAX_APPEARANCE_CONTRAST`（step 5），输出 `%`，仅整数夹值；reset；style 用 `--settings-slider-progress` + `--settings-slider-fill-offset` :143-159；`appearanceContrast.ts:1-10` 的算法：`--appearance-contrast-base: min(contrast,100)%`, `--appearance-contrast-boost: max(contrast-100,0)%`（border 的 boost 除4，读文件 :1-10）。
    - **Glass opacity** :227-271（step5）。`sharedPanelWidth` Switch :273-293。`chatWidth` Select :295-326（comfortable default/wide/full）。`htmlPreviewWidth` Select :327-366（chat default/wide/full）。`ThreadDetailsItemsRow`/`SidebarRowLayoutRow` :367-368。`effortDisplay` Select :369-401（label 字 default / bars）。`mathRenderingEnabled` Switch :402-426。
    - `<AdvancedSettings>` :427-554 包：`panelAnimationDurationMs` range :434-484（`PanelAnimationsPreview` + step25）；`environmentIdentificationMode` select :485-526；`persistComposerContextStrip` Switch :527-553（“Keep composer context visible in active threads”）。`<TypographySection/>` :557（另文件）。
  - 关键 `searchableSetting(...)` id 用于 Settings 搜索。`settings` from useSettings; 各 reset按钮 `SettingResetButton`。
- 文件完整读到的行号如上；`AppearanceSettingsPanel` start :96。

### 5.2 `ThemeSettings.tsx`（1049 行）：ThemeLibrary、卡片、模式切换

- 导出/常量：`MAINTAINER_THEMES` :59；`collectionVariantLabels` :67；`downloadThemeFile` :82（Blob→a.click），`ThemeVariantTooltip` :92，`ThemeLibraryCard` :106，`CustomThemeCollectionCard` :463，`ThemeLibrary` :542。
- **Appearance mode**：`aria-label="Appearance mode"` group :719-760，三按钮 System/Light/Dark→`setAppearanceMode(...)`；`mode === "system" ? System : ...`。含 `aria-label` "Follow the system appearance"/"Use light mode"/"Use dark mode" :724-729。
- **主题分段**：标准/`STANDARD_THEME_CARDS`（std 主题、light+dark）+ `BUILT_IN_THEMES` + environment themes + custom（:782-866 的 onDuplicate 等 per-theme）。
- **ThemeLibraryCard** :106-462：
  - 根 `data-theme-library-card={theme.id}` :164；上半 `ThemePreviewCircles`（浅/深两块），aria "Light and dark theme variants" :171；`modeLabel` light/dark :198。
  - **两 half 的按钮**：:203-210、:270-282：aria 文案 `Choose light/dark variant, N options, currently ...` / `Use light variant, currently {label}`；onClick→`onUseVariant`→父层 `setThemeHalf(mode,id)`:452-457（`Use the first variants for light and dark` / `Use for both light and dark` / `Use for light mode only` / `Use for dark mode only`）。
  - 主按钮 :333-340：`Use {collectionLabel}, {theme.label} variant, currently active` / `Use {theme.label} theme, currently active`→`setTheme(theme.id)`。
  - 操作菜单 :355-450：`Duplicate {label}`（:357-）、`Edit {label}`（:383-）、`Export theme file`（:405-）、`Remove ...`（:423-、`Remove themes` for collection）→ `onDuplicate`, `onEdit`, `onDownload`, `onRemove`。`onDuplicate` 会从 `seedName` copy；`onDownload` 序列化。
  - disabled/隐藏逻辑/`variantNavigation`（collection 多 variant 同卡片）。
- **底部按钮**：`Create theme` :901；`Import` 按钮 onClick `onImportOpenChange(true)` :903-910 → `<ThemeImportDialog open isImportOpen onOpenChange... onImported ... onImportedMany>` :910-963（toast 文案 :936-961 "`${label} added` / It’s now your light theme./It’s now your dark theme./It’s now active." ）。`onImportedMany` :911-921。
- **Remove 确认 dialog** :969-1042：single 文案 `Remove “{label}”?` "You can bring it back anytime by importing its JSON file."；collection 可 check 多个 variants → `Remove selected ({count})`；`canRemoveCollection` :580、`themeIdsToRemove` :576、`handleRemoveTheme` :610-618。toast :588-599。
- 其他：`ThemeLibrary` 内 state 如 `themeIdsToRemove`; `search` 在 `ThemeSearchSection` 参与渲染过滤；`getThemeDefinition`/`themeAllowsSidebarArtwork` imported。
- `ThemePreviewCircles.tsx`：卡片用的小圆预览（传 theme 的预览色，绘 light/dark 两个圆）。`ThemeWireframe.tsx`：编辑器全尺寸 wireframe 预览（用当前 draft CSS 变量）。
- `ThemeSearchSection.tsx`（130 行）：ThemeLibrary 顶部搜索框：filter theme cards；`ThemeSearchSection.test.ts` 存在并测匹配。

### 5.3 主题编辑器：`themeEditorStore.ts`、`ThemeEditorPanel.tsx`、`themeInspector.ts`

**store（themeEditorStore.ts）**：
- zustand 风格 store：state `{session: null | {editingThemeId: string|null; seedThemeId: string; seedName: string; initialAppearance: ThemeAppearance; id:number}, ...}`；`nextSessionId` 递增。`open(...)`、`close()`、`toggleThemeEditorForTheme(snapshot)`：若已 session 开→close；否则 `activeThemeId = snapshot.themeHalves?.[snapshot.resolvedTheme] ?? getThemeDefinition(snapshot.theme)?.id` → 设置 `seedThemeId`，`editingThemeId:null`（新建 from seed）→ `open`；`toggleThemeEditor()` 由 `themeEditor.toggle` shortcut 调。`ThemeEditorHost` 消费 store 并渲染。
- `ThemeEditorHost.tsx`: 在 app 层挂单例 `<ThemeEditorPanel/>`；session 关闭时 `refreshTheme()` 或 re-apply；theme 变更（refreshTheme）→ preview 保留。`openThemeEditor(snapshot)` 入参具体见源码。

**Panel（1394 行）状态机**：
- `ThemeEditorPanel` :360-659：state `activeAppearance`、`colorsByAppearance`、`syntaxByAppearance`、`css`、`name`、`advanced` 等（:365-386 `useState`）；`seededOpen` 从 seed 生成初始（:402-435）；merge target（:437-479）；**draft preview effect :485-494** 调 `applyThemeColorPreview(colorsByAppearance[activeAppearance], activeAppearance, previewSyntax, cssForSave)`；cleanup :497-502 `refreshTheme()`；`updateColor` :504-528（guided 时 `updateThemeColorFamily` 重算 family；advanced 只 set role）；`startColorEdit`/`cancelColorEdit` 快照 :530-547；`selectThemeRole` :549-564；**usage highlight effect** :590-648：`MutationObserver` + `MIN_REFRESH_INTERVAL_MS=500` 防抖，用 `themeInspector.highlightThemeRoleUsage(role)`；**inspector effect** :651…：`startThemeInspector(...)` 返回 cleanup；`advancedtoggle` :773-1050；save :814-960：
  - 构建 ThemeDefinition：id = editingThemeId ?? `themeIdFromName(name)`，label=name.trim，appearance=activeAppearance或base，colors base、variants 另一 appearance, syntax…, css, managed flag；
  - 调 `updateCustomTheme`（编辑）或 `installCustomTheme`（新建）；成功后设置当前主题并 `refreshTheme()`，toast 提示。
  - validation name/id unique (catch messages).
  - UI :1200-1394：header name input, appearance tabs light/dark, color role list with `ThemeColorField`, syntax section, CSS `<ThemeCssEditor>` :1329-1342, advanced toggle 等。
- **color picker（ThemeColorPicker.tsx）**：
  - `THEME_ROLE_LABELS` :11-26（camelCase→英文：accentSurface→Accent surface 等，共 61 role 的可读名）；`getThemeRoleLabel` :28-35 fallback 将 camelCase 拆词。
  - `createFrameCommitter` :83-106：requestAnimationFrame 合帧的提交器（drag 高频不会每 move 都 setState；popover close/unmount flush、Escape cancel）。
  - `ThemeColorPickerPanel` :110-249：HSV 方形色面 + 色相 slider + HEX/RGB 输入，hue 持久保留（切换饱和度时 hue 不丢）。
  - `ThemeColorPicker` :252-335（popover 包装）。
  - `ThemeColorField` :337-430：row 的 swatch button→picker，hex input（`aria-invalid`；短 hex 在 blur 才 commit :409-418；focus 设 draft），`data-theme-color-role`，右侧按钮 `Show/Hide usage` :381-391 → 触发上方 usage highlight。
  - **没有 EyeDropper API**：`grep Eyedropper` 全仓零；所谓吸管=面板的 `isInspecting`（:23-43 `findThemeRoleAtPoint`）：全局 `pointermove`→`document.elementFromPoint`→`readThemeRoleFromElement` 反查该点实际使用的 `--app-theme-*` role → 选中其 `ThemeColorField`。涉及 `themeInspector.ts`。
- **themeInspector.ts（~524 行）**：
  - 导出 `ThemePaintKind`（"color"|"image"...）等类型；`readThemeRoleFromElement(element)`（:183-260）：逐 `getComputedStyle(element).getPropertyValue('--app-theme-*')` 反查该元素用某 role 的 DOM 断言（按 candidate map）。
  - `THEME_UTILITY_ROLES` / `THEME_ROLE_TOKENS`：从 Tailwind className 的每个 class 查 token 名（`:300-...`）。
  - **借用 CSS custom-property 的 probe**：`withThemeTokenProbeSession` / `themeTokenProbe`（:1-130 的 exported）临时写 `data-theme-token-probe`+ sentinel `#01fea7`/`#fe01a7` 的 CSS 自定义值，通过 computed style 是否变化判断该元素归因于哪个 token——不消光/不真改用户主题。`startThemeInspector` 在 `pointermove`上找 element→role，临时 highlight/设置。
  - `highlightThemeRoleUsage(role)` 做 row usage 的 DOM 高亮并返回 cleanup；`stopThemeInspector`。
  - 相关测试：`themeInspector.browser.test.ts`（仓库内存在）。
- **ThemeCssEditor.tsx（129 行）**：textarea :82-99；Tab 缩进、Shift+Tab 反缩进、Escape 释放 Tab 键 :32-77；Enter 自动沿用缩进 :71-76；Ln/Col 位置 :15-21；`Clear CSS` :115-126；hint；最大长同 theme css。
- **快捷键/命令面板**：`packages/shared/src/keybindings.ts:99-101`：`{key:"mod+alt+a",command:"theme.select",when:"!terminalFocus"}`、`{key:"mod+alt+shift+a",command:"appearance.cycle"}`、`{key:"mod+alt+shift+t",command:"themeEditor.toggle"}`。`apps/web/src/shortcuts/commandPaletteCommands.ts:73-97` appearance.cycle 按 `APPEARANCE_OPTIONS` 循环 `system→light→dark` 并 toast；:98-102 theme.select 打开命令面板「Change theme」；:103-108 themeEditor.toggle 调 `toggleThemeEditorForTheme(getThemeSnapshot())`。`CommandPaletteThemeItems.tsx:58-176 useCommandPaletteThemeItems` 生成「Change theme」子菜单（STANDARD_THEME_CARDS+built-ins+custom+env 去重；单外观→`setThemeHalf(mode,id)`，双外观→`setTheme(id)`；appearance 3 项；切换 editor 命令）。

### 5.4 导入 VS Code 主题 / OpenVSX

- `apps/web/src/vscodeThemeImport.ts`（~500+ 行）：
  - 接受 VS Code color theme 的 JSON：`colors` 大表（`editor.background`, `editor.foreground`, `editorWidget.background`, `editorError.foreground`, `list.activeSelectionBackground` …）和 `tokenColors` 的 scope→style 列表。
  - 映射：`editor.background → canvas`、`editor.foreground → text` 等语义 Role；其它色（accent 等）从 UI 色里选代表性；无候选 fallback；`ThemeSyntax`：`tokenColors` entries 对每 scope 取 color/fontStyle→ `font_style`、fontWeight→font_weight，生成 `ThemeSyntax` 并按 appearance 分。
  - `parseVSCodeTheme`/`parseVSCodeThemeFile`/`readVSCodeThemePackage`（读取 extension `package.json` `contributes.themes[]`）：同一扩展多个主题共 `collection={id:"open-vsx:..." or ext id,label:displayName}`。`themeIdFromName` 幂等。
  - `vscodeThemeImport.test.ts` 覆盖映射与 invalid 输入。
- `apps/web/src/openVsxThemes.ts`（855 行）：`OPEN_VSX_SEARCH_URL="https://open-vsx.org/api/-/search"`；搜索接口 → 候选 displayName/publisher/version/download URL；用 `jszip` 解 `.vsix` → 读 `extension/package.json` → `readVSCodeThemePackage` → 主题列表。常量：`MAX_VSIX_BYTES=20 MiB`、`MAX_SEARCH_BYTES=512 KiB`、`MAX_UNCOMPRESSED_BYTES=100 MiB`、`MAX_ZIP_ENTRIES=5_000`、`MAX_THEMES_PER_EXTENSION=40`、`SUPPORTED_LICENSES` 白名单、`sha256` 校验；有 `openVsxThemes.test.ts`、`openVsxThemes.browser.test.ts`。
- `ThemeImportDialog.tsx` 1-340：Dialog 两来源页：文件（`<input type=file accept=".json">` 拖拽）和 VS Code 市场（搜索框 debounce→openVsxThemes→list）；选择→`parseVSCodeTheme`→`installCustomTheme`；错误显示在各 tab；loading；`onImported(theme)`/`onImportedMany`。有 `ThemeImportDialog.browser.test.tsx`。
- `ThemeImportDialog` 的 aria/tabs 等。经 `ThemeLibrary` 的 Import 按钮开。

### 5.5 其他界面点

- `ThemePreviewCircles.tsx`：卡片顶上的浅/深圆点（两半 preview 用 theme preview colors）；`ThemeWireframe.tsx`：编辑器的整页线框预览（CSS vars 渲染）；`ThemeSearchSection.tsx`：Library 搜索条（filter 逻辑测试）。
- Theme 页面搜索索引：多处 `searchableSetting("setting-appearance-contrast")` 等。
- Settings UI 的暗色：`document.documentElement.classList.toggle("dark")` 由 useTheme applyTheme。

---

## 6. 颜色 / 对比度算法

全部在 `apps/web/src/themePalette.ts`（以及更小的 `appearanceContrast.ts`）。要点：自己实现 OKLCH，不是库的 `color`。
- 主要函数与行号：`convertToOklch = converter("oklch")` :527；`parseThemeColor` :529-549；`formatThemeColorNumber` :551-554；`formatOklchThemeColor` :556-560；`toCanonicalThemeColor` :562-565；`themeColorToHex` :567-578；`parseThemeRgbColor` :580-583；`themeRgbToHexColor` :585-593；`themeRgbToThemeColor` :595-597；`decodeThemeColors` :599-611；`canonicalizeThemeDefinition` :613-628。
- 颜色数学：
  - `themeRelativeLuminance(color)` :642-649；`srgbChannelToLinear` :651-654；`linearChannelToSrgb` :656-660；`themeContrastRatio(a,b)` :1017-1023（WCAG: (L1+.05)/(L2+.05)）。
  - `themeRgbToOklch` :662-673；`oklchToRgbUnclamped` :675-687（OKLab→linear→gamma）；`mapThemeOklchToSrgbGamut` :689-711（gamut map）；`themeOklchToRgb` :713-720；`themeOklchToThemeColor` :722-724。
  - `solveOklchLightness` :726-754：保持色相/彩度，二分 L 直到对目标 surfaces 的对比度满足 `minContrast`。`readableThemeColorOn(color,surface,minContrast)` :756-768 用它返回可读色（用于 message action 等）；`contextChipAccentWithHueOf` :772-780。
  - `readableThemeForeground(background)` :1025-1036（固定 `THEME_LIGHT_FOREGROUND={255,250,255}` vs `THEME_DARK_FOREGROUND={36,21,35}` 选较大对比，或白/黑）；`readableThemeText` :1038-1061；`standardMutedThemeText` :1066-1075（常量 `STANDARD_LIGHT_MUTED_CONTRAST=4.705`/`STANDARD_DARK_MUTED_CONTRAST=5.082` :1063-64）。
  - `createVividThemeColors(appearance, canvas, accent)` :881-1016：从两个 16 进制种子生成 61 色。设计：canvas/accent 原值保留为 oklch（`colors.canvas`/`accent` 必须 toMatch /^oklch\(/ 且 `themeColorToHex` equals input，themePalette.test.ts:114-118）；text→对 canvas contrast ≥7；textMuted ≥4.5 且 <5.5；placeholder vs surfaceRaised ≥4.5；accentForeground vs accent ≥4.5；message/action/... 各自 ≥4.5；`update` 的 asHex == accent；error 必 red-ish（red>2*green, red>2*blue）等（test :119-160）。用 `updateThemeColorFamily` :1081-1277 在 guided 编辑时重算关联 family（改一个 seed role 会从它重新推导 related role；这是 guided vs advanced 的差别 — advanced 只改单 role）。
  - `getDefaultThemeColors(appearance)` :1077-1079 → standard 的 61 色（`getStandardThemeColors` :489-508）。`getStandardPaintedThemeColors` :506-508。
- `appearanceContrast.ts`（10 行左右）：`--appearance-contrast-base: min(contrast,100)%`; `--appearance-contrast-boost: max(contrast-100,0)%`（border boost 1/4）；设置界面用：`style={{"--settings-slider-progress":...}}`（AppearancePanel :143-159）。
- **测试口径（可引）** `themePalette.test.ts:119-160`：`createVividThemeColors` 的对比度阈值——text/canvas ≥7、textMuted/canvas ≥4.5 且 <5.5、mutedForeground/muted ≥4.5、placeholder/surfaceRaised ≥4.5、accentForeground/accent ≥4.5、searchMatch pair ≥4.5、messageActionForeground/messageAction ≥4.5、messageForeground/messageSurface ≥4.5、secondaryForeground/secondary ≥4.5、sidebarForeground/sidebar ≥4.5、errorForeground/errorSurface ≥4.5、error vs #fff ≥2.5、warning 色相判断。其它测试 `themePalette.test.ts:163-191` 测 variants/serialize/resolve…；此外全套 `themePalette.test.ts` 376 行。
- 非颜色算法：`themeIdFromName` 做 Unicode 正规化（测试 `Cafe\u0301 Noir` 与 `Café Noir` 同 id；非拉丁生成 `theme-[a-z0-9]+-...`）:1335-1356。`withInstalledThemeId` 只在旧 id 匹配“旧 id 或同 name”时保留旧 id（:1358-1371）。
- 结论：不要误以为有第三方 color 库；光 `themePalette.ts` 是 1935 行，其中 :510-1277 几乎全部是颜色数学与生成器。可移植切片就是这段（依赖很少，纯函数）。

---

## 7. 与 T3 强耦合 vs 可独立复用

### 7.1 强耦合、不能直接搬到别的应用

1. **CSS 变量 vocabulary**：所有 `--app-theme-*`（61 个）名字 + `APP_THEME_VARIABLES` 映射；`--context-chip-message`/`--context-chip-invalid`/`--theme-background-image`；`--app-chrome-background`；`--appearance-contrast-base/boost`；`--settings-slider-*`。移植必须重命名或提供 layer。
2. **`apps/web/src/index.css:1450-1514` 的整块 token 映射**：`--background:var(--app-theme-canvas)`、`--primary←messageAction`、`--accent←accentSurface`、`--ring←focus`、`--destructive←error`… T3 自己的 shadcn/Tailwind token 语义。丢掉它 palette 只写出来没人用。还有 `[data-theme-token-probe]` 的 transition:none :1516-1523。
3. **DOM hooks / Tailwind**：29 个 `THEME_CSS_HOOKS` 里的 `data-slot="button|input|switch|select-trigger|dialog-popup|..."` 是 Radix/shadcn + T3 UI 约定；`.chat-markdown`,`.composer-tiptap`,`.messages-timeline-scroll` 等类名；`data-theme-id` / `data-theme-selected` 开关选择器。别的应用没有。
4. **React 状态生态**：`useTheme` 的 `useSyncExternalStore` + module singleton；`useCustomThemes`/`useEnvironmentTheme`/`useDefaultTheme`；TanStack Router route；`themeEditorStore` 的 zustand store；`themeEditorStore` 与 `ThemeEditorHost` 挂载关系；各种至 `ThemeEditorPanel` 内部 hooks (React)。
5. **桌面/Electron**：`window.desktopBridge.setTheme`（preload IPC 类型 Pick<DesktopBridge,"setTheme">）、`apps/desktop/src/electron/ElectronTheme.ts` 的 `nativeTheme.themeSource`、Linux portal watcher、`shouldUseDarkColors`。浏览器没有。
6. **服务端资产**：`environment-theme-background` resource 的 `assetEnvironment.createUrl`、`connection.httpBaseUrl`/`resolveAssetUrl`、`executeAtomQuery`、server 的 `environmentThemes` 广播、`~/.t3/userdata/themes` 定位、revision（ino/size/mtime）从服务端算。别家没有这个 asset protocol。
7. **server/CLI/MCP**：`apps/server/src/environmentTheme.ts` 文件 watcher + `ServerConfigStreamEnvironmentThemesUpdatedEvent`；`cli/theme.ts` 的 `--base-dir`、settings 路径；`mcp/toolkits/theme/tools.ts`/`handlers.ts` 的 `McpToolAccess`/`ThreadCommandExecutor.withLock`/`McpInvocationContext`。只适用于 T3 的 server agent。
8. **OpenVSX 下载**：`openVsxThemes.ts` 的 network/VSIX zip/unzip/`package.json contributes.themes` 解析；`vscodeThemeImport.ts` 的 VS Code theme key 语义（T3 没有 VS Code 的 token context）。配套扩展 id `open-vsx:` collection 约定。
9. **T3 内置色板/ID**：`T3_CHAT_THEME`、`T3_CODE_LIGHT_THEME_COLORS` 等 5+2 套 hard-coded；mobile 的 `t3-code`；`RESERVED_THEME_IDS` 的 legacy 旧 id。可拿去改。
10. **其它产品决策**：`managed` guided editor 的 `updateThemeColorFamily` family graph、`sidebarArtwork`、`collectionVariantLabels`、setting 的 `appearanceContrast` 增量（T3 UI 的 slider）。都 T3 专用。

### 7.2 纯逻辑、可独立复用（建议封装清单）

| 可复用单元 | 入口 | 依赖 |
|---|---|---|
| 颜色 parse/规范化/OKLCH/对比度 | `themePalette.ts:510-1277` 的 `toCanonicalThemeColor`, `themeColorToHex`, `themeContrastRatio`, `readableThemeColorOn`, `solveOklchLightness` | 无 DOM，纯函数（仅依赖一个 `converter("oklch")` 的culori 类似物） |
| 调色板生成器 `createVividThemeColors(appearance,canvas,accent)` | :881-1016 | 纯函数 + 大量对比度 test 当 spec（`themePalette.test.ts:98-160`） |
| `ThemeFile` schema + `parseThemeFile`/`serializeThemeFile`/`themeIdFromName` | :1609-1723、:1335-1371 | 纯函数（需要 effect/schema 的 trivially 可换） |
| `THEME_CSS_HOOKS` 的清单本身 | shared:119-152 | 只是字符串；别家需自己跟 UI 对齐 |
| CSS 清洗算法 | `packages/shared/src/themeCss.ts` 全部（fetch 检查、tokenize、withoutDeclarations）；`apps/web/src/themeCss.ts` 的 `applyThemeCss`/`stripFetches` | 需要浏览器 CSSOM (`CSSStyleSheet`, `CSSPropertyRule`)；是可完整复制的非 UI code |
| palette→CSS var map | `APP_THEME_VARIABLES` 表（别名替换即可）；`getThemeColorVariable` | 纯数据（只跟你的 CSS 系统耦合） |
| resolve 逻辑 | `resolveThemeAppearance`/`resolveDesktopTheme`/`parseThemeHalves`/`resolveThemeHalf` | 纯函数（依赖 getThemeDefinition 查表会耦合，可注入） |
| 算法测试用例 | `themePalette.test.ts` 的阈值断言、`themeCss.browser.test.ts` 的边界 case | 无（spec） |
| 主题对比度/`contextChipVariables` | :782-830 | DOM 只最后 setProperty；计算可纯。 |
| VS Code theme→ThemeFile | `vscodeThemeImport.ts` 的纯 map（不动 OpenVSX） | 依赖它的 color key 语义，但可改表。 |

### 7.3 “最容易被忽略”的机制细节（给回复用）

- **`applyThemePalette` 不管 `.dark` 也不管 `theme-halves` 的解析**：`useTheme.applyTheme` 才是调用者（useTheme.ts:329-333 先 `resolveThemeHalf(...)` 再 `applyThemePalette`，后 toggle dark），另有 `preservePreview` guard 于 `data-theme-id === "__preview"`（:317-319）。直接调用 `applyThemePalette(theme, 'dark')` 得到 `--app-theme-*` 里按 dark 取的色但 root 没有 `.dark` class → index.css 里的 `.dark` 结构规则不生效，两者会错位。
- **CSS 的第一道文本检查是假的**：`themeCssLoadsRemoteFiles` 的注释直接说 escapes 可绕、client check is guard（shared:109-113）。真防线依赖浏览器把 `replaceSync` 规范化后的 CSSOM 再删（`apps/web/src/themeCss.ts:121-142`），以及 `withoutFetchingShorthands` 预先从源码删掉可被 later longhand 覆盖隐藏的 var() shorthand（:55-66），还有 `CSSPropertyRule.initialValue` 这种会被 var() 读取的隐藏入口（:92-94）。
- **`setTheme` 会把整张 `theme-halves` 删掉，且在删之前先把当前 appearance mode 落盘**（useTheme.ts:528-542 的注释原话“Save the current mode first; inferring it from the new theme can switch dark to light.”），所以选一个整主题不会让暗色模式莫名变亮：旧 `appearanceMode` 留住了；但若是你之前用 halves 的混搭，它被清除（`setTheme` 语义 = whole theme replaces mix）。另启动脚本把相同决策重写一遍（index.html）且 `themeBoot.test.ts` 7 case parity——改 resolver 不记得改 boot 就闪。
- 其它同样容易漏的点：`--primary` 是 messageAction 不是 accent（index.css:1465-1470）；t3-code 是 mobile default 不是 built-in（shared:1-5）；`terminalSelection` 的 CSS var 名多 `-background`（:1784）；`getThemeColorsForMode(palette, mode) ?? palette.colors` 会把不支持 mode 的调用回退 base（:1834）；context chip 两个派生变量不在 61 role 里（:782-830）。

---

## 8. 关键文件索引

| 路径 | 一句话职责 |
|---|---|
| `packages/shared/src/themePalettes.ts` | 61 个 role 常量、ThemeDefinition/ThemeSyntax 类型、5 套 built-in 色板（935 行）；getThemeColorsForAppearance 末尾 |
| `apps/web/src/themePalette.ts` | 核心（1935 行）：ThemeFile 类型/parse/serialize、custom library、颜色数学、`applyThemePalette`、resolve 逻辑、storage keys |
| `packages/shared/src/themeCss.ts` | CSS 文本级 fetch 检查 + THEME_CSS_HOOKS(29) + THEME_GUIDE（174 行） |
| `apps/web/src/themeCss.ts` | CSSOM 清洗 + adoptedStyleSheets 应用（142 行） |
| `apps/web/src/themeBackground.ts` | 环境主题背景（--theme-background-image）fetch→blob→objectURL（127 行） |
| `apps/web/src/hooks/useTheme.ts` | ThemeSnapshot、useTheme、setTheme/setThemeHalf、system 监听、desktop sync（677 行） |
| `apps/web/src/hooks/useCustomThemes.ts` | 订阅 `t3code:themes:v1` 库 |
| `apps/web/src/hooks/useEnvironmentTheme.ts` | 订阅 server environment themes → refresh |
| `apps/web/src/hooks/useDefaultTheme.ts` | server `defaultTheme` 的一次性（per environment）应用（含 token key） |
| `apps/web/index.html` | `<head>` inline themeBoot 脚本 :13-394 + `<style>`/meta（防闪） |
| `apps/web/src/themeBoot.test.ts` | boot 与 `resolveThemeAppearance` 的 7 组 parity + splash 断言（225 行） |
| `apps/web/src/components/settings/AppearanceSettingsPanel.tsx` | Settings→Appearance 整页（560 行）：ThemeLibrary + Interface + Advanced + Typography |
| `apps/web/src/components/settings/ThemeSettings.tsx` | ThemeLibrary 主题卡片网格、appearance mode 三按钮、导入/导出/删除 dialog（1049 行） |
| `apps/web/src/components/settings/ThemeEditorPanel.tsx` | 主题编辑器（1394 行）：draft preview、颜色 role 列表、syntax、CSS、advanced、save |
| `apps/web/src/components/settings/ThemeEditorHost.tsx` | 挂载 ThemeEditorPanel 的 host |
| `apps/web/src/components/settings/themeEditorStore.ts` | 编辑器 session store（open/close/toggle） |
| `apps/web/src/components/settings/themeInspector.ts` | 屏幕取色（非 EyeDropper）：role 反查 + usage highlight + token probe |
| `apps/web/src/components/settings/ThemeColorPicker.tsx` | 色 role 标签、HSV picker、hex 输入（430 行） |
| `apps/web/src/components/settings/ThemeCssEditor.tsx` | 自定义 CSS textarea（Tab 缩进、行列号，129 行） |
| `apps/web/src/components/settings/ThemeImportDialog.tsx` | 导入对话框（文件/OpenVSX，340 行） |
| `apps/web/src/components/settings/ThemePreviewCircles.tsx` | 卡片两半预览色圆点 |
| `apps/web/src/components/settings/ThemeWireframe.tsx` | 编辑器 wireframe 预览 |
| `apps/web/src/components/settings/ThemeSearchSection.tsx` | ThemeLibrary 搜索框（130 行）+ test |
| `apps/web/src/components/settings/themeEditorStore.ts` | （同上） |
| `apps/web/src/routes/_chat.settings.appearance.tsx` | 路由（11 行）→ AppearanceSettingsPanel |
| `apps/web/src/vscodeThemeImport.ts` | VS Code color theme JSON → ThemeDefinition/ThemeSyntax（~500 行） |
| `apps/web/src/openVsxThemes.ts` | OpenVSX registry 搜索/下载 VSIX/读 contributes.themes |
| `apps/web/src/appearanceContrast.ts` | appearanceContrast → CSS 变量（10 行） |
| `apps/web/src/appearanceFonts.ts` | 字体栈/字号（外观）辅助 |
| `apps/web/src/themePalette.test.ts` / `themeCss.browser.test.ts` / `themeCssHooks.test.ts` | 对比度阈值、CSSOM 边界、hook 存在性 测试口径（376+/…） |
| `apps/web/src/index.css` | `--app-theme-*` 的消费：:1450-1514 token 大映射；:1516-1523 probe；标准 :root/.dark 定义 |
| `apps/server/src/environmentTheme.ts` | server 端 themesDir scan/watch/环境主题 service（~600 行） |
| `apps/server/src/cli/theme.ts` | `t3 theme set/clear/show`（599 行） |
| `apps/server/src/mcp/toolkits/theme/tools.ts` | MCP `t3_theme_read`/`t3_theme_set` 定义（74 行） |
| `apps/server/src/mcp/toolkits/theme/handlers.ts` | MCP handlers（108 行） |
| `packages/shared/src/themePreview.ts` | 主题预览 wireframe 配色等（shared） |
| `apps/desktop/src/electron/ElectronTheme.ts` | Electron `nativeTheme` 服务：native 标题栏跟随 / Linux watcher |
| `packages/contracts/src/server.ts:1031-1083` | EnvironmentThemeFile/EnvironmentTheme/EnvironmentThemeColor/THEME_CSS_MAX_LENGTH schema |
| `packages/shared/src/keybindings.ts:99-101` | theme.select / appearance.cycle / themeEditor.toggle 默认快捷键 |
| `apps/web/src/shortcuts/commandPaletteCommands.ts:73-108` | theme 的 command palette 命令 |
| `apps/web/src/components/.../CommandPaletteThemeItems.tsx` | 「Change theme」子菜单生成（58-176） |

---

## 附：可直接引的关键数字

- `THEME_COLOR_ROLES.length = 61`（shared:30-92）
- `THEME_FILE_VERSION = 1`（themePalette:52）
- `THEME_CSS_MAX_LENGTH = 100_000`（contracts:1047；themePalette:158 判）
- 背景图上限 16 MB、主题 JSON ≤616,000、共 ≤32 文件/总 2 MB（environmentTheme.ts:17-55）
- 重置阈值：`CONTEXT_CHIP_CONTRAST=5`（themePalette:782）、test 阈值 7 / 4.5 / 4.5 / 2.5 等（themePalette.test.ts:119-160）、`STANDARD_LIGHT_MUTED_CONTRAST=4.705` / `STANDARD_DARK_MUTED_CONTRAST=5.082`（:1063-1064）
- 存储 key：见 §3.1；`THEME_PREVIEW_ID="__preview"`（:1793）
- `RETRY_DELAYS_MS=[1000,2000,4000,8000]`（themeBackground:13）
- `MIN_REFRESH_INTERVAL_MS=500`（ThemeEditorPanel: ~590-648 usage）
