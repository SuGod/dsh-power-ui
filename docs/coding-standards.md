# `dsh-power-ui` 代码编写规范

> 与 [dsh-plugin-spec.md](dsh-plugin-spec.md) 配合执行：前者定义 DSH 平台契约与 UI 对齐边界，本文档约束仓库自身的工程架构、代码风格、资源安全性与验证门禁。

---

## 1. 模块边界与目录分工

- **功能边界**：包含「流光与动效 (`beams-effects`)」、「侧栏与布局 (`beams-sidebar`)」、代码移植的 **Codex Effort Slider (`effort-slider.ts`, `EffortSliderSettings.tsx`)** 及最小基座（配置、双语 i18n、Host 路由、DSH 原生设置页）。严禁引入多账号切换、配额爬取、第三方 MCP、外置代理、文档预览或 LLM 请求改写逻辑。
- **2026-12-17 约定**：`PowerUiSettings` 统一为 37 键（移除 `language`、`composerQuotaHalo*` 与 `composerHideVoiceButton`，并将 Codex Effort Slider 的 16 个状态键并入宿主配置）；设置页全部文案自动跟随 DSH 显示语言 (`en` / `zh-CN`)；`sidebarTitleContext` 只生成 `MM-DD` 日期前缀。Effort Slider 沿用 `dsh-pui-ces-*` 类名前缀、样式标记 `data-dsh-pui-style="effort-slider"`，占用 `conversation.input.right` 槽且受 `enabled` 与嵌套 `ctx.inject` 控制。
- **三层源码目录结构**：
  - `src/shared/`：纯无副作用 TypeScript（配置类型、默认值与校验、`palettes.ts` 色板纯数学计算、中英字典 `i18n.ts`），同时被 `host`、`client` 与 `node:test` 单测直接复用。
  - `src/host/`：运行于 Node / Electron Main。**只允许使用 Node 内置模块**（`node:fs`, `node:path`, `node:child_process`, `node:url`, `node:http`），禁止任何第三方 runtime npm 依赖。
  - `src/client/`：运行于浏览器 / Electron Renderer。只依赖 DOM / WebGL2 API 以及 `__ModuleLoader__` 提供的 `react` / `react-dom`。

---

## 2. 命名与 DOM/CSS 隔离规范

- **统一前缀**：
  - 插件 ID / 包名：`dsh-power-ui`
  - 宿主 HTTP 路由前缀：`/__pui/`（例如 `/__pui/settings`, `/__pui/git/context`, `/__pui/git/branches`, `/__pui/git/switch`, `/__pui/git/open-folder`）
  - 首屏注入全局变量：`window.__DSH_POWER_UI_BOOT__`
  - 客户端 `localStorage` 键前缀：`dsh.power-ui.*`
  - HTML 根开关标记：`data-dsh-pui-*`（例如 `data-dsh-pui-enabled`, `data-dsh-pui-sb-style`, `data-dsh-pui-keep-outline`, `data-dsh-pui-pin-overview`）
  - 注入子节点/Portal 标识：`data-dsh-pui-root="..."`、`data-dsh-pui-style="..."`
  - 所有注入 CSS 类名：`.dsh-pui-*`（严禁裸用 `.card`, `.row`, `.title`, `.btn` 等通用类名防止污染宿主样式）
- **保留与清晰注释**：
  - 新增类、公共函数、配置校验规则、复杂状态机转换与 WebGL 着色器 uniform 说明需给出简明中文或双语 JSDoc/注释（聚焦 **Why / Invariant**，不复述 **What**）；不破坏已有注释。

---

## 3. TypeScript 与 React 编码规范

1. **严格类型与无 `any` 蔓延**：启用 `tsconfig.json` `strict: true`；对 DSH 内部数据结构使用 `src/client/dsh-contracts.d.ts` 或 `import type` 约束，对外部输入（JSON 文件、HTTP body、Git 子进程 stdout）先经过窄化校验函数再入状态树。
2. **React 版本安全与 `jsx: classic` 规范**：
   - 使用 `React.createElement`（或设置 `esbuild` JSX transform 明确绑定到 `React.createElement`），避免部分 `__ModuleLoader__` 环境未暴露 `react/jsx-runtime` 导致的运行时找不到模块错误。
   - 不得使用过时或非标准的 `React` 内部私有字段（禁止依赖 `_reactFiber` / `__reactProps$`），全部 React 数据读取走合法 Slot Props 与 `useSyncExternalStore`。
