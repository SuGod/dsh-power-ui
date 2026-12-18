# T3Code 主题设置 · 详细开发计划方案（dsh-power-ui）

- 文档编号：PUI-T3THEME-PLAN-001
- 制定日期：2026-12-18
- 状态：**规划稿（待评审，未改产品代码）**
- 依据：[《T3Code 主题设置功能调研与 dsh-power-ui 实现可行性评估》](./t3code-theme-settings-research.md)（下称「评估文档」，415 行）
- 基线：DSH 0.3.0-rc.4 安装包源码；T3Code `pingdotgg/t3code@187fa2c62fd05a4e1e2ec5c04cb011072082f22b`
- 适用范围：`dsh-power-ui` 客户端的 **T3Code 主题设置（P0）**

> 阅读约定：**必须 / 禁止**为实现时应遵守的约束；**建议**可依评审结论调整。
> 评估文档里的数字与本计划冲突时，以评估文档所引的现场源码为准。

---

## 1. 执行摘要

**结论：采纳评估文档 §4.1 的「方案 A：只做 token 覆盖层」，以 P0 范围立项。**
在工作量 1–2 人日以内交付「5 个 T3Code 内置主题的浅/深色色板 + 关闭（DSH 原生）」的单选组，
通过 DSH 一等公民的 `ctx.theme.overrideTokens(source, tokens)` 生效，**不修改 DSH 的 ThemePreference，
不改变布局、字体与圆角**。P1 另议，不在本次承诺内。

**一句话实现**：在 dsh-power-ui 自己的 `PowerUiSettings` 里新增 `t3ThemePreset`（默认 `off`）；
当用户选中某个预设时，用静态映射把该预设的 T3 61 role 色板翻成
`{ '--dsw-alias-*': { light: '#…', dark: '#…' } }`，调
`ctx.theme.overrideTokens('dsh-power-ui/t3-theme', overrides)`，并保存它返回的 disposer。
选「关闭」/ 卸载 / 禁用时调 disposer——DSH 原生颜色原样回来。

**关键决策（评审请逐条确认）**：

| # | 决策 | 为什么（不这样做的代价） |
|---|---|---|
| D-01 | 用 **`overrideTokens(source, tokens)`**，不用 `register()` / `setTheme()` | `register` 只做进程内注册且 `setTheme(customId)` 的 preference 不进 `isThemePreference` → 不持久化，刷新即丢；`overrideTokens` 按 source 分层、天然带 disposer、一次能给 light+dark 两份。 |
| D-02 | **只覆盖颜色 token，仅 `--dsw-alias-*`（及公开 inspect 的 `--dsw-specific-sidebar-fill`）** | T3 的 61 role 本体就是颜色字典；`--dsw-static-*` 是派生源，覆盖它会破坏整张调色；布局/字形不是 T3 主题的内容。 |
| D-03 | 预设存在 **dsh-power-ui 自己的 settings**（`t3ThemePreset`） | 不能借 DSH `ui-theme`：`setTheme('grove')` 抛 `theme "grove" is not registered`，registered theme 不持久化。 |
| D-04 | **不订阅 `theme/change` 来做 apply**；只在 `store.subscribe` 里 sync | `overrideTokens` → `publish()` → `theme/change` → 若回调再 sync 就自我循环（每次新建 seq）；靠 last-applied 缓存 + 单入口杜绝。 |
| D-05 | P0 用 **一个** `t3ThemePreset` 对 light/dark 同时生效 | `composeActive` 的 `{light,dark}` 两值会自动跟 `active.colorScheme`（DSH 的 light/dark/system 照常用）；「明暗各选一个」的 P1 halves 另做。 |
| D-06 | P0 只做 5 个 T3Code 内置预设的**静态色板**，不做 JSON 导入、两色生成器、自定义 CSS、语法高亮、背景图 | 前者可静态映射、无数运行时未知；后者 DSH 无公共 API，详见评估 §3.3 no-go 表。 |
| D-07 | `ctx.theme` 缺席 → **UNAVAILABLE 降级**：卡片 disabled + 一行提示，不 throw | 插件顶层 `inject` 只有 `slots`；可选服务必须 nested `ctx.inject(['theme'], …)`，CLI/headless 不得被 block。 |

**P0 交付表面（建议验收一句）**：设置 → Power UI → 「T3Code 主题」组：6 张卡片（关闭 / T3 Chat / Grove / Ocean / Ember / Iris），
点击即生效且持久；浅色→深色自动换色；「恢复默认」只清本组；卸载后 `body.style` 无 `--dsw-alias-*` 残留。

---

## 2. 目标、范围与优先级

### 2.1 目标（可测）

1. 让 dsh-power-ui 的用户在 DSH 设置里**一键换上 T3Code 的 T3 Chat / Grove / Ocean / Ember / Iris 色板**。
2. 颜色只覆盖 DSH 语义 alias，不碰结构与排版 → 所有现有 DSH 界面在 5 个预设下仍可读、可辨层级。
3. 默认 `off`，绝不改变没用本功能的用户；任何时刻可一键恢复原生。
4. 全生命周期无泄漏（禁用、卸载、HMR、报错），全程 fail-open。

### 2.2 P0 / P1 / 不做（直接沿用评估 §0 的评级）

| 能力 | 评级 | 本计划 |
|---|---|---:|
| 5 个 T3Code 内置主题预设 + 关闭 | **P0** | 本计划 §1–§11 全量覆盖 |
| 明/暗/系统模式 | **P0**（复用 DSH 原生） | 不实现，按 DSH `active.colorScheme` 自动选边 |
| 浅色/深色各选一个主题（pairs） | P1 | 后续：`t3ThemeLightPreset` / `t3ThemeDarkPreset`；P0 字段先按单值 |
| `ThemeFile` JSON 导入/导出、两色派生编辑器 | P1 | 后置；P0 不做 UI/校验器 |
| VS Code / OpenVSX 导入 | P2 不建议 | 不做 |
| syntax 高亮、Custom CSS、主题背景图、Environment Theme / CLI | **不做** | 见评估 §3.3；不写进 UI 文案或 README 承诺 |
| 字体/字号/动画/对比度等 Appearance 杂项、快捷键/命令面板 | 不重复实现 | 原生已有（或未验证 public 面）；不抢 |

### 2.3 明确 no-go（实现时不得「顺手」做）

- 不得调 `ctx.theme.setTheme()` 切换 T3 预设、不得 `ctx.theme.register()` 注册伪主题。
- 不得直接给 `document.documentElement.style.setProperty('--dsw-alias-*')` 当主路径（没有分层/冲突/cleanup）；
  也不得写 `--dsw-static-*`、`--dsw-radius-*`、`--dsw-elevation-*`。
