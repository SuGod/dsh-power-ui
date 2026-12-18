/**
 * Cross-platform frame-rate controller (`15 / 24 / 30 / 45 / 60 / 0 fps`).
 * Throttles plugin-owned `dsh-pui-*` CSS animations and WebGL frame callbacks,
 * suspends automatically while `document.hidden === true`, and restores animations cleanly on dispose.
 */

import { ANIMATION_FPS_OPTIONS, type AnimationFps } from '../shared/settings.ts';

export { ANIMATION_FPS_OPTIONS };

const FRAME_REQUEST_LEAD_MS = 4;
const PLUGIN_ANIMATION_PREFIX = 'dsh-pui-';

interface AnimationTimingState {
  lastFrame: number;
  rate: number;
}

export interface MotionController {
  readonly active: boolean;
  readonly fpsOptions: readonly AnimationFps[];
  sync(enabled: boolean, fps?: AnimationFps): void;
  requestFrame(callback: (now: number) => void): () => void;
  dispose(): void;
}

function isManagedPluginAnimation(animation: Animation): boolean {
  const animName = (animation as Animation & { animationName?: string }).animationName ?? '';
  if (!animName.startsWith(PLUGIN_ANIMATION_PREFIX)) return false;
  try {
    const timing = animation.effect?.getTiming?.();
    if (!timing || timing.iterations !== Infinity) return false;
  } catch {
    return false;
  }
  return (
    typeof animation.currentTime === 'number' &&
    Number.isFinite(animation.currentTime) &&
    Number.isFinite(animation.playbackRate) &&
    animation.playbackRate > 0
  );
}

