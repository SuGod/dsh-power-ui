/**
 * WebGL SDF Composer Beam (`BEAM_VERT_SRC` / `BEAM_FRAG_SRC`) + SVG dash fallback
 * + slot component for `conversation.input.overlay` & idle preview fallback for `[data-composer-card]`.
 */

import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { mountReactRoot, type ReactRootLike } from '../react-portal.ts';
import {
  BEAM_PALETTE_GL,
  buildAccentGlPalette,
  type GlColorStop,
} from '../../shared/palettes.ts';
import {
  CIRCLE_CORNER_EXPONENT,
  buildSuperellipseRectPath,
  cornerExponentFromCssValue,
  readCornerShapeValue,
} from '../../shared/corner-shape.ts';
import type { ComposerBeamPalette } from '../../shared/settings.ts';
import type { DshBridge } from '../bridge.ts';
import type { SessionScopedSlotProps } from '../dsh-contracts.d.ts';
import { subscribeDomObserver } from '../dom-observer-hub.ts';
import type { MotionController } from '../motion.ts';
import type { ClientStore } from '../store.ts';

export const BEAM_VERT_SRC = 'attribute vec2 a_pos;void main(){gl_Position=vec4(a_pos,0.0,1.0);}';

export const BEAM_FRAG_SRC = `
  precision highp float;
  const float PI = 3.14159265359;
  uniform vec2 u_res;
  uniform float u_dpr;
  uniform vec2 u_size;
  uniform float u_pad;
  uniform float u_radius;
  uniform float u_corner;
  uniform float u_phase;
  uniform float u_arc;
  uniform float u_glow;
  uniform float u_thickness;
  uniform float u_intensity;
  uniform float u_fade;
  uniform float u_dark;
  uniform vec4 u_colors[8];
  uniform int u_count;

  // DSH applies corner-shape: superellipse(1.5) globally, i.e. the border
  // corner follows |u|^k + |v|^k = 1 with k = 2^1.5 (not a circular arc).
  // k = 2 keeps the classic rounded-box SDF; other values use a Newton
  // projection onto the superellipse for an accurate signed distance.
  float sdRoundedBox(vec2 p, vec2 hs, float r, float k) {
    vec2 q = abs(p);
    vec2 c = q - (hs - r);
    if (abs(k - 2.0) < 0.001) {
      return length(max(c, vec2(0.0))) + min(max(c.x, c.y), 0.0) - r;
    }
    if (c.x <= 0.0 || c.y <= 0.0) return max(q.x - hs.x, q.y - hs.y);
    vec2 u = c / max(r, 0.001);
    float f0 = pow(u.x, k) + pow(u.y, k) - 1.0;
    if (f0 < -0.5) return -r;
    vec2 qq = u;
    for (int i = 0; i < 3; i++) {
      float f = pow(qq.x, k) + pow(qq.y, k) - 1.0;
      vec2 g = k * vec2(pow(qq.x, k - 1.0), pow(qq.y, k - 1.0));
      float g2 = dot(g, g);
      if (g2 < 0.000000001) break;
      qq -= g * (f / g2);
    }
    float d = length(qq - u) * r;
    return f0 >= 0.0 ? d : -d;
  }

  float perimeterParam(vec2 p, vec2 hs, float r, float k) {
    vec2 ih = max(hs - r, vec2(0.0));
    float q = PI * r * 0.5;
    float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
    float baseBL = ih.y + q + 2.0 * ih.x;
    float baseL = baseBL + q;
    float baseTL = baseL + 2.0 * ih.y;
    float baseTR = baseTL + q + 2.0 * ih.x;
    vec2 ap = abs(p);
    float s;
    if (ap.x > ih.x && ap.y > ih.y) {
      vec2 v = ap - ih;
      // Superellipse parametrization: u = cos(a)^(2/k), v = sin(a)^(2/k).
      float ang = atan(pow(v.y, k * 0.5), pow(v.x, k * 0.5));
      if (p.x >= 0.0 && p.y >= 0.0) s = ih.y + r * ang;
      else if (p.x < 0.0 && p.y >= 0.0) s = baseBL + r * (PI * 0.5 - ang);
      else if (p.x < 0.0) s = baseTL + r * ang;
      else s = baseTR + r * (PI * 0.5 - ang);
    } else if ((hs.x - ap.x) < (hs.y - ap.y)) {
      if (p.x >= 0.0) s = p.y >= 0.0 ? p.y : L + p.y;
      else s = baseL + (ih.y - p.y);
    } else {
      if (p.y >= 0.0) s = ih.y + q + (ih.x - p.x);
      else s = baseTL + q + (p.x + ih.x);
    }
    return fract(s / max(L, 0.001));
  }

  vec4 getColor(int idx) {
    if (idx <= 0) return u_colors[0];
    if (idx == 1) return u_colors[1];
    if (idx == 2) return u_colors[2];
    if (idx == 3) return u_colors[3];
    if (idx == 4) return u_colors[4];
    if (idx == 5) return u_colors[5];
    if (idx == 6) return u_colors[6];
    return u_colors[7];
  }

  vec4 samplePalette(float t) {
    if (u_count <= 1) return u_colors[0];
    float x = clamp(t, 0.0, 1.0) * float(u_count - 1);
    int i = int(floor(x));
    if (i > u_count - 2) i = u_count - 2;
    float f = x - float(i);
    return mix(getColor(i), getColor(i + 1), f);
  }

  vec2 superellipseDir(float a, float k) {
    float c = cos(a);
    float s = sin(a);
    return vec2(sign(c) * pow(abs(c), 2.0 / k), sign(s) * pow(abs(s), 2.0 / k));
  }

  vec2 boundaryPoint(float s, vec2 hs, float r, float k) {
    vec2 ih = max(hs - r, vec2(0.0));
    float q = PI * r * 0.5;
    float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
    float rr = max(r, 0.001);
    s = s - L * floor(s / max(L, 0.001));
    float l = ih.y;
    if (s < l) return vec2(hs.x, s); s -= l;
    l = q; if (s < l) { float a = s / rr; return vec2(ih.x, ih.y) + r * superellipseDir(a, k); } s -= l;
    l = 2.0 * ih.x; if (s < l) return vec2(ih.x - s, hs.y); s -= l;
    l = q; if (s < l) { float a = PI * 0.5 + s / rr; return vec2(-ih.x, ih.y) + r * superellipseDir(a, k); } s -= l;
    l = 2.0 * ih.y; if (s < l) return vec2(-hs.x, ih.y - s); s -= l;
    l = q; if (s < l) { float a = PI + s / rr; return vec2(-ih.x, -ih.y) + r * superellipseDir(a, k); } s -= l;
    l = 2.0 * ih.x; if (s < l) return vec2(-ih.x + s, -hs.y); s -= l;
    l = q; if (s < l) { float a = PI * 1.5 + s / rr; return vec2(ih.x, -ih.y) + r * superellipseDir(a, k); } s -= l;
    return vec2(hs.x, -ih.y + s);
  }

  vec4 orbitGlowBlobs(vec2 p, float absSd, vec2 hs, float r, float k, float sigmaBase) {
    vec2 ih = max(hs - r, vec2(0.0));
    float q = PI * r * 0.5;
    float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
    float delta = u_arc * L / 48.0;
    float sigmaN = max(sigmaBase, 0.5);
    float sigmaT = max(sigmaN, 0.72 * delta);
    if (absSd > 3.0 * sigmaN) return vec4(0.0);
    float inv2t2 = 0.5 / (sigmaT * sigmaT);
    float inv2n2 = 0.5 / (sigmaN * sigmaN);
    float norm = delta / (sigmaT * 2.50663);
    float start = 1.0 - u_arc;
    vec4 acc = vec4(0.0);
    float dn2 = absSd * absSd;
    for (int j = 0; j < 48; j++) {
      float t = (float(j) + 0.5) / 48.0;
      float sp = fract(start + t * u_arc + u_phase);
      vec2 pt = boundaryPoint(sp * L, hs, r, k);
      vec2 dv = p - pt;
      float d2 = dot(dv, dv);
      float dt2 = max(0.0, d2 - dn2);
      float g = exp(-(dt2 * inv2t2 + dn2 * inv2n2));
      if (g < 0.003) continue;
      float bell = pow(sin(PI * t), 1.6);
      vec4 c4 = samplePalette(t);
      float v = g * norm * bell * clamp(c4.a, 0.0, 1.0);
      acc += vec4(c4.rgb * v, v);
    }
    return acc;
  }

  void main() {
    if (u_fade <= 0.001) { gl_FragColor = vec4(0.0); return; }
    vec2 pos = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
    vec2 hs = u_size * 0.5;
    float r = min(u_radius, min(hs.x, hs.y));
    vec2 p = pos - (vec2(u_pad) + hs);
    float thickness = clamp(u_thickness, 0.25, 2.0);
    float sd = sdRoundedBox(p, hs, r, u_corner);
    if (sd > u_pad) { gl_FragColor = vec4(0.0); return; }
    if (sd < -max(3.0 * u_glow * 0.72, 3.0)) { gl_FragColor = vec4(0.0); return; }
    float distIn = max(0.0, -sd);
    float outsideFade = min(max(u_pad - 0.4, 0.5), 4.4 * thickness);
    float outsideMask = 1.0 - smoothstep(0.0, outsideFade, max(0.0, sd));
    float insideMask = smoothstep(min(u_pad, 2.4 * thickness), -0.4 * thickness, sd);
    vec4 acc = vec4(0.0);
    float aParam = perimeterParam(p, hs, r, u_corner);
    float tt = (fract(aParam - u_phase) - (1.0 - u_arc)) / u_arc;
    if (tt >= 0.0) {
      float profile = pow(sin(PI * clamp(tt, 0.0, 1.0)), 1.2);
      float crispBoost = mix(1.12, 1.0, u_dark);
      float crispInner = 0.45 * thickness;
      float crispOuter = max(crispInner + 0.55, 2.05 * thickness);
      float crisp = crispBoost * (1.0 - smoothstep(crispInner, crispOuter, abs(sd))) * smoothstep(max(0.75, 2.1 * thickness), -0.2 * thickness, sd);
      float haloWt = mix(0.46, 0.62, u_dark);
      float halo = haloWt * exp(-distIn / max(u_glow * 0.14, 0.25)) * outsideMask;
      vec4 c4 = samplePalette(tt);
      float w = (crisp + halo) * profile * clamp(c4.a, 0.0, 1.0);
      acc += vec4(c4.rgb * w, w);
    }
    vec4 blobs = orbitGlowBlobs(p, abs(sd), hs, r, u_corner, max(u_glow, 0.001) * 0.72);
    float blobGain = mix(0.32, 0.54, u_dark) * max(insideMask, 0.24 * outsideMask);
    acc += blobGain * blobs;
    // Subtle dark-mode static base ring: keeps the bezel perceptible while the short arc is on the far side.
    float ringWidth = max(1.0, 1.5 * thickness);
    float darkRing = 0.12 * u_dark * (1.0 - smoothstep(0.0, ringWidth, abs(sd)));
    if (darkRing > 0.0) {
      vec4 ringColor = samplePalette(aParam);
      acc.rgb += ringColor.rgb * darkRing;
      acc.a += darkRing;
    }
    float total = acc.a;
    if (total <= 0.0001) { gl_FragColor = vec4(0.0); return; }
    vec3 rgb = acc.rgb / total;
    float alpha = clamp(total * u_intensity * u_fade, 0.0, 1.0);
    gl_FragColor = vec4(rgb * alpha, alpha);
  }
`;

