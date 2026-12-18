/**
 * Settings for the Codex effort slider, unified into `ClientStore` / `PowerUiSettings`
 * with full `en` / `zh-CN` localization and a live interactive demo preview.
 */

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  EFFORT_MOTION_OPTIONS,
  EFFORT_PARTICLE_SHAPES,
  EFFORT_REACHED_TICKS_OPTIONS,
  type EffortMotionMode,
  type EffortParticleShape,
  type EffortReachedTicks,
  type PowerUiSettings,
} from '../../shared/settings.ts';
import { effortSliderInternals } from '../effort-slider.ts';
import {
  DETENT_THIRD,
  clamp01,
  detentTargetIndex,
  indexFromPct,
  pctFromIndex,
  wheelStep,
  type WheelGestureState,
} from '../effort/math.ts';
import type { ClientStore } from '../store.ts';
import {
  Button,
  SectionGroup,
  Segmented,
  SettingRow,
  SubDrawer,
  Switch,
} from '../ui/Primitives.tsx';

type EffortPalette = { start: number[]; mid: number[]; end: number[] };

type EffortSliderMathApi = {
  PARTICLES: ReadonlyArray<{ y: number; phase: number }>;
  fillColorFor: (pct: number, palette: EffortPalette | null) => string;
  fillBackgroundFor: (pct: number, palette: EffortPalette | null) => string;
  valueColorFor: (
    pct: number,
    level: { id?: string; name?: string } | null,
    palette: EffortPalette | null,
  ) => string;
  knobOffsetOf: (pct: number) => string;
  energyFor: (pct: number) => number;
  speedFor: (pct: number) => number;
  starLayerOpacityFor: (pct: number) => number;
  starBrightnessFor: (index: number) => number;
  starDurationFor: (index: number) => number;
  starDelayFor: (index: number, duration: number) => number;
  starHash01: (index: number, salt: number) => number;
  pctFromIndex: (index: number, count: number) => number;
  indexFromPct: (pct: number, count: number) => number;
  detentTargetIndex: (pos: number, cur: number, count: number, third?: number) => number;
  DETENT_THIRD: number;
  wheelStep: (event: WheelEvent, gesture: Record<string, unknown>, now: number) => number;
  clamp01: (value: number) => number;
};

const effortApi = effortSliderInternals as unknown as EffortSliderMathApi;

function previewPalette(settings: PowerUiSettings): EffortPalette | null {
  if (
    !settings.effortCustomPalette &&
    settings.effortStartColor === '#4d93f8' &&
    settings.effortMidColor === '#9333ea' &&
    settings.effortEndColor === '#4c1d95'
  ) {
    return null;
  }
  const channels = (hex: string): number[] => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  return {
    start: channels(settings.effortStartColor),
    mid: channels(settings.effortMidColor),
    end: channels(settings.effortEndColor),
  };
}

function previewGlowChannels(pct: number, palette: EffortPalette | null): string {
  if (palette === null) return '168,85,247';
  const channels = effortApi.fillColorFor(pct, palette).match(/\d+/g);
  return channels && channels.length >= 3 ? channels.slice(0, 3).join(',') : '168,85,247';
}

function runElementAnimation(
  el: HTMLElement | null,
  keyframes: Keyframe[],
  duration: number,
): void {
  if (!el || typeof el.animate !== 'function') return;
  try {
    el.getAnimations?.().forEach((anim) => anim.cancel());
    el.animate(keyframes, { duration, easing: 'linear' });
  } catch {
    // Ignore environments without Web Animations API (e.g. jsdom).
  }
}

function triggerDemoMeteor(meteorEl: HTMLElement | null, turn: number): void {
  if (!meteorEl) return;
  meteorEl.style.top = `${30 + 40 * effortApi.starHash01(turn, 45)}%`;
  runElementAnimation(
    meteorEl,
    [
      { transform: 'translateX(0%)', opacity: 0 },
      { transform: 'translateX(-12%)', opacity: 1, offset: 0.12 },
      { transform: 'translateX(-85%)', opacity: 1, offset: 0.85 },
      { transform: 'translateX(-100%)', opacity: 0 },
    ],
    780,
  );
}

