/**
 * Derives the Settings' inline sidebar-beam stage CSS from the live
 * `RUNTIME_CSS` sidebar-beam block instead of keeping a second copy.
 * The transform maps the runtime scope (`html[data-dsh-pui-sb-style]` +
 * `[data-dsh-pui-sb-running]`) to the preview scope
 * (`.dsh-pui-beam-sample[data-style]`) and renames `sb-*` to `stage-*`.
 */
import { RUNTIME_CSS } from '../enhancers/global-styles.ts';

function toPreviewCss(runtimeCss: string): string {
  const start = runtimeCss.indexOf('/* --- Sidebar Running Beam');
  const end = runtimeCss.indexOf('/* Hide only native running ongoing spinner');
  if (start < 0 || end < 0) return '';
  let css = runtimeCss.slice(start, end);
  css = css
    .replaceAll(
      "html[data-dsh-pui-sb-style='pulse-inner'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true']",
      "body[data-ds-dark-theme] .dsh-pui-beam-sample[data-style='pulse-inner']",
    )
    .replaceAll(
      "html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true']",
      "body[data-ds-dark-theme] .dsh-pui-beam-sample[data-style='pulse-outside']",
    )
    .replaceAll("html[data-dsh-pui-sb-style='pulse-inner']", ".dsh-pui-beam-sample[data-style='pulse-inner']")
    .replaceAll("html[data-dsh-pui-sb-style='pulse-outside']", ".dsh-pui-beam-sample[data-style='pulse-outside']")
    .replaceAll("[data-dsh-pui-sb-palette='accent']", "[data-palette='accent']")
    .replaceAll("[data-dsh-pui-sb-state='waiting']", "[data-state='waiting']")
    .replaceAll(" [data-dsh-pui-sb-running='true']", '')
    .replaceAll("[data-dsh-pui-sb-running='true']", '.dsh-pui-beam-sample')
    // Rename classes and keyframes only: `--dsh-pui-sb-speed` is a CSS custom
    // property set by BeamStagePreview's inline style (`styleVars`), and a
    // blanket replace would disconnect every animation from the speed slider.
    .replace(/(?<!-)dsh-pui-sb-/g, 'dsh-pui-stage-');
  return css;
}

/**
 * Shell styles for the Settings preview. The runtime block only describes a
 * running sidebar row (whose container already provides the box), so it has
 * no margin/padding/typography for the preview's standalone mock row. These
 * layout rules round out the derived CSS without duplicating its animations.
 */
const PREVIEW_SHELL_CSS = /* css */ `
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

.dsh-pui-beam-sample[data-style='pulse-inner'],
.dsh-pui-beam-sample[data-style='pulse-outside'] {
  border-color: var(--dsw-alias-border-l1);
}
`;

export const SIDEBAR_BEAM_PREVIEW_CSS = `${PREVIEW_SHELL_CSS}\n${toPreviewCss(RUNTIME_CSS)}`;