interface GlBeamState {
  gl: WebGLRenderingContext;
  prog: WebGLProgram;
  buf: WebGLBuffer;
  loc: {
    res: WebGLUniformLocation | null;
    dpr: WebGLUniformLocation | null;
    size: WebGLUniformLocation | null;
    pad: WebGLUniformLocation | null;
    radius: WebGLUniformLocation | null;
    corner: WebGLUniformLocation | null;
    phase: WebGLUniformLocation | null;
    arc: WebGLUniformLocation | null;
    glow: WebGLUniformLocation | null;
    thickness: WebGLUniformLocation | null;
    intensity: WebGLUniformLocation | null;
    fade: WebGLUniformLocation | null;
    dark: WebGLUniformLocation | null;
    colors: WebGLUniformLocation | null;
    count: WebGLUniformLocation | null;
  };
}

interface BeamBox {
  w: number;
  h: number;
  r: number;
  /** Curvature exponent k from CSS `corner-shape` (2 = circular arc). */
  k?: number;
}

const DEFAULT_ACCENT_RGB: readonly [number, number, number] = [0.30, 0.42, 1.0];
const BLUR_FRAME_MS = 50;

let cachedAccentProbeCtx: CanvasRenderingContext2D | null = null;
let persistentAccentEl: HTMLElement | null = null;