- 不得 runtime import 任何 `@deepseek-ai/dsh-client-ui-*` / `@deepseek-ai/*` 包（只能 `import type`；本方案的 local structural type 是唯一入口）。
- 不得照抄 T3 的 `--app-theme-*` 变量名（DSH 无此名）。
- 不得声称「完整 T3Code 主题」「官方 T3Code 主题」。

---

## 3. 依赖前提与硬约束（来自评估文档 §2）

| 编号 | 约束 | 出处 |
|---|---|---:|
| C-01 | 本计划唯一验证过的 DSH 基线是 **0.3.0-rc.4** 的 `ThemeRuntime`（`dsh-client-ui-theme/src/client/index.ts:198-681`）；不是 stability 承诺 → 所有调用必须 dynamic shape check + try/catch | 评估 §2.1 |
| C-02 | `ctx.theme.overrideTokens(source: string, tokens: ThemeTokenOverrides): () => void`（:405），每个 value **必须是 `{ light: string; dark: string }` 两个键**；bare string 会 throw | §2.1 |
| C-03 | 同 `source` 再调 = **整层替换不合并**；不同 source 按 seq 后层胜；disposer 只在 `overrides.get(source) === layer` 时 delete + publish（被替换后旧 disposer 是 no-op） | §2.1 |
| C-04 | `composeActive` 用 `active.colorScheme` 从每条的 `{light,dark}` 中挑一个值，快照 `snapshot.active.tokens` 是**已合成后的单侧值**；读当前色需 `getComputedStyle(document.body).getPropertyValue('--dsw-alias-…')` | §2.1 / §2.3 |
| C-05 | `ThemePresenter.apply` 最终写 `document.body.style.setProperty`（body 不是 :root）；先清上次 applied 再写 → 只有 `overrideTokens` 层的 token 会被写/清 | §2.2 / §2.3 |
| C-06 | DSH 原生 `AppearanceRow.tsx` 只渲染 light/dark/system 三个 CUBE，**不读 `snapshot.themes`** → 第三方主题 UI 必须放 dsh-power-ui 自己的 Settings section（`settings.section` id `dsh-power-ui`，order 80） | §2.3 / §2.4 |
| C-07 | 顶层 `export const inject = ['slots'] as const`（`src/client/index.ts:43`）**不得**加 theme；用已有嵌套 `ctx.inject([...], sub => …)` 范式（`src/client/index.ts:127-153` effortSliderInject 是范例） | §2.4 |
| C-08 | `src/client/dsh-contracts.d.ts` 的 `ClientContextLike` 无 `theme` → 须做 local optional structural type（`ThemeRuntimeLike`），**不 import 私有包** | §2.4 |
| C-09 | 其余硬门: `SETTINGS_SCHEMA_VERSION = 1` → 1→2；新设置要补 type/default/normalize/reset 分组；`npm run check` = `tsc --noEmit` + build + `node scripts/audit-bundle.mjs` + `node --test test/*.test.mjs` 全绿才可声称完成 | §2.4、AGENTS.md |
| C-10 | `ThemeRuntime` 是 DSH 核心 `ctx.provide('theme', theme)` 的 client plugin；不能用 `window` 猜/改到宿主 | §2.1 |

**关键事实**（用于评审，不需要再翻报告）：`BUILTIN_INSPECT_TOKENS` 恰好 14 个：`--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1`、`--dsw-alias-bg-layer-2`、`--dsw-alias-bg-overlay`、`--dsw-alias-border-l1`、`--dsw-alias-border-l2`、`--dsw-alias-brand-primary`、`--dsw-alias-label-primary`、`--dsw-alias-label-secondary`、`--dsw-alias-state-error-primary`、`--dsw-alias-state-idle-primary`、`--dsw-alias-state-success-primary`、`--dsw-alias-state-warn-primary`、`--dsw-specific-sidebar-fill`。

---

## 4. 目标体验与 SVG 原型

### 4.1 主界面原型（图 1）

![图 1：T3Code 主题设置 P0 主界面原型 —— 设置 → Power UI 的「T3Code 主题」组](./assets/t3code-theme/prototype-settings-main.svg)

[打开原型原图（SVG，1440×1010）](./assets/t3code-theme/prototype-settings-main.svg)

**图 1 的读法（编号对应评审提问 / 实现定位）**：

1. **入口**：DSH 现有「设置」弹窗 → 左侧「Power UI」→ 向下滚到新 `settings.section` group「T3Code 主题」。新增 group 不动任何既有 group。
2. **组头**：`T3Code 主题` + `预览` badge（文案不称完整主题）；右上「恢复默认」按钮 → `resetSettingsGroup(current, 't3Theme')` 语义（只重置本组）。
3. **恢复默认按钮**：只恢复 `t3ThemePreset` 为 `off`，不影响其他组。
4. **卡片网格**：3 列 × 2 行（`grid-template-columns: repeat(3, minmax(0,1fr))`，窄窗折 2 列）；6 张依次 `关闭（DSH 原生）`、`T3 Chat`、`Grove`、`Ocean`、`Ember`、`Iris`。每卡是**原生 `<input type="radio">` 的 `<label>`**（视觉隐藏 input，全键盘可用），选中态只有边框 +「✓ 已选择」（`aria-checked` 真值），`s:selected` 不靠色块猜。色条 5 格是「预览带」纯示意，**不是 T3Code 官方色值**（图脚注已写）。
5. **生效态行**（`aria-live="polite"`）：`● 当前生效：Grove　·　跟随 DSH 外观：浅色（系统）　·　themePreference 仍为 system　→　无需刷新`。它读的是本地 preset + `ctx.theme.getTheme()` 的 `preference`/`active.colorScheme`；DSH 切换 light/dark 后不调 `sync` 也会自动选边。
6. 图脚注：网格、间距、token 等为示意；本图不是 DSH 官方界面截图。

### 4.2 状态机与数据流原型（图 2）

![图 2：T3Code 主题控制器的状态机（OFF / ACTIVE / UNAVAILABLE）与数据流](./assets/t3code-theme/prototype-states.svg)

[打开状态图原图（SVG，1440×900）](./assets/t3code-theme/prototype-states.svg)

**状态机读法**：

| 状态 | 判定 | 必须行为 |
|---|---|---|
| `OFF` | `t3ThemePreset === 'off'`（默认） | 无 layer；不调 `overrideTokens`；呈现 DSH 原生颜色 |
| `ACTIVE` | preset ∈ 5 个主题之一且 `ctx.theme.overrideTokens` 可用 | 唯一 source `dsh-power-ui/t3-theme` 有一层；`snapshot.active.tokens` 含已合成值；卡片选中 + 生效态行 |
| `UNAVAILABLE` | `ctx.theme` 无、或缺 `overrideTokens`、或调用抛错 | 卡片 disabled + 一行短提示，不 throw，其它设置照常 |

