import {
  ColorPaletteConfig,
  ColorPaletteLayoutStyle,
  ElementTier,
  LayoutElement,
  PaletteTokens,
  SwatchLabelPosition,
} from '../types/layout';
import { getContrastColorsForHex } from './colorSpecimenEngine';

export interface PaletteSwatchMeta {
  hex: string;
  hexNoHash: string;
  rgb: string;
  cmyk: string;
  r: number;
  g: number;
  b: number;
  c: number;
  m: number;
  y: number;
  k: number;
  inkColor: string;
  mutedInkColor: string;
}

export function normalizeHex6(raw: string): string {
  const clean = (raw || '#1883FF').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    const [r, g, b] = clean.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return `#${clean}`.toUpperCase();
  }
  return '#1883FF';
}

export function hexToRgbValues(rawHex: string): { r: number; g: number; b: number } {
  const hex = normalizeHex6(rawHex).slice(1);
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

export function rgbToCmykValues(
  r: number,
  g: number,
  b: number
): { c: number; m: number; y: number; k: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.999) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const c = ((1 - rn - k) / (1 - k)) * 100;
  const m = ((1 - gn - k) / (1 - k)) * 100;
  const y = ((1 - bn - k) / (1 - k)) * 100;
  return {
    c: Math.round(c),
    m: Math.round(m),
    y: Math.round(y),
    k: Math.round(k * 100),
  };
}

/**
 * Automatically computes HEX, RGB, CMYK, and WCAG-verified ink contrast for any hex swatch.
 */
