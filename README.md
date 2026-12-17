# dsh-power-ui (`v0.1.0`)

Border beams, sidebar running monitor, workspace layout enhancements, and a Codex-style reasoning-effort slider for DeepSeek Harness (`^0.3.0-rc.2`, verified on `0.3.0-rc.3`).

## Features

- **Beams & Halos (`流光与动效`)**
  - **Composer Working Beam**: WebGL SDF rounded-box beam (`BEAM_VERT_SRC` / `BEAM_FRAG_SRC`) with SVG stroke-dash fallback, `gemini` / `aurora` / `colorful` / `neon` / `accent` palettes, speed & thickness sliders, smooth fade-out, visibility/focus throttling, and live idle preview.
  - **Sidebar Running Beam**: `sweep` / `pulse-inner` / `pulse-outside` styles, synced or standalone palette, automatic amber shift when awaiting confirmation, optional native spinner hiding (`data-state="ongoing"` only), and live preview.
  - **Frame Rate Controller**: Synchronized `15 / 24 / 30 / 45 / 60 / Match display` frame cap across plugin WebGL callbacks and `dsh-pui-*` CSS animations.
- **Codex Effort Slider**: A reasoning-effort slider in the composer's right input slot, integrated from `reference/dsh-codex-effort-slider` — continuous drag with live preview, click/keyboard/wheel control, automatic-effort following, and model-aware levels. Its 15 settings are unified into host-synced `PowerUiSettings` under **Power UI → Reasoning effort slider / 推理等级滑条** (fully bilingual `en` / `zh-CN`, followed by an interactive live demo preview), and toggle off automatically when **Enable Power UI** is disabled; the old right-click menu and hint are retired.
- **Sidebar & Layout (`侧栏与布局`)**
  - **Running Monitor Group**: Collapsible top monitor section pinning running/waiting/unread/read chats with arrival-order stability, hover pointer freeze, keyboard/drag resizable height (`localStorage`), and a `body`-portaled hover card.
  - **Title Creation Dates**: Subtle `MM-DD` creation-date prefix rendered via `::before` without modifying saved session titles.
  - **Project Limit**: Per-project sidebar cap (`0 / 1 / 2 / 3 / 4 / 5 / 10 / All`) integrating cleanly with DSH overflow controls while keeping active/running/unread chats visible.
  - **Taskbar Unread Badge**: `(N) ` window title prefix when background/blurred chats complete or need approval, using a `titleSyncing` mutex.
  - **Composer Git & Worktree Pill**: Worktree/folder pill above `[data-composer-card]` to open the workspace directory and switch branches safely via a `body`-portaled searchable branch popover.
  - **Layout Overrides**: Persistent conversation turn outline, and narrow-window Overview keep-open/pin controls (plus header pin icon).
- **DSH-Native Settings (`设置 → Power UI`)**: Settings UI that follows the DSH display language (`en` / `zh-CN`) automatically, aligned with DSH `--dsw-*` tokens and light/dark (`body[data-ds-dark-theme]`) themes.

## Persistence & Prerequisites

- **Prerequisites**: DeepSeek Harness `^0.3.0-rc.2` (verified on `0.3.0-rc.3`), `Node >= 22`, and `git` on `PATH` for the Composer Git & Worktree pill.
- **Settings Persistence**: All 37 unified settings (General, Beams & halos, Sidebar & layout, and Reasoning effort slider) persist atomically with schema metadata (`$schemaVersion: 1`, `$pluginVersion`) to `$DSH_HOME/power-ui/settings.json` (synced via `/__pui/settings`, with `localStorage['dsh.power-ui.settings']` boot cache and automatic one-time migration from legacy `localStorage['dsh-power-ui.settings']`). Monitor group height persists in `localStorage['dsh.power-ui.monitorHeight']`.
- **Versioning & Upgrades**: See [docs/versioning-and-upgrade.md](docs/versioning-and-upgrade.md) and [CHANGELOG.md](CHANGELOG.md). Manual update checks are available in **Settings → Power UI → Version & updates** (`/__pui/version` and `/__pui/version/check`, never auto-polling on startup).

## 2026-12-17 Changes

- Removed the persisted `language` setting; localization now follows the DSH display language across all sections including Reasoning effort slider.
- Removed unbacked `composerQuotaHalo*` reserved keys and `composerHideVoiceButton`.
- Unified the 15 Effort Slider settings (plus `effortCustomPalette`) into host `PowerUiSettings` (`$DSH_HOME/power-ui/settings.json`), gated the slider under `enabled` and nested `ctx.inject`, retired the old right-click hint, and fixed Demo Preview particle/burst effects.
- Sidebar creation-date prefixes show only `MM-DD` (no workspace name).
- Updated anchors for DSH `0.3.0-rc.3` (`keepTurnOutline`, `pinOverview`, `keepOverviewOpen` async race, and `ComposerBeam` waiting-state activation); see [docs/rc3-feature-audit.md](docs/rc3-feature-audit.md) and [docs/development-plan.md](docs/development-plan.md) §9.

## Installation & Upgrades (DSH Bundle)

Install or upgrade via DSH UI (**Settings → Plugins → Add plugin**) using the GitHub Release tarball URL `https://github.com/SuGod/dsh-power-ui/releases/download/v0.1.0/dsh-power-ui-0.1.0.tgz` (for HMR profiles when upgrading an existing non-registry install, uninstall first then add the new release tarball), or via DSH CLI:

```bash
# Install from GitHub Release tarball
dsh plugin --profile web add https://github.com/SuGod/dsh-power-ui/releases/download/v0.1.0/dsh-power-ui-0.1.0.tgz

# Or build & pack locally
npm run build
npm pack
dsh plugin --profile web add ./dsh-power-ui-0.1.0.tgz
```

Upgrade an existing CLI installation with:

```bash
dsh plugin --profile web remove dsh-power-ui && dsh plugin --profile web add https://github.com/SuGod/dsh-power-ui/releases/download/v0.1.0/dsh-power-ui-0.1.0.tgz
```

See [docs/versioning-and-upgrade.md](docs/versioning-and-upgrade.md) for SemVer policy, schema migration compatibility, npm/DSH Market support, and the release workflow (`npm run release:prepare` / `npm run pack:release`).

## Development & Verification

```bash
npm install
npm run check
npm run pack:release
npm pack --dry-run
```
