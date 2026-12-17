import type { CSSProperties } from 'react';
import { AssetCropRect, CustomSvgVectorAsset, LayoutElement } from '../types/layout';
import { renderCustomSvgToDataUri } from './customSvgVectorEngine';

export const EMPTY_CROP: AssetCropRect = { top: 0, right: 0, bottom: 0, left: 0 };
const MIN_CROP_SPAN = 0.1;

export function hasActiveCrop(crop?: AssetCropRect | null): boolean {
  if (!crop) return false;
  return (
    crop.top > 0.002 ||
    crop.right > 0.002 ||
    crop.bottom > 0.002 ||
    crop.left > 0.002
  );
}

export function normalizeCropRect(crop?: Partial<AssetCropRect> | null): AssetCropRect {
  if (!crop) return { ...EMPTY_CROP };
  let top = Math.max(0, Math.min(0.88, Number(crop.top) || 0));
  let bottom = Math.max(0, Math.min(0.88, Number(crop.bottom) || 0));
  let left = Math.max(0, Math.min(0.88, Number(crop.left) || 0));
  let right = Math.max(0, Math.min(0.88, Number(crop.right) || 0));

  if (left + right > 1 - MIN_CROP_SPAN) {
    const excess = left + right - (1 - MIN_CROP_SPAN);
    left = Math.max(0, left - excess / 2);
    right = Math.max(0, right - excess / 2);
  }
  if (top + bottom > 1 - MIN_CROP_SPAN) {
    const excess = top + bottom - (1 - MIN_CROP_SPAN);
    top = Math.max(0, top - excess / 2);
    bottom = Math.max(0, bottom - excess / 2);
  }

  return {
    top: Number(top.toFixed(4)),
    right: Number(right.toFixed(4)),
    bottom: Number(bottom.toFixed(4)),
    left: Number(left.toFixed(4)),
  };
}

/**
 * Returns true if the element contains a visual asset that supports double-click cropping
 * (uploaded SVG vector, free icon, uploaded photo/PNG, or geometric illustration).
 */
export function isCroppableElement(el: LayoutElement): boolean {
  if (el.role === 'custom-svg' && Boolean(el.content.customSvgVector)) return true;
  if (el.role === 'free-icon') return true;
  if (el.role === 'illustration-frame') return true;
  const isPhotoBox =
    el.boxMode === 'photo-frame' ||
    (el.boxMode !== 'shape' && el.role === 'media-placeholder');
  if (isPhotoBox && Boolean(el.content.customImageDataUrl)) return true;
  return false;
}

/**
 * Computes exact CSS positioning for an inner uncropped asset container so that the
 * normalized crop window `[left..1-right, top..1-bottom]` fills 100% of its `overflow-hidden` parent.
 */
export function getCropInnerBoxStyle(crop?: AssetCropRect | null): CSSProperties {
  if (!hasActiveCrop(crop)) {
    return { width: '100%', height: '100%', position: 'relative' };
  }
  const c = normalizeCropRect(crop);
  const cw = Math.max(MIN_CROP_SPAN, 1 - c.left - c.right);
  const ch = Math.max(MIN_CROP_SPAN, 1 - c.top - c.bottom);
  return {
    position: 'absolute',
    width: `${(100 / cw).toFixed(4)}%`,
    height: `${(100 / ch).toFixed(4)}%`,
    left: `${(-(c.left / cw) * 100).toFixed(4)}%`,
    top: `${(-(c.top / ch) * 100).toFixed(4)}%`,
  };
}

/**
 * Computes exact SVG / canvas geometry for placing a cropped asset inside a clipped box `(x, y, w, h)`.
 */
export function getCroppedBoxRect(
  x: number,
  y: number,
  w: number,
  h: number,
  crop?: AssetCropRect | null
): { x: number; y: number; w: number; h: number } {
  if (!hasActiveCrop(crop)) return { x, y, w, h };
  const c = normalizeCropRect(crop);
  const cw = Math.max(MIN_CROP_SPAN, 1 - c.left - c.right);
  const ch = Math.max(MIN_CROP_SPAN, 1 - c.top - c.bottom);
  return {
    x: x - (c.left / cw) * w,
    y: y - (c.top / ch) * h,
    w: w / cw,
    h: h / ch,
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Measures the tight non-empty pixel bounding box inside an offscreen canvas.
 * Handles both alpha-transparent images/SVGs and uniform solid-border images.
 */
function measureTightBoundsFromCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  const { data } = ctx.getImageData(0, 0, w, h);

  // First check if the image has transparent border pixels
  let hasTransparency = false;
  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 32))) {
    if (data[x * 4 + 3] < 245 || data[((h - 1) * w + x) * 4 + 3] < 245) {
      hasTransparency = true;
      break;
    }
  }
  if (!hasTransparency) {
    for (let y = 0; y < h; y += Math.max(1, Math.floor(h / 32))) {
      if (data[y * w * 4 + 3] < 245 || data[(y * w + (w - 1)) * 4 + 3] < 245) {
        hasTransparency = true;
        break;
      }
    }
  }

  // If opaque, sample top-left corner color as potential uniform matte margin
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      const i = rowOff + x * 4;
      const a = data[i + 3];
      let isInk = false;
      if (hasTransparency) {
        isInk = a > 12;
      } else {
        const diff =
          Math.abs(data[i] - bgR) +
          Math.abs(data[i + 1] - bgG) +
          Math.abs(data[i + 2] - bgB);
        isInk = a > 12 && diff > 24;
      }
      if (isInk) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;
  return { minX, minY, maxX, maxY };
}

