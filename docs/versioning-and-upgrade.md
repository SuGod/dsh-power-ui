# 插件版本管理与升级机制 (`dsh-power-ui`)

本文档定义 **`dsh-power-ui`** 的语义化版本规则、DSH 运行时兼容性约束、配置 Schema 迁移策略、用户端升级路径与维护者自动化发布流程。

---

## 1. 版本号与兼容性契约

1. **语义化版本（SemVer 2.0.0）**
   - `0.x.y`：初期功能演进期。允许小版本（`0.(x+1).0`）引入新功能或移除已废弃设置项（必须经过配置迁移逻辑平滑降级/忽略），修订号（`0.x.(y+1)`）仅包含缺陷修复与 DSH 适配补丁。
   - `1.0.0+`：API、宿主路由（`/__pui/*`）与设置 Schema 稳定期。
   - `vX.Y.Z-<pre>`（如 `-rc.1`）：预发布版本，遵循 SemVer 比较规则（`0.2.0-rc.1 < 0.2.0`）。
2. **DSH 版本约束（`engines.dsh`）**
   - 遵循 DSH 官方 `dsh-version.md` 契约：`package.json` 中声明 `"engines": { "dsh": "^0.3.0-rc.2" }`（保留预发布下界后缀）。
   - 仅当适配 DSH 新一代破坏性版本（例如 `0.4.0`）且旧版不再兼容时，提升主/次版本并更新 `engines.dsh` 范围，旧版 tag 保留供旧 DSH 用户使用。
3. **单一版本源与静态强校验**
   - [src/shared/version.ts](../src/shared/version.ts) 为编译期与运行期统一常量源（导出 `PLUGIN_VERSION`、`DSH_ENGINE_RANGE`、SemVer 比较器与 GitHub Release URL 生成器）。
   - `src/host/index.ts`（注入 `window.__DSH_POWER_UI_BOOT__.version`）与 `src/client/effort-slider.ts` 统一引用 `PLUGIN_VERSION`，**禁止跨文件手写重复版本号**。
   - [scripts/audit-bundle.mjs](../scripts/audit-bundle.mjs) 在每次 `npm run check` 时强制校验以下 7 项一致：
     1. `package.json` `version`（合法 SemVer，且未设置 `private: true`）；
     2. `package-lock.json` 根 `version` 与 `packages[""].version`；
     3. `src/shared/version.ts` 中的 `PLUGIN_VERSION`；
     4. `dist/host.js` 与 `dist/client.js` 内嵌版本；
     5. `CHANGELOG.md` 存在 `## [v<version>]` 条目；
     6. `README.md` 安装命令版本号与包版本一致。

---

## 2. 配置 Schema 版本与数据迁移 (`settings.json`)

升级插件版本时，用户已保存的配置文件 `$DSH_HOME/power-ui/settings.json` 与浏览器缓存 `localStorage['dsh.power-ui.settings']` 必须实现**零数据丢失平滑迁移**：

1. **持久化元字段**：
   - `serializeSettingsDocument` 在写入 `$DSH_HOME/power-ui/settings.json` 时附带：
     - `$schemaVersion`（当前为 `1`）
     - `$pluginVersion`（当前写入时的插件版本，例如 `"0.1.0"`）
   - 运行期内存与 `/__pui/settings` 接口继续严格输出 37 个纯配置键，不向业务 UI 暴露存储层元字段。
2. **迁移流水线 (`migratePersistedSettings`)**：
   - **`schemaVersion 0 -> 1`（`v0.1.0`）**：
     - 兼容未带 `$schemaVersion` 的早期平铺 `settings.json` 与 `{ schemaVersion, settings }` 封装格式；
     - 自动提取未加前缀的旧版推理滑条键（同时客户端一次性迁移并清除 `localStorage['dsh-power-ui.settings']` 与 `dsh-power-ui.settings.right-click-hint`）；
     - 清理已退役配置键（`language`、`composerQuotaHalo*`、`composerHideVoiceButton`）；
     - 将已下线的 `'quota'` 色板值优雅回落至各自默认色板，其余用户已选值全部保留。
   - **回滚与向前容错**：若用户回退插件版本读取由新版写入的 `$schemaVersion > current` 文件，未知字段由 `mergeSettingsPatch` 自动跳过、合法字段完整保留且绝不抛出异常（fail-open）。

---

## 3. 运行期版本信息与手动检查更新

为保护用户隐私与离线环境可用性，**插件在启动与日常运行期间绝不主动向外部域名发起任何网络请求**；仅提供用户显式触发的按需检查能力：

1. **宿主只读路由**：
   - `GET /__pui/version`：纯本地返回当前 `version`、`schemaVersion`、`dshEngine`、`migration`（是否经历迁移/版本跃迁）与仓库地址。
   - `GET /__pui/version/check`（由 [src/host/upgrade.ts](../src/host/upgrade.ts) 实现）：仅当用户点击设置页 **检查更新 / Check for updates** 时以 `5000ms` 超时（含 Single-Flight 并发去重）请求 GitHub Releases Latest API，严格以 SemVer 比较最新版本号，校验下载链接为 `https:` 协议后返回精确升级命令与 Release 链接；网络超时、离线或限流（403/429）均 fail-open 返回结构化提示。
