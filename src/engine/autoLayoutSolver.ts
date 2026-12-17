import { LayoutElement } from '../types/layout';
import { CANVAS_H, CANVAS_W, clamp } from './mathUtils';

export type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface AutoLayoutOptions {
  fixAutoLayout: boolean;
  gutter: number;
  margin: number;
  snap?: number;
  canvasW?: number;
  canvasH?: number;
}

export interface ResizeResult {
  elements: LayoutElement[];
  coupledIds: string[];
}

const MIN_EL_W = 140;
const MIN_EL_H = 72;
const SEAM_ALIGN_TOL = 14;
const SEAM_GAP_EXTRA = 22;

function snapVal(v: number, step: number): number {
  if (step <= 1) return Math.round(v);
  return Math.round(v / step) * step;
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return Math.min(aEnd, bEnd) - Math.max(aStart, bStart) > 8;
}

/**
 * Solves a single-axis horizontal seam resize (East or West edge) with
 * transitive connected-component coupling when `fixAutoLayout` is enabled.
 */
function solveHorizontalAxis(
  elements: LayoutElement[],
  targetId: string,
  edge: 'e' | 'w',
  rawDx: number,
  opts: AutoLayoutOptions
): { elements: LayoutElement[]; coupledIds: string[] } {
  const target = elements.find((e) => e.id === targetId);
  if (!target || Math.abs(rawDx) < 0.5) {
    return { elements, coupledIds: [] };
  }

  const snap = opts.snap ?? 4;
  const dx = snapVal(rawDx, snap);
  if (dx === 0) return { elements, coupledIds: [] };

  const cW = opts.canvasW ?? CANVAS_W;

  // FREEFORM MODE: resize only the target element, clamped to canvas
  if (!opts.fixAutoLayout) {
    const next = elements.map((el) => {
      if (el.id !== targetId) return el;
      if (edge === 'e') {
        const nextW = clamp(el.w + dx, MIN_EL_W, cW - el.x);
        return { ...el, w: Math.round(nextW) };
      }
      const maxRight = el.x + el.w;
      const nextX = clamp(el.x + dx, 0, maxRight - MIN_EL_W);
      return { ...el, x: Math.round(nextX), w: Math.round(maxRight - nextX) };
    });
    return { elements: next, coupledIds: [] };
  }

  // FIX AUTO LAYOUT MODE: Elastic seam coupling
  const gutter = Math.max(8, opts.gutter);
  const margin = Math.max(16, opts.margin);
  const leftIds = new Set<string>();
  const rightIds = new Set<string>();

  let seamLeftEdge: number;
  let seamRightEdge: number;

  if (edge === 'e') {
    leftIds.add(targetId);
    seamLeftEdge = target.x + target.w;
    seamRightEdge = seamLeftEdge + gutter;
  } else {
    rightIds.add(targetId);
    seamRightEdge = target.x;
    seamLeftEdge = seamRightEdge - gutter;
  }

  // Flood-fill connected siblings that share this vertical gutter seam
  let changed = true;
  while (changed) {
    changed = false;

    for (const el of elements) {
      if (leftIds.has(el.id) || rightIds.has(el.id)) continue;

      // Candidate for right side of the seam
      const nearRightSeam =
        el.x >= seamLeftEdge - 6 && el.x <= seamLeftEdge + gutter + SEAM_GAP_EXTRA;
      if (nearRightSeam && leftIds.size > 0) {
        const overlapsLeft = elements.some(
          (l) => leftIds.has(l.id) && rangesOverlap(l.y, l.y + l.h, el.y, el.y + el.h)
        );
        if (overlapsLeft) {
          rightIds.add(el.id);
          changed = true;
          continue;
        }
      }

      // Candidate for left side of the seam
      const elRight = el.x + el.w;
      const nearLeftSeam =
        edge === 'e'
          ? Math.abs(elRight - seamLeftEdge) <= SEAM_ALIGN_TOL
          : elRight >= seamRightEdge - gutter - SEAM_GAP_EXTRA && elRight <= seamRightEdge + 6;
      if (nearLeftSeam && rightIds.size > 0) {
        const overlapsRight = elements.some(
          (r) => rightIds.has(r.id) && rangesOverlap(r.y, r.y + r.h, el.y, el.y + el.h)
        );
        if (overlapsRight) {
          leftIds.add(el.id);
          changed = true;
        }
      }
    }
  }

  // If no neighbor sits on the opposite side of the seam, resize cleanly inside safe margins
  if ((edge === 'e' && rightIds.size === 0) || (edge === 'w' && leftIds.size === 0)) {
    const next = elements.map((el) => {
      if (el.id !== targetId) return el;
      if (edge === 'e') {
        const nextW = clamp(el.w + dx, MIN_EL_W, cW - margin - el.x);
        return { ...el, w: Math.round(nextW) };
      }
      const maxRight = el.x + el.w;
      const nextX = clamp(el.x + dx, margin, maxRight - MIN_EL_W);
      return { ...el, x: Math.round(nextX), w: Math.round(maxRight - nextX) };
    });
    return { elements: next, coupledIds: [] };
  }

  // Compute safe delta bounds across all coupled left & right seam members
  let minDx = -Infinity;
  let maxDx = Infinity;

  for (const el of elements) {
    if (leftIds.has(el.id)) {
      // Left elements change width by +dx
      minDx = Math.max(minDx, MIN_EL_W - el.w);
      maxDx = Math.min(maxDx, cW - margin - (el.x + el.w));
    }
    if (rightIds.has(el.id)) {
      // Right elements shift x by +dx and width by -dx
      minDx = Math.max(minDx, margin - el.x);
      maxDx = Math.min(maxDx, el.w - MIN_EL_W);
    }
  }

  const clampedDx = Math.round(clamp(dx, minDx, maxDx));
  if (clampedDx === 0) {
    return { elements, coupledIds: [] };
  }

  const coupledIds: string[] = [];
  const next = elements.map((el) => {
    if (leftIds.has(el.id)) {
      if (el.id !== targetId) coupledIds.push(el.id);
      return { ...el, w: Math.round(el.w + clampedDx) };
    }
    if (rightIds.has(el.id)) {
      if (el.id !== targetId) coupledIds.push(el.id);
      return {
        ...el,
        x: Math.round(el.x + clampedDx),
        w: Math.round(el.w - clampedDx),
      };
    }
    return el;
  });

  return { elements: next, coupledIds };
}

