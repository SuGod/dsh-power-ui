# DSH 插件开发规范 (`dsh-power-ui` 专项)

> 本规范提炼并对齐自实机安装版 DeepSeek Harness (`0.3.0-rc.2`) 内置官方规范 (`@deepseek-ai/dsh-agent-preset/skills/dsh-doc/`、`@deepseek-ai/dsh-client-modules`、`@deepseek-ai/dsh-client-ui-settings*`、`@deepseek-ai/dsh-client-ui-primitives` 源码)，为 **`dsh-power-ui`** 的权威开发契约。
> **2026-12-17 注**：本文来自 0.3.0-rc.2 安装版；本机已在 `0.3.0-rc.3` 实测，增量源码核对与锚点修正见 [rc3-feature-audit.md](rc3-feature-audit.md)。

---

## 1. 包清单与双半边结构规范 (`package.json` & `cordis.patch.yml`)

### 1.1 `package.json` 必备字段

```json
{
  "name": "dsh-power-ui",
  "version": "0.1.0",
  "type": "module",
  "icon": "./icon.svg",
  "engines": {
    "node": ">=22",
    "dsh": "^0.3.0-rc.2"
  },
  "exports": {
    ".": "./dist/host.js",
    "./client": "./dist/client.js",
    "./locale/*.json": "./locale/*.json",
    "./icon": "./icon.svg"
  },
  "files": [
    "dist",
    "cordis.patch.yml",
    "locale/*.json",
    "docs",
    "icon.svg",
    "CHANGELOG.md",
    "README.md"
  ],
  "dsh": {
    "bundle": {
      "patch": "./cordis.patch.yml"
    },
    "client": {
      "platform": "web",
      "immediately": true
    }
  }
}
```

- **公开发布不设 `"private": true`**：为支持标准 `.tgz` Release 产物、未来 npm 注册表更新（`update: 'registry'`）以及 DSH 自定义插件市场（`dsh-plugin-market-generator` 会跳过 `"private": true` 的包并识别 `vX.Y.Z` 标签），发布清单位不声明 `"private": true`，并附带 `repository`、`homepage` 与 `CHANGELOG.md`。

- **`engines.dsh`**：遵循官方 `dsh-version.md` 规范，以目标运行版 `^0.3.0-rc.2` 为下界（保留预发布后缀）；声明 `engines.dsh` 后，Cordis 按其精确匹配版本。
- **不声明运行时宿主 npm 依赖**：不把 `@deepseek-ai/*` 写入 `dependencies`；编译期类型检查可放 `devDependencies`（或本地类型声明），避免独立链接安装时 Node ESM 向上解析失败。

### 1.2 `cordis.patch.yml`

```yaml
- insert:
    - id: dsh-power-ui
      name: dsh-power-ui
```

- 保持单一稳定 `id` 与 `name`，与 `package.json` 一致；不在本文件写 `dependencies` 或干扰其余宿主条目。

---

## 2. 展示元数据、图标与详情页规范

插件管理器 (Plugin Manager) 与设置面板会**在不激活插件的情况下**静态读取包内元数据与资源，务必一次配齐：

1. **多语言元数据 (`locale/en.json` 与 `locale/zh.json`)**：
   - 必须提供 `meta.title`、`meta.description` 与 `meta.detail`：
     - `locale/en.json`:
       ```json
       {
         "meta": {
           "title": "Power UI",
           "description": "Border beams, sidebar monitor, and workspace layout enhancements for DeepSeek Harness.",
           "detail": "docs/DETAIL.md"
         }
       }
       ```
     - `locale/zh.json`:
       ```json
       {
         "meta": {
           "title": "Power UI（动效与侧栏）",
           "description": "为 DeepSeek Harness 提供输入框流光、侧栏运行监控分组与工作区布局增强。",
           "detail": "docs/DETAIL.zh.md"
         }
       }
       ```
   - 英文文案采用 **Sentence case**（仅首词与专有名词大写）。
2. **图标 (`icon.svg`)**：
   - 官方几何规范：`width="36" height="36" viewBox="0 0 36 36"`，主体图形居中于 18–22 像素区域留足外边距。
   - 禁止在 SVG 内绘制背景卡片、发光滤镜、阴影、外链资源、`<script>`、`<text>` 或 `foreignObject`，以纯色/短渐变矢量保持与邻近插件一致的明暗可读性，体积严格 `< 256 KiB`。
3. **详情页 (`docs/DETAIL.md` / `docs/DETAIL.zh.md` + `docs/preview.svg`)**：
   - 详情页正文仅保留功能描述或单张预览图 Markdown（如 `![Power UI preview](preview.svg)`），禁止堆砌 HTML 标签、安装命令或标题重复说明。
   - 若配 `preview.svg`，遵循 `width="640" height="300" viewBox="0 0 640 300"`，四周保留 `32` 单位留白，**禁用 `<text>`、`foreignObject`、`<style>`、`<script>`、CSS 动画或外链 URL**，并同时在浅色与深色背景中可读。
   - 所有被 `meta.detail` 引用的目录与文件必须包含在 `package.json` `files` 中。

