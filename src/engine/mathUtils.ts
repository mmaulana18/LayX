import {
  GuideLine,
  GuideOverlayData,
  LayoutElement,
  ProportionSystem,
} from '../types/layout';

export const CANVAS_W = 1920;
export const CANVAS_H = 1080;
export const PHI = 1.61803398875;
export const INV_PHI = 1 / PHI; // ~0.618

/** Mulberry32 deterministic PRNG */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Snap a pixel value to the 8px spatial unit system */
export function snap8(val: number): number {
  return Math.round(val / 8) * 8;
}

/** Clamp a numeric value cleanly between min and max */
export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/** Returns primary split ratio (0..1) corresponding to the chosen proportion system */
export function getPrimarySplitRatio(system: ProportionSystem): number {
  switch (system) {
    case 'golden':
      return INV_PHI; // 0.618 / 0.382
    case 'thirds':
      return 2 / 3; // 0.667 / 0.333
    case 'split-60-40':
      return 0.6;
    case 'split-70-30':
      return 0.7;
    case '12-col':
    default:
      return 7 / 12; // ~0.583 (7 cols / 5 cols)
  }
}

export function getProportionLabel(system: ProportionSystem): string {
  switch (system) {
    case '12-col':
      return '12-Column Grid';
    case 'thirds':
      return 'Rule of Thirds';
    case 'golden':
      return 'Golden Ratio (1:1.618)';
    case 'split-60-40':
      return 'Asymmetric 60 / 40';
    case 'split-70-30':
      return 'Asymmetric 70 / 30';
  }
}

/** Computes visual weight distribution across [TopLeft, TopRight, BottomLeft, BottomRight] */
export function computeQuadrantWeights(
  elements: LayoutElement[]
): [number, number, number, number] {
  const weights: [number, number, number, number] = [0, 0, 0, 0];
  const midX = CANVAS_W / 2;
  const midY = CANVAS_H / 2;

  for (const el of elements) {
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    const areaFactor = (el.w * el.h) / (CANVAS_W * CANVAS_H);
    const fillFactor =
      el.fillType === 'accent'
        ? 2.2
        : el.fillType === 'media'
        ? 1.75
        : el.fillType === 'surfaceAlt'
        ? 1.25
        : el.fillType === 'surface'
        ? 1.0
        : 0.75;
    const score = el.weightScore * (0.4 + areaFactor * 2.5) * fillFactor;

    const right = cx >= midX ? 1 : 0;
    const bottom = cy >= midY ? 2 : 0;
    weights[right + bottom] += score;
  }

  const total = weights.reduce((s, w) => s + w, 0) || 1;
  return [
    Math.round((weights[0] / total) * 100),
    Math.round((weights[1] / total) * 100),
    Math.round((weights[2] / total) * 100),
    Math.round((weights[3] / total) * 100),
  ];
}

/** Builds mathematical overlay guides for Design X-Ray mode */
export function buildGuideOverlay(
  proportionSystem: ProportionSystem,
  margin: number,
  gutter: number,
  elements: LayoutElement[]
): GuideOverlayData {
  const lines: GuideLine[] = [
    { orientation: 'v', position: margin, kind: 'margin', label: `${margin}px` },
    { orientation: 'v', position: CANVAS_W - margin, kind: 'margin' },
    { orientation: 'h', position: margin, kind: 'margin', label: `${margin}px` },
    { orientation: 'h', position: CANVAS_H - margin, kind: 'margin' },
  ];

  const innerW = CANVAS_W - margin * 2;
  const innerH = CANVAS_H - margin * 2;

  if (proportionSystem === '12-col') {
    const colW = (innerW - gutter * 11) / 12;
    for (let i = 1; i < 12; i++) {
      const x = margin + i * colW + (i - 0.5) * gutter;
      lines.push({ orientation: 'v', position: Math.round(x), kind: 'column' });
    }
  } else if (proportionSystem === 'thirds') {
    lines.push(
      { orientation: 'v', position: Math.round(margin + innerW / 3), kind: 'third', label: '1/3' },
      { orientation: 'v', position: Math.round(margin + (innerW * 2) / 3), kind: 'third', label: '2/3' },
      { orientation: 'h', position: Math.round(margin + innerH / 3), kind: 'third', label: '1/3' },
      { orientation: 'h', position: Math.round(margin + (innerH * 2) / 3), kind: 'third', label: '2/3' }
    );
  } else if (proportionSystem === 'golden') {
    lines.push(
      {
        orientation: 'v',
        position: Math.round(margin + innerW * INV_PHI),
        kind: 'golden',
        label: 'φ 0.618',
      },
      {
        orientation: 'v',
        position: Math.round(margin + innerW * (1 - INV_PHI)),
        kind: 'golden',
        label: 'φ 0.382',
      },
      {
        orientation: 'h',
        position: Math.round(margin + innerH * INV_PHI),
        kind: 'golden',
        label: 'φ 0.618',
      },
      {
        orientation: 'h',
        position: Math.round(margin + innerH * (1 - INV_PHI)),
        kind: 'golden',
        label: 'φ 0.382',
      }
    );
  } else {
    const ratio = getPrimarySplitRatio(proportionSystem);
    lines.push(
      {
        orientation: 'v',
        position: Math.round(margin + innerW * ratio),
        kind: 'split',
        label: `${Math.round(ratio * 100)}%`,
      },
      {
        orientation: 'v',
        position: Math.round(margin + innerW * (1 - ratio)),
        kind: 'split',
        label: `${Math.round((1 - ratio) * 100)}%`,
      },
      {
        orientation: 'h',
        position: Math.round(margin + innerH * 0.5),
        kind: 'split',
        label: '50%',
      }
    );
  }

  // Locate primary focal element
  const focalEl =
    elements.find((e) => e.tier === 'hero') ||
    elements.reduce((best, cur) => (cur.w * cur.h > best.w * best.h ? cur : best), elements[0]);

  const focalPoint = focalEl
    ? {
        x: Math.round(focalEl.x + focalEl.w / 2),
        y: Math.round(focalEl.y + focalEl.h / 2),
        label: focalEl.hierarchyTag,
      }
    : { x: CANVAS_W / 2, y: CANVAS_H / 2, label: 'Focal' };

  return {
    proportionSystem,
    margin,
    gutter,
    focalPoint,
    lines,
    quadrantWeights: computeQuadrantWeights(elements),
  };
}