/**
 * Solves a single-axis vertical seam resize (South or North edge) with
 * transitive connected-component coupling when `fixAutoLayout` is enabled.
 */
function solveVerticalAxis(
  elements: LayoutElement[],
  targetId: string,
  edge: 's' | 'n',
  rawDy: number,
  opts: AutoLayoutOptions
): { elements: LayoutElement[]; coupledIds: string[] } {
  const target = elements.find((e) => e.id === targetId);
  if (!target || Math.abs(rawDy) < 0.5) {
    return { elements, coupledIds: [] };
  }

  const snap = opts.snap ?? 4;
  const dy = snapVal(rawDy, snap);
  if (dy === 0) return { elements, coupledIds: [] };

  const cH = opts.canvasH ?? CANVAS_H;

  // FREEFORM MODE
  if (!opts.fixAutoLayout) {
    const next = elements.map((el) => {
      if (el.id !== targetId) return el;
      if (edge === 's') {
        const nextH = clamp(el.h + dy, MIN_EL_H, cH - el.y);
        return { ...el, h: Math.round(nextH) };
      }
      const maxBottom = el.y + el.h;
      const nextY = clamp(el.y + dy, 0, maxBottom - MIN_EL_H);
      return { ...el, y: Math.round(nextY), h: Math.round(maxBottom - nextY) };
    });
    return { elements: next, coupledIds: [] };
  }

  // FIX AUTO LAYOUT MODE: Elastic vertical seam coupling
  const gutter = Math.max(8, opts.gutter);
  const margin = Math.max(16, opts.margin);
  const topIds = new Set<string>();
  const bottomIds = new Set<string>();

  let seamTopEdge: number;
  let seamBottomEdge: number;

  if (edge === 's') {
    topIds.add(targetId);
    seamTopEdge = target.y + target.h;
    seamBottomEdge = seamTopEdge + gutter;
  } else {
    bottomIds.add(targetId);
    seamBottomEdge = target.y;
    seamTopEdge = seamBottomEdge - gutter;
  }

  let changed = true;
  while (changed) {
    changed = false;

    for (const el of elements) {
      if (topIds.has(el.id) || bottomIds.has(el.id)) continue;

      const nearBottomSeam =
        el.y >= seamTopEdge - 6 && el.y <= seamTopEdge + gutter + SEAM_GAP_EXTRA;
      if (nearBottomSeam && topIds.size > 0) {
        const overlapsTop = elements.some(
          (t) => topIds.has(t.id) && rangesOverlap(t.x, t.x + t.w, el.x, el.x + el.w)
        );
        if (overlapsTop) {
          bottomIds.add(el.id);
          changed = true;
          continue;
        }
      }

      const elBottom = el.y + el.h;
      const nearTopSeam =
        edge === 's'
          ? Math.abs(elBottom - seamTopEdge) <= SEAM_ALIGN_TOL
          : elBottom >= seamBottomEdge - gutter - SEAM_GAP_EXTRA && elBottom <= seamBottomEdge + 6;
      if (nearTopSeam && bottomIds.size > 0) {
        const overlapsBottom = elements.some(
          (b) => bottomIds.has(b.id) && rangesOverlap(b.x, b.x + b.w, el.x, el.x + el.w)
        );
        if (overlapsBottom) {
          topIds.add(el.id);
          changed = true;
        }
      }
    }
  }

  if ((edge === 's' && bottomIds.size === 0) || (edge === 'n' && topIds.size === 0)) {
    const next = elements.map((el) => {
      if (el.id !== targetId) return el;
      if (edge === 's') {
        const nextH = clamp(el.h + dy, MIN_EL_H, cH - margin - el.y);
        return { ...el, h: Math.round(nextH) };
      }
      const maxBottom = el.y + el.h;
      const nextY = clamp(el.y + dy, margin, maxBottom - MIN_EL_H);
      return { ...el, y: Math.round(nextY), h: Math.round(maxBottom - nextY) };
    });
    return { elements: next, coupledIds: [] };
  }

  let minDy = -Infinity;
  let maxDy = Infinity;

  for (const el of elements) {
    if (topIds.has(el.id)) {
      minDy = Math.max(minDy, MIN_EL_H - el.h);
      maxDy = Math.min(maxDy, cH - margin - (el.y + el.h));
    }
    if (bottomIds.has(el.id)) {
      minDy = Math.max(minDy, margin - el.y);
      maxDy = Math.min(maxDy, el.h - MIN_EL_H);
    }
  }

  const clampedDy = Math.round(clamp(dy, minDy, maxDy));
  if (clampedDy === 0) {
    return { elements, coupledIds: [] };
  }

  const coupledIds: string[] = [];
  const next = elements.map((el) => {
    if (topIds.has(el.id)) {
      if (el.id !== targetId) coupledIds.push(el.id);
      return { ...el, h: Math.round(el.h + clampedDy) };
    }
    if (bottomIds.has(el.id)) {
      if (el.id !== targetId) coupledIds.push(el.id);
      return {
        ...el,
        y: Math.round(el.y + clampedDy),
        h: Math.round(el.h - clampedDy),
      };
    }
    return el;
  });

  return { elements: next, coupledIds };
}

