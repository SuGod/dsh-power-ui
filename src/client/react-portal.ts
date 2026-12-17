/**
 * Defensive React 19 DOM portal & root helpers for DSH `__ModuleLoader__`
 * where `react-dom` exports `{ default: ReactDom }` / `{ createPortal }`
 * and `react-dom/client` exports `{ default: ReactDomClient }` / `{ createRoot }`.
 */

import type React from 'react';
import * as ReactDOMNs from 'react-dom';
import * as ReactDOMClientNs from 'react-dom/client';

export interface ReactRootLike {
  render(node: React.ReactNode): void;
  unmount(): void;
}

export function renderPortal(node: React.ReactNode, container: Element): React.ReactPortal | null {
  const ns = ReactDOMNs as unknown as {
    createPortal?: (n: React.ReactNode, c: Element) => React.ReactPortal;
    default?: { createPortal?: (n: React.ReactNode, c: Element) => React.ReactPortal };
  };
  const fn = ns.createPortal ?? ns.default?.createPortal;
  return typeof fn === 'function' ? fn(node, container) : null;
}

export function mountReactRoot(container: Element): ReactRootLike | null {
  const ns = ReactDOMClientNs as unknown as {
    createRoot?: (c: Element) => ReactRootLike;
    default?: { createRoot?: (c: Element) => ReactRootLike };
  };
  const fn = ns.createRoot ?? ns.default?.createRoot;
  return typeof fn === 'function' ? fn(container) : null;
}