---

## 3. 宿主半边规范 (`dist/host.js`)

1. **导出形式纯净**：
   - 使用标准函数形式：`export function apply(ctx, config) { ... }`；不要混用 `default class Service` 与独立 `apply`。
2. **绝不阻塞主插件树 (`PENDING` 防护)**：
   - **禁止**把 `webServer`、`settings` 等可选或平台限定服务放进模块顶层 `inject` 数组。
   - 一律在 `apply(ctx)` 内部通过嵌套服务注入：
     ```ts
     ctx.inject(['webServer'], (sub) => {
       sub.effect(() => {
         const off = sub.webServer.register({ kind: 'prefix', path: '/__pui', handler })
         return () => off?.()
       })
     })
     ```
   - CLI / headless 等无 `webServer` 的 Profile 将静默跳过路由注册，绝不拖慢或阻塞启动。
3. **资源生命周期 (`ctx.effect` & `ctx.on`)**：
   - 所有事件监听（如 `webserver/index-inject`）、路由注册、定时清理、文件监听器均通过 `ctx.effect` / `ctx.on` 挂载，返回准确清理函数。
4. **Fail-Open 启动与静态自检**：
   - `apply(ctx)` 外层必须包裹 `try / catch`，避免任何异常抛出导致 Cordis 将该插件标为 `Failed to load plugins`。
   - 启动时静态核验 `dist/client.js` 存在、包含 `__ModuleLoader__.load`、`id: "dsh-power-ui"` 及 `exports.apply`，异常仅输出清晰警告日志。
5. **配置文件隔离 (`configuration.md`)**：
   - 绝不通过解析或覆写用户 Profile 的 `cordis.patch.yml` / `package.json` 来持久化设置。
   - 运行期 UI 配置可读写插件自有配置目录（如 `$DSH_HOME/power-ui/settings.json` 或由 `dsh-power-ui` 宿主托管的原子 JSON 文件），或按 DSH `Config` + `configEditor` 契约进行（注意本地软链接开发时零外部 runtime 依赖优先保证稳定）。

---

## 4. 客户端半边规范 (`dist/client.js`)

### 4.1 `__ModuleLoader__` 格式与导入红线

- 客户端构建产物必须包装为 DSH `ClientModuleSystem` 格式：
  ```js
  window.__ModuleLoader__.load({
    id: 'dsh-power-ui',
    factory: function (require) {
      var module = { exports: {} };
      var exports = module.exports;
      // bundled client code using require('react') / require('react-dom')
      return module.exports;
    }
  });
  ```
- **严格红线（来自 `dsh-doc/references/verification.md` & `practices.md`）**：
  - **严禁**在运行时 `require('@deepseek-ai/dsh-client-ui-primitives')`、`require('@deepseek-ai/dsh-client-ui-settings')` 或任何 Harness 私有客户端包！这些内部包在构建期哈希且版本间无向后兼容承诺，运行时引入会直接崩溃导致控制台报错 `slot entry crashed in '<slot>'`。
  - **允许的运行时公共依赖**：仅通过 `require('react')`、`require('react-dom')` 获取宿主共享 React 实例（禁止自打包多份 React！）。
  - 源码中的 `@deepseek-ai/*` UI 契约仅允许使用 `import type { ... } from '...'` 做 TS 静态类型检查，`esbuild` 输出前完全擦除。

### 4.2 Slot 契约与稳定锚点

1. **主要使用的 DSH 官方 Slot**：
   - `settings.section` (`id: 'dsh-power-ui'`, `order: 80`, `label: () => t('nav.label')`)：注入设置左侧导航与主设置页；当无独立 `plugins.bundle.config` 覆盖时，Plugin Manager 详情页也会复用展示此设置视图。
   - `settings.section.icon` (`id: 'dsh-power-ui'`)：注册与设置页匹配的导航图标。
   - `conversation.input.overlay` / `conversation.composer.dock`：在会话作用域读取当前会话活跃/运行信号与工作区信息。
   - `conversation.session.header.utilities`：挂载窄窗口右侧概览固定（Pin）快捷图钉。
   - `sidebar.session.row.trailing`（或基于原生宿主列表区域钩子）：辅助感知侧栏工作区上下文（绝不在行内重渲染时直接 `bind`/retain 整条远端会话）。
2. **DOM 选择器铁律**：
   - **禁止**匹配 DSH 编译生成的 CSS Modules 哈希类名（如 `_card_x9a21`）。
   - **必须**仅匹配 DSH 源码稳定属性与 ARIA 语义：
     - 输入框卡片：`[data-composer-card]`、底部统计区 `[data-composer-dock]`、语音触发容器（`conversation.input.activity` 槽区）
     - 侧栏工作区/会话行：`[data-sidebar-list-area]`、`[data-sidebar-workspace-header]`、`[data-row-key^="session:"]`、`[data-row-key^="workspace:"]`、`[data-row-key^="overflow:"]`
     - 会话内容与右概览：`[data-conversation-content]`、`[data-conversation-variant]`、`[data-session-panel-reserve]`
     - 轮次目录节点：包含 `[data-index][aria-describedby]` 的导航轨道祖先结构
