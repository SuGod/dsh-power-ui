/**
 * Client Cordis entry for `dsh-power-ui`.
 * Note: Only imports `react` and `react-dom` at runtime via `__ModuleLoader__`.
 */

import React from 'react';
import { createDshBridge } from './bridge.ts';
import {
  applyEffortSlider,
  bindEffortSliderStore,
  effortSliderInject,
  effortSliderInternals,
} from './effort-slider.ts';
import {
  createComposerOverlaySlotComponent,
  createComposerPreviewFallback,
} from './components/ComposerBeam.tsx';
import {
  createComposerDockProbeComponent,
  createComposerGitBarEnhancer,
} from './components/ComposerGitBar.tsx';
import { createOverviewPinButtonComponent } from './components/OverviewPinButton.tsx';
import { createRunningGroupEnhancer } from './components/RunningGroup.tsx';
import { SettingsIcon } from './components/SettingsIcon.tsx';
import { SettingsSection } from './components/SettingsSection.tsx';
import type {
  ClientContextLike,
  HeaderActionSlotProps,
  SessionScopedSlotProps,
  SettingsSectionIconOwnerProps,
  SettingsSectionOwnerProps,
} from './dsh-contracts.d.ts';
import { createGlobalStylesEnhancer } from './enhancers/global-styles.ts';
import { createLayoutOverridesEnhancer } from './enhancers/layout-overrides.ts';
import { createProjectLimitEnhancer } from './enhancers/project-limit.ts';
import { createSidebarBeamEnhancer } from './enhancers/sidebar-beam.ts';
import { createTaskbarBadgeEnhancer } from './enhancers/taskbar-badge.ts';
import { createTitleContextEnhancer } from './enhancers/title-context.ts';
import { createMotionController } from './motion.ts';
import { createClientStore } from './store.ts';
import { SETTINGS_CSS, SETTINGS_STYLE_NAME } from './ui/primitives-css.ts';

export const inject = ['slots'] as const;

const SECTION_ID = 'dsh-power-ui';

function mountScopedStyle(styleName: string, cssText: string): () => void {
  if (typeof document === 'undefined' || !document.head) {
    return () => {};
  }
  const selector = `style[data-dsh-pui-style="${styleName}"]`;
  const existing = document.head.querySelector<HTMLStyleElement>(selector);
  const styleEl = existing ?? document.createElement('style');
  styleEl.setAttribute('data-dsh-pui-style', styleName);
  styleEl.textContent = cssText;
  if (!existing) {
    document.head.appendChild(styleEl);
  }
  return () => {
    try {
      styleEl.remove();
    } catch {
      // Ignore DOM teardown errors.
    }
  };
}

