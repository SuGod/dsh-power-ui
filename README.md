# dsh-power-ui (`v1.0.0`)

Border beams, sidebar running monitor, and workspace layout enhancements for DeepSeek Harness (`^0.3.0-rc.2`).

## Features

- **Beams & Halos (`流光与动效`)**
  - **Composer Working Beam**: WebGL SDF rounded-box beam (`BEAM_VERT_SRC` / `BEAM_FRAG_SRC`) with SVG stroke-dash fallback, `gemini` / `aurora` / `colorful` / `neon` / `accent` palettes, speed & thickness sliders, smooth fade-out, visibility/focus throttling, and live idle preview.
  - **Sidebar Running Beam**: `sweep` / `pulse-inner` / `pulse-outside` styles, synced or standalone palette, automatic amber shift when awaiting confirmation, optional native spinner hiding (`data-state="ongoing"` only), and live preview.
  - **Frame Rate Controller**: Synchronized `15 / 24 / 30 / 45 / 60 / Match display` frame cap across plugin WebGL callbacks and `dsh-pui-*` CSS animations.
- **Sidebar & Layout (`侧栏与布局`)**
  - **Running Monitor Group**: Collapsible top monitor section pinning running/waiting/unread/read chats with arrival-order stability, hover pointer freeze, keyboard/drag resizable height (`localStorage`), and a `body`-portaled hover card.
  - **Title Creation Dates**: Subtle `MM-DD` (plus workspace prefix in flat mode) rendered via `::before` without modifying saved session titles.
  - **Project Limit**: Per-project sidebar cap (`0 / 1 / 2 / 3 / 4 / 5 / 10 / All`) integrating cleanly with DSH overflow controls.
  - **Taskbar Unread Badge**: `(N) ` window title prefix when background/blurred chats complete or need approval, using a `titleSyncing` mutex.
  - **Composer Git & Worktree Pill**: Worktree/folder pill above `[data-composer-card]` to open the workspace directory and switch branches safely via a `body`-portaled searchable branch popover.
  - **Layout Overrides**: Persistent conversation turn outline, narrow-window Overview keep-open/pin controls (plus header pin icon), and idle voice button hide toggle.
- **DSH-Native Settings (`设置 → Power UI`)**: Bilingual (`en` / `zh-CN`) settings UI aligned with DSH `--dsw-*` tokens and light/dark (`body[data-ds-dark-theme]`) themes.

## Installation (DSH Bundle)

Install via DSH UI (**Settings → Plugins → Add plugin**) or DSH CLI:

```bash
npm run build
npm pack
dsh plugin --profile web add ./dsh-power-ui-1.0.0.tgz
```

## Development & Verification

```bash
npm install
npm run check
npm pack --dry-run
```
