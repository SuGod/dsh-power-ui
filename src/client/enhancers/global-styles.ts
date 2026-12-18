/**
 * Unified runtime stylesheet injector & HTML root `data-dsh-pui-*` attribute manager.
 * Coordinates global CSS for ComposerBeam fallback, SidebarBeam styles,
 * RunningGroup, TitleContext, ProjectLimit, and Phase 3 layout overrides.
 */

import type { ClientStore } from '../store.ts';

export const RUNTIME_STYLE_NAME = 'runtime';

export const RUNTIME_CSS = /* css */ `
/* --- Composer Beam (WebGL canvas + SVG fallback) --- */
[data-composer-card][data-dsh-pui-beam-host='true'] {
  position: relative;
}

.dsh-pui-composer-beam-canvas,
.dsh-pui-composer-beam-svg {
  position: absolute;
  top: -6px;
  left: -6px;
  margin: 0;
  pointer-events: none;
  z-index: 3;
  display: block;
}

@keyframes dsh-pui-beam-dash {
  to {
    stroke-dashoffset: -100;
  }
}

.dsh-pui-composer-beam-svg {
  opacity: 0;
  transition: opacity 0.38s ease;
}

.dsh-pui-composer-beam-svg[data-active='true'] {
  opacity: 0.94;
}

.dsh-pui-composer-beam-svg path {
  animation: dsh-pui-beam-dash calc(2.8s / var(--dsh-pui-beam-speed, 1)) linear infinite;
}

/* --- Sidebar Running Beam (sweep / pulse-inner / pulse-outside) --- */
@keyframes dsh-pui-sb-sweep {
  0% { transform: translate3d(-56%, 0, 0); opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { transform: translate3d(104%, 0, 0); opacity: 0; }
}

@keyframes dsh-pui-sb-hue {
  0% { filter: hue-rotate(0deg); }
  100% { filter: hue-rotate(360deg); }
}

@keyframes dsh-pui-sb-p1 {
  0% { transform: translate3d(-36%, -44%, 0) scale(0.78, 0.86); opacity: 0.08; }
  24% { transform: translate3d(-8%, -46%, 0) scale(1.2, 1.1); opacity: 0.94; }
  52% { transform: translate3d(26%, -40%, 0) scale(0.96, 0.94); opacity: 0.44; }
  74% { transform: translate3d(12%, 42%, 0) scale(0.76, 0.85); opacity: 0.06; }
  100% { transform: translate3d(-36%, -44%, 0) scale(0.78, 0.86); opacity: 0.08; }
}

@keyframes dsh-pui-sb-p2 {
  0% { transform: translate3d(38%, 44%, 0) scale(0.76, 0.86); opacity: 0.07; }
  28% { transform: translate3d(12%, 46%, 0) scale(1.22, 1.12); opacity: 0.96; }
  58% { transform: translate3d(-28%, 42%, 0) scale(1.02, 0.96); opacity: 0.48; }
  80% { transform: translate3d(-12%, -42%, 0) scale(0.75, 0.85); opacity: 0.06; }
  100% { transform: translate3d(38%, 44%, 0) scale(0.76, 0.86); opacity: 0.07; }
}

@keyframes dsh-pui-sb-p3 {
  0% { transform: translate3d(44%, -26%, 0) scale(0.78, 0.88); opacity: 0.06; }
  22% { transform: translate3d(32%, -44%, 0) scale(1.16, 1.08); opacity: 0.92; }
  46% { transform: translate3d(42%, 32%, 0) scale(0.88, 0.94); opacity: 0.22; }
  68% { transform: translate3d(-34%, 44%, 0) scale(1.18, 1.1); opacity: 0.88; }
  88% { transform: translate3d(-44%, -22%, 0) scale(0.8, 0.86); opacity: 0.12; }
  100% { transform: translate3d(44%, -26%, 0) scale(0.78, 0.88); opacity: 0.06; }
}

[data-dsh-pui-sb-running='true'] {
  position: relative !important;
  isolation: isolate;
}

.dsh-pui-sb-layer {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  overflow: hidden;
  z-index: 2;
}

.dsh-pui-sb-glow,
.dsh-pui-sb-fade {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}

.dsh-pui-sb-glow {
  overflow: hidden;
}

.dsh-pui-sb-fade {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.42) 5%, #000 13%, #000 87%, rgba(0, 0, 0, 0.42) 95%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.42) 5%, #000 13%, #000 87%, rgba(0, 0, 0, 0.42) 95%, transparent 100%);
}

.dsh-pui-sb-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  pointer-events: none;
  overflow: hidden;
  background: transparent;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

.dsh-pui-sb-slide {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform: translate3d(-56%, 0, 0);
  opacity: 0;
  will-change: transform, opacity;
  animation: dsh-pui-sb-sweep calc(2.8s / var(--dsh-pui-sb-speed, 1)) linear infinite;
}

.dsh-pui-sb-plume,
.dsh-pui-sb-edge {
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

.dsh-pui-sb-plume {
  bottom: -9px;
  width: 54%;
  height: 19px;
  filter: blur(9px);
  opacity: 0.32;
}

.dsh-pui-sb-edge {
  bottom: -1.5px;
  width: 58%;
  height: 4px;
  filter: blur(0.4px);
  opacity: 0.94;
}

body[data-ds-dark-theme] .dsh-pui-sb-plume {
  opacity: 0.5;
}

body[data-ds-dark-theme] .dsh-pui-sb-edge {
  opacity: 0.98;
}

.dsh-pui-sb-p1,
.dsh-pui-sb-p2,
.dsh-pui-sb-p3 {
  display: none;
}

/* Waiting-for-approval amber override */
[data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='waiting'] {
  --dsh-pui-stop-0: #D97706;
  --dsh-pui-stop-1: #F59E0B;
  --dsh-pui-stop-2: #FCD34D;
  --dsh-pui-stop-3: #FCD34D;
  --dsh-pui-stop-4: #F59E0B;
  --dsh-pui-stop-5: #D97706;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-layer,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-layer {
  inset: -1px;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border {
  padding: 1px;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide {
  transform: none;
  opacity: 1;
  animation: dsh-pui-sb-hue calc(10s / var(--dsh-pui-sb-speed, 1)) linear infinite;
  will-change: filter;
}

html[data-dsh-pui-sb-style='pulse-inner'][data-dsh-pui-sb-palette='accent'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-outside'][data-dsh-pui-sb-palette='accent'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='waiting'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='waiting'] .dsh-pui-sb-slide {
  animation: none;
  filter: none;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border .dsh-pui-sb-fade,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border .dsh-pui-sb-fade {
  -webkit-mask-image: none;
  mask-image: none;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge {
  inset: 0;
  width: auto;
  height: auto;
  background: none;
  filter: saturate(1.4) brightness(0.9);
  opacity: 0.96;
}

html[data-dsh-pui-sb-style='pulse-inner'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge,
html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge {
  filter: saturate(1.25) brightness(1.12);
  opacity: 0.98;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3),
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3) {
  display: block;
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--dsh-pui-spot-bg);
  will-change: transform, opacity;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p1,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p1 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 32% 64% at 50% 50%, var(--dsh-pui-stop-0) 0%, color-mix(in srgb, var(--dsh-pui-stop-1) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-sb-p1 calc(4.1s / var(--dsh-pui-sb-speed, 1)) ease-in-out infinite;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p2,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p2 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 34% 64% at 50% 50%, var(--dsh-pui-stop-2) 0%, color-mix(in srgb, var(--dsh-pui-stop-3) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-sb-p2 calc(5.7s / var(--dsh-pui-sb-speed, 1)) ease-in-out calc(-1.9s / var(--dsh-pui-sb-speed, 1)) infinite;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p3,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p3 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 30% 66% at 50% 50%, var(--dsh-pui-stop-4) 0%, color-mix(in srgb, var(--dsh-pui-stop-5) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-sb-p3 calc(7.3s / var(--dsh-pui-sb-speed, 1)) ease-in-out calc(-3.8s / var(--dsh-pui-sb-speed, 1)) infinite;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-glow .dsh-pui-sb-fade {
  -webkit-mask-image: linear-gradient(to bottom, #fff 0%, transparent 10px, transparent calc(100% - 10px), #fff 100%), linear-gradient(to right, #fff 0%, transparent 16px, transparent calc(100% - 16px), #fff 100%);
  -webkit-mask-composite: source-over;
  mask-image: linear-gradient(to bottom, #fff 0%, transparent 10px, transparent calc(100% - 10px), #fff 100%), linear-gradient(to right, #fff 0%, transparent 16px, transparent calc(100% - 16px), #fff 100%);
  mask-composite: add;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  inset: 0;
  width: auto;
  height: auto;
  background: none;
  filter: blur(7px) saturate(1.3);
  opacity: 0.3;
}

html[data-dsh-pui-sb-style='pulse-inner'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  filter: blur(7px) saturate(1.2);
  opacity: 0.38;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] {
  overflow: visible !important;
  z-index: 1;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-layer {
  overflow: visible;
  z-index: auto;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border {
  z-index: 2;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-glow {
  inset: -4px -3px;
  padding: 4px 3px;
  border-radius: calc(var(--dsw-radius-md, 8px) + 4px);
  overflow: visible;
  z-index: -1;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-glow .dsh-pui-sb-fade {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%), linear-gradient(to right, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(to bottom, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%), linear-gradient(to right, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%);
  mask-composite: intersect;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  inset: 4px 3px;
  width: auto;
  height: auto;
  background: none;
  overflow: visible;
  filter: blur(5px) saturate(1.3);
  opacity: 0.56;
}

/* Reference-parity double-layer outer bloom: before = 4px, after = 6px. */
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3) {
  background: transparent;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::before,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--dsh-pui-spot-bg);
  pointer-events: none;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::before {
  filter: blur(4px);
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::after {
  filter: blur(6px);
}

html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  filter: blur(5px) saturate(1.45);
  opacity: 0.7;
}

html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::before {
  opacity: 0.88;
}

html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::after {
  opacity: 0.72;
}

/* Hide only native running ongoing spinner while preserving warning/error/done dots */
html[data-dsh-pui-sb-hide-spinner='true'] [data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='running'] [data-dsh-pui-native-spinner='true'] {
  display: none !important;
}

/* --- Sidebar Running Group (top monitor section + resizable list + body hover card) --- */
[data-dsh-pui-running-group-mount='true'] {
  flex: 0 0 auto;
  min-width: 0;
  padding: 6px 8px 4px;
}

.dsh-pui-run-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));
  padding-bottom: 4px;
}

.dsh-pui-run-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  margin-bottom: 2px;
}

.dsh-pui-run-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease, color 0.15s ease;
}

.dsh-pui-run-toggle:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-toggle:focus-visible,
.dsh-pui-run-clear-read:focus-visible,
.dsh-pui-run-item:focus-visible,
.dsh-pui-run-dismiss:focus-visible,
.dsh-pui-run-resize:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -2px;
}

.dsh-pui-run-chev {
  flex: none;
  opacity: 0.7;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.dsh-pui-run-toggle[aria-expanded='true'] .dsh-pui-run-chev {
  transform: rotate(90deg);
}

.dsh-pui-run-count {
  margin-left: auto;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

.dsh-pui-run-clear-read {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 46%;
  padding: 3px 6px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dsh-pui-run-clear-read:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 1px 0;
  transition: max-height 0.18s ease, opacity 0.18s ease, padding 0.18s ease;
}

.dsh-pui-run-list[data-collapsed='true'] {
  max-height: 0 !important;
  opacity: 0;
  visibility: hidden;
  overflow: hidden;
  padding-top: 0;
  padding-bottom: 0;
}

html[data-dsh-pui-sb-style='pulse-outside'] .dsh-pui-run-list {
  overflow-x: visible;
  padding: 5px 4px;
  gap: 4px;
}

.dsh-pui-run-row {
  position: relative;
  min-width: 0;
}

.dsh-pui-run-item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-width: 0;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease;
}

.dsh-pui-run-row .dsh-pui-run-item {
  padding-inline-end: 28px;
}

.dsh-pui-run-item:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-item[aria-current='page'] {
  background: var(--dsw-alias-interactive-bg-selected, var(--dsw-alias-interactive-bg-hover));
}

.dsh-pui-run-item[data-status='read']:not([aria-current='page']) {
  opacity: 0.72;
}

.dsh-pui-run-item[data-status='read']:not([aria-current='page']):hover {
  opacity: 1;
}

.dsh-pui-run-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}

.dsh-pui-run-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 18px;
}

.dsh-pui-run-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}

.dsh-pui-run-proj {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-run-status-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.dsh-pui-run-badge {
  display: inline-flex;
  align-items: center;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-run-badge[data-tone='waiting'] {
  background: color-mix(in srgb, #F59E0B 16%, transparent);
  color: #B45309;
}

body[data-ds-dark-theme] .dsh-pui-run-badge[data-tone='waiting'] {
  background: color-mix(in srgb, #F59E0B 22%, transparent);
  color: #FCD34D;
}

.dsh-pui-run-badge[data-tone='subagent'] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4D6BFE) 14%, transparent);
  color: var(--dsw-alias-brand-primary, #4D6BFE);
}

.dsh-pui-run-unread-dot {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4D6BFE));
  flex: none;
}

.dsh-pui-run-spinner {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

@keyframes dsh-pui-run-dot-pulse {
  0%, 80%, 100% { opacity: 0.25; transform: scale(0.75); }
  40% { opacity: 1; transform: scale(1); }
}

.dsh-pui-run-spinner-dot {
  width: 3.5px;
  height: 3.5px;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary, #4D6BFE);
  animation: dsh-pui-run-dot-pulse 1.2s ease-in-out infinite;
}

.dsh-pui-run-spinner-dot:nth-child(2) { animation-delay: 0.3s; }
.dsh-pui-run-spinner-dot:nth-child(3) { animation-delay: 0.6s; }

html[data-dsh-pui-sb-hide-spinner='true'] .dsh-pui-run-item[data-dsh-pui-sb-running='true'] .dsh-pui-run-spinner {
  display: none;
}

.dsh-pui-run-dismiss {
  position: absolute;
  inset-block-start: 5px;
  inset-inline-end: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font-size: 14px;
  line-height: 1;
  opacity: 0;
  cursor: pointer;
}

.dsh-pui-run-row:hover .dsh-pui-run-dismiss,
.dsh-pui-run-row:focus-within .dsh-pui-run-dismiss {
  opacity: 1;
}

@media (hover: none) {
  .dsh-pui-run-dismiss {
    opacity: 1;
  }
}

.dsh-pui-run-dismiss:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-resize {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 9px;
  margin-top: 2px;
  cursor: ns-resize;
  border-radius: 4px;
}

.dsh-pui-run-resize-bar {
  width: 28px;
  height: 2px;
  border-radius: 999px;
  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  transition: background 0.15s ease, width 0.15s ease;
}

.dsh-pui-run-resize:hover .dsh-pui-run-resize-bar,
.dsh-pui-run-resize[data-resizing='true'] .dsh-pui-run-resize-bar {
  width: 44px;
  background: var(--dsw-alias-brand-primary, #4D6BFE);
}

.dsh-pui-run-hc {
  position: fixed;
  z-index: 9999;
  width: 260px;
  max-width: calc(100vw - 24px);
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-panel, 0 8px 24px rgba(0, 0, 0, 0.16));
  color: var(--dsw-alias-label-primary);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.dsh-pui-run-hc-title {
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  word-break: break-word;
}

.dsh-pui-run-hc-path {
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-run-hc-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-secondary);
}

/* --- Sidebar Title Context (MM-DD prefix) --- */
[data-dsh-pui-title-prefix]::before {
  content: attr(data-dsh-pui-title-prefix);
  display: inline-block;
  flex-shrink: 0;
  margin-right: 6px;
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-caption);
  vertical-align: baseline;
  pointer-events: none;
}

/* MarqueeText's default mask fades the first 12px — hide the date prefix.
   Keep a right-edge fade only so the anchored prefix stays fully legible. */
[data-dsh-pui-title-prefix][data-marquee] {
  -webkit-mask-image: linear-gradient(90deg, #000 0, #000 calc(100% - 12px), transparent 100%) !important;
  mask-image: linear-gradient(90deg, #000 0, #000 calc(100% - 12px), transparent 100%) !important;
  animation: none !important;
}

/* --- Sidebar Project Limit --- */
[data-dsh-pui-limit-hidden='true'] {
  display: none !important;
}

.dsh-pui-limit-more {
  display: flex;
  align-items: center;
  width: 100%;
  height: 28px;
  padding: 0 8px 0 calc(var(--dsh-sidebar-row-padding, 12px) + var(--dsh-workspace-indent, 0px));
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  text-align: left;
}

@media (hover: hover) {
  .dsh-pui-limit-more:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

/* --- Layout Overrides (Turn outline, Pin overview) --- */
/* DSH 0.3.0-rc.3 TurnNavigator has no data-* anchor: its DOM is div.slot > nav >
   div.scroller > div.marks > button[data-index][aria-describedby].  The old
   data-turn-navigator / three-hop selectors matched nothing. */
html[data-dsh-pui-keep-outline='true'] [data-conversation-content] nav:has(> div > div > button[data-index][aria-describedby]) {
  display: block !important;
  visibility: visible !important;
  pointer-events: auto !important;
}

@media (min-width: 768px) {
  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) {
    --panel-clear: 24px !important;
    --panel-edge: 8px !important;
    --panel-min-width: 220px !important;
    --dsh-chat-end-reserve: clamp(248px, 30vw, 352px) !important;
  }

  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel='docked'] {
    width: clamp(220px, 28vw, 320px) !important;
  }

  /* The rc.3 panel defines these three variables directly on its probe and
     panel elements, so inheriting overridden values from the ancestor does
     not reach the calculations.  Both elements expose stable data attrs. */
  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel-probe],
  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel] {
    --panel-clear: 24px !important;
    --panel-edge: 8px !important;
    --panel-min-width: 220px !important;
  }
}

/* --- Overview Header Pin Button --- */
.dsh-pui-pin-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.dsh-pui-pin-btn svg {
  transform: rotate(35deg);
  transition: transform 160ms ease;
}

.dsh-pui-pin-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-pin-btn[aria-pressed='true'] {
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4D6BFE));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4D6BFE)) 12%, transparent);
}

.dsh-pui-pin-btn[aria-pressed='true'] svg {
  transform: rotate(0deg);
}

.dsh-pui-pin-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -2px;
}

/* --- Composer Git & Worktree Pill + Body Popover --- */
[data-dsh-pui-git-bar-mount='true'] {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  margin-bottom: 6px;
}

.dsh-pui-git-pill {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  max-width: 100%;
  padding: 2px 4px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, transparent)) 82%, transparent);
  backdrop-filter: blur(10px) saturate(1.15);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 20%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
}

.dsh-pui-git-trigger:not(:first-child) {
  position: relative;
}

.dsh-pui-git-trigger:not(:first-child)::before {
  content: '';
  position: absolute;
  left: -1px;
  top: 4px;
  bottom: 4px;
  width: 1px;
  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  opacity: 0.65;
  pointer-events: none;
}

.dsh-pui-git-item,
.dsh-pui-git-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 240px;
  height: 22px;
  padding: 0 7px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
}

.dsh-pui-git-item-btn,
.dsh-pui-git-trigger {
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.dsh-pui-git-item-btn:hover:not(:disabled),
.dsh-pui-git-trigger:hover:not(:disabled),
.dsh-pui-git-trigger[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-git-item:disabled,
.dsh-pui-git-trigger:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.dsh-pui-git-item:focus-visible,
.dsh-pui-git-trigger:focus-visible,
.dsh-pui-git-branch-row:focus-visible,
.dsh-pui-git-pop-search input:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -1px;
}

.dsh-pui-git-name,
.dsh-pui-git-branch {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-git-tag {
  display: inline-flex;
  align-items: center;
  height: 15px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  line-height: 15px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-git-tag[data-tone='warn'] {
  background: color-mix(in srgb, #F59E0B 16%, transparent);
  color: #B45309;
}

body[data-ds-dark-theme] .dsh-pui-git-tag[data-tone='warn'] {
  background: color-mix(in srgb, #F59E0B 24%, transparent);
  color: #FCD34D;
}

.dsh-pui-git-tag[data-tone='error'] {
  background: color-mix(in srgb, #EF4444 16%, transparent);
  color: #DC2626;
}

.dsh-pui-git-dirty-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #F59E0B;
  flex: none;
}

.dsh-pui-git-pop {
  position: fixed;
  z-index: 9999;
  width: min(340px, calc(100vw - 24px));
  max-width: calc(100vw - 24px);
  max-height: 320px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-prominent, var(--dsw-elevation-panel, 0 10px 28px rgba(0, 0, 0, 0.2)));
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
}

.dsh-pui-git-pop-search {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-git-pop-search input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-git-pop-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dsh-pui-git-pop-repo {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}

.dsh-pui-git-pop-notice {
  margin: 2px 4px;
  padding: 6px 8px;
  border-radius: var(--dsw-radius-sm, 6px);
  font-size: 11px;
  line-height: 15px;
  background: color-mix(in srgb, #F59E0B 14%, transparent);
  color: #B45309;
}

body[data-ds-dark-theme] .dsh-pui-git-pop-notice {
  color: #FCD34D;
}

.dsh-pui-git-pop-notice[data-tone='error'] {
  background: color-mix(in srgb, #EF4444 14%, transparent);
  color: #DC2626;
}

.dsh-pui-git-pop-empty {
  padding: 12px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-git-branch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  text-align: left;
  cursor: pointer;
}

.dsh-pui-git-branch-row:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-git-branch-row:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.dsh-pui-git-branch-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.dsh-pui-git-branch-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-git-branch-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-git-branch-right {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-brand-primary, #4D6BFE);
}

.dsh-pui-git-pop-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dsh-pui-git-pop-count {
  flex: 1 1 auto;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}

.dsh-pui-git-dirty-summary {
  color: #B45309;
  white-space: nowrap;
}

body[data-ds-dark-theme] .dsh-pui-git-dirty-summary {
  color: #FCD34D;
}

.dsh-pui-git-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex: none;
  border: 0;
  border-radius: 6px;
  padding: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsh-pui-git-refresh:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-git-refresh:disabled {
  opacity: 0.5;
  cursor: default;
}

.dsh-pui-git-refresh:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -1px;
}

.dsh-pui-git-branch-row[data-active='true']:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l2);
}

.dsh-pui-effort-settings-note {
  margin: 4px 0 8px;
  padding: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 17px;
}

.dsh-pui-effort-settings .dsh-pui-row {
  align-items: center;
  gap: 12px;
  padding: 7px 0;
}

.dsh-pui-effort-settings .dsh-pui-row-text {
  gap: 2px;
  padding-right: 8px;
}

.dsh-pui-effort-settings .dsh-pui-row-title {
  font-size: 13px;
  line-height: 20px;
}

.dsh-pui-effort-settings .dsh-pui-row-desc {
  font-size: 12px;
  line-height: 17px;
}

.dsh-pui-effort-settings .dsh-pui-subdrawer {
  gap: 8px;
  padding: 6px 0 10px 0;
}

.dsh-pui-effort-settings .dsh-pui-subrow {
  gap: 4px 10px;
}

.dsh-pui-effort-settings .dsh-pui-submeta {
  flex-basis: 180px;
  gap: 0;
}

.dsh-pui-effort-settings .dsh-pui-subtitle {
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-effort-settings .dsh-pui-subdesc {
  font-size: 11px;
  line-height: 16px;
}

.dsh-pui-effort-subtitle {
  margin: 10px 0 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
}

.dsh-pui-effort-color {
  width: 44px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  cursor: pointer;
}

.dsh-pui-effort-color::-webkit-color-swatch-wrapper {
  padding: 2px;
}

.dsh-pui-effort-color::-webkit-color-swatch {
  border: none;
  border-radius: 4px;
}

.dsh-pui-effort-color-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.dsh-pui-effort-hex {
  min-width: 56px;
  color: var(--dsw-alias-label-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 16px;
  text-transform: lowercase;
}

.dsh-pui-effort-glyph {
  width: 72px;
  height: 28px;
  padding: 2px 6px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: center;
}

.dsh-pui-effort-glyph:disabled {
  opacity: 0.45;
}

.dsh-pui-effort-actions {
  display: flex;
  justify-content: flex-end;
  padding: 2px 0 8px;
}

.dsh-pui-effort-preview {
  margin: 14px 0 16px;
  padding: 14px 16px 16px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-settings-card-fill, transparent));
}

.dsh-pui-effort-preview-title {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

.dsh-pui-effort-preview-caption {
  margin: 2px 0 10px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

/* The demo reuses the real .dsh-pui-ces-* slider DOM and animation CSS. */
.dsh-pui-effort-demo {
  position: relative;
  padding: 12px 16px 16px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-settings-card-fill));
}

.dsh-pui-effort-demo-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}

.dsh-pui-effort-demo-value {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
}

.dsh-pui-effort-demo-stage {
  position: relative;
  padding: 8px 0 4px;
}

.dsh-pui-effort-demo-stage .dsh-pui-ces-slider-root {
  pointer-events: none;
}

.dsh-pui-effort-demo-range {
  position: absolute;
  z-index: 5;
  left: 0;
  top: 8px;
  width: 100%;
  height: 36px;
  margin: 0;
  opacity: 0;
  cursor: pointer;
  touch-action: none;
}

.dsh-pui-effort-demo-range:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .dsh-pui-composer-beam-svg path,
  .dsh-pui-sb-slide,
  .dsh-pui-sb-p1,
  .dsh-pui-sb-p2,
  .dsh-pui-sb-p3,
  .dsh-pui-run-spinner-dot,
  .dsh-pui-run-list,
  .dsh-pui-run-chev {
    animation: none !important;
    transition: none !important;
  }
}
`;

