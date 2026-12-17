import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  RefreshCw,
  Undo2,
  Redo2,
  ScanLine,
  Lock,
  Unlock,
  ChevronDown,
  Check,
  Shuffle,
  LayoutGrid,
  Square,
  SlidersHorizontal,
  Sun,
  Moon,
  Globe,
  FileCode2,
  Copy,
  Image as ImageIcon,
  Printer,
  FileJson,
  Layers,
  Play,
  ZoomIn,
  ZoomOut,
  AlignLeft,
  AlignCenter,
  AlignRight,
  CopyPlus,
  Trash2,
  Bold,
  Italic,
  Underline,
  BarChart3,
  PanelBottom,
  X,
  Plus,
  Sparkles,
  Wand2,
  RotateCcw,
  Hash,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Columns2,
  Rows2,
  Type,
  Shapes,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  ArrowDownToLine,
  Crop,
  Scissors,
  Palette,
  Table2,
  Group,
  Ungroup,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignHorizontalSpaceAround,
  AlignVerticalSpaceAround,
  MoveUpRight,
  Blend,
  FilePlus2,
} from 'lucide-react';
import {
  AestheticStyle,
  BentoHeaderPlacement,
  CanvasDimensions,
  CanvasMode,
  ChartKind,
  ColorPaletteLayoutStyle,
  ContextSpec,
  CustomSvgVectorAsset,
  ElementContent,
  ElementFillType,
  FocalPreference,
  GeneratedSlide,
  GradientFillConfig,
  LayoutElement,
  LayoutLocks,
  LayoutStructure,
  ProportionSystem,
  SavedColorPalette,
  SlideArchetype,
  SlidePageNumberConfig,
  SwatchLabelPosition,
  TextDirection,
  VisualDNA,
} from './types/layout';
import { createDefaultContextSpec } from './engine/contentBank';
import {
  applyCustomBackgroundToPalette,
  getAutoPaletteCount,
  resolvePalette,
  WORLD_STYLE_PRESETS,
} from './engine/colorEngine';
import { buildCssGradient } from './engine/gradientEngine';
import { GOOGLE_FONTS_CATALOG, loadAnyGoogleFont } from './engine/googleFontsCatalog';
import { CURATED_FONT_PAIRINGS } from './engine/typographyEngine';
import { removeImageBackground } from './engine/bgRemovalEngine';
import { MAX_EDITABLE_SVG_COLORS, parseUploadedSvgVector } from './engine/customSvgVectorEngine';
import {
  autoTrimImageElementCrop,
  autoTrimSvgVectorAsset,
  hasActiveCrop,
  isCroppableElement,
  restoreSvgOriginalViewBox,
} from './engine/assetCropEngine';
import {
  createDefaultPaletteBoxConfig,
  normalizeHex6,
  subdivideBoxIntoSwatchElements,
} from './engine/colorPaletteBoxEngine';
import { PropertyInspector } from './components/PropertyInspector';
import { LayersPanel } from './components/LayersPanel';
import {
  buildPaletteTokensFromCustomColors,
  loadSavedColorPalettes,
  persistSavedColorPalettes,
} from './engine/savedPaletteEngine';
import {
  canDetachBoxAndText,
  detachElementIntoSeparateLayers,
  explodeSlideIntoSeparateLayers,
} from './engine/layerSystemEngine';
import {
  DEFAULT_PAGE_NUMBER_CONFIG,
  computeDeckPageNumbers,
} from './engine/pageNumberEngine';
import { GENERIC_CHART_CATALOG } from './engine/svgChartEngine';
import { buildIllustrationPrimitives } from './engine/contentBank';
import { resolveElementSurfaceHex } from './engine/colorSpecimenEngine';
import {
  formatDimensionsLabel,
  getSlideDimensions,
  mirrorElementsHorizontal,
  rescaleElementsToCanvas,
} from './engine/canvasMetrics';
import {
  ARCHETYPE_META,
  ExploreWallCard,
  generateExploreWallBatch,
  generateUniqueSlide,
} from './engine/layoutGenerator';
import { PatternSpec } from './engine/patternRegistry';
import { exportSlidesToPptx } from './engine/pptxExporter';
import {
  copyDeckSvgToClipboard,
  copySlideSvgToClipboard,
  exportDeckToFigmaSvg,
  exportDeckToJson,
  exportSlidesToHtmlDeck,
  exportSlidesToPdfPrint,
  exportSlideToFigmaSvg,
  exportSlideToPng,
} from './engine/webAndFigmaExporter';
import { clamp } from './engine/mathUtils';
import { solveNumericGeometryEdit } from './engine/autoLayoutSolver';
import { SlideCanvas } from './components/SlideCanvas';
import { ControlPanel, ControlRailTab } from './components/ControlPanel';
import { DeckFilmstrip, FilmstripMode } from './components/DeckFilmstrip';
import { ExploreWall } from './components/ExploreWall';
import { PatternLibrary } from './components/PatternLibrary';
import { AiDeckCompiler } from './components/AiDeckCompiler';
import { LivePresentation } from './components/LivePresentation';
import { DocsHub } from './components/DocsHub';

const STORAGE_KEY = 'modula_studio_deck_v1';
const APPEARANCE_KEY = 'modula_ui_appearance_v1';

type WorkspaceTab = 'library' | 'studio' | 'compiler' | 'docs';
type UiThemeMode = 'light' | 'dark';
type UiLookMode = 'standard' | 'studio';
type UiAccent = 'blue' | 'graphite' | 'violet' | 'teal' | 'orange';

interface UiAppearance {
  theme: UiThemeMode;
  look: UiLookMode;
  accent: UiAccent;
}

interface PersistedState {
  deckDNA: VisualDNA;
  slides: GeneratedSlide[];
  activeSlideId: string;
  recentSignatures: string[];
}

function loadAppearance(): UiAppearance {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UiAppearance>;
      return {
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        look: parsed.look === 'studio' ? 'studio' : 'standard',
        accent: parsed.accent || 'blue',
      };
    }
  } catch {
    // Fallback to clean default
  }
  return { theme: 'light', look: 'standard', accent: 'blue' };
}

function createInitialDNA(): VisualDNA {
  const aesthetic: AestheticStyle = 'minimal-editorial';
  const palette = resolvePalette('auto', aesthetic, 0, ['#1D4ED8', '#F2F2EF']);
  return {
    aesthetic,
    cornerRadius: 12,
    surfaceStyle: 'outlined',
    margin: 72,
    gutter: 24,
    colorMode: 'auto',
    customBrandHex: ['#1D4ED8'],
    paletteIndex: 0,
    palette,
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
    typeScale: 1.25,
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed?.slides?.length > 0 && parsed.deckDNA) {
        const hydratedSlides = parsed.slides.map((s) => ({
          ...s,
          contextSpec: {
            ...createDefaultContextSpec(),
            ...(s.contextSpec || {}),
          },
        }));
        return {
          ...parsed,
          slides: hydratedSlides,
        };
      }
    }
  } catch {
    // Ignore storage read errors and initialize cleanly
  }

  const deckDNA = createInitialDNA();
  const initialSlide = explodeSlideIntoSeparateLayers(
    generateUniqueSlide(
      {
        canvasMode: 'presentation',
        archetype: 'cover',
        structure: 'editorial',
        proportionSystem: 'golden',
        bentoCount: 5,
        bentoHeader: 'top',
        focalPreference: 'typography',
        contextSpec: {
          ...createDefaultContextSpec(),
          coverTopology: 'color-block-mosaic',
        },
        dna: deckDNA,
      },
      []
    )
  );

  return {
    deckDNA,
    slides: [initialSlide],
    activeSlideId: initialSlide.id,
    recentSignatures: [initialSlide.signature],
  };
}

