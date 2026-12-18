/**
 * Shared document-level MutationObserver hub.
 *
 * All enhancers that only need to know "the body changed in a relevant way"
 * subscribe here instead of each installing their own `document.body`
 * `subtree: true` observer. The hub owns one observer per Document and fans
 * a coalesced record batch out to every active subscriber, so streaming chat
 * updates wake a single observer instead of 7–8 parallel full-tree scans.
 */

type DomObserverListener = (records: MutationRecord[]) => void;

interface DomObserverHub {
  observer: MutationObserver;
  listeners: Set<DomObserverListener>;
}

const hubs = new WeakMap<Document, DomObserverHub>();

/**
 * Union of the attribute filters used by the former per-module observers.
 * Attribute mutations outside this list cannot affect any subscriber.
 */
const OBSERVED_ATTRIBUTE_FILTER = [
  'data-row-key',
  'data-state',
  'aria-expanded',
  'data-session-panel',
  'class',
  'data-ds-dark-theme',
] as const;

function getMutationObserverCtor(doc: Document): typeof MutationObserver | undefined {
  return (
    doc.defaultView?.MutationObserver ??
    (typeof MutationObserver === 'function' ? MutationObserver : undefined)
  );
}

export function subscribeDomObserver(doc: Document | undefined, listener: DomObserverListener): () => void {
  if (!doc?.body) return () => {};
  const Ctor = getMutationObserverCtor(doc);
  if (!Ctor) return () => {};

  let hub = hubs.get(doc);
  if (!hub) {
    const created: DomObserverHub = {
      observer: new Ctor((records) => {
        // Snapshot the set: a listener may unsubscribe while we iterate.
        for (const current of [...created.listeners]) {
          if (!created.listeners.has(current)) continue;
          try {
            current(records);
          } catch {
            // One enhancer must never starve the other subscribers.
          }
        }
      }),
      listeners: new Set(),
    };
    created.observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [...OBSERVED_ATTRIBUTE_FILTER],
    });
    hubs.set(doc, created);
    hub = created;
  }

  hub.listeners.add(listener);
  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    hub?.listeners.delete(listener);
    if (hub && hub.listeners.size === 0) {
      hub.observer.disconnect();
      hubs.delete(doc);
    }
  };
}
