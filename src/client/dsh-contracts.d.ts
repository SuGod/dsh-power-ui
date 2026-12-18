/**
 * Compile-time-only DSH client & Cordis contracts (`zero runtime import`).
 */

import type { ComponentType } from 'react';
import type { PowerUiSettings } from '../shared/settings.ts';

export interface BootPayload {
  version?: string;
  settings?: Partial<PowerUiSettings>;
}

declare global {
  interface Window {
    __DSH_POWER_UI_BOOT__?: BootPayload;
  }
}

export interface LocaleSnapshotLike {
  active: string;
  revision: number;
}

export interface LocaleServiceLike {
  getSnapshot?(): LocaleSnapshotLike;
  subscribe?(listener: () => void): () => void;
}

export interface SettingsSectionOwnerProps {
  close?: () => void;
}

export interface SettingsSectionIconOwnerProps {
  size?: number;
  active?: boolean;
}

export interface SlotRegistrationOptions {
  name: string;
  id?: string;
  order?: number;
  priority?: number;
  label?: string | (() => string);
}

export interface SlotRegistryLike {
  register<P extends object = Record<string, unknown>>(
    options: SlotRegistrationOptions,
    component: ComponentType<P>,
  ): () => void;
  inject(slotName: string, callback: () => (() => void) | void): () => void;
}

export interface ClientContextLike {
  slots: SlotRegistryLike;
  locale?: LocaleServiceLike;
  uiSession?: {
    sessionStatus?: ObservableSnapshotLike<ReadonlyMap<string, SessionStatusLike>>;
  };
  get?<T = unknown>(serviceName: string): T | undefined;
  inject?(deps: readonly string[], callback: (subCtx: ClientContextLike) => (() => void) | void): () => void;
  effect?(cb: () => (() => void) | void, label?: string): () => void;
}

export interface ObservableSnapshotLike<T> {
  getSnapshot(): T;
  subscribe(listener: () => void): () => void;
}

export interface SessionStatusLike {
  readonly running?: boolean | undefined;
  readonly pendingInteraction?: unknown;
  readonly completionUnread?: boolean;
  readonly completionFailed?: boolean;
}

export interface SessionSummaryLike {
  readonly id: string;
  readonly title?: string;
  readonly displayTitle?: string;
  readonly cwd?: string;
  readonly origin?: string;
  readonly parentId?: string;
  readonly running?: boolean;
  readonly blank?: boolean;
  readonly retainedBy?: {
    readonly mainView?: number;
  };
  readonly updatedAt?: number;
  readonly createdAt?: number | string;
  readonly projectionValues?: {
    readonly createdAt?: number | string;
    readonly subagentCatalog?: ReadonlyArray<{ readonly running?: boolean }>;
  };
}

export interface SessionListStateLike {
  readonly phase?: string;
  readonly ids: readonly string[];
  readonly byId: Readonly<Record<string, SessionSummaryLike>>;
}

export interface WorkspaceViewLike {
  readonly workspaceId: string;
  readonly path: string;
  readonly title?: string;
  readonly sessionIds?: readonly string[];
}

export interface WorkspaceSnapshotLike {
  readonly items: readonly WorkspaceViewLike[];
  readonly archivedSessionIds?: readonly string[];
  readonly pinnedSessionIds?: readonly string[];
}

export interface UiWorkspaceServiceLike {
  openSession?(sessionId: string): void;
}

export type SnapshotSelectorHookLike<T> = <R = T>(
  selector: (snapshot: T) => R,
  isEqual?: (a: R, b: R) => boolean,
) => R;

export interface GlobalStandardPropsLike {
  useSessions?: SnapshotSelectorHookLike<SessionListStateLike>;
  useWorkspaces?: SnapshotSelectorHookLike<WorkspaceSnapshotLike>;
  useSessionStatus?: SnapshotSelectorHookLike<ReadonlyMap<string, SessionStatusLike>>;
}

export interface SessionScopedSlotProps extends GlobalStandardPropsLike {
  sessionId?: string;
  variant?: string;
}

export interface HeaderActionSlotProps extends GlobalStandardPropsLike {
  sessionId: string;
}