export function getPaletteSwatchMeta(rawHex: string): PaletteSwatchMeta {
  const hex = normalizeHex6(rawHex);
  const { r, g, b } = hexToRgbValues(hex);
  const { c, m, y, k } = rgbToCmykValues(r, g, b);
  const contrast = getContrastColorsForHex(hex);
  return {
    hex,
    hexNoHash: hex.slice(1),
    rgb: `${r},${g},${b}`,
    cmyk: `${c},${m},${y},${k}`,
    r,
    g,
    b,
    c,
    m,
    y,
    k,
    inkColor: contrast.text,
    mutedInkColor: contrast.muted,
  };
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgbValues(hexA);
  const b = hexToRgbValues(hexB);
  const t = Math.max(0, Math.min(1, weightB));
  const r = Math.round(a.r * (1 - t) + b.r * t);
  const g = Math.round(a.g * (1 - t) + b.g * t);
  const bl = Math.round(a.b * (1 - t) + b.b * t);
  const toH = (v: number) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(bl)}`.toUpperCase();
}

/**
 * Generates a harmonious 5-swatch Brand Guideline Color Palette ramp derived from the active deck palette.
 */
export function createDefaultPaletteBoxConfig(palette: PaletteTokens): ColorPaletteConfig {
  const base = normalizeHex6(palette.accent);
  const darkAnchor = mixHex(base, '#081226', 0.52);
  const deepMid = mixHex(base, '#0B1D3A', 0.24);
  const lightMid = mixHex(base, '#FFFFFF', 0.45);
  const paleTint = mixHex(base, '#FFFFFF', 0.82);

  return {
    colors: [darkAnchor, deepMid, base, lightMid, paleTint],
    layout: 'columns',
    showHex: true,
    showRgb: true,
    showCmyk: true,
    showNames: false,
    swatchGap: 0,
    swatchRadius: 0,
  };
}

export const CURATED_PALETTE_BOX_PRESETS: { name: string; colors: string[] }[] = [
  { name: 'Ocean Breeze', colors: ['#042E7B', '#004EE0', '#1883FF', '#99CAFF', '#E3F2FF'] },
  { name: 'Solar Shock', colors: ['#FF6624', '#FF9829', '#F2E7E1', '#355CF5', '#2329A8'] },
  { name: 'Stacko Bold', colors: ['#0504AA', '#4F6BFF', '#F59E0B', '#FF4800', '#D7F2FA'] },
  { name: 'Editorial Ink', colors: ['#111315', '#334155', '#64748B', '#CBD5E1', '#F8FAFC'] },
  { name: 'Terracotta Clay', colors: ['#5C1D12', '#9E2A2B', '#E07A5F', '#F2CC8F', '#FBF5EE'] },
  { name: 'Botanical Sage', colors: ['#143628', '#225740', '#4A8B6F', '#A7D0BC', '#EBF5F0'] },
  { name: 'Electric Violet', colors: ['#240046', '#5A189A', '#7B2CBF', '#C77DFF', '#F3E8FF'] },
];

export function createSingleSwatchConfig(
  hex: string,
  overrides?: Partial<ColorPaletteConfig>
): ColorPaletteConfig {
  return {
    colors: [normalizeHex6(hex)],
    layout: 'columns',
    showHex: true,
    showRgb: true,
    showCmyk: true,
    showNames: false,
    swatchName: '',
    labelPosition: 'bottom-center',
    swatchGap: 0,
    swatchRadius: 0,
    ...overrides,
  };
}

export interface SubdivideAreaOptions {
  layout: ColorPaletteLayoutStyle;
  gap: number;
  radius: number;
  showHex: boolean;
  showRgb: boolean;
  showCmyk: boolean;
  showNames?: boolean;
  labelPosition?: SwatchLabelPosition;
  baseZIndex?: number;
  tier?: ElementTier;
}

/**
 * Takes any selected box area (x, y, w, h) and divides it cleanly into N independent,
 * fully customizable Color Swatch shapes — removing the rigid parent box completely.
 * Users can then move, resize, round corners, change colors, or restyle each swatch freely.
 */
export function subdivideBoxIntoSwatchElements(
  area: { x: number; y: number; w: number; h: number },
  rawColors: string[],
  options: SubdivideAreaOptions
): LayoutElement[] {
  const colors = (rawColors.length > 0 ? rawColors : ['#042E7B', '#004EE0', '#1883FF', '#99CAFF', '#E3F2FF']).map(
    normalizeHex6
  );
  const n = colors.length;
  const rawGap = Math.max(-140, Math.min(72, Math.round(options.gap)));
  const baseZ = options.baseZIndex ?? 9;
  const tier = options.tier ?? 'secondary';
  const ts = Date.now();

  const makeEl = (
    idx: number,
    hex: string,
    x: number,
    y: number,
    w: number,
    h: number,
    radiusOverride: number,
    defaultLabelPos: SwatchLabelPosition
  ): LayoutElement => ({
    id: `swatch-${ts}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    role: 'text-card',
    boxMode: 'color-palette',
    freeform: true,
    zIndex: baseZ + idx,
    tier,
    hierarchyTag: `Swatch · ${hex}`,
    layerName: `Swatch ${hex}`,
    weightScore: 1.2,
    x: Math.round(x),
    y: Math.round(y),
    w: Math.max(40, Math.round(w)),
    h: Math.max(40, Math.round(h)),
    fillType: 'none',
    customBgHex: hex,
    cornerRadiusOverride: radiusOverride,
    hideHexBadge: true,
    paletteBox: createSingleSwatchConfig(hex, {
      layout: options.layout,
      showHex: options.showHex,
      showRgb: options.showRgb,
      showCmyk: options.showCmyk,
      showNames: options.showNames,
      labelPosition: options.labelPosition || defaultLabelPos,
      swatchGap: rawGap,
      swatchRadius: radiusOverride,
    }),
    content: {
      title: hex,
    },
  });

  if (n === 1) {
    return [
      makeEl(
        0,
        colors[0],
        area.x,
        area.y,
        area.w,
        area.h,
        options.radius,
        options.layout === 'rows' ? 'split-bar' : 'bottom-left'
      ),
    ];
  }

  // Helper: clamp negative gap so each visible step stays >= 24px and total span matches exact area
  const clampGapForAxis = (totalSpan: number, count: number, desiredGap: number): number => {
    if (count <= 1) return 0;
    const minStep = 24;
    // step = (totalSpan - (count - 1)*g)/count + g = (totalSpan + g)/count >= minStep => g >= minStep*count - totalSpan
    const minSafeGap = Math.ceil(minStep * count - totalSpan);
    const maxSafeGap = Math.floor((totalSpan - 32 * count) / (count - 1));
    return Math.max(minSafeGap, Math.min(maxSafeGap, desiredGap));
  };

  if (options.layout === 'rows') {
    const effGap = clampGapForAxis(area.h, n, rawGap);
    const sh = (area.h - effGap * (n - 1)) / n;
    const stepY = sh + effGap;
    return colors.map((hex, i) => {
      const y = area.y + i * stepY;
      const isLast = i === n - 1;
      const exactH = isLast ? Math.max(40, area.y + area.h - y) : sh;
      return makeEl(
        i,
        hex,
        area.x,
        y,
        area.w,
        exactH,
        options.radius,
        effGap < 0 ? 'top-left' : 'split-bar'
      );
    });
  }

  if (options.layout === 'grid') {
    const cols = n <= 2 ? n : n <= 4 ? 2 : 3;
    const rows = Math.ceil(n / cols);
    const gapX = clampGapForAxis(area.w, cols, rawGap);
    const gapY = clampGapForAxis(area.h, rows, rawGap);
    const cw = (area.w - gapX * (cols - 1)) / cols;
    const ch = (area.h - gapY * (rows - 1)) / rows;
    return colors.map((hex, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = area.x + col * (cw + gapX);
      const y = area.y + row * (ch + gapY);
      const exactW = col === cols - 1 ? Math.max(40, area.x + area.w - x) : cw;
      const exactH = row === rows - 1 ? Math.max(40, area.y + area.h - y) : ch;
      return makeEl(
        i,
        hex,
        x,
        y,
        exactW,
        exactH,
        Math.max(12, options.radius),
        gapY < 0 ? 'top-left' : 'bottom-left'
      );
    });
  }

  if (options.layout === 'circles') {
    const effGap = clampGapForAxis(area.w, n, rawGap);
    const sw = (area.w - effGap * (n - 1)) / n;
    return colors.map((hex, i) => {
      const x = area.x + i * (sw + effGap);
      const exactW = i === n - 1 ? Math.max(40, area.x + area.w - x) : sw;
      return makeEl(i, hex, x, area.y, exactW, area.h, 999, 'below');
    });
  }

  if (options.layout === 'pills') {
    const effGap = clampGapForAxis(area.w, n, rawGap);
    const sw = (area.w - effGap * (n - 1)) / n;
    return colors.map((hex, i) => {
      const x = area.x + i * (sw + effGap);
      const exactW = i === n - 1 ? Math.max(40, area.x + area.w - x) : sw;
      return makeEl(i, hex, x, area.y, exactW, area.h, 999, 'bottom-center');
    });
  }

  if (options.layout === 'hero-accent' && n > 1) {
    const gapX = Math.max(-48, Math.min(48, rawGap));
    const heroW = Math.max(72, (area.w - gapX) * 0.52);
    const sideX = area.x + heroW + gapX;
    const sideW = Math.max(72, area.x + area.w - sideX);
    const restCount = n - 1;
    const gapY = clampGapForAxis(area.h, restCount, rawGap);
    const sideH = (area.h - gapY * (restCount - 1)) / restCount;
    return colors.map((hex, i) => {
      if (i === 0) {
        return makeEl(
          i,
          hex,
          area.x,
          area.y,
          heroW,
          area.h,
          options.radius,
          'bottom-left'
        );
      }
      const idxSide = i - 1;
      const y = area.y + idxSide * (sideH + gapY);
      const exactH = idxSide === restCount - 1 ? Math.max(40, area.y + area.h - y) : sideH;
      return makeEl(
        i,
        hex,
        sideX,
        y,
        sideW,
        exactH,
        options.radius,
        gapY < 0 ? 'top-left' : 'split-bar'
      );
    });
  }

  // Default: 'columns' — exact flush area subdivision for positive, zero, AND negative overlap gaps
  const effGap = clampGapForAxis(area.w, n, rawGap);
  const sw = (area.w - effGap * (n - 1)) / n;
  return colors.map((hex, i) => {
    const x = area.x + i * (sw + effGap);
    const isLast = i === n - 1;
    const exactW = isLast ? Math.max(40, area.x + area.w - x) : sw;
    return makeEl(i, hex, x, area.y, exactW, area.h, options.radius, 'bottom-center');
  });
}