**不变量（实现/单测逐条兑现）**：

- I1 只有 store 变化触发 `sync()`；**不订阅 `theme/change` 来 apply**（无反馈环）。状态行要看 snapshot 只能读，不得回写。
- I2 同 preset 再次 sync → 提前 return；不得重复 `overrideTokens`（否则 seq/`revision` 每次 +1）。
- I3 切 off / 卸载 / 禁用 → 调**当前层**的 disposer（`overrideTokens` 的返回值）+ 退订；幂等，无 `body.style` 残留。
- I4 不改 `themePreference`、不调 `setTheme`、不 `register`；DSH 切 light/dark 无需回调：`composeActive` 自动从同一 `{light,dark}` 对里择边。
- I5 一切异常被 catch：最多 `console.warn` 一次，状态 `error` 但仍允许切 off；插件入口的 try/catch 不得让设置页白屏。

### 4.3 文案与可访问性（UI 验收用）

- 中文：组名「T3Code 主题」，badge「预览」，说明「为 DSH 应用 T3Code 的配色方案。只覆盖颜色 token，不改布局、字体或圆角。」「默认关闭，不影响 DSH 原生外观。选中后随 DSH 的浅色 / 深色 / 系统模式自动切换。」
- 卡片副文案按图 1：T3 Chat「暖灰 · Light / Dark」；Grove「林绿 · Light / Dark」；Ocean「海蓝 · Light / Dark」；Ember「炭橙 · Light / Dark」；Iris「鸢尾紫 · Light / Dark」。副文案是本地化 key，不硬编码在 TSX。
- 生效态例：「当前生效：Grove · 跟随 DSH 外观：浅色（系统）· themePreference 仍为 system · 无需刷新」。
- 无障碍：`role="radiogroup"` + 每组可见 `aria-labelledby`；每张卡 `<input type="radio" name="dsh-pui-t3-theme-preset">`；方向键/Roving（用原生 radio group 即可）；`:focus-visible` 2px 外框；`prefers-reduced-motion: reduce` 时无过渡；不靠颜色单独表示选中（✓ 文字 + `aria-checked`）。

---

## 5. 需求规格（P0）

| ID | 需求（可验收的说法） | 优先级 | 验收要点 |
|---|---|---:|---|
| FR-01 | `PowerUiSettings` 增 `t3ThemePreset: T3ThemePreset`，并集 `'off'\|'t3-chat'\|'grove'\|'ocean'\|'ember'\|'iris'`，默认 `'off'` | P0 | 新建 `PowerUiSettings`、`DEFAULT_SETTINGS`、`ALL_SETTING_KEYS` 均含；`normalizeSettings` 只认枚举，其余→off |
| FR-02 | 设置 → Power UI 内新增「T3Code 主题」group，6 张主题卡（含关闭） | P0 | 见 §4.1 图1；用现有 settings.section 不走新 slot |
| FR-03 | 点任一张非 off 卡立即生效，无需 reload；选另一张立即整层替换 | P0 | `overrideTokens` 调一次；`getComputedStyle(body).getPropertyValue('--dsw-alias-bg-base')` 等于该预设 `canvas` 值 |
| FR-04 | 只改颜色 token：`--dsw-alias-*`（+ 该公开 inspect 的 `--dsw-specific-sidebar-fill`）；不得改布局/字体/圆角/静态色阶 | P0 | 单测所有 key 白名单断言；截图前后几何不变 |
| FR-05 | 自动随 DSH 的 light / dark / system：同一预设的 light 用其 light 色、dark 用其 dark 色 | P0 | 切 DSH Appearance 后生效不额外调 sync；`active.colorScheme` 选择正确 |
| FR-06 | 选定持久化：DSH 重启后仍生效；`SETTINGS_SCHEMA_VERSION` 1→2 的迁移通过 | P0 | settings 单测 v1→v2；至少一次 `createClientStore` 往返 |
| FR-07 | 「恢复默认」只把 `t3ThemePreset` 恢复 `off` 并撤销层；不影响其它设置 | P0 | `resetSettingsGroup(current,'t3Theme')`；其它 group 计数不变 |
| FR-08 | `ctx.theme` 缺席 / 无 `overrideTokens` → 界面 UNAVAILABLE（disabled + 提示）；不抛错不 block 插件 | P0 | mock 缺 service；其它设置仍可改 |
| FR-09 | 禁用/卸载/HMR 后**无残留**：dispose 层、退订 store、无 `body.style` `--dsw-alias-*` | P0 | dispose 调用计数=1 幂等；重复 dispose safe |
| FR-10 | 重入安全：同 preset 反复 sync 不调 overrideTokens；不产生 loop | P0 | mock 调用数断言（UT-06/07） |
| FR-11 | 无障碍与 i18n：radiogroup、键盘可选、英文/中文都有、无硬编码中文 | P0 | 键盘列断言 + i18n key 对称测试 |
| FR-12 | 文案诚实：带「预览」badge；不称「完整主题」；色板数据头注释 attribution（repo+commit） | P0 | 校对 + 文件头审查 |
| FR-13 | 回归门：`npm run check` 四段全绿，新增测试不依赖 DSH 运行时 | P0 | CI/本地日志留档 |
| P1-01 | `t3ThemeLightPreset` / `t3ThemeDarkPreset` 两字段（P1） | P1 | 不在本计划排期；接口只预留，不在 P0 写半成品 |
| P1-02 | JSON import/export 与 `createVividThemeColors` 编辑器 | P1 | 同上 |

---

## 6. 技术设计

### 6.1 总体结构和文件清单

```
src/shared/t3-theme-palettes.ts          ← 新增：5 预设的 61×2 色值（静态 const）+ role→DSH token 表 + build 纯函数
src/client/t3-theme.ts                  ← 新增：controller（sync / dispose / state），无 React 无 DOM 直接写
src/client/components/T3ThemeSettings.tsx ← 新增：group UI（radios 卡片 + 恢复默认 + 生效态）
src/shared/settings.ts                  ← 改：t3ThemePreset 字段、default、normalize、reset group、SCHEMA 1→2
src/client/dsh-contracts.d.ts           ← 改：ThemeRuntimeLike / ThemeSnapshotLike 局部 structural type
src/client/index.ts                     ← 改：nested ctx.inject(['theme']) 接线 + disposer
src/client/components/SettingsSection.tsx ← 改：在 group 列表插 <T3ThemeSettings .../>
src/client/primitives-css.ts            ← 改：.dsh-pui-t3-theme-* 样式（若该文件即全局 CSS 出口）
src/shared/i18n.ts / locale/*.json      ← 改：t3Theme.* 双语 key（沿用现有词典机制）
test/t3-theme.test.mjs                  ← 新增：纯函数 + controller 状态机测试
test/settings.test.mjs                  ← 改：schema v1→v2 / normalize / reset 组测试
docs/development-plan.md, CHANGELOG.md  ← 改：§10 链接本计划 + 发布条目
```

