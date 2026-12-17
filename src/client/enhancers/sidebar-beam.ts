/**
 * Sidebar running-beam enhancer:
 * Decorates `[data-row-key^="session:"]` and `.dsh-pui-run-item` nodes with `.dsh-pui-sb-layer`,
 * manages `sweep` / `pulse-inner` / `pulse-outside` styles via root `data-dsh-pui-sb-*` attributes,
 * switches to waiting amber on pending interactions, optionally hides native `[data-state="ongoing"]`
 * spinners while keeping error/warning/done dots visible, and supports live idle preview.
 */

import {
  resolveEffectiveSidebarPalette,
  getPaletteCssStops,
} from '../../shared/palettes.ts';
import type { BridgeSessionRecord, DshBridge } from '../bridge.ts';
import type { ClientStore } from '../store.ts';

export interface SidebarBeamEnhancer {
  sync(): void;
  dispose(): void;
}

const LAYER_ATTR = 'data-dsh-pui-sb-layer';
const RUNNING_ATTR = 'data-dsh-pui-sb-running';
const STATE_ATTR = 'data-dsh-pui-sb-state';
const PREVIEW_ATTR = 'data-dsh-pui-sb-preview';
const NATIVE_SPINNER_ATTR = 'data-dsh-pui-native-spinner';

function buildBeamLayer(doc: Document): HTMLSpanElement {
  const mk = (cls: string): HTMLSpanElement => {
    const el = doc.createElement('span');
    el.className = cls;
    return el;
  };

  const layer = mk('dsh-pui-sb-layer');
  layer.setAttribute(LAYER_ATTR, 'true');
  layer.setAttribute('aria-hidden', 'true');

  const glow = mk('dsh-pui-sb-glow');
  const glowFade = mk('dsh-pui-sb-fade');
  const glowSlide = mk('dsh-pui-sb-slide');
  glowSlide.append(
    mk('dsh-pui-sb-plume'),
    mk('dsh-pui-sb-p1'),
    mk('dsh-pui-sb-p2'),
    mk('dsh-pui-sb-p3'),
  );
  glowFade.appendChild(glowSlide);
  glow.appendChild(glowFade);

  const border = mk('dsh-pui-sb-border');
  const borderFade = mk('dsh-pui-sb-fade');
  const borderSlide = mk('dsh-pui-sb-slide');
  borderSlide.append(
    mk('dsh-pui-sb-edge'),
    mk('dsh-pui-sb-p1'),
    mk('dsh-pui-sb-p2'),
    mk('dsh-pui-sb-p3'),
  );
  borderFade.appendChild(borderSlide);
  border.appendChild(borderFade);

  layer.append(glow, border);
  return layer;
}

function getRowSessionId(row: HTMLElement): string | null {
  const direct = row.getAttribute('data-dsh-pui-session-id');
  if (direct) return direct;
  const rowKey = row.getAttribute('data-row-key');
  if (rowKey && rowKey.startsWith('session:')) {
    return rowKey.slice('session:'.length);
  }
  return null;
}

function resolveRowState(
  row: HTMLElement,
  sessionRecord: BridgeSessionRecord | undefined,
): 'running' | 'waiting' | null {
  if (sessionRecord) {
    if (sessionRecord.status.waiting) return 'waiting';
    if (sessionRecord.status.running || sessionRecord.status.activeSubagentCount > 0) {
      return 'running';
    }
    return null;
  }
  // Fallback when bridge hasn't received session snapshots yet: check native DSH spinner attribute.
  if (row.querySelector('[data-state="ongoing"]')) {
    return 'running';
  }
  return null;
}