export interface ComputedPaletteSwatchRect {
  x: number;
  y: number;
  w: number;
  h: number;
  rx: number;
  isCircle: boolean;
  labelX: number;
  labelY: number;
  labelW: number;
  labelH: number;
  labelAlign: 'left' | 'center';
  meta: PaletteSwatchMeta;
}

export function computePaletteSwatchRects(
  cfg: ColorPaletteConfig,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
): ComputedPaletteSwatchRect[] {
  const colors =
    cfg.colors && cfg.colors.length > 0
      ? cfg.colors
      : ['#042E7B', '#004EE0', '#1883FF', '#99CAFF', '#E3F2FF'];
  const n = colors.length;
  const gap = Math.max(0, cfg.swatchGap ?? 0);
  const pad = gap > 0 || cfg.layout === 'circles' || cfg.layout === 'pills' ? Math.max(12, gap) : 0;
  const ix = boxX + pad;
  const iy = boxY + pad;
  const iw = Math.max(40, boxW - pad * 2);
  const ih = Math.max(40, boxH - pad * 2);
  const baseR = Math.max(0, cfg.swatchRadius ?? 0);

  if (cfg.layout === 'rows') {
    const sh = (ih - gap * (n - 1)) / n;
    return colors.map((hex, i) => {
      const y = iy + i * (sh + gap);
      const rx = Math.min(baseR, sh / 2);
      return {
        x: ix,
        y,
        w: iw,
        h: sh,
        rx,
        isCircle: false,
        labelX: ix + 20,
        labelY: y + 8,
        labelW: Math.max(40, iw - 40),
        labelH: Math.max(24, sh - 16),
        labelAlign: 'left',
        meta: getPaletteSwatchMeta(hex),
      };
    });
  }

  if (cfg.layout === 'grid') {
    const cols = n <= 2 ? n : n <= 4 ? 2 : 3;
    const rows = Math.ceil(n / cols);
    const cw = (iw - gap * (cols - 1)) / cols;
    const ch = (ih - gap * (rows - 1)) / rows;
    return colors.map((hex, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = ix + col * (cw + gap);
      const y = iy + row * (ch + gap);
      const rx = Math.min(baseR, Math.min(cw, ch) / 2);
      return {
        x,
        y,
        w: cw,
        h: ch,
        rx,
        isCircle: false,
        labelX: x + 12,
        labelY: y + ch * 0.42,
        labelW: Math.max(32, cw - 24),
        labelH: Math.max(28, ch * 0.52),
        labelAlign: 'center',
        meta: getPaletteSwatchMeta(hex),
      };
    });
  }

  if (cfg.layout === 'circles') {
    const colGap = Math.max(12, gap);
    const sw = (iw - colGap * (n - 1)) / n;
    const diam = Math.max(36, Math.min(sw * 0.92, ih * 0.56));
    return colors.map((hex, i) => {
      const colX = ix + i * (sw + colGap);
      const x = colX + (sw - diam) / 2;
      const y = iy + Math.max(4, (ih - diam) * 0.16);
      return {
        x,
        y,
        w: diam,
        h: diam,
        rx: diam / 2,
        isCircle: true,
        labelX: colX + 4,
        labelY: y + diam + 12,
        labelW: Math.max(36, sw - 8),
        labelH: Math.max(32, iy + ih - (y + diam + 12)),
        labelAlign: 'center',
        meta: getPaletteSwatchMeta(hex),
      };
    });
  }

  if (cfg.layout === 'hero-accent' && n > 1) {
    const effGap = Math.max(0, gap);
    const heroW = Math.max(48, (iw - effGap) * 0.52);
    const sideX = ix + heroW + effGap;
    const sideW = Math.max(48, iw - heroW - effGap);
    const restCount = n - 1;
    const sideH = (ih - effGap * (restCount - 1)) / restCount;
    return colors.map((hex, i) => {
      if (i === 0) {
        return {
          x: ix,
          y: iy,
          w: heroW,
          h: ih,
          rx: Math.min(baseR, Math.min(heroW, ih) / 2),
          isCircle: false,
          labelX: ix + 24,
          labelY: iy + ih * 0.56,
          labelW: Math.max(40, heroW - 48),
          labelH: Math.max(40, ih * 0.4),
          labelAlign: 'left',
          meta: getPaletteSwatchMeta(hex),
        };
      }
      const sy = iy + (i - 1) * (sideH + effGap);
      return {
        x: sideX,
        y: sy,
        w: sideW,
        h: sideH,
        rx: Math.min(baseR, Math.min(sideW, sideH) / 2),
        isCircle: false,
        labelX: sideX + 18,
        labelY: sy + 8,
        labelW: Math.max(40, sideW - 36),
        labelH: Math.max(24, sideH - 16),
        labelAlign: 'left',
        meta: getPaletteSwatchMeta(hex),
      };
    });
  }

  // 'columns' or 'pills'
  const colGap = cfg.layout === 'pills' ? Math.max(10, gap) : gap;
  const sw = (iw - colGap * (n - 1)) / n;
  return colors.map((hex, i) => {
    const x = ix + i * (sw + colGap);
    const rx = cfg.layout === 'pills' ? Math.min(sw, ih) / 2 : Math.min(baseR, Math.min(sw, ih) / 2);
    return {
      x,
      y: iy,
      w: sw,
      h: ih,
      rx,
      isCircle: false,
      labelX: x + 10,
      labelY: iy + ih * 0.52,
      labelW: Math.max(32, sw - 20),
      labelH: Math.max(40, ih * 0.44),
      labelAlign: 'center',
      meta: getPaletteSwatchMeta(hex),
    };
  });
}