**分层和依赖方向**：`shared/t3-theme-palettes.ts` 不 import 任何 client 模块；controller 只 import shared 纯函数；
`T3ThemeSettings.tsx` 只通过 props 拿 store + state；`src/client/index.ts` 负责装配。
依赖图：

```
store.subscribe ──► t3-theme.ts syncTheme() ──► buildT3ThemeTokenOverrides()  (pure, shared)
                                                    │
                                                    ▼
                                            ctx.theme.overrideTokens(T3_THEME_SOURCE, overrides)
                                                    │ () => void (disposer)
                                                    ▼
                                              ctx.effect teardown
T3ThemeSettings.tsx ──读 store.get().t3ThemePreset──► UI 选中态
                    ──读 ctx.theme.getTheme()────────► 生效态行（只读）
```

**不建议改**：`src/host/*` 无新增文件、无新增 HTTP 路由；本功能全 client-side，设置持久化复用 `createClientStore`（现有 host settings 文件）。不要动 `$DSH_HOME` 的 profile 文件。

### 6.2 共享数据与纯函数（`src/shared/t3-theme-palettes.ts`）

**建议导出（命名可依 repo 规范，语义不可变）**：

```ts
export const T3_THEME_PRESET_IDS = ['t3-chat', 'grove', 'ocean', 'ember', 'iris'] as const;
export type T3ThemePresetId = (typeof T3_THEME_PRESET_IDS)[number];
export type T3ThemePreset = 'off' | T3ThemePresetId;

export type T3ThemeTokenModes = Readonly<{ light: string; dark: string }>;
export type T3ThemeTokenOverrides = Readonly<Record<string, T3ThemeTokenModes>>;

export function isT3ThemePreset(value: unknown): value is T3ThemePreset;
export function buildT3ThemeTokenOverrides(preset: T3ThemePresetId): T3ThemeTokenOverrides;
export const T3_THEME_SWATCHES: Readonly<Record<T3ThemePresetId, readonly string[]>>; // 卡片的 5 格预览带
```

- 原样来源：`THEME_COLOR_ROLES`（61，见附录 A）× 5 个 builtin × light/dark 的色值共 610 个字符串。
  读取规则照 `getThemeColorsForAppearance(theme, appearance)`：有 `variants[appearance]` 用 variants，否则用 `colors`。
  数据**只从 `packages/shared/src/themePalettes.ts` 的 `ThemeDefinition.colors` / `variants` 抄**；不得发明号色。
- **文件头 attribution（必须）**：`Source: pingdotgg/t3code@187fa2c62fd05a4e1e2ec5c04cb011072082f22b packages/shared/src/themePalettes.ts — T3 Code license …`，
  并放 `THIRD_PARTY_NOTICES` 或仓库现有条款位置。不改色值；不做 `createVividThemeColors` 派生（P1）。
- `T3_THEME_SWATCHES` 只作卡片 5 格示意带（取 canvas / accent / text 等 3–5 个 role）；**UI 的色条只是示意，别拿它当主题色值读**；真实生效值走 `buildT3ThemeTokenOverrides()`。

**Token 映射表**：`T3_TO_DSH_TOKENS: ReadonlyArray<readonly [ThemeColorRole, string]>`（1 个 T3 role 可对多个目标，拆多行）；
`build...` 对每行写 `out[token] = { light: palette.light[role], dark: palette.dark[role] }`；同一 token 多行后写覆盖先写（用测试锁）。
不从 T3 `--app-theme-*` 抄名字，全部写 DSH 的 alias 名。

### 6.3 61 → DSH token 的映射方法（P0 门槛）

1. **先核 14 个公开 inspect token**（`exportInspectTokens()`，名与 description 都在）：这 14 个必须都有 value 的 `{light,dark}`，
   14/14 是硬门槛；`description` 与实际语义对不上时记为 ADR 而不是硬填。
2. 再从设计平台的 ~240 个 `--dsw-alias-*` 中挑 ~20–40 个常见语义 alias（背景层、边框层、label、brand、state、sidebar）扩大覆盖。
   **只写 `--dsw-alias-*`** 与 1 个公开 inspect `--dsw-specific-sidebar-fill`；**绝不** `--dsw-static-*` / radius / elevation。
3. 未确认的 T3 role 就**不映射**（保留 DSH 默认，界面仍可读）——不要求 61 全映射；terminal*、chart 等没有对应就不填。
4. **所有候选都是候选，不是官方语义**：落地前用 `exportInspectTokens().description` + design-platform.css grep + 实机截图三证后才可标 `verified`。
5. 审查 checklist：`grep -F "<token>" design-platform.css` 必须命中；单元测试中维护 14 个 inspect token 的 expected allowlist 防 typo；
   同样检查没有任何 key 以 `--dsw-static-` 开头。

**首批候选（评估 §3.4 的表；带 * = 14 个公开 inspect；`C` 状态 = candidate 待 visual 验证）**：

| T3 role | DSH token 候选 | 状态 |
|---|---|---:|
| canvas | `--dsw-alias-bg-base` * | C |
| surface | `--dsw-alias-bg-layer-1` * | C |
| surfaceRaised | `--dsw-alias-bg-layer-2` * | C |
| surfaceOverlay | `--dsw-alias-bg-overlay` * | C |
| border | `--dsw-alias-border-l1` * / `--dsw-alias-border-l2` * | C |
| text | `--dsw-alias-label-primary` * | C |
| textMuted / placeholder / iconMuted | `--dsw-alias-label-secondary` * / `--dsw-alias-label-tertiary` | C |
| accent / focus | `--dsw-alias-brand-primary` * | C |
| accentForeground | `--dsw-alias-label-on-color` | C |
| error / warning | `--dsw-alias-state-error-primary` * / `--dsw-alias-state-warn-primary` * | C |
| （无直接 role 的参考） | `--dsw-alias-state-success-primary` * | C |
| sidebar | `--dsw-specific-sidebar-fill` * | C |
| codeBackground / codeForeground | `--dsw-alias-markdown-code-block` + `--dsw-alias-label-primary` | C |
| secondary / muted / accentSurface / messageSurface | `--dsw-alias-bg-layer-1` / `--dsw-alias-bg-layer-2`（先看语义） | C |
| terminal* | 无公共 alias → 不映射 | — |

> 这张表的“候选”是不可越级的：**没有经过 `exportInspectTokens` + 截图检查的候选，不得在 PR 描述里写成「已证实官方语义」。**
> 每个 mapping 条目必须在注释里写 `verified: inspect|css|visual` 的来源；没有就删。

### 6.4 Controller 状态机与伪代码（`src/client/t3-theme.ts`）

