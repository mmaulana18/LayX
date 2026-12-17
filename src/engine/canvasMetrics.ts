import { CanvasDimensions, LayoutElement, SizeUnit, TextDirection } from '../types/layout';
import { CANVAS_H, CANVAS_W, clamp } from './mathUtils';

export interface CanvasPreset {
  id: string;
  label: string;
  ratioLabel: string;
  widthPx: number;
  heightPx: number;
  defaultUnit: SizeUnit;
}

export const CANVAS_PRESETS: CanvasPreset[] = [
  { id: '16:9', label: 'Widescreen Deck', ratioLabel: '16:9', widthPx: 1920, heightPx: 1080, defaultUnit: 'px' },
  { id: '4:3', label: 'Classic Slide', ratioLabel: '4:3', widthPx: 1600, heightPx: 1200, defaultUnit: 'px' },
  { id: '1:1', label: 'Square Carousel', ratioLabel: '1:1', widthPx: 1080, heightPx: 1080, defaultUnit: 'px' },
  { id: '4:5', label: 'Social Portrait', ratioLabel: '4:5', widthPx: 1080, heightPx: 1350, defaultUnit: 'px' },
  { id: '9:16', label: 'Vertical Story', ratioLabel: '9:16', widthPx: 1080, heightPx: 1920, defaultUnit: 'px' },
  { id: 'a4-landscape', label: 'A4 Landscape', ratioLabel: '297×210mm', widthPx: 1123, heightPx: 794, defaultUnit: 'mm' },
  { id: 'a4-portrait', label: 'A4 Portrait', ratioLabel: '210×297mm', widthPx: 794, heightPx: 1123, defaultUnit: 'mm' },
];

export const DEFAULT_CANVAS_DIMENSIONS: CanvasDimensions = {
  width: CANVAS_W,
  height: CANVAS_H,
  unit: 'px',
  presetId: '16:9',
};

/** CSS Reference Pixel conversion factors (96 DPI standard) */
const PX_PER_UNIT: Record<SizeUnit, number> = {
  px: 1,
  pt: 96 / 72, // 1.3333 px per pt
  cm: 96 / 2.54, // 37.7953 px per cm
  mm: 96 / 25.4, // 3.7795 px per mm
};

export function pxToUnit(px: number, unit: SizeUnit): number {
  const raw = px / PX_PER_UNIT[unit];
  if (unit === 'px') return Math.round(raw);
  if (unit === 'pt' || unit === 'mm') return Math.round(raw * 10) / 10;
  return Math.round(raw * 100) / 100;
}

export function unitToPx(value: number, unit: SizeUnit): number {
  if (!Number.isFinite(value) || value <= 0) return CANVAS_W;
  const px = Math.round(value * PX_PER_UNIT[unit]);
  return clamp(px, 320, 4096);
}

export function formatDimensionsLabel(dims?: CanvasDimensions): string {
  const d = dims || DEFAULT_CANVAS_DIMENSIONS;
  const w = pxToUnit(d.width, d.unit);
  const h = pxToUnit(d.height, d.unit);
  return `${w} × ${h} ${d.unit}`;
}

export function getSlideDimensions(dims?: CanvasDimensions): CanvasDimensions {
  if (!dims || !dims.width || !dims.height) return DEFAULT_CANVAS_DIMENSIONS;
  return dims;
}

/**
 * Proportionally rescales every element bounding box when switching canvas ratio/dimensions
 * while keeping crisp integer coordinates and clean minimum box safety.
 */
export function rescaleElementsToCanvas(
  elements: LayoutElement[],
  fromW: number,
  fromH: number,
  toW: number,
  toH: number
): LayoutElement[] {
  if (fromW === toW && fromH === toH) return elements;
  const sx = toW / Math.max(1, fromW);
  const sy = toH / Math.max(1, fromH);

  return elements.map((el) => {
    const nextX = Math.round(el.x * sx);
    const nextY = Math.round(el.y * sy);
    const nextW = Math.max(80, Math.round(el.w * sx));
    const nextH = Math.max(48, Math.round(el.h * sy));
    return {
      ...el,
      x: clamp(nextX, 0, Math.max(0, toW - nextW)),
      y: clamp(nextY, 0, Math.max(0, toH - nextH)),
      w: Math.min(toW, nextW),
      h: Math.min(toH, nextH),
    };
  });
}

/**
 * Mirrors all element horizontal coordinates (`x' = canvasW - (x + w)`)
 * and flips explicit left/right alignments when toggling between LTR and RTL.
 */
export function mirrorElementsHorizontal(
  elements: LayoutElement[],
  canvasW: number,
  nextDirection: TextDirection
): LayoutElement[] {
  return elements.map((el) => {
    const mirroredX = Math.max(0, Math.round(canvasW - (el.x + el.w)));
    let nextAlign = el.align;
    if (el.align === 'left') nextAlign = 'right';
    else if (el.align === 'right') nextAlign = 'left';
    else if (!el.align && nextDirection === 'rtl') nextAlign = 'right';
    else if (el.align === undefined && nextDirection === 'ltr') nextAlign = 'left';

    return {
      ...el,
      x: mirroredX,
      align: nextAlign,
    };
  });
}