/**
 * Resizes `targetId` from a snapshot of `baseElements` using cumulative pointer deltas (dx, dy).
 * When `fixAutoLayout` is true, neighboring elements along the shared gutter seam
 * automatically resize and shift to preserve exact gutter spacing and zero overlap.
 */
export function solveElementResize(
  baseElements: LayoutElement[],
  targetId: string,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  opts: AutoLayoutOptions
): ResizeResult {
  let working = baseElements;
  const coupled = new Set<string>();

  if (handle.includes('e')) {
    const res = solveHorizontalAxis(working, targetId, 'e', dx, opts);
    working = res.elements;
    res.coupledIds.forEach((id) => coupled.add(id));
  } else if (handle.includes('w')) {
    const res = solveHorizontalAxis(working, targetId, 'w', dx, opts);
    working = res.elements;
    res.coupledIds.forEach((id) => coupled.add(id));
  }

  if (handle.includes('s')) {
    const res = solveVerticalAxis(working, targetId, 's', dy, opts);
    working = res.elements;
    res.coupledIds.forEach((id) => coupled.add(id));
  } else if (handle.includes('n')) {
    const res = solveVerticalAxis(working, targetId, 'n', dy, opts);
    working = res.elements;
    res.coupledIds.forEach((id) => coupled.add(id));
  }

  return {
    elements: working,
    coupledIds: Array.from(coupled),
  };
}

