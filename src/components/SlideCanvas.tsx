import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ElementContent,
  ElementFillType,
  GeneratedSlide,
  LayoutElement,
  PaletteTokens,
} from '../types/layout';
import { clamp } from '../engine/mathUtils';
import {
  computeAdaptiveFontSize as rawComputeAdaptiveFontSize,
  getModularTypeScale,
} from '../engine/typographyEngine';
import { loadAnyGoogleFont } from '../engine/googleFontsCatalog';
import { getSlideDimensions } from '../engine/canvasMetrics';
import { bindDataToCustomSvg, buildNativeChartSvg } from '../engine/svgChartEngine';
import { contrastRatio } from '../engine/colorEngine';
import {
  findSwapTargetId,
  ResizeHandle,
  solveElementFreeMove,
  solveElementResize,
  swapElementBounds,
} from '../engine/autoLayoutSolver';
import { getContrastColorsForHex, resolveElementDisplayContent } from '../engine/colorSpecimenEngine';
import { buildFreeIconSvg } from '../engine/freeElementCatalog';
import { renderCustomSvgToDataUri } from '../engine/customSvgVectorEngine';
import {
  getCropInnerBoxStyle,
  hasActiveCrop,
  isCroppableElement,
  normalizeCropRect,
} from '../engine/assetCropEngine';
import {
  createDefaultPaletteBoxConfig,
  getPaletteSwatchMeta,
} from '../engine/colorPaletteBoxEngine';
import { buildCssGradient } from '../engine/gradientEngine';
import { buildElementEffectsCss } from '../engine/effectsEngine';

interface SlideCanvasProps {
  slide: GeneratedSlide;
  showXRay?: boolean;
  interactive?: boolean;
  fitContainer?: boolean;
  frameless?: boolean;
  zoom?: number;
  onZoomChange?: (nextZoom: number) => void;
  fixAutoLayout?: boolean;
  selectedElementId?: string | null;
  selectedElementIds?: string[];
  onSelectElement?: (id: string | null) => void;
  onSelectElements?: (ids: string[]) => void;
  onUpdateElementContent?: (elementId: string, patch: Partial<ElementContent>) => void;
  onElementsChange?: (nextElements: LayoutElement[]) => void;
  onStartHistoryBatch?: () => void;
  croppingElementId?: string | null;
  onCroppingElementChange?: (id: string | null) => void;
  onAutoTrimElement?: (elementId: string) => void;
  onResetElementCrop?: (elementId: string) => void;
  onContextMenuCanvas?: (info: { clientX: number; clientY: number; elementId: string | null }) => void;
  pageNumberText?: string | null;
  className?: string;
}

const RESIZE_HANDLES: {
  id: ResizeHandle;
  leftPct: number;
  topPct: number;
  cursor: string;
}[] = [
  { id: 'nw', leftPct: 0, topPct: 0, cursor: 'nwse-resize' },
  { id: 'n', leftPct: 50, topPct: 0, cursor: 'ns-resize' },
  { id: 'ne', leftPct: 100, topPct: 0, cursor: 'nesw-resize' },
  { id: 'e', leftPct: 100, topPct: 50, cursor: 'ew-resize' },
  { id: 'se', leftPct: 100, topPct: 100, cursor: 'nwse-resize' },
  { id: 's', leftPct: 50, topPct: 100, cursor: 'ns-resize' },
  { id: 'sw', leftPct: 0, topPct: 100, cursor: 'nesw-resize' },
  { id: 'w', leftPct: 0, topPct: 50, cursor: 'ew-resize' },
];

function resolveElementColors(
  fillType: ElementFillType,
  palette: PaletteTokens,
  customBgHex?: string,
  inkTone?: LayoutElement['inkTone']
) {
  if (customBgHex && customBgHex.trim()) {
    const c = getContrastColorsForHex(customBgHex);
    return {
      bg: c.bg,
      text: c.text,
      muted: c.muted,
      mutedOpacity: 0.85,
      accent: c.accent,
      isFilled: true,
    };
  }
  switch (fillType) {
    case 'accent':
      return {
        bg: palette.accent,
        text: palette.textOnAccent,
        muted: palette.textOnAccent,
        mutedOpacity: 0.78,
        accent: palette.textOnAccent,
        isFilled: true,
      };
    case 'accentSoft':
      return {
        bg: palette.accentSoft,
        text: palette.textOnAccentSoft,
        muted: palette.textOnAccentSoft,
        mutedOpacity: 0.72,
        accent: palette.accent,
        isFilled: true,
      };
    case 'surface':
      return {
        bg: palette.surface,
        text: palette.textOnSurface,
        muted: palette.mutedOnSurface,
        mutedOpacity: 1,
        accent: palette.accent,
        isFilled: true,
      };
    case 'surfaceAlt':
      return {
        bg: palette.surfaceAlt,
        text: palette.textOnSurface,
        muted: palette.mutedOnSurface,
        mutedOpacity: 1,
        accent: palette.accent,
        isFilled: true,
      };
    case 'media':
      return {
        bg: palette.surfaceAlt,
        text: palette.textOnSurface,
        muted: palette.mutedOnSurface,
        mutedOpacity: 1,
        accent: palette.accent,
        isFilled: true,
      };
    case 'none':
    default:
      if (inkTone === 'accent') {
        return {
          bg: 'transparent',
          text: palette.textOnAccent,
          muted: palette.textOnAccent,
          mutedOpacity: 0.78,
          accent: palette.textOnAccent,
          isFilled: false,
        };
      }
      if (inkTone === 'accentSoft') {
        return {
          bg: 'transparent',
          text: palette.textOnAccentSoft,
          muted: palette.textOnAccentSoft,
          mutedOpacity: 0.74,
          accent: palette.accent,
          isFilled: false,
        };
      }
      return {
        bg: 'transparent',
        text: palette.textOnBg,
        muted: palette.mutedOnBg,
        mutedOpacity: 1,
        accent: palette.accent,
        isFilled: false,
      };
  }
}