/**
 * Auto-Trims empty frame/margin inside a user-uploaded SVG vector by rasterizing its
 * current viewBox to an offscreen canvas, measuring the tight ink bounding box, and
 * rewriting the SVG `viewBox` cleanly (preserving `originalViewBox` for Reset).
 */
export async function autoTrimSvgVectorAsset(
  asset: CustomSvgVectorAsset
): Promise<CustomSvgVectorAsset | null> {
  if (typeof document === 'undefined' || typeof DOMParser === 'undefined') return null;

  const parser = new DOMParser();
  const doc = parser.parseFromString(asset.svgMarkup, 'image/svg+xml');
  const svgEl = doc.documentElement as unknown as SVGSVGElement;
  if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg') return null;

  const vbAttr = svgEl.getAttribute('viewBox') || '0 0 100 100';
  const vbNums = vbAttr
    .trim()
    .split(/[\s,]+/)
    .map((n) => parseFloat(n));
  if (vbNums.length !== 4 || vbNums[2] <= 0 || vbNums[3] <= 0) return null;

  const [vbX, vbY, vbW, vbH] = vbNums;
  const maxDim = 512;
  const scale = maxDim / Math.max(vbW, vbH);
  const cw = Math.max(32, Math.round(vbW * scale));
  const ch = Math.max(32, Math.round(vbH * scale));

  const dataUri = renderCustomSvgToDataUri(asset);
  const img = await loadImageElement(dataUri);

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);

  const bounds = measureTightBoundsFromCanvas(ctx, cw, ch);
  if (!bounds) return null;

  // Add tiny 1px breathing pad so anti-aliased strokes never clip
  const padPx = 1;
  const bx0 = Math.max(0, bounds.minX - padPx);
  const by0 = Math.max(0, bounds.minY - padPx);
  const bx1 = Math.min(cw - 1, bounds.maxX + padPx);
  const by1 = Math.min(ch - 1, bounds.maxY + padPx);

  const leftFrac = bx0 / cw;
  const topFrac = by0 / ch;
  const rightFrac = 1 - (bx1 + 1) / cw;
  const bottomFrac = 1 - (by1 + 1) / ch;

  // If margins are already negligible (<1.5% on every side), no trim needed
  if (leftFrac < 0.015 && topFrac < 0.015 && rightFrac < 0.015 && bottomFrac < 0.015) {
    return null;
  }

  const nextX = vbX + leftFrac * vbW;
  const nextY = vbY + topFrac * vbH;
  const nextW = Math.max(vbW * 0.05, vbW * (1 - leftFrac - rightFrac));
  const nextH = Math.max(vbH * 0.05, vbH * (1 - topFrac - bottomFrac));

  svgEl.setAttribute(
    'viewBox',
    `${nextX.toFixed(2)} ${nextY.toFixed(2)} ${nextW.toFixed(2)} ${nextH.toFixed(2)}`
  );

  const nextMarkup = new XMLSerializer().serializeToString(svgEl);
  const nextRatio = Math.max(0.25, Math.min(4, nextW / Math.max(1, nextH)));

  return {
    ...asset,
    originalViewBox: asset.originalViewBox || vbAttr,
    svgMarkup: nextMarkup,
    aspectRatio: nextRatio,
  };
}

/**
 * Restores a trimmed SVG's original un-trimmed `viewBox` if `originalViewBox` was saved.
 */
export function restoreSvgOriginalViewBox(asset: CustomSvgVectorAsset): CustomSvgVectorAsset {
  if (!asset.originalViewBox || typeof DOMParser === 'undefined') return asset;
  const parser = new DOMParser();
  const doc = parser.parseFromString(asset.svgMarkup, 'image/svg+xml');
  const svgEl = doc.documentElement as unknown as SVGSVGElement;
  if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg') return asset;

  svgEl.setAttribute('viewBox', asset.originalViewBox);
  const nums = asset.originalViewBox
    .trim()
    .split(/[\s,]+/)
    .map((n) => parseFloat(n));
  const aspectRatio =
    nums.length === 4 && nums[2] > 0 && nums[3] > 0
      ? Math.max(0.25, Math.min(4, nums[2] / nums[3]))
      : asset.aspectRatio;

  return {
    ...asset,
    svgMarkup: new XMLSerializer().serializeToString(svgEl),
    aspectRatio,
    originalViewBox: undefined,
  };
}