export function cleanupAccentProbe(): void {
  try {
    persistentAccentEl?.remove();
  } catch {
    // Ignore DOM cleanup issues.
  }
  persistentAccentEl = null;
  cachedAccentProbeCtx = null;
}

function readCanvasRgb(colorStr: string): readonly [number, number, number] | null {
  if (!colorStr) return null;
  try {
    if (!cachedAccentProbeCtx && typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      cachedAccentProbeCtx = canvas.getContext?.('2d', { willReadFrequently: true }) ?? null;
    }
    if (!cachedAccentProbeCtx) return null;
    cachedAccentProbeCtx.clearRect(0, 0, 1, 1);
    cachedAccentProbeCtx.fillStyle = 'rgba(0,0,0,0)';
    cachedAccentProbeCtx.fillStyle = colorStr;
    cachedAccentProbeCtx.fillRect(0, 0, 1, 1);
    const data = cachedAccentProbeCtx.getImageData(0, 0, 1, 1).data;
    return data[3]! > 0 ? [data[0]! / 255, data[1]! / 255, data[2]! / 255] : null;
  } catch {
    return null;
  }
}

export function resolveAccentRgb(): readonly [number, number, number] {
  try {
    if (typeof document === 'undefined') return DEFAULT_ACCENT_RGB;
    const docEl = document.documentElement;
    if (!docEl || typeof getComputedStyle !== 'function') return DEFAULT_ACCENT_RGB;

    // `--dsw-alias-brand-primary` is DSH's high-contrast ink colour (black in
    // light / white in dark), not the brand accent. Prefer the real accent
    // token and only fall back to brand-primary for legacy theme snapshots.
    for (const varName of ['--dsw-alias-state-business-primary', '--dsw-alias-brand-primary']) {
      for (const el of [document.body, docEl]) {
        if (!el) continue;
        const raw = (getComputedStyle(el)?.getPropertyValue?.(varName) ?? '').trim();
        const direct = readCanvasRgb(raw);
        if (direct) return direct;
      }
    }

    if (!persistentAccentEl || !persistentAccentEl.isConnected) {
      const probe = document.createElement('span');
      probe.setAttribute('data-dsh-pui-accent-probe', 'true');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText =
        'position:fixed;left:-9999px;top:-9999px;color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary,#4D6BFE));pointer-events:none;visibility:hidden';
      (document.head || document.body)?.append?.(probe);
      persistentAccentEl = probe;
    }
    const computed = readCanvasRgb(getComputedStyle(persistentAccentEl).color);
    if (computed) return computed;
  } catch {
    // Fallback to DSH default brand blue.
  }
  return DEFAULT_ACCENT_RGB;
}

export function resolveBeamColors(paletteKey: ComposerBeamPalette | string): readonly GlColorStop[] {
  if (paletteKey === 'accent' || paletteKey === 'quota') {
    return buildAccentGlPalette(resolveAccentRgb());
  }
  if (paletteKey in BEAM_PALETTE_GL) {
    return BEAM_PALETTE_GL[paletteKey as keyof typeof BEAM_PALETTE_GL];
  }
  return BEAM_PALETTE_GL.gemini;
}

function initBeamGl(canvas: HTMLCanvasElement): GlBeamState | null {
  try {
    const gl =
      (canvas.getContext?.('webgl2', {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
      }) as WebGLRenderingContext | null) ||
      (canvas.getContext?.('webgl', {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
      }) as WebGLRenderingContext | null) ||
      (canvas.getContext?.('experimental-webgl', {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
      }) as WebGLRenderingContext | null);
    if (!gl) return null;

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, BEAM_VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, BEAM_FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }

    const buf = gl.createBuffer();
    if (!buf) {
      gl.deleteProgram(prog);
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const locAttr = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locAttr);
    gl.vertexAttribPointer(locAttr, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    const u = (name: string) => gl.getUniformLocation(prog, name);

    return {
      gl,
      prog,
      buf,
      loc: {
        res: u('u_res'),
        dpr: u('u_dpr'),
        size: u('u_size'),
        pad: u('u_pad'),
        radius: u('u_radius'),
        corner: u('u_corner'),
        phase: u('u_phase'),
        arc: u('u_arc'),
        glow: u('u_glow'),
        thickness: u('u_thickness'),
        intensity: u('u_intensity'),
        fade: u('u_fade'),
        dark: u('u_dark'),
        colors: u('u_colors[0]'),
        count: u('u_count'),
      },
    };
  } catch {
    return null;
  }
}

