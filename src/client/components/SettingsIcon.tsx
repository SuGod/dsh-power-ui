/**
 * Navigation icon registered into `settings.section.icon` (`id: 'dsh-power-ui'`).
 */

import React from 'react';
import type { SettingsSectionIconOwnerProps } from '../dsh-contracts.d.ts';

export function SettingsIcon({ size = 16 }: SettingsSectionIconOwnerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="3"
        width="12"
        height="10"
        rx="2.6"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        d="M4.5 6.2H7.2M4.5 9.8H6.2M8.8 6.2H11.5M8.8 9.8H11.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}