接口（structurally typed、可选、绝不 import 真实包 — 见 §6.5 dsh-contracts）：

```ts
type ThemeTokenModesLike = { light: string; dark: string };
interface ThemeRuntimeLike {
  overrideTokens?(source: string, tokens: Record<string, ThemeTokenModesLike>): () => void;
  getTheme?(): { preference?: string; active?: { colorScheme?: 'light' | 'dark' } };
}
```

`T3_THEME_SOURCE = 'dsh-power-ui/t3-theme'` 是常量，字符串不可改（review 可 grep）。

**状态与字段**：

- `state: 'off' | 'active' | 'unavailable' | 'error'`
- `disposeLayer: (() => void) | null`
- `lastApplied: T3ThemePreset | null`（已成功作用的预设）

**sync 规则（可直接照写）**：

```ts
function syncTheme(store, getTheme) {
  try {
    const preset = store.get().t3ThemePreset;                  // 已 normalize 的枚举
    if (preset === lastApplied) return;                        // I2 no-op（同 preset 不重复调用）
    if (preset === 'off') {
      disposeLayer?.(); disposeLayer = null; lastApplied = 'off'; state = 'off'; return;
    }
    const overrides = buildT3ThemeTokenOverrides(preset);      // 纯函数、无 IO
    // 同 source 再调 = 整层替换（旧层自动被淘汰），不要先 dispose 再调
    disposeLayer = getTheme().overrideTokens(T3_THEME_SOURCE, overrides)!;
    lastApplied = preset; state = 'active';
  } catch (err) {
    state = 'error';                                           // 只 warn 一次；不抛出、不回滚其它设置
  }
}
```

- 唯一 apply 入口：`store.subscribe(() => syncTheme(...))` 的 callback（以及 `ctx.inject(['theme'])` 回调首次 arrived 后的 `syncTheme`）。**禁止** `ctx.on('theme/change', syncTheme)`。
- `ctx.inject(['theme'], subCtx => { ... })` 的 callback 是「theme service 就绪」的时机：取 `subCtx.theme`，做 `typeof ...overrideTokens === 'function'` 校验 → 调一次 sync → 注册 store.subscribe → 返回 cleanup。
- `ctx.inject` 回调在 service 未出现前不执行 → 状态由 `ThemeLoadState = 'unavailable'` 的默认值/可订阅 store 承载。Settings 页读到 unavailable 就禁用卡片+提示；不要 throw。
- 若有 `theme/change` 订阅只用于刷新状态行（setState），**其回调不得调用 sync**；在 `ctx.effect` cleanup 里退订。
- cleanup 幂等： `offStore?.(); offChange?.(); disposeLayer?.(); disposeLayer=null; lastApplied=null; state='off'`。重复执行不得二次调 disposer。

**迁移/切换具体例子**（供 UT-07）：
1. 初始 `off` → `lastApplied='off'` 无 layer。
2. 用户点 Grove：store.update → subscribe → sync：`overrideTokens(SOURCE, groveMap)` 返 `d1`，`lastApplied='grove'`。
3. 用户点 Ocean：sync 见不同 → **不先 dispose**，直接 `overrideTokens(SOURCE, oceanMap)` 返 `d2`；旧 `d1` 已天然 no-op（若误调无害），`lastApplied='ocean'`。
4. 用户点关闭：`d2()` → DSH 删除 layer → publish；`disposeLayer=null`、lastApplied='off'。此后 `off` 再 sync no-op。
5. 用户卸载：cleanup calls `d?()`（若仍 active）→ 0 个 `--dsw-alias-*` 在 body.style。

**错误路径**：`overrideTokens` 抛（如某版本签名变更）→ catch → state='error'，`console.warn('[dsh-pui] t3-theme:', err)` 只打一次；不要 crash，设置页其它功能继续，用户可以选 off 清。

### 6.5 契约类型改动（`src/client/dsh-contracts.d.ts`）

在文件内追加/扩展（保持只 `type` 声明，无 `import`）：

```ts
export interface ThemeTokenModesLike { light: string; dark: string }
export interface ThemeRuntimeLike {
  getTheme?(): {
    preference?: 'light' | 'dark' | 'system' | string;
    active?: { colorScheme?: 'light' | 'dark'; tokens?: Record<string, string> };
  };
  overrideTokens?(source: string, tokens: Record<string, ThemeTokenModesLike>): () => void;
}
export interface ClientContextLike {
  // 现有字段…
  theme?: ThemeRuntimeLike;   // optional；不得要求一定有
  // 仅在确需时: on?(event: string, fn: (...args: any[]) => void): () => void;
}
```

- **不得** `import type { ThemeRuntime } from '@deepseek-ai/dsh-client-ui-theme'`（AGENTS 禁止 runtime import；type-only 也不可达）。本地 type 足够，使用前 still runtime check。
- `tsconfig` strict：类型里避免 `any`；`unknown[]` 参数可用。若 lint 禁 `any` 照仓库规范改。

### 6.6 Settings 模型、迁移与重置（`src/shared/settings.ts`）

1. `export type T3ThemePreset = 'off' | 't3-chat' | 'grove' | 'ocean' | 'ember' | 'iris'`（或从 shared 模块 re-export；只一处定义）。
2. `PowerUiSettings` 加 `readonly t3ThemePreset: T3ThemePreset;`。
3. `DEFAULT_SETTINGS` 加 `t3ThemePreset: 'off'`（**必须默认 off**，不得漏）。`ALL_SETTING_KEYS` 由 Object.keys 自动带。
4. `normalizeSettings(input)`：只接受枚举值，其它（string/数字/空）→ `'off'`；不要因为新增字段抛错。
5. `SettingsResetGroup` 加 `'t3Theme'`；`T3_THEME_RESET_KEYS = ['t3ThemePreset'] as const`；`resetSettingsGroup(current,'t3Theme')` 只改这个 key，返回 normalize 后的完整对象。`'all'` 也要 reset 它。
6. `SETTINGS_SCHEMA_VERSION` **1 → 2**；`migratePersistedSettings` 把 v1 文档补齐 `t3ThemePreset:'off'`（字段缺省由 normalize 完成，确认实现里 branch）；`serializeSettingsDocument` 写 `$schemaVersion:2`。检查 `docs/versioning-and-upgrade.md` 的既有规则（必须读再改）。
7. 测试在 `test/settings.test.mjs` 追加：v1 doc 无字段 → 迁移后 `t3ThemePreset==='off'` 且其它字段保持原值；`ALL_SETTING_KEYS.length` 预期从 37→38（以实际为准，必须看测试里的断言）；`resetSettingsGroup(...,'t3Theme')` 仅改本字段；`mergeSettingsPatch` 无效值拒绝/规范化走 `normalizeSettings`。
8. CHANGELOG 未发布节写「新增 T3Code 主题预设（P0）/ schema v2」；`docs/versioning-and-upgrade.md` 若要求 append 就 append。