2. **DSH 原生设置页展示**：
   - 在 `设置 → Power UI` 底部提供独立「版本与升级 (`Version & updates`)」区块（即使全局总开关 `enabled = false` 仍可见），展示当前版本号、兼容 DSH 范围、Schema 版本与手动检查按钮；发现新版本时展示一键复制 CLI 升级命令与 GitHub Release 页面链接。

---

## 4. DSH 用户端升级路径（对齐 DSH `0.3.0-rc.3` 官方机制）

根据 DSH 宿主 `plugin-manager` 官方规范（对启用的 HMR profile，不支持直接在已安装非官方包上原位覆盖 `installBundle`，需先卸载/移除再安装新版；从 npm registry 安装时可直接使用官方「版本 → 更新」面板）：

### 方式 A：通过 GitHub 仓库或 Release `.tgz` 安装升级

- **DSH 桌面端 / Web 界面**：
  1. 打开 **设置 → 插件**，若已安装 `dsh-power-ui`，先点击 **卸载**；
  2. 点击 **添加插件**，直接输入 `github:SuGod/dsh-power-ui`（或带标签 `github:SuGod/dsh-power-ui#v0.2.0` / Release 产物直链 `https://github.com/SuGod/dsh-power-ui/releases/download/v0.2.0/dsh-power-ui-0.2.0.tgz`）；
  3. 仓库已包含预编译的 `dist/host.js` 与 `dist/client.js`，安装无需额外构建；启用后用户的 `$DSH_HOME/power-ui/settings.json` 配置会自动保留并迁移。
- **DSH CLI（如 `web` / `tui` profile）**：
  ```bash
  dsh plugin --profile web remove dsh-power-ui && dsh plugin --profile web add github:SuGod/dsh-power-ui
  ```

### 方式 B：通过 npm（`dsh-power-ui`）直接安装与一键更新

- 仓库 `package.json` 已移除 `"private": true` 并配置完整 `repository`、`homepage` 与 `vX.Y.Z` Git 标签规范；
- 当前已发布至 npm（`dsh-power-ui`），用户在「添加插件」输入 `dsh-power-ui` 即可通过 npm 官方源或中国大陆 `npmmirror` 安装，并在插件详情页直接使用 DSH 原生的 **版本 / 检查更新 / 更新到** 按钮一键升级；
- 在 GitHub 仓库 Secrets 配置 `NPM_TOKEN` 后，[.github/workflows/release.yml](../.github/workflows/release.yml) 会在每次推送 `v*` tag 时同步执行 `npm publish --access public`。

### 方式 C：本地源码链接调试 (`link:`) & 自定义插件市场

- 通过本地目录链接安装到 DSH 时，在仓库执行 `git pull && npm ci && npm run check` 后重载 DSH 即可生效；
- 若将 `https://github.com/SuGod/dsh-power-ui` 收录进自定义 `plugin-market` 索引 JSON，DSH 索引生成器可自动读取各个 `vX.Y.Z` 标签下的版本并支持发现页安装与 Git 更新。

---

## 5. 维护者发版与自动化流水线

1. **发版准备脚本（[scripts/release.mjs](../scripts/release.mjs)）**：
   ```bash
   # 1. 预演检查变更清单（不改写文件）
   npm run release:prepare -- 0.2.0 --dry-run

   # 2. 同步 version、更新 README & CHANGELOG、跑通完整 npm run check 并生成 release/dsh-power-ui-0.2.0.tgz + SHA256SUMS.txt
   npm run release:prepare -- minor    # 或 patch / major / X.Y.Z
   ```
2. **补充发布说明并打标推送**：
   - 编辑 `CHANGELOG.md` 对应版本条目详情；
   - 重新运行 `npm run pack:release` 确保 `dist/*.js`、`SHA256SUMS.txt` 与最终提交完全匹配；
   - 提交（含更新后的 `dist/host.js` 与 `dist/client.js`）、打附注 Tag 并推送：
     ```bash
     git add -A && git commit -m "chore(release): v0.2.0"
     git tag -a v0.2.0 -m "Release v0.2.0"
     git push origin master --follow-tags
     ```
3. **GitHub Actions CI/Release（[.github/workflows/release.yml](../.github/workflows/release.yml)）**：
   - 推送 `v*` tag 后自动核对 Tag 与 `package.json` `version` 一致性，运行 `npm ci` + `npm run check` + `npm run pack:release`，抽取 `CHANGELOG.md` 对应段落创建 GitHub Release 并上传 `dsh-power-ui-<version>.tgz` 与 `SHA256SUMS.txt`；若配置了 `NPM_TOKEN` Secret，同时自动发布到 npm。