export function createSidebarBeamEnhancer({
  store,
  bridge,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  bridge: DshBridge;
  doc?: Document;
}): SidebarBeamEnhancer {
  let disposed = false;
  let scheduled = false;
  let observer: MutationObserver | null = null;
  const decoratedRows = new Set<HTMLElement>();
  const taggedSpinners = new Set<HTMLElement>();

  function clearRootProperties(): void {
    const root = doc?.documentElement;
    if (!root) return;
    root.removeAttribute('data-dsh-pui-sb-style');
    root.removeAttribute('data-dsh-pui-sb-palette');
    root.removeAttribute('data-dsh-pui-sb-hide-spinner');
    root.style.removeProperty('--dsh-pui-sb-speed');
    for (let i = 0; i < 6; i++) {
      root.style.removeProperty(`--dsh-pui-stop-${i}`);
    }
  }

  function clearRowDecoration(row: HTMLElement): void {
    row.removeAttribute(RUNNING_ATTR);
    row.removeAttribute(STATE_ATTR);
    row.removeAttribute(PREVIEW_ATTR);
    const layer = row.querySelector(`:scope > [${LAYER_ATTR}="true"]`);
    if (layer) {
      layer.remove();
    }
    decoratedRows.delete(row);
  }

  function clearSpinnerTagsForRow(row: HTMLElement): void {
    for (const spinner of [...taggedSpinners]) {
      if (!spinner.isConnected || row.contains(spinner)) {
        try {
          spinner.removeAttribute(NATIVE_SPINNER_ATTR);
        } catch {
          // Ignore DOM issues.
        }
        taggedSpinners.delete(spinner);
      }
    }
  }

  function clearAllDecorations(): void {
    for (const spinner of taggedSpinners) {
      try {
        spinner.removeAttribute(NATIVE_SPINNER_ATTR);
      } catch {
        // Ignore DOM issues.
      }
    }
    taggedSpinners.clear();

    for (const row of [...decoratedRows]) {
      clearRowDecoration(row);
    }
    decoratedRows.clear();

    if (doc) {
      for (const stale of doc.querySelectorAll(`[${LAYER_ATTR}="true"]`)) {
        stale.remove();
      }
      for (const staleRow of doc.querySelectorAll<HTMLElement>(`[${RUNNING_ATTR}]`)) {
        staleRow.removeAttribute(RUNNING_ATTR);
        staleRow.removeAttribute(STATE_ATTR);
        staleRow.removeAttribute(PREVIEW_ATTR);
      }
      for (const staleSpinner of doc.querySelectorAll<HTMLElement>(`[${NATIVE_SPINNER_ATTR}]`)) {
        staleSpinner.removeAttribute(NATIVE_SPINNER_ATTR);
      }
    }
  }

  function sync(): void {
    scheduled = false;
    if (disposed || !doc) return;

    const { settings, sidebarBeamPreview } = store.getSnapshot();
    const active = settings.enabled && settings.sidebarRunningBeam;

    if (!active) {
      clearRootProperties();
      clearAllDecorations();
      return;
    }

    const root = doc.documentElement;
    const effectivePalette = resolveEffectiveSidebarPalette(
      settings.sidebarRunningBeamPalette,
      settings.composerWorkingBeamPalette,
    );
    const stops = getPaletteCssStops(effectivePalette);
    const speedRatio = Math.max(0.25, Math.min(2, settings.sidebarRunningBeamSpeed / 100));

    if (root) {
      if (root.getAttribute('data-dsh-pui-sb-style') !== settings.sidebarRunningBeamStyle) {
        root.setAttribute('data-dsh-pui-sb-style', settings.sidebarRunningBeamStyle);
      }
      if (root.getAttribute('data-dsh-pui-sb-palette') !== effectivePalette) {
        root.setAttribute('data-dsh-pui-sb-palette', effectivePalette);
      }
      if (settings.sidebarHideNativeSpinner) {
        if (root.getAttribute('data-dsh-pui-sb-hide-spinner') !== 'true') {
          root.setAttribute('data-dsh-pui-sb-hide-spinner', 'true');
        }
      } else {
        root.removeAttribute('data-dsh-pui-sb-hide-spinner');
      }
      root.style.setProperty('--dsh-pui-sb-speed', String(speedRatio));
      for (let i = 0; i < 6; i++) {
        root.style.setProperty(`--dsh-pui-stop-${i}`, stops[i] ?? stops[0] ?? '#4D6BFE');
      }
    }

    const bridgeSnap = bridge.getSnapshot();
    const candidates = [
      ...doc.querySelectorAll<HTMLElement>('[data-row-key^="session:"], .dsh-pui-run-item[data-dsh-pui-session-id]'),
    ];
    const nextActiveRows = new Map<HTMLElement, { state: 'running' | 'waiting'; preview: boolean }>();
    let hasRealRunning = false;

    for (const row of candidates) {
      const sessionId = getRowSessionId(row);
      const record = sessionId ? bridgeSnap.sessionsById.get(sessionId) : undefined;
      const rowState = resolveRowState(row, record);
      if (rowState) {
        hasRealRunning = true;
        nextActiveRows.set(row, { state: rowState, preview: false });
      }
    }

    if (sidebarBeamPreview && !hasRealRunning && candidates.length > 0) {
      const previewRow = candidates[0]!;
      nextActiveRows.set(previewRow, { state: 'running', preview: true });
    }

    for (const existingRow of [...decoratedRows]) {
      if (!existingRow.isConnected || !nextActiveRows.has(existingRow)) {
        clearSpinnerTagsForRow(existingRow);
        clearRowDecoration(existingRow);
      }
    }

    for (const [row, meta] of nextActiveRows) {
      if (row.getAttribute(RUNNING_ATTR) !== 'true') {
        row.setAttribute(RUNNING_ATTR, 'true');
      }
      if (row.getAttribute(STATE_ATTR) !== meta.state) {
        row.setAttribute(STATE_ATTR, meta.state);
      }
      if (meta.preview) {
        row.setAttribute(PREVIEW_ATTR, 'true');
      } else {
        row.removeAttribute(PREVIEW_ATTR);
      }

      if (!row.querySelector(`:scope > [${LAYER_ATTR}="true"]`)) {
        row.appendChild(buildBeamLayer(doc));
      }

      if (meta.state === 'running' && !meta.preview) {
        const spinners = row.querySelectorAll<HTMLElement>('[data-state="ongoing"]');
        for (const spinner of spinners) {
          if (spinner.getAttribute(NATIVE_SPINNER_ATTR) !== 'true') {
            spinner.setAttribute(NATIVE_SPINNER_ATTR, 'true');
          }
          taggedSpinners.add(spinner);
        }
      } else {
        clearSpinnerTagsForRow(row);
      }

      decoratedRows.add(row);
    }
  }

  function scheduleSync(): void {
    if (disposed || scheduled) return;
    scheduled = true;
    const run = () => {
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else void Promise.resolve().then(run);
  }

  const unsubStore = store.subscribe(scheduleSync);
  const unsubBridge = bridge.subscribe(scheduleSync);

  const MutationObserverCtor =
    doc?.defaultView?.MutationObserver ??
    (typeof MutationObserver === 'function' ? MutationObserver : undefined);
  if (MutationObserverCtor && doc?.body) {
    observer = new MutationObserverCtor((records) => {
      for (const record of records) {
        const target = record.target as Element | null;
        if (target?.hasAttribute?.(LAYER_ATTR) || target?.closest?.(`[${LAYER_ATTR}="true"]`)) {
          continue;
        }
        if (record.type === 'attributes') {
          const attr = record.attributeName ?? '';
          if (attr.startsWith('data-dsh-pui-')) continue;
        }
        if (record.type === 'childList') {
          const addedOnlySelf =
            [...record.addedNodes].every((n) => (n as Element).hasAttribute?.(LAYER_ATTR)) &&
            [...record.removedNodes].every((n) => (n as Element).hasAttribute?.(LAYER_ATTR));
          if (addedOnlySelf) continue;
        }
        scheduleSync();
        return;
      }
    });
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-row-key', 'data-state'],
    });
  }

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      observer?.disconnect();
      observer = null;
      clearRootProperties();
      clearAllDecorations();
    },
  };
}