### 6.7 客户端接线（`src/client/index.ts` 的改法）

保留 `export const inject = ['slots'] as const` 一字不改。找到 `apply(ctx: ClientContextLike): () => void` 内已有 `ctx.inject([...], ...)` 的邻位（`effortSliderInject` 在 L127-153），照抄同一 pattern：

```ts
let disposeT3Theme = () => {};
// ... 在 apply 的 disposers 数组里注册 ...
try {
  const off = ctx.inject(['theme'], (themeCtx) => {
    const t3 = createT3ThemeController({ store, theme: (themeCtx as any).theme });
    return t3.start();             // 返回 ()=>void cleanup; 内部 catch 全部
  });
  disposers.push(off);              // 或现有 disposer 收集方式（不可漏）
} catch (e) { /* fail-open, console.warn */ }
```

- 用 `ctx.effect` 或现有 returned disposer（`apply` 末尾倒序执行 L319-328）任一处、但**只能注册一处**，否则 cleanup 双跑。
- 不在 module load 期 `installStyles` / 不产生全局副作用；样式走 `mountScopedStyle('t3-theme', css)`。
- 读 store 初始值在 `apply` 内先挂好 subscribe：首帧若 preset 非 off 就 apply（不要等用户点击）。
- 严禁尝试 `ctx.theme` 直接属性访问而不 optional check（TypeScript 未必捕获 undefined）。

### 6.8 Settings 页 UI（`T3ThemeSettings.tsx` + `SettingsSection.tsx`）

- 组件 props（建议）：`store: ClientStore`（含 `t`, `get`, `update`, `subscribe`）→ 不需要新 context。
- `T3ThemeSettings` 内：`const preset = useSync(store)`（若现有 store 有 use hook 就用现有；否则 useState+useEffect unsub）→ `store.update({t3ThemePreset: id})`（沿用现有代码风格，不新造 API）。
- 结构 JSX 草案（只用 `dsh-pui-*` class）：
  - `<section className="dsh-pui-t3-theme">` → header：`<h3 id="dsh-pui-t3-theme-title">…</h3>` + `<span class="dsh-pui-t3-theme-badge">预览</span>` + `<button type="button" className="dsh-pui-t3-theme-reset">恢复默认</button>`
  - `<p className="dsh-pui-t3-theme-desc">…`
  - `<div role="radiogroup" aria-labelledby="dsh-pui-t3-theme-title" className="dsh-pui-t3-theme-grid">` →
    `label.dsh-pui-t3-theme-card[data-selected]` > `input type=radio name=dsh-pui-t3-theme-preset value=preset`（sr-only）+ `swatch` + label + id + hint。`id` 选值要和 settings 枚举一致（`'off'`…）。
  - `<p className="dsh-pui-t3-theme-active" role="status" aria-live="polite">` + unavailable 文案分支。
- CSS：`.dsh-pui-t3-theme-grid { display:grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap:14px }`，`@media (max-width: 760px) { grid-template-columns: 1fr 1fr }`；
  颜色全用 `--dsw-alias-border-l1` / `bg-layer-1` / `label-primary` 等（随主题自变）；圆角 `--dsw-radius-*`；focus-visible 必写；不加动画。禁用 >0 状态 attribute `data-dsh-pui-t3-theme-state="unavailable"`。
- i18n：在 `src/shared/i18n.ts` 的 en/zh 字典加 keys（如 `t3Theme.title`, `t3Theme.badge`, `t3Theme.desc`, `t3Theme.reset`, `t3Theme.off`, `t3Theme.option.<id>.label`, `t3Theme.option.<id>.hint`, `t3Theme.active`, `t3Theme.unavailable`）；中英同一 key 都不许缺。
- 插入 `SettingsSection.tsx`：在现有各 `SectionGroup` 的最后加 `<T3ThemeSettings store={store} />`；**不要改**原 section 的 group 结构/原 class 名；沿用 `<h2 className="dsh-pui-page-title">` 层级。
- 现有动态样式 `primitives-css.ts`：把 CSS 追加到对应出口，别引 DSH hash class。

### 6.9 权限与安全

- 全 client-side，无 host 请求，无网络 fetch。静态数据随 bundle。
- 不改 `$DSH_HOME` / profile 文件（仅 store 正常的 settings 持久化 API）；不写 localStorage 新 key（沿用现有 settings store cache）。
- 所有 outer 入口 `try/catch`；处理 ESLint no-any 等按 repo。
- data attribution: 文件头写明 source commit；不拷 T3 的 1,394 行编辑器。
- XSS：无外部数据；不要 `dangerouslySetInnerHTML`。`setProperty` 仅我们的 static hex 常量。

---

## 7. 实施计划（WBS、估时、依赖）

> 估时＝1 人 1 日按 8h 的粗略范围；含自测，不含 code review。P0 总估 1–2 人日（沿用评估 §0）。

| WBS | 工作包 | 主要产物 | 依赖 | 估时 |
|---|---|---|---|---:|
| **M0 评审门 R1** | 本计划 + 2 张 SVG 过评审，冻结 P0 范围 | 本文件 / 图1 / 图2 | — | 0.25h |
| T3-101 | 色板数据：61 ROLE 清单、5×2 色值、swatch | `src/shared/t3-theme-palettes.ts` | M0 | 0.25d |
| T3-102 | `T3_TO_DSH_TOKENS` 映射表初版（14 inspect 先全） | 同上 | T3-101 | 0.5d |
| T3-103 | `buildT3ThemeTokenOverrides`、isT3ThemePreset、单测 | 同上 + `test/t3-theme.test.mjs` | T3-102 | 0.25d |
| T3-201 | 契约：`ThemeRuntimeLike`/`ThemeSnapshotLike` | `src/client/dsh-contracts.d.ts` | T3-103 | 0.1d |
| T3-202 | controller `createT3ThemeController` 状态机（§6.4） | `src/client/t3-theme.ts` | T3-201 | 0.4d |
| T3-203 | nested inject 接线（§6.7） | `src/client/index.ts` | T3-202 | 0.2d |
| T3-204 | dispose/重入/缺 service 降级路径 | 同上 + mock tests | T3-203 | 0.15d |
| T3-401 | settings：type/default/normalize/reset group；`SETTINGS_SCHEMA_VERSION 1→2` | `src/shared/settings.ts` + settings tests | T3-103 | 0.25d |
| T3-402 | `T3ThemeSettings` + 插 `SettingsSection` + i18n + CSS | `T3ThemeSettings.tsx` 等 | T3-202 | 0.5d |
| T3-501 | `test/t3-theme.test.mjs` 全量 UT（§8.1，UT-01~16） | 测试文件 | T3-103..204 | 0.25d |
| T3-502 | `test/settings.test.mjs` v1→v2 迁移/重置测试 | 测试文件 | T3-401 | 0.15d |
| T3-503 | `npm run check` 四段全绿 + audit 无私有 import | 日志留档 | 全部 | 0.1d |
| T3-504 | 手动视觉验收 + 截图（§8.2）；未跑不得声称 | QA checklist | T3-402 | 0.25d |
| T3-505 | 文档：`docs/development-plan.md` §10、CHANGELOG、README | 文档 | T3-503 | 0.1d |

