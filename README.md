# dsh-power-ui（`v0.1.0`）

为 **DeepSeek Harness（DSH `^0.3.0-rc.2`，已在 `0.3.0-rc.3` 实机验证）** 打造的界面增强组合包：提供 **WebGL 输入框流光、侧栏运行监控分组、Codex 风格推理等级滑条、工作区 Git 分支胶囊、工作区布局增强** 以及原生风格的 **Power UI 设置页**。

- 插件包名 / Cordis ID：`dsh-power-ui`（[npm](https://www.npmjs.com/package/dsh-power-ui) · [GitHub Releases](https://github.com/SuGod/dsh-power-ui/releases)）
- 适配版本：DeepSeek Harness `^0.3.0-rc.2`（已实测 `0.3.0-rc.3` Web / Desktop）
- 前置依赖：`Node.js >= 22`；若使用输入框 Git 分支切换胶囊，需本机已安装 `git`
- 版本记录：[CHANGELOG.md](CHANGELOG.md) · 升级机制：[docs/versioning-and-upgrade.md](docs/versioning-and-upgrade.md)

---

## 效果截图

### 插件详情与「添加插件」直接安装

| 插件管理详情页 | 「添加插件」直接安装 |
| :---: | :---: |
| ![Power UI 插件详情页](docs/screenshots/plugin-detail.png) | ![DSH 添加插件弹窗输入 dsh-power-ui](docs/screenshots/add-plugin.png) |

### 原生设置页与双主题流光预览

| 浅色模式 · 流光与动效 + 左侧栏预览 | 深色模式 · 流光预览与监控分组 |
| :---: | :---: |
| ![浅色模式设置页与侧栏实时预览](docs/screenshots/settings-general-beams.png) | ![深色模式流光与侧栏监控预览](docs/screenshots/settings-dark-preview.png) |

### 侧栏样式切换、推理等级滑条演示与版本检查

| 侧栏三态流光与配色选择 | 推理等级滑条粒子预览与更新检查 |
| :---: | :---: |
| ![侧栏流光样式与预览舞台](docs/screenshots/settings-beams.png) | ![推理等级滑条演示预览与版本检查](docs/screenshots/settings-effort-version.png) |

---

## 核心功能

### 1. 流光与动效（`流光与动效`）
- **工作时输入框流光**：使用 WebGL2 优先（WebGL1 回退）的 SDF 圆角矩形着色器（`BEAM_VERT_SRC` / `BEAM_FRAG_SRC`，不支持时无感降级为 SVG `strokeDasharray` 动画），提供 `Gemini`、`极光`、`炫彩`、`霓虹`、`主题色` 5 套色板，支持速度 / 粗细（`25%–200%`）调节、空闲平滑淡出、屏外暂停与失焦降频；在 Agent 运行及等待确认（`pendingInteraction`）期间自动激活。
- **侧栏运行中会话流光**：支持 `底部扫光`、`内发光脉冲`、`外光晕脉冲` 三种动效，支持色板同步或独立配置；会话处于等待审批时自动切换为琥珀色；可选隐藏原生行首旋转加载指示器（仅作用于运行态，保留警告与错误红点）。
- **全局帧率控制**：统一限制插件内 WebGL 与 CSS 关键帧刷新上限（`15 / 24 / 30 / 45 / 60 / 跟随屏幕`）。

### 2. Codex 推理等级滑条（`推理等级滑条`）
- 挂载于 `conversation.input.right` 槽位，由总开关「启用 Power UI」及嵌套 `ctx.inject` 统一控制，停用或卸载时 100% 清理注入样式与 DOM。
- 支持连续拖动、档位吸附（`快速` / `平滑` / `简洁` / `完整`）、点击、键盘方向键、`Home`/`End` 与可选滚轮/触控板换档、切换模型沿用档位及 Auto 装饰模式跟随。
- 全部 16 项行为、渐变色板、粒子形状（圆点 / 菱形 / 四角星 / 自定义符号）与 4 种可叠加星空特效（`偶发流星`、`远景小星`、`星光微闪`、`最高档星尘`）均统一持久化到宿主配置，支持中英双语设置与底部实时演示预览。

### 3. 侧栏与工作区布局增强（`侧栏与布局`）
- **进行中会话监控分组**：在侧栏顶部置顶聚合 `等待确认`、`未读完成`、`进行中` 与 `已读暂留` 会话，空闲时自动零占位隐藏；具备悬停冻结防误消、清空已读防回弹状态机、拖拽调高记忆（`localStorage`）与独立悬停摘要卡片。
- **标题创建日期前缀**：在侧栏会话标题前以 CSS `::before` 显示简洁的 `MM-DD` 创建日期，不修改或污染持久化的会话标题（避开内联重命名编辑态）。
- **项目默认显示会话数**：按工作区控制显示条数（`默认 5 / 1 / 2 / 3 / 4 / 5 / 10 / 全部展开`），与 DSH 原生溢出折叠按钮协同并豁免当前打开、运行中、待确认与未读会话。
- **任务栏未读提醒**：后台会话完成或待确认时在窗口标题前自动冠以 `(N) ` 前缀（带 `titleSyncing` 互斥锁防止回调环）。
- **布局增强与图钉按钮**：包含「始终显示会话目录」「切换会话时保持概览（含异步挂载恢复）」「窄窗口固定概览面板」以及会话标题栏右侧快捷图钉按钮。
- **输入框工作树与 Git 分支胶囊**：在 `[data-composer-card]` 上方展示当前工作区目录（含 Worktree 标记与点击打开本地文件夹）和 Git 分支下拉选择器（支持搜索、分支冲突/状态标识与 Worktree 占用提示）。

### 4. 插件版本管理与在线更新检查（`版本与升级`）
- 自动适配 DSH 显示语言（`zh-CN` / `en`）与浅色 / 深色主题（`--dsw-*` CSS Tokens）。
- 全部 37 项统一配置以原子写入持久化于 `$DSH_HOME/power-ui/settings.json`（含 `$schemaVersion` 与 `$pluginVersion` 元信息，自动从旧版 `localStorage['dsh-power-ui.settings']` 一次性迁移并清理旧键）。
- 在 **设置 → Power UI → 版本与升级** 查看当前版本，仅在手动点击「检查更新」时联网核对 GitHub Releases 最新版本并生成精确升级命令（默认启动不发起任何外网请求）。

---

## 安装方式（DSH「添加插件」直接安装）

打开 DeepSeek Harness，进入 **插件 → 添加插件**，推荐直接输入 npm 包名安装：

### 方式一：通过 npm 包名直接安装（推荐）

在「添加插件」输入框中直接填入（DSH 会自动在 npm 官方源与中国大陆 `npmmirror` 镜像间择优下载，安装后可直接在插件页使用原生 **版本 / 检查更新 / 更新** 功能）：

```text
dsh-power-ui
```

> **提示**：如遇到刚发版时个别国内镜像尚未同步、提示未找到版本，可在弹窗右下角将「安装源」切换为 **npm 官方源**后重试。

### 方式二：通过 GitHub 仓库直接安装

在「添加插件」输入框中填入 GitHub 仓库短址：

```text
github:SuGod/dsh-power-ui
```

或指定版本标签：

```text
github:SuGod/dsh-power-ui#v0.1.0
```

> 仓库已随版本提交预编译的 `dist/host.js` 与 `dist/client.js`，安装时无需运行构建脚本。

### 方式三：通过 GitHub Release 压缩包或本地目录安装

在「添加插件」输入框粘贴最新 Release 产物直链（或填入本地插件目录路径）：

```text
https://github.com/SuGod/dsh-power-ui/releases/download/v0.1.0/dsh-power-ui-0.1.0.tgz
```

或使用 DSH CLI：

```bash
# 从 npm 安装（推荐）
dsh plugin --profile web add dsh-power-ui

# 从 GitHub 仓库安装
dsh plugin --profile web add github:SuGod/dsh-power-ui#v0.1.0

# 从 GitHub Release 压缩包或本地打包安装
dsh plugin --profile web add ./dsh-power-ui-0.1.0.tgz
```

---

## 插件升级与回退

依据 DSH 插件管理器规则，配置文件 `$DSH_HOME/power-ui/settings.json` 会在升级后自动保留并兼容迁移，升级步骤随安装来源而定：

- **从 npm 安装的用户（推荐）**：在 DSH **插件 → Power UI** 详情页底部点击 **检查更新 → 更新** 即可一键升级；CLI 用户可执行 `dsh plugin --profile web remove dsh-power-ui && dsh plugin --profile web add dsh-power-ui@latest`。
- **从 GitHub 仓库 / `.tgz` 安装的用户**：在 DSH **插件**页点击 **卸载**，再点击 **添加插件** 安装新版；或执行：
  ```bash
  dsh plugin --profile web remove dsh-power-ui && dsh plugin --profile web add github:SuGod/dsh-power-ui
  ```
- 从 Release 压缩包升级到指定版本（以 `0.1.0` 为例）：
  ```bash
  dsh plugin --profile web remove dsh-power-ui && dsh plugin --profile web add https://github.com/SuGod/dsh-power-ui/releases/download/v0.1.0/dsh-power-ui-0.1.0.tgz
  ```

---

## 开发与校验

```bash
npm install
npm run check          # 类型检查 (tsc) + 构建 (dist/) + 9 项产物合规审计 + 23 项单测
npm run pack:release   # 运行全量检查并打包 release/dsh-power-ui-<version>.tgz 与 SHA256SUMS.txt
npm pack --dry-run
```

维护者版本发布规范与 CI 自动发版流水线见 [docs/versioning-and-upgrade.md](docs/versioning-and-upgrade.md)。