function isTargetVisible(el: Element | null, inViewport = true): boolean {
  if (typeof document !== 'undefined' && document.hidden) return false;
  if (!el || !el.isConnected || !inViewport) return false;
  const checkVis = (el as Element & { checkVisibility?: (opts?: unknown) => boolean }).checkVisibility;
  if (typeof checkVis === 'function') {
    try {
      if (!checkVis.call(el, { checkOpacity: true, checkVisibilityCSS: true })) return false;
    } catch {
      // Ignore checkVisibility implementation quirks.
    }
  }
  const rect = el.getBoundingClientRect?.();
  if (!rect || rect.width < 20 || rect.height < 20) return false;
  const vw = globalThis.innerWidth || document.documentElement?.clientWidth || 0;
  const vh = globalThis.innerHeight || document.documentElement?.clientHeight || 0;
  if (
    vw > 0 &&
    vh > 0 &&
    Number.isFinite(rect.top) &&
    Number.isFinite(rect.left) &&
    Number.isFinite(rect.bottom) &&
    Number.isFinite(rect.right) &&
    (rect.bottom <= 0 || rect.right <= 0 || rect.top >= vh || rect.left >= vw)
  ) {
    return false;
  }
  return true;
}

function isDarkThemeActive(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.body?.hasAttribute('data-ds-dark-theme') ||
      document.documentElement?.classList?.contains('dark'),
  );
}

export interface ComposerWorkingBeamProps {
  frame: HTMLElement | null;
  active: boolean;
  paletteKey: ComposerBeamPalette;
  speedScale: number;
  thicknessScale: number;
  motion?: MotionController;
  testId?: string;
}