export function apply(ctx: ClientContextLike): () => void {
  const disposables: Array<() => void> = [];

  try {
    const store = createClientStore(ctx);
    disposables.push(() => store.dispose());

    bindEffortSliderStore(store);
    disposables.push(() => bindEffortSliderStore(null));

    let effortReadyCtx: ClientContextLike | null = null;
    let disposeEffortSlider: (() => void) | null = null;

    const cleanupEffort = () => {
      if (disposeEffortSlider) {
        try {
          disposeEffortSlider();
        } catch {
          // Ignore effort-slider teardown errors.
        }
        disposeEffortSlider = null;
      }
    };

    const syncEffortSlider = () => {
      const { settings } = store.getSnapshot();
      if (settings.enabled) {
        // 样式表不再依赖 modelDirectories 就绪：设置页里的 EffortSliderDemo
        // 在没有远端服务的环境也必须完整有样式。
        try {
          effortSliderInternals.installStyles();
        } catch {
          // Ignore style-install errors (fail-open).
        }
      }
      if (settings.enabled && effortReadyCtx) {
        if (!disposeEffortSlider) {
          try {
            disposeEffortSlider = applyEffortSlider(effortReadyCtx, store);
          } catch (err) {
            try {
              console.warn('[dsh-power-ui] effort slider apply error (fail-open):', err);
            } catch {
              // Ignore console errors.
            }
          }
        }
      } else {
        cleanupEffort();
        if (!settings.enabled) {
          try {
            effortSliderInternals.uninstallStyles();
          } catch {
            // Ignore style teardown errors.
          }
        }
      }
    };

    if (typeof ctx.inject === 'function') {
      try {
        const offEffortInject = ctx.inject([...effortSliderInject], (subCtx) => {
          effortReadyCtx = subCtx;
          syncEffortSlider();
          return () => {
            effortReadyCtx = null;
            cleanupEffort();
          };
        });
        if (typeof offEffortInject === 'function') {
          disposables.push(offEffortInject);
        }
      } catch (err) {
        try {
          console.warn('[dsh-power-ui] effort slider inject error (fail-open):', err);
        } catch {
          // Ignore console errors.
        }
      }
    } else if (
      typeof (ctx as unknown as { modelDirectories?: { directoryFor?: unknown } }).modelDirectories
        ?.directoryFor === 'function'
    ) {
      effortReadyCtx = ctx;
      syncEffortSlider();
    }

    disposables.push(store.subscribe(syncEffortSlider));
    syncEffortSlider();
    disposables.push(() => {
      effortReadyCtx = null;
      cleanupEffort();
      try {
        effortSliderInternals.uninstallStyles();
      } catch {
        // Ignore style teardown errors.
      }
    });

    const bridge = createDshBridge(ctx);
    disposables.push(() => bridge.dispose());

    const motion = createMotionController();
    disposables.push(() => motion.dispose());

    const syncMotion = () => {
      const { settings } = store.getSnapshot();
      motion.sync(settings.enabled, settings.animationFps);
    };
    const offMotionSync = store.subscribe(syncMotion);
    disposables.push(offMotionSync);
    syncMotion();

    const removeStyle = mountScopedStyle(SETTINGS_STYLE_NAME, SETTINGS_CSS);
    disposables.push(removeStyle);

    const globalStyles = createGlobalStylesEnhancer({ store });
    disposables.push(() => globalStyles.dispose());

    const runningGroup = createRunningGroupEnhancer({ store, bridge });
    disposables.push(() => runningGroup.dispose());

    const sidebarBeam = createSidebarBeamEnhancer({ store, bridge });
    disposables.push(() => sidebarBeam.dispose());

    const titleContext = createTitleContextEnhancer({ store, bridge });
    disposables.push(() => titleContext.dispose());

    const projectLimit = createProjectLimitEnhancer({ store, bridge });
    disposables.push(() => projectLimit.dispose());

    const taskbarBadge = createTaskbarBadgeEnhancer({ store, bridge });
    disposables.push(() => taskbarBadge.dispose());

    const layoutOverrides = createLayoutOverridesEnhancer({ store, bridge });
    disposables.push(() => layoutOverrides.dispose());

    const composerGitBar = createComposerGitBarEnhancer({ store, bridge });
    disposables.push(() => composerGitBar.dispose());

    const composerPreviewFallback = createComposerPreviewFallback({ store, motion });
    disposables.push(() => composerPreviewFallback.dispose());

    function BoundSettingsSection(props: SettingsSectionOwnerProps) {
      return React.createElement(SettingsSection, { ...props, store });
    }

    function BoundSettingsIcon(props: SettingsSectionIconOwnerProps) {
      return React.createElement(SettingsIcon, props);
    }

    const ComposerOverlaySlot = createComposerOverlaySlotComponent({
      store,
      bridge,
      motion,
      onSlotPresenceChange: (mounted) => composerPreviewFallback.setSlotMounted(mounted),
    });

    function BoundComposerOverlay(props: SessionScopedSlotProps) {
      return React.createElement(ComposerOverlaySlot, props);
    }

    const ComposerDockProbe = createComposerDockProbeComponent({ bridge });

    function BoundComposerDockProbe(props: SessionScopedSlotProps) {
      return React.createElement(ComposerDockProbe, props);
    }

    const OverviewPinButton = createOverviewPinButtonComponent({ store });

    function BoundOverviewPinButton(props: HeaderActionSlotProps) {
      return React.createElement(OverviewPinButton, props);
    }

    const offSection = ctx.slots.inject('settings.section', () =>
      ctx.slots.register(
        {
          name: 'settings.section',
          id: SECTION_ID,
          order: 80,
          label: () => store.t('nav.label'),
        },
        BoundSettingsSection,
      ),
    );
    if (typeof offSection === 'function') {
      disposables.push(offSection);
    }

    const offIcon = ctx.slots.inject('settings.section.icon', () =>
      ctx.slots.register(
        {
          name: 'settings.section.icon',
          id: SECTION_ID,
        },
        BoundSettingsIcon,
      ),
    );
    if (typeof offIcon === 'function') {
      disposables.push(offIcon);
    }

    const offOverlay = ctx.slots.inject('conversation.input.overlay', () =>
      ctx.slots.register(
        {
          name: 'conversation.input.overlay',
          id: `${SECTION_ID}-composer-beam`,
          order: 10,
        },
        BoundComposerOverlay,
      ),
    );
    if (typeof offOverlay === 'function') {
      disposables.push(offOverlay);
    }

    const offDock = ctx.slots.inject('conversation.composer.dock', () =>
      ctx.slots.register(
        {
          name: 'conversation.composer.dock',
          id: `${SECTION_ID}-composer-probe`,
          order: 90,
        },
        BoundComposerDockProbe,
      ),
    );
    if (typeof offDock === 'function') {
      disposables.push(offDock);
    }

    const offOverviewPin = ctx.slots.inject('conversation.session.header.utilities', () =>
      ctx.slots.register(
        {
          name: 'conversation.session.header.utilities',
          id: `${SECTION_ID}-overview-pin`,
          order: 50,
        },
        BoundOverviewPinButton,
      ),
    );
    if (typeof offOverviewPin === 'function') {
      disposables.push(offOverviewPin);
    }
  } catch (err) {
    try {
      console.warn('[dsh-power-ui] client apply error (fail-open):', err);
    } catch {
      // Ignore console errors.
    }
  }

  return () => {
    for (let i = disposables.length - 1; i >= 0; i--) {
      try {
        disposables[i]?.();
      } catch {
        // Ignore disposer errors.
      }
    }
  };
}
