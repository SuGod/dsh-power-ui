# Changelog

All notable changes to `dsh-power-ui` are documented in this file.
Versioning follows [Semantic Versioning 2.0.0](https://semver.org/) and the DSH bundle upgrade contract in [docs/versioning-and-upgrade.md](docs/versioning-and-upgrade.md).

## [v0.1.0] - 2026-12-17

Initial public release of `dsh-power-ui` for DeepSeek Harness (`^0.3.0-rc.2`, verified on `0.3.0-rc.3`). Aligns the development baseline (`1.0.0`) cleanly to `v0.1.0` with a unified plugin versioning and upgrade mechanism.

### Features

- **Beams & Halos (`流光与动效`)**
  - **Composer Working Beam**: WebGL2-first (WebGL1 fallback) SDF rounded-box beam (`BEAM_VERT_SRC` / `BEAM_FRAG_SRC`) with SVG stroke-dash fallback, `gemini` / `aurora` / `colorful` / `neon` / `accent` palettes, speed & thickness sliders, smooth fade-out, viewport/focus/visibility throttling, and `pendingInteraction` waiting-state activation.
  - **Sidebar Running Beam**: `sweep` / `pulse-inner` / `pulse-outside` styles, synced or standalone palette, amber confirmation highlight, optional native spinner hiding (`data-state="ongoing"` only), and idle stage preview.
  - **Frame Rate Controller**: Synchronized `15 / 24 / 30 / 45 / 60 / Match display` frame cap across plugin WebGL and CSS animations.
- **Codex Effort Slider (`推理等级滑条`)**
  - Reasoning-effort slider mounted into `conversation.input.right` via nested `ctx.inject` and gated by global `enabled`.
  - Unified all 16 Effort Slider settings into host-synced `PowerUiSettings` (`$DSH_HOME/power-ui/settings.json`) with one-time migration from legacy `localStorage['dsh-power-ui.settings']`, full `en` / `zh-CN` localization, and interactive Demo Preview (including meteor/depth/twinkle/burst effects).
- **Sidebar & Layout (`侧栏与布局`)**
  - **Running Monitor Group**: Collapsible top monitor section pinning waiting / unread / running / retained-read conversations with arrival-order stability, pointer freeze, resizable height, and hover summary cards (supports flat `[data-sidebar-list-area]` fallback).
  - **Title Creation Dates**: `MM-DD` date prefix via `::before` without modifying saved conversation titles.
  - **Project Limit**: Per-project sidebar cap (`0 / 1 / 2 / 3 / 4 / 5 / 10 / All`) integrating with DSH overflow buttons while exempting active, running, waiting, and unread rows.
  - **Taskbar Unread Badge**: `(N) ` window title prefix via a `titleSyncing` guard.
  - **Composer Git & Worktree Pill**: Worktree/folder pill above `[data-composer-card]` to inspect workspace status, safely open folders (`INVALID_PATH` guard), and switch branches (`--` argument separator + 400/404/409 HTTP semantics).
  - **Layout Overrides**: `keepTurnOutline`, `keepOverviewOpen` (with async DOM retry state), `pinOverview` (`0.3.0-rc.3` probe/panel overrides), and header pin toggle.
- **Version & Upgrade Mechanism (`版本与升级`)**
  - Single-source-of-truth versioning (`src/shared/version.ts` <-> `package.json` <-> `package-lock.json` <-> `dist/*`) enforced by `scripts/audit-bundle.mjs`.
  - Settings schema versioning (`$schemaVersion: 1`, `$pluginVersion`) with automatic forward/backward-safe migration from unversioned snapshots and legacy keys.
  - Manual **Version & updates / 版本与升级** check in Settings UI (`/__pui/version` & `/__pui/version/check`, never auto-polling on startup).
  - Automated release packaging (`npm run release:prepare` / `npm run pack:release`) and GitHub Actions CI/Release workflows producing signed SHA-256 checksums and `.tgz` DSH bundles.