export function ComposerWorkingBeam({
  frame,
  active,
  paletteKey,
  speedScale,
  thicknessScale,
  motion,
  testId = 'dsh-pui-composer-beam',
}: ComposerWorkingBeamProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [fallback, setFallback] = useState(false);
  const [box, setBox] = useState<BeamBox>({ w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT });

  const clampedSpeed = Math.max(0.25, Math.min(2, Number(speedScale) || 1));
  const clampedThickness = Math.max(0.25, Math.min(2, Number(thicknessScale) || 1));
  const canvasPad = Math.max(6, Math.ceil(4.4 * clampedThickness + 1.6));

  useEffect(() => {
    if (!frame) {
      setBox({ w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT });
      return;
    }

    frame.setAttribute('data-dsh-pui-beam-host', 'true');

    const measure = () => {
      const rect = frame.getBoundingClientRect?.();
      if (!frame.isConnected || !rect || rect.width < 20 || rect.height < 20) {
        setBox((prev) =>
          prev.w === 0 && prev.h === 0 ? prev : { w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT },
        );
        return;
      }
      let radius = 20;
      let cornerExponent = CIRCLE_CORNER_EXPONENT;
      try {
        const view = frame.ownerDocument?.defaultView ?? globalThis;
        const computed =
          typeof view?.getComputedStyle === 'function' ? view.getComputedStyle(frame) : null;
        radius = parseFloat(computed?.borderRadius || '') || 20;
        cornerExponent = cornerExponentFromCssValue(readCornerShapeValue(computed));
      } catch {
        radius = 20;
        cornerExponent = CIRCLE_CORNER_EXPONENT;
      }
      const nextW = Math.round(rect.width * 10) / 10;
      const nextH = Math.round(rect.height * 10) / 10;
      const nextR = Math.round(radius * 10) / 10;
      const nextK = Math.round(cornerExponent * 1000) / 1000;
      setBox((prev) =>
        prev.w === nextW && prev.h === nextH && prev.r === nextR && (prev.k ?? 2) === nextK
          ? prev
          : { w: nextW, h: nextH, r: nextR, k: nextK },
      );
    };

    measure();
    // Theme styles can land one frame after the overlay mounts; re-measure
    // once so `corner-shape` is never stuck at the circular fallback.
    let deferredMeasure = 0;
    if (typeof requestAnimationFrame === 'function') {
      deferredMeasure = requestAnimationFrame(() => {
        deferredMeasure = 0;
        measure();
      });
    }
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    ro?.observe(frame);

    return () => {
      if (deferredMeasure && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(deferredMeasure);
      }
      ro?.disconnect();
      try {
        frame.removeAttribute('data-dsh-pui-beam-host');
      } catch {
        // Ignore teardown failures.
      }
    };
  }, [frame]);

  const animRef = useRef<{
    phase: number;
    fade: number;
    lastTs: number;
    raf: number;
    timer: ReturnType<typeof setTimeout> | 0;
    cancelMotion: (() => void) | null;
    glState: GlBeamState | null;
    glFailed: boolean;
    active: boolean;
    box: BeamBox;
    paletteKey: ComposerBeamPalette;
    speedScale: number;
    thicknessScale: number;
    pad: number;
    wake: (() => void) | null;
    lastMotionActive?: boolean;
  }>({
    phase: 0.62,
    fade: 0,
    lastTs: 0,
    raf: 0,
    timer: 0,
    cancelMotion: null,
    glState: null,
    glFailed: false,
    active: false,
    box: { w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT },
    paletteKey: 'gemini',
    speedScale: 1,
    thicknessScale: 1,
    pad: 6,
    wake: null,
  });

  animRef.current.active = Boolean(active);
  animRef.current.box = box;
  animRef.current.paletteKey = paletteKey || 'gemini';
  animRef.current.speedScale = clampedSpeed;
  animRef.current.thicknessScale = clampedThickness;
  animRef.current.pad = canvasPad;

  useEffect(() => {
    const st = animRef.current;
    if (st.glFailed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const targetEl = frame || canvas;
    let inViewport = true;
    let visibilityCache = isTargetVisible(targetEl, inViewport);
    const isVisible = () => visibilityCache;
    const refreshVisibility = () => {
      visibilityCache = isTargetVisible(targetEl, inViewport);
    };
    const isFocused = () => (typeof document !== 'undefined' ? document.hasFocus?.() !== false : true);

    if (!st.glState) {
      st.glState = initBeamGl(canvas);
      if (!st.glState) {
        st.glFailed = true;
        setFallback(true);
        return;
      }
    }

    let scheduleGen = 0;
    const clearScheduled = () => {
      scheduleGen += 1;
      if (st.cancelMotion) {
        try {
          st.cancelMotion();
        } catch {
          // Ignore cancellation errors.
        }
        st.cancelMotion = null;
      }
      if (st.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
      }
      if (st.timer) {
        clearTimeout(st.timer);
        st.timer = 0;
      }
    };

    const clearCanvas = () => {
      const gl = st.glState?.gl;
      if (!gl || gl.isContextLost?.()) return;
      try {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      } catch {
        // Ignore clear errors.
      }
    };

    const pause = (shouldClear = false) => {
      clearScheduled();
      st.lastTs = 0;
      if (shouldClear) clearCanvas();
    };

    const scheduleNext = (visible = isVisible()) => {
      const focused = isFocused();
      const motionActive = Boolean(motion?.active);
      if (!visible || (!focused && motionActive) || !(st.active || st.fade > 0.001)) return;

      if (focused) {
        if (st.timer) {
          clearTimeout(st.timer);
          st.timer = 0;
        }
        if (motionActive && motion) {
          if (st.raf) {
            cancelAnimationFrame(st.raf);
            st.raf = 0;
          }
          if (!st.cancelMotion) {
            const gen = scheduleGen;
            st.cancelMotion = motion.requestFrame((now) => {
              if (gen !== scheduleGen) return;
              st.cancelMotion = null;
              drawFrame(now);
            });
          }
          return;
        }
        if (st.cancelMotion) {
          scheduleGen += 1;
          try {
            st.cancelMotion();
          } catch {
            // Ignore errors.
          }
          st.cancelMotion = null;
        }
        if (!st.raf && typeof requestAnimationFrame === 'function') {
          const gen = scheduleGen;
          st.raf = requestAnimationFrame((now) => {
            if (gen !== scheduleGen) return;
            st.raf = 0;
            drawFrame(now);
          });
        }
      } else {
        if (st.cancelMotion) {
          scheduleGen += 1;
          try {
            st.cancelMotion();
          } catch {
            // Ignore errors.
          }
          st.cancelMotion = null;
        }
        if (st.raf) {
          cancelAnimationFrame(st.raf);
          st.raf = 0;
        }
        if (!st.timer) {
          const gen = scheduleGen;
          st.timer = setTimeout(() => {
            if (gen !== scheduleGen) return;
            st.timer = 0;
            const vis = isVisible();
            if (!vis || (!isFocused() && Boolean(motion?.active)) || !(st.active || st.fade > 0.001)) {
              pause(!vis);
              return;
            }
            if (!st.raf && typeof requestAnimationFrame === 'function') {
              const rafGen = scheduleGen;
              st.raf = requestAnimationFrame((now) => {
                if (rafGen !== scheduleGen) return;
                st.raf = 0;
                drawFrame(now);
              });
            }
          }, BLUR_FRAME_MS);
        }
      }
    };

    const flat = new Float32Array(32);
    const followsAccent = st.paletteKey === 'accent';
    let count = 0;
    let paletteAt = -Infinity;
    let lastDark: boolean | undefined;
    let darkTheme = isDarkThemeActive();
    let uploaded:
      | {
          dpr: number;
          w: number;
          h: number;
          r: number;
          k: number;
          pad: number;
          isDark: boolean;
          thickness: number;
        }
      | undefined;

    const drawFrame = (now: number) => {
      const visible = isVisible();
      if (!visible || (!isFocused() && Boolean(motion?.active))) {
        pause(!visible);
        return;
      }
      const dt = st.lastTs ? Math.min(0.1, Math.max(0, (now - st.lastTs) / 1000)) : 0.016;
      st.lastTs = now;
      if (st.active) st.fade = Math.min(1, st.fade + dt / 0.32);
      else st.fade = Math.max(0, st.fade - dt / 0.55);
      st.phase = (st.phase + (dt * (st.speedScale || 1)) / 2.8) % 1;

      const glState = st.glState;
      if (!glState) return;
      const { gl, loc } = glState;
      if (gl.isContextLost?.()) {
        st.glState = null;
        st.glFailed = true;
        st.lastTs = 0;
        setFallback(true);
        return;
      }

      const pad = st.pad || 6;
      const thickness = st.thicknessScale || 1;
      const dpr = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
      const cssW = st.box.w + pad * 2;
      const cssH = st.box.h + pad * 2;
      const pxW = Math.max(1, Math.round(cssW * dpr));
      const pxH = Math.max(1, Math.round(cssH * dpr));
      const resized = canvas.width !== pxW || canvas.height !== pxH;
      if (resized) {
        canvas.width = pxW;
        canvas.height = pxH;
        gl.viewport(0, 0, pxW, pxH);
      }

      if (st.fade <= 0.001) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        st.lastTs = 0;
        return;
      }

      const isDark = darkTheme;
      let paletteChanged = false;
      if (!count || lastDark !== isDark || (followsAccent && now - paletteAt >= 500)) {
        const colors = resolveBeamColors(st.paletteKey);
        const nextCount = Math.min(8, colors.length);
        paletteChanged = nextCount !== count;
        count = nextCount;
        for (let i = 0; i < count; i++) {
          const stop = colors[i]!;
          for (let channel = 0; channel < 4; channel++) {
            const value = Math.fround(stop[channel] ?? 1);
            const index = i * 4 + channel;
            paletteChanged ||= flat[index] !== value;
            flat[index] = value;
          }
        }
        lastDark = isDark;
        paletteAt = now;
      }

      const easedFade = st.fade * st.fade * (3 - 2 * st.fade);
      gl.useProgram(glState.prog);
      const { w, h, r } = st.box;
      const cornerK =
        typeof st.box.k === 'number' && Number.isFinite(st.box.k)
          ? Math.min(16, Math.max(1, st.box.k))
          : CIRCLE_CORNER_EXPONENT;
      if (
        !uploaded ||
        resized ||
        uploaded.dpr !== dpr ||
        uploaded.w !== w ||
        uploaded.h !== h ||
        uploaded.r !== r ||
        uploaded.k !== cornerK ||
        uploaded.pad !== pad ||
        uploaded.isDark !== isDark ||
        uploaded.thickness !== thickness ||
        paletteChanged
      ) {
        gl.uniform2f(loc.res, pxW, pxH);
        gl.uniform1f(loc.dpr, dpr);
        gl.uniform2f(loc.size, w, h);
        gl.uniform1f(loc.pad, pad);
        gl.uniform1f(loc.radius, Math.max(4, Math.min(r, w / 2, h / 2)));
        gl.uniform1f(loc.corner, cornerK);
        gl.uniform1f(loc.arc, 0.34);
        gl.uniform1f(loc.glow, (isDark ? 12.5 : 9.0) * thickness);
        gl.uniform1f(loc.thickness, thickness);
        gl.uniform1f(loc.intensity, isDark ? 0.96 : 0.90);
        gl.uniform1f(loc.dark, isDark ? 1.0 : 0.0);
        gl.uniform4fv(loc.colors, flat);
        gl.uniform1i(loc.count, count);
        uploaded = { dpr, w, h, r, k: cornerK, pad, isDark, thickness };
      }

      gl.uniform1f(loc.phase, st.phase);
      gl.uniform1f(loc.fade, easedFade);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const keepGoing = st.active || st.fade > 0.001;
      if (keepGoing) scheduleNext(visible);
      else st.lastTs = 0;
    };

    const wake = () => {
      const visible = isVisible();
      if (!visible || (!isFocused() && Boolean(motion?.active))) {
        pause(!visible);
        return;
      }
      if (st.active || st.fade > 0.001) scheduleNext(visible);
    };
    st.wake = wake;

    const onContextLost = (e: Event) => {
      e.preventDefault?.();
      pause();
      st.glState = null;
      st.glFailed = true;
      setFallback(true);
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === 'function' && targetEl) {
      io = new IntersectionObserver(
        (entries) => {
          const latest = entries[entries.length - 1];
          if (!latest) return;
          inViewport = Boolean(latest.isIntersecting);
          refreshVisibility();
          wake();
        },
        { threshold: 0 },
      );
      io.observe(targetEl);
    }

    wake();
    const win = globalThis.window || globalThis;
    const unsubTheme = subscribeDomObserver(document, () => {
      const nextDark = isDarkThemeActive();
      if (nextDark !== darkTheme) {
        darkTheme = nextDark;
        wake();
      }
    });
    const onViewportChanged = () => {
      refreshVisibility();
      wake();
    };
    canvas.addEventListener?.('webglcontextlost', onContextLost, false);
    document.addEventListener?.('visibilitychange', onViewportChanged);
    win?.addEventListener?.('focus', wake);
    win?.addEventListener?.('blur', wake);
    win?.addEventListener?.('resize', onViewportChanged);

    return () => {
      st.wake = null;
      pause();
      io?.disconnect?.();
      unsubTheme();
      canvas.removeEventListener?.('webglcontextlost', onContextLost, false);
      document.removeEventListener?.('visibilitychange', onViewportChanged);
      win?.removeEventListener?.('focus', wake);
      win?.removeEventListener?.('blur', wake);
      win?.removeEventListener?.('resize', onViewportChanged);
    };
  }, [frame, motion]);

  useEffect(() => {
    const st = animRef.current;
    const motionActive = Boolean(motion?.active);
    const modeChanged = st.lastMotionActive !== motionActive;
    st.lastMotionActive = motionActive;
    if (!st.glFailed && (st.active || st.fade > 0.001) && (modeChanged || (!st.raf && !st.cancelMotion && !st.timer))) {
      st.wake?.();
    }
  }, [active, box.w, box.h, box.r, box.k, paletteKey, speedScale, thicknessScale, motion, motion?.active]);

  useEffect(() => {
    return () => {
      const st = animRef.current;
      if (st.cancelMotion) {
        try {
          st.cancelMotion();
        } catch {
          // Ignore errors.
        }
        st.cancelMotion = null;
      }
      if (st.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
      }
      if (st.timer) {
        clearTimeout(st.timer);
        st.timer = 0;
      }
      if (st.glState) {
        try {
          const { gl, prog, buf } = st.glState;
          gl.deleteBuffer(buf);
          gl.deleteProgram(prog);
          gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
        } catch {
          // Ignore WebGL disposal errors.
        }
        st.glState = null;
      }
    };
  }, []);

  if (fallback) {
    const pad = Math.max(5, Math.ceil(3.5 * clampedThickness + 1.5));
    const inset = 0.5;
    const r = Math.max(4, Math.min(box.r, (box.w - inset * 2) / 2, (box.h - inset * 2) / 2));
    const left = pad + inset;
    const top = pad + inset;
    const right = pad + box.w - inset;
    const bottom = pad + box.h - inset;
    const cornerK =
      typeof box.k === 'number' && Number.isFinite(box.k)
        ? Math.min(16, Math.max(1, box.k))
        : CIRCLE_CORNER_EXPONENT;
    const d =
      Math.abs(cornerK - 2) < 0.01
        ? `M ${left + r} ${top} H ${right - r} A ${r} ${r} 0 0 1 ${right} ${top + r} V ${bottom - r} A ${r} ${r} 0 0 1 ${right - r} ${bottom} H ${left + r} A ${r} ${r} 0 0 1 ${left} ${bottom - r} V ${top + r} A ${r} ${r} 0 0 1 ${left + r} ${top} Z`
        : buildSuperellipseRectPath(left, top, right, bottom, r, cornerK);
    const cols = resolveBeamColors(paletteKey);
    const toRgb = (c: GlColorStop) =>
      `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
    const sampleStop = (t: number): GlColorStop => {
      const pos = t * Math.max(1, cols.length - 1);
      const lo = Math.floor(pos);
      const hi = Math.min(cols.length - 1, lo + 1);
      const f = pos - lo;
      const a = cols[lo]!;
      const b = cols[hi]!;
      return [
        a[0] + (b[0] - a[0]) * f,
        a[1] + (b[1] - a[1]) * f,
        a[2] + (b[2] - a[2]) * f,
        a[3] + (b[3] - a[3]) * f,
      ];
    };
    const stops = Array.from({ length: 6 }, (_, i) => sampleStop(i / 5));
    const gradId = `dsh-pui-beam-fb-${paletteKey || 'gemini'}-${reactId}`;
    const svgStyle = {
      '--dsh-pui-beam-speed': String(clampedSpeed),
      top: `-${pad}px`,
      left: `-${pad}px`,
      width: `${(box.w + pad * 2).toFixed(1)}px`,
      height: `${(box.h + pad * 2).toFixed(1)}px`,
    } as React.CSSProperties;

    return (
      <svg
        className="dsh-pui-composer-beam-svg"
        data-testid={testId}
        data-active={active ? 'true' : 'false'}
        data-palette={paletteKey}
        data-speed={String(Math.round(clampedSpeed * 100))}
        data-thickness={String(Math.round(clampedThickness * 100))}
        style={svgStyle}
        viewBox={`0 0 ${(box.w + pad * 2).toFixed(1)} ${(box.h + pad * 2).toFixed(1)}`}
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {stops.map((stop, index) => (
              <stop
                key={index}
                offset={`${Math.round((index / 5) * 100)}%`}
                stopColor={toRgb(stop)}
              />
            ))}
          </linearGradient>
          <filter id={`${gradId}-glow`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>
        <path
          className="dsh-pui-composer-beam-arc-glow"
          d={d}
          pathLength={100}
          stroke={`url(#${gradId})`}
          strokeWidth={Number((3.2 * clampedThickness).toFixed(2))}
          strokeLinecap="round"
          strokeDasharray="32 68"
          opacity={0.42}
          filter={`url(#${gradId}-glow)`}
        />
        <path
          className="dsh-pui-composer-beam-arc"
          d={d}
          pathLength={100}
          stroke={`url(#${gradId})`}
          strokeWidth={Number((2 * clampedThickness).toFixed(2))}
          strokeLinecap="round"
          strokeDasharray="32 68"
        />
      </svg>
    );
  }

  const canvasStyle: React.CSSProperties = {
    top: `-${canvasPad}px`,
    left: `-${canvasPad}px`,
    width: `${(box.w + canvasPad * 2).toFixed(1)}px`,
    height: `${(box.h + canvasPad * 2).toFixed(1)}px`,
  };

  return (
    <canvas
      ref={canvasRef}
      className="dsh-pui-composer-beam-canvas"
      data-testid={testId}
      data-active={active ? 'true' : 'false'}
      data-palette={paletteKey}
      data-speed={String(Math.round(clampedSpeed * 100))}
      data-thickness={String(Math.round(clampedThickness * 100))}
      style={canvasStyle}
      aria-hidden="true"
    />
  );
}

