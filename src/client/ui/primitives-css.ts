/**
 * Native DSH-aligned CSS styles for the Settings UI and inline beam preview stage.
 * Uses only `--dsw-alias-*`, `--dsw-radius-*`, `--dsw-elevation-*`, and `--dsw-focus-ring-*` tokens
 * and `.dsh-pui-*` class prefixes to maintain light/dark parity with zero host leakage.
 */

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

/* Inline sidebar beam preview stage */
@keyframes dsh-pui-stage-sweep {
  0% { transform: translate3d(-56%, 0, 0); opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { transform: translate3d(104%, 0, 0); opacity: 0; }
}

@keyframes dsh-pui-hue {
  0% { filter: hue-rotate(0deg); }
  100% { filter: hue-rotate(360deg); }
}

@keyframes dsh-pui-p1 {
  0% { transform: translate3d(-36%, -44%, 0) scale(0.78, 0.86); opacity: 0.08; }
  24% { transform: translate3d(-8%, -46%, 0) scale(1.2, 1.1); opacity: 0.94; }
  52% { transform: translate3d(26%, -40%, 0) scale(0.96, 0.94); opacity: 0.44; }
  74% { transform: translate3d(12%, 42%, 0) scale(0.76, 0.85); opacity: 0.06; }
  100% { transform: translate3d(-36%, -44%, 0) scale(0.78, 0.86); opacity: 0.08; }
}

@keyframes dsh-pui-p2 {
  0% { transform: translate3d(38%, 44%, 0) scale(0.76, 0.86); opacity: 0.07; }
  28% { transform: translate3d(12%, 46%, 0) scale(1.22, 1.12); opacity: 0.96; }
  58% { transform: translate3d(-28%, 42%, 0) scale(1.02, 0.96); opacity: 0.48; }
  80% { transform: translate3d(-12%, -42%, 0) scale(0.75, 0.85); opacity: 0.06; }
  100% { transform: translate3d(38%, 44%, 0) scale(0.76, 0.86); opacity: 0.07; }
}

@keyframes dsh-pui-p3 {
  0% { transform: translate3d(44%, -26%, 0) scale(0.78, 0.88); opacity: 0.06; }
  22% { transform: translate3d(32%, -44%, 0) scale(1.16, 1.08); opacity: 0.92; }
  46% { transform: translate3d(42%, 32%, 0) scale(0.88, 0.94); opacity: 0.22; }
  68% { transform: translate3d(-34%, 44%, 0) scale(1.18, 1.1); opacity: 0.88; }
  88% { transform: translate3d(-44%, -22%, 0) scale(0.8, 0.86); opacity: 0.12; }
  100% { transform: translate3d(44%, -26%, 0) scale(0.78, 0.88); opacity: 0.06; }
}

.dsh-pui-beam-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 18px;
  border-radius: var(--dsw-radius-lg);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-module-platform);
}

.dsh-pui-beam-sample {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  max-width: 340px;
  padding: 8px 12px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  box-sizing: border-box;
}

.dsh-pui-stage-layer,
.dsh-pui-stage-glow,
.dsh-pui-stage-fade {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}

.dsh-pui-stage-layer {
  overflow: hidden;
  z-index: 2;
}

.dsh-pui-stage-glow {
  overflow: hidden;
}

.dsh-pui-stage-fade {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.42) 5%, #000 13%, #000 87%, rgba(0, 0, 0, 0.42) 95%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.42) 5%, #000 13%, #000 87%, rgba(0, 0, 0, 0.42) 95%, transparent 100%);
}

.dsh-pui-stage-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.25px;
  pointer-events: none;
  overflow: hidden;
  background: transparent;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}

.dsh-pui-stage-slide {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform: translate3d(22%, 0, 0);
  opacity: 0.88;
  will-change: transform, opacity;
  animation: dsh-pui-stage-sweep calc(2.8s / var(--dsh-pui-sb-speed, 1)) linear infinite;
}

.dsh-pui-stage-plume,
.dsh-pui-stage-edge {
  position: absolute;
  left: 0;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--dsh-pui-stop-0) 12%,
    var(--dsh-pui-stop-1) 28%,
    var(--dsh-pui-stop-2) 44%,
    var(--dsh-pui-stop-3) 60%,
    var(--dsh-pui-stop-4) 76%,
    var(--dsh-pui-stop-5) 88%,
    transparent 100%
  );
}

.dsh-pui-stage-plume {
  bottom: -9px;
  width: 54%;
  height: 19px;
  filter: blur(9px);
  opacity: 0.32;
}

.dsh-pui-stage-edge {
  bottom: -1.5px;
  width: 58%;
  height: 4px;
  filter: blur(0.4px);
  opacity: 0.94;
}

body[data-ds-dark-theme] .dsh-pui-stage-plume {
  opacity: 0.5;
}

body[data-ds-dark-theme] .dsh-pui-stage-edge {
  opacity: 0.98;
}