/**
 * Auto-Trims empty transparent or solid-matte margins on a placed photo/PNG inside its
 * rendered box `(boxW, boxH)` with its current `fitMode`, returning normalized `AssetCropRect`.
 */
export async function autoTrimImageElementCrop(
  imageDataUrl: string,
  boxW: number,
  boxH: number,
  fitMode: 'cover' | 'contain',
  alignBottom = false
): Promise<AssetCropRect | null> {
  if (typeof document === 'undefined') return null;

  const img = await loadImageElement(imageDataUrl);
  const natW = img.naturalWidth || img.width || 1;
  const natH = img.naturalHeight || img.height || 1;

  const maxSide = 480;
  const scale = maxSide / Math.max(boxW, boxH, 1);
  const cw = Math.max(32, Math.round(boxW * scale));
  const ch = Math.max(32, Math.round(boxH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, cw, ch);

  const imgRatio = natW / natH;
  const boxRatio = cw / ch;
  let drawW = cw;
  let drawH = ch;
  let drawX = 0;
  let drawY = 0;

  if (fitMode === 'contain') {
    if (imgRatio > boxRatio) {
      drawW = cw;
      drawH = cw / imgRatio;
      drawX = 0;
      drawY = alignBottom ? ch - drawH : (ch - drawH) / 2;
    } else {
      drawH = ch;
      drawW = ch * imgRatio;
      drawX = (cw - drawW) / 2;
      drawY = 0;
    }
  } else {
    if (imgRatio > boxRatio) {
      drawH = ch;
      drawW = ch * imgRatio;
      drawX = (cw - drawW) / 2;
      drawY = 0;
    } else {
      drawW = cw;
      drawH = cw / imgRatio;
      drawX = 0;
      drawY = (ch - drawH) / 2;
    }
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  const bounds = measureTightBoundsFromCanvas(ctx, cw, ch);
  if (!bounds) return null;

  const padPx = 1;
  const bx0 = Math.max(0, bounds.minX - padPx);
  const by0 = Math.max(0, bounds.minY - padPx);
  const bx1 = Math.min(cw - 1, bounds.maxX + padPx);
  const by1 = Math.min(ch - 1, bounds.maxY + padPx);

  const left = bx0 / cw;
  const top = by0 / ch;
  const right = 1 - (bx1 + 1) / cw;
  const bottom = 1 - (by1 + 1) / ch;

  if (left < 0.015 && top < 0.015 && right < 0.015 && bottom < 0.015) {
    return null;
  }

  return normalizeCropRect({ top, right, bottom, left });
}

/**
 * Bakes a cropped raster photo/PNG into a crisp PNG data URL matching the element's exact
 * cropped view for 100% reliable PPTX export across PowerPoint, Keynote, and Google Slides.
 */
export async function renderCroppedImageDataUrlForExport(
  imageDataUrl: string,
  crop: AssetCropRect,
  boxW: number,
  boxH: number,
  fitMode: 'cover' | 'contain',
  alignBottom = false
): Promise<string> {
  if (!hasActiveCrop(crop) || typeof document === 'undefined') return imageDataUrl;
  try {
    const img = await loadImageElement(imageDataUrl);
    const natW = img.naturalWidth || img.width || 1;
    const natH = img.naturalHeight || img.height || 1;

    const maxExportDim = 1400;
    const outScale = Math.min(2, maxExportDim / Math.max(boxW, boxH, 1));
    const outW = Math.max(64, Math.round(boxW * outScale));
    const outH = Math.max(64, Math.round(boxH * outScale));

    const rect = getCroppedBoxRect(0, 0, outW, outH, crop);
    const imgRatio = natW / natH;
    const rectRatio = rect.w / rect.h;

    let drawW = rect.w;
    let drawH = rect.h;
    let drawX = rect.x;
    let drawY = rect.y;

    if (fitMode === 'contain') {
      if (imgRatio > rectRatio) {
        drawW = rect.w;
        drawH = rect.w / imgRatio;
        drawX = rect.x;
        drawY = alignBottom ? rect.y + (rect.h - drawH) : rect.y + (rect.h - drawH) / 2;
      } else {
        drawH = rect.h;
        drawW = rect.h * imgRatio;
        drawX = rect.x + (rect.w - drawW) / 2;
        drawY = rect.y;
      }
    } else {
      if (imgRatio > rectRatio) {
        drawH = rect.h;
        drawW = rect.h * imgRatio;
        drawX = rect.x + (rect.w - drawW) / 2;
        drawY = rect.y;
      } else {
        drawW = rect.w;
        drawH = rect.w / imgRatio;
        drawX = rect.x;
        drawY = rect.y + (rect.h - drawH) / 2;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return imageDataUrl;
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    return canvas.toDataURL('image/png');
  } catch {
    return imageDataUrl;
  }
}
