/**
 * Native DSH-aligned CSS styles for the Settings UI and inline beam preview stage.
 * Uses only `--dsw-alias-*`, `--dsw-radius-*`, `--dsw-elevation-*`, and `--dsw-focus-ring-*` tokens
 * and `.dsh-pui-*` class prefixes to maintain light/dark parity with zero host leakage.
 */

import { SIDEBAR_BEAM_PREVIEW_CSS } from './sidebar-beam-preview-css.ts';

export const SETTINGS_STYLE_NAME = 'settings';

export const SETTINGS_CSS = /* css */ `
.dsh-pui-settings {
  display: flex;
  flex-direction: column;
  gap: 28px;
  width: 100%;
  min-width: 0;
  padding: 8px 0;
  color: var(--dsw-alias-label-primary);
  box-sizing: border-box;
}

.dsh-pui-page-title {
  margin: 0 0 -4px;
  font-size: 18px;
  line-height: 28px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-alert {
  padding: 10px 14px;
  border-radius: var(--dsw-radius-md);
  border: 0.5px solid var(--dsw-alias-state-error-primary);
  background: var(--dsw-alias-state-error-secondary);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-alert-with-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.dsh-pui-alert-text {
  min-width: 0;
}

.dsh-pui-alert-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.dsh-pui-version-published {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.dsh-pui-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 22px;
}

.dsh-pui-group-title {
  margin: 0;
  font-size: 13px;
  line-height: 22px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-card {
  min-width: 0;
  padding: 0 16px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
}

.dsh-pui-row-block {
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}

.dsh-pui-row-block:last-child {
  border-bottom: none;
}

.dsh-pui-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 16px 0;
}

.dsh-pui-row-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 48px;
}

@media (max-width: 767px) {
  html:not([data-windows-titlebar]):not([data-platform='darwin']) .dsh-pui-row-text {
    padding-right: 16px;
  }
}

.dsh-pui-row-title {
  font-size: 14px;
  line-height: 22px;
  font-weight: 400;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-row-desc {
  font-size: 12px;
  line-height: 18px;
  font-weight: 400;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-row-control {
  flex: none;
  display: inline-flex;
  align-items: center;
}

/* Sub-drawer embedded inside the same row block */
.dsh-pui-subdrawer {
  padding: 12px 0 16px 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dsh-pui-subrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
}

.dsh-pui-subrow-divided {
  padding-top: 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}

.dsh-pui-submeta {
  flex: 1 1 220px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dsh-pui-subtitle {
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-subdesc {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}

/* Switch matching DSH Switch.module.css */
.dsh-pui-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
  transition: background-color 120ms ease;
}

.dsh-pui-switch[aria-checked='true'] {
  background: var(--dsw-alias-brand-primary);
}

.dsh-pui-switch:disabled {
  cursor: default;
  opacity: 0.5;
}

.dsh-pui-switch:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsh-pui-switch-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-primary-foreground);
  transition: transform 120ms ease;
}

.dsh-pui-switch[aria-checked='false'] .dsh-pui-switch-thumb {
  background: var(--dsw-alias-switch-thumb);
}

.dsh-pui-switch[aria-checked='true'] .dsh-pui-switch-thumb {
  transform: translateX(16px);
}

/* Button matching DSH Button.module.css */
.dsh-pui-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: none;
  border-radius: var(--dsw-radius-md);
  cursor: pointer;
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  padding: 0 14px;
  height: 36px;
  white-space: nowrap;
  transition: background-color 120ms ease;
}

.dsh-pui-btn.dsh-pui-btn-sm {
  height: 28px;
  font-size: 12px;
  line-height: 18px;
  padding: 0 10px;
  border-radius: var(--dsw-radius-sm);
}

.dsh-pui-btn-primary {
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
}

.dsh-pui-btn-ghost {
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-btn-outline {
  border: 0.5px solid transparent;
  background: transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsw-alias-border-l3);
}

.dsh-pui-btn:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.dsh-pui-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

@media (hover: hover) {
  .dsh-pui-btn-primary:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover);
  }
  .dsh-pui-btn-ghost:hover:not(:disabled),
  .dsh-pui-btn-outline:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-pui-btn-ghost:active:not(:disabled),
.dsh-pui-btn-outline:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
}

/* Select pill trigger matching DesktopChannelRow.module.css */
.dsh-pui-select {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-module-platform);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease;
}

@media (hover: hover) {
  .dsh-pui-select:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-pui-select:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsh-pui-select-chevron {
  flex: none;
  color: var(--dsw-alias-label-secondary);
}

/* Floating select menu matching DSH Menu.module.css + MenuSurface.module.css */
.dsh-pui-menu-surface {
  position: fixed;
  z-index: 1200;
  box-sizing: border-box;
  min-width: 148px;
  max-width: min(320px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow-y: auto;
  padding: 4px;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent, var(--dsw-elevation-panel));
  display: flex;
  flex-direction: column;
}

.dsh-pui-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  text-align: left;
}

@media (hover: hover) {
  .dsh-pui-menu-item:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-pui-menu-item:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover);
  outline: none;
}

.dsh-pui-menu-check {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--dsw-alias-label-primary);
}

/* Segmented control matching SegmentedControl.module.css */
.dsh-pui-segmented {
  position: relative;
  display: inline-grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 2px;
  padding: 4px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-segmented-indicator {
  position: absolute;
  top: 4px;
  left: 4px;
  width: calc((100% - 8px - 2px * (var(--dsh-segment-count) - 1)) / var(--dsh-segment-count));
  height: calc(100% - 8px);
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
  transform: translateX(calc(var(--dsh-segment-index) * (100% + 2px)));
  transition: transform 160ms ease;
  pointer-events: none;
}

.dsh-pui-segmented-tab {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: color 120ms ease;
}

.dsh-pui-segmented-tab[aria-selected='true'] {
  color: var(--dsw-alias-label-primary);
}

@media (hover: hover) {
  .dsh-pui-segmented-tab:hover {
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-pui-segmented-tab:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* Palette selector pills */
.dsh-pui-pills {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}

.dsh-pui-pill {
  position: relative;
  height: 28px;
  padding: 0 10px;
  border-radius: 9999px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  box-sizing: border-box;
  transition: border-color 120ms ease, background-color 120ms ease, color 120ms ease, box-shadow 120ms ease;
}

@media (hover: hover) {
  .dsh-pui-pill:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-pui-pill[aria-pressed='true'] {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-interactive-bg-hover-accent, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-brand-primary);
}

.dsh-pui-pill:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsh-pui-dot {
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  flex: none;
  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-border-l3);
}

/* Range slider */
.dsh-pui-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.dsh-pui-slider-label {
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  white-space: nowrap;
  min-width: 96px;
}

.dsh-pui-range {
  flex: 1;
  min-width: 120px;
  height: 5px;
  appearance: none;
  -webkit-appearance: none;
  border-radius: 9999px;
  outline: none;
  cursor: pointer;
  background: var(--dsw-alias-border-l3);
}

.dsh-pui-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 15px;
  height: 15px;
  border-radius: 9999px;
  background: var(--dsw-alias-bg-layer-1);
  border: 2px solid var(--dsw-alias-brand-primary);
  box-shadow: var(--dsw-elevation-soft);
  cursor: pointer;
  transition: transform 120ms ease;
}

.dsh-pui-range::-webkit-slider-thumb:hover {
  transform: scale(1.12);
}

.dsh-pui-range:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 3px;
}

.dsh-pui-slider-val {
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
  flex: none;
  min-width: 48px;
  text-align: right;
}

${SIDEBAR_BEAM_PREVIEW_CSS}

.dsh-pui-stage-pair {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dsh-pui-stage-sample-label {
  position: relative;
  z-index: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-stage-sample-tag {
  position: relative;
  z-index: 1;
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  border-radius: 9999px;
  font-size: 11px;
  line-height: 1;
  font-weight: 500;
  background: var(--dsw-alias-interactive-bg-hover-accent, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}

.dsh-pui-beam-sample[data-state='waiting'] .dsh-pui-stage-sample-tag {
  color: #92400e;
  background: rgba(245, 158, 11, 0.16);
}

body[data-ds-dark-theme] .dsh-pui-beam-sample[data-state='waiting'] .dsh-pui-stage-sample-tag {
  color: #fcd34d;
  background: rgba(245, 158, 11, 0.2);
}

/* Inline working-composer stage preview (pure CSS conic-gradient) */
@property --dsh-pui-cwp-angle {
  syntax: '<angle>';
  inherits: false;
  initial-value: 0deg;
}

@keyframes dsh-pui-cwp-spin {
  to {
    --dsh-pui-cwp-angle: 360deg;
  }
}

.dsh-pui-composer-stage {
  display: flex;
  justify-content: center;
  padding: 6px 16px 10px;
}

.dsh-pui-composer-stage-inner {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 100%;
  max-width: 360px;
  height: 62px;
  padding: 15px 44px 12px 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 16px;
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
  box-sizing: border-box;
}

.dsh-pui-composer-stage-line {
  display: block;
  width: 62%;
  height: 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 22%, transparent);
}

.dsh-pui-composer-stage-line-short {
  width: 38%;
}

.dsh-pui-composer-stage-send {
  position: absolute;
  right: 11px;
  bottom: 10px;
  width: 18px;
  height: 18px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 7px;
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 16%, transparent);
}

.dsh-pui-composer-stage-beam {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: calc(1.5px * var(--dsh-pui-cwp-thickness, 1));
  pointer-events: none;
  background: conic-gradient(
    from var(--dsh-pui-cwp-angle),
    transparent 0deg,
    var(--dsh-pui-stop-0) 30deg,
    var(--dsh-pui-stop-1) 58deg,
    var(--dsh-pui-stop-2) 86deg,
    var(--dsh-pui-stop-3) 114deg,
    var(--dsh-pui-stop-4) 142deg,
    var(--dsh-pui-stop-5) 170deg,
    transparent 215deg 360deg
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  animation: dsh-pui-cwp-spin calc(3.2s / var(--dsh-pui-cwp-speed, 1)) linear infinite;
}

.dsh-pui-version-status {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0 14px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-version-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.dsh-pui-version-code {
  display: block;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 16px;
  overflow-x: auto;
  white-space: nowrap;
}

.dsh-pui-version-link {
  color: var(--dsw-alias-brand-primary);
  text-decoration: none;
  font-weight: 500;
}

@media (hover: hover) {
  .dsh-pui-version-link:hover {
    text-decoration: underline;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-pui-segmented-indicator,
  .dsh-pui-segmented-tab,
  .dsh-pui-switch-thumb,
  .dsh-pui-stage-slide,
  .dsh-pui-stage-p1,
  .dsh-pui-stage-p2,
  .dsh-pui-stage-p3,
  .dsh-pui-composer-stage-beam {
    animation: none !important;
    transition: none !important;
  }
}
`;