3. **单一状态签名防重渲染**：
   - 侧栏监听、输入框流光检测、Title 更新均计算确定性字符串签名（如 `sig`），签名未变化时跳过 `createRoot` / `root.render` 与 DOM 写操作，杜绝无意义的 Mutation 循环与布局抖动。
4. **纯逻辑下沉、逻辑不重复**：
   - 颜色停止点计算、日期 `MM-DD` 格式化、已读/未读/消除状态机、参数范围 clamp (`25..200`) 必须抽成纯函数放于 `src/shared/` 或独立状态模块，UI 组件只做受控绑定与渲染。

---

## 4. WebGL、动画与 DOM 资源管理规范

1. **WebGL 严格生命周期 (`ComposerBeam`)**：
   - 单实例同时只允许挂载至视口内激活的 `[data-composer-card]`；使用 `IntersectionObserver` 暂停屏外渲染，使用 `document.hidden` 与 `window.blur`（降频至 `20fps`）节流；
   - 监听 `webglcontextlost` 立即降级至 SVG `<path pathLength="100">` 动画并在失焦/重连后安全恢复；
   - 组件卸载或开关关闭时必须调用 `deleteBuffer`、`deleteProgram` 及 `WEBGL_lose_context?.().loseContext()` 主动释放显存。
2. **Observer 与 CSS 干净退出 (`dispose`)**：
   - 每个 `MutationObserver`、`ResizeObserver`、`IntersectionObserver`、事件监听（统一携带 `AbortController.signal`）和动态 `<style>` 必须登记在 `apply(ctx)` 返回的清理回调内；
   - 插件被禁用、卸载或 `options.enabled === false` 时，所有 `html[data-dsh-pui-*]`、`[data-dsh-pui-title-prefix]`、注入 Portal 容器与自定义样式必须 100% 撤回。
3. **防布局抖动与防重入**：
   - `taskbarBadge` 修改 `document.title` 时必须加 `titleSyncing` 布尔锁防止触发自身 `MutationObserver` 死循环；
   - `titleContext` 与 `RunningGroup` 写 DOM 时避开正在进行的聚焦内联重命名输入框（如存在 `input`/`textarea` 或 `[contenteditable]` 编辑态则跳过覆盖）。

---

## 5. Git 操作与宿主进程安全规范

- `git-context.ts` 仅允许使用参数数组形式调用 `execFile` / `spawn('git', [...args], { shell: false })`，**严禁拼接 shell 字符串**，防止路径中含空格或特殊字符引起的注入或解析错误。
- 所有 Git 查询强制设置合理超时（如 `3000ms`）与 TTL 缓存（`12_000ms`）并合并同路径并发请求（Single-Flight）。
- `openFolder` 在启动系统目录前须校验目标路径确实存在于宿主磁盘且为文件夹（或工作树目录），拒绝非目录/非法控制字符。

---

## 6. 构建、静态审计与测试门禁

每次完成代码修改或准备交付时，必须按序跑通以下全部本地验证（零跳过、零放宽断言）：

1. **类型检查**：`npm run typecheck` (`tsc --noEmit`) 通过；
2. **构建与产物审计**：`npm run build` 产出 `dist/host.js` 与 `dist/client.js`，且 `scripts/audit-bundle.mjs` 检查通过：
   - `dist/client.js` 包含 `window.__ModuleLoader__.load` 与 `id: "dsh-power-ui"`；
   - **禁止出现** `require("@deepseek-ai/dsh-client-ui-` 或任何私有客户端包运行时引入；
   - `package.json` 声明的资源（`./dist/host.js`、`./dist/client.js`、`./cordis.patch.yml`、`./locale/en.json`、`./locale/zh.json`、`./icon.svg`、`docs/DETAIL*.md`）全部真实存在于磁盘且格式合规。
3. **自动化单元测试 (`node --test`)**：
   - 配置 Schema 校验与分组重置测试；
   - 运动帧率控制器 (`animationFps`) 与色板计算测试；
   - 监控分组 (`RunningGroup`) 未读/已读滞留与消除防回弹状态机测试；
   - Git 上下文/工作树识别真实临时仓库测试；
   - `jsdom` DOM 增强与 WebGL→SVG 降级、`<title>` 徽标守卫、`dispose()` 零残留测试。
4. **文档与参照隔离检查**：`git status` 确认 `reference/` 处于忽略状态、不出现在待提交变更中。