3. **数据源最小订阅**：
   - 通过 Slot Props 提供的 Selector Hook (`useSessionStatus`, `useSessions`, `useWorkspaces`, `useSession`) 仅订阅当前需要的最小切片；侧栏或监控组禁止一次性 `bind` 全部历史会话造成内存与后台拉取风暴。

---

## 5. DSH 原生设置页 UI 一致性规范

用户在「设置」中看到的 `dsh-power-ui` 页面必须从视觉、交互到无障碍体验都与 DSH 原生 `常规设置 (GeneralSection)` 完全融合。参照 `GeneralSection.module.css`、`DeveloperToolsRow.module.css`、`DesktopChannelRow.module.css`、`Switch.module.css`、`Button.module.css` 与 `SegmentedControl.module.css`，本地自绘轻量基础控件必须严格遵守以下 CSS Token 与度量指标：

| UI 元素 | 精确规范（Token 与几何度量） |
| :--- | :--- |
| **主题兼容底座** | 全程使用 `--dsw-*` CSS 变量，禁止写死 `#ffffff` / `#1b1c20` 等局部硬编码背景或字色；自动响应 `body[data-ds-dark-theme]` |
| **页面外容器** | `display: flex; flex-direction: column; gap: 28px; width: 100%; min-width: 0; padding: 8px 0; color: var(--dsw-alias-label-primary);` |
| **页级标题 (`h2`)** | `margin: 0 0 -4px; font-size: 18px; line-height: 28px; font-weight: 500;` |
| **分组区块 (`section`)** | `display: flex; flex-direction: column; gap: 10px; min-width: 0;` |
| **分组标题 (`h3`)** | `font-size: 13px; line-height: 22px; font-weight: 500; color: var(--dsw-alias-label-primary);`（右侧可放紧凑 `sm` Ghost「恢复默认」按钮） |
| **分组卡片 (`.card`)** | `min-width: 0; padding: 0 16px; border: 0.5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill);` |
| **单条设置行** | `display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 16px 0; border-bottom: 0.5px solid var(--dsw-alias-border-l2);`（末行无底边框） |
| **行文案区** | 主标题 `14px / 22px`, `font-weight: 400`, `var(--dsw-alias-label-primary)`；副描述 `12px / 18px`, `margin-top: 4px`, `var(--dsw-alias-label-tertiary)` 或 `var(--dsw-alias-label-secondary)`；宽屏右侧留白 `48px`（窄屏 `16px`） |
| **开关控件 (`Switch`)** | 使用 `<button role="switch" aria-checked={checked}>`；轨道 `36×20px`, `padding: 2px`, `border-radius: 999px`；关闭背景 `var(--dsw-alias-border-l3)` + 滑块 `var(--dsw-alias-switch-thumb)`；开启背景 `var(--dsw-alias-brand-primary)` + 滑块右移 `translateX(16px)`（`120ms ease`）；`:focus-visible` 外框 `var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary))` |
| **选择器 (`Select` Pill)** | `height: 36px; padding: 0 14px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-module-platform); font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary);`（悬停 `var(--dsw-alias-interactive-bg-hover)`）；弹出菜单使用 `var(--dsw-alias-bg-layer-1)` + `var(--dsw-elevation-panel)` |
| **分段控制器 (`Segmented`)** | 适用于 2~4 项互斥模式（如侧栏流光样式）：`padding: 4px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-interactive-bg-hover);`；激活滑片 `height: 28px; border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); box-shadow: var(--dsw-elevation-soft);` |
| **次级按钮 (`Button`)** | `.sm` 高度 `28px` / `12px` / `padding: 0 10px` / `var(--dsw-radius-sm)`；`.outline` 采用 `box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsw-alias-border-l3)`；`.ghost` 悬停 `var(--dsw-alias-interactive-bg-hover)` |
| **子参数抽屉区** | 随父开关展开的子选项（配色/速度/粗细/预览/子开关）嵌在同一卡片内部，通过 `0.5px solid var(--dsw-alias-border-l2)` 顶线与 `12px` 左侧微缩进区分层级，避免嵌套多余外框卡片 |

---

## 6. 禁止直接改动宿主 Profile 与本地联调流程

- **严禁**任何构建或安装脚本直接改写 `~/.dsh/profiles/<name>/package.json` 或 `cordis.patch.yml`（会破坏用户已有插件 patch 与 `!!js` 表达式）。
- 联调挂载流程仅允许：
  1. 在工作区完成编译 (`pnpm run build`) 与静态/单测 (`npm test`)；
  2. 在 DSH UI 中通过 **「插件 -> 添加插件 (`Add plugin`)」** 选择本地包目录 `d:\workspace\dsh-power-ui`，或使用 DSH 工具 `plugin_manager install_bundle` 进行标准安装与 HMR 重载；
  3. 验证完实机表现后，如实报告“代码级检查结果”与“UI 实机检查项”，未在浏览器/Electron 实机中亲眼确认的视觉效果不得声称已视觉通过。
