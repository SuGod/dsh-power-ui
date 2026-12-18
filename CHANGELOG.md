# Changelog

All notable changes to `dsh-power-ui` are documented in this file.
Versioning follows [Semantic Versioning 2.0.0](https://semver.org/) and the DSH bundle upgrade contract in [docs/versioning-and-upgrade.md](docs/versioning-and-upgrade.md).

## [v0.2.0] - 2026-12-18

### Added

- **Composer Git & Worktree Pill enhancements**: single `git status --porcelain=v2 --branch` probe (`parseGitStatusPorcelainV2`) replaces multiple git calls; branch popover now flips above/below the trigger with viewport clamping, supports keyboard navigation (`ArrowUp/Down` + `Enter`) and `aria-activedescendant`, shows branch count / dirty summary / refresh action, and exposes placement metadata.
- **Effort Slider**: pure typed `effort/math.ts` (`wheelStep`, detent target, index↔pct) and `effort/motion-engine.ts` extracted with dedicated tests; settings demo now supports pointer dragging and wheel tracking; slider styles install independently of remote model-directory readiness.
- **Settings & previews**: inline working-composer beam preview stage, sidebar waiting-state sample, version-check tarball URL copy / publish date / retry & dismiss strings, and updated pin-overview button styling.
- **Docs**: T3Code theme system research notes, theme settings research & development plan, SVG prototypes, and the 2026-12-18 memory audit report.

### Fixed

- **Composer Beam corner alignment**: reads DSH `corner-shape: superellipse(1.5)` (`k = 2^1.5`) from computed style and renders a true superellipse SDF / perimeter / blob path in WebGL (with SVG superellipse fallback and a deferred re-measure), so beam corners match DSH's squircle corners; includes `corner-shape` parser/path tests.
- **Memory / performance hardening**: `ComposerDockProbe` now projects only the bridge-relevant scalar fields with value equality and memoized DTO reuse; bridge input paths (probe setters and direct `ctx.sessions.list` / `workspaces` / `sessionStatus` subscriptions) never retain raw `SessionListState` / `projectionsBySession` and skip projection-only frames; bridge snapshot construction no longer scans all sessions per id (removes O(N²)); running-group retained items, layout-override session set, and project-limit detached overflow nodes are now bounded/cleaned.

### Changed

- Version bumped to `0.2.0`; README/install examples and release artifacts synchronized.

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
