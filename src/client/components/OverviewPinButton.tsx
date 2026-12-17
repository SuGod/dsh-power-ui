/**
 * Header utility button (`conversation.session.header.utilities`) to quick-toggle `pinOverview`.
 */

import React, { useSyncExternalStore } from 'react';
import type { HeaderActionSlotProps } from '../dsh-contracts.d.ts';
import type { ClientStore } from '../store.ts';

function PinIcon({ pinned }: { pinned: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M5.5 2.5H10.5L9.75 6.5L12 8.75V10H8.5V13.75L8 14.5L7.5 13.75V10H4V8.75L6.25 6.5L5.5 2.5Z"
        fill={pinned ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function createOverviewPinButtonComponent({
  store,
}: {
  store: ClientStore;
}): React.ComponentType<HeaderActionSlotProps> {
  return function OverviewPinButton(_props: HeaderActionSlotProps) {
    const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    const { settings } = snap;
    if (!settings.enabled) return null;

    const pinned = Boolean(settings.pinOverview);
    const label = pinned ? store.t('overview.unpin') : store.t('overview.pin');

    return (
      <button
        type="button"
        className="dsh-pui-pin-btn"
        aria-pressed={pinned ? 'true' : 'false'}
        aria-label={label}
        title={label}
        data-testid="dsh-pui-overview-pin-button"
        onClick={() => {
          void store.update({ pinOverview: !pinned });
        }}
      >
        <PinIcon pinned={pinned} />
      </button>
    );
  };
}