### 7.1 推荐的 5 个提交（每个都能单独 review / revert）

1. `feat(theme): add T3Code palette data and token builder`（T3-101~103 + test）
2. `feat(theme): add T3Code theme controller and theme service wiring`（T3-201~204）
3. `feat(settings): add t3ThemePreset setting with schema v2`（T3-401）
4. `feat(settings): add T3Code theme settings group`（T3-402）
5. `docs(theme): plan links, changelog and visual QA notes`（T3-501~505）

### 7.2 里程碑（时间盒，保守按 2 个工作日）

| 里程碑 | 截止 | 通过条件（exit criteria） |
|---|---|---|
| R1 计划评审 | D0 上午 | 本文件 + 2 SVG 被接受；FR 表无「待定」；D-01~D-07 确认 |
| M1 数据层 | D0 下午 | T3-101~103 完成；`node --test test/t3-theme.test.mjs` 的纯函数组通过；14 inspect 覆盖 = 14/14 |
| M2 Runtime | D1 上午 | mock theme 的 UT-06~16 全过；t3-theme + 接线 merge；`tsc --noEmit` 过 |
| M3 UI + settings | D1 下午 | 设置 group 可见；schema 测试过；`npm run check` 4 段全绿 |
| M4 验收候选 | D1 结束 | §8.2 手动视觉表全部 PASS（且有截图）；§9 验收清单签完；无 known bug |
| M5 发布 | 评审后 | PR 合并、CHANGELOG 写入、回滚方案已写 |

**关键路径**：T3-101 → 102 → 103 → 201 → 202 → 402 → 504。**没有跨 host 的前置依赖**；最大的不确定性是 T3-102 的视觉映射，按「先 14 inspect → 截图 → 加一层」迭代。

---

## 8. 测试与验收计划

### 8.1 自动化单测（新增 `test/t3-theme.test.mjs`，`node:test`，**不依赖 DSH 运行时**）

| 用例 | 断言 | 关联 |
|---|---|---:|
| UT-01 | `T3_THEME_PRESET_IDS.length === 5`，与 `PowerUiSettings` 枚举一致；default 是 `off` | FR-01 |
| UT-02 | `isT3ThemePreset`：6 真值全真、`garbage/undefined/null/''` 全假；normalize 未知→off | FR-01 |
| UT-03 | 对 5 个 preset：`build…()` 返回非空对象且每个 value 是恰好 `{light,dark}` string；无 undefined | FR-03 |
| UT-04 | 5×2×61 色值均非空 hex（如 `/^#[0-9a-fA-F]{3,8}$/`）；色值来自内嵌常量无 fetch（mock fetch 不存在） | T3-101 |
| UT-05 | 任何 key 不允许 `--dsw-static-` / `--dsw-radius-` / `--dsw-elevation-`；允许集只由 `--dsw-alias-` + `--dsw-specific-sidebar-fill` 构成 | FR-04 |
| **UT-06** | 同 preset sync 第二次 → mock `overrideTokens` 调用数不增（1→1） | FR-10 / I2 |
| **UT-07** | 换 preset：只再加 1 次 overrideTokens，参数是新完整 map（含两个 modes），不调用旧 disposer 先行；旧 disposer 被调用也不抛（no-op） | FR-03 / I3 |
| **UT-08** | 切 off：最新 disposer 恰好被调 1 次；state off；再 off 不调；无 body 残留（mock） | FR-07 / I3 |
| **UT-09** | 未知 preset / undefined → normalize off（不调用） | FR-01 |
| **UT-10** | theme service 缺失（无 theme/null/无 overrideTokens）→ `unavailable`，不 throw，不覆盖已正常设置 | FR-08 |
| **UT-11** | unmount → unsubscribe（store 多一个 listener 后少掉）+ dispose 调 1 次；重复 cleanup 不二次调 | FR-09 |
| **UT-12** | 只把 `active.colorScheme` 从 light 换到 dark（不改 store）→ 不调用 sync；build 的 `{light,dark}` 两个值都非空独立 | FR-05 |
| **UT-13** | 14 个 inspect token 全部出现在 5 个 preset 的 map 之一（并断言 list 与实际 `exportInspectTokens()` 导出的文档 14 名一致，写死 expected） | §6.3 硬门槛 |
| **UT-14** | `T3_THEME_SOURCE === 'dsh-power-ui/t3-theme'`；所有 token key 是字符串；JSON 无循环（记录 snapshot 可序列化） | D-01 |
| **UT-15** | 源码扫描：`test` / `src/client/t3-theme` 无 `from '@deepseek-ai/dsh-client` 的 runtime import；只在 d.ts 有 type | C-08 |
| **UT-16** | 连续 3 次切换（grove→ocean→off→grove）：调用数 3、disposer 数 1；state 归 active；无 loop | I1–I4 |
| UT-17 | settings：`normalizeSettings({t3ThemePreset:'bogus'})`→off；`resetSettingsGroup(...,'t3Theme')` 只动该值；v1→v2 迁移 | FR-06/07 |
| UT-18 | `PowerUiSettings` 所有字段数从 37→38 对齐（按实际改后），`ALL_SETTING_KEYS` 含新 key | FR-01 |

**测试方法**：`node --test test/*.test.mjs`；mock ThemeRuntime `{ overrideTokens: (s,t)=>{calls.push([s,t]); return disposers[n++] = spy;}, getTheme:()=>({...}) }`；
用 plain object store `{ get, subscribe }` 的 stub，不引 jsdom（纯 node）。`npm run check` 是唯一 release gate：
`npm run typecheck && npm run build && npm run audit && npm test`（package.json 的 `check`）。

### 8.2 手动视觉 / 实机验收（必须实际跑，**本计划未跑 → 不能写 PASS 之外**）

按 AGENTS「未验证不能声称」：当前状态全部 ⬜ UNSIGNED；实现期再填，且必须附截图链接。