/**
 * Moves an element freely (clamped inside the active canvas bounds with crisp grid snapping).
 */
export function solveElementFreeMove(
  baseElements: LayoutElement[],
  targetId: string,
  dx: number,
  dy: number,
  snap = 8,
  canvasW = CANVAS_W,
  canvasH = CANVAS_H
): LayoutElement[] {
  const sdx = snapVal(dx, snap);
  const sdy = snapVal(dy, snap);
  return baseElements.map((el) => {
    if (el.id !== targetId) return el;
    return {
      ...el,
      x: Math.round(clamp(el.x + sdx, 0, canvasW - el.w)),
      y: Math.round(clamp(el.y + sdy, 0, canvasH - el.h)),
    };
  });
}

/**
 * Finds the best swap target element under a dragged pointer point (canvas coords)
 * when Fix Auto Layout is enabled.
 */
export function findSwapTargetId(
  elements: LayoutElement[],
  draggedId: string,
  canvasX: number,
  canvasY: number
): string | null {
  for (const el of elements) {
    if (el.id === draggedId) continue;
    if (
      canvasX >= el.x &&
      canvasX <= el.x + el.w &&
      canvasY >= el.y &&
      canvasY <= el.y + el.h
    ) {
      return el.id;
    }
  }
  return null;
}

/**
 * Swaps bounding boxes (x, y, w, h) between two elements so the grid stays 100% locked.
 */
export function swapElementBounds(
  elements: LayoutElement[],
  idA: string,
  idB: string
): LayoutElement[] {
  const a = elements.find((e) => e.id === idA);
  const b = elements.find((e) => e.id === idB);
  if (!a || !b) return elements;
  return elements.map((el) => {
    if (el.id === idA) {
      return { ...el, x: b.x, y: b.y, w: b.w, h: b.h };
    }
    if (el.id === idB) {
      return { ...el, x: a.x, y: a.y, w: a.w, h: a.h };
    }
    return el;
  });
}

/**
 * Applies numeric Inspector edits (x, y, w, h) cleanly through the Auto Layout solver
 * when `fixAutoLayout` is enabled.
 */
export function solveNumericGeometryEdit(
  elements: LayoutElement[],
  targetId: string,
  field: 'x' | 'y' | 'w' | 'h',
  nextValue: number,
  opts: AutoLayoutOptions
): LayoutElement[] {
  const target = elements.find((e) => e.id === targetId);
  if (!target || Number.isNaN(nextValue)) return elements;

  const cW = opts.canvasW ?? CANVAS_W;
  const cH = opts.canvasH ?? CANVAS_H;

  if (field === 'w') {
    const dx = nextValue - target.w;
    return solveElementResize(elements, targetId, 'e', dx, 0, { ...opts, snap: 1 }).elements;
  }
  if (field === 'h') {
    const dy = nextValue - target.h;
    return solveElementResize(elements, targetId, 's', 0, dy, { ...opts, snap: 1 }).elements;
  }
  if (field === 'x') {
    const clampedX = Math.round(clamp(nextValue, 0, cW - target.w));
    return elements.map((el) => (el.id === targetId ? { ...el, x: clampedX } : el));
  }
  const clampedY = Math.round(clamp(nextValue, 0, cH - target.h));
  return elements.map((el) => (el.id === targetId ? { ...el, y: clampedY } : el));
}
