/**
 * Local DSH-aligned UI primitives (`zero @deepseek-ai/* runtime imports`).
 * Styled strictly with DSH `--dsw-*` tokens and `.dsh-pui-*` prefixes.
 */

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { getPaletteCssStops } from '../../shared/palettes.ts';
import type { ComposerBeamPalette, SidebarBeamStyle } from '../../shared/settings.ts';
import { renderPortal } from '../react-portal.ts';

export function SettingsPage({ children }: { children: React.ReactNode }) {
  return <div className="dsh-pui-settings">{children}</div>;
}

export function SectionGroup({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const headingId = useId();
  return (
    <section className="dsh-pui-group" aria-labelledby={headingId}>
      <div className="dsh-pui-group-head">
        <h3 id={headingId} className="dsh-pui-group-title">
          {title}
        </h3>
        {action}
      </div>
      <div className="dsh-pui-card">{children}</div>
    </section>
  );
}

export function SettingRow({
  title,
  description,
  control,
  children,
  testId,
}: {
  title: string;
  description?: string;
  control: React.ReactNode;
  children?: React.ReactNode;
  testId?: string;
}) {
  const titleId = useId();
  const descId = useId();
  return (
    <div className="dsh-pui-row-block" data-testid={testId}>
      <div className="dsh-pui-row">
        <div className="dsh-pui-row-text">
          <div id={titleId} className="dsh-pui-row-title">
            {title}
          </div>
          {description ? (
            <div id={descId} className="dsh-pui-row-desc">
              {description}
            </div>
          ) : null}
        </div>
        <div className="dsh-pui-row-control">
          {control}
        </div>
      </div>
      {children}
    </div>
  );
}

export function SubDrawer({ children, testId }: { children: React.ReactNode; testId?: string }) {
  return (
    <div className="dsh-pui-subdrawer" data-testid={testId}>
      {children}
    </div>
  );
}

export function SubToggleRow({
  title,
  description,
  checked,
  onChange,
  divided = false,
  testId,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  divided?: boolean;
  testId?: string;
}) {
  const titleId = useId();
  const descId = useId();
  return (
    <div
      className={divided ? 'dsh-pui-subrow dsh-pui-subrow-divided' : 'dsh-pui-subrow'}
      data-testid={testId}
    >
      <div className="dsh-pui-submeta">
        <div id={titleId} className="dsh-pui-subtitle">
          {title}
        </div>
        {description ? (
          <div id={descId} className="dsh-pui-subdesc">
            {description}
          </div>
        ) : null}
      </div>
      <Switch
        checked={checked}
        onChange={onChange}
        ariaLabelledBy={titleId}
        ariaDescribedBy={description ? descId : undefined}
      />
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  testId,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      className="dsh-pui-switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      disabled={disabled}
      data-testid={testId}
      onClick={() => onChange(!checked)}
    >
      <span className="dsh-pui-switch-thumb" aria-hidden="true" />
    </button>
  );
}

export function Button({
  children,
  variant = 'ghost',
  size = 'md',
  pressed,
  disabled = false,
  onClick,
  testId,
}: {
  children: React.ReactNode;
  variant?: 'primary' | 'ghost' | 'outline';
  size?: 'sm' | 'md';
  pressed?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  testId?: string;
}) {
  const classes = [
    'dsh-pui-btn',
    size === 'sm' ? 'dsh-pui-btn-sm' : '',
    `dsh-pui-btn-${variant}`,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type="button"
      className={classes}
      aria-pressed={pressed}
      disabled={disabled}
      data-testid={testId}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

export function SelectMenu<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  testId,
}: {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; minWidth: number }>({
    top: 0,
    left: 0,
    minWidth: 148,
  });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const minWidth = Math.max(148, Math.round(rect.width));
    const maxMenuHeight = Math.min(280, Math.max(120, window.innerHeight - 24));
    const estimatedHeight = Math.min(maxMenuHeight, options.length * 34 + 8);
    const openAbove = rect.bottom + 4 + estimatedHeight > window.innerHeight - 12 && rect.top - 4 - estimatedHeight >= 12;
    const top = openAbove
      ? Math.max(12, Math.round(rect.top - 4 - estimatedHeight))
      : Math.min(window.innerHeight - 12 - estimatedHeight, Math.round(rect.bottom + 4));
    const left = Math.max(12, Math.min(window.innerWidth - minWidth - 12, Math.round(rect.right - minWidth)));
    setCoords({ top, left, minWidth });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const selectedIndex = Math.max(
      0,
      options.findIndex((opt) => opt.value === value),
    );
    const focusTimer = window.setTimeout(() => {
      itemRefs.current[selectedIndex]?.focus();
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [open, options, updatePosition, value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onReposition = () => updatePosition();

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, updatePosition]);

  const handleItemKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      itemRefs.current[(index + 1) % options.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      itemRefs.current[(index - 1 + options.length) % options.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      itemRefs.current[options.length - 1]?.focus();
    }
  };

  const menuEl =
    open && typeof document !== 'undefined' && document.body
      ? renderPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={ariaLabel}
            className="dsh-pui-menu-surface"
            style={{ top: `${coords.top}px`, left: `${coords.left}px`, minWidth: `${coords.minWidth}px` }}
          >
            {options.map((opt, idx) => {
              const selected = opt.value === value;
              return (
                <button
                  key={String(opt.value)}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  className="dsh-pui-menu-item"
                  onKeyDown={(e) => handleItemKeyDown(e, idx)}
                  onClick={() => {
                    setOpen(false);
                    onChange(opt.value);
                    triggerRef.current?.focus();
                  }}
                >
                  <span>{opt.label}</span>
                  {selected ? (
                    <svg className="dsh-pui-menu-check" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : null}
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="dsh-pui-select"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid={testId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{selectedOption?.label ?? ''}</span>
        <svg className="dsh-pui-select-chevron" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M4.5 6.25L8 9.75L11.5 6.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {menuEl}
    </>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  testId,
}: {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
  testId?: string;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );
  const styleVars = {
    '--dsh-segment-count': String(Math.max(1, options.length)),
    '--dsh-segment-index': String(activeIndex),
  } as React.CSSProperties;

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | undefined;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % options.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + options.length) % options.length;
    if (nextIdx === undefined) return;
    event.preventDefault();
    const target = options[nextIdx];
    if (target) {
      onChange(target.value);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="dsh-pui-segmented"
      style={styleVars}
      data-testid={testId}
    >
      <div className="dsh-pui-segmented-indicator" aria-hidden="true" />
      {options.map((opt, idx) => (
        <button
          key={opt.value}
          ref={(el) => {
            tabRefs.current[idx] = el;
          }}
          type="button"
          role="tab"
          aria-selected={opt.value === value}
          className="dsh-pui-segmented-tab"
          onKeyDown={(e) => onTabKeyDown(e, idx)}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function SliderRow({
  label,
  value,
  displayValue,
  onChange,
  min = 25,
  max = 200,
  step = 5,
  testId,
}: {
  label: string;
  value: number;
  displayValue: string;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  testId?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(((value - min) / (max - min)) * 100)));
  return (
    <div className="dsh-pui-slider-row" data-testid={testId}>
      <span className="dsh-pui-slider-label">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        className="dsh-pui-range"
        aria-label={label}
        style={{
          background: `linear-gradient(to right, var(--dsw-alias-brand-primary) ${pct}%, var(--dsw-alias-border-l3) ${pct}%)`,
        }}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
      <span className="dsh-pui-slider-val">{displayValue}</span>
    </div>
  );
}

export interface PalettePillItem<T extends string> {
  value: T;
  label: string;
  swatch: string;
}

export function PalettePills<T extends string>({
  value,
  items,
  onChange,
  ariaLabel,
}: {
  value: T;
  items: readonly PalettePillItem<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="dsh-pui-pills" role="group" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          className="dsh-pui-pill"
          aria-pressed={item.value === value}
          onClick={() => onChange(item.value)}
        >
          <span className="dsh-pui-dot" style={{ background: item.swatch }} aria-hidden="true" />
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

export function BeamStagePreview({
  palette,
  style,
  speedPercent,
  sampleText,
  badgeText,
  state = 'active',
}: {
  palette: ComposerBeamPalette;
  style: SidebarBeamStyle;
  speedPercent: number;
  sampleText: string;
  badgeText: string;
  state?: 'active' | 'waiting';
}) {
  // Waiting-for-approval always uses the built-in amber palette (mirrors the
  // real sidebar `[data-dsh-pui-sb-state='waiting']` override).
  const stops =
    state === 'waiting'
      ? ['#D97706', '#F59E0B', '#FCD34D', '#FCD34D', '#F59E0B', '#D97706']
      : getPaletteCssStops(palette);
  const speedScale = Math.max(0.25, Math.min(2, speedPercent / 100));
  const styleVars: Record<string, string> = {
    '--dsh-pui-sb-speed': String(speedScale),
  };
  stops.forEach((stop, idx) => {
    styleVars[`--dsh-pui-stop-${idx}`] = stop;
  });

  return (
    <div className="dsh-pui-beam-stage" data-style={style}>
      <div
        className="dsh-pui-beam-sample"
        data-style={style}
        data-palette={palette}
        data-state={state}
        style={styleVars as React.CSSProperties}
      >
        <span className="dsh-pui-stage-layer" aria-hidden="true">
          <span className="dsh-pui-stage-glow">
            <span className="dsh-pui-stage-fade">
              <span className="dsh-pui-stage-slide">
                <span className="dsh-pui-stage-plume">
                  <span className="dsh-pui-stage-p1" />
                  <span className="dsh-pui-stage-p2" />
                  <span className="dsh-pui-stage-p3" />
                </span>
              </span>
            </span>
          </span>
          <span className="dsh-pui-stage-border">
            <span className="dsh-pui-stage-fade">
              <span className="dsh-pui-stage-slide">
                <span className="dsh-pui-stage-edge">
                  <span className="dsh-pui-stage-p1" />
                  <span className="dsh-pui-stage-p2" />
                  <span className="dsh-pui-stage-p3" />
                </span>
              </span>
            </span>
          </span>
        </span>
        <span className="dsh-pui-stage-sample-label">{sampleText}</span>
        <span className="dsh-pui-stage-sample-tag">{badgeText}</span>
      </div>
    </div>
  );
}

/**
 * Inline miniature of the working-composer bezel beam for the settings drawer.
 * It mirrors the live palette stops, speed multiplier and thickness scale with
 * a pure CSS conic-gradient (no WebGL context).
 */
export function ComposerStagePreview({
  palette,
  speedPercent,
  thicknessPercent,
}: {
  palette: ComposerBeamPalette;
  speedPercent: number;
  thicknessPercent: number;
}) {
  const stops = getPaletteCssStops(palette);
  const speedScale = Math.max(0.25, Math.min(2, speedPercent / 100));
  const thicknessScale = Math.max(0.25, Math.min(2, thicknessPercent / 100));
  const styleVars: Record<string, string> = {
    '--dsh-pui-cwp-speed': String(speedScale),
    '--dsh-pui-cwp-thickness': String(thicknessScale),
  };
  stops.forEach((stop, idx) => {
    styleVars[`--dsh-pui-stop-${idx}`] = stop;
  });

  return (
    <div
      className="dsh-pui-composer-stage"
      data-palette={palette}
      style={styleVars as React.CSSProperties}
      aria-hidden="true"
    >
      <div className="dsh-pui-composer-stage-inner">
        <span className="dsh-pui-composer-stage-line" />
        <span className="dsh-pui-composer-stage-line dsh-pui-composer-stage-line-short" />
        <span className="dsh-pui-composer-stage-send" />
        <span className="dsh-pui-composer-stage-beam" />
      </div>
    </div>
  );
}