export interface ComposerOverlaySlotFactoryDeps {
  store: ClientStore;
  bridge: DshBridge;
  motion: MotionController;
  onSlotPresenceChange?: (mounted: boolean) => void;
}

/** Creates the slot component registered into `conversation.input.overlay`. */
export function createComposerOverlaySlotComponent({
  store,
  bridge,
  motion,
  onSlotPresenceChange,
}: ComposerOverlaySlotFactoryDeps): React.ComponentType<SessionScopedSlotProps> {
  return function ComposerOverlaySlotComponent(props: SessionScopedSlotProps) {
    const markerRef = useRef<HTMLSpanElement | null>(null);
    const [frame, setFrame] = useState<HTMLElement | null>(null);

    const storeState = useSyncExternalStore(
      store.subscribe,
      store.getSnapshot,
      store.getSnapshot,
    );
    const bridgeSnap = useSyncExternalStore(
      bridge.subscribe,
      bridge.getSnapshot,
      bridge.getSnapshot,
    );

    const sid = props.sessionId;
    // Only this session's status is needed here. ComposerDockProbe is the one
    // place that mirrors the full sessions/workspaces/status snapshots to the bridge.
    const statusFromHook = props.useSessionStatus?.((statuses) =>
      sid ? statuses.get(sid) : undefined,
    );
    const statusFromBridge = sid ? bridgeSnap.sessionsById.get(sid)?.status : undefined;
    const running = Boolean(
      statusFromHook?.running ??
        statusFromBridge?.running ??
        (statusFromBridge ? statusFromBridge.activeSubagentCount > 0 : false),
    );
    const pendingInteraction =
      statusFromHook?.pendingInteraction ?? statusFromBridge?.pendingInteraction;

    useEffect(() => {
      if (!sid) {
        bridge.reportComposerSession(null);
        return;
      }
      bridge.reportComposerSession({
        sessionId: sid,
        running,
        pendingInteraction,
      });
      return () => {
        bridge.reportComposerSession(null);
      };
    }, [sid, running, pendingInteraction]);

    useEffect(() => {
      onSlotPresenceChange?.(true);
      const card = markerRef.current?.closest<HTMLElement>('[data-composer-card]') ?? null;
      setFrame(card);
      card?.setAttribute('data-dsh-pui-beam-slot', 'true');
      return () => {
        onSlotPresenceChange?.(false);
        try {
          card?.removeAttribute('data-dsh-pui-beam-slot');
        } catch {
          // Ignore teardown errors.
        }
      };
    }, []);

    const { settings, beamPreview } = storeState;
    const featureEnabled = settings.enabled && settings.composerWorkingBeam;
    const waiting = pendingInteraction !== undefined;
    const active = featureEnabled && (running || waiting || beamPreview);

    return (
      <>
        <span
          ref={markerRef}
          data-dsh-pui-composer-marker="true"
          style={{ display: 'none' }}
          aria-hidden="true"
        />
        {featureEnabled && frame ? (
          <ComposerWorkingBeam
            frame={frame}
            active={active}
            paletteKey={settings.composerWorkingBeamPalette}
            speedScale={settings.composerWorkingBeamSpeed / 100}
            thicknessScale={settings.composerWorkingBeamThickness / 100}
            motion={motion}
          />
        ) : null}
      </>
    );
  };
}

