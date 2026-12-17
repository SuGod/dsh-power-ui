# AGENTS.md — `dsh-power-ui`

> Repository for the **`dsh-power-ui`** DeepSeek Harness (DSH) plugin (`v0.3.0-rc.2+`; verified on `0.3.0-rc.3`).
> Scope: **Motion & Beams (`流光与动效`)**, **Sidebar & Layout (`侧栏与布局`)**, the **Codex Effort Slider (`推理等级滑条`)**, and a **DSH-native Settings page**. Multi-account switching and unrelated `agy-powertools` modules are permanently out of scope.

## Context Pointers

Read the disclosed doc matching your task before editing or generating code:

- **DSH plugin manifest, display metadata, Cordis lifecycle, slots, and native Settings CSS parity**: read [docs/dsh-plugin-spec.md](docs/dsh-plugin-spec.md) before writing `package.json`, `cordis.patch.yml`, `src/host/*`, `src/client/*`, `locale/*`, `icon.svg`, or Settings UI.
- **TypeScript, CSS prefixing, WebGL/Observer disposal, fail-open rules, and test gates**: read [docs/coding-standards.md](docs/coding-standards.md) before writing source files or tests.
- **Architecture, module boundaries, and phased plan**: read [docs/development-plan.md](docs/development-plan.md) when planning or implementing features (`ComposerBeam`, `SidebarBeam`, `RunningGroup`, `TitleContext`, `ProjectLimit`, `TaskbarBadge`, `LayoutOverrides`, `ComposerGitBar`, `SettingsSection`, `EffortSlider`).
- **Feature parity decisions (`composerQuotaHalo` / `sidebarProjectLimit`)**: read [docs/evaluation-report.md](docs/evaluation-report.md) before altering quota-halo or project-limit behavior.
- **DSH 0.3.0-rc.3 anchor audit**: read [docs/rc3-feature-audit.md](docs/rc3-feature-audit.md) for the live-verified selectors and remaining candidate removals.
- **Versioning, schema migrations & release automation**: read [docs/versioning-and-upgrade.md](docs/versioning-and-upgrade.md) and [CHANGELOG.md](CHANGELOG.md) before bumping versions, changing persisted schema fields, or releasing bundles.

## Hard Guardrails

1. **Identity & Isolation**:
   - Package name and bundle id are `dsh-power-ui`. Prefix all CSS classes with `.dsh-pui-*`, DOM attributes with `data-dsh-pui-*`, boot globals with `__DSH_POWER_UI_BOOT__`, and host HTTP routes with `/__pui/*`.
   - Keep `reference/` strictly read-only and git-ignored. Never reference `.agy-*` / `agy-powertools` runtime IDs directly in production bundles, and never commit `reference/`.

2. **DSH Plugin Safety (`Cordis` & `__ModuleLoader__`)**:
   - Never runtime-import `@deepseek-ai/dsh-client-ui-primitives` or any private `@deepseek-ai/dsh-client-ui-*` / `@deepseek-ai/*` client package in `dist/client.js` (only use `import type` at compile time, and request shared `react` / `react-dom` from `window.__ModuleLoader__`).
   - Copy DSH native styling/a11y patterns locally using `--dsw-alias-*`, `--dsw-radius-*`, and `--dsw-elevation-*` CSS tokens so Settings UI stays identical to DSH native controls across light and dark (`body[data-ds-dark-theme]`) themes.
   - Never declare optional services (`webServer`, `settings`) in top-level Host `inject`; guard them with nested `ctx.inject([...], ...)` so CLI/headless profiles never stall in `PENDING`.
   - Anchor DOM enhancers only to DSH slots, ARIA semantics, and `data-*` attributes (`[data-composer-card]`, `[data-row-key^="session:"]`, `[data-sidebar-list-area]`, etc.). CSS Module class names in DSH are build-hashed and must never be targeted.
   - Keep plugin entrypoints fail-open (`try/catch`), clean up every DOM attribute, `<style>`, observer, timer, React root, and WebGL context inside `ctx.effect` teardown.
   - Never write directly into `$DSH_HOME` profile configs (`cordis.patch.yml` / `package.json`) from scripts or plugin runtime; test installation via official DSH bundle install flows (`Plugins -> Add plugin` / `install_bundle`).

3. **Verification Bar**:
   - After every edit, verify typecheck (`tsc --noEmit`), build + bundle static audit (`scripts/audit-bundle.mjs`), and `node --test` suites pass cleanly before claiming completion.
   - Never fabricate or extrapolate unverified DSH APIs, UI screenshots, or live-browser behavior; verify unknown DSH internals against the installed runtime or explicitly report visual checks as unverified if no live DSH UI was run.