export interface GlobalStylesEnhancer {
  sync(): void;
  dispose(): void;
}

export function createGlobalStylesEnhancer({
  store,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  doc?: Document;
}): GlobalStylesEnhancer {
  let styleEl: HTMLStyleElement | null = null;

  if (doc?.head) {
    const selector = `style[data-dsh-pui-style="${RUNTIME_STYLE_NAME}"]`;
    styleEl = doc.head.querySelector<HTMLStyleElement>(selector) ?? doc.createElement('style');
    styleEl.setAttribute('data-dsh-pui-style', RUNTIME_STYLE_NAME);
    styleEl.textContent = RUNTIME_CSS;
    if (!styleEl.isConnected) {
      doc.head.appendChild(styleEl);
    }
  }

  function sync(): void {
    const root = doc?.documentElement;
    if (!root) return;
    const { settings } = store.getSnapshot();
    const active = settings.enabled;
    if (active) {
      root.setAttribute('data-dsh-pui-enabled', 'true');
    } else {
      root.removeAttribute('data-dsh-pui-enabled');
    }
  }

  const unsub = store.subscribe(sync);
  sync();

  return {
    sync,
    dispose(): void {
      unsub();
      try {
        doc?.documentElement?.removeAttribute('data-dsh-pui-enabled');
      } catch {
        // Ignore DOM teardown errors.
      }
      try {
        styleEl?.remove();
      } catch {
        // Ignore DOM teardown errors.
      }
      styleEl = null;
    },
  };
}