function getPrimitiveColor(
  colorRole: 'accent' | 'accentSoft' | 'text' | 'surfaceAlt' | 'border',
  palette: PaletteTokens,
  textFallback: string
): string {
  switch (colorRole) {
    case 'accent':
      return palette.accent;
    case 'accentSoft':
      return palette.accentSoft;
    case 'surfaceAlt':
      return palette.surface;
    case 'border':
      return palette.border;
    case 'text':
    default:
      return textFallback;
  }
}

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  slide,
  showXRay = false,
  interactive = false,
  fitContainer = false,
  frameless = false,
  zoom = 1,
  onZoomChange,
  fixAutoLayout = true,
  selectedElementId = null,
  selectedElementIds,
  onSelectElement,
  onSelectElements,
  onUpdateElementContent,
  onElementsChange,
  onStartHistoryBatch,
  croppingElementId: controlledCroppingId,
  onCroppingElementChange,
  onAutoTrimElement,
  onResetElementCrop,
  onContextMenuCanvas,
  pageNumberText = null,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const slideSurfaceRef = useRef<HTMLDivElement>(null);
  const marqueeJustFinishedRef = useRef(false);
  const [fitScale, setFitScale] = useState(0.5);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [marqueeRect, setMarqueeRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [internalCroppingId, setInternalCroppingId] = useState<string | null>(null);

  const activeSelectedIds = React.useMemo(
    () =>
      selectedElementIds !== undefined
        ? selectedElementIds
        : selectedElementId
        ? [selectedElementId]
        : [],
    [selectedElementIds, selectedElementId]
  );

  const selectIds = useCallback(
    (ids: string[]) => {
      const unique = Array.from(new Set(ids));
      if (onSelectElements) {
        onSelectElements(unique);
      } else {
        onSelectElement?.(unique.length > 0 ? unique[unique.length - 1] : null);
      }
    },
    [onSelectElement, onSelectElements]
  );

  const resolveGroupSelectionIds = useCallback(
    (elId: string, list: LayoutElement[]): string[] => {
      const found = list.find((item) => item.id === elId);
      if (!found) return [elId];
      if (found.groupId) {
        return list.filter((item) => item.groupId === found.groupId).map((item) => item.id);
      }
      return [elId];
    },
    []
  );

  const activeCroppingId =
    controlledCroppingId !== undefined ? controlledCroppingId : internalCroppingId;
  const setActiveCroppingId = useCallback(
    (nextId: string | null) => {
      if (onCroppingElementChange) {
        onCroppingElementChange(nextId);
      } else {
        setInternalCroppingId(nextId);
      }
    },
    [onCroppingElementChange]
  );

  // Auto-exit Crop Mode if selection switches away or user hits Enter/Escape
  useEffect(() => {
    if (activeCroppingId && selectedElementId !== activeCroppingId) {
      setActiveCroppingId(null);
    }
  }, [activeCroppingId, selectedElementId, setActiveCroppingId]);

  useEffect(() => {
    if (!activeCroppingId) return;
    const onCropKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        setActiveCroppingId(null);
      }
    };
    window.addEventListener('keydown', onCropKey);
    return () => window.removeEventListener('keydown', onCropKey);
  }, [activeCroppingId, setActiveCroppingId]);

  // Live interaction feedback states
  const [activeAction, setActiveAction] = useState<'idle' | 'resizing' | 'moving'>('idle');
  const [coupledIds, setCoupledIds] = useState<string[]>([]);
  const [swapTargetId, setSwapTargetId] = useState<string | null>(null);
  const [dragGhostOffset, setDragGhostOffset] = useState<{ id: string; dx: number; dy: number } | null>(
    null
  );
  const [fileDragOverId, setFileDragOverId] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const pendingPhotoElIdRef = useRef<string | null>(null);

  const isPhotoFrameEl = (el: LayoutElement): boolean => {
    if (el.boxMode === 'photo-frame') return true;
    if (el.boxMode === 'shape' || el.boxMode === 'color-palette') return false;
    return el.role === 'media-placeholder';
  };

  const applyPhotoFileToElement = (elId: string, file: File) => {
    if (!onUpdateElementContent && !onElementsChange) return;
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|svg)$/i.test(file.name)) return;
    const isLikelyTransparent =
      /png|webp|svg|gif/i.test(file.type) || /\.(png|webp|svg|gif)$/i.test(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        onStartHistoryBatch?.();
        if (onElementsChange) {
          const nextElements = latestRef.current.elements.map((item) => {
            if (item.id !== elId) return item;
            return {
              ...item,
              ...(isLikelyTransparent
                ? {
                    fillType: 'none' as ElementFillType,
                    customBgHex: undefined,
                    gradient: undefined,
                    photoFit: 'contain' as const,
                  }
                : {}),
              content: {
                ...item.content,
                customImageDataUrl: dataUrl,
                originalImageDataUrl: dataUrl,
                bgRemoved: false,
                mediaLabel: file.name,
              },
            };
          });
          onElementsChange(nextElements);
        } else if (onUpdateElementContent) {
          onUpdateElementContent(elId, {
            customImageDataUrl: dataUrl,
            originalImageDataUrl: dataUrl,
            bgRemoved: false,
            mediaLabel: file.name,
          });
        }
        onSelectElement?.(elId);
      }
    };
    reader.readAsDataURL(file);
  };

  const { dna, elements, guides } = slide;
  const { palette } = dna;
  const dims = getSlideDimensions(slide.dimensions);
  const canvasW = dims.width;
  const canvasH = dims.height;
  const isRtl = slide.direction === 'rtl';
  const typeScale = getModularTypeScale(dna.typeScale);

  const effectiveZoom = fitContainer ? clamp(zoom, 0.35, 3.0) : 1;
  const effectiveScale = fitScale * effectiveZoom;

  // Keep latest values accessible in window pointer listeners without rebinding
  const latestRef = useRef({
    elements,
    effectiveScale,
    effectiveZoom,
    fixAutoLayout,
    gutter: dna.gutter,
    margin: dna.margin,
    canvasW,
    canvasH,
    onElementsChange,
    onStartHistoryBatch,
    onZoomChange,
    pan,
  });
  latestRef.current = {
    elements,
    effectiveScale,
    effectiveZoom,
    fixAutoLayout,
    gutter: dna.gutter,
    margin: dna.margin,
    canvasW,
    canvasH,
    onElementsChange,
    onStartHistoryBatch,
    onZoomChange,
    pan,
  };

  // Preload deck fonts + any per-element overridden Google fonts (supports all 1,700+ Google Fonts)
  useEffect(() => {
    loadAnyGoogleFont(dna.headingFont);
    loadAnyGoogleFont(dna.bodyFont);
    elements.forEach((el) => {
      if (el.headingFontOverride) loadAnyGoogleFont(el.headingFontOverride);
      if (el.bodyFontOverride) loadAnyGoogleFont(el.bodyFontOverride);
    });
  }, [dna.headingFont, dna.bodyFont, elements]);

  // Fit-to-container observer
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const updateScale = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFitScale(Math.min(rect.width / canvasW, rect.height / canvasH));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(node);
    return () => ro.disconnect();
  }, [canvasW, canvasH]);

  // Reset pan automatically when zoomed back to Fit (<= 1.01)
  useEffect(() => {
    if (effectiveZoom <= 1.01) {
      setPan({ x: 0, y: 0 });
    }
  }, [effectiveZoom]);

  // Trackpad pinch zoom (Ctrl/Cmd + wheel) & two-finger pan when zoomed in
  useEffect(() => {
    const node = containerRef.current;
    if (!node || !interactive || !fitContainer) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const factor = Math.exp(-e.deltaY * 0.0045);
        const nextZoom = Number(clamp(latestRef.current.effectiveZoom * factor, 0.35, 3.0).toFixed(3));
        latestRef.current.onZoomChange?.(nextZoom);
        return;
      }

      if (latestRef.current.effectiveZoom > 1.01) {
        e.preventDefault();
        setPan((prev) => ({
          x: clamp(prev.x - e.deltaX, -1400, 1400),
          y: clamp(prev.y - e.deltaY, -900, 900),
        }));
      }
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => node.removeEventListener('wheel', handleWheel);
  }, [interactive, fitContainer]);

  // Hold Space while zoomed in to activate Hand Pan cursor
  useEffect(() => {
    if (!interactive || !fitContainer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space' && latestRef.current.effectiveZoom > 1.01) {
        e.preventDefault();
        setIsSpaceHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceHeld(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [interactive, fitContainer]);

  // Pan stage via Space+Drag / Middle-Mouse / Alt+Drag, OR Marquee Multi-Select via Left-Drag on background
  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || !fitContainer) return;
      const shouldPan = e.button === 1 || (e.button === 0 && (isSpaceHeld || e.altKey));
      if (shouldPan) {
        e.preventDefault();
        e.stopPropagation();
        setIsPanning(true);
        const startX = e.clientX;
        const startY = e.clientY;
        const originPan = { ...latestRef.current.pan };

        const onMove = (ev: PointerEvent) => {
          setPan({
            x: clamp(originPan.x + (ev.clientX - startX), -1400, 1400),
            y: clamp(originPan.y + (ev.clientY - startY), -900, 900),
          });
        };
        const onUp = () => {
          setIsPanning(false);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      // Left-button drag on empty canvas starts Marquee Multi-Select
      if (e.button === 0 && slideSurfaceRef.current) {
        const rect = slideSurfaceRef.current.getBoundingClientRect();
        const sc = latestRef.current.effectiveScale || 0.5;
        const startX = (e.clientX - rect.left) / sc;
        const startY = (e.clientY - rect.top) / sc;
        let isMarquee = false;

        const onMove = (ev: PointerEvent) => {
          const curX = (ev.clientX - rect.left) / sc;
          const curY = (ev.clientY - rect.top) / sc;
          if (!isMarquee && Math.hypot(curX - startX, curY - startY) < 6) return;
          isMarquee = true;
          const mx = Math.min(startX, curX);
          const my = Math.min(startY, curY);
          const mw = Math.abs(curX - startX);
          const mh = Math.abs(curY - startY);
          setMarqueeRect({ x: mx, y: my, w: mw, h: mh });

          const hits = latestRef.current.elements
            .filter(
              (el) =>
                el.x < mx + mw &&
                el.x + el.w > mx &&
                el.y < my + mh &&
                el.y + el.h > my
            )
            .map((el) => el.id);
          selectIds(hits);
        };

        const onUp = () => {
          if (isMarquee) {
            marqueeJustFinishedRef.current = true;
            setTimeout(() => {
              marqueeJustFinishedRef.current = false;
            }, 60);
          }
          setMarqueeRect(null);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      }
    },
    [fitContainer, interactive, isSpaceHeld, selectIds]
  );

  // 8-Handle Resize with Elastic Auto-Layout Coupling
  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent, el: LayoutElement, handle: ResizeHandle) => {
      if (!interactive || !latestRef.current.onElementsChange) return;
      e.preventDefault();
      e.stopPropagation();
      onSelectElement?.(el.id);

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const baseElements = latestRef.current.elements.map((item) => ({ ...item }));
      let startedHistory = false;

      setActiveAction('resizing');

      const onMove = (ev: PointerEvent) => {
        const sc = latestRef.current.effectiveScale || 0.5;
        const dx = (ev.clientX - startClientX) / sc;
        const dy = (ev.clientY - startClientY) / sc;
        if (!startedHistory && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
          startedHistory = true;
          latestRef.current.onStartHistoryBatch?.();
        }
        const res = solveElementResize(baseElements, el.id, handle, dx, dy, {
          fixAutoLayout: el.freeform ? false : latestRef.current.fixAutoLayout,
          gutter: latestRef.current.gutter,
          margin: latestRef.current.margin,
          snap: 4,
          canvasW: latestRef.current.canvasW,
          canvasH: latestRef.current.canvasH,
        });
        setCoupledIds(res.coupledIds);
        latestRef.current.onElementsChange?.(res.elements);
      };

      const onUp = () => {
        setActiveAction('idle');
        setCoupledIds([]);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [interactive, onSelectElement]
  );

  // Interactive Crop Handle & Pan Dragging
  const handleCropDragPointerDown = useCallback(
    (
      e: React.PointerEvent,
      el: LayoutElement,
      mode: ResizeHandle | 'pan'
    ) => {
      if (!interactive || !latestRef.current.onElementsChange) return;
      e.preventDefault();
      e.stopPropagation();

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const originCrop = normalizeCropRect(el.crop);
      const baseElements = latestRef.current.elements.map((item) => ({ ...item }));
      const elW = Math.max(20, el.w);
      const elH = Math.max(20, el.h);
      const minSpan = 0.1;
      let startedHistory = false;

      const onMove = (ev: PointerEvent) => {
        const sc = latestRef.current.effectiveScale || 0.5;
        const dxFrac = (ev.clientX - startClientX) / sc / elW;
        const dyFrac = (ev.clientY - startClientY) / sc / elH;
        if (!startedHistory && (Math.abs(ev.clientX - startClientX) > 2 || Math.abs(ev.clientY - startClientY) > 2)) {
          startedHistory = true;
          latestRef.current.onStartHistoryBatch?.();
        }

        let { top, right, bottom, left } = originCrop;

        if (mode === 'pan') {
          const spanX = 1 - left - right;
          const spanY = 1 - top - bottom;
          const nextLeft = clamp(left + dxFrac, 0, Math.max(0, 1 - spanX));
          const nextTop = clamp(top + dyFrac, 0, Math.max(0, 1 - spanY));
          left = nextLeft;
          right = Math.max(0, 1 - nextLeft - spanX);
          top = nextTop;
          bottom = Math.max(0, 1 - nextTop - spanY);
        } else {
          if (mode.includes('w')) {
            left = clamp(originCrop.left + dxFrac, 0, Math.max(0, 1 - originCrop.right - minSpan));
          }
          if (mode.includes('e')) {
            right = clamp(originCrop.right - dxFrac, 0, Math.max(0, 1 - originCrop.left - minSpan));
          }
          if (mode.includes('n')) {
            top = clamp(originCrop.top + dyFrac, 0, Math.max(0, 1 - originCrop.bottom - minSpan));
          }
          if (mode.includes('s')) {
            bottom = clamp(originCrop.bottom - dyFrac, 0, Math.max(0, 1 - originCrop.top - minSpan));
          }
        }

        const nextCrop = normalizeCropRect({ top, right, bottom, left });
        const nextEls = baseElements.map((item) =>
          item.id === el.id ? { ...item, crop: nextCrop } : item
        );
        latestRef.current.onElementsChange?.(nextEls);
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [interactive]
  );

  // Direct Drag-to-Move (Freeform) or Drag-to-Swap Slot (Fix Auto Layout ON)
  const handleElementPointerDown = useCallback(
    (e: React.PointerEvent, el: LayoutElement) => {
      if (!interactive || !latestRef.current.onElementsChange) return;
      if (e.button !== 0 || isSpaceHeld || e.altKey) return;
      if (activeCroppingId === el.id) {
        e.stopPropagation();
        return;
      }

      // Never hijack clicks inside inline-editable text nodes
      const target = e.target as HTMLElement | null;
      if (target?.closest('[contenteditable="true"]')) {
        return;
      }

      e.stopPropagation();
      if (el.locked) {
        selectIds([el.id]);
        return;
      }
      const baseElements = latestRef.current.elements.map((item) => ({ ...item }));
      const groupIds = resolveGroupSelectionIds(el.id, baseElements);

      let nextSelection: string[];
      if (e.shiftKey) {
        const allInSelection = groupIds.every((id) => activeSelectedIds.includes(id));
        if (allInSelection) {
          nextSelection = activeSelectedIds.filter((id) => !groupIds.includes(id));
        } else {
          nextSelection = Array.from(new Set([...activeSelectedIds, ...groupIds]));
        }
        selectIds(nextSelection);
        return;
      }

      if (activeSelectedIds.includes(el.id) && activeSelectedIds.length > 1) {
        nextSelection = activeSelectedIds;
      } else {
        nextSelection = groupIds;
        selectIds(nextSelection);
      }

      const dragIds = nextSelection.length > 0 ? nextSelection : [el.id];
      const dragIdSet = new Set(dragIds);
      const isMultiDrag = dragIds.length > 1;

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      let dragging = false;
      let startedHistory = false;
      let activeSwapTarget: string | null = null;

      const onMove = (ev: PointerEvent) => {
        const dist = Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY);
        if (!dragging && dist < 5) return;

        if (!dragging) {
          dragging = true;
          setActiveAction('moving');
        }

        const sc = latestRef.current.effectiveScale || 0.5;
        const dx = (ev.clientX - startClientX) / sc;
        const dy = (ev.clientY - startClientY) / sc;

        if (isMultiDrag) {
          if (!startedHistory) {
            startedHistory = true;
            latestRef.current.onStartHistoryBatch?.();
          }
          const snapDx = Math.round(dx / 8) * 8;
          const snapDy = Math.round(dy / 8) * 8;
          const cw = latestRef.current.canvasW;
          const ch = latestRef.current.canvasH;
          const next = baseElements.map((item) => {
            if (!dragIdSet.has(item.id)) return item;
            return {
              ...item,
              freeform: true,
              x: clamp(Math.round(item.x + snapDx), -item.w + 32, cw - 32),
              y: clamp(Math.round(item.y + snapDy), -item.h + 32, ch - 32),
            };
          });
          latestRef.current.onElementsChange?.(next);
        } else if (el.freeform || !latestRef.current.fixAutoLayout) {
          if (!startedHistory) {
            startedHistory = true;
            latestRef.current.onStartHistoryBatch?.();
          }
          const next = solveElementFreeMove(
            baseElements,
            el.id,
            dx,
            dy,
            8,
            latestRef.current.canvasW,
            latestRef.current.canvasH
          );
          latestRef.current.onElementsChange?.(next);
        } else {
          // Elastic Swap-Slot drag in Fix Auto Layout mode
          setDragGhostOffset({ id: el.id, dx, dy });
          const centerCanvasX = el.x + el.w / 2 + dx;
          const centerCanvasY = el.y + el.h / 2 + dy;
          activeSwapTarget = findSwapTargetId(baseElements, el.id, centerCanvasX, centerCanvasY);
          setSwapTargetId(activeSwapTarget);
        }
      };

      const onUp = () => {
        if (!isMultiDrag && dragging && latestRef.current.fixAutoLayout && activeSwapTarget) {
          latestRef.current.onStartHistoryBatch?.();
          const swapped = swapElementBounds(baseElements, el.id, activeSwapTarget);
          latestRef.current.onElementsChange?.(swapped);
        }
        setActiveAction('idle');
        setSwapTargetId(null);
        setDragGhostOffset(null);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [activeCroppingId, activeSelectedIds, interactive, isSpaceHeld, resolveGroupSelectionIds, selectIds]
  );

  const editableProps = (
    elId: string,
    field: keyof ElementContent,
    currentVal?: string
  ): React.HTMLAttributes<HTMLElement> & { 'data-hex-code'?: string } => {
    const hexAttr =
      field === 'eyebrow' && currentVal?.startsWith('#') ? { 'data-hex-code': 'true' } : {};
    if (!interactive || !onUpdateElementContent) return hexAttr;
    return {
      ...hexAttr,
      contentEditable: true,
      suppressContentEditableWarning: true,
      onPointerDown: (e) => {
        if (isSpaceHeld || e.altKey || e.button === 1) return;
        e.stopPropagation();
        selectIds([elId]);
      },
      onClick: (e) => {
        e.stopPropagation();
        onSelectElement?.(elId);
      },
      onKeyDown: (e) => {
        if (e.key === 'Escape') {
          e.currentTarget.blur();
        }
        e.stopPropagation();
      },
      onBlur: (e) => {
        const nextText = (e.currentTarget.textContent || '').trim();
        if (nextText !== (currentVal || '').trim()) {
          onUpdateElementContent(elId, { [field]: nextText });
        }
      },
      className:
        'outline-none focus:ring-2 focus:ring-[#2563EB]/60 focus:bg-[#2563EB]/5 rounded-sm cursor-text select-text',
    };
  };

  const editableCustomProps = (
    elId: string,
    currentVal: string | undefined,
    onCommit: (nextVal: string) => void
  ): React.HTMLAttributes<HTMLElement> => {
    if (!interactive || !onUpdateElementContent) return {};
    return {
      contentEditable: true,
      suppressContentEditableWarning: true,
      onPointerDown: (e) => {
        if (isSpaceHeld || e.altKey || e.button === 1) return;
        e.stopPropagation();
        selectIds([elId]);
      },
      onClick: (e) => {
        e.stopPropagation();
        onSelectElement?.(elId);
      },
      onKeyDown: (e) => {
        if (e.key === 'Escape') {
          e.currentTarget.blur();
        }
        e.stopPropagation();
      },
      onBlur: (e) => {
        const nextText = (e.currentTarget.textContent || '').trim();
        if (nextText !== (currentVal || '').trim()) {
          onCommit(nextText);
        }
      },
      className:
        'outline-none focus:ring-2 focus:ring-[#2563EB]/60 focus:bg-[#2563EB]/5 rounded-sm cursor-text select-text',
    };
  };

  const specimenActive = slide.specimenMode !== false;

  const renderElementInner = (rawEl: LayoutElement) => {
    const el: LayoutElement = {
      ...rawEl,
      content: resolveElementDisplayContent(rawEl, palette, specimenActive),
    };
    const colors = resolveElementColors(
      el.fillType,
      palette,
      el.gradient?.stops?.[0]?.color || el.customBgHex,
      el.inkTone
    );
    const fScale = el.fontScale ?? 1;
    const computeAdaptiveFontSize = (
      opts: Parameters<typeof rawComputeAdaptiveFontSize>[0]
    ): number => Math.max(12, Math.round(rawComputeAdaptiveFontSize(opts) * fScale));

    const padX = Math.round(Math.min(52, Math.max(24, el.w * 0.065)));
    const padY = Math.round(Math.min(44, Math.max(20, el.h * 0.08)));
    const alignClass =
      el.align === 'center'
        ? 'items-center text-center'
        : el.align === 'right' || (!el.align && isRtl)
        ? 'items-end text-right'
        : 'items-start text-left';
    const vJustifyClass =
      el.vAlign === 'top'
        ? 'justify-start gap-4'
        : el.vAlign === 'center'
        ? 'justify-center gap-4'
        : el.vAlign === 'bottom'
        ? 'justify-end gap-4'
        : 'justify-between';

    const activeHeadingFont = el.headingFontOverride || dna.headingFont;
    const activeBodyFont = el.bodyFontOverride || dna.bodyFont;
    const activeTextColor = el.textColorOverride || colors.text;
    const activeMutedColor = el.textColorOverride || colors.muted;
    const isHexEyebrow =
      Boolean(el.content.eyebrow && /^#[0-9A-Fa-f]{3,8}$/.test(el.content.eyebrow.trim()));

    const headingStyle: React.CSSProperties = {
      fontFamily: `'${activeHeadingFont}', sans-serif`,
      color: activeTextColor,
      lineHeight: el.lineHeightOverride ?? 1.12,
      letterSpacing:
        el.letterSpacingOverride !== undefined ? `${el.letterSpacingOverride}em` : '-0.02em',
    };

    const bodyStyle: React.CSSProperties = {
      fontFamily: `'${activeBodyFont}', sans-serif`,
      color: activeMutedColor,
      opacity: colors.mutedOpacity,
      lineHeight: el.lineHeightOverride ?? 1.48,
      letterSpacing:
        el.letterSpacingOverride !== undefined ? `${el.letterSpacingOverride}em` : undefined,
    };

    const eyebrowStyle: React.CSSProperties = {
      fontFamily: isHexEyebrow
        ? `'IBM Plex Mono', monospace`
        : `'${activeBodyFont}', sans-serif`,
      color: el.textColorOverride || (el.fillType === 'accent' ? colors.text : colors.accent),
      opacity: el.fillType === 'accent' ? 0.85 : 1,
      fontSize: `${Math.round(Math.max(15, Math.min(20, typeScale.eyebrow)) * fScale)}px`,
      fontWeight: 600,
      letterSpacing: isHexEyebrow ? '0.06em' : '0.08em',
      fontVariantNumeric: 'tabular-nums',
      textTransform: isHexEyebrow ? 'uppercase' : undefined,
    };

    // 0. UNIVERSAL PHOTO FRAME MODE (Any Editorial / Bento box switched to Photo Frame)
    if (el.boxMode === 'photo-frame') {
      const isPortraitCutout = el.content.mediaStyle === 'portrait-cutout';
      const fitMode = el.photoFit || (isPortraitCutout ? 'contain' : 'cover');
      const ratioLabel = `${(el.w / Math.max(1, el.h)).toFixed(2)}:1`;

      if (el.content.customImageDataUrl) {
        const effectiveCrop = activeCroppingId === el.id ? undefined : el.crop;
        return (
          <div className="w-full h-full relative overflow-hidden">
            <div
              className="flex items-end justify-center"
              style={getCropInnerBoxStyle(effectiveCrop)}
            >
              <img
                src={el.content.customImageDataUrl}
                alt={el.content.mediaLabel || 'Placed photo'}
                className={
                  isPortraitCutout && !el.photoFit
                    ? 'w-full h-full object-contain object-bottom pointer-events-none select-none'
                    : fitMode === 'contain'
                    ? 'w-full h-full object-contain pointer-events-none select-none'
                    : 'w-full h-full object-cover pointer-events-none select-none'
                }
                draggable={false}
              />
            </div>
          </div>
        );
      }

      if (!isPortraitCutout) {
        const isCompactBox = el.w < 340 || el.h < 220;
        const iconSize = isCompactBox ? 36 : 52;
        return (
          <div
            className="w-full h-full relative flex flex-col items-center justify-center text-center select-none"
            style={{ padding: isCompactBox ? '16px' : '28px' }}
          >
            {/* Clean dashed inner photo frame border */}
            <div
              className="absolute inset-3 pointer-events-none"
              style={{
                borderRadius: `${Math.max(4, (el.cornerRadiusOverride ?? dna.cornerRadius) - 4)}px`,
                border: `2px dashed ${palette.border}`,
              }}
            />

            {/* Minimalist editorial photo frame glyph */}
            <svg
              width={iconSize}
              height={iconSize}
              viewBox="0 0 48 48"
              fill="none"
              className="pointer-events-none mb-3"
            >
              <rect
                x="5"
                y="9"
                width="38"
                height="30"
                rx="6"
                stroke={palette.accent}
                strokeWidth="2.4"
                fill={palette.accentSoft}
                fillOpacity="0.45"
              />
              <circle cx="17" cy="19" r="3.5" fill={palette.accent} />
              <path
                d="M8 34 L19 23 L27 31 L33 25 L41 34"
                stroke={palette.accent}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div
              className="pointer-events-none"
              style={{
                fontFamily: `'${activeHeadingFont}', sans-serif`,
                fontSize: isCompactBox ? '19px' : '24px',
                fontWeight: 600,
                color: colors.text,
                lineHeight: 1.2,
              }}
            >
              Drop Photo Here
            </div>

            {!isCompactBox && (
              <div
                className="pointer-events-none mt-1.5"
                style={{
                  fontFamily: `'${activeBodyFont}', sans-serif`,
                  fontSize: '16px',
                  color: colors.muted,
                }}
              >
                Drag &amp; drop PNG, JPG, or WebP · {ratioLabel}
              </div>
            )}

            {interactive && onUpdateElementContent && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  pendingPhotoElIdRef.current = el.id;
                  photoInputRef.current?.click();
                }}
                className="mt-4 px-4 py-2 rounded-lg font-medium transition-opacity hover:opacity-90 cursor-pointer relative z-10"
                style={{
                  backgroundColor: palette.accent,
                  color: palette.textOnAccent,
                  fontFamily: `'${activeBodyFont}', sans-serif`,
                  fontSize: isCompactBox ? '14px' : '16px',
                }}
              >
                Browse Image
              </button>
            )}
          </div>
        );
      }
    }

    // 0A-2. UNIVERSAL BRAND COLOR PALETTE / SWATCH SHAPE MODE (Auto HEX · RGB · CMYK, zero parent box, zero clipping)
    if (el.boxMode === 'color-palette') {
      const cfg = el.paletteBox || createDefaultPaletteBoxConfig(palette);
      const swatchColors = cfg.colors && cfg.colors.length > 0 ? cfg.colors : ['#1883FF'];
      const metas = swatchColors.map((hex) => getPaletteSwatchMeta(hex));
      const shapeRadius =
        el.cornerRadiusOverride !== undefined ? el.cornerRadiusOverride : cfg.swatchRadius ?? 0;

      // SINGLE INDEPENDENT SWATCH SHAPE ("Make the shape as Color Palette" — unconstrained creative styling!)
      if (metas.length === 1) {
        const m = metas[0];
        const labelPos = cfg.labelPosition || (el.w > el.h * 2.1 ? 'split-bar' : 'bottom-center');
        const hasGradient = Boolean(el.gradient && el.gradient.stops && el.gradient.stops.length >= 2);
        const swatchBgImage = hasGradient ? buildCssGradient(el.gradient) : undefined;
        const swatchBgColor = hasGradient ? el.gradient?.stops[0]?.color || m.hex : m.hex;
        const isBelow = labelPos === 'below';

        // Adaptive typography that NEVER overflows narrow columns or compact cards
        const baseW = Math.max(48, el.w);
        const baseH = Math.max(48, el.h);
        const ultraTight = baseW < 105 || baseH < 90;
        const tight = baseW < 155 || baseH < 150;
        const labelPx = ultraTight ? 8 : tight ? 10 : 12;
        const valPx = ultraTight ? 9.5 : tight ? 11.5 : 14.5;
        const namePx = ultraTight ? 11 : tight ? 13.5 : 17;
        const padPx = ultraTight ? 8 : tight ? 12 : 20;

        const ink = isBelow ? palette.textOnBg : m.inkColor;
        const mutedInk = isBelow ? palette.mutedOnBg : m.mutedInkColor;
        const customName = cfg.swatchName?.trim();

        const renderAutoCodes = (align: 'left' | 'center' | 'right', inlineRow = false) => {
          const alignCls =
            align === 'center'
              ? 'items-center text-center'
              : align === 'right'
              ? 'items-end text-right'
              : 'items-start text-left';

          if (inlineRow) {
            return (
              <div className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums min-w-0 ${align === 'right' ? 'justify-end' : ''}`}>
                {cfg.showHex && (
                  <span
                    className="truncate"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${valPx}px`,
                      fontWeight: 700,
                      color: ink,
                    }}
                  >
                    {m.hex}
                  </span>
                )}
                {cfg.showRgb && (
                  <span
                    className="truncate"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${Math.max(8.5, valPx - 1.5)}px`,
                      fontWeight: 500,
                      color: mutedInk,
                    }}
                  >
                    RGB {m.rgb}
                  </span>
                )}
                {cfg.showCmyk && (
                  <span
                    className="truncate"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${Math.max(8.5, valPx - 1.5)}px`,
                      fontWeight: 500,
                      color: mutedInk,
                    }}
                  >
                    CMYK {m.cmyk}
                  </span>
                )}
              </div>
            );
          }

          return (
            <div className={`flex flex-col ${alignCls} gap-1 select-none pointer-events-none min-w-0 max-w-full`}>
              {(cfg.showNames || customName) && (
                <span
                  className="truncate max-w-full"
                  style={{
                    fontFamily: `'${activeHeadingFont}', sans-serif`,
                    fontSize: `${namePx}px`,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    color: ink,
                    marginBottom: '2px',
                  }}
                >
                  {customName || m.hex}
                </span>
              )}
              {cfg.showHex && (
                <div className={`flex flex-col ${alignCls} leading-tight max-w-full`}>
                  {!ultraTight && (
                    <span
                      style={{
                        fontFamily: `'${activeBodyFont}', sans-serif`,
                        fontSize: `${labelPx}px`,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: mutedInk,
                      }}
                    >
                      HEX
                    </span>
                  )}
                  <span
                    className="tabular-nums truncate max-w-full"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${valPx}px`,
                      fontWeight: 700,
                      color: ink,
                    }}
                  >
                    {ultraTight ? m.hex : m.hexNoHash}
                  </span>
                </div>
              )}
              {cfg.showRgb && (
                <div className={`flex flex-col ${alignCls} leading-tight max-w-full`}>
                  {!ultraTight && (
                    <span
                      style={{
                        fontFamily: `'${activeBodyFont}', sans-serif`,
                        fontSize: `${labelPx}px`,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: mutedInk,
                      }}
                    >
                      RGB
                    </span>
                  )}
                  <span
                    className="tabular-nums truncate max-w-full"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${Math.max(8.5, valPx - 1)}px`,
                      fontWeight: 500,
                      color: ink,
                    }}
                  >
                    {m.rgb}
                  </span>
                </div>
              )}
              {cfg.showCmyk && (
                <div className={`flex flex-col ${alignCls} leading-tight max-w-full`}>
                  {!ultraTight && (
                    <span
                      style={{
                        fontFamily: `'${activeBodyFont}', sans-serif`,
                        fontSize: `${labelPx}px`,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: mutedInk,
                      }}
                    >
                      CMYK
                    </span>
                  )}
                  <span
                    className="tabular-nums truncate max-w-full"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${Math.max(8.5, valPx - 1)}px`,
                      fontWeight: 500,
                      color: ink,
                    }}
                  >
                    {m.cmyk}
                  </span>
                </div>
              )}
            </div>
          );
        };

        const swatchEffectsCss = buildElementEffectsCss(el.effects);

        // 'below': Clean floating shape (circle / rounded tile / pill) on top + codes underneath with NO container box!
        if (isBelow) {
          const isCircleShape = shapeRadius >= 900;
          const shapeMaxH = Math.max(36, Math.round(el.h * 0.56));
          const shapeSize = isCircleShape ? Math.min(el.w - 4, shapeMaxH) : undefined;
          return (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 min-w-0">
              <div
                className="shrink-0"
                style={{
                  width: shapeSize ? `${shapeSize}px` : '100%',
                  height: shapeSize ? `${shapeSize}px` : `${shapeMaxH}px`,
                  backgroundColor: swatchBgColor,
                  backgroundImage: swatchBgImage,
                  borderRadius: `${shapeRadius}px`,
                  boxShadow: swatchEffectsCss.boxShadow,
                  backdropFilter: swatchEffectsCss.backdropFilter,
                  border:
                    swatchEffectsCss.border ||
                    (m.hex === '#FFFFFF' || m.hex === '#F8FAFC' || m.hex === '#FAFAFA'
                      ? `1.5px solid ${palette.border}`
                      : 'none'),
                }}
              />
              <div className="w-full min-w-0 px-1 overflow-hidden">
                {renderAutoCodes('center', false)}
              </div>
            </div>
          );
        }

        // 'split-bar': Horizontal bar with Name/HEX left and RGB/CMYK right (like Img 4 Electric Blue / Img 5)
        if (labelPos === 'split-bar') {
          return (
            <div
              className="w-full h-full flex items-center justify-between gap-3 min-w-0 overflow-hidden"
              style={{
                backgroundColor: swatchBgColor,
                backgroundImage: swatchBgImage,
                borderRadius: `${shapeRadius}px`,
                padding: `${Math.min(14, padPx)}px ${Math.max(14, padPx + 4)}px`,
                boxShadow: swatchEffectsCss.boxShadow,
                backdropFilter: swatchEffectsCss.backdropFilter,
                border: swatchEffectsCss.border,
              }}
            >
              <div className="flex flex-col min-w-0 shrink">
                {customName ? (
                  <>
                    <span
                      className="truncate"
                      style={{
                        fontFamily: `'${activeHeadingFont}', sans-serif`,
                        fontSize: `${namePx}px`,
                        fontWeight: 700,
                        color: ink,
                      }}
                    >
                      {customName}
                    </span>
                    {cfg.showHex && (
                      <span
                        className="tabular-nums truncate"
                        style={{
                          fontFamily: `'IBM Plex Mono', monospace`,
                          fontSize: `${Math.max(9, valPx - 1.5)}px`,
                          fontWeight: 600,
                          color: mutedInk,
                        }}
                      >
                        {m.hex}
                      </span>
                    )}
                  </>
                ) : (
                  cfg.showHex && (
                    <span
                      className="tabular-nums truncate"
                      style={{
                        fontFamily: `'IBM Plex Mono', monospace`,
                        fontSize: `${valPx + 1}px`,
                        fontWeight: 700,
                        color: ink,
                      }}
                    >
                      {m.hex}
                    </span>
                  )
                )}
              </div>
              <div className="flex flex-col items-end text-right min-w-0 shrink-0 tabular-nums leading-tight gap-0.5">
                {cfg.showRgb && (
                  <span
                    className="truncate"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${Math.max(9, valPx - 2)}px`,
                      fontWeight: 500,
                      color: mutedInk,
                    }}
                  >
                    RGB {m.rgb}
                  </span>
                )}
                {cfg.showCmyk && (
                  <span
                    className="truncate"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${Math.max(9, valPx - 2)}px`,
                      fontWeight: 500,
                      color: mutedInk,
                    }}
                  >
                    CMYK {m.cmyk}
                  </span>
                )}
              </div>
            </div>
          );
        }

        // Inside-shape placements: bottom-center | bottom-left | top-left | top-right
        const justifyCls =
          labelPos === 'top-left' || labelPos === 'top-right' ? 'justify-start' : 'justify-end';
        const itemsCls =
          labelPos === 'bottom-center'
            ? 'items-center'
            : labelPos === 'top-right'
            ? 'items-end'
            : 'items-start';
        const textAlignMode: 'left' | 'center' | 'right' =
          labelPos === 'bottom-center' ? 'center' : labelPos === 'top-right' ? 'right' : 'left';

        return (
          <div
            className={`w-full h-full flex flex-col ${justifyCls} ${itemsCls} min-w-0 overflow-hidden`}
            style={{
              backgroundColor: swatchBgColor,
              backgroundImage: swatchBgImage,
              borderRadius: `${shapeRadius}px`,
              padding: `${padPx}px`,
              boxShadow: swatchEffectsCss.boxShadow,
              backdropFilter: swatchEffectsCss.backdropFilter,
              border:
                swatchEffectsCss.border ||
                (!hasGradient && (m.hex === '#FFFFFF' || m.hex === '#FAFAFA')
                  ? `1.5px solid ${palette.border}`
                  : 'none'),
            }}
          >
            {renderAutoCodes(textAlignMode, false)}
          </div>
        );
      }

      // LEGACY MULTI-COLOR PALETTE BOX (backwards compatible, zero parent background & zero clipping!)
      const gapPx = Math.max(0, Math.min(32, cfg.swatchGap ?? 0));
      const swRad = Math.max(0, cfg.swatchRadius ?? 0);
      const colWidth = el.w / Math.max(1, metas.length);
      const compactSpec = colWidth < 130 || el.h < 220;
      const specLabelPx = colWidth < 95 ? 8 : compactSpec ? 10 : 13;
      const specValPx = colWidth < 95 ? 9.5 : compactSpec ? 11.5 : 15;

      const renderSpecStack = (m: ReturnType<typeof getPaletteSwatchMeta>, forceBgInk = false) => {
        const ink = forceBgInk ? palette.textOnBg : m.inkColor;
        const muted = forceBgInk ? palette.mutedOnBg : m.mutedInkColor;
        return (
          <div className="flex flex-col items-center text-center gap-1 select-none pointer-events-none min-w-0 max-w-full">
            {cfg.showHex && (
              <div className="flex flex-col items-center leading-tight max-w-full">
                <span
                  style={{
                    fontFamily: `'${activeBodyFont}', sans-serif`,
                    fontSize: `${specLabelPx}px`,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: muted,
                  }}
                >
                  HEX
                </span>
                <span
                  className="tabular-nums truncate max-w-full"
                  style={{
                    fontFamily: `'IBM Plex Mono', monospace`,
                    fontSize: `${specValPx}px`,
                    fontWeight: 600,
                    color: ink,
                  }}
                >
                  {m.hexNoHash}
                </span>
              </div>
            )}
            {cfg.showRgb && (
              <div className="flex flex-col items-center leading-tight max-w-full">
                <span
                  style={{
                    fontFamily: `'${activeBodyFont}', sans-serif`,
                    fontSize: `${specLabelPx}px`,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: muted,
                  }}
                >
                  RGB
                </span>
                <span
                  className="tabular-nums truncate max-w-full"
                  style={{
                    fontFamily: `'IBM Plex Mono', monospace`,
                    fontSize: `${Math.max(8.5, specValPx - 1)}px`,
                    fontWeight: 500,
                    color: ink,
                  }}
                >
                  {m.rgb}
                </span>
              </div>
            )}
            {cfg.showCmyk && (
              <div className="flex flex-col items-center leading-tight max-w-full">
                <span
                  style={{
                    fontFamily: `'${activeBodyFont}', sans-serif`,
                    fontSize: `${specLabelPx}px`,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: muted,
                  }}
                >
                  CMYK
                </span>
                <span
                  className="tabular-nums truncate max-w-full"
                  style={{
                    fontFamily: `'IBM Plex Mono', monospace`,
                    fontSize: `${Math.max(8.5, specValPx - 1)}px`,
                    fontWeight: 500,
                    color: ink,
                  }}
                >
                  {m.cmyk}
                </span>
              </div>
            )}
          </div>
        );
      };

      if (cfg.layout === 'rows') {
        return (
          <div className="w-full h-full flex flex-col" style={{ gap: `${gapPx}px` }}>
            {metas.map((m, i) => (
              <div
                key={`${m.hex}-${i}`}
                className="flex-1 flex items-center justify-between px-5 min-h-0 min-w-0 overflow-hidden"
                style={{ backgroundColor: m.hex, borderRadius: `${swRad}px` }}
              >
                <span
                  className="tabular-nums truncate"
                  style={{
                    fontFamily: `'IBM Plex Mono', monospace`,
                    fontSize: `${compactSpec ? 14 : 18}px`,
                    fontWeight: 700,
                    color: m.inkColor,
                  }}
                >
                  {cfg.showHex ? m.hex : `Swatch ${i + 1}`}
                </span>
                <div className="flex items-center gap-4 tabular-nums min-w-0">
                  {cfg.showRgb && (
                    <span
                      className="truncate"
                      style={{
                        fontFamily: `'IBM Plex Mono', monospace`,
                        fontSize: `${specValPx}px`,
                        color: m.mutedInkColor,
                      }}
                    >
                      RGB {m.rgb}
                    </span>
                  )}
                  {cfg.showCmyk && (
                    <span
                      className="truncate"
                      style={{
                        fontFamily: `'IBM Plex Mono', monospace`,
                        fontSize: `${specValPx}px`,
                        color: m.mutedInkColor,
                      }}
                    >
                      CMYK {m.cmyk}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      }

      if (cfg.layout === 'circles') {
        const effGap = Math.max(8, gapPx);
        const cellW = Math.floor((el.w - effGap * (metas.length - 1)) / Math.max(1, metas.length));
        const circleSize = Math.max(36, Math.min(cellW - 8, Math.floor(el.h * 0.46)));
        return (
          <div className="w-full h-full flex items-center justify-between" style={{ gap: `${effGap}px` }}>
            {metas.map((m, i) => (
              <div key={`${m.hex}-${i}`} className="flex-1 min-w-0 flex flex-col items-center gap-2.5 overflow-hidden">
                <div
                  className="shrink-0"
                  style={{
                    width: `${circleSize}px`,
                    height: `${circleSize}px`,
                    borderRadius: '9999px',
                    backgroundColor: m.hex,
                  }}
                />
                {renderSpecStack(m, true)}
              </div>
            ))}
          </div>
        );
      }

      if (cfg.layout === 'pills') {
        return (
          <div className="w-full h-full flex items-stretch" style={{ gap: `${Math.max(10, gapPx)}px` }}>
            {metas.map((m, i) => (
              <div
                key={`${m.hex}-${i}`}
                className="flex-1 min-w-0 flex flex-col justify-end items-center pb-5 px-1.5 overflow-hidden"
                style={{
                  backgroundColor: m.hex,
                  borderRadius: '9999px',
                }}
              >
                {renderSpecStack(m)}
              </div>
            ))}
          </div>
        );
      }

      if (cfg.layout === 'grid') {
        const cols = metas.length <= 2 ? metas.length : metas.length <= 4 ? 2 : 3;
        return (
          <div
            className="w-full h-full grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap: `${Math.max(8, gapPx)}px`,
            }}
          >
            {metas.map((m, i) => (
              <div
                key={`${m.hex}-${i}`}
                className="flex flex-col justify-end items-center p-3 min-w-0 overflow-hidden"
                style={{
                  backgroundColor: m.hex,
                  borderRadius: `${Math.max(8, swRad)}px`,
                }}
              >
                {renderSpecStack(m)}
              </div>
            ))}
          </div>
        );
      }

      if (cfg.layout === 'hero-accent' && metas.length >= 2) {
        const [primary, ...rest] = metas;
        return (
          <div className="w-full h-full flex" style={{ gap: `${gapPx}px` }}>
            <div
              className="flex-[1.5] min-w-0 flex flex-col justify-end items-start p-5 overflow-hidden"
              style={{ backgroundColor: primary.hex, borderRadius: `${swRad}px` }}
            >
              {renderSpecStack(primary)}
            </div>
            <div className="flex-1 min-w-0 flex flex-col" style={{ gap: `${gapPx}px` }}>
              {rest.map((m, i) => (
                <div
                  key={`${m.hex}-${i}`}
                  className="flex-1 min-w-0 flex items-center justify-between px-4 overflow-hidden"
                  style={{ backgroundColor: m.hex, borderRadius: `${swRad}px` }}
                >
                  <span
                    className="tabular-nums truncate"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${specValPx}px`,
                      fontWeight: 700,
                      color: m.inkColor,
                    }}
                  >
                    {cfg.showHex ? m.hexNoHash : ''}
                  </span>
                  <span
                    className="tabular-nums truncate"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: `${specLabelPx}px`,
                      color: m.mutedInkColor,
                    }}
                  >
                    {cfg.showRgb ? m.rgb : cfg.showCmyk ? m.cmyk : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      // Default: 'columns' — Zero clipping with min-w-0 on every swatch
      return (
        <div className="w-full h-full flex items-stretch" style={{ gap: `${gapPx}px` }}>
          {metas.map((m, i) => (
            <div
              key={`${m.hex}-${i}`}
              className="flex-1 min-w-0 flex flex-col justify-end items-center px-1.5 overflow-hidden"
              style={{
                backgroundColor: m.hex,
                borderRadius: `${swRad}px`,
                paddingBottom: `${Math.max(12, Math.round(el.h * 0.06))}px`,
              }}
            >
              {renderSpecStack(m)}
            </div>
          ))}
        </div>
      );
    }

    // 0B. FREE-INSERT VECTOR ICON STICKER
    if (el.role === 'free-icon') {
      const iconColor = el.textColorOverride || (el.customBgHex ? colors.text : colors.accent);
      const svgMarkup = buildFreeIconSvg(el.content.freeIconId, iconColor);
      const iconDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
      const effectiveCrop = activeCroppingId === el.id ? undefined : el.crop;
      return (
        <div className="w-full h-full relative overflow-hidden">
          <div
            className="flex items-center justify-center"
            style={{
              ...getCropInnerBoxStyle(effectiveCrop),
              padding: el.fillType !== 'none' || el.customBgHex ? '16%' : '4%',
            }}
          >
            <img
              src={iconDataUri}
              alt={el.content.freeIconId || 'Icon'}
              className="w-full h-full object-contain pointer-events-none select-none"
              draggable={false}
            />
          </div>
        </div>
      );
    }

    // 0C. USER-UPLOADED CUSTOM SVG VECTOR (Editable when <= 5 colors; locked when 6+)
    if (el.role === 'custom-svg' && el.content.customSvgVector) {
      const svgAsset = el.content.customSvgVector;
      const vectorDataUri = renderCustomSvgToDataUri(svgAsset);
      const effectiveCrop = activeCroppingId === el.id ? undefined : el.crop;
      return (
        <div className="w-full h-full relative overflow-hidden">
          <div
            className="flex items-center justify-center"
            style={{
              ...getCropInnerBoxStyle(effectiveCrop),
              padding: el.fillType !== 'none' || el.customBgHex ? '10%' : '2%',
            }}
          >
            <img
              src={vectorDataUri}
              alt={svgAsset.name || 'Custom SVG Vector'}
              className="w-full h-full object-contain pointer-events-none select-none"
              draggable={false}
            />
          </div>
        </div>
      );
    }

    // 1. HEADER BLOCK
    if (el.role === 'header') {
      if (el.content.displayBand === 'minimal-tag') {
        const tagSize = Math.round(30 * (el.fontScale ?? 1));
        return (
          <div
            className={`w-full h-full flex items-center ${
              el.align === 'center'
                ? 'justify-center'
                : el.align === 'right'
                ? 'justify-end'
                : 'justify-start'
            }`}
            style={{ padding: el.fillType === 'none' ? '0' : `${padY * 0.5}px ${padX * 0.75}px` }}
          >
            <div
              style={{
                ...bodyStyle,
                color: colors.text,
                fontSize: `${tagSize}px`,
                fontWeight:
                  el.fontWeightOverride === 'bold'
                    ? 700
                    : el.fontWeightOverride === 'medium'
                    ? 500
                    : 400,
                lineHeight: 1.2,
              }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
          </div>
        );
      }

      const titleSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * (el.content.subtitle ? 0.52 : 0.72),
        text: el.content.title || 'Section Title',
        preferredPx: typeScale.h1,
        minPx: 32,
        maxPx: 64,
        maxLines: el.w < 600 ? 3 : 2,
      });
      return (
        <div
          className={`w-full h-full flex flex-col ${vJustifyClass} ${alignClass}`}
          style={{ padding: el.fillType === 'none' && !el.customBgHex ? '4px 0' : `${padY}px ${padX}px` }}
        >
          <div className={`flex flex-col gap-3 w-full ${alignClass}`}>
            {el.content.eyebrow && (
              <div
                style={eyebrowStyle}
                {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}
              >
                {el.content.eyebrow}
              </div>
            )}
            <div
              style={{ ...headingStyle, fontSize: `${titleSize}px`, fontWeight: 700 }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
          </div>
          {el.content.subtitle && (
            <div
              style={{
                ...bodyStyle,
                fontSize: `${Math.min(24, Math.max(18, typeScale.body))}px`,
                maxWidth: '58ch',
              }}
              {...editableProps(el.id, 'subtitle', el.content.subtitle)}
            >
              {el.content.subtitle}
            </div>
          )}
        </div>
      );
    }

    // 2. HERO TEXT & CTA BLOCK
    if (el.role === 'hero-text' || el.role === 'cta-block') {
      if (el.content.displayBand === 'lead') {
        const leadSize = Math.round(
          computeAdaptiveFontSize({
            boxW: el.w,
            boxH: el.h,
            text: el.content.title || 'A little story',
            preferredPx: 98,
            minPx: 48,
            maxPx: 112,
            maxLines: 1,
          }) * (el.fontScale ?? 1)
        );
        return (
          <div className={`w-full h-full flex flex-col justify-end ${alignClass}`}>
            <div
              style={{
                ...headingStyle,
                fontSize: `${leadSize}px`,
                fontWeight:
                  el.fontWeightOverride === 'bold'
                    ? 700
                    : el.fontWeightOverride === 'medium'
                    ? 500
                    : 400,
                letterSpacing:
                  el.letterSpacingOverride !== undefined
                    ? `${el.letterSpacingOverride}em`
                    : '-0.02em',
                lineHeight: el.lineHeightOverride ?? 1.04,
              }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
          </div>
        );
      }

      if (el.content.displayBand === 'ribbon') {
        const ribbonSize = Math.round(
          computeAdaptiveFontSize({
            boxW: Math.max(260, el.w - 160),
            boxH: el.h * 0.9,
            text: el.content.title || 'about me',
            preferredPx: 116,
            minPx: 52,
            maxPx: 128,
            maxLines: 1,
          }) * (el.fontScale ?? 1)
        );
        return (
          <div
            className={`w-full h-full flex items-center ${
              el.align === 'center'
                ? 'justify-center'
                : el.align === 'right'
                ? 'justify-end'
                : 'justify-start'
            }`}
            style={{ padding: '0 32px' }}
          >
            <div
              style={{
                ...headingStyle,
                fontSize: `${ribbonSize}px`,
                fontWeight:
                  el.fontWeightOverride === 'normal'
                    ? 400
                    : el.fontWeightOverride === 'medium'
                    ? 600
                    : 800,
                letterSpacing:
                  el.letterSpacingOverride !== undefined
                    ? `${el.letterSpacingOverride}em`
                    : '-0.03em',
                lineHeight: el.lineHeightOverride ?? 1.0,
              }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
          </div>
        );
      }

      const titleSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * 0.48,
        text: el.content.title || 'Headline',
        preferredPx: el.h > 550 ? typeScale.display : typeScale.h1,
        minPx: 36,
        maxPx: 86,
        maxLines: 3,
      });
      const subSize = Math.round(Math.max(19, Math.min(27, titleSize * 0.38)));
      return (
        <div
          className={`w-full h-full flex flex-col ${vJustifyClass} ${alignClass}`}
          style={{ padding: el.fillType === 'none' && !el.customBgHex ? '12px 4px' : `${padY + 8}px ${padX + 4}px` }}
        >
          <div className={`flex flex-col gap-5 w-full ${alignClass}`}>
            {el.content.eyebrow && (
              <div
                style={eyebrowStyle}
                {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}
              >
                {el.content.eyebrow}
              </div>
            )}
            <div
              style={{ ...headingStyle, fontSize: `${titleSize}px`, fontWeight: 700 }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
            {el.content.subtitle && (
              <div
                style={{
                  ...bodyStyle,
                  fontSize: `${subSize}px`,
                  maxWidth: el.align === 'center' ? '52ch' : '48ch',
                }}
                {...editableProps(el.id, 'subtitle', el.content.subtitle)}
              >
                {el.content.subtitle}
              </div>
            )}
          </div>

          <div className={`flex flex-wrap items-center gap-4 pt-4 ${el.align === 'center' ? 'justify-center' : ''}`}>
            {el.content.ctaPrimary && (
              <div
                style={{
                  backgroundColor: el.fillType === 'accent' ? palette.textOnAccent : palette.accent,
                  color: el.fillType === 'accent' ? palette.accent : palette.textOnAccent,
                  borderRadius: `${Math.min(12, Math.max(4, dna.cornerRadius * 0.65))}px`,
                  fontFamily: `'${dna.bodyFont}', sans-serif`,
                  fontSize: '21px',
                  fontWeight: 600,
                  padding: '15px 32px',
                }}
                {...editableProps(el.id, 'ctaPrimary', el.content.ctaPrimary)}
              >
                {el.content.ctaPrimary}
              </div>
            )}
            {el.content.ctaSecondary && (
              <div
                style={{
                  border: `2px solid ${el.fillType === 'accent' ? palette.textOnAccent : palette.border}`,
                  color: colors.text,
                  borderRadius: `${Math.min(12, Math.max(4, dna.cornerRadius * 0.65))}px`,
                  fontFamily: `'${dna.bodyFont}', sans-serif`,
                  fontSize: '21px',
                  fontWeight: 500,
                  padding: '13px 28px',
                }}
                {...editableProps(el.id, 'ctaSecondary', el.content.ctaSecondary)}
              >
                {el.content.ctaSecondary}
              </div>
            )}
            {el.content.author && (
              <div
                style={{
                  ...bodyStyle,
                  fontSize: '20px',
                  fontWeight: 500,
                  paddingTop: '14px',
                  borderTop: `1px solid ${el.fillType === 'accent' ? 'rgba(255,255,255,0.28)' : palette.border}`,
                  width: '100%',
                }}
                {...editableProps(el.id, 'author', el.content.author)}
              >
                {el.content.author}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 3. METRIC KPI & MICRO STAT
    if (el.role === 'metric-kpi' || el.role === 'micro-stat') {
      const valSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * 0.52,
        text: el.content.metricValue || '99%',
        preferredPx: el.role === 'micro-stat' ? 58 : 88,
        minPx: 36,
        maxPx: 112,
        maxLines: 1,
        charWidthFactor: 0.62,
      });
      const labelSize = Math.round(Math.max(17, Math.min(25, el.h * 0.1)));
      return (
        <div
          className="w-full h-full flex flex-col justify-between"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            {el.content.eyebrow ? (
              <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                {el.content.eyebrow}
              </div>
            ) : (
              <span />
            )}
            {el.content.metricDelta && (
              <div
                style={{
                  fontFamily: `'${activeBodyFont}', sans-serif`,
                  fontSize: '16px',
                  fontWeight: 600,
                  color: el.fillType === 'accent' ? colors.text : colors.accent,
                  opacity: 0.9,
                }}
                {...editableProps(el.id, 'metricDelta', el.content.metricDelta)}
              >
                {el.content.metricDelta}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div
              className="tabular-nums"
              style={{ ...headingStyle, fontSize: `${valSize}px`, fontWeight: 700, lineHeight: 1.0 }}
              {...editableProps(el.id, 'metricValue', el.content.metricValue)}
            >
              {el.content.metricValue}
            </div>
            <div
              style={{ ...bodyStyle, fontSize: `${labelSize}px`, fontWeight: 500 }}
              {...editableProps(el.id, 'metricLabel', el.content.metricLabel)}
            >
              {el.content.metricLabel}
            </div>
          </div>
        </div>
      );
    }

    // 4. INTERACTIVE DATA VIZ & CUSTOM SVG CHARTS (Fully responsive to ANY box dimensions)
    if (el.role === 'chart-bars') {
      const bars = el.content.bars || [];
      const chartKind = el.content.chartKind || 'bar';
      const compactBox = el.w < 380 || el.h < 260;
      const chartPadX = compactBox ? Math.max(14, Math.round(el.w * 0.05)) : padX;
      const chartPadY = compactBox ? Math.max(12, Math.round(el.h * 0.055)) : padY;
      const titleSize = computeAdaptiveFontSize({
        boxW: Math.max(120, el.w - chartPadX * 2),
        boxH: Math.min(86, el.h * 0.2),
        text: el.content.title || 'Performance Chart',
        preferredPx: compactBox ? 20 : typeScale.h2,
        minPx: 14,
        maxPx: 38,
        maxLines: 2,
      });

      const headerReserve =
        (el.content.eyebrow ? 22 : 0) +
        (el.content.title ? Math.round(titleSize * 1.45) + 10 : 0);
      const plotW = Math.max(140, Math.round(el.w - chartPadX * 2));
      const plotH = Math.max(96, Math.round(el.h - chartPadY * 2 - headerReserve - 10));

      // Custom Uploaded SVG Chart
      if (chartKind === 'custom-svg' && el.content.customSvgChart?.rawSvg) {
        const boundSvg = bindDataToCustomSvg(
          el.content.customSvgChart,
          bars,
          palette,
          colors.text
        );
        const svgDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(boundSvg)}`;
        return (
          <div
            className="w-full h-full flex flex-col justify-between gap-2"
            style={{ padding: `${chartPadY}px ${chartPadX}px` }}
          >
            {(el.content.eyebrow || el.content.title) && (
              <div className="flex flex-col gap-0.5 shrink-0">
                {el.content.eyebrow && (
                  <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                    {el.content.eyebrow}
                  </div>
                )}
                {el.content.title && (
                  <div
                    style={{ ...headingStyle, fontSize: `${titleSize}px`, fontWeight: 700 }}
                    {...editableProps(el.id, 'title', el.content.title)}
                  >
                    {el.content.title}
                  </div>
                )}
              </div>
            )}
            <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
              <img
                src={svgDataUri}
                alt={el.content.customSvgChart.fileName || 'Custom SVG Chart'}
                className="w-full h-full object-contain pointer-events-none select-none"
                draggable={false}
              />
            </div>
          </div>
        );
      }

      // ALL 13 Native Interactive Chart Kinds — live-responsive to box width & height
      const chartSvg = buildNativeChartSvg({
        kind: chartKind === 'custom-svg' ? 'bar' : chartKind,
        bars,
        width: plotW,
        height: plotH,
        accent: palette.accent,
        accentSoft: palette.accentSoft,
        border: palette.border,
        textColor: colors.text,
        mutedColor: colors.muted,
        fontFamily: activeBodyFont,
        isAccentFill: el.fillType === 'accent',
      });
      const svgDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(chartSvg)}`;
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-2"
          style={{ padding: `${chartPadY}px ${chartPadX}px` }}
        >
          {(el.content.eyebrow || el.content.title) && (
            <div className="flex flex-col gap-0.5 shrink-0">
              {el.content.eyebrow && (
                <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                  {el.content.eyebrow}
                </div>
              )}
              {el.content.title && (
                <div
                  style={{ ...headingStyle, fontSize: `${titleSize}px`, fontWeight: 700 }}
                  {...editableProps(el.id, 'title', el.content.title)}
                >
                  {el.content.title}
                </div>
              )}
            </div>
          )}
          <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
            <img
              src={svgDataUri}
              alt={el.content.title || 'Data Visualization'}
              className="w-full h-full object-contain pointer-events-none select-none"
              draggable={false}
            />
          </div>
        </div>
      );
    }

    // 5. CHART PROGRESS / INDEX GAUGE
    if (el.role === 'chart-progress') {
      const pct = el.content.progressValue ?? 86;
      const bigValSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * 0.45,
        text: `${pct}%`,
        preferredPx: 72,
        minPx: 36,
        maxPx: 88,
        maxLines: 1,
      });
      return (
        <div
          className="w-full h-full flex flex-col justify-between"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div className="flex flex-col gap-3">
            <div
              className="tabular-nums"
              style={{ ...headingStyle, fontSize: `${bigValSize}px`, fontWeight: 700 }}
              {...editableCustomProps(el.id, `${pct}%`, (val) => {
                const parsed = parseFloat(val.replace(/[^0-9.]/g, ''));
                if (!Number.isNaN(parsed)) {
                  onUpdateElementContent?.(el.id, { progressValue: clamp(Math.round(parsed), 0, 100) });
                }
              })}
            >
              {pct}%
            </div>
            <div
              className="w-full overflow-hidden"
              style={{
                height: '14px',
                backgroundColor:
                  el.fillType === 'accent'
                    ? 'rgba(255,255,255,0.24)'
                    : palette.isDark
                    ? 'rgba(255,255,255,0.1)'
                    : 'rgba(17,19,21,0.1)',
                borderRadius: `${Math.min(8, dna.cornerRadius)}px`,
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  backgroundColor: el.fillType === 'accent' ? palette.textOnAccent : palette.accent,
                  borderRadius: `${Math.min(8, dna.cornerRadius)}px`,
                }}
              />
            </div>
            <div
              style={{ ...bodyStyle, fontSize: '19px', fontWeight: 500 }}
              {...editableProps(el.id, 'progressLabel', el.content.progressLabel)}
            >
              {el.content.progressLabel}
            </div>
          </div>
        </div>
      );
    }

    // 5B. STAIRCASE ASCENDING KPI BARS (Prime Slide / Zekerheid style)
    if (el.role === 'staircase-kpi') {
      const steps = el.content.staircaseSteps || [];
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-4"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div className="flex-1 flex items-end gap-5 min-h-0 pt-2">
            {steps.map((st, idx) => {
              const isHighlight = Boolean(st.highlighted || idx === steps.length - 1);
              const barBg = isHighlight
                ? palette.accent
                : idx % 2 === 0
                ? palette.surface
                : palette.accentSoft;
              const barInk = isHighlight
                ? palette.textOnAccent
                : idx % 2 === 0
                ? palette.textOnSurface
                : palette.textOnAccentSoft;
              const numPx = Math.round(Math.min(64, Math.max(32, el.w / Math.max(3, steps.length) * 0.24)));
              const patchStep = (patch: Partial<typeof st>) => {
                const next = steps.map((s, i) => (i === idx ? { ...s, ...patch } : s));
                onUpdateElementContent?.(el.id, { staircaseSteps: next });
              };
              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col justify-end h-full min-w-0"
                >
                  <div
                    className="w-full flex flex-col justify-between p-5"
                    style={{
                      height: `${Math.max(30, Math.min(100, st.heightPct))}%`,
                      backgroundColor: barBg,
                      color: barInk,
                      border: isHighlight ? 'none' : `1px solid ${palette.border}`,
                      borderRadius: `${Math.min(16, dna.cornerRadius)}px`,
                    }}
                  >
                    <div
                      className="tabular-nums"
                      style={{
                        fontFamily: `'${dna.headingFont}', sans-serif`,
                        fontSize: `${numPx}px`,
                        fontWeight: 700,
                        lineHeight: 1.0,
                        letterSpacing: '-0.03em',
                      }}
                      {...editableCustomProps(el.id, st.value, (val) => patchStep({ value: val }))}
                    >
                      {st.value}
                    </div>
                    <div className="flex flex-col gap-0.5 pt-2">
                      <div
                        style={{
                          fontFamily: `'${dna.headingFont}', sans-serif`,
                          fontSize: '19px',
                          fontWeight: 600,
                          lineHeight: 1.2,
                        }}
                        {...editableCustomProps(el.id, st.label, (val) => patchStep({ label: val }))}
                      >
                        {st.label}
                      </div>
                      {st.sublabel && (
                        <div
                          style={{
                            fontFamily: `'${dna.bodyFont}', sans-serif`,
                            fontSize: '15px',
                            opacity: 0.76,
                          }}
                          {...editableCustomProps(el.id, st.sublabel, (val) => patchStep({ sublabel: val }))}
                        >
                          {st.sublabel}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 5C. CURVED GROWTH ARC TIMELINE / TRAJECTORY (Zekerheid style)
    if (el.role === 'arc-curve') {
      const milestones = el.content.arcMilestones || [];
      const count = Math.max(2, milestones.length);
      const svgW = Math.max(400, el.w - padX * 2);
      const svgH = Math.max(160, Math.round(el.h * 0.44));
      const startX = 48;
      const endX = svgW - 48;
      const startY = svgH - 36;
      const endY = 38;
      const ctrlX = svgW * 0.48;
      const ctrlY = svgH * 0.86;
      const pointAt = (t: number) => {
        const omt = 1 - t;
        const x = omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX;
        const y = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY;
        return { x, y };
      };
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-3"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div className="w-full flex items-center justify-center">
            <svg width="100%" height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} preserveAspectRatio="none">
              {/* Soft gradient fill under curve */}
              <path
                d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY} L ${endX} ${svgH - 8} L ${startX} ${svgH - 8} Z`}
                fill={palette.accentSoft}
                opacity="0.55"
              />
              {/* Sweeping growth arc */}
              <path
                d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`}
                fill="none"
                stroke={palette.accent}
                strokeWidth="6"
                strokeLinecap="round"
              />
              {milestones.map((ms, idx) => {
                const t = count === 1 ? 0.5 : idx / (count - 1);
                const pt = pointAt(t);
                const isLast = idx === count - 1;
                return (
                  <g key={ms.index + idx}>
                    {isLast && (
                      <circle cx={pt.x} cy={pt.y} r="22" fill={palette.accent} opacity="0.2" />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isLast ? '12' : '9'}
                      fill={isLast ? palette.accent : palette.background}
                      stroke={palette.accent}
                      strokeWidth="4"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {milestones.map((ms, idx) => {
              const patchMs = (patch: Partial<typeof ms>) => {
                const next = milestones.map((m, i) => (i === idx ? { ...m, ...patch } : m));
                onUpdateElementContent?.(el.id, { arcMilestones: next });
              };
              return (
                <div
                  key={idx}
                  className="flex flex-col gap-1 pt-2"
                  style={{ borderTop: `1px solid ${palette.border}` }}
                >
                  <span
                    className="tabular-nums"
                    style={{
                      fontFamily: `'IBM Plex Mono', monospace`,
                      fontSize: '15px',
                      fontWeight: 700,
                      color: idx === count - 1 ? colors.accent : colors.muted,
                    }}
                    {...editableCustomProps(el.id, ms.index, (val) => patchMs({ index: val }))}
                  >
                    {ms.index}
                  </span>
                  <div
                    style={{ ...headingStyle, fontSize: '20px', fontWeight: 700 }}
                    {...editableCustomProps(el.id, ms.label, (val) => patchMs({ label: val }))}
                  >
                    {ms.label}
                  </div>
                  <div
                    style={{ ...bodyStyle, fontSize: '16px' }}
                    {...editableCustomProps(el.id, ms.detail, (val) => patchMs({ detail: val }))}
                  >
                    {ms.detail}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 5D. DEVICE MOCKUP SHOWCASE (Phone / Dual-Phone / Laptop UI Frame — AI-Agents style)
    if (el.role === 'device-mockup') {
      const variant = el.content.deviceVariant || 'phone';
      const svgW = el.w;
      const svgH = el.h;
      const phoneW = Math.min(svgW * 0.42, svgH * 0.48);
      const phoneH = phoneW * 1.82;
      const laptopW = svgW * 0.78;
      const laptopH = Math.min(svgH * 0.62, laptopW * 0.62);

      return (
        <div className="w-full h-full relative overflow-hidden flex flex-col justify-between">
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox={`0 0 ${svgW} ${svgH}`}
            preserveAspectRatio="xMidYMid meet"
          >
            {variant === 'laptop' ? (
              <g>
                <rect
                  x={(svgW - laptopW) / 2}
                  y={(svgH - laptopH) / 2 - 14}
                  width={laptopW}
                  height={laptopH}
                  rx="18"
                  fill={palette.surface}
                  stroke={palette.textOnSurface}
                  strokeWidth="4"
                />
                <rect
                  x={(svgW - laptopW) / 2 + 16}
                  y={(svgH - laptopH) / 2 + 6}
                  width={laptopW - 32}
                  height={laptopH - 36}
                  rx="8"
                  fill={palette.background}
                />
                {/* Screen UI blocks */}
                <rect
                  x={(svgW - laptopW) / 2 + 36}
                  y={(svgH - laptopH) / 2 + 30}
                  width={(laptopW - 88) * 0.32}
                  height={laptopH - 84}
                  rx="8"
                  fill={palette.surfaceAlt}
                />
                <rect
                  x={(svgW - laptopW) / 2 + 52 + (laptopW - 88) * 0.32}
                  y={(svgH - laptopH) / 2 + 30}
                  width={(laptopW - 88) * 0.68}
                  height={(laptopH - 100) * 0.52}
                  rx="8"
                  fill={palette.accent}
                />
                <rect
                  x={(svgW - laptopW) / 2 + 52 + (laptopW - 88) * 0.32}
                  y={(svgH - laptopH) / 2 + 46 + (laptopH - 100) * 0.52}
                  width={(laptopW - 88) * 0.32}
                  height={(laptopH - 100) * 0.48}
                  rx="8"
                  fill={palette.accentSoft}
                />
                <rect
                  x={(svgW - laptopW) / 2 + 68 + (laptopW - 88) * 0.64}
                  y={(svgH - laptopH) / 2 + 46 + (laptopH - 100) * 0.52}
                  width={(laptopW - 88) * 0.36}
                  height={(laptopH - 100) * 0.48}
                  rx="8"
                  fill={palette.surfaceAlt}
                />
                {/* Laptop base */}
                <rect
                  x={(svgW - laptopW * 1.12) / 2}
                  y={(svgH + laptopH) / 2 - 14}
                  width={laptopW * 1.12}
                  height="16"
                  rx="8"
                  fill={palette.textOnSurface}
                  opacity="0.85"
                />
              </g>
            ) : variant === 'dual-phone' ? (
              <g>
                {/* Back phone */}
                <g transform={`translate(${svgW * 0.5 - phoneW * 0.92}, ${(svgH - phoneH) / 2 + 18})`}>
                  <rect
                    width={phoneW}
                    height={phoneH}
                    rx="28"
                    fill={palette.surface}
                    stroke={palette.textOnSurface}
                    strokeWidth="4"
                  />
                  <rect x="14" y="34" width={phoneW - 28} height={phoneH * 0.36} rx="12" fill={palette.accent} />
                  <rect x="14" y={phoneH * 0.36 + 48} width={phoneW - 28} height={phoneH * 0.2} rx="10" fill={palette.surfaceAlt} />
                  <rect x="14" y={phoneH * 0.56 + 62} width={phoneW - 28} height={phoneH * 0.2} rx="10" fill={palette.accentSoft} />
                </g>
                {/* Front phone */}
                <g transform={`translate(${svgW * 0.5 - phoneW * 0.06}, ${(svgH - phoneH) / 2 - 16})`}>
                  <rect
                    width={phoneW}
                    height={phoneH}
                    rx="28"
                    fill={palette.background}
                    stroke={palette.textOnSurface}
                    strokeWidth="4"
                  />
                  <rect x={phoneW * 0.34} y="14" width={phoneW * 0.32} height="8" rx="4" fill={palette.border} />
                  <rect x="14" y="38" width={phoneW - 28} height={phoneH * 0.28} rx="12" fill={palette.surfaceAlt} />
                  <circle cx={phoneW * 0.5} cy={phoneH * 0.56} r={phoneW * 0.22} fill={palette.accent} opacity="0.9" />
                  <rect x="14" y={phoneH * 0.78} width={phoneW - 28} height={phoneH * 0.12} rx="10" fill={palette.textOnSurface} opacity="0.85" />
                </g>
              </g>
            ) : (
              <g transform={`translate(${(svgW - phoneW) / 2}, ${(svgH - phoneH) / 2})`}>
                <rect
                  width={phoneW}
                  height={phoneH}
                  rx="30"
                  fill={palette.surface}
                  stroke={palette.textOnSurface}
                  strokeWidth="4"
                />
                <rect x={phoneW * 0.34} y="14" width={phoneW * 0.32} height="8" rx="4" fill={palette.border} />
                <rect x="16" y="40" width={phoneW - 32} height={phoneH * 0.36} rx="14" fill={palette.accent} />
                <rect x="16" y={phoneH * 0.36 + 56} width={phoneW - 32} height={phoneH * 0.18} rx="10" fill={palette.surfaceAlt} />
                <rect x="16" y={phoneH * 0.54 + 72} width={phoneW - 32} height={phoneH * 0.22} rx="10" fill={palette.accentSoft} />
              </g>
            )}
          </svg>
          <div
            className="relative z-10 flex items-center justify-between"
            style={{ padding: `${padY * 0.75}px ${padX * 0.85}px` }}
          >
            {el.content.eyebrow && (
              <span style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                {el.content.eyebrow}
              </span>
            )}
            <span
              style={{
                fontFamily: `'IBM Plex Mono', monospace`,
                fontSize: '14px',
                color: colors.muted,
              }}
            >
              {variant.toUpperCase()}
            </span>
          </div>
          <div
            className="relative z-10 flex items-end justify-between"
            style={{ padding: `${padY * 0.75}px ${padX * 0.85}px` }}
          >
            <div
              style={{ ...headingStyle, fontSize: '21px', fontWeight: 700 }}
              {...editableProps(el.id, 'subtitle', el.content.subtitle || 'Product Screen Showcase')}
            >
              {el.content.subtitle || 'Product Screen Showcase'}
            </div>
            <span
              style={{ ...bodyStyle, fontSize: '15px' }}
              {...editableProps(el.id, 'mediaLabel', el.content.mediaLabel || 'Editable Mockup Frame')}
            >
              {el.content.mediaLabel || 'Editable Mockup Frame'}
            </span>
          </div>
        </div>
      );
    }

    // 5E. GEOMETRIC ICON FEATURE CARD (Robinhood / Eco-Protection style)
    if (el.role === 'icon-feature-card') {
      const iconKind = el.content.iconKind || 'rings';
      const strokeCol = el.fillType === 'accent' ? colors.text : palette.accent;
      const iconFill = el.fillType === 'accent' ? 'rgba(255,255,255,0.16)' : palette.accentSoft;
      const titleSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * 0.3,
        text: el.content.title || 'Feature',
        preferredPx: typeScale.h3,
        minPx: 22,
        maxPx: 34,
        maxLines: 2,
      });

      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-3"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex items-center justify-between gap-3">
            <div
              className="flex items-center justify-center shrink-0"
              style={{
                width: '56px',
                height: '56px',
                backgroundColor: iconFill,
                borderRadius: `${Math.min(14, Math.max(4, dna.cornerRadius * 0.75))}px`,
              }}
            >
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                {iconKind === 'rings' && (
                  <>
                    <circle cx="16" cy="16" r="11" stroke={strokeCol} strokeWidth="2.4" />
                    <circle cx="16" cy="16" r="5" stroke={strokeCol} strokeWidth="2.4" />
                  </>
                )}
                {iconKind === 'bars' && (
                  <>
                    <rect x="5" y="18" width="5" height="9" rx="1.5" fill={strokeCol} />
                    <rect x="13.5" y="12" width="5" height="15" rx="1.5" fill={strokeCol} />
                    <rect x="22" y="6" width="5" height="21" rx="1.5" fill={strokeCol} />
                  </>
                )}
                {iconKind === 'compass' && (
                  <>
                    <circle cx="16" cy="16" r="11" stroke={strokeCol} strokeWidth="2.4" />
                    <polygon points="16,8 20,16 16,24 12,16" fill={strokeCol} />
                  </>
                )}
                {iconKind === 'layers' && (
                  <>
                    <rect x="6" y="7" width="20" height="5" rx="2" fill={strokeCol} />
                    <rect x="6" y="14" width="16" height="5" rx="2" fill={strokeCol} opacity="0.7" />
                    <rect x="6" y="21" width="12" height="5" rx="2" fill={strokeCol} opacity="0.45" />
                  </>
                )}
                {iconKind === 'grid' && (
                  <>
                    <rect x="6" y="6" width="8" height="8" rx="2" stroke={strokeCol} strokeWidth="2.4" />
                    <rect x="18" y="6" width="8" height="8" rx="2" fill={strokeCol} />
                    <rect x="6" y="18" width="8" height="8" rx="2" fill={strokeCol} />
                    <rect x="18" y="18" width="8" height="8" rx="2" stroke={strokeCol} strokeWidth="2.4" />
                  </>
                )}
                {iconKind === 'spark-diamond' && (
                  <polygon
                    points="16,4 28,16 16,28 4,16"
                    stroke={strokeCol}
                    strokeWidth="2.4"
                    fill="none"
                  />
                )}
              </svg>
            </div>
            {el.content.eyebrow && (
              <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                {el.content.eyebrow}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div
              style={{ ...headingStyle, fontSize: `${titleSize}px`, fontWeight: 700 }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
            {el.content.body && (
              <div
                style={{ ...bodyStyle, fontSize: `${el.h < 280 ? 17 : 20}px` }}
                {...editableProps(el.id, 'body', el.content.body)}
              >
                {el.content.body}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 5F. BIG STAT / MONUMENTAL TYPOGRAPHY MOSAIC (Mavence / Carbon style)
    if (el.role === 'big-stat-mosaic') {
      const valText = el.content.metricValue || '84%';
      const giantPx = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * 0.6,
        text: valText,
        preferredPx: 148,
        minPx: 54,
        maxPx: 176,
        maxLines: 1,
        charWidthFactor: 0.62,
      });
      return (
        <div
          className="w-full h-full flex flex-col justify-between"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div
            className="tabular-nums"
            style={{
              ...headingStyle,
              fontSize: `${giantPx}px`,
              fontWeight: 800,
              lineHeight: 0.92,
              letterSpacing: '-0.04em',
            }}
            {...editableProps(el.id, 'metricValue', el.content.metricValue)}
          >
            {valText}
          </div>
          {el.content.metricLabel && (
            <div
              style={{ ...bodyStyle, fontSize: '21px', fontWeight: 500 }}
              {...editableProps(el.id, 'metricLabel', el.content.metricLabel)}
            >
              {el.content.metricLabel}
            </div>
          )}
        </div>
      );
    }

    // 6. MEDIA PLACEHOLDER (Architectural / Browser / Device / Portrait Cutout Frame)
    if (el.role === 'media-placeholder' && el.boxMode !== 'shape') {
      const isBrowser = el.content.mediaStyle === 'browser-ui';
      const isDevice = el.content.mediaStyle === 'device-mockup';
      const isPortraitCutout = el.content.mediaStyle === 'portrait-cutout';

      if (el.content.customImageDataUrl) {
        const fitMode = el.photoFit || (isPortraitCutout ? 'contain' : 'cover');
        const effectiveCrop = activeCroppingId === el.id ? undefined : el.crop;
        return (
          <div className="w-full h-full relative overflow-hidden">
            <div
              className="flex items-end justify-center"
              style={getCropInnerBoxStyle(effectiveCrop)}
            >
              <img
                src={el.content.customImageDataUrl}
                alt={el.content.mediaLabel || 'Uploaded visual'}
                className={
                  isPortraitCutout && !el.photoFit
                    ? 'w-full h-full object-contain object-bottom pointer-events-none select-none'
                    : fitMode === 'contain'
                    ? 'w-full h-full object-contain pointer-events-none select-none'
                    : 'w-full h-full object-cover pointer-events-none select-none'
                }
                draggable={false}
              />
            </div>
          </div>
        );
      }

      if (isPortraitCutout) {
        return (
          <div className="w-full h-full relative overflow-hidden flex flex-col justify-end items-center">
            <svg
              className="w-full h-full pointer-events-none"
              viewBox="0 0 980 976"
              preserveAspectRatio="xMidYMax meet"
            >
              {/* Soft editorial aura behind subject */}
              <ellipse
                cx="500"
                cy="420"
                rx="320"
                ry="320"
                fill={palette.surfaceAlt}
                opacity="0.48"
              />
              {/* Bottom-anchored editorial portrait shoulders silhouette */}
              <path
                d="M 110 976 C 122 810 218 712 364 686 C 412 678 446 654 446 614 L 554 614 C 554 654 588 678 636 686 C 782 712 878 810 890 976 Z"
                fill={palette.accent}
                opacity="0.16"
              />
              <path
                d="M 110 976 C 122 810 218 712 364 686 C 412 678 446 654 446 614 L 554 614 C 554 654 588 678 636 686 C 782 712 878 810 890 976"
                fill="none"
                stroke={palette.accent}
                strokeWidth="3"
                strokeDasharray="10 10"
                opacity="0.45"
              />
              {/* Portrait head silhouette */}
              <ellipse
                cx="500"
                cy="392"
                rx="178"
                ry="226"
                fill={palette.accent}
                opacity="0.14"
                stroke={palette.accent}
                strokeWidth="3"
                strokeDasharray="10 10"
                strokeOpacity="0.45"
              />
              {/* Discreet focal hair/crown arch hint */}
              <path
                d="M 304 422 C 296 226 378 124 500 124 C 622 124 704 226 696 422"
                fill="none"
                stroke={palette.border}
                strokeWidth="2"
                opacity="0.7"
              />
            </svg>
            <div
              className="absolute bottom-8 right-8 px-4 py-2 rounded-full flex items-center gap-2"
              style={{
                backgroundColor: palette.surface,
                border: `1.5px solid ${palette.border}`,
                fontFamily: `'IBM Plex Mono', monospace`,
                fontSize: '15px',
                color: colors.muted,
              }}
            >
              <span>{el.content.mediaLabel || 'Drop Transparent PNG Cutout'}</span>
            </div>
          </div>
        );
      }

      return (
        <div className="w-full h-full relative overflow-hidden flex flex-col justify-between">
          {/* Subtle architectural diagonal grid SVG background */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox={`0 0 ${el.w} ${el.h}`}
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={`grid-${el.id}`}
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke={palette.border}
                  strokeWidth="1"
                  opacity="0.65"
                />
              </pattern>
            </defs>
            <rect width={el.w} height={el.h} fill={`url(#grid-${el.id})`} />
            {isBrowser ? (
              <g>
                <rect
                  x={el.w * 0.08}
                  y={el.h * 0.14}
                  width={el.w * 0.84}
                  height={el.h * 0.72}
                  rx={Math.min(16, dna.cornerRadius)}
                  fill={palette.surface}
                  stroke={palette.border}
                  strokeWidth="2"
                />
                <rect
                  x={el.w * 0.08}
                  y={el.h * 0.14}
                  width={el.w * 0.84}
                  height={42}
                  rx={Math.min(16, dna.cornerRadius)}
                  fill={palette.background}
                  stroke={palette.border}
                  strokeWidth="1.5"
                />
                <circle cx={el.w * 0.08 + 24} cy={el.h * 0.14 + 21} r="5" fill={palette.border} />
                <circle cx={el.w * 0.08 + 42} cy={el.h * 0.14 + 21} r="5" fill={palette.border} />
                <circle cx={el.w * 0.08 + 60} cy={el.h * 0.14 + 21} r="5" fill={palette.border} />
                {/* Interior wireframe layout shapes */}
                <rect
                  x={el.w * 0.12}
                  y={el.h * 0.14 + 66}
                  width={el.w * 0.24}
                  height={el.h * 0.52}
                  rx="8"
                  fill={palette.accentSoft}
                />
                <rect
                  x={el.w * 0.39}
                  y={el.h * 0.14 + 66}
                  width={el.w * 0.49}
                  height={el.h * 0.24}
                  rx="8"
                  fill={palette.accent}
                  opacity="0.88"
                />
                <rect
                  x={el.w * 0.39}
                  y={el.h * 0.14 + 66 + el.h * 0.28}
                  width={el.w * 0.23}
                  height={el.h * 0.24}
                  rx="8"
                  fill={palette.surfaceAlt}
                />
                <rect
                  x={el.w * 0.65}
                  y={el.h * 0.14 + 66 + el.h * 0.28}
                  width={el.w * 0.23}
                  height={el.h * 0.24}
                  rx="8"
                  fill={palette.surfaceAlt}
                />
              </g>
            ) : isDevice ? (
              <g>
                <rect
                  x={el.w * 0.14}
                  y={el.h * 0.1}
                  width={el.w * 0.72}
                  height={el.h * 0.8}
                  rx={Math.min(24, dna.cornerRadius + 4)}
                  fill={palette.surface}
                  stroke={palette.border}
                  strokeWidth="2.5"
                />
                <circle
                  cx={el.w * 0.5}
                  cy={el.h * 0.48}
                  r={Math.min(el.w, el.h) * 0.2}
                  fill={palette.accent}
                  opacity="0.85"
                />
                <rect
                  x={el.w * 0.24}
                  y={el.h * 0.74}
                  width={el.w * 0.52}
                  height="16"
                  rx="4"
                  fill={palette.border}
                />
              </g>
            ) : (
              <g>
                <circle
                  cx={el.w * 0.66}
                  cy={el.h * 0.36}
                  r={Math.min(el.w, el.h) * 0.24}
                  fill={palette.accent}
                  opacity="0.88"
                />
                <rect
                  x={el.w * 0.12}
                  y={el.h * 0.44}
                  width={el.w * 0.5}
                  height={el.h * 0.36}
                  rx={Math.min(14, dna.cornerRadius)}
                  fill={palette.surface}
                  stroke={palette.border}
                  strokeWidth="2"
                />
                <line
                  x1="0"
                  y1={el.h}
                  x2={el.w}
                  y2="0"
                  stroke={palette.border}
                  strokeWidth="1.5"
                  strokeDasharray="8 8"
                />
              </g>
            )}
          </svg>

          <div
            className="relative z-10 flex items-center justify-between"
            style={{ padding: `${padY * 0.75}px ${padX * 0.85}px` }}
          >
            <span style={eyebrowStyle}>{el.content.eyebrow || 'IMAGE FRAME'}</span>
            {el.content.mediaRatio && (
              <span
                className="tabular-nums"
                style={{
                  fontFamily: `'IBM Plex Mono', monospace`,
                  fontSize: '15px',
                  color: colors.muted,
                }}
              >
                {el.content.mediaRatio}
              </span>
            )}
          </div>

          <div
            className="relative z-10 flex items-end justify-between"
            style={{ padding: `${padY * 0.75}px ${padX * 0.85}px` }}
          >
            <div
              style={{
                ...headingStyle,
                fontSize: '22px',
                fontWeight: 600,
              }}
              {...editableProps(el.id, 'mediaLabel', el.content.mediaLabel)}
            >
              {el.content.mediaLabel}
            </div>
            <span
              style={{
                fontFamily: `'${dna.bodyFont}', sans-serif`,
                fontSize: '15px',
                color: colors.muted,
              }}
            >
              Canva Editable Frame
            </span>
          </div>
        </div>
      );
    }

    // 7. ILLUSTRATION FRAME (Geometric Primitive Shapes)
    if (el.role === 'illustration-frame') {
      const prims = el.content.primitives || [];
      const effectiveCrop = activeCroppingId === el.id ? undefined : el.crop;
      return (
        <div className="w-full h-full relative overflow-hidden">
          <div style={getCropInnerBoxStyle(effectiveCrop)}>
            <svg
              className="w-full h-full"
              viewBox={`0 0 ${el.w} ${el.h}`}
              preserveAspectRatio="none"
            >
              {prims.map((p, idx) => {
                const fill = getPrimitiveColor(p.colorRole, palette, colors.text);
                const px = p.nx * el.w;
                const py = p.ny * el.h;
                const pw = p.nw * el.w;
                const ph = p.nh * el.h;
                if (p.kind === 'circle') {
                  const r = Math.min(pw, ph) / 2;
                  return (
                    <circle
                      key={idx}
                      cx={px + pw / 2}
                      cy={py + ph / 2}
                      r={r}
                      fill={fill}
                      opacity={p.opacity}
                    />
                  );
                }
                return (
                  <rect
                    key={idx}
                    x={px}
                    y={py}
                    width={pw}
                    height={ph}
                    rx={p.kind === 'pill' ? ph / 2 : Math.min(12, dna.cornerRadius * 0.6)}
                    fill={fill}
                    opacity={p.opacity}
                  />
                );
              })}
            </svg>
          </div>
          {el.content.eyebrow && (
            <div
              className="absolute top-0 left-0"
              style={{ padding: `${padY * 0.7}px ${padX * 0.8}px`, ...eyebrowStyle }}
            >
              {el.content.eyebrow}
            </div>
          )}
        </div>
      );
    }

    // 7B. CONNECTOR RAIL (Timeline Spine + Circular Milestone Nodes)
    if (el.role === 'connector-rail') {
      const orientation = el.content.railOrientation || 'horizontal';
      const nodes = el.content.railNodes || [0.1, 0.5, 0.9];
      const activeIdx = el.content.railActiveIndex ?? nodes.length - 1;
      const isHoriz = orientation === 'horizontal';
      const firstPos = nodes[0] ?? 0.1;
      const lastPos = nodes[nodes.length - 1] ?? 0.9;

      return (
        <div className="w-full h-full pointer-events-none">
          <svg width={el.w} height={el.h} viewBox={`0 0 ${el.w} ${el.h}`}>
            {isHoriz ? (
              <g>
                <line
                  x1={firstPos * el.w}
                  y1={el.h / 2}
                  x2={lastPos * el.w}
                  y2={el.h / 2}
                  stroke={palette.border}
                  strokeWidth="4"
                />
                <line
                  x1={firstPos * el.w}
                  y1={el.h / 2}
                  x2={nodes[activeIdx] * el.w}
                  y2={el.h / 2}
                  stroke={palette.accent}
                  strokeWidth="4"
                  opacity="0.85"
                />
                {nodes.map((pos, idx) => {
                  const cx = pos * el.w;
                  const cy = el.h / 2;
                  const isAct = idx === activeIdx;
                  return (
                    <g key={idx}>
                      {isAct && (
                        <circle cx={cx} cy={cy} r="20" fill={palette.accent} opacity="0.18" />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isAct ? '11' : '9'}
                        fill={isAct ? palette.accent : palette.background}
                        stroke={palette.accent}
                        strokeWidth="4"
                      />
                    </g>
                  );
                })}
              </g>
            ) : (
              <g>
                <line
                  x1={el.w / 2}
                  y1={firstPos * el.h}
                  x2={el.w / 2}
                  y2={lastPos * el.h}
                  stroke={palette.border}
                  strokeWidth="4"
                />
                <line
                  x1={el.w / 2}
                  y1={firstPos * el.h}
                  x2={el.w / 2}
                  y2={nodes[activeIdx] * el.h}
                  stroke={palette.accent}
                  strokeWidth="4"
                  opacity="0.85"
                />
                {nodes.map((pos, idx) => {
                  const cx = el.w / 2;
                  const cy = pos * el.h;
                  const isAct = idx === activeIdx;
                  return (
                    <g key={idx}>
                      {isAct && (
                        <circle cx={cx} cy={cy} r="20" fill={palette.accent} opacity="0.18" />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isAct ? '11' : '9'}
                        fill={isAct ? palette.accent : palette.background}
                        stroke={palette.accent}
                        strokeWidth="4"
                      />
                    </g>
                  );
                })}
              </g>
            )}
          </svg>
        </div>
      );
    }

    // 7C. GANTT ROADMAP TRACK (Quarterly Columns + Staggered Duration Bars)
    if (el.role === 'gantt-track') {
      const cols = el.content.ganttColumns || ['Q1', 'Q2', 'Q3', 'Q4'];
      const rows = el.content.ganttRows || [];
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-4"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex items-center justify-between gap-4">
            {el.content.eyebrow && (
              <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                {el.content.eyebrow}
              </div>
            )}
            <div className="grid grid-cols-4 gap-3 w-[64%]">
              {cols.map((col, cIdx) => (
                <div
                  key={cIdx}
                  className="tabular-nums"
                  style={{
                    fontFamily: `'IBM Plex Mono', monospace`,
                    fontSize: '15px',
                    fontWeight: 600,
                    color: colors.muted,
                  }}
                  {...editableCustomProps(el.id, col, (val) => {
                    const nextCols = cols.map((c, i) => (i === cIdx ? val : c));
                    onUpdateElementContent?.(el.id, { ganttColumns: nextCols });
                  })}
                >
                  {col}
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center gap-3.5 min-h-0">
            {rows.map((row, idx) => {
              const patchRow = (patch: Partial<typeof row>) => {
                const next = rows.map((r, i) => (i === idx ? { ...r, ...patch } : r));
                onUpdateElementContent?.(el.id, { ganttRows: next });
              };
              return (
                <div
                  key={idx}
                  className="flex items-center gap-5 py-2.5"
                  style={{ borderTop: `1px solid ${palette.border}` }}
                >
                  <div className="w-[34%] flex items-baseline gap-3.5 shrink-0 min-w-0">
                    <span
                      className="tabular-nums"
                      style={{
                        fontFamily: `'${dna.headingFont}', sans-serif`,
                        fontSize: '22px',
                        fontWeight: 700,
                        color: row.highlighted ? colors.accent : colors.muted,
                      }}
                      {...editableCustomProps(el.id, row.phase, (val) => patchRow({ phase: val }))}
                    >
                      {row.phase}
                    </span>
                    <span
                      className="truncate"
                      style={{
                        ...headingStyle,
                        fontSize: '22px',
                        fontWeight: 600,
                      }}
                      {...editableCustomProps(el.id, row.title, (val) => patchRow({ title: val }))}
                    >
                      {row.title}
                    </span>
                  </div>

                  <div
                    className="flex-1 relative h-11 overflow-hidden"
                    style={{
                      backgroundColor: palette.isDark
                        ? 'rgba(255,255,255,0.05)'
                        : 'rgba(17,19,21,0.04)',
                      borderRadius: `${Math.min(10, dna.cornerRadius * 0.6)}px`,
                    }}
                  >
                    <div
                      className="absolute top-1.5 bottom-1.5 flex items-center justify-between px-4"
                      style={{
                        left: `${row.startPct}%`,
                        width: `${row.spanPct}%`,
                        backgroundColor: row.highlighted ? palette.accent : palette.accentSoft,
                        color: row.highlighted ? palette.textOnAccent : palette.textOnAccentSoft,
                        borderRadius: `${Math.min(8, dna.cornerRadius * 0.5)}px`,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: `'${dna.bodyFont}', sans-serif`,
                          fontSize: '15px',
                          fontWeight: 600,
                        }}
                        {...editableCustomProps(el.id, row.tag, (val) => patchRow({ tag: val }))}
                      >
                        {row.tag}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 7D. CONVERSION / PROCESS FUNNEL STAGES
    if (el.role === 'funnel-stage') {
      const stages = el.content.funnelStages || [];
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-4"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex flex-col gap-1.5">
            {el.content.eyebrow && (
              <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                {el.content.eyebrow}
              </div>
            )}
            {el.content.title && (
              <div
                style={{ ...headingStyle, fontSize: `${typeScale.h2}px`, fontWeight: 700 }}
                {...editableProps(el.id, 'title', el.content.title)}
              >
                {el.content.title}
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col justify-center gap-3.5 min-h-0">
            {stages.map((st, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === stages.length - 1;
              const patchStage = (patch: Partial<typeof st>) => {
                const next = stages.map((s, i) => (i === idx ? { ...s, ...patch } : s));
                onUpdateElementContent?.(el.id, { funnelStages: next });
              };
              return (
                <div key={idx} className="flex items-center gap-5">
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        style={{
                          ...headingStyle,
                          fontSize: '20px',
                          fontWeight: 600,
                        }}
                        {...editableCustomProps(el.id, st.stage, (val) => patchStage({ stage: val }))}
                      >
                        {st.stage}
                      </span>
                      <span
                        style={{ ...bodyStyle, fontSize: '16px' }}
                        {...editableCustomProps(el.id, st.note, (val) => patchStage({ note: val }))}
                      >
                        {st.note}
                      </span>
                    </div>
                    <div
                      className="h-9 flex items-center px-4"
                      style={{
                        width: `${Math.max(22, st.pct)}%`,
                        backgroundColor: isFirst || isLast ? palette.accent : palette.accentSoft,
                        color: isFirst || isLast ? palette.textOnAccent : palette.textOnAccentSoft,
                        borderRadius: `${Math.min(8, dna.cornerRadius * 0.5)}px`,
                      }}
                    >
                      <span
                        className="tabular-nums"
                        style={{
                          fontFamily: `'IBM Plex Mono', monospace`,
                          fontSize: '17px',
                          fontWeight: 600,
                        }}
                        {...editableCustomProps(el.id, st.value, (val) => patchStage({ value: val }))}
                      >
                        {st.value}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 7E. COMPARISON FEATURE MATRIX TABLE (Fully Inline-Editable & Customizable)
    if (el.role === 'comparison-table') {
      const headers = el.content.tableHeaders || ['Criteria', 'Option A', 'Option B'];
      const rows = el.content.tableRows || [];
      const tStyle = el.tableStyle || {
        headerVariant: 'minimal' as const,
        striped: false,
        bordered: true,
      };
      const commitHeader = (colIdx: number, nextVal: string) => {
        if (!onUpdateElementContent) return;
        const nextHeaders = [...headers];
        nextHeaders[colIdx] = nextVal;
        onUpdateElementContent(el.id, { tableHeaders: nextHeaders });
      };
      const commitCell = (rowIdx: number, colIdx: number, nextVal: string) => {
        if (!onUpdateElementContent) return;
        const nextRows = rows.map((row, idx) => {
          if (idx !== rowIdx) return row;
          if (colIdx === 0) return { ...row, criterion: nextVal };
          const nextVals = [...row.values];
          while (nextVals.length < headers.length - 1) nextVals.push('—');
          nextVals[colIdx - 1] = nextVal;
          return { ...row, values: nextVals };
        });
        onUpdateElementContent(el.id, { tableRows: nextRows });
      };

      const headerBg =
        tStyle.headerVariant === 'accent'
          ? palette.accent
          : tStyle.headerVariant === 'tinted'
          ? palette.accentSoft
          : 'transparent';
      const headerInk =
        tStyle.headerVariant === 'accent'
          ? palette.textOnAccent
          : tStyle.headerVariant === 'tinted'
          ? palette.textOnAccentSoft
          : colors.text;

      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-3"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div className="flex-1 flex flex-col justify-center min-h-0 overflow-hidden">
            <div
              className="grid gap-3 items-center"
              style={{
                gridTemplateColumns: `1.25fr repeat(${Math.max(1, headers.length - 1)}, 1fr)`,
                backgroundColor: headerBg,
                padding: tStyle.headerVariant === 'minimal' ? '0 0 12px 0' : '12px 14px',
                borderRadius: tStyle.headerVariant === 'minimal' ? '0px' : '8px',
                borderBottom:
                  tStyle.headerVariant === 'minimal' ? `2px solid ${palette.border}` : 'none',
              }}
            >
              {headers.map((h, i) => (
                <div
                  key={`th-${i}`}
                  contentEditable={interactive && Boolean(onUpdateElementContent)}
                  suppressContentEditableWarning
                  onPointerDown={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    selectIds([el.id]);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') e.currentTarget.blur();
                    e.stopPropagation();
                  }}
                  onBlur={(e) => {
                    const txt = (e.currentTarget.textContent || '').trim();
                    if (txt !== h) commitHeader(i, txt);
                  }}
                  className="outline-none focus:ring-2 focus:ring-[#2563EB]/60 rounded-sm cursor-text select-text"
                  style={{
                    fontFamily: `'${activeHeadingFont}', sans-serif`,
                    fontSize: '20px',
                    fontWeight: 700,
                    color:
                      tStyle.headerVariant === 'minimal' && i === headers.length - 1
                        ? colors.accent
                        : headerInk,
                  }}
                >
                  {h}
                </div>
              ))}
            </div>
            <div className="flex flex-col">
              {rows.map((r, rIdx) => (
                <div
                  key={`tr-${rIdx}`}
                  className="grid gap-3 items-center"
                  style={{
                    gridTemplateColumns: `1.25fr repeat(${Math.max(1, headers.length - 1)}, 1fr)`,
                    padding: tStyle.headerVariant === 'minimal' ? '14px 0' : '12px 14px',
                    borderBottom: tStyle.bordered ? `1px solid ${palette.border}` : 'none',
                    backgroundColor:
                      tStyle.striped && rIdx % 2 === 1
                        ? palette.isDark
                          ? 'rgba(255,255,255,0.04)'
                          : 'rgba(15,23,42,0.03)'
                        : 'transparent',
                  }}
                >
                  <div
                    contentEditable={interactive && Boolean(onUpdateElementContent)}
                    suppressContentEditableWarning
                    onPointerDown={(e) => {
                      if (!interactive) return;
                      e.stopPropagation();
                      selectIds([el.id]);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') e.currentTarget.blur();
                      e.stopPropagation();
                    }}
                    onBlur={(e) => {
                      const txt = (e.currentTarget.textContent || '').trim();
                      if (txt !== r.criterion) commitCell(rIdx, 0, txt);
                    }}
                    className="outline-none focus:ring-2 focus:ring-[#2563EB]/60 rounded-sm cursor-text select-text"
                    style={{
                      fontFamily: `'${activeHeadingFont}', sans-serif`,
                      fontSize: '19px',
                      fontWeight: 600,
                      color: colors.text,
                    }}
                  >
                    {r.criterion}
                  </div>
                  {Array.from({ length: Math.max(1, headers.length - 1) }).map((_, vIdx) => {
                    const val = r.values[vIdx] ?? '—';
                    return (
                      <div
                        key={`td-${rIdx}-${vIdx}`}
                        contentEditable={interactive && Boolean(onUpdateElementContent)}
                        suppressContentEditableWarning
                        onPointerDown={(e) => {
                          if (!interactive) return;
                          e.stopPropagation();
                          selectIds([el.id]);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') e.currentTarget.blur();
                          e.stopPropagation();
                        }}
                        onBlur={(e) => {
                          const txt = (e.currentTarget.textContent || '').trim();
                          if (txt !== val) commitCell(rIdx, vIdx + 1, txt);
                        }}
                        className="outline-none focus:ring-2 focus:ring-[#2563EB]/60 rounded-sm cursor-text select-text"
                        style={{
                          ...bodyStyle,
                          color: vIdx === headers.length - 2 ? colors.text : colors.muted,
                          fontWeight: vIdx === headers.length - 2 ? 600 : 400,
                          fontSize: '18px',
                        }}
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 8. AGENDA DIRECTORY LIST
    if (el.role === 'list-agenda') {
      const items = el.content.agendaItems || [];
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-4"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex flex-col gap-2">
            {el.content.eyebrow && (
              <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                {el.content.eyebrow}
              </div>
            )}
            {el.content.title && (
              <div
                style={{ ...headingStyle, fontSize: `${typeScale.h2}px`, fontWeight: 700 }}
                {...editableProps(el.id, 'title', el.content.title)}
              >
                {el.content.title}
              </div>
            )}
          </div>
          <div className="flex-1 flex flex-col justify-center divide-y" style={{ borderColor: palette.border }}>
            {items.map((item, idx) => {
              const patchItem = (patch: Partial<typeof item>) => {
                const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                onUpdateElementContent?.(el.id, { agendaItems: next });
              };
              return (
                <div
                  key={idx}
                  className="flex items-baseline gap-6 py-3.5"
                  style={{ borderColor: palette.border }}
                >
                  <span
                    className="tabular-nums shrink-0"
                    style={{
                      fontFamily: `'${dna.headingFont}', sans-serif`,
                      fontSize: '26px',
                      fontWeight: 700,
                      color: colors.accent,
                    }}
                    {...editableCustomProps(el.id, item.number, (val) => patchItem({ number: val }))}
                  >
                    {item.number}
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div
                      style={{
                        ...headingStyle,
                        fontSize: '24px',
                        fontWeight: 600,
                      }}
                      {...editableCustomProps(el.id, item.title, (val) => patchItem({ title: val }))}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{ ...bodyStyle, fontSize: '18px' }}
                      {...editableCustomProps(el.id, item.detail, (val) => patchItem({ detail: val }))}
                    >
                      {item.detail}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 9. COMPARISON COLUMN
    if (el.role === 'comparison-col') {
      const bullets = el.content.bullets || [];
      const titleSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: Math.min(130, el.h * 0.24),
        text: el.content.title || 'Comparison',
        preferredPx: typeScale.h2,
        minPx: 26,
        maxPx: 44,
        maxLines: 2,
      });
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-6"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex flex-col gap-3">
            {el.content.eyebrow && (
              <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
                {el.content.eyebrow}
              </div>
            )}
            <div
              style={{ ...headingStyle, fontSize: `${titleSize}px`, fontWeight: 700 }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
          </div>
          <div className="flex-1 flex flex-col justify-center gap-5">
            {bullets.map((b, idx) => (
              <div key={idx} className="flex items-start gap-4">
                <span
                  className="tabular-nums shrink-0 mt-0.5"
                  style={{
                    fontFamily: `'IBM Plex Mono', monospace`,
                    fontSize: '18px',
                    fontWeight: 600,
                    color: el.fillType === 'accent' ? colors.text : colors.accent,
                  }}
                >
                  0{idx + 1}
                </span>
                <div
                  style={{ ...bodyStyle, color: colors.text, opacity: 0.92, fontSize: '21px' }}
                  {...editableCustomProps(el.id, b, (val) => {
                    const next = bullets.map((item, i) => (i === idx ? val : item));
                    onUpdateElementContent?.(el.id, { bullets: next });
                  })}
                >
                  {b}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 10. TIMELINE STEP / AGENDA MODULE
    if (el.role === 'timeline-step') {
      const titleSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * 0.34,
        text: el.content.title || 'Milestone',
        preferredPx: typeScale.h3,
        minPx: 22,
        maxPx: 36,
        maxLines: 2,
      });
      return (
        <div
          className="w-full h-full flex flex-col justify-between"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex items-center justify-between gap-3 w-full">
            <span
              className="tabular-nums"
              style={{
                fontFamily: `'${dna.headingFont}', sans-serif`,
                fontSize: `${Math.min(48, Math.max(28, el.h * 0.14))}px`,
                fontWeight: 700,
                color: el.fillType === 'accent' ? colors.text : colors.accent,
                lineHeight: 1,
              }}
              {...editableProps(el.id, 'stepIndex', el.content.stepIndex)}
            >
              {el.content.stepIndex}
            </span>
            {el.content.stepDate && (
              <span
                style={{ ...eyebrowStyle, fontSize: '15px' }}
                {...editableProps(el.id, 'stepDate', el.content.stepDate)}
              >
                {el.content.stepDate}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2.5">
            <div
              style={{ ...headingStyle, fontSize: `${titleSize}px`, fontWeight: 700 }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
            {el.content.body && (
              <div
                style={{
                  ...bodyStyle,
                  fontSize: `${el.h < 250 ? 17 : 20}px`,
                }}
                {...editableProps(el.id, 'body', el.content.body)}
              >
                {el.content.body}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 11. QUOTE BLOCK
    if (el.role === 'quote-block') {
      const quoteSize = computeAdaptiveFontSize({
        boxW: el.w,
        boxH: el.h * 0.58,
        text: el.content.title || 'Quote',
        preferredPx: typeScale.h1,
        minPx: 30,
        maxPx: 64,
        maxLines: 5,
      });
      return (
        <div
          className="w-full h-full flex flex-col justify-between"
          style={{ padding: `${padY + 14}px ${padX + 14}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div
            style={{
              ...headingStyle,
              fontSize: `${quoteSize}px`,
              fontWeight: 600,
              lineHeight: 1.24,
            }}
            {...editableProps(el.id, 'title', el.content.title)}
          >
            {el.content.title}
          </div>
          <div className="flex flex-col gap-1">
            <div
              style={{
                fontFamily: `'${dna.headingFont}', sans-serif`,
                fontSize: '24px',
                fontWeight: 700,
                color: colors.text,
              }}
              {...editableProps(el.id, 'author', el.content.author)}
            >
              {el.content.author}
            </div>
            {el.content.authorRole && (
              <div
                style={{ ...bodyStyle, fontSize: '19px' }}
                {...editableProps(el.id, 'authorRole', el.content.authorRole)}
              >
                {el.content.authorRole}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 12. SECTION DIVIDER NUMERAL
    if (el.role === 'divider-numeral') {
      const numSize = Math.round(Math.min(el.w * 0.45, el.h * 0.5, 220));
      return (
        <div
          className="w-full h-full flex flex-col justify-between"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div
            className="tabular-nums"
            style={{
              ...headingStyle,
              fontSize: `${numSize}px`,
              fontWeight: 700,
              lineHeight: 0.9,
              letterSpacing: '-0.04em',
            }}
            {...editableProps(el.id, 'stepIndex', el.content.stepIndex)}
          >
            {el.content.stepIndex}
          </div>
        </div>
      );
    }

    // 13. BRAND GUIDELINES: LOGO CLEAR-SPACE
    if (el.role === 'brand-logo') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div className="flex-1 flex items-center justify-center my-4">
            <div
              className="relative flex items-center justify-center px-14 py-9"
              style={{
                border: `2px dashed ${el.fillType === 'accent' ? 'rgba(255,255,255,0.45)' : palette.accent}`,
                borderRadius: `${Math.min(12, dna.cornerRadius * 0.5)}px`,
              }}
            >
              <span
                className="absolute -top-6 left-1/2 -translate-x-1/2 tabular-nums"
                style={{ fontFamily: `'IBM Plex Mono', monospace`, fontSize: '14px', color: colors.muted }}
              >
                1x clear space
              </span>
              <span
                style={{
                  ...headingStyle,
                  fontSize: `${Math.min(72, Math.max(42, el.w * 0.09))}px`,
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                }}
                {...editableProps(el.id, 'brandName', el.content.brandName)}
              >
                {el.content.brandName || 'MODULA'}
              </span>
            </div>
          </div>
          {el.content.subtitle && (
            <div
              style={{ ...bodyStyle, fontSize: '18px' }}
              {...editableProps(el.id, 'subtitle', el.content.subtitle)}
            >
              {el.content.subtitle}
            </div>
          )}
        </div>
      );
    }

    // 14. BRAND GUIDELINES: COLOR SWATCHES
    if (el.role === 'brand-swatches') {
      const swatches = el.content.swatches || [];
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-4"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          <div className="flex items-baseline justify-between gap-4">
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
            <div
              style={{ ...bodyStyle, fontSize: '17px' }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
          </div>
          <div
            className="flex-1 grid gap-4"
            style={{
              gridTemplateColumns:
                el.w > el.h * 1.25
                  ? `repeat(${swatches.length}, minmax(0, 1fr))`
                  : 'repeat(2, minmax(0, 1fr))',
            }}
          >
            {swatches.map((sw, sIdx) => {
              const swContrast = contrastRatio(sw.hex, '#FFFFFF') >= contrastRatio(sw.hex, '#111315')
                ? '#FFFFFF'
                : '#111315';
              const patchSw = (patch: Partial<typeof sw>) => {
                const next = swatches.map((item, i) => (i === sIdx ? { ...item, ...patch } : item));
                onUpdateElementContent?.(el.id, { swatches: next });
              };
              return (
                <div
                  key={sIdx}
                  className="flex flex-col justify-between p-4"
                  style={{
                    backgroundColor: sw.hex,
                    color: swContrast,
                    border: `1px solid ${palette.border}`,
                    borderRadius: `${Math.min(12, dna.cornerRadius * 0.6)}px`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ fontSize: '15px', fontWeight: 600 }}
                      {...editableCustomProps(el.id, sw.label, (val) => patchSw({ label: val }))}
                    >
                      {sw.label}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: '14px', opacity: 0.78 }}>
                      {sw.ratio}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span
                      className="tabular-nums"
                      style={{ fontFamily: `'IBM Plex Mono', monospace`, fontSize: '18px', fontWeight: 600 }}
                    >
                      {sw.hex}
                    </span>
                    <span
                      style={{ fontSize: '13px', opacity: 0.76 }}
                      {...editableCustomProps(el.id, sw.role, (val) => patchSw({ role: val }))}
                    >
                      {sw.role}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 15. BRAND GUIDELINES: TYPOGRAPHY SPECIMEN
    if (el.role === 'brand-type') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-3"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div className="flex items-baseline justify-between gap-6">
            <div
              style={{
                ...headingStyle,
                fontSize: `${Math.min(116, Math.max(64, el.h * 0.34))}px`,
                fontWeight: 700,
                lineHeight: 0.95,
              }}
            >
              Aa
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <div
                style={{ ...headingStyle, fontSize: '30px', fontWeight: 700 }}
                {...editableProps(el.id, 'title', el.content.title)}
              >
                {el.content.title}
              </div>
              <div
                style={{ ...bodyStyle, fontSize: '18px' }}
                {...editableProps(el.id, 'subtitle', el.content.subtitle)}
              >
                {el.content.subtitle}
              </div>
            </div>
          </div>
          <div
            className="flex items-center justify-between pt-3"
            style={{
              borderTop: `1px solid ${palette.border}`,
              fontFamily: `'IBM Plex Mono', monospace`,
              fontSize: '15px',
              color: colors.muted,
            }}
          >
            <span>H1 {typeScale.h1}px</span>
            <span>H2 {typeScale.h2}px</span>
            <span>Body {typeScale.body}px</span>
            <span>Scale {dna.typeScale}×</span>
          </div>
        </div>
      );
    }

    // 16. BRAND GUIDELINES: GRID SHOWCASE
    if (el.role === 'brand-grid') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between gap-4"
          style={{ padding: `${padY}px ${padX}px` }}
        >
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div className="flex-1 grid grid-cols-12 gap-1.5 py-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                style={{
                  backgroundColor:
                    el.fillType === 'accent' ? 'rgba(255,255,255,0.22)' : palette.accentSoft,
                  borderRadius: '3px',
                }}
              />
            ))}
          </div>
          <div className="flex flex-col gap-0.5">
            <div
              style={{ ...headingStyle, fontSize: '26px', fontWeight: 700 }}
              {...editableProps(el.id, 'title', el.content.title)}
            >
              {el.content.title}
            </div>
            <div
              style={{ ...bodyStyle, fontSize: '17px' }}
              {...editableProps(el.id, 'subtitle', el.content.subtitle)}
            >
              {el.content.subtitle}
            </div>
          </div>
        </div>
      );
    }

    // 17. DEFAULT TEXT CARD
    const cardTitleSize = computeAdaptiveFontSize({
      boxW: el.w,
      boxH: el.h * 0.34,
      text: el.content.title || 'Insight',
      preferredPx: typeScale.h2,
      minPx: 24,
      maxPx: 42,
      maxLines: 2,
    });
    const cardBodySize = Math.max(13, Math.round((el.h < 260 ? 18 : 22) * fScale));
    return (
      <div
        className={`w-full h-full flex flex-col ${vJustifyClass} ${alignClass}`}
        style={{ padding: `${padY}px ${padX}px` }}
      >
        <div className={`flex flex-col gap-3 w-full ${alignClass}`}>
          {el.content.eyebrow && (
            <div style={eyebrowStyle} {...editableProps(el.id, 'eyebrow', el.content.eyebrow)}>
              {el.content.eyebrow}
            </div>
          )}
          <div
            style={{ ...headingStyle, fontSize: `${cardTitleSize}px`, fontWeight: 700 }}
            {...editableProps(el.id, 'title', el.content.title)}
          >
            {el.content.title}
          </div>
        </div>
        {el.content.body && (
          <div
            style={{ ...bodyStyle, fontSize: `${cardBodySize}px` }}
            {...editableProps(el.id, 'body', el.content.body)}
          >
            {el.content.body}
          </div>
        )}
      </div>
    );
  };

  const fittedW = Math.max(120, Math.floor(canvasW * effectiveScale));
  const fittedH = Math.max(90, Math.floor(canvasH * effectiveScale));
  const selectedEl = interactive
    ? elements.find((item) => item.id === selectedElementId) || null
    : null;
  // Keep selection handles crisp ~10px on screen at any zoom level
  const invScale = clamp(1 / Math.max(effectiveScale, 0.2), 0.7, 3.2);
  const handleSize = Math.round(11 * invScale);
  const strokeW = Math.max(2, Math.round(2 * invScale));

  return (
    <div
      ref={containerRef}
      onPointerDown={handleStagePointerDown}
      className={
        fitContainer
          ? `relative w-full h-full flex items-center justify-center overflow-hidden select-none ${
              isPanning
                ? 'cursor-grabbing'
                : isSpaceHeld
                ? 'cursor-grab'
                : ''
            } ${className}`
          : `relative w-full overflow-hidden select-none ${className}`
      }
      style={
        !fitContainer
          ? { aspectRatio: `${canvasW} / ${canvasH}` }
          : undefined
      }
      onClick={() => {
        if (!interactive || isPanning || marqueeJustFinishedRef.current) return;
        selectIds([]);
      }}
      onContextMenu={(e) => {
        if (!interactive || !onContextMenuCanvas) return;
        e.preventDefault();
        onContextMenuCanvas({ clientX: e.clientX, clientY: e.clientY, elementId: null });
      }}
    >
      <div
        className={
          fitContainer
            ? frameless
              ? 'relative overflow-hidden shrink-0'
              : 'relative overflow-hidden shrink-0 rounded-md border border-[#D8DCE3] shadow-[0_12px_36px_rgba(17,19,21,0.08)] bg-white'
            : 'relative w-full h-full overflow-hidden'
        }
        style={
          fitContainer
            ? {
                width: `${fittedW}px`,
                height: `${fittedH}px`,
                transform:
                  pan.x !== 0 || pan.y !== 0 ? `translate3d(${pan.x}px, ${pan.y}px, 0)` : undefined,
              }
            : undefined
        }
      >
        <div
          ref={slideSurfaceRef}
          dir={isRtl ? 'rtl' : 'ltr'}
          style={{
            width: `${canvasW}px`,
            height: `${canvasH}px`,
            transform: `scale(${effectiveScale})`,
            transformOrigin: 'top left',
            backgroundColor: palette.background,
            backgroundImage: slide.dna.backgroundGradient
              ? buildCssGradient(slide.dna.backgroundGradient)
              : undefined,
            position: 'absolute',
            top: 0,
            left: 0,
          }}
        >
        {/* Hidden file picker for click-to-upload on any Photo Frame box */}
        {interactive && (
          <input
            ref={photoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              const targetId = pendingPhotoElIdRef.current;
              if (file && targetId) {
                applyPhotoFileToElement(targetId, file);
              }
              pendingPhotoElIdRef.current = null;
              e.target.value = '';
            }}
          />
        )}

        {/* Slide Elements */}
        {elements.map((el) => {
          if (el.hidden) return null;
          const colors = resolveElementColors(el.fillType, palette, el.customBgHex, el.inkTone);
          const isCoupled = coupledIds.includes(el.id);
          const isSwapTarget = swapTargetId === el.id;
          const isGhostDragging = dragGhostOffset?.id === el.id;
          const isPhotoFrame = isPhotoFrameEl(el);
          const isFileDropHot = fileDragOverId === el.id;
          const isPaletteSwatch = el.boxMode === 'color-palette';
          const isPortraitCutout = el.content.mediaStyle === 'portrait-cutout';
          const hasFill = !isPaletteSwatch && Boolean(el.customBgHex || el.fillType !== 'none');
          const radius =
            isPaletteSwatch
              ? 0
              : !hasFill && (!isPhotoFrame || isPortraitCutout)
              ? 0
              : el.cornerRadiusOverride !== undefined
              ? el.cornerRadiusOverride
              : dna.cornerRadius;

          const borderStyle =
            isPaletteSwatch || !hasFill
              ? 'none'
              : dna.surfaceStyle === 'outlined'
              ? `2px solid ${palette.border}`
              : dna.surfaceStyle === 'elevated'
              ? `1px solid ${palette.border}`
              : el.fillType === 'media'
              ? `1px solid ${palette.border}`
              : 'none';

          const shadowStyle =
            !isPaletteSwatch && hasFill && dna.surfaceStyle === 'elevated'
              ? palette.isDark
                ? '0 14px 36px rgba(0,0,0,0.45)'
                : '0 14px 34px rgba(15,23,42,0.08)'
              : 'none';

          const effectsCss = buildElementEffectsCss(el.effects, shadowStyle, borderStyle);
          const hasTextOffset = Boolean(el.textOffsetX || el.textOffsetY);
          const baseOpacity = effectsCss.opacity !== undefined ? Number(effectsCss.opacity) : 1;

          return (
            <div
              key={el.id}
              data-el-case={el.textTransform && el.textTransform !== 'none' ? el.textTransform : undefined}
              data-el-fw={el.fontWeightOverride || undefined}
              data-el-italic={el.fontStyleOverride === 'italic' ? 'true' : undefined}
              data-el-underline={el.textDecorationOverride === 'underline' ? 'true' : undefined}
              onPointerDown={(e) => handleElementPointerDown(e, el)}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
              }}
              onContextMenu={(e) => {
                if (!interactive || !onContextMenuCanvas) return;
                e.preventDefault();
                e.stopPropagation();
                if (!activeSelectedIds.includes(el.id)) {
                  selectIds(resolveGroupSelectionIds(el.id, elements));
                }
                onContextMenuCanvas({ clientX: e.clientX, clientY: e.clientY, elementId: el.id });
              }}
              onDoubleClick={(e) => {
                if (!interactive || el.locked || !isCroppableElement(el)) return;
                e.stopPropagation();
                selectIds([el.id]);
                setActiveCroppingId(el.id);
              }}
              onDragOver={(e) => {
                if (!interactive || el.locked || !isPhotoFrame) return;
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'copy';
                if (fileDragOverId !== el.id) setFileDragOverId(el.id);
              }}
              onDragLeave={(e) => {
                if (!interactive || !isPhotoFrame) return;
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setFileDragOverId((cur) => (cur === el.id ? null : cur));
                }
              }}
              onDrop={(e) => {
                if (!interactive || el.locked || !isPhotoFrame) return;
                e.preventDefault();
                e.stopPropagation();
                setFileDragOverId(null);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  applyPhotoFileToElement(el.id, file);
                }
              }}
              style={{
                position: 'absolute',
                left: `${el.x}px`,
                top: `${el.y}px`,
                width: `${el.w}px`,
                height: `${el.h}px`,
                backgroundColor: isPaletteSwatch
                  ? 'transparent'
                  : el.gradient
                  ? el.gradient.stops[0]?.color || colors.bg
                  : isPhotoFrame && !isPortraitCutout && !hasFill && !el.content.customImageDataUrl
                  ? palette.surfaceAlt
                  : colors.bg,
                backgroundImage:
                  isPaletteSwatch ? undefined : buildCssGradient(el.gradient),
                borderRadius: `${radius}px`,
                border: isPaletteSwatch ? 'none' : effectsCss.border ?? borderStyle,
                boxShadow: isPaletteSwatch ? 'none' : effectsCss.boxShadow ?? shadowStyle,
                filter: effectsCss.filter,
                backdropFilter: isPaletteSwatch ? undefined : effectsCss.backdropFilter,
                WebkitBackdropFilter: isPaletteSwatch
                  ? undefined
                  : (effectsCss as Record<string, string | undefined>).WebkitBackdropFilter,
                overflow: isPaletteSwatch ? 'visible' : 'hidden',
                cursor: el.locked ? 'default' : interactive && !isSpaceHeld ? 'move' : 'default',
                transform: isGhostDragging
                  ? `translate3d(${dragGhostOffset.dx}px, ${dragGhostOffset.dy}px, 0)`
                  : undefined,
                opacity: isGhostDragging ? Math.min(0.78, baseOpacity) : baseOpacity,
                zIndex: isGhostDragging
                  ? 25
                  : isFileDropHot
                  ? 20
                  : isSwapTarget
                  ? 15
                  : el.zIndex ?? (el.freeform ? 8 : 1),
                outline: isFileDropHot
                  ? `${strokeW * 2}px dashed #2563EB`
                  : isSwapTarget
                  ? `${strokeW * 1.5}px dashed #2563EB`
                  : interactive && activeSelectedIds.length > 1 && activeSelectedIds.includes(el.id)
                  ? `${strokeW}px solid #2563EB`
                  : isCoupled
                  ? `${strokeW}px dashed #0D9488`
                  : 'none',
                outlineOffset: isFileDropHot || isSwapTarget || isCoupled ? '2px' : '0px',
              }}
            >
              {hasTextOffset ? (
                <div
                  className="w-full h-full"
                  style={{
                    transform: `translate(${el.textOffsetX || 0}px, ${el.textOffsetY || 0}px)`,
                  }}
                >
                  {renderElementInner(el)}
                </div>
              ) : (
                renderElementInner(el)
              )}

              {/* Live Drag-and-Drop Photo Overlay */}
              {isFileDropHot && (
                <div
                  className="absolute inset-0 pointer-events-none flex items-center justify-center"
                  style={{
                    backgroundColor: 'rgba(37, 99, 235, 0.22)',
                    backdropFilter: 'blur(2px)',
                  }}
                >
                  <div
                    className="px-5 py-2.5 rounded-full font-semibold shadow-lg"
                    style={{
                      backgroundColor: '#2563EB',
                      color: '#FFFFFF',
                      fontFamily: `'Inter', sans-serif`,
                      fontSize: '20px',
                    }}
                  >
                    {el.content.customImageDataUrl ? 'Release to Replace Photo' : 'Release to Place Photo'}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* FLEXIBLE PAGE NUMBER OVERLAY (Per-Slide Show/Hide · Roman / Arabic) */}
        {slide.pageNumber?.enabled && pageNumberText && (() => {
          const pos = slide.pageNumber.position || 'bottom-right';
          const padEdgeX = Math.max(36, Math.round(dna.margin * 0.65));
          const padEdgeY = Math.max(24, Math.round(dna.margin * 0.42));
          const posStyle: React.CSSProperties =
            pos === 'bottom-left'
              ? { left: `${padEdgeX}px`, bottom: `${padEdgeY}px` }
              : pos === 'bottom-center'
              ? { left: '50%', bottom: `${padEdgeY}px`, transform: 'translateX(-50%)' }
              : pos === 'top-left'
              ? { left: `${padEdgeX}px`, top: `${padEdgeY}px` }
              : pos === 'top-right'
              ? { right: `${padEdgeX}px`, top: `${padEdgeY}px` }
              : { right: `${padEdgeX}px`, bottom: `${padEdgeY}px` };
          return (
            <div
              className="pointer-events-none select-none tabular-nums"
              style={{
                position: 'absolute',
                ...posStyle,
                zIndex: 22,
                fontFamily: `'IBM Plex Mono', '${dna.bodyFont}', sans-serif`,
                fontSize: '20px',
                fontWeight: 600,
                letterSpacing: '0.04em',
                color: palette.mutedOnBg,
              }}
            >
              {pageNumberText}
            </div>
          );
        })()}

        {/* MARQUEE MULTI-SELECT BOX */}
        {interactive && marqueeRect && (
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              left: `${marqueeRect.x}px`,
              top: `${marqueeRect.y}px`,
              width: `${marqueeRect.w}px`,
              height: `${marqueeRect.h}px`,
              backgroundColor: 'rgba(37, 99, 235, 0.12)',
              border: `${Math.max(1.5, Math.round(1.5 * invScale))}px solid #2563EB`,
              zIndex: 36,
            }}
          />
        )}

        {/* MULTI-SELECT SHARED BOUNDING BOX OVERLAY */}
        {interactive && activeSelectedIds.length > 1 && (() => {
          const selEls = elements.filter((item) => activeSelectedIds.includes(item.id));
          if (selEls.length < 2) return null;
          const minX = Math.min(...selEls.map((e) => e.x));
          const minY = Math.min(...selEls.map((e) => e.y));
          const maxX = Math.max(...selEls.map((e) => e.x + e.w));
          const maxY = Math.max(...selEls.map((e) => e.y + e.h));
          const sharedGroupId =
            selEls[0].groupId && selEls.every((e) => e.groupId === selEls[0].groupId)
              ? selEls[0].groupId
              : null;
          return (
            <div
              className="pointer-events-none"
              style={{
                position: 'absolute',
                left: `${minX}px`,
                top: `${minY}px`,
                width: `${maxX - minX}px`,
                height: `${maxY - minY}px`,
                border: `${strokeW}px dashed #2563EB`,
                zIndex: 29,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: `${-Math.round(32 * invScale)}px`,
                  transform: 'translateX(-50%)',
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  fontSize: `${Math.round(11 * invScale)}px`,
                  padding: `${Math.round(3 * invScale)}px ${Math.round(8 * invScale)}px`,
                  borderRadius: `${Math.round(4 * invScale)}px`,
                  whiteSpace: 'nowrap',
                  fontFamily: 'IBM Plex Mono, monospace',
                  fontWeight: 600,
                }}
              >
                {sharedGroupId ? `Group · ${selEls.length} objects` : `${selEls.length} selected`}
              </div>
            </div>
          );
        })()}

        {/* INTERACTIVE SELECTION BOX + 8 RESIZE HANDLES OVERLAY (hidden while cropping or multi-selecting) */}
        {interactive && selectedEl && activeSelectedIds.length === 1 && !dragGhostOffset && activeCroppingId !== selectedEl.id && (
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              left: `${selectedEl.x}px`,
              top: `${selectedEl.y}px`,
              width: `${selectedEl.w}px`,
              height: `${selectedEl.h}px`,
              border: `${strokeW}px solid #2563EB`,
              zIndex: 28,
            }}
          >
            {/* Live Dimension & Auto-Layout Coupling Pill */}
            {(activeAction !== 'idle' || coupledIds.length > 0) && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: `${-Math.round(34 * invScale)}px`,
                  transform: 'translateX(-50%)',
                  backgroundColor: '#111315',
                  color: '#FFFFFF',
                  fontSize: `${Math.round(12 * invScale)}px`,
                  padding: `${Math.round(4 * invScale)}px ${Math.round(9 * invScale)}px`,
                  borderRadius: `${Math.round(4 * invScale)}px`,
                  whiteSpace: 'nowrap',
                  fontFamily: 'IBM Plex Mono, monospace',
                  fontWeight: 600,
                }}
              >
                {selectedEl.w} × {selectedEl.h}
                {coupledIds.length > 0 ? ` · Auto +${coupledIds.length}` : ''}
              </div>
            )}

            {/* 8 Interactive Resize Handles */}
            {onElementsChange &&
              RESIZE_HANDLES.map((h) => (
                <div
                  key={h.id}
                  onPointerDown={(e) => handleResizePointerDown(e, selectedEl, h.id)}
                  title={`Resize (${h.id.toUpperCase()})`}
                  className="pointer-events-auto"
                  style={{
                    position: 'absolute',
                    left: `${h.leftPct}%`,
                    top: `${h.topPct}%`,
                    width: `${handleSize}px`,
                    height: `${handleSize}px`,
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: '#FFFFFF',
                    border: `${Math.max(1.5, Math.round(1.8 * invScale))}px solid #2563EB`,
                    borderRadius: `${Math.max(2, Math.round(2 * invScale))}px`,
                    cursor: h.cursor,
                    boxShadow: '0 1px 4px rgba(15,23,42,0.22)',
                  }}
                />
              ))}
          </div>
        )}

        {/* INTERACTIVE ON-CANVAS CROP MODE OVERLAY (Double-click any SVG, Photo, PNG, Icon, or Illustration) */}
        {interactive &&
          selectedEl &&
          activeCroppingId === selectedEl.id &&
          (() => {
            const crop = normalizeCropRect(selectedEl.crop);
            const cl = crop.left * selectedEl.w;
            const ct = crop.top * selectedEl.h;
            const cr = crop.right * selectedEl.w;
            const cb = crop.bottom * selectedEl.h;
            const cw = Math.max(12, selectedEl.w - cl - cr);
            const ch = Math.max(12, selectedEl.h - ct - cb);
            const placeToolbarAbove = selectedEl.y + selectedEl.h > canvasH - Math.round(90 * invScale);
            const canReset =
              hasActiveCrop(selectedEl.crop) ||
              Boolean(selectedEl.content.customSvgVector?.originalViewBox);
            const canAutoTrim =
              (selectedEl.role === 'custom-svg' && Boolean(selectedEl.content.customSvgVector)) ||
              Boolean(selectedEl.content.customImageDataUrl);
            const cropHandleSize = Math.max(11, Math.round(12 * invScale));
            const cropBorderW = Math.max(2, Math.round(2 * invScale));

            return (
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  position: 'absolute',
                  left: `${selectedEl.x}px`,
                  top: `${selectedEl.y}px`,
                  width: `${selectedEl.w}px`,
                  height: `${selectedEl.h}px`,
                  zIndex: 35,
                }}
              >
                {/* 4 Dimmed Mask Strips outside the active crop rectangle */}
                <div
                  className="pointer-events-none"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: '100%',
                    height: `${ct}px`,
                    backgroundColor: 'rgba(15, 23, 42, 0.56)',
                  }}
                />
                <div
                  className="pointer-events-none"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: `${ct + ch}px`,
                    width: '100%',
                    height: `${cb}px`,
                    backgroundColor: 'rgba(15, 23, 42, 0.56)',
                  }}
                />
                <div
                  className="pointer-events-none"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: `${ct}px`,
                    width: `${cl}px`,
                    height: `${ch}px`,
                    backgroundColor: 'rgba(15, 23, 42, 0.56)',
                  }}
                />
                <div
                  className="pointer-events-none"
                  style={{
                    position: 'absolute',
                    left: `${cl + cw}px`,
                    top: `${ct}px`,
                    width: `${cr}px`,
                    height: `${ch}px`,
                    backgroundColor: 'rgba(15, 23, 42, 0.56)',
                  }}
                />

                {/* Active Bright Crop Window + Rule-of-Thirds + Pan Drag */}
                <div
                  onPointerDown={(e) => handleCropDragPointerDown(e, selectedEl, 'pan')}
                  title="Drag to move crop window · Drag handles to trim edges"
                  style={{
                    position: 'absolute',
                    left: `${cl}px`,
                    top: `${ct}px`,
                    width: `${cw}px`,
                    height: `${ch}px`,
                    border: `${cropBorderW}px solid #FFFFFF`,
                    boxShadow: `0 0 0 ${Math.max(1, Math.round(1.5 * invScale))}px #2563EB`,
                    cursor: 'grab',
                  }}
                >
                  {/* Subtle Rule-of-Thirds Grid */}
                  <div
                    className="pointer-events-none"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundImage:
                        'linear-gradient(to right, transparent 33.2%, rgba(255,255,255,0.45) 33.3%, transparent 33.6%, transparent 66.5%, rgba(255,255,255,0.45) 66.6%, transparent 66.9%), linear-gradient(to bottom, transparent 33.2%, rgba(255,255,255,0.45) 33.3%, transparent 33.6%, transparent 66.5%, rgba(255,255,255,0.45) 66.6%, transparent 66.9%)',
                    }}
                  />

                  {/* 8 High-Contrast Crop Handles */}
                  {RESIZE_HANDLES.map((h) => {
                    const isEdge = h.id === 'n' || h.id === 's' || h.id === 'e' || h.id === 'w';
                    const isHorizEdge = h.id === 'n' || h.id === 's';
                    const isVertEdge = h.id === 'e' || h.id === 'w';
                    const wPx = isHorizEdge
                      ? Math.max(24, Math.round(28 * invScale))
                      : isVertEdge
                      ? Math.max(7, Math.round(7 * invScale))
                      : cropHandleSize;
                    const hPx = isVertEdge
                      ? Math.max(24, Math.round(28 * invScale))
                      : isHorizEdge
                      ? Math.max(7, Math.round(7 * invScale))
                      : cropHandleSize;
                    return (
                      <div
                        key={`crop-${h.id}`}
                        onPointerDown={(e) => handleCropDragPointerDown(e, selectedEl, h.id)}
                        title={`Crop (${h.id.toUpperCase()})`}
                        style={{
                          position: 'absolute',
                          left: `${h.leftPct}%`,
                          top: `${h.topPct}%`,
                          width: `${wPx}px`,
                          height: `${hPx}px`,
                          transform: 'translate(-50%, -50%)',
                          backgroundColor: isEdge ? '#FFFFFF' : '#2563EB',
                          border: `${Math.max(1.5, Math.round(2 * invScale))}px solid ${
                            isEdge ? '#2563EB' : '#FFFFFF'
                          }`,
                          borderRadius: `${Math.max(3, Math.round(3 * invScale))}px`,
                          cursor: h.cursor,
                          boxShadow: '0 2px 6px rgba(15,23,42,0.35)',
                        }}
                      />
                    );
                  })}
                </div>

                {/* Floating Crop Action Bar (Auto-Trim / Reset / Done) */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    ...(placeToolbarAbove
                      ? { bottom: `calc(100% + ${Math.round(14 * invScale)}px)` }
                      : { top: `calc(100% + ${Math.round(14 * invScale)}px)` }),
                    transform: 'translateX(-50%)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: `${Math.round(6 * invScale)}px`,
                    padding: `${Math.round(5 * invScale)}px ${Math.round(8 * invScale)}px`,
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    borderRadius: `${Math.round(9 * invScale)}px`,
                    boxShadow: '0 10px 28px rgba(15, 23, 42, 0.36)',
                    whiteSpace: 'nowrap',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${Math.round(12 * invScale)}px`,
                    fontWeight: 600,
                    zIndex: 40,
                  }}
                >
                  <span
                    style={{
                      opacity: 0.72,
                      paddingRight: `${Math.round(4 * invScale)}px`,
                      fontSize: `${Math.round(11 * invScale)}px`,
                    }}
                  >
                    Crop
                  </span>
                  {canAutoTrim && onAutoTrimElement && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAutoTrimElement(selectedEl.id);
                      }}
                      style={{
                        padding: `${Math.round(4 * invScale)}px ${Math.round(9 * invScale)}px`,
                        borderRadius: `${Math.round(6 * invScale)}px`,
                        backgroundColor: 'rgba(255,255,255,0.14)',
                        color: '#FFFFFF',
                        cursor: 'pointer',
                        border: 'none',
                        fontSize: 'inherit',
                        fontWeight: 600,
                      }}
                    >
                      Auto-Trim
                    </button>
                  )}
                  {canReset && onResetElementCrop && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResetElementCrop(selectedEl.id);
                      }}
                      style={{
                        padding: `${Math.round(4 * invScale)}px ${Math.round(9 * invScale)}px`,
                        borderRadius: `${Math.round(6 * invScale)}px`,
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        color: '#E2E8F0',
                        cursor: 'pointer',
                        border: 'none',
                        fontSize: 'inherit',
                        fontWeight: 500,
                      }}
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveCroppingId(null);
                    }}
                    style={{
                      padding: `${Math.round(4 * invScale)}px ${Math.round(10 * invScale)}px`,
                      borderRadius: `${Math.round(6 * invScale)}px`,
                      backgroundColor: '#2563EB',
                      color: '#FFFFFF',
                      cursor: 'pointer',
                      border: 'none',
                      fontSize: 'inherit',
                      fontWeight: 600,
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            );
          })()}

        {/* DESIGN X-RAY OVERLAY */}
        {showXRay && (
          <div className="absolute inset-0 pointer-events-none z-30">
            <svg width={canvasW} height={canvasH} viewBox={`0 0 ${canvasW} ${canvasH}`}>
              {/* Safe Margin Frame */}
              <rect
                x={guides.margin}
                y={guides.margin}
                width={canvasW - guides.margin * 2}
                height={canvasH - guides.margin * 2}
                fill="none"
                stroke="#2563EB"
                strokeWidth="2"
                strokeDasharray="10 8"
                opacity="0.7"
              />

              {/* Mathematical Proportion & Grid Guide Lines */}
              {guides.lines
                .filter((l) => l.kind !== 'margin')
                .map((line, i) => {
                  const strokeColor =
                    line.kind === 'golden'
                      ? '#D97706'
                      : line.kind === 'third'
                      ? '#0D9488'
                      : '#2563EB';
                  if (line.orientation === 'v') {
                    return (
                      <g key={`v-${i}`}>
                        <line
                          x1={line.position}
                          y1={guides.margin}
                          x2={line.position}
                          y2={canvasH - guides.margin}
                          stroke={strokeColor}
                          strokeWidth={line.kind === 'column' ? '1.5' : '2.2'}
                          strokeDasharray={line.kind === 'column' ? '6 6' : '12 6'}
                          opacity={line.kind === 'column' ? '0.35' : '0.72'}
                        />
                        {line.label && (
                          <text
                            x={line.position + 8}
                            y={guides.margin - 12}
                            fill={strokeColor}
                            fontSize="16"
                            fontFamily="IBM Plex Mono, monospace"
                            fontWeight="600"
                          >
                            {line.label}
                          </text>
                        )}
                      </g>
                    );
                  }
                  return (
                    <g key={`h-${i}`}>
                      <line
                        x1={guides.margin}
                        y1={line.position}
                        x2={canvasW - guides.margin}
                        y2={line.position}
                        stroke={strokeColor}
                        strokeWidth="2.2"
                        strokeDasharray="12 6"
                        opacity="0.72"
                      />
                      {line.label && (
                        <text
                          x={guides.margin - 6}
                          y={line.position - 8}
                          textAnchor="end"
                          fill={strokeColor}
                          fontSize="16"
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight="600"
                        >
                          {line.label}
                        </text>
                      )}
                    </g>
                  );
                })}

              {/* Element Bounding Outlines & Hierarchy Tags */}
              {elements.map((el) => {
                const tagColor =
                  el.tier === 'hero'
                    ? '#DC2626'
                    : el.tier === 'header'
                    ? '#2563EB'
                    : el.tier === 'secondary'
                    ? '#0D9488'
                    : '#7C3AED';
                const areaPct = Math.round(((el.w * el.h) / (canvasW * canvasH)) * 100);
                return (
                  <g key={`xray-${el.id}`}>
                    <rect
                      x={el.x}
                      y={el.y}
                      width={el.w}
                      height={el.h}
                      fill="none"
                      stroke={tagColor}
                      strokeWidth="2"
                      opacity="0.82"
                    />
                    <rect
                      x={el.x + 8}
                      y={el.y + 8}
                      width={Math.min(el.w - 16, 260)}
                      height="30"
                      rx="4"
                      fill={tagColor}
                      opacity="0.92"
                    />
                    <text
                      x={el.x + 18}
                      y={el.y + 28}
                      fill="#FFFFFF"
                      fontSize="15"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                    >
                      {el.hierarchyTag} · {areaPct}%
                    </text>
                  </g>
                );
              })}

              {/* Primary Focal Point Target Crosshair */}
              <g>
                <circle
                  cx={guides.focalPoint.x}
                  cy={guides.focalPoint.y}
                  r="26"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="3"
                />
                <circle cx={guides.focalPoint.x} cy={guides.focalPoint.y} r="6" fill="#DC2626" />
                <line
                  x1={guides.focalPoint.x - 42}
                  y1={guides.focalPoint.y}
                  x2={guides.focalPoint.x + 42}
                  y2={guides.focalPoint.y}
                  stroke="#DC2626"
                  strokeWidth="2"
                />
                <line
                  x1={guides.focalPoint.x}
                  y1={guides.focalPoint.y - 42}
                  x2={guides.focalPoint.x}
                  y2={guides.focalPoint.y + 42}
                  stroke="#DC2626"
                  strokeWidth="2"
                />
              </g>
            </svg>

            {/* Quadrant Visual Weight Indicators */}
            <div
              className="absolute top-3 left-4 font-studio-mono text-[16px] font-semibold px-2.5 py-1 rounded"
              style={{ backgroundColor: 'rgba(17,19,21,0.82)', color: '#FFFFFF' }}
            >
              TL Weight {guides.quadrantWeights[0]}%
            </div>
            <div
              className="absolute top-3 right-4 font-studio-mono text-[16px] font-semibold px-2.5 py-1 rounded"
              style={{ backgroundColor: 'rgba(17,19,21,0.82)', color: '#FFFFFF' }}
            >
              TR Weight {guides.quadrantWeights[1]}%
            </div>
            <div
              className="absolute bottom-3 left-4 font-studio-mono text-[16px] font-semibold px-2.5 py-1 rounded"
              style={{ backgroundColor: 'rgba(17,19,21,0.82)', color: '#FFFFFF' }}
            >
              BL Weight {guides.quadrantWeights[2]}%
            </div>
            <div
              className="absolute bottom-3 right-4 font-studio-mono text-[16px] font-semibold px-2.5 py-1 rounded"
              style={{ backgroundColor: 'rgba(17,19,21,0.82)', color: '#FFFFFF' }}
            >
              BR Weight {guides.quadrantWeights[3]}%
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