export function createMotionController(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
  win: Window | typeof globalThis | undefined = typeof window !== 'undefined' ? window : globalThis,
): MotionController {
  const animations = new Map<Animation, AnimationTimingState>();
  const frameCallbacks = new Set<(now: number) => void>();

  let active = false;
  let frameInterval = 0;
  let frameId: ReturnType<typeof requestAnimationFrame> | null = null;
  let wakeTimer: ReturnType<typeof setTimeout> | null = null;
  let nextFrameAt: number | null = null;
  let disposed = false;

  const nowMs = (): number => {
    try {
      return win?.performance?.now?.() ?? Date.now();
    } catch {
      return Date.now();
    }
  };

  const raf = (cb: (now: number) => void): ReturnType<typeof requestAnimationFrame> | null => {
    const fn = (win as Window | undefined)?.requestAnimationFrame ?? globalThis.requestAnimationFrame;
    if (typeof fn !== 'function') return null;
    return fn.call(win ?? globalThis, cb);
  };

  const cancelRaf = (id: ReturnType<typeof requestAnimationFrame>): void => {
    const fn = (win as Window | undefined)?.cancelAnimationFrame ?? globalThis.cancelAnimationFrame;
    if (typeof fn === 'function') fn.call(win ?? globalThis, id);
  };

  function cancelFrame(): void {
    if (wakeTimer !== null) {
      clearTimeout(wakeTimer);
      wakeTimer = null;
    }
    if (frameId !== null) {
      cancelRaf(frameId);
      frameId = null;
    }
    nextFrameAt = null;
  }

  function scheduleFrame(): void {
    if (disposed || frameId !== null || wakeTimer !== null) return;
    if (doc?.hidden) return;
    if (!animations.size && !frameCallbacks.size) return;

    const remaining = active && nextFrameAt !== null ? nextFrameAt - nowMs() : 0;
    if (remaining > FRAME_REQUEST_LEAD_MS) {
      // Pre-wake ahead of the deadline so an exact timer never misses vsync and halves 60Hz.
      wakeTimer = setTimeout(() => {
        wakeTimer = null;
        scheduleFrame();
      }, Math.ceil(remaining - FRAME_REQUEST_LEAD_MS));
    } else {
      const id = raf(onFrame);
      if (id !== null) {
        frameId = id;
      } else {
        wakeTimer = setTimeout(() => {
          wakeTimer = null;
          onFrame(nowMs());
        }, active && frameInterval > 0 ? Math.max(1, Math.round(frameInterval)) : 16);
      }
    }
  }

  function onFrame(now: number): void {
    frameId = null;
    if (disposed || doc?.hidden) {
      nextFrameAt = null;
      return;
    }
    if (active && nextFrameAt !== null && now + 0.5 < nextFrameAt) {
      scheduleFrame();
      return;
    }
    nextFrameAt =
      !active || nextFrameAt === null || now - nextFrameAt >= frameInterval
        ? now + frameInterval
        : nextFrameAt + frameInterval;

    // Read state before mutating clocks to prevent forced style recalculation per animation.
    const ready: Array<[Animation, AnimationTimingState]> = [];
    for (const [animation, timing] of animations) {
      const target = (animation.effect as KeyframeEffect | null)?.target;
      const playState = animation.playState;
      if (!target || !target.isConnected || playState === 'idle') {
        animations.delete(animation);
      } else if (!animation.pending) {
        if (playState === 'paused') {
          // CSS can pause a managed animation independently (`data-energy='0'`
          // sets animation-play-state: paused). Our own pause() also leaves
          // playState === 'paused', so consult the computed style to tell.
          let cssPaused = false;
          try {
            cssPaused = doc?.defaultView?.getComputedStyle?.(target).animationPlayState === 'paused';
          } catch {
            // Environments without a layout engine cannot report computed styles.
          }
          if (!cssPaused) ready.push([animation, timing]);
        } else if (playState === 'running') {
          animation.pause();
        }
      }
    }
    for (const [animation, timing] of ready) {
      try {
        // setStarRate() mutates playbackRate while we own the clock, so read
        // the live value every frame instead of trusting the rate cached at track().
        const liveRate = Number(animation.playbackRate);
        if (Number.isFinite(liveRate) && liveRate >= 0) timing.rate = liveRate;
        const delta = Math.max(0, now - timing.lastFrame);
        timing.lastFrame = now;
        animation.currentTime = Number(animation.currentTime) + delta * timing.rate;
      } catch {
        animations.delete(animation);
      }
    }

    const callbacks = [...frameCallbacks];
    for (const cb of callbacks) {
      if (frameCallbacks.delete(cb)) {
        try {
          cb(now);
        } catch {
          // Isolate callback errors from the shared frame scheduler.
        }
      }
    }
    if (!animations.size && !frameCallbacks.size) {
      nextFrameAt = null;
    }
    scheduleFrame();
  }

  function track(animation: Animation): void {
    if (!active || animations.has(animation) || animation.playState !== 'running') return;
    if (!isManagedPluginAnimation(animation)) return;
    const playbackRate = animation.playbackRate;
    try {
      animation.pause();
    } catch {
      return;
    }
    animations.set(animation, {
      lastFrame: nowMs(),
      rate: playbackRate,
    });
    scheduleFrame();
  }

  function onAnimationStart(event: Event): void {
    const animEvent = event as AnimationEvent;
    if (!animEvent.animationName?.startsWith(PLUGIN_ANIMATION_PREFIX)) return;
    const target = event.target as Element | null;
    target?.getAnimations?.().forEach(track);
  }

  function onVisibilityChange(): void {
    if (doc?.hidden) {
      cancelFrame();
    } else {
      const now = nowMs();
      for (const timing of animations.values()) timing.lastFrame = now;
      scheduleFrame();
    }
  }

  function sync(enabled: boolean, fps: AnimationFps = 0): void {
    if (disposed) return;
    const rate = ANIMATION_FPS_OPTIONS.includes(fps) ? fps : 0;
    const interval = rate > 0 ? 1000 / rate : null;
    const shouldRun = Boolean(enabled && interval !== null);

    if (shouldRun === active) {
      if (active && interval !== null && frameInterval !== interval) {
        frameInterval = interval;
        cancelFrame();
        scheduleFrame();
      }
      return;
    }

    if (shouldRun && interval !== null) {
      frameInterval = interval;
    }
    active = shouldRun;

    if (active) {
      doc?.addEventListener?.('animationstart', onAnimationStart, true);
      doc?.addEventListener?.('visibilitychange', onVisibilityChange);
      if (typeof doc?.getAnimations === 'function') {
        try {
          doc.getAnimations().forEach(track);
        } catch {
          // Ignore environments with partial Web Animations support.
        }
      }
      scheduleFrame();
    } else {
      doc?.removeEventListener?.('animationstart', onAnimationStart, true);
      doc?.removeEventListener?.('visibilitychange', onVisibilityChange);
      for (const animation of animations.keys()) {
        try {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          if (target?.isConnected && animation.playState === 'paused') {
            animation.play();
          }
        } catch {
          // Ignore detached animation elements.
        }
      }
      animations.clear();
      cancelFrame();
      scheduleFrame();
    }
  }

  return {
    get active() {
      return active;
    },
    fpsOptions: ANIMATION_FPS_OPTIONS,
    sync,
    requestFrame(callback: (now: number) => void): () => void {
      if (disposed) return () => {};
      frameCallbacks.add(callback);
      scheduleFrame();
      return () => {
        frameCallbacks.delete(callback);
        if (!animations.size && !frameCallbacks.size) {
          cancelFrame();
        }
      };
    },
    dispose(): void {
      if (disposed) return;
      frameCallbacks.clear();
      sync(false);
      cancelFrame();
      disposed = true;
    },
  };
}
