# `dsh-power-ui` 详细开发方案文档（工程规格书）

> **插件标识**：`dsh-power-ui`（`package.json` `name` 与 `cordis.patch.yml` 条目 ID）  
> **目标平台**：DeepSeek Harness (`DSH`) `^0.3.0-rc.2`（Electron Desktop + Web GUI，Node `24.22.3`；2026-12-17 在 `0.3.0-rc.3` 实测）
> **参考实现**：`reference/agy-powertools`（仅作本地只读参考，`.gitignore` 已忽略且永不提交）  
> **配套规范**：[AGENTS.md](../AGENTS.md) · [DSH 插件开发规范](dsh-plugin-spec.md) · [代码编写规范](coding-standards.md) · [评估分析报告](evaluation-report.md)  
> **功能聚焦**：**模块一：流光与动效 (`beams-effects`)**、**模块二：侧栏与布局 (`beams-sidebar`)**、**DSH 原生风格设置选项页**，以及标准 DSH 展示包资源（**不做多账号切换**及其他非相关模块）。

> **2026-12-17 实施态更新**：上文保留为初始工程规格；当日后续变更（移除 `language` 配置、标题仅 `MM-DD`、接入 Codex Effort Slider 与设置页演示预览、rc.3 锚点修复）统一以文末 **§9** 为准。

---

## 1. 插件工程架构与标准合规包结构

### 1.1 `package.json` 与 `cordis.patch.yml` 精确契约

严格依据 DSH `0.3.0-rc.2` 官方 `host-plugin.md`、`ui-plugin.md` 与 `dsh-version.md` 规范：