.dsh-pui-stage-p1,
.dsh-pui-stage-p2,
.dsh-pui-stage-p3 {
  display: none;
}

.dsh-pui-beam-sample[data-style='pulse-inner'],
.dsh-pui-beam-sample[data-style='pulse-outside'] {
  border-color: var(--dsw-alias-border-l1);
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-layer,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-layer {
  inset: -1px;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-border,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-border {
  padding: 1px;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-slide,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-slide {
  transform: none;
  opacity: 1;
  animation: dsh-pui-hue calc(10s / var(--dsh-pui-sb-speed, 1)) linear infinite;
  will-change: filter;
}

.dsh-pui-beam-sample[data-style='pulse-inner'][data-palette='accent'] .dsh-pui-stage-slide,
.dsh-pui-beam-sample[data-style='pulse-outside'][data-palette='accent'] .dsh-pui-stage-slide {
  animation: none;
  filter: none;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-border .dsh-pui-stage-fade,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-border .dsh-pui-stage-fade {
  -webkit-mask-image: none;
  mask-image: none;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-edge,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-edge {
  inset: 0;
  width: auto;
  height: auto;
  background: none;
  filter: saturate(1.4) brightness(0.9);
  opacity: 0.96;
}

body[data-ds-dark-theme] .dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-edge,
body[data-ds-dark-theme] .dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-edge {
  filter: saturate(1.25) brightness(1.12);
  opacity: 0.98;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-p1,
.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-p2,
.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-p3,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-p1,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-p2,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-p3 {
  display: block;
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--dsh-pui-spot-bg);
  will-change: transform, opacity;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-p1,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-p1 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 32% 64% at 50% 50%, var(--dsh-pui-stop-0) 0%, color-mix(in srgb, var(--dsh-pui-stop-1) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-p1 calc(4.1s / var(--dsh-pui-sb-speed, 1)) ease-in-out infinite;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-p2,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-p2 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 34% 64% at 50% 50%, var(--dsh-pui-stop-2) 0%, color-mix(in srgb, var(--dsh-pui-stop-3) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-p2 calc(5.7s / var(--dsh-pui-sb-speed, 1)) ease-in-out calc(-1.9s / var(--dsh-pui-sb-speed, 1)) infinite;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-p3,
.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-p3 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 30% 66% at 50% 50%, var(--dsh-pui-stop-4) 0%, color-mix(in srgb, var(--dsh-pui-stop-5) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-p3 calc(7.3s / var(--dsh-pui-sb-speed, 1)) ease-in-out calc(-3.8s / var(--dsh-pui-sb-speed, 1)) infinite;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-glow .dsh-pui-stage-fade {
  -webkit-mask-image: linear-gradient(to bottom, #fff 0%, transparent 10px, transparent calc(100% - 10px), #fff 100%), linear-gradient(to right, #fff 0%, transparent 16px, transparent calc(100% - 16px), #fff 100%);
  -webkit-mask-composite: source-over;
  mask-image: linear-gradient(to bottom, #fff 0%, transparent 10px, transparent calc(100% - 10px), #fff 100%), linear-gradient(to right, #fff 0%, transparent 16px, transparent calc(100% - 16px), #fff 100%);
  mask-composite: add;
}

.dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-plume {
  inset: 0;
  width: auto;
  height: auto;
  background: none;
  filter: blur(7px) saturate(1.3);
  opacity: 0.3;
}

body[data-ds-dark-theme] .dsh-pui-beam-sample[data-style='pulse-inner'] .dsh-pui-stage-plume {
  filter: blur(7px) saturate(1.2);
  opacity: 0.38;
}

.dsh-pui-beam-sample[data-style='pulse-outside'] {
  overflow: visible;
}

.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-layer {
  overflow: visible;
  z-index: auto;
}

.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-border {
  z-index: 2;
}

.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-glow {
  inset: -6px;
  padding: 6px;
  border-radius: calc(var(--dsw-radius-md) + 6px);
  overflow: visible;
  z-index: -1;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-glow .dsh-pui-stage-fade {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 5px, #000 calc(100% - 5px), transparent 100%), linear-gradient(to right, transparent 0%, #000 5px, #000 calc(100% - 5px), transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(to bottom, transparent 0%, #000 5px, #000 calc(100% - 5px), transparent 100%), linear-gradient(to right, transparent 0%, #000 5px, #000 calc(100% - 5px), transparent 100%);
  mask-composite: intersect;
}

.dsh-pui-beam-sample[data-style='pulse-outside'] .dsh-pui-stage-plume {
  inset: 6px;
  width: auto;
  height: auto;
  background: none;
  overflow: visible;
  filter: blur(5px) saturate(1.3);
  opacity: 0.56;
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
  color: var(--dsw-alias-brand-primary);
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
  .dsh-pui-stage-p3 {
    animation: none !important;
    transition: none !important;
  }
}
`;