const ACCENT_SWATCHES: { id: UiAccent; label: string; dot: string }[] = [
  { id: 'blue', label: 'Blue', dot: '#2563EB' },
  { id: 'graphite', label: 'Graphite', dot: '#18181B' },
  { id: 'violet', label: 'Violet', dot: '#6D28D9' },
  { id: 'teal', label: 'Teal', dot: '#0F766E' },
  { id: 'orange', label: 'Orange', dot: '#C2410C' },
];

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('library');
  const [appearance, setAppearance] = useState<UiAppearance>(() => loadAppearance());
  const [appearanceOpen, setAppearanceOpen] = useState(false);

  const [deckDNA, setDeckDNA] = useState<VisualDNA>(initial.deckDNA);
  const [slides, setSlides] = useState<GeneratedSlide[]>(initial.slides);
  const [activeSlideId, setActiveSlideId] = useState<string>(initial.activeSlideId);
  const [recentSignatures, setRecentSignatures] = useState<string[]>(initial.recentSignatures);

  // Undo / Redo snapshot stacks
  const [past, setPast] = useState<
    { slides: GeneratedSlide[]; deckDNA: VisualDNA; activeSlideId: string }[]
  >([]);
  const [future, setFuture] = useState<
    { slides: GeneratedSlide[]; deckDNA: VisualDNA; activeSlideId: string }[]
  >([]);

  const [locks, setLocks] = useState<LayoutLocks>({
    colors: true,
    fonts: true,
    dna: true,
  });
  const [showXRay, setShowXRay] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [fixAutoLayout, setFixAutoLayout] = useState(true);
  const [isPresenting, setIsPresenting] = useState(false);
  const [viewMode, setViewMode] = useState<'canvas' | 'explore'>('canvas');
  const [exploreWorldStyles, setExploreWorldStyles] = useState(true);
  const [exploreCards, setExploreCards] = useState<ExploreWallCard[]>([]);
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const selectedElementId =
    selectedElementIds.length > 0 ? selectedElementIds[selectedElementIds.length - 1] : null;
  const setSelectedElementId = useCallback((id: string | null) => {
    setSelectedElementIds(id ? [id] : []);
  }, []);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    elementId: string | null;
  } | null>(null);
  const [activeRailTab, setActiveRailTab] = useState<ControlRailTab | null>(null);
  const [activeRightTab, setActiveRightTab] = useState<'properties' | 'layers' | 'effects' | null>(null);
  const [savedPalettes, setSavedPalettes] = useState<SavedColorPalette[]>(() =>
    loadSavedColorPalettes()
  );
  useEffect(() => {
    persistSavedColorPalettes(savedPalettes);
  }, [savedPalettes]);
  const [filmstripMode, setFilmstripMode] = useState<FilmstripMode>('compact');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [croppingElementId, setCroppingElementId] = useState<string | null>(null);
  const [isTrimmingAsset, setIsTrimmingAsset] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'exporting' | 'done'>('idle');
  const [exportToast, setExportToast] = useState<string | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const sidebarPhotoInputRef = useRef<HTMLInputElement>(null);
  const sidebarSvgInputRef = useRef<HTMLInputElement>(null);

  const elementFontChoices = useMemo(() => {
    const names = new Set<string>();
    GOOGLE_FONTS_CATALOG.forEach((f) => names.add(f.family));
    CURATED_FONT_PAIRINGS.forEach((p) => {
      names.add(p.heading);
      names.add(p.body);
    });
    return Array.from(names).sort();
  }, []);

  const deckPageNumbers = useMemo(() => computeDeckPageNumbers(slides), [slides]);

  const activeSlide = useMemo(
    () => slides.find((s) => s.id === activeSlideId) || slides[0],
    [slides, activeSlideId]
  );

  const activeDims = useMemo(
    () => getSlideDimensions(activeSlide.dimensions),
    [activeSlide.dimensions]
  );

  const selectedElement = useMemo(
    () => activeSlide.elements.find((e) => e.id === selectedElementId) || null,
    [activeSlide, selectedElementId]
  );

  const activeChartElement = useMemo(() => {
    if (selectedElement && selectedElement.role === 'chart-bars') return selectedElement;
    return activeSlide.elements.find((e) => e.role === 'chart-bars') || null;
  }, [activeSlide.elements, selectedElement]);

  // Sync UI Stacks semantic design tokens to root <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', appearance.theme === 'dark');
    root.dataset.look = appearance.look;
    root.dataset.accent = appearance.accent;
    try {
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
    } catch {
      // Ignore storage errors
    }
  }, [appearance]);

  // Close canvas right-click context menu on outside click or Escape
  useEffect(() => {
    if (!contextMenu) return;
    const handleDismiss = () => setContextMenu(null);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('mousedown', handleDismiss);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleDismiss);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [contextMenu]);

  // Persist deck, DNA, and recent anti-repeat signatures to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        deckDNA,
        slides,
        activeSlideId,
        recentSignatures: recentSignatures.slice(-24),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [deckDNA, slides, activeSlideId, recentSignatures]);

  // Preload active slide fonts (supports all 1,700+ Google Fonts)
  useEffect(() => {
    loadAnyGoogleFont(activeSlide.dna.headingFont);
    loadAnyGoogleFont(activeSlide.dna.bodyFont);
  }, [activeSlide.dna.headingFont, activeSlide.dna.bodyFont]);

  const showToast = useCallback((msg: string) => {
    setExportToast(msg);
    setTimeout(() => setExportToast((prev) => (prev === msg ? null : prev)), 2200);
  }, []);

  const pushHistory = useCallback(() => {
    setPast((prev) => [...prev.slice(-24), { slides, deckDNA, activeSlideId }]);
    setFuture([]);
  }, [slides, deckDNA, activeSlideId]);

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [{ slides, deckDNA, activeSlideId }, ...f.slice(0, 24)]);
      setSlides(previous.slides);
      setDeckDNA(previous.deckDNA);
      setActiveSlideId(previous.activeSlideId);
      setSelectedElementId(null);
      return prev.slice(0, -1);
    });
  }, [slides, deckDNA, activeSlideId]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setPast((p) => [...p.slice(-24), { slides, deckDNA, activeSlideId }]);
      setSlides(next.slides);
      setDeckDNA(next.deckDNA);
      setActiveSlideId(next.activeSlideId);
      setSelectedElementId(null);
      return prev.slice(1);
    });
  }, [slides, deckDNA, activeSlideId]);

  /** Regenerates the active slide geometry with optional unlocked attribute exploration */
  const regenerateActiveSlide = useCallback(
    (
      overrides?: Partial<{
        canvasMode: CanvasMode;
        archetype: SlideArchetype;
        structure: LayoutStructure;
        proportionSystem: ProportionSystem;
        bentoCount: number;
        bentoHeader: BentoHeaderPlacement;
        focalPreference: FocalPreference;
        contextSpec: ContextSpec;
        dna: VisualDNA;
      }>,
      mutateUnlocked = false,
      preserveTopologySeed = false
    ) => {
      if (!preserveTopologySeed) {
        pushHistory();
      }
      let nextDNA = overrides?.dna ? { ...overrides.dna } : { ...activeSlide.dna };

      if (mutateUnlocked) {
        if (!locks.dna) {
          const aesthetics: AestheticStyle[] = [
            'minimal-editorial',
            'modern-tech',
            'swiss-brutalist',
            'color-block-mosaic',
            'editorial-magazine',
            'corporate-bold',
            'warm-organic',
            'dark-mode',
          ];
          const nextAesthetic = aesthetics[Math.floor(Math.random() * aesthetics.length)];
          const radii = [0, 8, 12, 16, 20];
          const surfaces: VisualDNA['surfaceStyle'][] = ['flat', 'outlined', 'elevated'];
          nextDNA = {
            ...nextDNA,
            aesthetic: nextAesthetic,
            cornerRadius: radii[Math.floor(Math.random() * radii.length)],
            surfaceStyle: surfaces[Math.floor(Math.random() * surfaces.length)],
          };
        }
        if (!locks.colors && nextDNA.colorMode === 'auto') {
          const count = getAutoPaletteCount(nextDNA.aesthetic);
          const nextIdx =
            (nextDNA.paletteIndex + 1 + Math.floor(Math.random() * Math.max(1, count - 1))) %
            count;
          nextDNA = {
            ...nextDNA,
            paletteIndex: nextIdx,
            customBackgroundHex: undefined,
            backgroundGradient: undefined,
            palette: resolvePalette('auto', nextDNA.aesthetic, nextIdx, nextDNA.customBrandHex),
          };
        } else if (!locks.dna) {
          nextDNA = {
            ...nextDNA,
            palette: resolvePalette(
              nextDNA.colorMode,
              nextDNA.aesthetic,
              nextDNA.paletteIndex,
              nextDNA.customBrandHex,
              nextDNA.customBackgroundHex
            ),
          };
        }
        if (!locks.fonts) {
          const pairing =
            CURATED_FONT_PAIRINGS[Math.floor(Math.random() * CURATED_FONT_PAIRINGS.length)];
          loadAnyGoogleFont(pairing.heading);
          loadAnyGoogleFont(pairing.body);
          nextDNA = {
            ...nextDNA,
            headingFont: pairing.heading,
            bodyFont: pairing.body,
          };
        }
      }

      const nextContextSpec: ContextSpec = {
        ...createDefaultContextSpec(),
        ...(activeSlide.contextSpec || {}),
        ...(overrides?.contextSpec || {}),
      };

      const regenerated = generateUniqueSlide(
        {
          canvasMode: overrides?.canvasMode ?? activeSlide.canvasMode,
          archetype: overrides?.archetype ?? activeSlide.archetype,
          structure: overrides?.structure ?? activeSlide.structure,
          proportionSystem: overrides?.proportionSystem ?? activeSlide.proportionSystem,
          bentoCount: overrides?.bentoCount ?? activeSlide.bentoCount,
          bentoHeader: overrides?.bentoHeader ?? activeSlide.bentoHeader,
          focalPreference: overrides?.focalPreference ?? activeSlide.focalPreference,
          contextSpec: nextContextSpec,
          dna: nextDNA,
        },
        preserveTopologySeed ? [] : recentSignatures,
        activeSlide.id,
        activeSlide.overrideDNA,
        preserveTopologySeed ? activeSlide.seed : undefined
      );

      // Preserve current slide's custom dimensions & RTL direction after regeneration
      const curDims = getSlideDimensions(activeSlide.dimensions);
      const curDir = activeSlide.direction || 'ltr';
      let finalElements = regenerated.elements;
      if (curDims.width !== 1920 || curDims.height !== 1080) {
        finalElements = rescaleElementsToCanvas(
          finalElements,
          1920,
          1080,
          curDims.width,
          curDims.height
        );
      }
      if (curDir === 'rtl') {
        finalElements = mirrorElementsHorizontal(finalElements, curDims.width, 'rtl');
      }
      const finalizedSlide: GeneratedSlide = explodeSlideIntoSeparateLayers({
        ...regenerated,
        dimensions: curDims,
        direction: curDir,
        specimenMode: activeSlide.specimenMode,
        elements: finalElements,
      });

      setSlides((prev) =>
        prev.map((s) => {
          if (s.id === activeSlide.id) return finalizedSlide;
          if (!activeSlide.overrideDNA && !s.overrideDNA && mutateUnlocked) {
            return { ...s, dna: structuredClone(nextDNA) };
          }
          return s;
        })
      );
      if (!activeSlide.overrideDNA && mutateUnlocked) {
        setDeckDNA(nextDNA);
      }
      setRecentSignatures((prev) => [...prev.slice(-20), finalizedSlide.signature]);
      setSelectedElementId(null);
    },
    [activeSlide, locks, pushHistory, recentSignatures]
  );

  /** Updates Visual DNA and propagates cleanly to deck (unless slide overrides style) */
  const handleChangeDNA = useCallback(
    (patch: Partial<VisualDNA>) => {
      pushHistory();
      const base = activeSlide.overrideDNA ? activeSlide.dna : deckDNA;
      const paletteChoiceChanged =
        patch.paletteIndex !== undefined ||
        patch.aesthetic !== undefined ||
        patch.colorMode !== undefined;
      const merged: VisualDNA = {
        ...base,
        ...patch,
        ...(paletteChoiceChanged && patch.customBackgroundHex === undefined
          ? { customBackgroundHex: undefined, backgroundGradient: undefined }
          : {}),
      };
      merged.palette = resolvePalette(
        merged.colorMode,
        merged.aesthetic,
        merged.paletteIndex,
        merged.customBrandHex,
        merged.customBackgroundHex
      );

      const geometryChanged = patch.margin !== undefined || patch.gutter !== undefined;

      if (activeSlide.overrideDNA) {
        if (geometryChanged) {
          const regen = explodeSlideIntoSeparateLayers(
            generateUniqueSlide(
              {
                canvasMode: activeSlide.canvasMode,
                archetype: activeSlide.archetype,
                structure: activeSlide.structure,
                proportionSystem: activeSlide.proportionSystem,
                bentoCount: activeSlide.bentoCount,
                bentoHeader: activeSlide.bentoHeader,
                focalPreference: activeSlide.focalPreference,
                contextSpec: activeSlide.contextSpec || createDefaultContextSpec(),
                dna: merged,
              },
              [],
              activeSlide.id,
              true,
              activeSlide.seed
            )
          );
          setSlides((prev) => prev.map((s) => (s.id === activeSlide.id ? regen : s)));
        } else {
          setSlides((prev) =>
            prev.map((s) => (s.id === activeSlide.id ? { ...s, dna: structuredClone(merged) } : s))
          );
        }
      } else {
        setDeckDNA(merged);
        setSlides((prev) =>
          prev.map((s) => {
            if (s.overrideDNA) return s;
            if (geometryChanged && s.id === activeSlide.id) {
              return explodeSlideIntoSeparateLayers(
                generateUniqueSlide(
                  {
                    canvasMode: s.canvasMode,
                    archetype: s.archetype,
                    structure: s.structure,
                    proportionSystem: s.proportionSystem,
                    bentoCount: s.bentoCount,
                    bentoHeader: s.bentoHeader,
                    focalPreference: s.focalPreference,
                    contextSpec: s.contextSpec || createDefaultContextSpec(),
                    dna: merged,
                  },
                  [],
                  s.id,
                  false,
                  s.seed
                )
              );
            }
            return { ...s, dna: structuredClone(merged) };
          })
        );
      }
    },
    [activeSlide, deckDNA, pushHistory]
  );

  /** Updates entire deck aesthetic smoothly from Pattern Library global style switcher */
  const handleChangeGlobalStyle = useCallback(
    (style: AestheticStyle) => {
      const recipe = WORLD_STYLE_PRESETS.find((w) => w.id === style);
      if (recipe) {
        loadAnyGoogleFont(recipe.headingFont);
        loadAnyGoogleFont(recipe.bodyFont);
        handleChangeDNA({
          aesthetic: recipe.id,
          surfaceStyle: recipe.surfaceStyle,
          cornerRadius: recipe.cornerRadius,
          headingFont: recipe.headingFont,
          bodyFont: recipe.bodyFont,
          colorMode: 'auto',
          paletteIndex: 0,
        });
      } else {
        handleChangeDNA({ aesthetic: style });
      }
    },
    [handleChangeDNA]
  );

  /** Updates Context & Content Form settings; preserves layout topology during text typing */
  const handleChangeContextSpec = useCallback(
    (patch: Partial<ContextSpec>) => {
      const nextContextSpec: ContextSpec = {
        ...createDefaultContextSpec(),
        ...(activeSlide.contextSpec || {}),
        ...patch,
      };
      const keys = Object.keys(patch) as (keyof ContextSpec)[];
      const textOnlyUpdate =
        keys.length > 0 &&
        keys.every((k) => k === 'customTitle' || k === 'brandName' || k === 'chapterNumber');
      regenerateActiveSlide({ contextSpec: nextContextSpec }, false, textOnlyUpdate);
    },
    [activeSlide.contextSpec, regenerateActiveSlide]
  );

  const handleShuffleColors = useCallback(() => {
    const cur = activeSlide.dna;
    const total = getAutoPaletteCount(cur.aesthetic);
    const nextIdx = (cur.paletteIndex + 1) % total;
    handleChangeDNA({
      colorMode: 'auto',
      paletteIndex: nextIdx,
      customBackgroundHex: undefined,
      backgroundGradient: undefined,
    });
  }, [activeSlide.dna, handleChangeDNA]);

  const handleChangeCanvasBackground = useCallback(
    (hex: string | undefined, applyToAll = false) => {
      pushHistory();
      const applyBgToDNA = (dna: VisualDNA): VisualDNA => {
        if (!hex) {
          const resetPalette = resolvePalette(
            dna.colorMode,
            dna.aesthetic,
            dna.paletteIndex,
            dna.customBrandHex
          );
          return {
            ...dna,
            customBackgroundHex: undefined,
            backgroundGradient: undefined,
            palette: resetPalette,
          };
        }
        const norm = normalizeHex6(hex);
        return {
          ...dna,
          customBackgroundHex: norm,
          backgroundGradient: undefined,
          palette: applyCustomBackgroundToPalette(dna.palette, norm),
        };
      };

      if (applyToAll) {
        const nextDeck = applyBgToDNA(deckDNA);
        setDeckDNA(nextDeck);
        setSlides((prev) =>
          prev.map((s) => ({
            ...s,
            dna: structuredClone(applyBgToDNA(s.dna)),
          }))
        );
        showToast(
          hex
            ? `Applied canvas background ${normalizeHex6(hex)} to all ${slides.length} pages`
            : 'Reset canvas background on all pages'
        );
        return;
      }

      const nextActiveDNA = applyBgToDNA(activeSlide.dna);
      const shouldSyncDeck = !activeSlide.overrideDNA && slides.length === 1;
      if (shouldSyncDeck) {
        setDeckDNA(nextActiveDNA);
      }
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                overrideDNA: slides.length > 1 ? true : s.overrideDNA,
                dna: structuredClone(nextActiveDNA),
              }
            : s
        )
      );
    },
    [
      activeSlide.dna,
      activeSlide.id,
      activeSlide.overrideDNA,
      deckDNA,
      pushHistory,
      showToast,
      slides.length,
    ]
  );

  const handleChangeCanvasBackgroundGradient = useCallback(
    (grad: GradientFillConfig | undefined, applyToAll = false) => {
      pushHistory();
      const applyGradToDNA = (dna: VisualDNA): VisualDNA => {
        if (!grad) {
          return {
            ...dna,
            backgroundGradient: undefined,
          };
        }
        const anchorHex = grad.stops[0]?.color
          ? normalizeHex6(grad.stops[0].color)
          : dna.palette.background;
        return {
          ...dna,
          backgroundGradient: structuredClone(grad),
          palette: applyCustomBackgroundToPalette(dna.palette, anchorHex),
        };
      };

      if (applyToAll) {
        const nextDeck = applyGradToDNA(deckDNA);
        setDeckDNA(nextDeck);
        setSlides((prev) =>
          prev.map((s) => ({
            ...s,
            dna: structuredClone(applyGradToDNA(s.dna)),
          }))
        );
        showToast(
          grad
            ? `Applied canvas gradient to all ${slides.length} pages`
            : 'Cleared canvas gradient on all pages'
        );
        return;
      }

      const nextActiveDNA = applyGradToDNA(activeSlide.dna);
      const shouldSyncDeck = !activeSlide.overrideDNA && slides.length === 1;
      if (shouldSyncDeck) {
        setDeckDNA(nextActiveDNA);
      }
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                overrideDNA: slides.length > 1 ? true : s.overrideDNA,
                dna: structuredClone(nextActiveDNA),
              }
            : s
        )
      );
    },
    [
      activeSlide.dna,
      activeSlide.id,
      activeSlide.overrideDNA,
      deckDNA,
      pushHistory,
      showToast,
      slides.length,
    ]
  );

  const handleToggleOverrideDNA = useCallback(
    (override: boolean) => {
      pushHistory();
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                overrideDNA: override,
                dna: override ? structuredClone(s.dna) : structuredClone(deckDNA),
              }
            : s
        )
      );
    },
    [activeSlide.id, deckDNA, pushHistory]
  );

  const handleAddSlide = useCallback(
    (opts: {
      canvasMode: CanvasMode;
      archetype: SlideArchetype;
      structure: LayoutStructure;
      bentoCount?: number;
    }) => {
      pushHistory();
      const newSlide = explodeSlideIntoSeparateLayers(
        generateUniqueSlide(
          {
            canvasMode: opts.canvasMode,
            archetype: opts.archetype,
            structure: opts.structure,
            proportionSystem: activeSlide.proportionSystem,
            bentoCount: opts.bentoCount ?? activeSlide.bentoCount,
            bentoHeader: activeSlide.bentoHeader,
            focalPreference: activeSlide.focalPreference,
            contextSpec: createDefaultContextSpec(),
            dna: deckDNA,
          },
          recentSignatures,
          undefined,
          false
        )
      );
      setSlides((prev) => [...prev, newSlide]);
      setActiveSlideId(newSlide.id);
      setRecentSignatures((prev) => [...prev.slice(-20), newSlide.signature]);
      setSelectedElementId(null);
    },
    [activeSlide, deckDNA, pushHistory, recentSignatures]
  );

  const handleDuplicateSlide = useCallback(
    (id: string) => {
      const target = slides.find((s) => s.id === id);
      if (!target) return;
      pushHistory();
      const copy: GeneratedSlide = {
        ...structuredClone(target),
        id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${target.name} Copy`,
        createdAt: Date.now(),
      };
      const idx = slides.findIndex((s) => s.id === id);
      const next = [...slides];
      next.splice(idx + 1, 0, copy);
      setSlides(next);
      setActiveSlideId(copy.id);
    },
    [pushHistory, slides]
  );

  const handleDeleteSlide = useCallback(
    (id: string) => {
      if (slides.length <= 1) return;
      pushHistory();
      const idx = slides.findIndex((s) => s.id === id);
      const next = slides.filter((s) => s.id !== id);
      setSlides(next);
      if (activeSlideId === id) {
        setActiveSlideId(next[Math.max(0, idx - 1)].id);
      }
      setSelectedElementId(null);
    },
    [activeSlideId, pushHistory, slides]
  );

  const handleMoveSlide = useCallback(
    (id: string, dir: -1 | 1) => {
      const idx = slides.findIndex((s) => s.id === id);
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= slides.length) return;
      pushHistory();
      const next = [...slides];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      setSlides(next);
    },
    [pushHistory, slides]
  );

  const handleUpdateElementContent = useCallback(
    (elementId: string, patch: Partial<ElementContent>) => {
      const patchKeys = Object.keys(patch) as (keyof ElementContent)[];
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) => {
              if (el.id !== elementId) return el;
              const nextEdited = Array.from(new Set([...(el.editedFields || []), ...patchKeys]));
              return {
                ...el,
                editedFields: nextEdited,
                content: { ...el.content, ...patch },
              };
            }),
          };
        })
      );
    },
    [activeSlide.id]
  );

  const handleToggleSpecimenMode = useCallback(
    (enabled: boolean) => {
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => (s.id === activeSlide.id ? { ...s, specimenMode: enabled } : s))
      );
    },
    [activeSlide.id, pushHistory]
  );

  const handleUpdateElementFill = useCallback(
    (elementId: string, fillType: ElementFillType) => {
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) =>
              el.id === elementId
                ? { ...el, fillType, customBgHex: undefined, gradient: undefined }
                : el
            ),
          };
        })
      );
    },
    [activeSlide.id, pushHistory]
  );

  const handleUpdateElementCustomColor = useCallback(
    (elementId: string, hex: string) => {
      const upper = hex.trim().toUpperCase();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) =>
              el.id === elementId
                ? {
                    ...el,
                    customBgHex: upper,
                    gradient: undefined,
                    fillType: el.fillType === 'none' ? 'surface' : el.fillType,
                  }
                : el
            ),
          };
        })
      );
    },
    [activeSlide.id]
  );

  const handleUpdateElementsLive = useCallback(
    (nextElements: LayoutElement[]) => {
      setSlides((prev) =>
        prev.map((s) => (s.id === activeSlide.id ? { ...s, elements: nextElements } : s))
      );
    },
    [activeSlide.id]
  );

  const handlePatchElement = useCallback(
    (elementId: string, patch: Partial<LayoutElement>) => {
      pushHistory();
      if (patch.headingFontOverride) loadAnyGoogleFont(patch.headingFontOverride);
      if (patch.bodyFontOverride) loadAnyGoogleFont(patch.bodyFontOverride);
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) =>
              el.id === elementId ? { ...el, ...patch } : el
            ),
          };
        })
      );
    },
    [activeSlide.id, pushHistory]
  );

  const handleNumericGeometryChange = useCallback(
    (elementId: string, field: 'x' | 'y' | 'w' | 'h', nextValue: number) => {
      if (Number.isNaN(nextValue)) return;
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          const dims = getSlideDimensions(s.dimensions);
          const solved = solveNumericGeometryEdit(s.elements, elementId, field, nextValue, {
            fixAutoLayout,
            gutter: s.dna.gutter,
            margin: s.dna.margin,
            snap: 1,
            canvasW: dims.width,
            canvasH: dims.height,
          });
          return { ...s, elements: solved };
        })
      );
    },
    [activeSlide.id, fixAutoLayout, pushHistory]
  );

  const handleDuplicateElement = useCallback(
    (elementId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target) return;
      pushHistory();
      const dims = getSlideDimensions(activeSlide.dimensions);
      const copy: LayoutElement = {
        ...structuredClone(target),
        id: `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: Math.round(clamp(target.x + 32, 0, Math.max(0, dims.width - target.w))),
        y: Math.round(clamp(target.y + 32, 0, Math.max(0, dims.height - target.h))),
      };
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id ? { ...s, elements: [...s.elements, copy] } : s
        )
      );
      setSelectedElementId(copy.id);
    },
    [activeSlide.dimensions, activeSlide.elements, activeSlide.id, pushHistory]
  );

  const handleSplitElement = useCallback(
    (elementId: string, direction: 'horizontal' | 'vertical') => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target) return;
      const g = Math.min(activeSlide.dna.gutter || 24, 32);

      if (direction === 'horizontal') {
        if (target.h < 120) {
          showToast('Box is too short to split horizontally');
          return;
        }
        const gap = Math.min(g, Math.floor(target.h * 0.2));
        const h1 = Math.floor((target.h - gap) / 2);
        const h2 = target.h - gap - h1;
        pushHistory();
        const firstEl: LayoutElement = { ...target, h: h1 };
        const secondEl: LayoutElement = {
          ...structuredClone(target),
          id: `split-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          y: target.y + h1 + gap,
          h: h2,
          content: {
            ...structuredClone(target.content),
            customImageDataUrl: undefined,
            originalImageDataUrl: undefined,
            bgRemoved: undefined,
          },
        };
        setSlides((prev) =>
          prev.map((s) => {
            if (s.id !== activeSlide.id) return s;
            const idx = s.elements.findIndex((el) => el.id === elementId);
            if (idx === -1) return s;
            const nextEls = [...s.elements];
            nextEls.splice(idx, 1, firstEl, secondEl);
            return { ...s, elements: nextEls };
          })
        );
        setSelectedElementId(secondEl.id);
        showToast('Split box into Top & Bottom halves (other boxes untouched)');
      } else {
        if (target.w < 160) {
          showToast('Box is too narrow to split vertically');
          return;
        }
        const gap = Math.min(g, Math.floor(target.w * 0.2));
        const w1 = Math.floor((target.w - gap) / 2);
        const w2 = target.w - gap - w1;
        pushHistory();
        const firstEl: LayoutElement = { ...target, w: w1 };
        const secondEl: LayoutElement = {
          ...structuredClone(target),
          id: `split-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          x: target.x + w1 + gap,
          w: w2,
          content: {
            ...structuredClone(target.content),
            customImageDataUrl: undefined,
            originalImageDataUrl: undefined,
            bgRemoved: undefined,
          },
        };
        setSlides((prev) =>
          prev.map((s) => {
            if (s.id !== activeSlide.id) return s;
            const idx = s.elements.findIndex((el) => el.id === elementId);
            if (idx === -1) return s;
            const nextEls = [...s.elements];
            nextEls.splice(idx, 1, firstEl, secondEl);
            return { ...s, elements: nextEls };
          })
        );
        setSelectedElementId(secondEl.id);
        showToast('Split box into Left & Right halves (other boxes untouched)');
      }
    },
    [activeSlide.dna.gutter, activeSlide.elements, activeSlide.id, pushHistory, showToast]
  );

  const handleInsertFreeElement = useCallback(
    (
      kind: 'photo' | 'icon' | 'illustration' | 'text' | 'shape' | 'svg',
      opts?: {
        iconId?: string;
        imageDataUrl?: string;
        fileName?: string;
        svgAsset?: CustomSvgVectorAsset;
      }
    ) => {
      pushHistory();
      const dims = getSlideDimensions(activeSlide.dimensions);
      const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex ?? (e.freeform ? 8 : 1)), 8);
      const nextZ = maxZ + 1;
      const offsetJitter = (activeSlide.elements.length % 5) * 24;
      const id = `free-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

      let newEl: LayoutElement;
      if (kind === 'svg' && opts?.svgAsset) {
        const asset = opts.svgAsset;
        const baseSpan = Math.round(Math.min(dims.width, dims.height) * 0.28);
        const w =
          asset.aspectRatio >= 1
            ? Math.min(Math.round(dims.width * 0.48), Math.round(baseSpan * asset.aspectRatio))
            : Math.max(120, Math.round(baseSpan * asset.aspectRatio));
        const h =
          asset.aspectRatio >= 1
            ? Math.max(120, Math.round(w / asset.aspectRatio))
            : Math.min(Math.round(dims.height * 0.52), baseSpan);
        newEl = {
          id,
          role: 'custom-svg',
          freeform: true,
          zIndex: nextZ,
          tier: 'secondary',
          hierarchyTag: asset.colorEditable ? 'Free · Editable SVG' : 'Free · SVG Vector',
          weightScore: 1.5,
          x: Math.round((dims.width - w) / 2) + offsetJitter,
          y: Math.round((dims.height - h) / 2) + offsetJitter,
          w,
          h,
          fillType: 'none',
          content: {
            customSvgVector: asset,
          },
        };
      } else if (kind === 'photo') {
        const w = Math.round(dims.width * 0.28);
        const h = Math.round(dims.height * 0.42);
        const hasUploadedImg = Boolean(opts?.imageDataUrl);
        const isAlphaImg =
          hasUploadedImg &&
          (Boolean(opts?.fileName && /\.(png|webp|svg|gif)$/i.test(opts.fileName)) ||
            Boolean(opts?.imageDataUrl?.startsWith('data:image/png')) ||
            Boolean(opts?.imageDataUrl?.startsWith('data:image/webp')) ||
            Boolean(opts?.imageDataUrl?.startsWith('data:image/svg')) ||
            Boolean(opts?.imageDataUrl?.startsWith('data:image/gif')));
        newEl = {
          id,
          role: 'media-placeholder',
          boxMode: 'photo-frame',
          photoFit: isAlphaImg ? 'contain' : 'cover',
          freeform: true,
          zIndex: nextZ,
          tier: 'secondary',
          hierarchyTag: isAlphaImg ? 'Free · Transparent Image' : 'Free · Photo',
          layerName: opts?.fileName || 'Photo Frame',
          weightScore: 2,
          x: Math.round((dims.width - w) / 2) + offsetJitter,
          y: Math.round((dims.height - h) / 2) + offsetJitter,
          w,
          h,
          fillType: hasUploadedImg ? 'none' : 'surfaceAlt',
          content: {
            mediaLabel: opts?.fileName || 'Drop Photo Here',
            mediaRatio: `${(w / h).toFixed(2)}:1`,
            customImageDataUrl: opts?.imageDataUrl,
            originalImageDataUrl: opts?.imageDataUrl,
          },
        };
      } else if (kind === 'icon') {
        const size = Math.round(Math.min(dims.width, dims.height) * 0.14);
        newEl = {
          id,
          role: 'free-icon',
          freeform: true,
          zIndex: nextZ,
          tier: 'micro',
          hierarchyTag: 'Free · Icon',
          weightScore: 1,
          x: Math.round((dims.width - size) / 2) + offsetJitter,
          y: Math.round((dims.height - size) / 2) + offsetJitter,
          w: size,
          h: size,
          fillType: 'none',
          content: {
            freeIconId: opts?.iconId || 'sparkle',
          },
        };
      } else if (kind === 'illustration') {
        const w = Math.round(dims.width * 0.28);
        const h = Math.round(dims.height * 0.38);
        newEl = {
          id,
          role: 'illustration-frame',
          freeform: true,
          zIndex: nextZ,
          tier: 'secondary',
          hierarchyTag: 'Free · Illustration',
          weightScore: 2,
          x: Math.round((dims.width - w) / 2) + offsetJitter,
          y: Math.round((dims.height - h) / 2) + offsetJitter,
          w,
          h,
          fillType: 'surfaceAlt',
          hideHexBadge: true,
          editedFields: ['eyebrow'],
          content: {
            eyebrow: 'ILLUSTRATION',
            primitives: buildIllustrationPrimitives(Date.now() % 9999),
          },
        };
      } else if (kind === 'text') {
        const w = Math.round(dims.width * 0.34);
        const h = Math.round(dims.height * 0.16);
        newEl = {
          id,
          role: 'header',
          freeform: true,
          zIndex: nextZ,
          tier: 'hero',
          hierarchyTag: 'Free · Text',
          weightScore: 1.5,
          x: Math.round((dims.width - w) / 2) + offsetJitter,
          y: Math.round((dims.height - h) / 2) + offsetJitter,
          w,
          h,
          fillType: 'none',
          hideHexBadge: true,
          editedFields: ['title', 'eyebrow'],
          content: {
            title: 'Click to edit text',
          },
        };
      } else {
        const w = Math.round(dims.width * 0.24);
        const h = Math.round(dims.height * 0.24);
        newEl = {
          id,
          role: 'text-card',
          freeform: true,
          zIndex: nextZ,
          tier: 'secondary',
          hierarchyTag: 'Free · Shape',
          weightScore: 1.5,
          x: Math.round((dims.width - w) / 2) + offsetJitter,
          y: Math.round((dims.height - h) / 2) + offsetJitter,
          w,
          h,
          fillType: 'accentSoft',
          content: {
            title: 'Accent Card',
            body: 'Drag anywhere or switch to Photo Frame.',
          },
        };
      }

      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id ? { ...s, elements: [...s.elements, newEl] } : s
        )
      );
      setSelectedElementId(newEl.id);
      if (kind === 'svg' && opts?.svgAsset) {
        const asset = opts.svgAsset;
        if (asset.colorEditable) {
          showToast(
            `Inserted editable SVG "${asset.name}" (${asset.totalColorCount} color${asset.totalColorCount > 1 ? 's' : ''} editable)`
          );
        } else if (asset.totalColorCount > MAX_EDITABLE_SVG_COLORS) {
          showToast(
            `Inserted SVG "${asset.name}" (${asset.totalColorCount} colors — color edit locked, max ${MAX_EDITABLE_SVG_COLORS})`
          );
        } else {
          showToast(`Inserted SVG "${asset.name}"`);
        }
      } else {
        showToast(`Added free ${kind} — drag & resize anywhere on canvas`);
      }
    },
    [activeSlide.dimensions, activeSlide.elements, activeSlide.id, pushHistory, showToast]
  );

  const handleUploadSvgFile = useCallback(
    async (file: File, replaceElementId?: string) => {
      try {
        const rawText = await file.text();
        const parsed = parseUploadedSvgVector(rawText, file.name);
        if (!parsed) {
          showToast(`Could not read "${file.name}" as a valid SVG vector`);
          return;
        }
        if (replaceElementId) {
          handleUpdateElementContent(replaceElementId, {
            customSvgVector: parsed,
          });
          if (parsed.colorEditable) {
            showToast(
              `Replaced SVG "${parsed.name}" (${parsed.totalColorCount} color${parsed.totalColorCount > 1 ? 's' : ''} editable)`
            );
          } else {
            showToast(
              `Replaced SVG "${parsed.name}" (${parsed.totalColorCount} colors — color edit locked, max ${MAX_EDITABLE_SVG_COLORS})`
            );
          }
          return;
        }
        handleInsertFreeElement('svg', { svgAsset: parsed });
      } catch {
        showToast(`Failed to read SVG file "${file.name}"`);
      }
    },
    [handleInsertFreeElement, handleUpdateElementContent, showToast]
  );

  const handleUpdateSvgVectorColor = useCallback(
    (elementId: string, originalHex: string, nextHex: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      const asset = target?.content.customSvgVector;
      if (!asset || !asset.colorEditable) return;
      handleUpdateElementContent(elementId, {
        customSvgVector: {
          ...asset,
          colorMap: {
            ...asset.colorMap,
            [originalHex]: nextHex.toUpperCase(),
          },
        },
      });
    },
    [activeSlide.elements, handleUpdateElementContent]
  );

  const handleResetSvgVectorColors = useCallback(
    (elementId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      const asset = target?.content.customSvgVector;
      if (!asset || !asset.colorEditable) return;
      const resetMap: Record<string, string> = {};
      asset.detectedColors.forEach((hex) => {
        resetMap[hex] = hex;
      });
      handleUpdateElementContent(elementId, {
        customSvgVector: {
          ...asset,
          colorMap: resetMap,
        },
      });
      showToast('Restored original SVG vector colors');
    },
    [activeSlide.elements, handleUpdateElementContent, showToast]
  );

  const handleAutoTrimElement = useCallback(
    async (elementId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target) return;
      setIsTrimmingAsset(true);
      try {
        if (target.role === 'custom-svg' && target.content.customSvgVector) {
          const trimmed = await autoTrimSvgVectorAsset(target.content.customSvgVector);
          if (!trimmed) {
            showToast('SVG already tightly framed (no empty margin found)');
            return;
          }
          pushHistory();
          setSlides((prev) =>
            prev.map((s) => {
              if (s.id !== activeSlide.id) return s;
              return {
                ...s,
                elements: s.elements.map((el) => {
                  if (el.id !== elementId) return el;
                  // Keep center & adjust box aspect gently for freeform SVGs so empty margin collapses cleanly
                  let nextW = el.w;
                  let nextH = el.h;
                  let nextX = el.x;
                  let nextY = el.y;
                  if (el.freeform && trimmed.aspectRatio > 0) {
                    const area = el.w * el.h;
                    const desiredW = Math.max(80, Math.round(Math.sqrt(area * trimmed.aspectRatio)));
                    const desiredH = Math.max(80, Math.round(desiredW / trimmed.aspectRatio));
                    nextX = Math.round(el.x + (el.w - desiredW) / 2);
                    nextY = Math.round(el.y + (el.h - desiredH) / 2);
                    nextW = desiredW;
                    nextH = desiredH;
                  }
                  return {
                    ...el,
                    x: nextX,
                    y: nextY,
                    w: nextW,
                    h: nextH,
                    crop: undefined,
                    content: {
                      ...el.content,
                      customSvgVector: trimmed,
                    },
                  };
                }),
              };
            })
          );
          showToast('Trimmed empty SVG frame & margin');
          return;
        }

        if (target.content.customImageDataUrl) {
          const isPortraitCutout = target.content.mediaStyle === 'portrait-cutout';
          const fitMode: 'cover' | 'contain' =
            target.photoFit || (isPortraitCutout ? 'contain' : 'cover');
          const alignBottom = isPortraitCutout && !target.photoFit;
          const nextCrop = await autoTrimImageElementCrop(
            target.content.customImageDataUrl,
            target.w,
            target.h,
            fitMode,
            alignBottom
          );
          if (!nextCrop || !hasActiveCrop(nextCrop)) {
            showToast('Image already tightly framed (no empty margin found)');
            return;
          }
          handlePatchElement(elementId, { crop: nextCrop });
          showToast('Auto-trimmed empty margin on image');
        }
      } catch {
        showToast('Could not auto-trim this asset');
      } finally {
        setIsTrimmingAsset(false);
      }
    },
    [activeSlide.elements, activeSlide.id, handlePatchElement, pushHistory, showToast]
  );

  const handleResetElementCrop = useCallback(
    (elementId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target) return;
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) => {
              if (el.id !== elementId) return el;
              const restoredSvg = el.content.customSvgVector?.originalViewBox
                ? restoreSvgOriginalViewBox(el.content.customSvgVector)
                : el.content.customSvgVector;
              return {
                ...el,
                crop: undefined,
                content: restoredSvg
                  ? { ...el.content, customSvgVector: restoredSvg }
                  : el.content,
              };
            }),
          };
        })
      );
      showToast('Reset asset crop to original');
    },
    [activeSlide.elements, activeSlide.id, pushHistory, showToast]
  );

  const handleRunRemoveBg = useCallback(
    async (elementId: string, tolerance = 34) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      const sourceUrl = target?.content.originalImageDataUrl || target?.content.customImageDataUrl;
      if (!target || !sourceUrl) return;
      setIsRemovingBg(true);
      try {
        const cutoutUrl = await removeImageBackground(sourceUrl, tolerance);
        pushHistory();
        setSlides((prev) =>
          prev.map((s) => {
            if (s.id !== activeSlide.id) return s;
            return {
              ...s,
              elements: s.elements.map((el) =>
                el.id === elementId
                  ? {
                      ...el,
                      photoFit: el.photoFit || 'contain',
                      content: {
                        ...el.content,
                        originalImageDataUrl: sourceUrl,
                        customImageDataUrl: cutoutUrl,
                        bgRemoved: true,
                        bgRemoveTolerance: tolerance,
                      },
                    }
                  : el
              ),
            };
          })
        );
        showToast('Background removed (transparent PNG)');
      } catch {
        showToast('Could not remove background on this image');
      } finally {
        setIsRemovingBg(false);
      }
    },
    [activeSlide.elements, activeSlide.id, pushHistory, showToast]
  );

  const handleRestoreBg = useCallback(
    (elementId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target?.content.originalImageDataUrl) return;
      pushHistory();
      handleUpdateElementContent(elementId, {
        customImageDataUrl: target.content.originalImageDataUrl,
        bgRemoved: false,
      });
      showToast('Restored original photo background');
    },
    [activeSlide.elements, handleUpdateElementContent, pushHistory, showToast]
  );

  const handleDeleteElement = useCallback(
    (elementId: string) => {
      pushHistory();
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
            : s
        )
      );
      setSelectedElementIds((prev) => prev.filter((id) => id !== elementId));
    },
    [activeSlide.id, pushHistory]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    const idSet = new Set(selectedElementIds);
    pushHistory();
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id
          ? { ...s, elements: s.elements.filter((el) => !idSet.has(el.id)) }
          : s
      )
    );
    setSelectedElementIds([]);
  }, [activeSlide.id, pushHistory, selectedElementIds]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    const idSet = new Set(selectedElementIds);
    const targets = activeSlide.elements.filter((el) => idSet.has(el.id));
    if (targets.length === 0) return;
    pushHistory();
    const dims = getSlideDimensions(activeSlide.dimensions);
    const newGroupMap = new Map<string, string>();
    const copies: LayoutElement[] = targets.map((target, idx) => {
      let nextGroupId: string | undefined = undefined;
      if (target.groupId) {
        if (!newGroupMap.has(target.groupId)) {
          newGroupMap.set(target.groupId, `grp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`);
        }
        nextGroupId = newGroupMap.get(target.groupId);
      }
      return {
        ...structuredClone(target),
        id: `el-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        groupId: nextGroupId,
        freeform: true,
        x: Math.round(clamp(target.x + 32, 0, Math.max(0, dims.width - target.w))),
        y: Math.round(clamp(target.y + 32, 0, Math.max(0, dims.height - target.h))),
      };
    });
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id ? { ...s, elements: [...s.elements, ...copies] } : s
      )
    );
    setSelectedElementIds(copies.map((c) => c.id));
  }, [activeSlide.dimensions, activeSlide.elements, activeSlide.id, pushHistory, selectedElementIds]);

  const handleArrangeElements = useCallback(
    (action: 'front' | 'forward' | 'backward' | 'back', explicitIds?: string[]) => {
      const targetIds = explicitIds && explicitIds.length > 0 ? explicitIds : selectedElementIds;
      if (targetIds.length === 0) return;
      const idSet = new Set(targetIds);
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          const zVals = s.elements.map((el) => el.zIndex ?? (el.freeform ? 8 : 1));
          const maxZ = Math.max(1, ...zVals);
          const minZ = Math.min(1, ...zVals);
          const nextElements = s.elements.map((el) => {
            if (!idSet.has(el.id)) return el;
            const cur = el.zIndex ?? (el.freeform ? 8 : 1);
            if (action === 'front') return { ...el, zIndex: maxZ + 2 };
            if (action === 'forward') return { ...el, zIndex: cur + 1 };
            if (action === 'backward') return { ...el, zIndex: Math.max(0, cur - 1) };
            return { ...el, zIndex: Math.max(0, minZ - 1) };
          });
          // Re-normalize zIndex to clean positive integers while keeping relative order
          const sorted = [...nextElements].sort(
            (a, b) => (a.zIndex ?? (a.freeform ? 8 : 1)) - (b.zIndex ?? (b.freeform ? 8 : 1))
          );
          const zById = new Map<string, number>();
          sorted.forEach((item, idx) => zById.set(item.id, idx + 1));
          return {
            ...s,
            elements: nextElements.map((el) => ({ ...el, zIndex: zById.get(el.id) ?? 1 })),
          };
        })
      );
    },
    [activeSlide.id, pushHistory, selectedElementIds]
  );

  const handleAlignElements = useCallback(
    (
      align:
        | 'left'
        | 'center-h'
        | 'right'
        | 'top'
        | 'center-v'
        | 'bottom'
        | 'distribute-h'
        | 'distribute-v',
      explicitIds?: string[]
    ) => {
      const targetIds = explicitIds && explicitIds.length > 0 ? explicitIds : selectedElementIds;
      if (targetIds.length === 0) return;
      const idSet = new Set(targetIds);
      const targets = activeSlide.elements.filter((el) => idSet.has(el.id));
      if (targets.length === 0) return;
      const dims = getSlideDimensions(activeSlide.dimensions);
      pushHistory();

      // Single object aligns to Canvas bounds; 2+ objects align to Selection bounding box
      const refLeft = targets.length === 1 ? 0 : Math.min(...targets.map((e) => e.x));
      const refTop = targets.length === 1 ? 0 : Math.min(...targets.map((e) => e.y));
      const refRight = targets.length === 1 ? dims.width : Math.max(...targets.map((e) => e.x + e.w));
      const refBottom = targets.length === 1 ? dims.height : Math.max(...targets.map((e) => e.y + e.h));
      const refCenterX = (refLeft + refRight) / 2;
      const refCenterY = (refTop + refBottom) / 2;

      const nextPosById = new Map<string, { x: number; y: number }>();

      if (align === 'distribute-h' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.x - b.x);
        const totalW = sorted.reduce((sum, e) => sum + e.w, 0);
        const span = sorted[sorted.length - 1].x + sorted[sorted.length - 1].w - sorted[0].x;
        const gap = (span - totalW) / (sorted.length - 1);
        let cursor = sorted[0].x;
        sorted.forEach((e) => {
          nextPosById.set(e.id, { x: Math.round(cursor), y: e.y });
          cursor += e.w + gap;
        });
      } else if (align === 'distribute-v' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.y - b.y);
        const totalH = sorted.reduce((sum, e) => sum + e.h, 0);
        const span = sorted[sorted.length - 1].y + sorted[sorted.length - 1].h - sorted[0].y;
        const gap = (span - totalH) / (sorted.length - 1);
        let cursor = sorted[0].y;
        sorted.forEach((e) => {
          nextPosById.set(e.id, { x: e.x, y: Math.round(cursor) });
          cursor += e.h + gap;
        });
      } else {
        targets.forEach((e) => {
          let x = e.x;
          let y = e.y;
          if (align === 'left') x = Math.round(refLeft);
          else if (align === 'center-h') x = Math.round(refCenterX - e.w / 2);
          else if (align === 'right') x = Math.round(refRight - e.w);
          else if (align === 'top') y = Math.round(refTop);
          else if (align === 'center-v') y = Math.round(refCenterY - e.h / 2);
          else if (align === 'bottom') y = Math.round(refBottom - e.h);
          nextPosById.set(e.id, { x, y });
        });
      }

      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) => {
              const pos = nextPosById.get(el.id);
              return pos ? { ...el, freeform: true, x: pos.x, y: pos.y } : el;
            }),
          };
        })
      );
    },
    [activeSlide.dimensions, activeSlide.elements, activeSlide.id, pushHistory, selectedElementIds]
  );

  const handleGroupSelected = useCallback(() => {
    if (selectedElementIds.length < 2) return;
    const idSet = new Set(selectedElementIds);
    const gid = `grp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    pushHistory();
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id
          ? {
              ...s,
              elements: s.elements.map((el) =>
                idSet.has(el.id) ? { ...el, groupId: gid, freeform: true } : el
              ),
            }
          : s
      )
    );
    showToast(`Grouped ${selectedElementIds.length} objects`);
  }, [activeSlide.id, pushHistory, selectedElementIds, showToast]);

  const handleUngroupSelected = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    const idSet = new Set(selectedElementIds);
    pushHistory();
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id
          ? {
              ...s,
              elements: s.elements.map((el) =>
                idSet.has(el.id) ? { ...el, groupId: undefined } : el
              ),
            }
          : s
      )
    );
    showToast('Ungrouped selection');
  }, [activeSlide.id, pushHistory, selectedElementIds, showToast]);

  const handleAddBlankSlide = useCallback(() => {
    pushHistory();
    const dims = getSlideDimensions(activeSlide.dimensions);
    const blankSlide: GeneratedSlide = {
      id: `slide-blank-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: 'Blank Canvas',
      canvasMode: 'presentation',
      archetype: 'content',
      structure: 'editorial',
      proportionSystem: '12-col',
      bentoCount: 4,
      bentoHeader: 'none',
      focalPreference: 'typography',
      contextSpec: createDefaultContextSpec(),
      dna: structuredClone(deckDNA),
      overrideDNA: false,
      dimensions: structuredClone(dims),
      direction: activeSlide.direction || 'ltr',
      specimenMode: false,
      pageNumber: activeSlide.pageNumber ? { ...activeSlide.pageNumber } : undefined,
      elements: [],
      guides: {
        proportionSystem: '12-col',
        margin: deckDNA.margin,
        gutter: deckDNA.gutter,
        focalPoint: {
          x: Math.round(dims.width / 2),
          y: Math.round(dims.height / 2),
          label: 'Blank Canvas',
        },
        lines: [],
        quadrantWeights: [0, 0, 0, 0],
      },
      signature: `blank-${Date.now()}`,
      variantLabel: 'Blank Canvas',
      createdAt: Date.now(),
    };
    setSlides((prev) => [...prev, blankSlide]);
    setActiveSlideId(blankSlide.id);
    setSelectedElementIds([]);
    setViewMode('canvas');
    setActiveRailTab('insert');
    showToast('Added Blank Canvas slide — insert any element freely');
  }, [activeSlide.dimensions, activeSlide.direction, activeSlide.pageNumber, deckDNA, pushHistory, showToast]);

  const handleInsertTableElement = useCallback(() => {
    pushHistory();
    const dims = getSlideDimensions(activeSlide.dimensions);
    const w = Math.round(dims.width * 0.56);
    const h = Math.round(dims.height * 0.44);
    const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex ?? (e.freeform ? 8 : 1)), 8);
    const tableEl: LayoutElement = {
      id: `table-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'comparison-table',
      freeform: true,
      zIndex: maxZ + 1,
      tier: 'secondary',
      hierarchyTag: 'Data · Editable Table',
      weightScore: 3,
      x: Math.round((dims.width - w) / 2),
      y: Math.round((dims.height - h) / 2),
      w,
      h,
      fillType: 'surface',
      hideHexBadge: true,
      editedFields: ['title', 'tableHeaders', 'tableRows'],
      tableStyle: {
        headerVariant: 'tinted',
        striped: true,
        bordered: true,
      },
      content: {
        title: 'Comparison Matrix',
        tableHeaders: ['Feature', 'Starter', 'Studio Pro', 'Enterprise'],
        tableRows: [
          { criterion: 'Layout Engine', values: ['Editorial Grid', 'Editorial + Bento', 'Custom MCP + API'] },
          { criterion: 'Export Formats', values: ['PNG & PDF', 'PPTX + Figma SVG', 'All Formats + JSON'] },
          { criterion: 'Brand System', values: ['1 Palette', 'Unlimited Palettes', 'Multi-Brand Tokens'] },
        ],
      },
    };
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id ? { ...s, elements: [...s.elements, tableEl] } : s
      )
    );
    setSelectedElementId(tableEl.id);
    showToast('Inserted Editable Table — click any cell to edit');
  }, [activeSlide.dimensions, activeSlide.elements, activeSlide.id, pushHistory, setSelectedElementId, showToast]);

  const handleUpdateTableStructure = useCallback(
    (elementId: string, op: 'add-row' | 'del-row' | 'add-col' | 'del-col') => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target) return;
      const headers = target.content.tableHeaders?.length
        ? [...target.content.tableHeaders]
        : ['Column 1', 'Column 2', 'Column 3'];
      const rows = target.content.tableRows?.length
        ? target.content.tableRows.map((r) => ({ criterion: r.criterion, values: [...r.values] }))
        : [{ criterion: 'Row 1', values: ['Value', 'Value'] }];

      if (op === 'add-row') {
        rows.push({
          criterion: `Row ${rows.length + 1}`,
          values: headers.slice(1).map(() => '—'),
        });
      } else if (op === 'del-row') {
        if (rows.length <= 1) return;
        rows.pop();
      } else if (op === 'add-col') {
        if (headers.length >= 8) return;
        headers.push(`Col ${headers.length + 1}`);
        rows.forEach((r) => r.values.push('—'));
      } else if (op === 'del-col') {
        if (headers.length <= 2) return;
        headers.pop();
        rows.forEach((r) => r.values.pop());
      }
      pushHistory();
      handleUpdateElementContent(elementId, { tableHeaders: headers, tableRows: rows });
    },
    [activeSlide.elements, handleUpdateElementContent, pushHistory]
  );

  const handlePatchMultipleElements = useCallback(
    (ids: string[], updater: (el: LayoutElement) => Partial<LayoutElement>) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      pushHistory();
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                elements: s.elements.map((item) =>
                  idSet.has(item.id) ? { ...item, ...updater(item) } : item
                ),
              }
            : s
        )
      );
    },
    [activeSlide.id, pushHistory]
  );

  const handleConvertBoxToPalette = useCallback(
    (elementId: string, forcedCount?: number, forcedLayout?: ColorPaletteLayoutStyle) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target) return;
      pushHistory();

      const defaultRamp = createDefaultPaletteBoxConfig(activeSlide.dna.palette).colors;
      const existingColors =
        target.paletteBox?.colors && target.paletteBox.colors.length > 1
          ? target.paletteBox.colors
          : defaultRamp;

      const isAlreadySingleSwatch =
        target.boxMode === 'color-palette' && (target.paletteBox?.colors?.length || 1) === 1;

      const defaultCount =
        forcedCount !== undefined
          ? forcedCount
          : isAlreadySingleSwatch
          ? 1
          : target.w < 220 && target.h < 220
          ? 1
          : 5;

      const paletteColors: string[] = [];
      for (let i = 0; i < Math.max(1, Math.min(8, defaultCount)); i++) {
        if (i === 0 && target.customBgHex && defaultCount === 1) {
          paletteColors.push(normalizeHex6(target.customBgHex));
        } else {
          paletteColors.push(existingColors[i % existingColors.length]);
        }
      }

      const inferredLayout: ColorPaletteLayoutStyle =
        forcedLayout ||
        target.paletteBox?.layout ||
        (target.h > target.w * 1.35 ? 'rows' : 'columns');

      const baseRadius =
        inferredLayout === 'circles' || inferredLayout === 'pills'
          ? 999
          : target.cornerRadiusOverride !== undefined
          ? target.cornerRadiusOverride
          : 0;

      const newSwatches = subdivideBoxIntoSwatchElements(
        { x: target.x, y: target.y, w: target.w, h: target.h },
        paletteColors,
        {
          layout: inferredLayout,
          gap: target.paletteBox?.swatchGap ?? (inferredLayout === 'grid' || inferredLayout === 'circles' || inferredLayout === 'pills' ? 12 : 0),
          radius: baseRadius,
          showHex: target.paletteBox?.showHex ?? true,
          showRgb: target.paletteBox?.showRgb ?? true,
          showCmyk: target.paletteBox?.showCmyk ?? true,
          showNames: target.paletteBox?.showNames ?? false,
          baseZIndex: target.zIndex ?? 9,
          tier: target.tier,
        }
      );

      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                elements: s.elements.flatMap((item) =>
                  item.id === elementId ? newSwatches : [item]
                ),
              }
            : s
        )
      );
      setSelectedElementIds(newSwatches.map((sw) => sw.id));
      showToast(
        newSwatches.length === 1
          ? 'Shape converted to Color Swatch — customize radius, color & codes freely'
          : `Box divided into ${newSwatches.length} independent Color Swatches — click any swatch to customize`
      );
    },
    [activeSlide.dna.palette, activeSlide.elements, activeSlide.id, pushHistory, showToast]
  );

  const handleConvertSelectedSwatchesToMode = useCallback(
    (mode: 'shape' | 'photo-frame') => {
      const selected = activeSlide.elements.filter((e) => selectedElementIds.includes(e.id));
      if (selected.length === 0) return;

      const minX = Math.min(...selected.map((e) => e.x));
      const minY = Math.min(...selected.map((e) => e.y));
      const maxX = Math.max(...selected.map((e) => e.x + e.w));
      const maxY = Math.max(...selected.map((e) => e.y + e.h));
      const first = selected[0];
      const firstHex =
        first.paletteBox?.colors?.[0] || first.customBgHex || activeSlide.dna.palette.surface;
      const baseZ = Math.min(...selected.map((e) => e.zIndex ?? 9));

      const mergedEl: LayoutElement =
        mode === 'photo-frame'
          ? {
              id: `photo-merged-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              role: 'media-placeholder',
              boxMode: 'photo-frame',
              photoFit: 'cover',
              freeform: true,
              zIndex: baseZ,
              tier: first.tier || 'secondary',
              hierarchyTag: 'Photo Frame',
              layerName: 'Photo Frame',
              weightScore: 2,
              x: Math.round(minX),
              y: Math.round(minY),
              w: Math.max(80, Math.round(maxX - minX)),
              h: Math.max(80, Math.round(maxY - minY)),
              fillType: 'surfaceAlt',
              cornerRadiusOverride:
                first.cornerRadiusOverride !== undefined && first.cornerRadiusOverride < 900
                  ? first.cornerRadiusOverride
                  : activeSlide.dna.cornerRadius,
              content: {
                mediaLabel: 'Drop Photo Here',
              },
            }
          : {
              id: `shape-merged-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              role: 'text-card',
              boxMode: 'shape',
              freeform: true,
              zIndex: baseZ,
              tier: first.tier || 'secondary',
              hierarchyTag: 'Shape Box',
              layerName: 'Shape Box',
              weightScore: 2,
              x: Math.round(minX),
              y: Math.round(minY),
              w: Math.max(80, Math.round(maxX - minX)),
              h: Math.max(80, Math.round(maxY - minY)),
              fillType: 'surface',
              customBgHex: normalizeHex6(firstHex),
              cornerRadiusOverride:
                first.cornerRadiusOverride !== undefined && first.cornerRadiusOverride < 900
                  ? first.cornerRadiusOverride
                  : activeSlide.dna.cornerRadius,
              content: {},
            };

      const oldSet = new Set(selected.map((e) => e.id));
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          let inserted = false;
          const nextElements: LayoutElement[] = [];
          for (const item of s.elements) {
            if (oldSet.has(item.id)) {
              if (!inserted) {
                nextElements.push(mergedEl);
                inserted = true;
              }
            } else {
              nextElements.push(item);
            }
          }
          if (!inserted) nextElements.push(mergedEl);
          return { ...s, elements: nextElements };
        })
      );
      setSelectedElementIds([mergedEl.id]);
      showToast(
        mode === 'photo-frame'
          ? 'Converted Color Palette area into a Photo Frame'
          : 'Converted Color Palette area into a Shape box'
      );
    },
    [activeSlide.dna.cornerRadius, activeSlide.dna.palette.surface, activeSlide.elements, activeSlide.id, pushHistory, selectedElementIds, showToast]
  );

  const handleSaveColorPalette = useCallback(
    (name: string, colors: string[]) => {
      const normalized = colors.map((c) => normalizeHex6(c));
      const newPal: SavedColorPalette = {
        id: `pal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || `Brand Palette ${savedPalettes.length + 1}`,
        colors: normalized,
        createdAt: Date.now(),
      };
      setSavedPalettes((prev) => [newPal, ...prev]);
      showToast(`Saved "${newPal.name}" (${normalized.length} colors)`);
    },
    [savedPalettes.length, showToast]
  );

  const handleDeleteSavedPalette = useCallback(
    (id: string) => {
      setSavedPalettes((prev) => prev.filter((p) => p.id !== id));
      showToast('Deleted saved palette');
    },
    [showToast]
  );

  const handleApplyPaletteColorsToSlide = useCallback(
    (colors: string[], name?: string) => {
      if (colors.length === 0) return;
      pushHistory();
      const derivedPalette = buildPaletteTokensFromCustomColors(colors, activeSlide.dna.aesthetic);
      const nextDNA: VisualDNA = {
        ...activeSlide.dna,
        colorMode: 'custom',
        customBrandHex: colors.slice(0, 3).map((c) => normalizeHex6(c)),
        customBackgroundHex: derivedPalette.background,
        backgroundGradient: undefined,
        palette: derivedPalette,
      };
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? { ...s, overrideDNA: true, dna: structuredClone(nextDNA) }
            : s
        )
      );
      showToast(`Applied "${name || 'Custom Palette'}" to current slide`);
    },
    [activeSlide.dna, activeSlide.id, pushHistory, showToast]
  );

  const handleApplyPaletteColorsToAllSlides = useCallback(
    (colors: string[], name?: string) => {
      if (colors.length === 0) return;
      pushHistory();
      const derivedPalette = buildPaletteTokensFromCustomColors(colors, deckDNA.aesthetic);
      const nextDeckDNA: VisualDNA = {
        ...deckDNA,
        colorMode: 'custom',
        customBrandHex: colors.slice(0, 3).map((c) => normalizeHex6(c)),
        customBackgroundHex: derivedPalette.background,
        backgroundGradient: undefined,
        palette: derivedPalette,
      };
      setDeckDNA(nextDeckDNA);
      setSlides((prev) =>
        prev.map((s) => ({
          ...s,
          overrideDNA: false,
          dna: structuredClone(nextDeckDNA),
        }))
      );
      showToast(`Applied "${name || 'Custom Palette'}" to all ${slides.length} pages`);
    },
    [deckDNA, pushHistory, showToast, slides.length]
  );

  const handleApplySavedColorToSelection = useCallback(
    (hex: string) => {
      if (selectedElementIds.length === 0) {
        handleChangeCanvasBackground(hex, false);
        showToast(`Canvas background set to ${normalizeHex6(hex)}`);
        return;
      }
      const norm = normalizeHex6(hex);
      const idSet = new Set(selectedElementIds);
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) => {
              if (!idSet.has(el.id)) return el;
              if (el.boxMode === 'color-palette') {
                const curCfg = el.paletteBox || createDefaultPaletteBoxConfig(s.dna.palette);
                return {
                  ...el,
                  customBgHex: norm,
                  hierarchyTag: `Swatch · ${norm}`,
                  paletteBox: { ...curCfg, colors: [norm] },
                };
              }
              if (el.role === 'free-icon') {
                return { ...el, textColorOverride: norm };
              }
              const isTextOnly =
                el.fillType === 'none' &&
                !el.customBgHex &&
                !el.gradient &&
                Boolean(el.content.title || el.content.body || el.content.eyebrow || el.content.metricValue);
              if (isTextOnly) {
                return { ...el, textColorOverride: norm };
              }
              return {
                ...el,
                fillType: el.fillType === 'none' ? 'surface' : el.fillType,
                customBgHex: norm,
                gradient: undefined,
              };
            }),
          };
        })
      );
      showToast(`Applied ${norm} to selection`);
    },
    [activeSlide.id, handleChangeCanvasBackground, pushHistory, selectedElementIds, showToast]
  );

  const handleDetachElementLayers = useCallback(
    (elementId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target || !canDetachBoxAndText(target)) return;
      pushHistory();
      const splitLayers = detachElementIntoSeparateLayers(target, target.zIndex ?? 2);
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                elements: s.elements.flatMap((el) => (el.id === elementId ? splitLayers : [el])),
              }
            : s
        )
      );
      setSelectedElementIds(splitLayers.map((l) => l.id));
      showToast(`Separated into ${splitLayers.length} independent layers (Box & Text)`);
    },
    [activeSlide.elements, activeSlide.id, pushHistory, showToast]
  );

  const handleSeparateAllSlideLayers = useCallback(() => {
    pushHistory();
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id
          ? explodeSlideIntoSeparateLayers({ ...s, layersSeparated: false })
          : s
      )
    );
    setSelectedElementIds([]);
    showToast('Separated all card boxes & texts into independent layers');
  }, [activeSlide.id, pushHistory, showToast]);

  const handleReorderLayer = useCallback(
    (draggedId: string, targetId: string) => {
      if (draggedId === targetId) return;
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          // Sort visual top-to-bottom (highest zIndex first)
          const sortedTopDown = [...s.elements]
            .map((el, idx) => ({ el, z: el.zIndex ?? idx + 1, idx }))
            .sort((a, b) => (b.z !== a.z ? b.z - a.z : b.idx - a.idx))
            .map((item) => item.el);
          const fromIdx = sortedTopDown.findIndex((el) => el.id === draggedId);
          const toIdx = sortedTopDown.findIndex((el) => el.id === targetId);
          if (fromIdx === -1 || toIdx === -1) return s;
          const nextOrder = [...sortedTopDown];
          const [moved] = nextOrder.splice(fromIdx, 1);
          nextOrder.splice(toIdx, 0, moved);
          const total = nextOrder.length;
          const zById = new Map<string, number>();
          nextOrder.forEach((el, i) => zById.set(el.id, total - i));
          return {
            ...s,
            elements: s.elements.map((el) => ({
              ...el,
              zIndex: zById.get(el.id) ?? el.zIndex,
            })),
          };
        })
      );
    },
    [activeSlide.id, pushHistory]
  );

  const handleReflowSelectedSwatches = useCallback(
    (opts: {
      layout?: ColorPaletteLayoutStyle;
      count?: number;
      gap?: number;
      radius?: number;
      colors?: string[];
      labelPosition?: SwatchLabelPosition;
    }) => {
      const selected = activeSlide.elements.filter((e) => selectedElementIds.includes(e.id));
      if (selected.length === 0) return;

      const minX = Math.min(...selected.map((e) => e.x));
      const minY = Math.min(...selected.map((e) => e.y));
      const maxX = Math.max(...selected.map((e) => e.x + e.w));
      const maxY = Math.max(...selected.map((e) => e.y + e.h));
      const area = { x: minX, y: minY, w: Math.max(80, maxX - minX), h: Math.max(80, maxY - minY) };

      const first = selected[0];
      const firstCfg = first.paletteBox || createDefaultPaletteBoxConfig(activeSlide.dna.palette);
      const layout = opts.layout ?? firstCfg.layout ?? 'columns';
      const gap = opts.gap ?? firstCfg.swatchGap ?? 0;
      const radius = opts.radius ?? first.cornerRadiusOverride ?? firstCfg.swatchRadius ?? 0;

      const defaultRamp = createDefaultPaletteBoxConfig(activeSlide.dna.palette).colors;
      const currentColors =
        opts.colors && opts.colors.length > 0
          ? opts.colors
          : selected.map(
              (item) => item.paletteBox?.colors?.[0] || item.customBgHex || activeSlide.dna.palette.accent
            );
      const targetCount = opts.count ?? (opts.colors ? opts.colors.length : selected.length);
      const nextColors: string[] = [];
      for (let i = 0; i < Math.max(1, Math.min(8, targetCount)); i++) {
        nextColors.push(currentColors[i] || defaultRamp[i % defaultRamp.length]);
      }

      const newSwatches = subdivideBoxIntoSwatchElements(area, nextColors, {
        layout,
        gap,
        radius,
        showHex: firstCfg.showHex ?? true,
        showRgb: firstCfg.showRgb ?? true,
        showCmyk: firstCfg.showCmyk ?? true,
        showNames: firstCfg.showNames ?? false,
        labelPosition: opts.labelPosition,
        baseZIndex: Math.min(...selected.map((e) => e.zIndex ?? 9)),
        tier: first.tier,
      });

      const oldSet = new Set(selected.map((e) => e.id));
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          let inserted = false;
          const nextElements: LayoutElement[] = [];
          for (const item of s.elements) {
            if (oldSet.has(item.id)) {
              if (!inserted) {
                nextElements.push(...newSwatches);
                inserted = true;
              }
            } else {
              nextElements.push(item);
            }
          }
          if (!inserted) nextElements.push(...newSwatches);
          return { ...s, elements: nextElements };
        })
      );
      setSelectedElementIds(newSwatches.map((sw) => sw.id));
    },
    [activeSlide.dna.palette, activeSlide.elements, activeSlide.id, pushHistory, selectedElementIds]
  );

  const handleInsertPaletteBoxElement = useCallback(() => {
    pushHistory();
    const dims = getSlideDimensions(activeSlide.dimensions);
    const w = Math.round(dims.width * 0.62);
    const h = Math.round(dims.height * 0.48);
    const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex ?? (e.freeform ? 8 : 1)), 8);
    const defaultColors = createDefaultPaletteBoxConfig(activeSlide.dna.palette).colors;
    const swatches = subdivideBoxIntoSwatchElements(
      {
        x: Math.round((dims.width - w) / 2),
        y: Math.round((dims.height - h) / 2),
        w,
        h,
      },
      defaultColors,
      {
        layout: 'columns',
        gap: 0,
        radius: 0,
        showHex: true,
        showRgb: true,
        showCmyk: true,
        baseZIndex: maxZ + 1,
        tier: 'secondary',
      }
    );
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id ? { ...s, elements: [...s.elements, ...swatches] } : s
      )
    );
    setSelectedElementIds(swatches.map((sw) => sw.id));
    showToast('Inserted 5 editable Color Swatches — customize each shape freely');
  }, [activeSlide.dimensions, activeSlide.dna.palette, activeSlide.elements, activeSlide.id, pushHistory, showToast]);

  const handleInsertChartKind = useCallback(
    (kind: Exclude<ChartKind, 'custom-svg'>) => {
      const preset = GENERIC_CHART_CATALOG.find((c) => c.kind === kind) || GENERIC_CHART_CATALOG[0];
      pushHistory();

      // If a single box/card is currently selected on the canvas, populate THAT EXACT box responsively!
      const singleTarget =
        selectedElementIds.length === 1
          ? activeSlide.elements.find((e) => e.id === selectedElementIds[0]) || null
          : null;
      const canInsertIntoBox =
        singleTarget &&
        singleTarget.role !== 'free-icon' &&
        singleTarget.role !== 'custom-svg' &&
        singleTarget.boxMode !== 'color-palette' &&
        singleTarget.boxMode !== 'photo-frame' &&
        singleTarget.w >= 140 &&
        singleTarget.h >= 110;

      if (canInsertIntoBox && singleTarget) {
        const isExistingChart = singleTarget.role === 'chart-bars';
        const nextBars =
          isExistingChart && singleTarget.content.bars && singleTarget.content.bars.length > 0
            ? singleTarget.content.bars
            : structuredClone(preset.sampleBars);
        setSlides((prev) =>
          prev.map((s) =>
            s.id === activeSlide.id
              ? {
                  ...s,
                  elements: s.elements.map((el) =>
                    el.id === singleTarget.id
                      ? {
                          ...el,
                          role: 'chart-bars',
                          boxMode: 'shape',
                          fillType: el.fillType === 'none' ? 'surface' : el.fillType,
                          hierarchyTag: `Chart · ${preset.label}`,
                          layerName: preset.label,
                          hideHexBadge: true,
                          editedFields: ['title', 'eyebrow', 'bars'],
                          content: {
                            ...el.content,
                            eyebrow: el.content.eyebrow || 'DATA VISUALIZATION',
                            title: isExistingChart
                              ? el.content.title || preset.label
                              : preset.label,
                            chartKind: kind,
                            bars: nextBars,
                          },
                        }
                      : el
                  ),
                }
              : s
          )
        );
        showToast(`Fitted ${preset.label} responsively into selected box (${Math.round(singleTarget.w)}×${Math.round(singleTarget.h)})`);
        return;
      }

      const dims = getSlideDimensions(activeSlide.dimensions);
      const w = Math.round(dims.width * 0.44);
      const h = Math.round(dims.height * 0.5);
      const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex ?? (e.freeform ? 8 : 1)), 8);
      const chartEl: LayoutElement = {
        id: `chart-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        role: 'chart-bars',
        freeform: true,
        zIndex: maxZ + 1,
        tier: 'secondary',
        hierarchyTag: `Chart · ${preset.label}`,
        layerName: preset.label,
        weightScore: 3,
        x: Math.round((dims.width - w) / 2),
        y: Math.round((dims.height - h) / 2),
        w,
        h,
        fillType: 'surface',
        hideHexBadge: true,
        editedFields: ['title', 'eyebrow', 'bars'],
        content: {
          eyebrow: 'DATA VISUALIZATION',
          title: preset.label,
          chartKind: kind,
          bars: structuredClone(preset.sampleBars),
        },
      };
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id ? { ...s, elements: [...s.elements, chartEl] } : s
        )
      );
      setSelectedElementId(chartEl.id);
      showToast(`Inserted ${preset.label}`);
    },
    [activeSlide.dimensions, activeSlide.elements, activeSlide.id, pushHistory, selectedElementIds, setSelectedElementId, showToast]
  );

  const handleApplyPairingToSelected = useCallback(
    (heading: string, body: string) => {
      if (selectedElementIds.length === 0) return;
      loadAnyGoogleFont(heading);
      loadAnyGoogleFont(body);
      const idSet = new Set(selectedElementIds);
      pushHistory();
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                elements: s.elements.map((el) =>
                  idSet.has(el.id)
                    ? { ...el, headingFontOverride: heading, bodyFontOverride: body }
                    : el
                ),
              }
            : s
        )
      );
      showToast(`Applied ${heading} + ${body} to selection`);
    },
    [activeSlide.id, pushHistory, selectedElementIds, showToast]
  );

  const handleDetachElementText = useCallback(
    (elementId: string) => {
      const target = activeSlide.elements.find((e) => e.id === elementId);
      if (!target) return;
      const titleText =
        target.content.title || target.content.metricValue || 'Editable Headline';
      const bodyText = target.content.body || target.content.metricLabel || target.content.author;
      const eyebrowText = target.content.eyebrow;
      const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex ?? (e.freeform ? 8 : 1)), 8);
      const dims = getSlideDimensions(activeSlide.dimensions);

      pushHistory();
      const detachedEl: LayoutElement = {
        id: `detached-text-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        role: 'header',
        freeform: true,
        zIndex: maxZ + 2,
        tier: target.tier,
        hierarchyTag: 'Detached · Movable Text',
        weightScore: 1.5,
        x: Math.round(clamp(target.x + 24, 0, Math.max(0, dims.width - Math.min(target.w, 640)))),
        y: Math.round(clamp(target.y + 24, 0, Math.max(0, dims.height - 160))),
        w: Math.max(240, Math.min(target.w, 680)),
        h: Math.max(120, Math.min(target.h, 240)),
        fillType: 'none',
        hideHexBadge: true,
        headingFontOverride: target.headingFontOverride || activeSlide.dna.headingFont,
        bodyFontOverride: target.bodyFontOverride || activeSlide.dna.bodyFont,
        fontScale: target.fontScale,
        align: target.align,
        editedFields: ['eyebrow', 'title', 'body'],
        content: {
          eyebrow: eyebrowText,
          title: titleText,
          body: bodyText,
        },
      };

      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: [
              ...s.elements.map((el) =>
                el.id === elementId
                  ? {
                      ...el,
                      hideHexBadge: true,
                      editedFields: Array.from(
                        new Set([
                          ...(el.editedFields || []),
                          'eyebrow',
                          'title',
                          'body',
                          'metricValue',
                          'metricLabel',
                          'metricDelta',
                          'quote',
                        ])
                      ) as (keyof ElementContent)[],
                      content: {
                        ...el.content,
                        eyebrow: '',
                        title: '',
                        body: '',
                        metricValue: '',
                        metricLabel: '',
                        metricDelta: '',
                        quote: '',
                      },
                    }
                  : el
              ),
              detachedEl,
            ],
          };
        })
      );
      setSelectedElementId(detachedEl.id);
      showToast('Detached text — drag freely anywhere on canvas');
    },
    [activeSlide.dimensions, activeSlide.dna.bodyFont, activeSlide.dna.headingFont, activeSlide.elements, activeSlide.id, pushHistory, setSelectedElementId, showToast]
  );

  const handleUpdateSlidePageNumber = useCallback(
    (patch: Partial<SlidePageNumberConfig>) => {
      pushHistory();
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                pageNumber: {
                  ...DEFAULT_PAGE_NUMBER_CONFIG,
                  ...(s.pageNumber || {}),
                  ...patch,
                },
              }
            : s
        )
      );
    },
    [activeSlide.id, pushHistory]
  );

  const handleApplyPageNumberToAll = useCallback(
    (hideCovers: boolean) => {
      const base: SlidePageNumberConfig = {
        ...DEFAULT_PAGE_NUMBER_CONFIG,
        ...(activeSlide.pageNumber || {}),
        enabled: true,
      };
      pushHistory();
      setSlides((prev) =>
        prev.map((s, idx) => {
          const isCoverSlide = s.archetype === 'cover' || idx === 0;
          return {
            ...s,
            pageNumber: {
              ...base,
              enabled: hideCovers && isCoverSlide ? false : true,
              restartAt: undefined,
            },
          };
        })
      );
      showToast(
        hideCovers
          ? 'Applied page numbers to all slides (hidden on Cover)'
          : 'Applied page numbers to all slides'
      );
    },
    [activeSlide.pageNumber, pushHistory, showToast]
  );

  const handleChangeDimensions = useCallback(
    (nextDims: CanvasDimensions) => {
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          const prevDims = getSlideDimensions(s.dimensions);
          const rescaled = rescaleElementsToCanvas(
            s.elements,
            prevDims.width,
            prevDims.height,
            nextDims.width,
            nextDims.height
          );
          return {
            ...s,
            dimensions: nextDims,
            elements: rescaled,
          };
        })
      );
      showToast(`Canvas resized to ${formatDimensionsLabel(nextDims)}`);
    },
    [pushHistory, showToast]
  );

  const handleChangeDirection = useCallback(
    (nextDir: TextDirection) => {
      const currentDir = activeSlide.direction || 'ltr';
      if (currentDir === nextDir) return;
      pushHistory();
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          const dims = getSlideDimensions(s.dimensions);
          return {
            ...s,
            direction: nextDir,
            elements: mirrorElementsHorizontal(s.elements, dims.width, nextDir),
          };
        })
      );
      showToast(`Switched slide to ${nextDir.toUpperCase()} layout`);
    },
    [activeSlide.direction, activeSlide.id, pushHistory, showToast]
  );

  const handleAddChartElement = useCallback(() => {
    pushHistory();
    const dims = getSlideDimensions(activeSlide.dimensions);
    const w = Math.round(dims.width * 0.44);
    const h = Math.round(dims.height * 0.52);
    const chartEl: LayoutElement = {
      id: `chart-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'chart-bars',
      tier: 'secondary',
      hierarchyTag: 'Data Viz · Chart',
      weightScore: 30,
      x: Math.round((dims.width - w) / 2),
      y: Math.round((dims.height - h) / 2),
      w,
      h,
      fillType: 'surface',
      editedFields: ['title', 'eyebrow', 'bars'],
      content: {
        eyebrow: 'DATA VISUALIZATION',
        title: 'Quarterly Growth Performance',
        chartKind: 'bar',
        bars: [
          { label: 'Q1 Launch', value: 42, displayValue: '42%' },
          { label: 'Q2 Adoption', value: 64, displayValue: '64%' },
          { label: 'Q3 Retention', value: 78, displayValue: '78%' },
          { label: 'Q4 Expansion', value: 94, displayValue: '94%' },
        ],
      },
    };
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id ? { ...s, elements: [...s.elements, chartEl] } : s
      )
    );
    setSelectedElementId(chartEl.id);
    setActiveRailTab('charts');
    showToast('Inserted Interactive Data Chart');
  }, [activeSlide.dimensions, activeSlide.id, pushHistory, showToast]);

  const handleExportPatternSpec = useCallback(() => {
    const slug = activeSlide.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'pattern';
    const spec = {
      id: `custom-${slug}-${Date.now().toString(36)}`,
      title: activeSlide.name,
      category: activeSlide.canvasMode === 'presentation' ? activeSlide.archetype : activeSlide.canvasMode,
      canvasMode: activeSlide.canvasMode,
      archetype: activeSlide.archetype,
      structure: activeSlide.structure,
      proportionSystem: activeSlide.proportionSystem,
      bentoCount: activeSlide.bentoCount,
      bentoHeader: activeSlide.bentoHeader,
      dimensions: getSlideDimensions(activeSlide.dimensions),
      direction: activeSlide.direction || 'ltr',
      contextPatch: activeSlide.contextSpec,
      elements: activeSlide.elements.map((el) => ({
        role: el.role,
        tier: el.tier,
        fillType: el.fillType,
        rect: { x: el.x, y: el.y, w: el.w, h: el.h },
      })),
    };
    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.pattern.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Pattern Spec (.pattern.json) Saved');
  }, [activeSlide, showToast]);

  /** Opens a curated pattern from the Pattern Library directly into Studio Canvas */
  const handleUsePatternFromLibrary = useCallback(
    (patternSlide: GeneratedSlide, adoptDNA: boolean) => {
      pushHistory();
      const targetDNA = adoptDNA
        ? structuredClone(patternSlide.dna)
        : structuredClone(activeSlide.dna);
      const nextSlide: GeneratedSlide = explodeSlideIntoSeparateLayers({
        ...structuredClone(patternSlide),
        id: activeSlide.id,
        overrideDNA: activeSlide.overrideDNA,
        dna: targetDNA,
        createdAt: Date.now(),
      });
      if (adoptDNA) {
        loadAnyGoogleFont(targetDNA.headingFont);
        loadAnyGoogleFont(targetDNA.bodyFont);
      }
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id === activeSlide.id) return nextSlide;
          if (adoptDNA && !activeSlide.overrideDNA && !s.overrideDNA) {
            return { ...s, dna: structuredClone(targetDNA) };
          }
          return s;
        })
      );
      if (adoptDNA && !activeSlide.overrideDNA) {
        setDeckDNA(targetDNA);
      }
      setSelectedElementId(null);
      setViewMode('canvas');
      setWorkspaceTab('studio');
    },
    [activeSlide.dna, activeSlide.id, activeSlide.overrideDNA, pushHistory]
  );

  /** Generates a unique non-identical topological remix of a curated pattern and opens Studio */
  const handleRemixPattern = useCallback(
    (spec: PatternSpec, dna: VisualDNA) => {
      pushHistory();
      const remixed = explodeSlideIntoSeparateLayers(
        generateUniqueSlide(
          {
            canvasMode: spec.canvasMode,
            archetype: spec.archetype,
            structure: spec.structure,
            proportionSystem: spec.proportionSystem,
            bentoCount: spec.bentoCount ?? 5,
            bentoHeader: spec.bentoHeader ?? 'top',
            focalPreference: spec.archetype === 'infographic' ? 'data' : 'typography',
            contextSpec: {
              ...createDefaultContextSpec(),
              // Keep category/context strict, but set topology to auto for a fresh unique remix
              itemCount: spec.contextPatch.itemCount ?? 4,
              comparisonMode: spec.contextPatch.comparisonMode ?? 'before-after',
            },
            dna: structuredClone(dna),
          },
          recentSignatures,
          activeSlide.id,
          activeSlide.overrideDNA
        )
      );
      setSlides((prev) => prev.map((s) => (s.id === activeSlide.id ? remixed : s)));
      setRecentSignatures((prev) => [...prev.slice(-20), remixed.signature]);
      setSelectedElementId(null);
      setViewMode('canvas');
      setWorkspaceTab('studio');
    },
    [activeSlide.id, activeSlide.overrideDNA, pushHistory, recentSignatures]
  );

  const handleAddPatternToDeck = useCallback(
    (patternSlide: GeneratedSlide) => {
      pushHistory();
      const added: GeneratedSlide = explodeSlideIntoSeparateLayers({
        ...structuredClone(patternSlide),
        id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      });
      setSlides((prev) => [...prev, added]);
      setActiveSlideId(added.id);
      showToast(`Added "${added.name}" to Deck`);
    },
    [pushHistory, showToast]
  );

  /** Applies a full AI-compiled deck from the AI Compiler into Studio */
  const handleApplyCompiledDeck = useCallback(
    (compiledSlides: GeneratedSlide[], compiledDNA: VisualDNA) => {
      pushHistory();
      const separated = compiledSlides.map((s) => explodeSlideIntoSeparateLayers(s));
      setDeckDNA(compiledDNA);
      setSlides(separated);
      setActiveSlideId(separated[0].id);
      setSelectedElementId(null);
      setViewMode('canvas');
      setWorkspaceTab('studio');
      showToast(`Loaded ${separated.length} AI slides into Studio`);
    },
    [pushHistory, showToast]
  );

  const buildExploreParams = useCallback(
    () => ({
      canvasMode: activeSlide.canvasMode,
      archetype: activeSlide.archetype,
      structure: activeSlide.structure,
      proportionSystem: activeSlide.proportionSystem,
      bentoCount: activeSlide.bentoCount,
      bentoHeader: activeSlide.bentoHeader,
      focalPreference: activeSlide.focalPreference,
      contextSpec: activeSlide.contextSpec || createDefaultContextSpec(),
      dna: activeSlide.dna,
    }),
    [activeSlide]
  );

  const refreshExploreWall = useCallback(
    (worldStylesOverride?: boolean) => {
      const useWorld = worldStylesOverride ?? exploreWorldStyles;
      const batch = generateExploreWallBatch(buildExploreParams(), 9, useWorld, []);
      setExploreCards(batch);
    },
    [buildExploreParams, exploreWorldStyles]
  );

  const loadMoreExploreCards = useCallback(() => {
    setExploreCards((prev) => {
      const existingSigs = prev.map((c) => c.slide.signature);
      const nextBatch = generateExploreWallBatch(
        buildExploreParams(),
        9,
        exploreWorldStyles,
        existingSigs
      );
      return [...prev, ...nextBatch];
    });
  }, [buildExploreParams, exploreWorldStyles]);

  useEffect(() => {
    if (workspaceTab === 'studio' && viewMode === 'explore') {
      const batch = generateExploreWallBatch(buildExploreParams(), 9, exploreWorldStyles, []);
      setExploreCards(batch);
    }
  }, [
    workspaceTab,
    viewMode,
    activeSlide.canvasMode,
    activeSlide.archetype,
    activeSlide.contextSpec?.comparisonMode,
    activeSlide.contextSpec?.itemCount,
    exploreWorldStyles,
  ]);

  const handleUseExploreCard = useCallback(
    (card: ExploreWallCard, adoptStyle: boolean) => {
      pushHistory();
      const targetDNA = adoptStyle
        ? structuredClone(card.slide.dna)
        : structuredClone(activeSlide.dna);
      const appliedSlide: GeneratedSlide = explodeSlideIntoSeparateLayers({
        ...structuredClone(card.slide),
        id: activeSlide.id,
        overrideDNA: activeSlide.overrideDNA,
        dna: targetDNA,
        createdAt: Date.now(),
      });
      if (adoptStyle) {
        loadAnyGoogleFont(targetDNA.headingFont);
        loadAnyGoogleFont(targetDNA.bodyFont);
      }
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id === activeSlide.id) return appliedSlide;
          if (adoptStyle && !activeSlide.overrideDNA && !s.overrideDNA) {
            return { ...s, dna: structuredClone(targetDNA) };
          }
          return s;
        })
      );
      if (adoptStyle && !activeSlide.overrideDNA) {
        setDeckDNA(targetDNA);
      }
      setRecentSignatures((prev) => [...prev.slice(-20), appliedSlide.signature]);
      setSelectedElementId(null);
      setViewMode('canvas');
    },
    [activeSlide.dna, activeSlide.id, activeSlide.overrideDNA, pushHistory]
  );

  const handleAddExploreCardToDeck = useCallback(
    (card: ExploreWallCard) => {
      pushHistory();
      const addedSlide: GeneratedSlide = {
        ...structuredClone(card.slide),
        id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        overrideDNA: exploreWorldStyles,
        dna: exploreWorldStyles ? structuredClone(card.slide.dna) : structuredClone(deckDNA),
        createdAt: Date.now(),
      };
      setSlides((prev) => [...prev, addedSlide]);
      setActiveSlideId(addedSlide.id);
      setRecentSignatures((prev) => [...prev.slice(-20), addedSlide.signature]);
    },
    [deckDNA, exploreWorldStyles, pushHistory]
  );

  const handleExport = useCallback(
    async (
      format:
        | 'pptx-deck'
        | 'pptx-current'
        | 'html-deck'
        | 'pdf-deck'
        | 'png-current'
        | 'figma-svg'
        | 'figma-svg-deck'
        | 'copy-svg'
        | 'copy-svg-deck'
        | 'json-deck'
    ) => {
      setExportMenuOpen(false);
      const idx = Math.max(0, slides.findIndex((s) => s.id === activeSlide.id));
      if (format === 'html-deck') {
        exportSlidesToHtmlDeck(slides, activeSlide.name || 'Modula Deck');
        showToast('Local Web Deck (.html) Downloaded');
        return;
      }
      if (format === 'pdf-deck') {
        exportSlidesToPdfPrint(slides, activeSlide.name || 'Modula Deck');
        showToast('Print-to-PDF Ready (16:9 Vector)');
        return;
      }
      if (format === 'png-current') {
        const ok = await exportSlideToPng(activeSlide, idx);
        if (ok) showToast('High-Res PNG (1920×1080) Downloaded');
        return;
      }
      if (format === 'figma-svg') {
        exportSlideToFigmaSvg(activeSlide, idx);
        showToast('Editable Figma SVG Downloaded');
        return;
      }
      if (format === 'figma-svg-deck') {
        exportDeckToFigmaSvg(slides);
        showToast(`Figma Deck SVG (${slides.length} Slides) Downloaded`);
        return;
      }
      if (format === 'copy-svg') {
        const ok = await copySlideSvgToClipboard(activeSlide, idx);
        if (ok) showToast('Slide SVG Copied — Cmd/Ctrl+V in Figma');
        return;
      }
      if (format === 'copy-svg-deck') {
        const ok = await copyDeckSvgToClipboard(slides);
        if (ok) showToast(`All ${slides.length} Slides SVG Copied — Paste in Figma`);
        return;
      }
      if (format === 'json-deck') {
        exportDeckToJson(slides, deckDNA, activeSlide.name || 'Modula Deck');
        showToast('Modula Deck JSON Exported');
        return;
      }

      setExportState('exporting');
      try {
        const targetSlides = format === 'pptx-deck' ? slides : [activeSlide];
        const slug =
          format === 'pptx-deck'
            ? `modula-deck-${slides.length}-slides.pptx`
            : `modula-${activeSlide.canvasMode}-${activeSlide.archetype}.pptx`;
        await exportSlidesToPptx(targetSlides, slug);
        setExportState('done');
        setTimeout(() => setExportState('idle'), 2200);
      } catch (err) {
        console.error('PPTX export failed:', err);
        setExportState('idle');
      }
    },
    [activeSlide, deckDNA, slides, showToast]
  );

  // Keyboard shortcuts: Zoom (Cmd +/- / 0 / 1), Present (Cmd+Enter), Undo/Redo, Duplicate/Delete Element, Space generate
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPresenting) return;

      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Cmd/Ctrl + Enter launches Live Presentation
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        setIsPresenting(true);
        return;
      }

      // Pro design tool Zoom shortcuts in Studio Canvas
      if (workspaceTab === 'studio' && viewMode === 'canvas' && (e.metaKey || e.ctrlKey)) {
        if (e.key === '=' || e.key === '+') {
          e.preventDefault();
          setZoom((z) => Number(clamp(z + 0.15, 0.35, 3.0).toFixed(2)));
          return;
        }
        if (e.key === '-') {
          e.preventDefault();
          setZoom((z) => Number(clamp(z - 0.15, 0.35, 3.0).toFixed(2)));
          return;
        }
        if (e.key === '0') {
          e.preventDefault();
          setZoom(1);
          return;
        }
        if (e.key === '1') {
          e.preventDefault();
          setZoom(1.5);
          return;
        }
      }

      if (inEditable) return;

      if (
        workspaceTab === 'studio' &&
        e.code === 'Space' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        zoom <= 1.01
      ) {
        e.preventDefault();
        if (viewMode === 'explore') {
          refreshExploreWall();
        } else {
          regenerateActiveSlide(undefined, false);
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      // Select All (Cmd/Ctrl + A)
      if (
        workspaceTab === 'studio' &&
        viewMode === 'canvas' &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'a'
      ) {
        e.preventDefault();
        setSelectedElementIds(activeSlide.elements.map((el) => el.id));
        return;
      }

      // Group / Ungroup (Cmd/Ctrl + G / Cmd/Ctrl + Shift + G)
      if (
        workspaceTab === 'studio' &&
        viewMode === 'canvas' &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'g'
      ) {
        e.preventDefault();
        if (e.shiftKey) handleUngroupSelected();
        else handleGroupSelected();
        return;
      }

      if (
        workspaceTab === 'studio' &&
        viewMode === 'canvas' &&
        selectedElementIds.length > 0 &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'd'
      ) {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }

      if (
        workspaceTab === 'studio' &&
        viewMode === 'canvas' &&
        selectedElementIds.length > 0 &&
        (e.key === 'Delete' || e.key === 'Backspace')
      ) {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      if (e.key === 'Escape' && selectedElementIds.length > 0) {
        setSelectedElementIds([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSlide.elements,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleGroupSelected,
    handleRedo,
    handleUndo,
    handleUngroupSelected,
    isPresenting,
    regenerateActiveSlide,
    refreshExploreWall,
    selectedElementIds.length,
    viewMode,
    workspaceTab,
    zoom,
  ]);

  const activeSlideIndex = slides.findIndex((s) => s.id === activeSlide.id);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-canvas text-fg">
      {/* TOP BAR CONTRACT: Strictly 3 clean zones separated by gap-8 */}
      <header className="h-14 shrink-0 bg-bg border-b border-border px-6 flex items-center justify-between gap-8 z-30">
        {/* Zone 1: Single text element Brand Wordmark */}
        <span className="font-studio-display text-[17px] font-bold tracking-tight text-fg whitespace-nowrap shrink-0">
          Modula
        </span>

        {/* Zone 2: Clean single-line 4-workspace navigation */}
        <nav className="flex items-center gap-7 text-[13.5px] font-medium">
          {(
            [
              { id: 'library', label: 'Pattern Library' },
              { id: 'studio', label: 'Studio Canvas' },
              { id: 'compiler', label: 'AI Compiler' },
              { id: 'docs', label: 'Docs & MCP' },
            ] as { id: WorkspaceTab; label: string }[]
          ).map((tab) => {
            const active = workspaceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkspaceTab(tab.id)}
                className={`h-14 flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-fg text-fg'
                    : 'border-transparent text-fg-muted hover:text-fg'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: UI Token Appearance Popover + Multi-Format Export CTA */}
        <div className="flex items-center gap-2 shrink-0" ref={exportMenuRef}>
          {exportToast && (
            <span className="hidden lg:inline text-[12px] font-medium text-success mr-1 whitespace-nowrap">
              {exportToast}
            </span>
          )}

          {/* UI Stacks-inspired Appearance Token Controls */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAppearanceOpen((v) => !v)}
              title="Interface Appearance (Theme, Look & Accent Tokens)"
              aria-label="Interface Appearance"
              className="h-9 w-9 rounded-md border border-border bg-surface hover:border-fg text-fg-muted hover:text-fg flex items-center justify-center transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {appearanceOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setAppearanceOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-60 bg-raised border border-border rounded-lg shadow-xl p-3.5 z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-fg">Interface Tokens</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAppearance((a) => ({
                          ...a,
                          theme: a.theme === 'dark' ? 'light' : 'dark',
                        }))
                      }
                      className="h-7 px-2 rounded border border-border bg-subtle text-fg text-[11.5px] font-medium flex items-center gap-1.5"
                    >
                      {appearance.theme === 'dark' ? (
                        <Sun className="w-3.5 h-3.5" />
                      ) : (
                        <Moon className="w-3.5 h-3.5" />
                      )}
                      <span>{appearance.theme === 'dark' ? 'Light' : 'Dark'}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg-subtle">
                      Surface Look
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-subtle rounded-md border border-border">
                      {(['standard', 'studio'] as UiLookMode[]).map((look) => (
                        <button
                          key={look}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, look }))}
                          className={`h-7 text-[11.5px] font-medium rounded capitalize transition-colors ${
                            appearance.look === look
                              ? 'bg-surface text-fg shadow-xs'
                              : 'text-fg-muted hover:text-fg'
                          }`}
                        >
                          {look}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg-subtle">
                      Accent Token
                    </span>
                    <div className="flex items-center justify-between gap-1.5">
                      {ACCENT_SWATCHES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          title={sw.label}
                          onClick={() => setAppearance((a) => ({ ...a, accent: sw.id }))}
                          className={`w-7 h-7 rounded-md flex items-center justify-center border transition-colors ${
                            appearance.accent === sw.id
                              ? 'border-fg bg-subtle'
                              : 'border-border hover:border-border-strong'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full"
                            style={{ backgroundColor: sw.dot }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Live Presentation Launch CTA */}
          <button
            type="button"
            onClick={() => setIsPresenting(true)}
            title="Start Live Presentation (Cmd/Ctrl + Enter)"
            className="h-9 px-3.5 rounded-md border border-border bg-surface hover:border-fg text-fg text-[12.5px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Present</span>
          </button>

          {/* Primary Split Export Button: PPTX · Local HTML · Figma SVG */}
          <div className="relative">
            <div className="flex items-center">
              <button
                type="button"
                disabled={exportState === 'exporting'}
                onClick={() => handleExport('pptx-deck')}
                className="h-9 px-4 bg-inverse hover:opacity-90 text-inverse-fg text-[12.5px] font-medium rounded-l-md flex items-center gap-2 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {exportState === 'done' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {exportState === 'exporting'
                    ? 'Building PPTX...'
                    : exportState === 'done'
                    ? 'PPTX Downloaded'
                    : 'Export Deck'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                aria-label="Export formats"
                className="h-9 px-2 bg-inverse hover:opacity-90 text-inverse-fg border-l border-inverse-fg/15 rounded-r-md flex items-center justify-center transition-opacity"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {exportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setExportMenuOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-80 max-h-[82vh] overflow-y-auto bg-raised border border-border rounded-lg shadow-xl py-1.5 z-50">
                  {/* GROUP 1: FIGMA & VECTOR DESIGN */}
                  <div className="px-3.5 pt-1 pb-1 font-studio-mono text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                    Figma &amp; Editable Vector
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExport('copy-svg')}
                    className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                  >
                    <Copy className="w-4 h-4 text-select mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-fg">
                        Copy Slide {String(activeSlideIndex + 1).padStart(2, '0')} SVG for Figma
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        Paste (Cmd/Ctrl+V) directly into Figma as editable layers
                      </div>
                    </div>
                  </button>

                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleExport('copy-svg-deck')}
                      className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                    >
                      <Layers className="w-4 h-4 text-select mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[12.5px] font-medium text-fg">
                          Copy All {slides.length} Slides for Figma
                        </div>
                        <div className="text-[11px] text-fg-subtle">
                          Multi-frame 1920×1080 artboard sheet · 1-paste into Figma
                        </div>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleExport('figma-svg')}
                    className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                  >
                    <FileCode2 className="w-4 h-4 text-fg-muted mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-fg">
                        Download Editable SVG (.svg)
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        Figma, Illustrator &amp; Sketch · Slide {String(activeSlideIndex + 1).padStart(2, '0')}
                      </div>
                    </div>
                  </button>

                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleExport('figma-svg-deck')}
                      className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                    >
                      <FileCode2 className="w-4 h-4 text-fg-muted mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[12.5px] font-medium text-fg">
                          Download Full Deck Sheet (.svg)
                        </div>
                        <div className="text-[11px] text-fg-subtle">
                          All {slides.length} slides arranged in one Figma-ready SVG
                        </div>
                      </div>
                    </button>
                  )}

                  {/* GROUP 2: SLIDE SOFTWARE */}
                  <div className="mt-1 pt-2 px-3.5 pb-1 border-t border-border font-studio-mono text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                    PowerPoint, Canva &amp; Google Slides
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExport('pptx-deck')}
                    className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                  >
                    <Download className="w-4 h-4 text-fg mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-fg">
                        Editable PPTX ({slides.length}{' '}
                        {slides.length === 1 ? 'Slide' : 'Slides'})
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        Native editable shapes · Canva, PowerPoint, Slides, Keynote
                      </div>
                    </div>
                  </button>

                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleExport('pptx-current')}
                      className="w-full px-3.5 py-1.5 text-left hover:bg-subtle transition-colors pl-10"
                    >
                      <div className="text-[12px] font-medium text-fg-muted">
                        Current Slide Only (.pptx)
                      </div>
                    </button>
                  )}

                  {/* GROUP 3: IMAGE, PRINT & WEB */}
                  <div className="mt-1 pt-2 px-3.5 pb-1 border-t border-border font-studio-mono text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                    Image, Print &amp; Web
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExport('png-current')}
                    className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                  >
                    <ImageIcon className="w-4 h-4 text-fg-muted mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-fg">
                        High-Res Slide Image (.png)
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        1920 × 1080 crisp PNG · Notion, LinkedIn, Slack, Keynote
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExport('pdf-deck')}
                    className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                  >
                    <Printer className="w-4 h-4 text-fg-muted mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-fg">
                        Print-Ready Vector PDF (.pdf)
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        Exact 16:9 vector pages · Zero margins or browser headers
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExport('html-deck')}
                    className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                  >
                    <Globe className="w-4 h-4 text-fg-muted mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-fg">
                        Offline Local Web Deck (.html)
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        Standalone browser presentation · Arrow keys &amp; Fullscreen
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExport('json-deck')}
                    className="w-full px-3.5 py-2 text-left hover:bg-subtle transition-colors flex items-start gap-2.5"
                  >
                    <FileJson className="w-4 h-4 text-fg-muted mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-fg">
                        Modula Deck Schema (.json)
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        Portable backup &amp; AI-editable slide matrix data
                      </div>
                    </div>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* WORKSPACE 1: CURATED EDITORIAL PATTERN LIBRARY (BoardUI / UI Stacks style) */}
      {workspaceTab === 'library' && (
        <PatternLibrary
          deckDNA={deckDNA}
          onChangeDeckStyle={handleChangeGlobalStyle}
          onUsePattern={handleUsePatternFromLibrary}
          onRemixPattern={handleRemixPattern}
          onAddPatternToDeck={handleAddPatternToDeck}
        />
      )}

      {/* WORKSPACE 2: FIGMA UI3 CANVAS-FIRST STUDIO + 2-MODE RAIL + TOP EDITOR + FLOATING BAR */}
      {workspaceTab === 'studio' && (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <ControlPanel
            activeTab={activeRailTab}
            onChangeActiveTab={setActiveRailTab}
            dimensions={activeDims}
            direction={activeSlide.direction || 'ltr'}
            onChangeDimensions={handleChangeDimensions}
            onChangeDirection={handleChangeDirection}
            canvasMode={activeSlide.canvasMode}
            archetype={activeSlide.archetype}
            structure={activeSlide.structure}
            proportionSystem={activeSlide.proportionSystem}
            bentoCount={activeSlide.bentoCount}
            bentoHeader={activeSlide.bentoHeader}
            focalPreference={activeSlide.focalPreference}
            contextSpec={activeSlide.contextSpec || createDefaultContextSpec()}
            dna={activeSlide.dna}
            locks={locks}
            canOverrideDNA={slides.length > 1}
            overrideDNA={activeSlide.overrideDNA}
            selectedElement={selectedElement}
            activeChartElement={activeChartElement}
            pageNumber={activeSlide.pageNumber}
            onUpdatePageNumber={handleUpdateSlidePageNumber}
            onApplyPageNumberToAll={handleApplyPageNumberToAll}
            onAddBlankSlide={handleAddBlankSlide}
            onInsertFreeText={() => handleInsertFreeElement('text')}
            onInsertFreeShape={() => handleInsertFreeElement('shape')}
            onInsertPhotoFrame={() => handleInsertFreeElement('photo')}
            onInsertColorPaletteBox={handleInsertPaletteBoxElement}
            onInsertTable={handleInsertTableElement}
            onInsertIllustration={() => handleInsertFreeElement('illustration')}
            onInsertFreeIcon={(iconId) => handleInsertFreeElement('icon', { iconId })}
            onInsertChartKind={handleInsertChartKind}
            onTriggerUploadPhoto={() => sidebarPhotoInputRef.current?.click()}
            onTriggerUploadSvgVector={() => sidebarSvgInputRef.current?.click()}
            onApplyPairingToSelected={handleApplyPairingToSelected}
            onDetachSelectedText={() => selectedElement && handleDetachElementText(selectedElement.id)}
            onAddChartElement={handleAddChartElement}
            onUpdateElementContent={handleUpdateElementContent}
            onSelectElement={setSelectedElementId}
            onChangeCanvasMode={(m) => regenerateActiveSlide({ canvasMode: m })}
            onChangeArchetype={(a) => regenerateActiveSlide({ archetype: a })}
            onChangeStructure={(s) => regenerateActiveSlide({ structure: s })}
            onChangeProportion={(p) => regenerateActiveSlide({ proportionSystem: p })}
            onChangeBentoCount={(n) => regenerateActiveSlide({ bentoCount: n })}
            onChangeBentoHeader={(h) => regenerateActiveSlide({ bentoHeader: h })}
            onChangeFocal={(f) => regenerateActiveSlide({ focalPreference: f })}
            onChangeContextSpec={handleChangeContextSpec}
            onChangeDNA={handleChangeDNA}
            onChangeCanvasBackground={handleChangeCanvasBackground}
            onShuffleColors={handleShuffleColors}
            onToggleLock={(k) => setLocks((prev) => ({ ...prev, [k]: !prev[k] }))}
            onToggleOverrideDNA={handleToggleOverrideDNA}
            onOpenExploreWall={() => setViewMode((v) => (v === 'explore' ? 'canvas' : 'explore'))}
            onSavePatternSpec={handleExportPatternSpec}
            onOpenDocs={() => setWorkspaceTab('docs')}
            savedPalettes={savedPalettes}
            onSaveColorPalette={handleSaveColorPalette}
            onDeleteSavedPalette={handleDeleteSavedPalette}
            onApplyPaletteColorsToSlide={handleApplyPaletteColorsToSlide}
            onApplyPaletteColorsToAllSlides={handleApplyPaletteColorsToAllSlides}
            onApplySavedColorToSelection={handleApplySavedColorToSelection}
          />

          {/* Hidden File Inputs for Left Sidebar Insert Drawer */}
          <input
            ref={sidebarPhotoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                handleUploadSvgFile(file);
                e.target.value = '';
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') {
                  handleInsertFreeElement('photo', {
                    imageDataUrl: reader.result,
                    fileName: file.name,
                  });
                }
              };
              reader.readAsDataURL(file);
              e.target.value = '';
            }}
          />
          <input
            ref={sidebarSvgInputRef}
            type="file"
            accept=".svg,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              handleUploadSvgFile(file);
              e.target.value = '';
            }}
          />

          <main className="flex-1 flex flex-col min-w-0 min-h-0">
            {/* SLIM FIGMA-STYLE SINGLE-ROW TOP BAR (Details live in Right Properties Inspector) */}
            <div className="shrink-0 bg-bg border-b border-border px-4 h-[42px] flex items-center justify-between gap-3">
              {viewMode === 'canvas' && selectedElementIds.length > 1 ? (() => {
                const multiSelection = activeSlide.elements.filter((item) =>
                  selectedElementIds.includes(item.id)
                );
                const multiAllSwatches =
                  multiSelection.length > 1 &&
                  multiSelection.every((item) => item.boxMode === 'color-palette');
                return (
                <div className="w-full flex items-center justify-between gap-2 text-[12px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded bg-select-soft text-select-text font-semibold text-[11px] whitespace-nowrap">
                      {selectedElementIds.length} Selected
                    </span>
                    {multiAllSwatches && (
                      <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleConvertSelectedSwatchesToMode('shape')}
                          title="Convert Color Palette area into a Shape box"
                          className="h-6 px-2 rounded flex items-center gap-1 text-[11px] font-medium text-fg-muted hover:text-fg hover:bg-surface transition-colors"
                        >
                          <Square className="w-3 h-3" />
                          <span>Shape</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConvertSelectedSwatchesToMode('photo-frame')}
                          title="Convert Color Palette area into a Photo Frame"
                          className="h-6 px-2 rounded flex items-center gap-1 text-[11px] font-medium text-fg-muted hover:text-fg hover:bg-surface transition-colors"
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>Photo</span>
                        </button>
                        <span className="h-6 px-2 rounded flex items-center gap-1 text-[11px] font-medium bg-inverse text-inverse-fg">
                          <Palette className="w-3 h-3" />
                          <span>Palette</span>
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleGroupSelected}
                      title="Group Selected Objects (Cmd/Ctrl+G)"
                      className="h-7 px-2 rounded bg-subtle border border-border text-fg hover:bg-muted flex items-center gap-1 text-[11px] font-medium whitespace-nowrap"
                    >
                      <Group className="w-3.5 h-3.5" />
                      <span>Group</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUngroupSelected}
                      title="Ungroup Selected Objects (Cmd/Ctrl+Shift+G)"
                      className="h-7 px-2 rounded bg-subtle border border-border text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 text-[11px] font-medium whitespace-nowrap"
                    >
                      <Ungroup className="w-3.5 h-3.5" />
                      <span>Ungroup</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleDuplicateSelected}
                      title="Duplicate Selected"
                      className="h-7 w-7 flex items-center justify-center rounded bg-subtle text-fg-muted hover:text-fg hover:bg-muted"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      title="Delete Selected"
                      className="h-7 w-7 flex items-center justify-center rounded bg-subtle text-fg-muted hover:text-danger hover:bg-muted"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveRightTab((prev) => (prev === 'properties' ? null : 'properties'))
                      }
                      title={
                        activeRightTab === 'properties'
                          ? 'Hide Properties Panel'
                          : 'Show Properties Panel'
                      }
                      className={`h-7 px-2 rounded border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
                        activeRightTab === 'properties'
                          ? 'bg-inverse text-inverse-fg border-inverse'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedElementIds([])}
                      title="Clear selection"
                      className="h-7 w-7 flex items-center justify-center rounded text-fg-subtle hover:text-fg hover:bg-subtle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                );
              })() : viewMode === 'canvas' && selectedElement ? (
                <div className="w-full flex items-center justify-between gap-2 text-[12px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-fg truncate max-w-[160px]">
                      {selectedElement.boxMode === 'color-palette'
                        ? selectedElement.paletteBox?.swatchName || 'Color Swatch'
                        : selectedElement.hierarchyTag}
                    </span>

                    {selectedElement.role !== 'free-icon' &&
                      selectedElement.role !== 'custom-svg' &&
                      selectedElement.role !== 'comparison-table' &&
                      selectedElement.role !== 'chart-bars' && (
                        <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handlePatchElement(selectedElement.id, { boxMode: 'shape' })
                            }
                            title="Content / Shape container"
                            className={`h-6 px-2 rounded flex items-center gap-1 text-[11px] font-medium transition-colors ${
                              selectedElement.boxMode !== 'photo-frame' &&
                              selectedElement.boxMode !== 'color-palette'
                                ? 'bg-surface text-fg shadow-xs'
                                : 'text-fg-muted hover:text-fg'
                            }`}
                          >
                            <Square className="w-3 h-3" />
                            <span>Shape</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handlePatchElement(selectedElement.id, {
                                boxMode: 'photo-frame',
                                photoFit: selectedElement.photoFit || 'cover',
                              })
                            }
                            title="Photo Frame — drag & drop any image inside"
                            className={`h-6 px-2 rounded flex items-center gap-1 text-[11px] font-medium transition-colors ${
                              selectedElement.boxMode === 'photo-frame'
                                ? 'bg-inverse text-inverse-fg shadow-xs'
                                : 'text-fg-muted hover:text-fg'
                            }`}
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedElement.boxMode === 'color-palette') return;
                              handleConvertBoxToPalette(selectedElement.id);
                            }}
                            title="Make shape a Color Palette — subdivides area into free Swatch shapes with auto HEX/RGB/CMYK"
                            className={`h-6 px-2 rounded flex items-center gap-1 text-[11px] font-medium transition-colors ${
                              selectedElement.boxMode === 'color-palette'
                                ? 'bg-inverse text-inverse-fg shadow-xs'
                                : 'text-fg-muted hover:text-fg'
                            }`}
                          >
                            <Palette className="w-3 h-3" />
                            <span>Palette</span>
                          </button>
                        </div>
                      )}

                    {isCroppableElement(selectedElement) && (
                      <button
                        type="button"
                        onClick={() =>
                          setCroppingElementId(
                            croppingElementId === selectedElement.id ? null : selectedElement.id
                          )
                        }
                        title="Crop asset (or double-click object on canvas)"
                        className={`h-7 px-2 rounded border text-[11px] font-medium flex items-center gap-1 transition-colors shrink-0 ${
                          croppingElementId === selectedElement.id
                            ? 'bg-inverse text-inverse-fg border-inverse'
                            : hasActiveCrop(selectedElement.crop)
                            ? 'bg-select-soft border-select text-select-text'
                            : 'bg-subtle border-border text-fg-muted hover:text-fg'
                        }`}
                      >
                        <Crop className="w-3 h-3" />
                        <span>{croppingElementId === selectedElement.id ? 'Done Crop' : 'Crop'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDuplicateElement(selectedElement.id)}
                      title="Duplicate Element"
                      className="h-7 w-7 flex items-center justify-center rounded bg-subtle text-fg-muted hover:text-fg hover:bg-muted"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteElement(selectedElement.id)}
                      title="Delete Element"
                      className="h-7 w-7 flex items-center justify-center rounded bg-subtle text-fg-muted hover:text-danger hover:bg-muted"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveRightTab((prev) => (prev === 'properties' ? null : 'properties'))
                      }
                      title={
                        activeRightTab === 'properties'
                          ? 'Hide Properties Panel'
                          : 'Show Properties Panel'
                      }
                      className={`h-7 px-2 rounded border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
                        activeRightTab === 'properties'
                          ? 'bg-inverse text-inverse-fg border-inverse'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedElementId(null)}
                      title="Deselect element"
                      className="h-7 w-7 flex items-center justify-center rounded text-fg-subtle hover:text-fg hover:bg-subtle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                /* QUIET SINGLE-LINE CANVAS HEADER WHEN NO ELEMENT IS SELECTED */
                <>
                  <div className="flex items-center gap-2 text-[12px] text-fg-muted min-w-0 truncate">
                    <span className="font-studio-mono font-semibold text-fg">
                      {String(activeSlideIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="font-medium text-fg truncate">{activeSlide.name}</span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setActiveRailTab('size')}
                      className="font-studio-mono text-[11px] hover:text-fg transition-colors whitespace-nowrap"
                    >
                      {formatDimensionsLabel(activeDims)} · {(activeSlide.direction || 'ltr').toUpperCase()}
                    </button>
                    <span aria-hidden="true">·</span>
                    <label
                      title="Change Main Canvas Background Color"
                      className="h-6.5 px-1.5 rounded bg-subtle border border-border hover:border-fg flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                        BG
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
                        style={{
                          backgroundColor: activeSlide.dna.palette.background,
                          backgroundImage: activeSlide.dna.backgroundGradient
                            ? buildCssGradient(activeSlide.dna.backgroundGradient)
                            : undefined,
                        }}
                      />
                      <span className="font-studio-mono text-[10.5px] font-medium text-fg">
                        {activeSlide.dna.backgroundGradient
                          ? 'GRAD'
                          : activeSlide.dna.palette.background.toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={normalizeHex6(activeSlide.dna.palette.background)}
                        onChange={(e) =>
                          handleChangeCanvasBackground(e.target.value.toUpperCase(), false)
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Canvas / Explore Wall Switcher */}
                    <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-border">
                      <button
                        type="button"
                        onClick={() => setViewMode('canvas')}
                        className={`h-7 px-2.5 text-[11.5px] font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          viewMode === 'canvas'
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        <Square className="w-3 h-3" />
                        <span>Canvas</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('explore')}
                        className={`h-7 px-2.5 text-[11.5px] font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          viewMode === 'explore'
                            ? 'bg-inverse text-inverse-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        <LayoutGrid className="w-3 h-3" />
                        <span>Explore</span>
                      </button>
                    </div>

                    {viewMode === 'canvas' && (
                      <button
                        type="button"
                        onClick={() => handleExport('copy-svg')}
                        title="Copy editable SVG — Cmd/Ctrl+V straight into Figma"
                        className="h-7.5 px-2.5 text-[11.5px] font-medium rounded-md flex items-center gap-1.5 border bg-surface border-border text-fg hover:border-fg transition-colors whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Figma SVG</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {viewMode === 'explore' ? (
              <ExploreWall
                contextLabel={
                  activeSlide.canvasMode === 'landing'
                    ? 'Landing Page Hero'
                    : activeSlide.canvasMode === 'brand'
                    ? 'Brand Guidelines Sheet'
                    : ARCHETYPE_META[activeSlide.archetype].label
                }
                cards={exploreCards}
                exploreWorldStyles={exploreWorldStyles}
                onToggleWorldStyles={(val) => setExploreWorldStyles(val)}
                onRefreshWall={() => refreshExploreWall()}
                onLoadMore={loadMoreExploreCards}
                onUseLayoutOnly={(card) => handleUseExploreCard(card, false)}
                onApplyWithStyle={(card) => handleUseExploreCard(card, true)}
                onAddToDeck={handleAddExploreCardToDeck}
              />
            ) : (
              /* PURE BREATHABLE FIGMA UI3 CANVAS STAGE (~85% VIEWPORT FOCUS) */
              <div className="flex-1 min-h-0 relative flex flex-col px-6 pt-4 pb-16 overflow-hidden">
                <div className="flex-1 min-h-0 w-full">
                  <SlideCanvas
                    slide={activeSlide}
                    showXRay={showXRay}
                    interactive={true}
                    fitContainer={true}
                    zoom={zoom}
                    onZoomChange={setZoom}
                    fixAutoLayout={fixAutoLayout}
                    selectedElementId={selectedElementId}
                    selectedElementIds={selectedElementIds}
                    onSelectElement={setSelectedElementId}
                    onSelectElements={setSelectedElementIds}
                    onUpdateElementContent={handleUpdateElementContent}
                    onElementsChange={handleUpdateElementsLive}
                    onStartHistoryBatch={pushHistory}
                    croppingElementId={croppingElementId}
                    onCroppingElementChange={setCroppingElementId}
                    onAutoTrimElement={handleAutoTrimElement}
                    onResetElementCrop={handleResetElementCrop}
                    pageNumberText={deckPageNumbers[activeSlide.id] || null}
                    onContextMenuCanvas={(info) => {
                      if (info.elementId && !selectedElementIds.includes(info.elementId)) {
                        setSelectedElementIds([info.elementId]);
                      }
                      setContextMenu({
                        x: info.clientX,
                        y: info.clientY,
                        elementId: info.elementId,
                      });
                    }}
                  />
                </div>

                {/* FIGMA UI3 FLOATING BOTTOM CANVAS ACTION BAR (Insert opens spacious Left Sidebar) */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-24px)]">
                  <div className="bg-raised/95 backdrop-blur-md border border-border rounded-xl shadow-[0_8px_28px_rgba(15,23,42,0.12)] px-2 py-1.5 flex items-center gap-1.5 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => regenerateActiveSlide(undefined, false)}
                      title="Generate New Layout (Space)"
                      className="h-8 px-3 bg-select hover:opacity-90 text-white text-[12px] font-medium rounded-lg flex items-center gap-1.5 transition-opacity whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Generate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveRailTab((prev) => (prev === 'insert' ? null : 'insert'))
                      }
                      title="Open Left Insert Sidebar (Blocks, Photos, SVG, 13 Charts, Icons)"
                      className={`h-8 px-2.5 text-[12px] font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        activeRailTab === 'insert'
                          ? 'bg-inverse text-inverse-fg'
                          : 'bg-subtle hover:bg-muted text-fg'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Insert</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAddBlankSlide}
                      title="Add Empty Blank Canvas Slide"
                      className="h-8 px-2.5 bg-subtle hover:bg-muted text-fg text-[12px] font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Blank</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => regenerateActiveSlide(undefined, true)}
                      title="Explore Unlocked Styles & Colors"
                      className="h-8 px-2.5 bg-subtle hover:bg-muted text-fg text-[12px] font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Explore</span>
                    </button>

                  <div className="h-5 w-px bg-border mx-0.5 shrink-0" />

                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={past.length === 0}
                    title="Undo (Cmd/Ctrl+Z)"
                    className="h-8 w-8 flex items-center justify-center rounded-lg text-fg-muted hover:text-fg hover:bg-subtle disabled:opacity-35 transition-colors shrink-0"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={future.length === 0}
                    title="Redo (Cmd/Ctrl+Shift+Z)"
                    className="h-8 w-8 flex items-center justify-center rounded-lg text-fg-muted hover:text-fg hover:bg-subtle disabled:opacity-35 transition-colors shrink-0"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="h-5 w-px bg-border mx-0.5 shrink-0" />

                  <label
                    title="Color Specimen Mode: Show live #HEX & Color Name on unedited cards"
                    className="h-8 px-2 rounded-lg hover:bg-subtle flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap shrink-0"
                  >
                    <input
                      type="checkbox"
                      checked={activeSlide.specimenMode !== false}
                      onChange={(e) => handleToggleSpecimenMode(e.target.checked)}
                      className="w-3.5 h-3.5 accent-select cursor-pointer"
                    />
                    <span className="text-[11.5px] font-medium text-fg">Specimen</span>
                  </label>

                  <label
                    title="Fix Auto Layout: Resizing one shape automatically adjusts neighbors"
                    className="h-8 px-2 rounded-lg hover:bg-subtle flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap shrink-0"
                  >
                    <input
                      type="checkbox"
                      checked={fixAutoLayout}
                      onChange={(e) => setFixAutoLayout(e.target.checked)}
                      className="w-3.5 h-3.5 accent-select cursor-pointer"
                    />
                    <span className="text-[11.5px] font-medium text-fg">Auto Layout</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowXRay((v) => !v)}
                    title="Toggle Design X-Ray Grid"
                    className={`h-8 w-8 flex items-center justify-center rounded-lg transition-colors shrink-0 ${
                      showXRay
                        ? 'bg-select-soft text-select-text'
                        : 'text-fg-muted hover:text-fg hover:bg-subtle'
                    }`}
                  >
                    <ScanLine className="w-3.5 h-3.5" />
                  </button>

                  <div className="h-5 w-px bg-border mx-0.5 shrink-0" />

                  {/* Compact Zoom Controls */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => Number(clamp(z - 0.15, 0.35, 3.0).toFixed(2)))
                      }
                      title="Zoom Out (Cmd/Ctrl -)"
                      className="h-7 w-7 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-subtle"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      title="Reset Zoom to Fit (Cmd/Ctrl 0)"
                      className="h-7 px-1.5 font-studio-mono text-[11px] font-medium tabular-nums text-fg hover:bg-subtle rounded whitespace-nowrap"
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => Number(clamp(z + 0.15, 0.35, 3.0).toFixed(2)))
                      }
                      title="Zoom In (Cmd/Ctrl +)"
                      className="h-7 w-7 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-subtle"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="h-5 w-px bg-border mx-0.5 shrink-0" />

                  {/* Slides Strip Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      setFilmstripMode((m) => (m === 'hidden' ? 'compact' : 'hidden'))
                    }
                    title={filmstripMode === 'hidden' ? 'Show Deck Slides' : 'Hide Deck Slides'}
                    className={`h-8 px-2.5 rounded-lg text-[11.5px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      filmstripMode !== 'hidden'
                        ? 'bg-subtle text-fg'
                        : 'text-fg-muted hover:text-fg hover:bg-subtle'
                    }`}
                  >
                    <PanelBottom className="w-3.5 h-3.5" />
                    <span className="font-studio-mono">
                      {String(activeSlideIndex + 1).padStart(2, '0')}/{slides.length}
                    </span>
                  </button>
                  </div>
                </div>
              </div>
            )}

            {/* HIDEABLE / COMPACTABLE MULTI-SLIDE DECK FILMSTRIP */}
            <DeckFilmstrip
              slides={slides}
              activeSlideId={activeSlide.id}
              mode={filmstripMode}
              onChangeMode={setFilmstripMode}
              onSelectSlide={(id) => {
                setActiveSlideId(id);
                setSelectedElementId(null);
              }}
              onAddSlide={handleAddSlide}
              onAddBlankSlide={handleAddBlankSlide}
              onDuplicateSlide={handleDuplicateSlide}
              onDeleteSlide={handleDeleteSlide}
              onMoveSlide={handleMoveSlide}
            />
          </main>

          {/* MANUAL RIGHT SIDEBAR DRAWER + RAIL (Mirrors Left Sidebar — Closed by Default, Manual Toggle!) */}
          {viewMode === 'canvas' && (
            <div className="flex shrink-0 h-full z-20">
              {activeRightTab === 'layers' && (
                <LayersPanel
                  slide={activeSlide}
                  selectedElementIds={selectedElementIds}
                  onClose={() => setActiveRightTab(null)}
                  onSelectElements={setSelectedElementIds}
                  onPatchElement={handlePatchElement}
                  onDeleteElement={handleDeleteElement}
                  onReorderLayer={handleReorderLayer}
                  onArrangeElement={(id, op) => handleArrangeElements(op, [id])}
                  onDetachElementLayers={handleDetachElementLayers}
                  onSeparateAllSlideLayers={handleSeparateAllSlideLayers}
                />
              )}

              {(activeRightTab === 'properties' || activeRightTab === 'effects') && (
                <PropertyInspector
                  slide={activeSlide}
                  selectedElements={activeSlide.elements.filter((item) =>
                    selectedElementIds.includes(item.id)
                  )}
                  elementFontChoices={elementFontChoices}
                  croppingElementId={croppingElementId}
                  isRemovingBg={isRemovingBg}
                  isTrimmingAsset={isTrimmingAsset}
                  viewMode={activeRightTab}
                  savedPalettes={savedPalettes}
                  onClose={() => setActiveRightTab(null)}
                  onClearSelection={() => setSelectedElementIds([])}
                  onNumericGeometryChange={handleNumericGeometryChange}
                  onPatchElement={handlePatchElement}
                  onPatchMultipleElements={handlePatchMultipleElements}
                  onUpdateElementContent={handleUpdateElementContent}
                  onUpdateElementFill={handleUpdateElementFill}
                  onUpdateElementCustomColor={handleUpdateElementCustomColor}
                  onConvertBoxToPalette={handleConvertBoxToPalette}
                  onConvertSelectedSwatchesToMode={handleConvertSelectedSwatchesToMode}
                  onReflowSelectedSwatches={handleReflowSelectedSwatches}
                  onSaveColorPalette={handleSaveColorPalette}
                  onApplyPaletteColorsToSlide={handleApplyPaletteColorsToSlide}
                  onApplyPaletteColorsToAllSlides={handleApplyPaletteColorsToAllSlides}
                  onChangeCanvasBackground={handleChangeCanvasBackground}
                  onChangeCanvasBackgroundGradient={handleChangeCanvasBackgroundGradient}
                  onDetachElementText={handleDetachElementText}
                  onDetachElementLayers={handleDetachElementLayers}
                  onSplitElement={handleSplitElement}
                  onArrangeElements={handleArrangeElements}
                  onAlignElements={handleAlignElements}
                  onGroupSelected={handleGroupSelected}
                  onUngroupSelected={handleUngroupSelected}
                  onDuplicateSelected={handleDuplicateSelected}
                  onDeleteSelected={handleDeleteSelected}
                  onRunRemoveBg={handleRunRemoveBg}
                  onRestoreBg={handleRestoreBg}
                  onUpdateTableStructure={handleUpdateTableStructure}
                  onUpdateSvgVectorColor={handleUpdateSvgVectorColor}
                  onResetSvgVectorColors={handleResetSvgVectorColors}
                  onUploadSvgFile={handleUploadSvgFile}
                  onSetCroppingElementId={setCroppingElementId}
                  onAutoTrimElement={handleAutoTrimElement}
                  onResetElementCrop={handleResetElementCrop}
                  onOpenChartsPanel={() => setActiveRailTab('charts')}
                  onPushHistory={pushHistory}
                  onShowToast={showToast}
                />
              )}

              {/* Slim Vertical Right Icon Rail (Manual Toggle Only — Never Auto-Opens!) */}
              <div className="w-11 shrink-0 bg-raised border-l border-border flex flex-col items-center py-2.5 gap-1.5 select-none">
                {(
                  [
                    {
                      id: 'properties',
                      label: 'Properties',
                      Icon: SlidersHorizontal,
                    },
                    {
                      id: 'layers',
                      label: `Layers (${activeSlide.elements.length})`,
                      Icon: Layers,
                    },
                    {
                      id: 'effects',
                      label: 'Effects & Stroke',
                      Icon: Sparkles,
                    },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = activeRightTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      title={active ? `Hide ${label}` : `Open ${label}`}
                      onClick={() => setActiveRightTab((prev) => (prev === id ? null : id))}
                      className={`relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        active
                          ? 'bg-inverse text-inverse-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg hover:bg-subtle'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PROFESSIONAL RIGHT-CLICK CANVAS CONTEXT MENU */}
      {contextMenu && workspaceTab === 'studio' && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: Math.min(contextMenu.x, Math.max(12, window.innerWidth - 236)),
            top: Math.min(contextMenu.y, Math.max(12, window.innerHeight - 400)),
          }}
          className="fixed z-50 w-[224px] rounded-lg bg-raised border border-border shadow-[0_14px_38px_rgba(15,23,42,0.18)] py-1.5 text-[12px] text-fg select-none"
        >
          {contextMenu.elementId ? (
            <>
              {/* Arrange */}
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                Arrange
              </div>
              <button
                type="button"
                onClick={() => {
                  handleArrangeElements('front');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <ArrowUpToLine className="w-3.5 h-3.5 text-fg-muted" />
                  Bring to Front
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleArrangeElements('forward');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <ArrowUp className="w-3.5 h-3.5 text-fg-muted" />
                  Bring Forward
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleArrangeElements('backward');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <ArrowDown className="w-3.5 h-3.5 text-fg-muted" />
                  Send Backward
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleArrangeElements('back');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <ArrowDownToLine className="w-3.5 h-3.5 text-fg-muted" />
                  Send to Back
                </span>
              </button>

              <div className="my-1 border-t border-border" />

              {/* Alignment quick row */}
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                Align {selectedElementIds.length > 1 ? 'Selection' : 'to Canvas'}
              </div>
              <div className="px-2 pb-1 grid grid-cols-6 gap-0.5">
                {(
                  [
                    { id: 'left', title: 'Align Left', Icon: AlignStartVertical },
                    { id: 'center-h', title: 'Center H', Icon: AlignCenterVertical },
                    { id: 'right', title: 'Align Right', Icon: AlignEndVertical },
                    { id: 'top', title: 'Align Top', Icon: AlignStartHorizontal },
                    { id: 'center-v', title: 'Center V', Icon: AlignCenterHorizontal },
                    { id: 'bottom', title: 'Align Bottom', Icon: AlignEndHorizontal },
                  ] as const
                ).map(({ id, title, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    title={title}
                    onClick={() => {
                      handleAlignElements(id);
                      setContextMenu(null);
                    }}
                    className="h-7 rounded hover:bg-subtle flex items-center justify-center text-fg-muted hover:text-fg"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>

              <div className="my-1 border-t border-border" />

              {selectedElementIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    handleGroupSelected();
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Group className="w-3.5 h-3.5 text-fg-muted" />
                    Group Selected
                  </span>
                  <span className="font-studio-mono text-[10px] text-fg-subtle">⌘G</span>
                </button>
              )}

              {selectedElement?.groupId && (
                <button
                  type="button"
                  onClick={() => {
                    handleUngroupSelected();
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Ungroup className="w-3.5 h-3.5 text-fg-muted" />
                    Ungroup
                  </span>
                  <span className="font-studio-mono text-[10px] text-fg-subtle">⇧⌘G</span>
                </button>
              )}

              {selectedElement && isCroppableElement(selectedElement) && (
                <button
                  type="button"
                  onClick={() => {
                    setCroppingElementId(selectedElement.id);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
                >
                  <Crop className="w-3.5 h-3.5 text-fg-muted" />
                  <span>Crop Asset</span>
                </button>
              )}

              {selectedElement && selectedElementIds.length === 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handlePatchElement(selectedElement.id, { boxMode: 'photo-frame' });
                      setContextMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-fg-muted" />
                    <span>Convert to Photo Frame</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleConvertBoxToPalette(selectedElement.id);
                      setContextMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
                  >
                    <Palette className="w-3.5 h-3.5 text-fg-muted" />
                    <span>Convert to Color Palette</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleSplitElement(selectedElement.id, 'vertical');
                      setContextMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
                  >
                    <Columns2 className="w-3.5 h-3.5 text-fg-muted" />
                    <span>Split Box Left / Right</span>
                  </button>
                  {canDetachBoxAndText(selectedElement) && (
                    <button
                      type="button"
                      onClick={() => {
                        handleDetachElementLayers(selectedElement.id);
                        setContextMenu(null);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
                    >
                      <Scissors className="w-3.5 h-3.5 text-select-text" />
                      <span>Separate Box &amp; Text Layers</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleDetachElementText(selectedElement.id);
                      setContextMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
                  >
                    <MoveUpRight className="w-3.5 h-3.5 text-fg-muted" />
                    <span>Detach / Move Text</span>
                  </button>
                </>
              )}

              <div className="my-1 border-t border-border" />

              <button
                type="button"
                onClick={() => {
                  handleDuplicateSelected();
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <CopyPlus className="w-3.5 h-3.5 text-fg-muted" />
                  Duplicate
                </span>
                <span className="font-studio-mono text-[10px] text-fg-subtle">⌘D</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDeleteSelected();
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle text-danger flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </span>
                <span className="font-studio-mono text-[10px]">Del</span>
              </button>
            </>
          ) : (
            <>
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                Insert on Canvas
              </div>
              <button
                type="button"
                onClick={() => {
                  handleInsertFreeElement('text');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
              >
                <Type className="w-3.5 h-3.5 text-fg-muted" />
                <span>Add Text Box</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleInsertFreeElement('shape');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
              >
                <Square className="w-3.5 h-3.5 text-fg-muted" />
                <span>Add Shape / Card</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleInsertFreeElement('photo');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
              >
                <ImageIcon className="w-3.5 h-3.5 text-fg-muted" />
                <span>Add Photo Frame</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleInsertPaletteBoxElement();
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
              >
                <Palette className="w-3.5 h-3.5 text-fg-muted" />
                <span>Add Color Palette</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleInsertTableElement();
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
              >
                <Table2 className="w-3.5 h-3.5 text-fg-muted" />
                <span>Add Editable Table</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleInsertChartKind('bar');
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
              >
                <BarChart3 className="w-3.5 h-3.5 text-fg-muted" />
                <span>Add Data Chart</span>
              </button>
              <div className="my-1 border-t border-border" />
              <button
                type="button"
                onClick={() => {
                  setSelectedElementIds(activeSlide.elements.map((el) => el.id));
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center justify-between"
              >
                <span>Select All Objects</span>
                <span className="font-studio-mono text-[10px] text-fg-subtle">⌘A</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleAddBlankSlide();
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-subtle flex items-center gap-2"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-fg-muted" />
                <span>Add Blank Canvas Slide</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* WORKSPACE 3: AI PRESENTATION BRAIN & DECK COMPILER */}
      {workspaceTab === 'compiler' && (
        <AiDeckCompiler
          deckDNA={deckDNA}
          onApplyCompiledDeck={handleApplyCompiledDeck}
        />
      )}

      {/* WORKSPACE 4: BOARDUI-STYLE DOCS, PROTOCOL-FIRST MCP, AGENT SKILL & LIVE RTL */}
      {workspaceTab === 'docs' && (
        <DocsHub
          deckDNA={deckDNA}
          onJumpToStudio={() => setWorkspaceTab('studio')}
        />
      )}

      {/* FULLSCREEN LIVE PRESENTATION OVERLAY */}
      {isPresenting && (
        <LivePresentation
          slides={slides}
          initialSlideId={activeSlide.id}
          onClose={(lastSlideId) => {
            setActiveSlideId(lastSlideId);
            setIsPresenting(false);
          }}
        />
      )}
    </div>
  );
}