```json
{
  "name": "dsh-power-ui",
  "version": "0.1.0",
  "private": true,
  "description": "Border beams, sidebar monitor, and workspace layout enhancements for DeepSeek Harness.",
  "icon": "./icon.svg",
  "license": "MIT",
  "type": "module",
  "engines": {
    "node": ">=22",
    "dsh": "^0.3.0-rc.2"
  },
  "exports": {
    ".": "./dist/host.js",
    "./client": "./dist/client.js",
    "./locale/*.json": "./locale/*.json",
    "./icon": "./icon.svg",
    "./package.json": "./package.json"
  },
  "files": [
    "dist",
    "cordis.patch.yml",
    "locale/*.json",
    "docs/DETAIL.md",
    "docs/DETAIL.zh.md",
    "docs/preview.svg",
    "icon.svg",
    "README.md"
  ],
  "scripts": {
    "typecheck": "tsc --noEmit",
    "build": "node scripts/build.mjs",
    "audit": "node scripts/audit-bundle.mjs",
    "test": "node --test test/*.test.mjs"
  },
  "devDependencies": {
    "esbuild": "^0.27.0",
    "jsdom": "^28.0.0",
    "typescript": "^5.7.0"
  },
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

- **`cordis.patch.yml`**：
  ```yaml
  - insert:
      - id: dsh-power-ui
        name: dsh-power-ui
  ```
- **关键合规设计**：
  1. `dependencies` **留空**：宿主包仅使用 Node 内置模块（`node:fs` / `node:fs/promises` / `node:path` / `node:child_process` / `node:url`）；客户端包运行时仅通过 `window.__ModuleLoader__` 向宿主获取 `react` / `react-dom`。避免本地软链接安装时向上解析不到 `@deepseek-ai/*` 内部包而启动崩溃。
  2. `engines.dsh: "^0.3.0-rc.2"`：保留预发布后缀以下界对齐当前 DSH 版本。

### 1.2 展示元数据与静态资源 (`locale/`, `icon.svg`, `docs/DETAIL*.md`)

DSH 插件管理器在不激活代码时即读取以下资源，必须随首期脚手架一并齐备：

1. **`locale/en.json` 与 `locale/zh.json`**：
   ```json
   // locale/en.json
   {
     "meta": {
       "title": "Power UI",
       "description": "Working border beams, sidebar running monitor, and workspace layout enhancements for DeepSeek Harness.",
       "detail": "docs/DETAIL.md"
     }
   }
   ```
   ```json
   // locale/zh.json
   {
     "meta": {
       "title": "Power UI（动效与侧栏）",
       "description": "为 DeepSeek Harness 提供输入框流光、侧栏运行监控分组与工作区布局增强。",
       "detail": "docs/DETAIL.zh.md"
     }
   }
   ```
2. **`icon.svg`**：严格 `width="36" height="36" viewBox="0 0 36 36"`，主体几何范围保持在中心 `18–22px` 区域，不含底色卡片、外发光滤镜、阴影、`<text>`、`foreignObject` 或外链资源，以简明双色圆角流光框 + 侧栏条纹矢量构成，浅/深色背景下均有足够对比度，文件 `< 4 KiB`。
3. **`docs/DETAIL.md` 与 `docs/DETAIL.zh.md` + `docs/preview.svg`**：
   - `DETAIL*.md` 严格只放一行图片引用：`![Power UI overview](preview.svg)`（中文为 `![Power UI 效果概览](preview.svg)`），不写 HTML、安装命令或标题重复说明；
   - `preview.svg` 为 `width="640" height="300" viewBox="0 0 640 300"` 纯静态扁平矢量图，保留 `32` 单位边缘留白，禁用 `<text>`、`<style>`、`<script>`、`<animate>` 与外链资源，示意「侧栏顶部监控组 + 侧栏运行流光 + 输入框分支胶囊与 流光边框」。

### 1.3 目录结构

```text
dsh-power-ui/ (本地工作目录 d:\workspace\dsh-power-ui)
├─ .gitignore                         # 忽略 reference/、node_modules/、dist/、*.tsbuildinfo
├─ AGENTS.md                          # AI Coding 红线与按需上下文指针
├─ package.json
├─ cordis.patch.yml
├─ tsconfig.json
├─ icon.svg
├─ locale/
│  ├─ en.json
│  └─ zh.json
├─ docs/
│  ├─ DETAIL.md
│  ├─ DETAIL.zh.md
│  ├─ preview.svg
│  ├─ dsh-plugin-spec.md
│  ├─ coding-standards.md
│  ├─ evaluation-report.md
│  └─ development-plan.md
├─ scripts/
│  ├─ build.mjs                       # 编译 dist/host.js 与 __ModuleLoader__ 封装 dist/client.js
│  └─ audit-bundle.mjs                # 8 项静态合规门禁检查
├─ src/
│  ├─ shared/
│  │  ├─ settings.ts                  # 全量 Schema、默认值、校验、resetKeys
│  │  ├─ palettes.ts                  # 色板 RGBA/Hex 定义、6 段插值、等待琥珀色
│  │  └─ i18n.ts                      # 全模块中英双语文案字典与语言解析
│  ├─ host/
│  │  ├─ index.ts                     # Cordis apply(ctx, config)、审计、index-inject
│  │  ├─ settings-store.ts            # $DSH_HOME/power-ui/settings.json 原子读写与队列串行
│  │  ├─ git-context.ts               # git-context 完整移植 (execFile/spawn + 12s TTL + worktree)
│  │  └─ routes.ts                    # /__pui/settings/* 与 /__pui/git/* HTTP/IPC 接口
│  └─ client/
│     ├─ index.ts                     # 客户端入口 apply(ctx)、生命周期与副作用总控
│     ├─ dsh-contracts.d.ts           # 纯类型声明（zero runtime import）
│     ├─ store.ts                     # 设置同步 Store + 实时预览态 (beamPreview / sidebarBeamPreview)
│     ├─ bridge.ts                    # DSH UiSessionStatus / Sessions / Workspaces / Theme 桥接层
│     ├─ motion.ts                    # 跨平台 createMotionController (15..60fps / 0 / hidden / blur)
│     ├─ effort-slider.ts             # 自 reference/dsh-codex-effort-slider 移植的推理等级滑条
│     ├─ ui/
│     │  ├─ Primitives.tsx            # 对齐 DSH 原生规格自绘组件 (Switch/Select/Segmented/Range/Button)
│     │  └─ primitives-css.ts         # 全部基于 --dsw-alias-* Tokens 的设置页 CSS
│     ├─ components/
│     │  ├─ SettingsSection.tsx       # 设置侧栏入口视图 (总开关 + 流光与动效 + 侧栏与布局 + 推理等级滑条)
│     │  ├─ EffortSliderSettings.tsx  # 推理等级滑条设置区 + 演示预览
│     │  ├─ SettingsIcon.tsx          # settings.section.icon 导航矢量图标
│     │  ├─ ComposerBeam.tsx          # WebGL2/WebGL1 SDF 着色器 + SVG strokeDasharray 降级
│     │  ├─ RunningGroup.tsx          # 顶部监控分组 + 未读/已读滞留状态机 + 拖拽调高 + 悬停浮卡
│     │  ├─ ComposerGitBar.tsx        # 工作树/目录与分支胶囊 + Popover 分支搜索与切换
│     │  └─ OverviewPinButton.tsx     # 右侧概览快捷图钉开关按钮
│     └─ enhancers/
│        ├─ sidebar-beam.ts           # 侧栏行 sweep/pulse-inner/pulse-outside 流光 + spinner 隐藏
│        ├─ title-context.ts          # MM-DD 标题前缀写入与编辑保护
│        ├─ project-limit.ts          # 对 SESSION_WATERMARK_BASE=5 的展开/收起兼容层
│        ├─ taskbar-badge.ts          # <title> MutationObserver + (N) 未读徽标
│        ├─ layout-overrides.ts       # keepTurnOutline / keepOverviewOpen / pinOverview / hideVoice
│        └─ global-styles.ts          # 统一注入样式表与 html[data-dsh-pui-*] 属性管理
└─ test/
   ├─ settings.test.mjs
   ├─ palettes-and-motion.test.mjs
   ├─ git-context.test.mjs
   ├─ running-group-state.test.mjs
   └─ dom-enhancers.test.mjs
```

---

## 2. 共享核心与数据契约 (`src/shared/*`)

### 2.1 配置 Schema 与边界校验 (`src/shared/settings.ts`)

1:1 映射 `reference/agy-powertools` 的 `beams-effects` 与 `beams-sidebar` 配置项，外加插件总开关（2026-12-17 统一配置后共 37 键：1 基础总开关 + 10 流光与动效 + 10 侧栏与布局 + 16 推理等级滑条配置；下表为初版 25 键历史草案，现行字段见 §9.1/§9.2 与 `src/shared/settings.ts`）：

| 所属组 | Key | 类型 / 枚举约束 | 默认值 | 归一化与校验规则 |
| :--- | :--- | :--- | :--- | :--- |
| **最小基座** | `enabled` | `boolean` | `true` | 非布尔回退 `true` |
| **流光与动效**<br>(`beams-effects`) | `animationFps` | `15 \| 24 \| 30 \| 45 \| 60 \| 0` | `0` | 非白名单数值回退 `0`（0 = 跟随屏幕） |
| ^ | `composerWorkingBeam` | `boolean` | `false` | 布尔校验 |
| ^ | `composerWorkingBeamPalette` | `'gemini' \| 'aurora' \| 'colorful' \| 'neon' \| 'accent'`<br>*(扩展保留 `'quota'`)* | `'gemini'` | 若未接入预算扩展，传入 `'quota'` 时自动映射回 `'gemini'`（或保留键值供后续开启） |
| ^ | `composerWorkingBeamSpeed` | `integer` (`25..200`, step `5`) | `100` | `Math.max(25, Math.min(200, Math.round(v)))` |
| ^ | `composerWorkingBeamThickness` | `integer` (`25..200`, step `5`) | `100` | `Math.max(25, Math.min(200, Math.round(v)))` |
| ^ | `composerQuotaHalo` ⚠️ | `boolean` | `false` | **预留扩展键**：默认 `false` 且首版不在 UI 强展 |
| ^ | `composerQuotaHaloWindow` ⚠️ | `'auto' \| 'weekly' \| '5h'` | `'auto'` | 预留扩展键 |
| ^ | `composerQuotaHaloTone` ⚠️ | `'semantic' \| 'monochrome'` | `'semantic'` | 预留扩展键 |
| ^ | `sidebarRunningBeam` | `boolean` | `false` | 布尔校验 |
| ^ | `sidebarRunningBeamStyle` | `'sweep' \| 'pulse-inner' \| 'pulse-outside'` | `'sweep'` | 白名单枚举校验 |
| ^ | `sidebarRunningBeamPalette` | `'sync' \| 'gemini' \| 'aurora' \| 'colorful' \| 'neon' \| 'accent'` | `'sync'` | 白名单枚举校验 |
| ^ | `sidebarRunningBeamSpeed` | `integer` (`25..200`, step `5`) | `100` | `Math.max(25, Math.min(200, Math.round(v)))` |
| ^ | `sidebarHideNativeSpinner` | `boolean` | `true` | 布尔校验 |
| **侧栏与布局**<br>(`beams-sidebar`) | `sidebarTitleContext` | `boolean` | `false` | 布尔校验 |
| ^ | `sidebarRunningGroup` | `boolean` | `false` | 布尔校验 |
| ^ | `sidebarRunningGroupKeepUnread` | `boolean` | `false` | 布尔校验 |
| ^ | `sidebarRunningGroupKeepRead` | `boolean` | `false` | 布尔校验 |
| ^ | `sidebarProjectLimit` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 10 \| -1` | `0` | 仅白名单 8 个整数；DSH `0` 对应原生基准 `5` |
| ^ | `taskbarBadge` | `boolean` | `true` | 布尔校验 |
| ^ | `keepTurnOutline` | `boolean` | `true` | 布尔校验 |
| ^ | `keepOverviewOpen` | `boolean` | `true` | 布尔校验 |
| ^ | `pinOverview` | `boolean` | `false` | 布尔校验 |
| ^ | `composerGitBar` | `boolean` | `false` | 布尔校验 |
| ^ | `composerHideVoiceButton` | `boolean` | `false` | 布尔校验 |

- **重置组常量**：
  - `BEAMS_EFFECTS_RESET_KEYS`：10 键（`animationFps` 至 `sidebarHideNativeSpinner`）。
  - `BEAMS_SIDEBAR_RESET_KEYS`：10 键（`sidebarTitleContext` 至 `composerGitBar`）。
  - `EFFORT_SLIDER_RESET_KEYS`：16 键（`effortMotion` 至 `effortEffectBurst`）。

### 2.2 色板定义与停止色算法 (`src/shared/palettes.ts`)

1:1 保留参考项目 WebGL RGBA 与 CSS 停止色：

- `gemini`: `['#4285F4', '#9B72CB', '#EB4335', '#FA8C33', '#FABC05', '#34A853']`
  （GL float: `[0.26,0.52,0.96,1]`, `[0.61,0.45,0.80,1]`, `[0.92,0.26,0.21,1]`, `[0.98,0.55,0.20,1]`, `[0.98,0.74,0.02,1]`, `[0.20,0.66,0.33,1]`）
- `aurora`: `['#29E09E', '#26BDFA', '#7561FA', '#DB70FA']`
  （GL float: `[0.16,0.88,0.62,1]`, `[0.15,0.74,0.98,1]`, `[0.46,0.38,0.98,1]`, `[0.86,0.44,0.98,1]`）
- `colorful`: `['#33D170', '#2E94F2', '#AD57F2', '#FA57A3', '#FA9E38']`
  （GL float: `[0.20,0.82,0.44,1]`, `[0.18,0.58,0.95,1]`, `[0.68,0.34,0.95,1]`, `[0.98,0.34,0.64,1]`, `[0.98,0.62,0.22,1]`）
- `neon`: `['#00D6FA', '#4766FF', '#D133FA', '#FA3394']`
  （GL float: `[0.00,0.84,0.98,1]`, `[0.28,0.40,1.00,1]`, `[0.82,0.20,0.98,1]`, `[0.98,0.20,0.58,1]`）
- `accent`: **DSH 主题品牌色自适应**：
  - WebGL 端：`resolveAccentRgb()` 从 `var(--dsw-alias-brand-primary, #4D6BFE)`（回退 `--dsw-alias-state-business-primary`）经 `1×1` Canvas 像素读出精确 `[r, g, b]`，构造 `[[r,g,b,0.32], [r,g,b,1], [hiR,hiG,hiB,1], [r,g,b,0.32]]`（`hi = min(1, c * 1.18 + 0.12)`）；
  - CSS 端：`['var(--dsw-alias-brand-primary)', 'color-mix(in srgb, var(--dsw-alias-brand-primary) 72%, white)', 'var(--dsw-alias-brand-primary)']`。
- `waiting`（待确认警示固定色）：`['#D97706', '#F59E0B', '#FCD34D', '#FCD34D', '#F59E0B', '#D97706']`。
- **`expandPaletteStops(colors)`**：将 1~6 色均匀线性插值扩展为固定 6 个 CSS `--dsh-pui-stop-0..5` 变量（采用 `color-mix(in srgb, lo (100-p)%, hi p%)`）。

---

## 3. 宿主半边设计 (`src/host/*`)

### 3.1 入口与防阻塞注入 (`src/host/index.ts`)

```ts
// 模块顶层不导出 inject 数组（避免任意缺失可选服务阻塞插件树）
export function apply(ctx: HostContext, initialConfig?: Record<string, unknown>): void {
  try {
    auditClientBundle(ctx.logger); // 只读检查 dist/client.js 格式与禁用依赖，仅告警不抛错
    const store = createSettingsStore(resolveStorePath(ctx), initialConfig);
    const gitService = createGitContextService();

    // 1. HTML 首屏配置同步注入（即使 Web Server 启用前加载客户端也可立读启动快照）
    ctx.on('webserver/index-inject', (table) => {
      table.push({
        kind: 'global',
        name: '__DSH_POWER_UI_BOOT__',
        value: { settings: store.get(), version: PLUGIN_VERSION }
      });
    });

    // 2. 嵌套可选注入 webServer：CLI/headless Profile 下静默不触发、绝不阻塞 Fiber
    ctx.inject(['webServer'], (sub) => {
      sub.effect(() => {
        const unregister = sub.webServer.register({
          kind: 'prefix',
          path: '/__pui',
          handler: createRoutesHandler({ store, gitService })
        });
        return () => { try { unregister?.(); } catch {} };
      });
    });

    // 3. 如宿主挂载了 dsh-settings 表单生成器，静默抑制其自动生成重复配置页（保留 config 能力）
    ctx.inject(['settings'], (sub) => {
      sub.effect(() => sub.settings.configure?.({ auto: false }, ctx.fiber));
    });
  } catch (err) {
    try { ctx?.logger?.warn?.('[dsh-power-ui] host apply failed (fail-open):', err); } catch {}
  }
}
```

### 3.2 设置持久化 (`src/host/settings-store.ts`)

- **存储路径**：优先 `path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'power-ui', 'settings.json')`（不篡改用户 Profile 下的 `cordis.patch.yml`）。
- **合并优先级**：`DEFAULT_SETTINGS` <- `initialConfig`（如果用户在 `cordis.patch.yml` 为本插件手动写了 `config:`，作为基线默认值） <- `settings.json` 持久化内容。
- **原子与串行写入**：维护内部 `Promise` 写入队列 `writeQueue`；每次写入先写入同目录 `.tmp.<pid>.<rand>` 再 `fs.promises.rename` 替换，防止双开或断电产生半截损坏 JSON。

### 3.3 Git 与 Worktree 探测服务 (`src/host/git-context.ts`)

完整移植并增强 `reference/agy-powertools/lib/git-context.mjs`：

- **路径安全与缓存**：
  - 缓存上限 `GIT_CACHE_LIMIT = 128`（LRU 淘汰最旧 key），`DEFAULT_GIT_CACHE_TTL_MS = 12_000`；
  - 并发相同 `cacheKey` 请求走 `inflightMap` Single-Flight 复用同一子进程探测；
  - Windows 路径大小写不敏感归一 (`normalizePathKey`)。
- **探测逻辑 (`inspectWorkspaceGit`)**：
  1. 检查 `lstat(startPath)` 是否存在，缺失目录返回 `{ available: false, missing: true, ... }`；
  2. 向上最多 `MAX_PARENT_DEPTH = 12` 层查找 `.git`（目录或 Worktree `.git` 指针文件）；
  3. 若 `.git` 是文件，解析 `gitdir: <rel>`（上限 `readBoundedText(..., 2048)`），检测 `/\.git\/worktrees\//` 或 `commondir` 判断 `isWorktree`，并从 `commondir` 反推真实 `repoName`；
  4. 检测操作状态 marker (`rebase-merge`, `rebase-apply`, `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, `BISECT_LOG`)；
  5. 读取 `HEAD` 解析当前 `branch` 或 `detached` + 7 位短 SHA `headSha`。
- **分支管理 (`listWorkspaceBranches` & `switchWorkspaceBranch`)**：
  - 所有子进程均使用 `execFile('git', [...args], { cwd, timeout: 6000, maxBuffer: 2 * 1024 * 1024, shell: false })`；
  - 读取本地分支：`['-c', 'core.quotepath=false', 'for-each-ref', '--format=%(refname:short)\t%(HEAD)', 'refs/heads']`；
  - 读取 Worktree 占用：`['-c', 'core.quotepath=false', 'worktree', 'list', '--porcelain']`，标出被其他 Worktree 占用的分支路径；
  - 切换前置校验：`UNSAFE_BRANCH_RE` 拦截非法分支名 -> 检查是否处于 `operation` (`OPERATION_IN_PROGRESS`) -> 检查是否被他人 Worktree 占用 (`CHECKED_OUT_IN_WORKTREE`) -> 执行 `git switch -- <branch>`（旧 Git 报错回退 `git checkout`）-> 冲突识别 `CHECKOUT_CONFLICT` -> 清空缓存并强刷最新 `GitContextResult`。
- **安全打开文件夹 (`openFolder`)**：
  - 校验路径规范化后 `fs.stat` 必须存在且 `st.isDirectory()`，拒绝控制字符与非目录；
  - 使用 `spawn`（`shell: false`, `detached: true`）：Windows `explorer.exe [dir]`，macOS `open [dir]`，Linux `xdg-open [dir]`。

### 3.4 HTTP/IPC 路由协议 (`src/host/routes.ts`)

挂载于 `prefix: '/__pui'`，同时兼容 Web HTTP 与 Electron IPC Fetch Bridge（`req.url` 只取 pathname/search，Body 限制 `<= 256 KiB`）：

| 方法与路径 | 请求参数 | 成功响应 (`200`) | 错误码 |
| :--- | :--- | :--- | :--- |
| `GET /__pui/settings` | 无 | `{ ok: true, settings: PowerUiSettings }` | `500` |
| `PATCH /__pui/settings` | JSON `{ patch: Partial<PowerUiSettings> }` | `{ ok: true, settings: PowerUiSettings }` | `400` / `413` |
| `POST /__pui/settings/reset` | JSON `{ group: 'effects' \| 'sidebar' \| 'all' }` | `{ ok: true, settings: PowerUiSettings }` | `400` |
| `GET /__pui/git/context` | `?path=<encoded>&force=0\|1` | `{ ok: true, git: GitContextResult \| null, gitSig: string }` | `400` |
| `GET /__pui/git/branches` | `?path=<encoded>` | `{ ok: true, repoName, currentBranch, operation, git, gitSig, branches: BranchItem[] }` | `400` / `404` |
| `POST /__pui/git/switch` | JSON `{ path: string, branch: string }` | `{ ok: true, unchanged, branch, git, gitSig }` 或 `{ ok: false, code, error, ... }` | `400` / `409` |
| `POST /__pui/git/open-folder` | JSON `{ path: string }` | `{ ok: true }` | `400` / `404` |

---

## 4. 客户端半边总控与 DSH 数据桥接 (`src/client/*`)

### 4.1 入口生命周期与零泄漏清理 (`src/client/index.ts`)

```ts
export const inject = ['slots'] as const; // 'slots' 为 web 组合必选服务

export function apply(ctx: ClientContext): () => void {
  const disposables: Array<() => void> = [];
  const abortController = new AbortController();
  disposables.push(() => abortController.abort());

  try {
    const store = createClientStore(ctx);       // 首屏读 window.__DSH_POWER_UI_BOOT__ + localStorage，并异步同步 /__pui/settings
    const bridge = createDshBridge(ctx);        // 收集 uiSession.sessionStatus + useSessions + useWorkspaces
    const motion = createMotionController(document, window);

    // 1. 注册全局样式表与根属性同步器
    const styleEnhancer = createGlobalStylesEnhancer({ store, signal: abortController.signal });
    // 2. 注册原生设置页与图标
    registerSettingsSlots(ctx, { store, bridge, disposables });
    // 3. 注册会话作用域交互与修饰器（ComposerBeam, ComposerGitBar, OverviewPinButton）
    registerConversationSlots(ctx, { store, bridge, motion, disposables });
    // 4. 启动纯 DOM/CSS 增强调度器（SidebarBeam, RunningGroup Portal, TitleContext, ProjectLimit, TaskbarBadge, LayoutOverrides）
    const runtime = mountRuntimeEnhancers({ ctx, store, bridge, motion, signal: abortController.signal });

    disposables.push(() => runtime.dispose(), () => styleEnhancer.dispose(), () => motion.dispose(), () => bridge.dispose(), () => store.dispose());
  } catch (err) {
    console.warn('[dsh-power-ui] client apply error (fail-open):', err);
  }

  return () => {
    for (let i = disposables.length - 1; i >= 0; i--) {
      try { disposables[i]?.(); } catch {}
    }
  };
}
```

### 4.2 DSH 运行态与会话目录桥接 (`src/client/bridge.ts`)

由于 `dsh-power-ui` 有若干全局 DOM 增强器（顶部监控分组 `RunningGroup`、侧栏流光、`MM-DD` 日期前缀、`taskbarBadge` 未读标题）需要在 React 树之外或侧栏顶部独立同步状态，同时 **严禁运行时导入内部 `@deepseek-ai/dsh-client-ui-*` 包**：

- **数据采集通道**：
  1. **`ctx.uiSession?.sessionStatus`**（通过可选检查读取，也可从 Slot Props `useSessionStatus` 获取）：订阅每个 `sessionId` 的：
     - `running: boolean | undefined`
     - `pendingInteraction: unknown | undefined`（非空即判定 `status = 'waiting'`）
     - `completionUnread: boolean`（用于 `keepUnread` 与 `taskbarBadge`）
     - `completionFailed: boolean`
  2. **轻量隐藏探针 Slot 挂载 (`sidebar.workspaces` / `sidebar.session.row.trailing` / `conversation.composer.dock`)**：
     - 挂载 `BridgeRelay`（`return null`），仅订阅轻量投影快照：`useSessions` 与 `useWorkspaces`（只读取列表摘要 `id`, `title`, `createdAt`, `updatedAt`, `archived`, `blank`, `retainedBy?.mainView`，**绝不调用 `bind` 强制激活未打开的历史会话**）。
     - 在会话作用域内（`conversation.composer.dock` 或 `conversation.input.overlay`）向 `bridge` 汇报当前会话的 `sessionId`、`workspaceId`、`workspacePath`、`running`、`pendingInteraction` 及 `isBlank`。
- **增量签名抑制 (`publishIfChanged`)**：对每次快照计算稳定签名字符串（仅包含必要字段），签名未变时不触发侧栏与全局重写。

---

## 5. DSH 原生风格设置选项页详设 (`src/client/ui/*` & `SettingsSection.tsx`)

### 5.1 零内部依赖的自绘原生控件规格 (`src/client/ui/Primitives.tsx`)

完全对照已验证的 DSH `0.3.0-rc.2` 内部源码（`GeneralSection.module.css`、`DeveloperToolsRow.module.css`、`DesktopChannelRow.module.css`、`Switch.module.css`、`Button.module.css`、`SegmentedControl.module.css`）实现，**所有颜色与圆角仅引用 DSH `--dsw-*` Tokens**：

| 组件 | 精确结构与 CSS 规格 | 无障碍与交互规则 |
| :--- | :--- | :--- |
| **SettingsPage** | `.dsh-pui-settings`: `display:flex; flex-direction:column; gap:28px; width:100%; min-width:0; padding:8px 0; color:var(--dsw-alias-label-primary)` | 语义结构 `<div className="dsh-pui-settings"><h2>...</h2><section>...</section></div>` |
| **SectionGroup** | `.dsh-pui-group`: `display:flex; flex-direction:column; gap:10px; min-width:0`<br>`.dsh-pui-group-head`: flex 两端对齐，`h3` 左侧 (`13px / 22px, weight:500`)，右侧可放「恢复默认」Button<br>`.dsh-pui-card`: `min-width:0; padding:0 16px; border:0.5px solid var(--dsw-alias-settings-card-stroke); border-radius:var(--dsw-radius-xl); background:var(--dsw-alias-settings-card-fill)` | 使用 `<section aria-labelledby={id}>`，分组重置立即同步刷新表单 |
| **SettingRow** | `.dsh-pui-row`: `display:flex; align-items:center; justify-content:space-between; gap:24px; padding:16px 0; border-bottom:0.5px solid var(--dsw-alias-border-l2)`（卡片内最后一个区块去底边 `border-bottom:none`）<br>标题 `14px/22px`, `var(--dsw-alias-label-primary)`；副描述 `12px/18px`, `margin-top:4px`, `var(--dsw-alias-label-tertiary)`，宽屏 `padding-right:48px` (`@media (max-width:767px)` 降为 `16px`) | 控件关联 `aria-labelledby` 与 `aria-describedby` |
| **SubDrawer** | 父开关开启后在**同一行块容器内部**展开，避免多层卡片套壳：`padding:12px 0 4px 12px; border-top:0.5px solid var(--dsw-alias-border-l2); display:flex; flex-direction:column; gap:12px` | 随父开关关闭流畅收起 |
| **Switch** | `<button type="button" role="switch" aria-checked={checked}>`；宽 `36px` 高 `20px`，`padding:2px; border:0; border-radius:999px`；关闭背景 `var(--dsw-alias-border-l3)`，开启 `var(--dsw-alias-brand-primary)`；内部滑块 `16×16px` `border-radius:50%`，关闭背景 `var(--dsw-alias-switch-thumb)`，开启 `var(--dsw-alias-label-primary-foreground)` 且 `transform:translateX(16px)` (`120ms ease`) | 支持 Space/Enter 切换，`:focus-visible` `var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary))` `outline-offset:2px` |
| **SelectMenu** | 触发按钮复用 `DesktopChannelRow.selector`：`height:36px; padding:0 14px; border:none; border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-module-platform); color:var(--dsw-alias-label-primary); font-size:14px; line-height:22px`，悬停 `var(--dsw-alias-interactive-bg-hover)`；下拉 Menu 使用 Portal 或高 z-index 浮层：`background:var(--dsw-alias-bg-layer-1); box-shadow:var(--dsw-elevation-panel); border-radius:var(--dsw-radius-lg)` | 支持点击外部关闭、`Escape` 归还焦点至触发器、上下方向键导航选项 |
| **Segmented** | 复用 `SegmentedControl`：`display:inline-grid; grid-auto-flow:column; grid-auto-columns:1fr; gap:2px; padding:4px; border-radius:var(--dsw-radius-md); background:var(--dsw-alias-interactive-bg-hover)`；滑动指示器 `.indicator`：`background:var(--dsw-alias-bg-layer-1); border-radius:var(--dsw-radius-sm); box-shadow:var(--dsw-elevation-soft); transition:transform 160ms ease`；选项高 `28px`, `font-size:13px/20px, weight:500` | `role="tablist"` + `role="tab"` + `aria-selected` |
| **SliderRow** | `<input type="range" min={25} max={200} step={5}>` 轨道高 `5px`，动态 `linear-gradient(to right, var(--dsw-alias-brand-primary) X%, var(--dsw-alias-border-l3) X%)`，右侧等宽 `tabular-nums` 读数（速度显示 `1.0x`/`1.25x`，粗细显示 `100%`） | 键盘左右键以 `5%` 步进实时生效 |
| **Button** | `.sm`: `height:28px; padding:0 10px; font-size:12px; border-radius:var(--dsw-radius-sm)`；`.ghost`: 悬停 `var(--dsw-alias-interactive-bg-hover)`；`.outline`: `box-shadow:inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsw-alias-border-l3)`；`.primary`: `background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground)` | 支持 `aria-pressed` 用于实时预览状态切换 |

### 5.2 设置页挂载点与完整选项结构 (`SettingsSection.tsx`)

- **Slot 挂载**：
  - `ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'dsh-power-ui', order: 80, label: () => t('nav.label') }, SettingsSection))`
  - `ctx.slots.inject('settings.section.icon', () => ctx.slots.register({ name: 'settings.section.icon', id: 'dsh-power-ui' }, SettingsIcon))`
  - 说明：依 `dsh-client-ui-settings` 契约，同一注册自动呈现在 DSH 设置模态框左侧导航 **与** 插件详情页，零冗余维护两套表单。
- **页面结构（严格精简为 2 大业务区块 + 最小总控）**：
  1. **顶部页标题与总控卡**：
     - 页标题：`Power UI`（英文 `Power UI`）
     - 行 1：`启用 Power UI` (`enabled`) — 关闭后折叠下方两张业务卡并立即清除所有端上装饰（保留配置值）；
  2. **区块一：「流光与动效」**（分组右上角提供「恢复默认」按钮重置 `BEAMS_EFFECTS_RESET_KEYS`）：
     - **动画帧率 (`animationFps`)**：`SelectMenu`（`15 FPS`, `24 FPS`, `30 FPS`, `45 FPS`, `60 FPS`, `跟随屏幕`）。
     - **工作时输入框流光 (`composerWorkingBeam`)**：`Switch`，开启后同卡内部展开子面板：
       - `流光配色`：5 枚圆点药丸按钮（`Gemini` / `极光 Aurora` / `炫彩 Colorful` / `霓虹 Neon` / `主题色 Accent`，每枚带对应渐变小圆点 + `aria-pressed`）；
       - `流光速度`：`25%..200%` `SliderRow`（读数 `0.25x..2x`）；
       - `流光粗细`：`25%..200%` `SliderRow`（读数 `25%..200%`）；
       - `实时预览`：状态切换按钮（`试用预览` / `停止预览`），启用后强制所有可见对话输入框点亮流光；关闭设置面板时自动关闭预览状态（通过 `useEffect` cleanup）。
     - **侧栏运行中会话流光 (`sidebarRunningBeam`)**：`Switch`，开启后同卡内部展开子面板：
       - `流光样式`：`Segmented`（`底部扫光` / `内发光脉冲` / `外光晕脉冲`）；
       - `侧栏流光配色`：6 枚圆点药丸按钮（`跟随输入框 Sync` / `Gemini` / `极光` / `炫彩` / `霓虹` / `主题色`）；
       - `侧栏流光速度`：`25%..200%` `SliderRow`；
       - **内联微缩动效舞台 (`dsh-pui-beam-stage`)**：直接复刻参考项目 `renderBeamStage`，在设置面板内即刻以当前所选样式/配色/速度播放一条真实预览行，无需切换页面即可对比手感；
       - `实时预览`：按钮切换 `sidebarBeamPreview`（同时在真正侧栏点亮一条示例运行会话，如设置关闭或离页自动清除）；
       - `隐藏原生加载指示器` (`sidebarHideNativeSpinner`)：子 `Switch`。
  3. **区块二：「侧栏与布局」**（分组右上角提供「恢复默认」按钮重置 `BEAMS_SIDEBAR_RESET_KEYS`）：
     - `侧栏标题显示创建日期` (`sidebarTitleContext`)：`Switch`
     - `侧栏进行中会话监控分组` (`sidebarRunningGroup`)：`Switch`，开启后同卡内部展开：
       - `在顶部分组保留未读会话` (`sidebarRunningGroupKeepUnread`)：子 `Switch`
       - `在顶部分组保留已查看会话` (`sidebarRunningGroupKeepRead`)：子 `Switch`
     - `项目默认显示会话数` (`sidebarProjectLimit`)：`SelectMenu`（`默认 (5)`, `1 条`, `2 条`, `3 条`, `4 条`, `5 条`, `10 条`, `全部展开`）
     - `任务栏未读提醒` (`taskbarBadge`)：`Switch`
     - `始终显示会话目录` (`keepTurnOutline`)：`Switch`
     - `切换会话时保持概览` (`keepOverviewOpen`)：`Switch`
     - `窄窗口固定概览面板` (`pinOverview`)：`Switch`
     - `输入框工作树与分支提示` (`composerGitBar`)：`Switch`
      - `隐藏输入框语音模式按钮` (`composerHideVoiceButton`)：`Switch`
   4. **区块三：「推理等级滑条」**（`EffortSliderSettings`，紧接「侧栏与布局」之后）：
      - 原右键菜单的 15 项设置全部改为设置行（手感、功能、外观分组），每项带说明文字；提供「恢复默认外观」「全部恢复默认」。
      - 下方提供「演示预览」：复用真实 `.dsh-pui-ces-*` 滑条 DOM、样式与算法，支持拖动并随设置实时变化，不影响真实会话设置。

---

## 6. 核心模块详细实现规格

### 6.1 帧率控制器 (`src/client/motion.ts`)

1:1 移植 `reference/agy-powertools/lib/native-motion.mjs` 并移除 `platform === 'darwin'` 平台锁，使其在 Windows Electron 与浏览器同样有效：

- **常量**：`ANIMATION_FPS_OPTIONS = [15, 24, 30, 45, 60, 0]`，`FRAME_REQUEST_LEAD_MS = 4`。
- **关键算法**：
  - 当 `fps > 0`：`frameInterval = 1000 / fps`。每次 `scheduleFrame()` 检查距离下一目标时间戳 `remaining = nextFrameAt - performance.now()`；若 `remaining > 4`，先使用 `setTimeout(..., Math.ceil(remaining - 4))` 睡眠并在到期后再挂 `requestAnimationFrame`，避免 exact timer 错过 vsync 导致 60Hz 掉半帧；
  - 监听 `document.hidden`（`visibilitychange`），切后台时立刻 `cancelFrame()` 且清除 `nextFrameAt`；切回前台再唤醒；
  - **严格限定 CSS 动画管理范围**：仅跟踪本插件自有动画（`animationName` 以 `dsh-pui-` 开头），使用 `animation.pause()` + `onFrame` 步进更新 `animation.currentTime`，不干扰 DSH 原生其他微交互动画；关闭时恢复 `animation.play()`。
  - **WebGL 接口**：`motion.requestFrame(cb)` 返回单次取消函数，供 `ComposerBeam` 在 `fps > 0` 且窗口聚焦时托管刷新节奏。

### 6.2 输入框 WebGL SDF 流光与 SVG 降级 (`src/client/components/ComposerBeam.tsx`)

1. **挂载宿主精确锚定**：
   - 在 `conversation.input.overlay` 或 `conversation.composer.dock` 内的组件通过 ref 向上 `closest('[data-composer-card]')` 获取官方输入卡片元素（不依赖混淆 `.card` 类名）；
   - 将 Canvas / Fallback SVG 渲染在 `[data-composer-card]` 内作为全覆盖零事件底层覆层（确保卡片 `position: relative` 不破坏 DSH 原始排版，`pointer-events: none; z-index: 3`），使用 `ReactDOM.createPortal(..., cardEl)` 实现安全隔离挂载并在组件销毁/会话切换时干净卸除。
   - **尺寸追踪**：`ResizeObserver` 测量 `cardEl.getBoundingClientRect()` 的 `w`, `h` 及 `parseFloat(getComputedStyle(cardEl).borderRadius) || 20`，仅当 Δ > `0.5px` 才更新状态；宽高任一 `< 20px` 时不渲染。
2. **激活态判定**：
   - `beamActive = Boolean(enabled && composerWorkingBeam && (beamPreview || sessionState.running || sessionState.pendingInteraction))`
   - 支持连续淡入（`st.fade = min(1, fade + dt / 0.32)`，约 `320ms`）与淡出（`st.fade = max(0, fade - dt / 0.55)`，约 `550ms`），使用 Smoothstep `fade * fade * (3 - 2 * fade)` 防止突兀断层。
3. **WebGL2 优先 / WebGL1 回退着色器细节**：
   - 完整保留 `BEAM_VERT_SRC` 与 `BEAM_FRAG_SRC`：
     - `sdRoundedBox(p, hs, r)` 计算当前像素到圆角卡片边界精确有向距离；
     - `perimeterParam` 与 `boundaryPoint` 计算周长归一化弧参数 `0..1`（弧长占比 `u_arc = 0.34`，角速度 `(dt * speedScale) / 2.8`）；
     - `orbitGlowBlobs`: 沿弧段采样 48 个高斯衰减光斑并按 `pow(sin(PI * t), 1.6)` 做头尾收窄；
     - **DSH 主题感知修复**：`isDark = Boolean(document.body?.hasAttribute('data-ds-dark-theme'))`（区别于原版的 `html.dark`），动态调整 `u_glow = (isDark ? 12.5 : 9.0) * thickness` 与 `u_intensity = isDark ? 0.96 : 0.90`、`u_dark` 混合权重。
   - **Canvas 画布与显存边界**：
     - `canvasPad = Math.max(6, Math.ceil(4.4 * thicknessScale + 1.6))`，样式 `inset: -${canvasPad}px; width: calc(100% + ${canvasPad * 2}px); height: calc(100% + ${canvasPad * 2}px)`；
     - `dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1))`；
     - Uniform 脏检测缓存（`uploaded`），仅尺寸/暗色/粗细/色板变化时重传矩阵与色板。
4. **节流与双级降级保障**：
   - `IntersectionObserver` 滚出视口即停并 `gl.clear(COLOR_BUFFER_BIT)`；
   - `document.hidden` 立即暂停；
   - `window.blur` 且 `animationFps === 0` 时退化到 `setTimeout(..., 50)`（20 FPS）；`animationFps > 0` 失焦时完全暂停节省功耗；
   - 捕获 `webglcontextlost`（`preventDefault()`）或上下文创建失败时切换 `fallback = true`，无缝渲染关闭路径 SVG `<path pathLength="100" strokeDasharray="32 68">` + CSS `@keyframes dsh-pui-beam-dash` (`2.8s / speed`)；
   - Unmount 时依次释放 `deleteBuffer` / `deleteProgram` / `WEBGL_lose_context?.().loseContext()`。

### 6.3 侧栏运行流光 (`src/client/enhancers/sidebar-beam.ts`)

1. **宿主与属性绑定**：
   - 根属性挂在 `document.documentElement`：
     - `data-dsh-pui-sb-palette="<effectivePalette>"`
     - `data-dsh-pui-sb-style="sweep|pulse-inner|pulse-outside"`
     - `data-dsh-pui-sb-hide-spinner="true"`（仅 `beamOn && sidebarHideNativeSpinner` 时写入）
     - `--dsh-pui-sb-speed`: `0.25..2.0`
     - 若选 `'accent'` 色板，监听主体或样式改变更新 `--dsh-pui-stop-0..5`
   - 扫描侧栏中 `[data-row-key^="session:"]`（提取 `sessionId = key.slice('session:'.length)`）以及顶部监控组的 `.dsh-pui-run-item`。
   - 对状态处于 `running || pendingInteraction`（或预览示例行）的行：
     - 设置 `data-dsh-pui-sb-running="true"` 与 `data-dsh-pui-sb-state="waiting" | "running"`（当存在 `pendingInteraction` 时置 `'waiting'`，CSS 规则立即覆写为琥珀色并停止 `hue-rotate`）；
     - 插入子节点 `<span class="dsh-pui-sb-layer" data-dsh-pui-root="sidebar-beam" aria-hidden="true">`，内含双层结构：`.dsh-pui-sb-glow`（渐变外溢晕/三光斑）+ `.dsh-pui-sb-border`（使用 `mask-composite: exclude` 镂空出精确 1px 发光边框）。
2. **3 种风格 CSS 机理（1:1 复刻并重命名前缀）**：
   - `sweep`：`.dsh-pui-sb-slide` 沿 X 轴从 `-56%` 扫向 `104%`（周期 `2.8s / --dsh-pui-sb-speed`），明暗两侧遮罩渐隐，底部呈现光羽毛尾 `.dsh-pui-sb-plume`（暗色加浓 opacity）与高亮边线 `.dsh-pui-sb-edge`；
   - `pulse-inner`：启用 3 个错开周期与相位的径向渐变光斑 `.dsh-pui-sb-p1` (`4.1s`)、`.dsh-pui-sb-p2` (`5.7s`, `-1.9s`)、`.dsh-pui-sb-p3` (`7.3s`, `-3.8s`) + `hue-rotate` (`10s`)，内发光区域采用四角渐隐复合遮罩，保证行内文字始终清晰可读；
   - `pulse-outside`：解除行自身 `overflow: visible`，将 `.dsh-pui-sb-glow` 外扩 `inset: -4px -3px; padding: 4px 3px` 并借助 `mask-composite: exclude` 仅保留行轮廓外部的柔和雾化脉冲晕，行内部保持干净底色。
3. **隐藏原生加载旋转器 (`sidebarHideNativeSpinner`)**：
   - 通过稳定结构匹配行首第一个状态位容器内呈现运行加载环的 `<StateDot>` 节点（例如 `[data-row-key^="session:"] > span:first-child` 内部无 `[data-state]` 的动画旋转元素或含动画的 SVG/span），标记 `data-dsh-pui-native-spinner="true"` 并仅在行流光激活且 `status !== 'waiting'` 时以 CSS `display: none !important` 隐藏，确保 `warning` / `error` 状态指示点绝不被误藏。

### 6.4 侧栏运行监控分组 (`src/client/components/RunningGroup.tsx`)

1. **挂载策略（兼容 DSH 侧栏折叠 Rail）**：
   - 观测 `[data-sidebar-list-area]`；当侧栏宽度折叠成 56px Rail（判断列表头与工作区内容隐藏状态或容器宽度 `< 120px`）时不挂载组 UI；
   - 展开宽态时，通过固定前插挂载点容器 `div[data-dsh-pui-root="running-group-host"]` 插入至 `[data-sidebar-list-area]` 内 `[data-sidebar-workspace-header]` 之前（若未找到 header 节点则退回列表首子节点之前），以 `ReactDOM.createPortal` 渲染 `RunningGroup`；空闲且无滞留条目时返回 `null`，占 `0px` 高度。
2. **状态机与滞留防跳变核心规则（完整移植）**：
   - 输入数据来自 `bridge`：
     - `runningById`: 所有 `status.running === true || status.pendingInteraction !== undefined`（`preview` 模式且真实为空时注入 1 条 `__preview__` 演示行）；
     - `unreadById`: 所有 `!runningById.has(id) && status.completionUnread === true`。
   - **保留与防误消机制**：
     - **`activeOrder` Map**：新启动任务按 `updatedAtMs` 降序授予自增序号，避免多任务并发运行时因为每次心跳微调时间戳导致行顺序频繁上下跳动；
     - **`lastSeenUnread` (`{ item, viewed }`)**：追踪未读条目是否已在打开态被查看；
     - **`keepRead` (`retainedItems`, 上限 20)**：当任务结束且在界面已查看（或通过 `lastSeenActive` -> `pendingFinish` -> `viewedFinished` 状态转换确认已完成）时移入 `retainedItems`（标为 `data-status="read"`，透明度 `0.56`，悬停 `0.88`）；
     - **`pointerInGroup` 冻结**：鼠标悬停在监控分组内时暂停非当前项自动移出，鼠标离开组 (`onPointerLeave`) 立即 `flushNonCurrentRetained()`；
     - **`dismissed` Map（上限 64）与防回弹比对**：点击单行 `×` 或标题栏 `清空已读` 时记录 `{ atMs, stepCount, hard, fromActive, wasMarked }`；后续快照仅当条目时间戳进一步推进 (`updatedAtMs > entry.atMs`) 或出现新轮次运行/新标记未读时才解除 `dismissed`，彻底解决“清空后下一秒同一已结束会话又弹出”的痛点。
   - **排序权重**：`waiting (0)` > `unread / read (1)` > `stopping (2)` > `running (3)`。
   - **分组动态标题与角标**：根据当前列表成分自动显示「`进行中`」「`未读`」「`已读`」或「`未读 / 进行中`」，右侧统计活跃待处理数 (`status !== 'read'`)。
3. **辅助交互与视觉细节（全部 `--dsw-*` Token 化）**：
   - **子任务/状态角标**：`waiting` 显示琥珀徽章「`待确认`」；`unread` 显示品牌主色 6px 小圆点；存在子任务显示「`N 子任务`」徽章；未隐藏原生 spinner 时展示 2×2 脉冲四圆点指示器；
   - **底部拖拽调高 (`role="separator"`)**：默认最大高度 `212px`，可拖拽区间 `MIN_LIST_HEIGHT (88px)` ~ `max(240px, innerHeight * 0.45)`，持久化至 `localStorage['dsh.power-ui.monitorHeight']`；支持双击恢复默认、键盘 `ArrowUp`/`ArrowDown` (±24px)、`Home`/`0` 复位；
   - **轻量悬停浮卡**：挂载单一 `div[data-dsh-pui-root="sidebar-hover-card"]` 至 `document.body`，指针悬停组内行 150~360ms 后定位在侧栏右侧弹出，展示完整双行标题、状态色点、所属工作区、相对更新时间与预览摘要；使用 `--dsw-alias-bg-layer-1`、`--dsw-elevation-panel`、`--dsw-radius-lg` 绘制，并抑制 DSH 原生同名行 `HoverCard` 重叠弹出。
   - **点击导航**：优先模拟/调用对应侧栏行 `[data-row-key="session:<id>"]` 的原生激活或路由跳转，平滑保留当前 `keepRead` 查看状态。

### 6.5 标题创建日期、项目会话数与任务栏未读 (`title-context.ts`, `project-limit.ts`, `taskbar-badge.ts`)

1. **`title-context.ts`**：
   - 根据 `bridge.sessions` 中 `createdAt`（无则回退 `updatedAt`）格式化本地时区 `MM-DD`（补零）；
   - 所有侧栏行统一只显示本地时区 `MM-DD`（补零）的前缀，不再读取或显示工作区名；
   - 定位 `[data-row-key="session:<id>"]` 内的标题容器（避开任何正在编辑状态的 `input` / `textarea` / `[contenteditable]`），写入 `data-dsh-pui-title-prefix` 属性，经 CSS `::before` 以 `--dsw-alias-label-caption` + `font-variant-numeric: tabular-nums; margin-right: 6px` 渲染，完全兼容 DSH `MarqueeText`（加在标题静态外框或首插微标签上以避免随跑马灯文字整段截断错误）。
2. **`project-limit.ts`**：
   - 在 DSH 原生 `WorkspaceBrowser.tsx` 硬编码 `SESSION_WATERMARK_BASE = 5` 下实施分层无侵入兼容：
     - `limit === 0`：不干预任何 DOM，移除此前标记与本地折叠；
     - `limit === 10 || limit === -1`：借助 `MutationObserver` 观测侧栏新渲染的 `[data-row-key^="overflow:"]` 按钮；用 `WeakSet<HTMLElement>` 记录是否已自动点击或用户手动收起，若未人工干预则自动触发原生按钮展开更多条目（对 `limit === 10` 在展开后超出的 >10 静态非运行行进一步视觉收敛）；
     - `limit ∈ [1, 2, 3, 4]`：按工作区分组统计紧随 `[data-row-key^="workspace:"]` 之后的普通 `[data-row-key^="session:"]` 行，对索引 >= `limit` 且**非当前打开、非 running/waiting/unread** 的行附加 `data-dsh-pui-limit-hidden="true"` 隐藏，并在组尾动态插放一条本插件风格一致的「查看更多 (+N)」按钮供单组按需临时展开。
3. **`taskbar-badge.ts`**：
   - 维护状态：`activeRunningIds`（记录当前在后台跑过且非聚焦结束的会话）+ `bridge.sessionStatus` 中的 `completionUnread` 集合合并去重；
   - 使用 `MutationObserver` 监听 `<head> title`，带 `titleSyncing` 布尔重入锁：凡 `options.enabled && options.taskbarBadge` 且计数 `N > 0`，将 DSH 原生 `DocumentTitle.tsx` 设置的 `Title — DeepSeek Harness` 自动冠以 `(N) `；窗口获焦且当前正在查看会话确认已读后立即清零还原净标题。

### 6.6 右栏目录、概览保持/固定、语音隐藏与 Git 胶囊 (`layout-overrides.ts`, `OverviewPinButton.tsx`, `ComposerGitBar.tsx`)

1. **`keepTurnOutline`**：
   - DSH `TurnNavigator.module.css` 在 `@container (width < 48px)` / `@container (width < 74px)` 对 `.frame` 写死 `display: none`。
   - 策略：通过 `MutationObserver` / CSS `:has([data-index][aria-describedby])` 精确锁定含轮次按钮的目录框架（绝不硬编码哈希类名），在启用 `html[data-dsh-pui-keep-outline="true"]` 时：
     - 覆写目录定位框及其滚动容器在窄容器下保持 `display: flex !important; visibility: visible !important; pointer-events: auto !important;`；
     - 结合右侧概览状态确保留出 `2rem`~`3.5rem` 边缘槽宽，保证轮次刻度清晰可点且不压盖对话文字。
2. **`keepOverviewOpen` & `pinOverview`**：
   - **`keepOverviewOpen`**：宽屏 DSH 已通过 `localStorage['dsh.sessionPanel.pinned']` 原生跨会话持久停靠；针对窄屏切换会话会自动清空 `overlay` 的缺口，插件监听主会话 ID 变化（`activeSessionId`），记录离场前页面是否包含打开状态的右侧概览浮层容器，若开启则在新会话挂载后 `50ms / 150ms` 窗口内自动定位并轻触切换当前会话面板开关（若用户主动点击关闭则清除延续标志）。
   - **`pinOverview` & `OverviewPinButton.tsx`**：
     - 参考 DSH `SessionPanel.module.css` 源码（`--panel-min-width: 300px; --panel-clear: 40px; --panel-edge: 8px`，默认须 `348px` gutter 才 dock）：当启用 `html[data-dsh-pui-pin-overview="true"]` 且窗口宽度 `>= 768px`（非移动端抽屉模式）时，向 `[data-conversation-content]:not([data-conversation-variant='embedded'])` 注入平滑紧缩参数：
       `--panel-min-width: 220px; --panel-clear: 24px; --panel-edge: 8px; --dsh-chat-end-reserve: clamp(248px, 30vw, 352px);`
       并约束右侧停靠面板最大/最小宽度为 `clamp(220px, 28vw, 320px)`，让 DSH 原生的 `dockProbe` 在中窄桌面屏继续判定有足够空间（`fits = true`），从而保持原生稳态侧停而不降级为遮挡型浮层；
      - 同时在 `conversation.session.header.utilities` 槽位挂载 `OverviewPinButton`（`28×28px` 按钮，未锁定状态 `--dsw-alias-label-secondary` 图钉旋转 `35deg`，锁定后转正并以 `--dsw-alias-state-business-primary` 高亮及 12% 同色底），一键即时更新 `pinOverview`。
3. **`composerHideVoiceButton`**：
   - 启用时置 `html[data-dsh-pui-hide-voice="true"]`。依据实测 DSH `InputBar.tsx` + `VoiceInput.tsx` 源码，精确构造保护型 CSS：
     - 定位 `[data-composer-card]` 内底部控制行最右侧 `activity` 插槽容器：仅当其未处于激活扩展状态（即不含正在录音的波形、状态点、取消/停止录制按钮或反馈操作按钮，且未占满整行扩展态）时对其内部空闲麦克风按钮 `display: none !important`；一旦语音录制/转写启动立刻无条件正常显现。
4. **`ComposerGitBar.tsx`**：
   - 挂载于 `[data-composer-card]` 所属父容器中、严格插在 `[data-composer-card]` 之前（或通过内嵌独立 Portal 容器放在卡片顶部边框上方），仅当 `enabled && composerGitBar`、当前非空白引导页且 `workspacePath` 为本机有效目录时展现；
   - **视觉与交互**：使用 `--dsw-alias-label-secondary`、悬停 `--dsw-alias-interactive-bg-hover`、弹窗 `--dsw-alias-bg-layer-1` + `--dsw-elevation-panel`：
     - `本机 (Local)` 静态标识；
     - 目录/Worktree 胶囊按钮（显示文件夹或 Worktree 图标 + 名称 + `工作树`/`已删除` Tag + 多目录 `+N` 标记，点击调用 `POST /__pui/git/open-folder`）；
     - Git 分支按钮（分支图标 + 分支名或 `detached @sha` + `REBASE`/`MERGE` 警示 Tag + 下拉箭头），点击展开带搜索框 Popover（按可用分支在前、被其他 Worktree 占用在后排序，当前分支右侧带对勾，已占用分支置灰提示具体占用路径），切换分支时防连点并在 `window.focus` 返回时做 `200ms` 防抖刷新 `GET /__pui/git/context`。

---

## 7. 构建、产物静态审计与自动化测试规范

### 7.1 `scripts/build.mjs` 编译设计

- **Build Target 1 (Host)**: `esbuild` bundle `src/host/index.ts` → `dist/host.js` (`format: 'esm'`, `platform: 'node'`, `target: 'node22'`, `external: ['node:*']`, sourcemap)。
- **Build Target 2 (Client)**: `esbuild` bundle `src/client/index.ts` → `dist/client.js` (`format: 'cjs'`, `platform: 'browser'`, `target: 'es2022'`, `jsx: 'transform'`, `jsxFactory: 'React.createElement'`, `jsxFragment: 'React.Fragment'`, `external: ['react', 'react-dom']`)，输出前首尾自动包入精确 `window.__ModuleLoader__.load({ id: 'dsh-power-ui', factory: function(require) { var module = { exports: {} }; var exports = module.exports; <BODY>; return module.exports; } });`（严禁出现 `react/jsx-runtime` 请求）。

### 7.2 `scripts/audit-bundle.mjs`（8 项硬校验）

每次构建自动检查：
1. `dist/host.js`、`dist/client.js` 均存在且语法可执行检查无 SyntaxError；
2. `dist/client.js` 包含 `window.__ModuleLoader__.load`、`id: "dsh-power-ui"` 及 `return module.exports`；
3. `dist/client.js` 导出 `exports.apply` 且注册目标包含 `'settings.section'`；
4. **私有包引入禁令检测**：正则扫描 `dist/client.js` **绝对不可出现** `require("@deepseek-ai/dsh-` 或 `require('@deepseek-ai/dsh-` 等对内部 UI 包的运行时引用；
5. `dist/host.js` 绝不出现第三方非 `node:` 模块引入且顶层 `inject` 绝不引用 `webServer` / `settings`；
6. `package.json` 校验 `engines.dsh === '^0.3.0-rc.2'`、`files` 数组覆盖所有导出；
7. `locale/en.json`、`locale/zh.json` 均含有效 `meta.title`/`meta.description`/`meta.detail` 且指向存在的 `docs/DETAIL*.md`；
8. `icon.svg` (`width="36"`, `height="36"`) 与 `docs/preview.svg` (`640×300`) 合规存在，无 `<script>` / `<text>` / `foreignObject` / 外部 URL。

### 7.3 自动化单元测试套件 (`test/*.test.mjs`, `node:test`)

1. **`settings.test.mjs`**：校验 37 键默认值、速度/粗细夹逼 (`25..200`)、枚举拒绝、`BEAMS_EFFECTS_RESET_KEYS` / `BEAMS_SIDEBAR_RESET_KEYS` / `EFFORT_SLIDER_RESET_KEYS` 局部重置及非法 JSON 回退。
2. **`palettes-and-motion.test.mjs`**：校验 5 套流光色板 Float/Hex 精度、`expandPaletteStops` 6 段插值、`createMotionController` 在 `15/30/60/0fps` 及 `document.hidden` 切换下的调度精度和 `dispose()` 清理。
3. **`git-context.test.mjs`**：临时建立真 Git 仓库 + `git worktree add` 派生工作树，实测 `.git` 文件定位、操作状态标记 (`MERGE_HEAD`)、分支占用的识别、合法分支切换、`CHECKOUT_CONFLICT` 拦截与 `UNSAFE_BRANCH_RE` 拒绝注入。
4. **`running-group-state.test.mjs`**：完整验证 `RunningGroup` 状态机跃迁 (`running` -> `waiting` -> `unread` -> `keepRead` -> `dismissed`)、`pointerInGroup` 悬停保护、单行 `×` / 清空已读后静默不回弹以及新消息再次唤醒行为。
5. **`dom-enhancers.test.mjs` (`jsdom`)**：模拟 `data-composer-card`、`[data-row-key^="session:"]`、`<title>`、`body[data-ds-dark-theme]`，断言 WebGL 缺失触发 SVG 降级、`sidebar-beam` 三种样式 DOM 结构、`<title>` 徽标无重入死循环、`titleContext` 不污染正文以及 `dispose()` 归零所有 `data-dsh-pui-*` 与 style 节点。

---

## 8. 分阶段实施路线图与验收里程碑

| 阶段 | 核心交付文件 | 验收通过标准 |
| :--- | :--- | :--- |
| **Phase 0：合规脚手架与原生设置页** | `package.json`, `cordis.patch.yml`, `tsconfig.json`, `icon.svg`, `locale/*.json`, `docs/DETAIL*.md`, `docs/preview.svg`, `scripts/{build,audit-bundle}.mjs`, `src/shared/*`, `src/host/*`, `src/client/ui/Primitives.tsx`, `SettingsSection.tsx`, `SettingsIcon.tsx`, `test/settings.test.mjs` | `npm run typecheck && npm run build && npm run audit && npm test` 全绿；通过 DSH **插件 -> 添加插件** 安装后，设置与插件管理页无报错呈现，样式与原生一致且修改即时持久 |
| **Phase 1：流光与动效引擎** | `motion.ts`, `ComposerBeam.tsx` (WebGL2/1 SDF + SVG), `sidebar-beam.ts` (`sweep`/`pulse-inner`/`pulse-outside` + 隐藏原生旋转器), 设置内微缩舞台 + 双向预览开关, `test/palettes-and-motion.test.mjs` | 输入框与侧栏会话运行即流光、等待审批切琥珀色、空闲淡出停帧 CPU/GPU 占用近 0%；WebGL 禁用或上下文丢失可无感切换 SVG；帧率控制有效 |
| **Phase 2：侧栏监控分组与状态增强** | `RunningGroup.tsx` (状态机 + 拖拽调高 + 悬停卡片), `title-context.ts`, `project-limit.ts`, `taskbar-badge.ts`, `test/running-group-state.test.mjs` | 多会话并发下顶部聚合组流畅排序无跳动，清空已读防回弹有效，`MM-DD` 日期不影响原生重命名，`(N)` 标题未读徽标切窗自动消除 |
| **Phase 3：右栏布局固定与 Git 工具栏** | `layout-overrides.ts`, `OverviewPinButton.tsx`, `ComposerGitBar.tsx`, `test/dom-enhancers.test.mjs` | 窄窗轮次目录常驻可点；切换会话窄窗概览保持不闪关；`pinOverview` 缩窄桌面时仍稳态侧停且可点图钉切换；Git 分支切换与打开文件夹准确可靠；隐藏语音仅隐藏空闲态 |
| **Phase 4：双端实机验收与打包交付** | 全量回归、明暗主题 + 中英切换实测、CLI Profile 零阻塞复测、清理验证与 `README.md` | Desktop (Electron) 与 Web GUI (`dsh --profile web`) 下所有条目及开关全开/关停卸载零残留；`reference/` 在 Git 中完全保持忽略 |

---

## 9. 2026-12-17 后续变更记录

### 9.1 配置与界面收敛

- 删除 `language`、`composerQuotaHalo*`（3 键）与 `composerHideVoiceButton`：`PowerUiSettings` 统一为 **37 键**（1 基础总开关 + 10 流光与动效 + 10 侧栏与布局 + 16 推理等级滑条配置）。设置页全部文案（含推理等级滑条）由 DSH 展示语言经 `resolveLanguage(dshOrDocLocale)` 自动双语切换（`en` / `zh-CN`）。
- `sidebarTitleContext` 的标题前缀统一只显示 `MM-DD`；删除工作区名称裁剪与平铺模式判断，不再追加项目名。

### 9.2 Codex Effort Slider 集成与统一

- 从 `reference/dsh-codex-effort-slider`（2.0.6）移植推理等级滑条到 `src/client/effort-slider.ts`：占用 `conversation.input.right` 槽，entry id `codex-effort-slider`、order 40；保留连续拖动、点击、键盘、滚轮、自动/手动档位等全部交互及 `dsh-pui-ces-*` 样式。
- 客户端入口顶层收敛为 `export const inject = ['slots'] as const`，通过嵌套 `ctx.inject(['slots', 'sessions', 'modelDirectories', 'remote', 'remote.session'], ...)` 安全挂载滑条，且严格受总开关 `settings.enabled` 启停控制；移除模块加载期顶层 `installStyles()` 副作用，停用或卸载时彻底清除 `style[data-dsh-pui-style="effort-slider"]`。
- 15 项设置（含 `effortCustomPalette` 共 16 键）已并入宿主统一配置 `$DSH_HOME/power-ui/settings.json`（`/__pui/settings` 与 `localStorage['dsh.power-ui.settings']` 缓存，自动一次性迁移并清理旧 `localStorage['dsh-power-ui.settings']`）；原右键弹窗设置代码及 `"右键滑条可自定义外观"` 提示已彻底移除。
- `EffortSliderSettings.tsx` 支持完整双语并修复 `EffortSliderDemo` 的 `data-energy`/`data-twinkle` 节点归属与流星/星尘爆发动画。

### 9.3 DSH 0.3.0-rc.3 实机适配与缺陷修复

- `keepTurnOutline` 的 TurnNavigator 锚点改为 `[data-conversation-content] nav:has(> div > div > button[data-index][aria-describedby])`；`pinOverview` 的 CSS 变量覆写补到 `[data-session-panel-probe]` / `[data-session-panel]`。
- 修复 `layout-overrides.ts` 中 `keepOverviewOpen` 切换会话时新按钮异步挂载导致 `lastOpenState` 被覆盖的竞态；修复 `ComposerBeam.tsx` `pendingInteraction` 亮起条件；修复 `RunningGroup.tsx` 无工作区头时的列表容器兜底挂载；修复 `project-limit.ts` 对活跃/未读行豁免；统一 `global-styles.ts` 浮层使用 `--dsw-alias-bg-layer-1` / `--dsw-elevation-panel`。
- `routes.ts` 对缺失目录/非仓库与分支冲突分别返回规范 `404` / `409` 状态码。

### 9.4 后续实机回归事项

- 当前代码与 21+ 项单测/静态审计已在本地全绿；升级后的统一配置、总开关启停滑条、双语设置页与 rc.3 布局待在实机 DSH Desktop + Web 环境再次目视复核。

---

## 10. 2026-12-18 新增：T3Code 主题设置（P0 规划）

- 可行性依据：[《T3Code 主题设置功能调研与 dsh-power-ui 实现可行性评估》](./t3code-theme-settings-research.md)
- 详细开发计划：[《T3Code 主题设置 · 详细开发计划方案》](./t3code-theme-development-plan.md)
- 源码级技术笔记（补充）：[《T3 Code「Appearance & themes」源码级技术笔记》](./research/t3code-theme-system.md)
- 状态：**规划稿，未改产品代码**。另配两张 SVG 原型：[主界面](./assets/t3code-theme/prototype-settings-main.svg)、[状态机与数据流](./assets/t3code-theme/prototype-states.svg)。