/**
 * Presentation-only preview reusing the real `.dsh-pui-ces-*` slider DOM, styles,
 * and exported pure math without touching host model directories.
 */
function EffortSliderDemo({
  settings,
  store,
}: {
  settings: PowerUiSettings;
  store: ClientStore;
}) {
  const t = store.t;
  const levelDefs = settings.effortShowOff
    ? [
        { id: 'off', name: t('effort.preview.levels.off') },
        { id: 'low', name: t('effort.preview.levels.low') },
        { id: 'medium', name: t('effort.preview.levels.medium') },
        { id: 'high', name: t('effort.preview.levels.high') },
      ]
    : [
        { id: 'low', name: t('effort.preview.levels.low') },
        { id: 'medium', name: t('effort.preview.levels.medium') },
        { id: 'high', name: t('effort.preview.levels.high') },
      ];
  const [rawIndex, setRawIndex] = useState(1);
  const index = Math.min(rawIndex, levelDefs.length - 1);
  const count = levelDefs.length;
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const wheelGestureRef = useRef<WheelGestureState>({});

  useEffect(() => {
    setRawIndex((prev) => Math.min(prev, Math.max(0, count - 1)));
  }, [count]);

  const indexAtClientX = (clientX: number): number => {
    const track = trackRef.current;
    if (!track || count < 2) return index;
    const rect = track.getBoundingClientRect();
    const usable = rect.width - 16;
    if (usable <= 0) return index;
    const pct = clamp01((clientX - rect.left - 8) / usable);
    const pos = pct * Math.max(1, count - 1);
    if (settings.effortMotion === 'fast') {
      return detentTargetIndex(pos, index, count, DETENT_THIRD);
    }
    return indexFromPct(pct, count);
  };

  const onDemoPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || count < 2) return;
    draggingRef.current = true;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Pointer capture is optional in jsdom.
    }
    setRawIndex(indexAtClientX(event.clientX));
  };

  const onDemoPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    setRawIndex(indexAtClientX(event.clientX));
  };

  const endDemoDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore unsupported pointer capture in jsdom.
    }
    setRawIndex(indexAtClientX(event.clientX));
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !settings.effortWheelTrack || count < 2) return;
    const onWheel = (event: WheelEvent): void => {
      const step = wheelStep(event, wheelGestureRef.current, Date.now());
      if (!step) return;
      setRawIndex((prev) => Math.max(0, Math.min(count - 1, Math.min(prev, count - 1) + step)));
    };
    track.addEventListener('wheel', onWheel, { passive: false });
    return () => track.removeEventListener('wheel', onWheel);
  }, [settings.effortWheelTrack, count]);

  const pct = pctFromIndex(index, count);
  const palette = previewPalette(settings);
  const energy = effortApi.energyFor(pct);
  const fillEdge = effortApi.knobOffsetOf(pct);
  const anchor = count > 1 ? pctFromIndex(1, count) : 0;
  const progress = anchor < 1 ? clamp01((pct - anchor) / (1 - anchor)) : pct;
  const glow = 0.45 + 0.55 * progress;
  const rate = Math.max(0.55, effortApi.speedFor(pct));
  const motion =
    settings.effortMotion === 'smooth'
      ? 'smooth'
      : settings.effortMotion === 'quick'
        ? 'concise'
        : 'full';
  const shape = settings.effortParticleShape;
  const valueColor = effortApi.valueColorFor(pct, levelDefs[index] ?? null, palette);

  const meteorRef = useRef<HTMLSpanElement | null>(null);
  const burstRef = useRef<HTMLSpanElement | null>(null);
  const meteorLapRef = useRef(0);
  const prevIndexRef = useRef(index);
  const prevBurstEnabledRef = useRef(settings.effortEffectBurst);

  useEffect(() => {
    if (settings.effortEffectMeteor && energy > 0) {
      meteorLapRef.current += 1;
      triggerDemoMeteor(meteorRef.current, meteorLapRef.current * effortApi.PARTICLES.length);
    }
  }, [settings.effortEffectMeteor, energy > 0]);

  useEffect(() => {
    const prevIdx = prevIndexRef.current;
    const prevEnabled = prevBurstEnabledRef.current;
    prevIndexRef.current = index;
    prevBurstEnabledRef.current = settings.effortEffectBurst;

    const reachedTop = count >= 2 && index === count - 1;
    const enteredTop = prevIdx !== index && reachedTop;
    const toggledOnAtTop = !prevEnabled && settings.effortEffectBurst && reachedTop;
    if (!settings.effortEffectBurst || (!enteredTop && !toggledOnAtTop)) return;

    const burstEl = burstRef.current;
    if (!burstEl) return;
    const sparks = burstEl.children;
    for (let i = 0; i < sparks.length; i++) {
      const y = (i - 2) * 5;
      const x = -42 + Math.abs(i - 2) * 12;
      runElementAnimation(
        sparks[i] as HTMLElement,
        [
          { transform: 'translate(0,0) scale(.55)', opacity: 0 },
          { transform: `translate(${x * 0.22}px,${y * 0.22}px) scale(1)`, opacity: 1, offset: 0.1 },
          { transform: `translate(${x * 0.76}px,${y * 0.76}px) scale(.88)`, opacity: 0.95, offset: 0.48 },
          { transform: `translate(${x}px,${y}px) scale(.38)`, opacity: 0 },
        ],
        520 - 16 * Math.abs(i - 2),
      );
    }
  }, [index, count, settings.effortEffectBurst]);

  const rootStyle = {
    '--dsh-pui-ces-energy': String(energy),
    '--dsh-pui-ces-glow': previewGlowChannels(pct, palette),
  } as React.CSSProperties;
  const visualsStyle = { '--dsh-pui-ces-fill-edge': fillEdge } as React.CSSProperties;
  const energyAttr = energy > 0 ? '1' : '0';
  const twinkleAttr = settings.effortEffectTwinkle ? '1' : '0';

  const starNodes = effortApi.PARTICLES.map((particle, i) => {
    const duration = effortApi.starDurationFor(i);
    const visibility = clamp01((progress - i / effortApi.PARTICLES.length) / 0.22);
    const brightness = effortApi.starBrightnessFor(i);
    const b = (brightness * glow).toFixed(3);
    return (
      <span
        key={i}
        className={i % 3 === 0 ? 'dsh-pui-ces-star dsh-pui-ces-glint' : 'dsh-pui-ces-star'}
        data-dsh-pui-ces-part="star"
        style={
          {
            top: `${particle.y}%`,
            animationDuration: `${(duration / rate).toFixed(3)}s`,
            animationDelay: `${(effortApi.starDelayFor(i, duration) / rate).toFixed(3)}s`,
            '--dsh-pui-ces-b': b,
            '--dsh-pui-ces-glint-period': `${(1.7 + 1.4 * effortApi.starHash01(i, 47)).toFixed(3)}s`,
            '--dsh-pui-ces-glint-delay': `${(-3 * effortApi.starHash01(i, 79)).toFixed(3)}s`,
          } as React.CSSProperties
        }
      >
        <span
          className="dsh-pui-ces-star__dot"
          data-dsh-pui-ces-part="particle"
          data-brightness={b}
          data-symbol={shape === 'glyph' ? settings.effortParticleGlyph : undefined}
          style={{ opacity: (visibility * (0.7 + 0.3 * brightness)).toFixed(3) }}
        />
      </span>
    );
  });

  const farStars = Array.from({ length: 8 }, (_, i) => {
    const duration = effortApi.starDurationFor(i);
    return (
      <span
        key={i}
        className="dsh-pui-ces-far-star"
        data-dsh-pui-ces-part="far-star"
        style={{
          top: `${8 + 83 * effortApi.starHash01(i, 113)}%`,
          animationDuration: `${duration}s`,
          animationDelay: `${effortApi.starDelayFor(i, duration)}s`,
        }}
      />
    );
  });

  return (
    <div
      className="dsh-pui-effort-demo"
      data-testid="dsh-pui-effort-demo"
      data-motion={motion}
      data-shape={shape}
      data-reached-ticks={settings.effortReachedTicks}
      data-energy={energyAttr}
      data-twinkle={twinkleAttr}
      style={rootStyle}
    >
      <div className="dsh-pui-effort-demo-head">
        <span className="dsh-pui-effort-demo-label">{t('effort.preview.label')}</span>
        <span
          className="dsh-pui-effort-demo-value"
          data-testid="dsh-pui-effort-demo-value"
          style={valueColor ? { color: valueColor } : undefined}
        >
          {levelDefs[index]?.name}
        </span>
      </div>
      <div className="dsh-pui-effort-demo-stage">
        <div
          className="dsh-pui-ces-slider-root"
          data-dsh-pui-ces-part="root"
          data-testid="dsh-pui-effort-demo-root"
          data-motion={motion}
          data-reached-ticks={settings.effortReachedTicks}
          data-shape={shape}
          data-energy={energyAttr}
          data-twinkle={twinkleAttr}
          data-busy="0"
          style={rootStyle}
        >
          <div
            className="dsh-pui-ces-track"
            data-dsh-pui-ces-part="track"
            ref={trackRef}
            role="slider"
            aria-label={t('effort.preview.aria')}
            aria-valuemin={0}
            aria-valuemax={Math.max(0, count - 1)}
            aria-valuenow={index}
            aria-valuetext={levelDefs[index]?.name}
            tabIndex={0}
            data-testid="dsh-pui-effort-demo-track"
            onPointerDown={onDemoPointerDown}
            onPointerMove={onDemoPointerMove}
            onPointerUp={endDemoDrag}
            onPointerCancel={endDemoDrag}
          >
            <div className="dsh-pui-ces-visuals" data-dsh-pui-ces-part="visuals" style={visualsStyle}>
              <div
                className="dsh-pui-ces-fill"
                data-dsh-pui-ces-part="fill"
                style={{ backgroundImage: effortApi.fillBackgroundFor(pct, palette) }}
              />
              <div
                className="dsh-pui-ces-energy"
                data-dsh-pui-ces-part="energy"
                style={
                  palette
                    ? {
                        backgroundImage: `linear-gradient(90deg,${settings.effortStartColor},${settings.effortMidColor},${settings.effortEndColor})`,
                      }
                    : undefined
                }
              >
                <div className="dsh-pui-ces-energy__sweep" data-dsh-pui-ces-part="sweep" />
              </div>
              <div
                className="dsh-pui-ces-stars"
                data-dsh-pui-ces-part="stars"
                style={{ opacity: effortApi.starLayerOpacityFor(pct).toFixed(3) }}
                onAnimationIteration={() => {
                  if (!settings.effortEffectMeteor || energy <= 0) return;
                  meteorLapRef.current += 1;
                  if (meteorLapRef.current % 3 === 1) {
                    triggerDemoMeteor(meteorRef.current, meteorLapRef.current);
                  }
                }}
              >
                <span className="dsh-pui-ces-effects" data-dsh-pui-ces-part="effects" aria-hidden="true">
                  {settings.effortEffectDepth ? (
                    <span className="dsh-pui-ces-far-field" data-dsh-pui-ces-part="far-field">
                      {farStars}
                    </span>
                  ) : null}
                  {settings.effortEffectMeteor ? (
                    <span ref={meteorRef} className="dsh-pui-ces-meteor" data-dsh-pui-ces-part="meteor" />
                  ) : null}
                </span>
                {starNodes}
              </div>
            </div>
            {levelDefs.map((level, tickIndex) => (
              <span
                key={level.id}
                className="dsh-pui-ces-tick"
                data-dsh-pui-ces-part="tick"
                data-on={tickIndex <= index ? '1' : '0'}
                style={{ left: effortApi.knobOffsetOf(pctFromIndex(tickIndex, count)) }}
              />
            ))}
            <span
              className="dsh-pui-ces-burst-plane"
              data-dsh-pui-ces-part="burst-plane"
              aria-hidden="true"
              style={{ '--dsh-pui-ces-live-knob': fillEdge } as React.CSSProperties}
            >
              {settings.effortEffectBurst ? (
                <span ref={burstRef} className="dsh-pui-ces-burst" data-dsh-pui-ces-part="burst">
                  {Array.from({ length: 5 }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
              ) : null}
            </span>
            <div
              className="dsh-pui-ces-knob-motion"
              data-dsh-pui-ces-part="knob-motion"
              style={{ transform: `translateX(${pct * 100}%)` }}
            >
              <div className="dsh-pui-ces-knob" data-dsh-pui-ces-part="knob" />
            </div>
          </div>
        </div>
        <input
          type="range"
          className="dsh-pui-effort-demo-range"
          aria-label={t('effort.preview.aria')}
          aria-valuetext={levelDefs[index]?.name}
          min={0}
          max={Math.max(0, count - 1)}
          step={1}
          value={index}
          data-testid="dsh-pui-effort-demo-range"
          onChange={(event) => setRawIndex(Number(event.target.value))}
        />
      </div>
    </div>
  );
}

export function EffortSliderSettings({ store }: { store: ClientStore }) {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const { settings } = snapshot;
  const t = store.t;

  const [glyphDraft, setGlyphDraft] = useState(settings.effortParticleGlyph);
  useEffect(() => {
    setGlyphDraft(settings.effortParticleGlyph);
  }, [settings.effortParticleGlyph]);

  const motionOptions = EFFORT_MOTION_OPTIONS.map((value) => ({
    value,
    label: t(`effort.motion.${value}`),
  }));
  const tickOptions = EFFORT_REACHED_TICKS_OPTIONS.map((value) => ({
    value,
    label: t(`effort.reachedTicks.${value}`),
  }));
  const shapeOptions = EFFORT_PARTICLE_SHAPES.map((value) => ({
    value,
    label: t(`effort.particleShape.${value}`),
  }));

  const updateColor = (key: 'effortStartColor' | 'effortMidColor' | 'effortEndColor', value: string) => {
    void store.update({
      [key]: value,
      effortCustomPalette: true,
    });
  };

  return (
    <SectionGroup
      title={t('effort.group')}
      action={
        <Button
          variant="ghost"
          size="sm"
          testId="dsh-pui-effort-reset-all"
          onClick={() => void store.resetGroup('effort')}
        >
          {t('effort.resetDefaults')}
        </Button>
      }
    >
      <div className="dsh-pui-effort-settings">
        <div className="dsh-pui-effort-settings-note" data-testid="dsh-pui-effort-settings">
          {t('effort.note')}
        </div>

        <SettingRow
          title={t('effort.motion.title')}
          description={t('effort.motion.desc')}
          testId="dsh-pui-effort-row-motion"
          control={
            <Segmented<EffortMotionMode>
              value={settings.effortMotion}
              options={motionOptions}
              ariaLabel={t('effort.motion.title')}
              testId="dsh-pui-effort-motion"
              onChange={(effortMotion) => void store.update({ effortMotion })}
            />
          }
        />

        <div className="dsh-pui-effort-subtitle">{t('effort.section.behavior')}</div>

        <SettingRow
          title={t('effort.carryEffort.title')}
          description={t('effort.carryEffort.desc')}
          testId="dsh-pui-effort-row-carryEffort"
          control={
            <Switch
              checked={settings.effortCarryEffort}
              ariaLabel={t('effort.carryEffort.title')}
              testId="dsh-pui-effort-carryEffort"
              onChange={(effortCarryEffort) => void store.update({ effortCarryEffort })}
            />
          }
        />

        <SettingRow
          title={t('effort.showOff.title')}
          description={t('effort.showOff.desc')}
          testId="dsh-pui-effort-row-showOff"
          control={
            <Switch
              checked={settings.effortShowOff}
              ariaLabel={t('effort.showOff.title')}
              testId="dsh-pui-effort-showOff"
              onChange={(effortShowOff) => void store.update({ effortShowOff })}
            />
          }
        />

        <SettingRow
          title={t('effort.wheelTrack.title')}
          description={t('effort.wheelTrack.desc')}
          testId="dsh-pui-effort-row-wheelTrack"
          control={
            <Switch
              checked={settings.effortWheelTrack}
              ariaLabel={t('effort.wheelTrack.title')}
              testId="dsh-pui-effort-wheelTrack"
              onChange={(effortWheelTrack) => void store.update({ effortWheelTrack })}
            />
          }
        />

        <div className="dsh-pui-effort-subtitle">{t('effort.section.appearance')}</div>

        <SettingRow
          title={t('effort.reachedTicks.title')}
          description={t('effort.reachedTicks.desc')}
          testId="dsh-pui-effort-row-reachedTicks"
          control={
            <Segmented<EffortReachedTicks>
              value={settings.effortReachedTicks}
              options={tickOptions}
              ariaLabel={t('effort.reachedTicks.title')}
              testId="dsh-pui-effort-reachedTicks"
              onChange={(effortReachedTicks) => void store.update({ effortReachedTicks })}
            />
          }
        />

        <SettingRow
          title={t('effort.composerBar.title')}
          description={t('effort.composerBar.desc')}
          testId="dsh-pui-effort-row-composerBar"
          control={
            <Switch
              checked={settings.effortComposerBar}
              ariaLabel={t('effort.composerBar.title')}
              testId="dsh-pui-effort-composerBar"
              onChange={(effortComposerBar) => void store.update({ effortComposerBar })}
            />
          }
        />

        <SubDrawer testId="dsh-pui-effort-appearance">
          <SettingRow
            title={t('effort.startColor.title')}
            description={t('effort.startColor.desc')}
            testId="dsh-pui-effort-row-startColor"
            control={
              <span className="dsh-pui-effort-color-wrap">
                <input
                  className="dsh-pui-effort-color"
                  type="color"
                  aria-label={t('effort.startColor.title')}
                  data-testid="dsh-pui-effort-startColor"
                  value={settings.effortStartColor}
                  onChange={(event) => updateColor('effortStartColor', event.target.value)}
                />
                <span className="dsh-pui-effort-hex">{settings.effortStartColor}</span>
              </span>
            }
          />

          <SettingRow
            title={t('effort.midColor.title')}
            description={t('effort.midColor.desc')}
            testId="dsh-pui-effort-row-midColor"
            control={
              <span className="dsh-pui-effort-color-wrap">
                <input
                  className="dsh-pui-effort-color"
                  type="color"
                  aria-label={t('effort.midColor.title')}
                  data-testid="dsh-pui-effort-midColor"
                  value={settings.effortMidColor}
                  onChange={(event) => updateColor('effortMidColor', event.target.value)}
                />
                <span className="dsh-pui-effort-hex">{settings.effortMidColor}</span>
              </span>
            }
          />

          <SettingRow
            title={t('effort.endColor.title')}
            description={t('effort.endColor.desc')}
            testId="dsh-pui-effort-row-endColor"
            control={
              <span className="dsh-pui-effort-color-wrap">
                <input
                  className="dsh-pui-effort-color"
                  type="color"
                  aria-label={t('effort.endColor.title')}
                  data-testid="dsh-pui-effort-endColor"
                  value={settings.effortEndColor}
                  onChange={(event) => updateColor('effortEndColor', event.target.value)}
                />
                <span className="dsh-pui-effort-hex">{settings.effortEndColor}</span>
              </span>
            }
          />

          <SettingRow
            title={t('effort.particleShape.title')}
            description={t('effort.particleShape.desc')}
            testId="dsh-pui-effort-row-particleShape"
            control={
              <Segmented<EffortParticleShape>
                value={settings.effortParticleShape}
                options={shapeOptions}
                ariaLabel={t('effort.particleShape.title')}
                testId="dsh-pui-effort-particleShape"
                onChange={(effortParticleShape) => void store.update({ effortParticleShape })}
              />
            }
          />

          {settings.effortParticleShape === 'glyph' ? (
            <SettingRow
              title={t('effort.particleGlyph.title')}
              description={t('effort.particleGlyph.desc')}
              testId="dsh-pui-effort-row-particleGlyph"
              control={
                <input
                  className="dsh-pui-effort-glyph"
                  type="text"
                  maxLength={32}
                  aria-label={t('effort.particleGlyph.title')}
                  data-testid="dsh-pui-effort-particleGlyph"
                  value={glyphDraft}
                  onChange={(event) => {
                    const next = event.target.value;
                    setGlyphDraft(next);
                    if (next.trim()) {
                      void store.update({ effortParticleGlyph: next });
                    }
                  }}
                  onBlur={() => {
                    if (!glyphDraft.trim()) {
                      setGlyphDraft(settings.effortParticleGlyph);
                    }
                  }}
                />
              }
            />
          ) : null}

          <div className="dsh-pui-effort-actions">
            <Button
              variant="ghost"
              size="sm"
              testId="dsh-pui-effort-reset-appearance"
              onClick={() => void store.resetGroup('effortAppearance')}
            >
              {t('effort.resetAppearance')}
            </Button>
          </div>
        </SubDrawer>

        <div className="dsh-pui-effort-subtitle">{t('effort.section.effects')}</div>

        <SettingRow
          title={t('effort.effectMeteor.title')}
          description={t('effort.effectMeteor.desc')}
          testId="dsh-pui-effort-row-effectMeteor"
          control={
            <Switch
              checked={settings.effortEffectMeteor}
              ariaLabel={t('effort.effectMeteor.title')}
              testId="dsh-pui-effort-effectMeteor"
              onChange={(effortEffectMeteor) => void store.update({ effortEffectMeteor })}
            />
          }
        />

        <SettingRow
          title={t('effort.effectDepth.title')}
          description={t('effort.effectDepth.desc')}
          testId="dsh-pui-effort-row-effectDepth"
          control={
            <Switch
              checked={settings.effortEffectDepth}
              ariaLabel={t('effort.effectDepth.title')}
              testId="dsh-pui-effort-effectDepth"
              onChange={(effortEffectDepth) => void store.update({ effortEffectDepth })}
            />
          }
        />

        <SettingRow
          title={t('effort.effectTwinkle.title')}
          description={t('effort.effectTwinkle.desc')}
          testId="dsh-pui-effort-row-effectTwinkle"
          control={
            <Switch
              checked={settings.effortEffectTwinkle}
              ariaLabel={t('effort.effectTwinkle.title')}
              testId="dsh-pui-effort-effectTwinkle"
              onChange={(effortEffectTwinkle) => void store.update({ effortEffectTwinkle })}
            />
          }
        />

        <SettingRow
          title={t('effort.effectBurst.title')}
          description={t('effort.effectBurst.desc')}
          testId="dsh-pui-effort-row-effectBurst"
          control={
            <Switch
              checked={settings.effortEffectBurst}
              ariaLabel={t('effort.effectBurst.title')}
              testId="dsh-pui-effort-effectBurst"
              onChange={(effortEffectBurst) => void store.update({ effortEffectBurst })}
            />
          }
        />

        <div className="dsh-pui-effort-preview" data-testid="dsh-pui-effort-preview">
          <div className="dsh-pui-effort-preview-title">{t('effort.preview.title')}</div>
          <div className="dsh-pui-effort-preview-caption">{t('effort.preview.caption')}</div>
          <EffortSliderDemo settings={settings} store={store} />
        </div>
      </div>
    </SectionGroup>
  );
}