| 用例 | 步骤 | 期望 |
|---|---|---:|
| VIS-01 | 默认（新 profile）打开设置→Power UI | 「T3Code 主题」组存在、6 卡、关闭已选、无覆盖层（body.style 无 --dsw-alias-*） |
| VIS-02 | 逐个点 5 个 preset，浅色 | 全窗口换色（不止设置页）；文本可读、层次可辨；截图 5 张 |
| VIS-03 | 同 5 preset，切 DSH 原生 dark 再测（或 system + emulate） | dark 自动为对应 palette.dark；不用刷新/reload |
| VIS-04 | 点关闭 | 全部恢复原生（用 `getComputedStyle(body).getPropertyValue` 抽查等于原值）；无残留 inline |
| VIS-05 | 设置组选 Grove → reload/重启 DSH | 仍 Grove；`$schemaVersion:2` 持久化在 power-ui settings |
| VIS-06 | 恢复默认 | 只 preset 回 off；其它（如已改的逐项）保持；无层 |
| VIS-07 | 禁用/卸载插件 | 颜色立刻回原生；body.style --dsw-alias-* 计数 0；console 无错误 |
| VIS-08 | feature service 不可用（旧 DSH 模拟） | 组显示 unavailable 文案+disabled；其它设置可改；控制台无 throw |
| VIS-09 | Keyboard tab/arrow | 能选全部 6 卡；focus 可见；aria-checked 与选中一致；screen reader 名称正确 |
| VIS-10 | 控制台/DevTools | 无 error/warning；无 React key 警告；无横向滚动条；窄窗 2 列 |

**视觉验收比较表**（先填再签）：each preset / light: 对比 main prototype ✓ / 文字对比度 ≥4.5:1？/ 背景 / --dsw-alias-* actual。只列模板，未测。
**回归**：`npm run check` 全绿；`npm run audit` 的 8 项硬校验仍有（不得新增私有 import）；`git status` 只含本任务的列明文件。

### 8.3 验收标准（Definition of Done，逐条勾）

- [ ] P0 的所有 FR-01~FR-13 可逐条用测试/截图证明（本文件未实施，全为未勾）。
- [ ] UT-01~UT-18 全过；`npm run check` 输出贴入 PR。
- [ ] VIS-01~VIS-10 全过并截图；未跑项明确写 UNVERIFIED，不做文字宣称。
- [ ] `git diff --stat` 只包含 §6.1 列出的文件；无 `reference/`、无 `dist` 意外巨大 diff（build 的 dist 按仓库惯例）。
- [ ] CHANGELOG 未发布节 + `docs/development-plan.md` 更新。
- [ ] 回滚：将 `t3ThemePreset='off'` 或 revert 本系列 commit，颜色立刻原生。

---

## 9. 风险清单与应对（承接评估 §5）

| 风险 | 概率/影响 | 应对 | 负责人/门 |
|---|---|---|---:|
| R-01 部分 token 覆盖视觉不完整（未覆盖 hover/disabled/chart） | 中/中 | 不宣称全量；14 inspect 优先；每 preset 截图核验；缺的保留 DSH 默认不下填 | VIS-02/03 门 |
| R-02 全局 layer 不回收（忘记 disposer） | 中/高 | 单一 controller 的 cleanup 进 ctx.effect/返回的 disposer；UT-08/11；扫描残留 | 实现评审 |
| R-03 其他插件 later source 抢同 token | 低 | 接受 DSH seq 规则；不抢；不改 source 名 | 文档说明 |
| R-04 候选 token 名猜错/无注释 | 中/中 | `exportInspectTokens` descriptions + design-platform.css grep + 视觉三证；未验不写 verified | T3-102 |
| R-05 DSH 版本漂移（rc.4 非稳定 API） | 中/高 | optional 结构 + `typeof` shape guard + try/catch + 状态 degraded；只写 0.3.0-rc.4 已验证 | C-01 |
| R-06 runtime import 私有 client 包 | 低/高 | 只用 local d.ts 类型；audit-bundle 校验；UT-15 | C-08 |
| R-07 色值/算法许可归属 | 中/低 | 文件头 source commit attribution + NOTICE；不拷编辑器 | T3-101 |
| R-08 商标/命名误导 | 低/低 | UI 写「T3Code 主题（预览）」，非「官方」；README说明非官方兼容色板 | 文案评审 |
| R-09 prefers-color-scheme / system 切换误判 | 低/中 | 使用 `active.colorScheme`（DSH 已经 resolve 的），不自己调 matchMedia | UT-12 |
| R-10 设置 schema 升级破坏既有 37 键 | 中/中 | 只加字段不改旧；迁移用 normalize 兜底；settings 全套单测 | T3-401/502 |
| R-11 i18n / 可访问性缺陷 | 中/低 | 逐 key 对称测试、keyboard checklist | FR-11/UT |
| R-12 测试造假（无 DSH run 写已验） | — | 文档指定 UNVERIFIED；§8.2 只能实测后打勾 | AGENTS 约束 |

**Go/No-go**：风险均为可缓解，无 blocker；按 P0 全量执行。若 R-01 在 VIS 中证明严重（大面积不可读）→ 停加更多映射，将已验的一组作为候选，不能硬上。

---

## 10. 回滚、文档与验收交付物

- **回滚**（无需发版）：Settings → Power UI →「恢复默认」→ `t3ThemePreset='off'` → controller dispose → 原色。若已提交代码：revert T3-101..505 相关 commit；用户数据里只多了一个 t3ThemePreset=off 的默认字段（schema 2 可前向忽略）。
- **文档改动**：`docs/development-plan.md` 增 §10.1「T3Code Theme Settings（P0：链接本计划）」；`CHANGELOG.md` 未发布节 `feat(settings): T3Code 主题预设（预览）`；README 功能清单提到与截图（待实测）。
- **PR 交付附件**：本计划（含图1图2）、UT 日志、`npm run check` 输出、VIS 截图目录、rollback note、attribution file。
- **不做**：任何 host 文件写入、任何 DSH profile 配置写、无需 `$DSH_HOME` 操作。

---

## 附录 A · `THEME_COLOR_ROLES`（61 个，来源 `packages/shared/src/themePalettes.ts:30-92`）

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

## 附录 B · 可追溯性（需求 → 评估 → 实现 → 测试）

| 需求 | 评估依据 | 计划节 | 测试 |
|---|---|---|---:|
| FR-01/06/07 | §2.4、§4.2、§4.6 | §6.6 | UT-01/02/17/18 |
| FR-03/04/05/10 | §2.1、§3.1、§4.3 | §6.2~§6.4 | UT-03~06, 12, 16, VIS-02/03 |
| FR-02/11/12 | §2.3、§4.4 | §4.1、§6.8 | VIS-01,09,10 |
| FR-08/09 | §2.1、§4.3 | §6.4、§6.7 | UT-10/11, VIS-07/08 |
| FR-13 | §4.5、AGENTS Verification Bar | §8.1 | `npm run check` |

**评审签字（规划阶段）**：需求评审 ☐　技术评审 ☐　原型评审（图1/图2）☐　计划批准 ☐
**版本记录**：v1.0 / 2026-12-18 / 初稿（本文件）。