export interface ComposerPreviewFallbackEnhancer {
  setSlotMounted(mounted: boolean): void;
  dispose(): void;
}

/**
 * Fallback portal controller for `beamPreview` when DSH is on the blank Hero view
 * (where `conversation.input.overlay` has no `sessionId` and is not rendered by DSH).
 */
export function createComposerPreviewFallback({
  store,
  motion,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  motion: MotionController;
  doc?: Document;
}): ComposerPreviewFallbackEnhancer {
  let slotMounted = false;
  let rootHost: HTMLElement | null = null;
  let reactRoot: ReactRootLike | null = null;
  let currentCard: HTMLElement | null = null;
  let unsubscribeObserver: (() => void) | null = null;
  let syncScheduled = false;
  let disposed = false;

  function scheduleSync(): void {
    if (disposed || syncScheduled) return;
    syncScheduled = true;
    const run = () => {
      syncScheduled = false;
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else void Promise.resolve().then(run);
  }

  function clearPortal(): void {
    if (reactRoot) {
      try {
        reactRoot.unmount();
      } catch {
        // Ignore unmount errors.
      }
      reactRoot = null;
    }
    if (rootHost) {
      try {
        rootHost.remove();
      } catch {
        // Ignore removal errors.
      }
      rootHost = null;
    }
    currentCard = null;
  }

  function sync(): void {
    if (disposed || !doc) return;
    const { settings, beamPreview } = store.getSnapshot();
    const shouldShow =
      !slotMounted && settings.enabled && settings.composerWorkingBeam && beamPreview;

    if (!shouldShow) {
      clearPortal();
      return;
    }

    const card = doc.querySelector<HTMLElement>(
      '[data-composer-card]:not([data-dsh-pui-beam-slot="true"])',
    );
    if (!card) {
      clearPortal();
      return;
    }

    if (card !== currentCard) {
      clearPortal();
      currentCard = card;
      rootHost = doc.createElement('span');
      rootHost.setAttribute('data-dsh-pui-beam-preview-portal', 'true');
      rootHost.style.display = 'contents';
      card.appendChild(rootHost);
    }

    const node = React.createElement(ComposerWorkingBeam, {
      frame: currentCard,
      active: true,
      paletteKey: settings.composerWorkingBeamPalette,
      speedScale: settings.composerWorkingBeamSpeed / 100,
      thicknessScale: settings.composerWorkingBeamThickness / 100,
      motion,
      testId: 'dsh-pui-composer-beam-preview',
    });

    if (!reactRoot && rootHost) {
      reactRoot = mountReactRoot(rootHost);
    }
    if (reactRoot) {
      reactRoot.render(node);
    }
  }

  const unsub = store.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    const relevant = records.some((r) => {
      const target = r.target as Element | null;
      return !target?.hasAttribute?.('data-dsh-pui-beam-preview-portal');
    });
    if (relevant) scheduleSync();
  });
  sync();

  return {
    setSlotMounted(mounted: boolean): void {
      if (slotMounted === mounted) return;
      slotMounted = mounted;
      sync();
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsub();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      clearPortal();
      cleanupAccentProbe();
    },
  };
}
