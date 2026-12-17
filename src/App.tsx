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
  GradientKind,
  LayoutElement,
  LayoutLocks,
  LayoutStructure,
  ProportionSystem,
  SlideArchetype,
  SlidePageNumberConfig,
  TableStyleConfig,
  TextCaseMode,
  TextDirection,
  VisualDNA,
} from './types/layout';
import { createDefaultContextSpec } from './engine/contentBank';
import {
  getAutoPaletteCount,
  resolvePalette,
  WORLD_STYLE_PRESETS,
} from './engine/colorEngine';
import { CURATED_FONT_PAIRINGS } from './engine/typographyEngine';
import { GOOGLE_FONTS_CATALOG, loadAnyGoogleFont } from './engine/googleFontsCatalog';
import { removeImageBackground } from './engine/bgRemovalEngine';
import { FREE_ICON_CATALOG } from './engine/freeElementCatalog';
import { MAX_EDITABLE_SVG_COLORS, parseUploadedSvgVector } from './engine/customSvgVectorEngine';
import {
  autoTrimImageElementCrop,
  autoTrimSvgVectorAsset,
  hasActiveCrop,
  isCroppableElement,
  restoreSvgOriginalViewBox,
} from './engine/assetCropEngine';
import {
  CURATED_PALETTE_BOX_PRESETS,
  createDefaultPaletteBoxConfig,
} from './engine/colorPaletteBoxEngine';
import { GRADIENT_PRESETS, createDefaultGradient } from './engine/gradientEngine';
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
  const initialSlide = generateUniqueSlide(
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
            palette: resolvePalette('auto', nextDNA.aesthetic, nextIdx, nextDNA.customBrandHex),
          };
        } else if (!locks.dna) {
          nextDNA = {
            ...nextDNA,
            palette: resolvePalette(
              nextDNA.colorMode,
              nextDNA.aesthetic,
              nextDNA.paletteIndex,
              nextDNA.customBrandHex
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
      const finalizedSlide: GeneratedSlide = {
        ...regenerated,
        dimensions: curDims,
        direction: curDir,
        specimenMode: activeSlide.specimenMode,
        elements: finalElements,
      };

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
      const merged: VisualDNA = { ...base, ...patch };
      merged.palette = resolvePalette(
        merged.colorMode,
        merged.aesthetic,
        merged.paletteIndex,
        merged.customBrandHex
      );

      const geometryChanged = patch.margin !== undefined || patch.gutter !== undefined;

      if (activeSlide.overrideDNA) {
        if (geometryChanged) {
          const regen = generateUniqueSlide(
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
              return generateUniqueSlide(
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
    handleChangeDNA({ colorMode: 'auto', paletteIndex: nextIdx });
  }, [activeSlide.dna, handleChangeDNA]);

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
      const newSlide = generateUniqueSlide(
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
        newEl = {
          id,
          role: 'media-placeholder',
          boxMode: 'photo-frame',
          freeform: true,
          zIndex: nextZ,
          tier: 'secondary',
          hierarchyTag: 'Free · Photo',
          weightScore: 2,
          x: Math.round((dims.width - w) / 2) + offsetJitter,
          y: Math.round((dims.height - h) / 2) + offsetJitter,
          w,
          h,
          fillType: 'surfaceAlt',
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

  const handleInsertPaletteBoxElement = useCallback(() => {
    pushHistory();
    const dims = getSlideDimensions(activeSlide.dimensions);
    const w = Math.round(dims.width * 0.62);
    const h = Math.round(dims.height * 0.48);
    const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex ?? (e.freeform ? 8 : 1)), 8);
    const paletteEl: LayoutElement = {
      id: `palette-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'text-card',
      boxMode: 'color-palette',
      paletteBox: createDefaultPaletteBoxConfig(activeSlide.dna.palette),
      freeform: true,
      zIndex: maxZ + 1,
      tier: 'secondary',
      hierarchyTag: 'Brand · Color Palette',
      weightScore: 3,
      x: Math.round((dims.width - w) / 2),
      y: Math.round((dims.height - h) / 2),
      w,
      h,
      fillType: 'surface',
      hideHexBadge: true,
      content: {
        title: 'Brand Color Palette',
      },
    };
    setSlides((prev) =>
      prev.map((s) =>
        s.id === activeSlide.id ? { ...s, elements: [...s.elements, paletteEl] } : s
      )
    );
    setSelectedElementId(paletteEl.id);
    showToast('Inserted Brand Color Palette (Auto HEX / RGB / CMYK)');
  }, [activeSlide.dimensions, activeSlide.dna.palette, activeSlide.elements, activeSlide.id, pushHistory, setSelectedElementId, showToast]);

  const handleInsertChartKind = useCallback(
    (kind: Exclude<ChartKind, 'custom-svg'>) => {
      const preset = GENERIC_CHART_CATALOG.find((c) => c.kind === kind) || GENERIC_CHART_CATALOG[0];
      pushHistory();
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
    [activeSlide.dimensions, activeSlide.elements, activeSlide.id, pushHistory, setSelectedElementId, showToast]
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
      const nextSlide: GeneratedSlide = {
        ...structuredClone(patternSlide),
        id: activeSlide.id,
        overrideDNA: activeSlide.overrideDNA,
        dna: targetDNA,
        createdAt: Date.now(),
      };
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
      const remixed = generateUniqueSlide(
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
      const added: GeneratedSlide = {
        ...structuredClone(patternSlide),
        id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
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
      setDeckDNA(compiledDNA);
      setSlides(compiledSlides);
      setActiveSlideId(compiledSlides[0].id);
      setSelectedElementId(null);
      setViewMode('canvas');
      setWorkspaceTab('studio');
      showToast(`Loaded ${compiledSlides.length} AI slides into Studio`);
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
      const appliedSlide: GeneratedSlide = {
        ...structuredClone(card.slide),
        id: activeSlide.id,
        overrideDNA: activeSlide.overrideDNA,
        dna: targetDNA,
        createdAt: Date.now(),
      };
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
            onShuffleColors={handleShuffleColors}
            onToggleLock={(k) => setLocks((prev) => ({ ...prev, [k]: !prev[k] }))}
            onToggleOverrideDNA={handleToggleOverrideDNA}
            onOpenExploreWall={() => setViewMode((v) => (v === 'explore' ? 'canvas' : 'explore'))}
            onSavePatternSpec={handleExportPatternSpec}
            onOpenDocs={() => setWorkspaceTab('docs')}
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
            {/* CONTEXTUAL TOP BAR ABOVE CANVAS: Multi-Select Bar, Single Element Editor, or Quiet Slide Info */}
            <div className="shrink-0 bg-bg border-b border-border px-4 py-1.5 min-h-[44px] flex items-center justify-between gap-3">
              {viewMode === 'canvas' && selectedElementIds.length > 1 ? (
                <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-select-soft text-select-text font-semibold text-[11.5px]">
                      {selectedElementIds.length} Objects Selected
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleGroupSelected}
                        title="Group Selected Objects (Cmd/Ctrl+G)"
                        className="h-7 px-2 rounded bg-subtle border border-border text-fg hover:bg-muted flex items-center gap-1 text-[11px] font-medium"
                      >
                        <Group className="w-3.5 h-3.5" />
                        <span>Group</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleUngroupSelected}
                        title="Ungroup Selected Objects (Cmd/Ctrl+Shift+G)"
                        className="h-7 px-2 rounded bg-subtle border border-border text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 text-[11px] font-medium"
                      >
                        <Ungroup className="w-3.5 h-3.5" />
                        <span>Ungroup</span>
                      </button>
                    </div>
                  </div>

                  {/* Alignment & Distribution */}
                  <div className="flex items-center gap-1 flex-wrap">
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      <button
                        type="button"
                        onClick={() => handleAlignElements('left')}
                        title="Align Left"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignStartVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAlignElements('center-h')}
                        title="Align Horizontal Center"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignCenterVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAlignElements('right')}
                        title="Align Right"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignEndVertical className="w-3.5 h-3.5" />
                      </button>
                      <div className="w-px h-4 bg-border mx-0.5" />
                      <button
                        type="button"
                        onClick={() => handleAlignElements('top')}
                        title="Align Top"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignStartHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAlignElements('center-v')}
                        title="Align Vertical Middle"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignCenterHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAlignElements('bottom')}
                        title="Align Bottom"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignEndHorizontal className="w-3.5 h-3.5" />
                      </button>
                      {selectedElementIds.length >= 3 && (
                        <>
                          <div className="w-px h-4 bg-border mx-0.5" />
                          <button
                            type="button"
                            onClick={() => handleAlignElements('distribute-h')}
                            title="Distribute Horizontally"
                            className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                          >
                            <AlignHorizontalSpaceAround className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAlignElements('distribute-v')}
                            title="Distribute Vertically"
                            className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                          >
                            <AlignVerticalSpaceAround className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Full Arrangement */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('front')}
                        title="Bring to Front"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowUpToLine className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('forward')}
                        title="Bring Forward"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('backward')}
                        title="Send Backward"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('back')}
                        title="Send to Back"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleDuplicateSelected}
                      title="Duplicate Selected (Cmd/Ctrl+D)"
                      className="h-7 px-2 rounded bg-subtle text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 text-[11px]"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      title="Delete Selected (Delete)"
                      className="h-7 px-2 rounded bg-subtle text-fg-muted hover:text-danger hover:bg-muted flex items-center gap-1 text-[11px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedElementIds([])}
                      title="Clear Selection"
                      className="h-7 w-7 flex items-center justify-center rounded text-fg-subtle hover:text-fg hover:bg-subtle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : viewMode === 'canvas' && selectedElement ? (
                <div className="w-full flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[12px]">
                  {/* Left: Element tag + X/Y/W/H */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-fg whitespace-nowrap">
                      {selectedElement.hierarchyTag}
                    </span>

                    <div className="flex items-center gap-1 font-studio-mono text-[11px]">
                      {(
                        [
                          { key: 'x', label: 'X', val: selectedElement.x },
                          { key: 'y', label: 'Y', val: selectedElement.y },
                          { key: 'w', label: 'W', val: selectedElement.w },
                          { key: 'h', label: 'H', val: selectedElement.h },
                        ] as { key: 'x' | 'y' | 'w' | 'h'; label: string; val: number }[]
                      ).map((dim) => (
                        <label
                          key={dim.key}
                          className="flex items-center gap-1 px-1.5 h-7 rounded bg-subtle border border-border"
                        >
                          <span className="text-fg-subtle">{dim.label}</span>
                          <input
                            type="number"
                            value={Math.round(dim.val)}
                            onChange={(e) =>
                              handleNumericGeometryChange(
                                selectedElement.id,
                                dim.key,
                                Number(e.target.value)
                              )
                            }
                            className="w-10 bg-transparent text-fg outline-none tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Center: Font · Size · Case · Weight · Track · Lead · Align · Radius */}
                  {selectedElement.role !== 'custom-svg' && selectedElement.role !== 'free-icon' && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <select
                      value={selectedElement.headingFontOverride || ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw.startsWith('pairing:')) {
                          const pId = raw.slice(8);
                          const found = CURATED_FONT_PAIRINGS.find((p) => p.id === pId);
                          if (found) {
                            handlePatchElement(selectedElement.id, {
                              headingFontOverride: found.heading,
                              bodyFontOverride: found.body,
                            });
                          }
                          return;
                        }
                        const v = raw || undefined;
                        handlePatchElement(selectedElement.id, {
                          headingFontOverride: v,
                          bodyFontOverride: v,
                        });
                      }}
                      title="Per-Element Font or Recommended Bento/Editorial Pairing"
                      className="h-7 px-2 rounded bg-subtle border border-border text-[11.5px] text-fg outline-none max-w-[152px]"
                    >
                      <option value="">Deck Font</option>
                      <optgroup label="Recommended Pairings">
                        {CURATED_FONT_PAIRINGS.map((p) => (
                          <option key={`pair-${p.id}`} value={`pairing:${p.id}`}>
                            ★ {p.heading} + {p.body}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="All Google Fonts">
                        {elementFontChoices.map((font) => (
                          <option key={font} value={font}>
                            {font}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    {/* Detach / Move Recommended Text out of Bento or Editorial box */}
                    {selectedElement.boxMode !== 'photo-frame' &&
                      selectedElement.boxMode !== 'color-palette' &&
                      selectedElement.role !== 'comparison-table' &&
                      selectedElement.role !== 'chart-bars' &&
                      !selectedElement.id.startsWith('detached-text-') && (
                        <button
                          type="button"
                          onClick={() => handleDetachElementText(selectedElement.id)}
                          title="Detach text into a freeform movable text layer"
                          className="h-7 px-2 rounded bg-subtle border border-border text-[11px] font-medium text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 whitespace-nowrap"
                        >
                          <MoveUpRight className="w-3 h-3" />
                          <span>Move Text</span>
                        </button>
                      )}

                    {/* Font Scale Stepper */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border px-0.5">
                      <button
                        type="button"
                        title="Decrease Font Size"
                        onClick={() =>
                          handlePatchElement(selectedElement.id, {
                            fontScale: Number(
                              clamp((selectedElement.fontScale ?? 1) - 0.1, 0.6, 1.8).toFixed(2)
                            ),
                          })
                        }
                        className="h-6 px-1.5 text-[11px] font-medium text-fg-muted hover:text-fg rounded"
                      >
                        A-
                      </button>
                      <button
                        type="button"
                        title="Reset Font Scale"
                        onClick={() => handlePatchElement(selectedElement.id, { fontScale: 1 })}
                        className="h-6 px-1 font-studio-mono text-[10.5px] tabular-nums text-fg"
                      >
                        {Math.round((selectedElement.fontScale ?? 1) * 100)}%
                      </button>
                      <button
                        type="button"
                        title="Increase Font Size"
                        onClick={() =>
                          handlePatchElement(selectedElement.id, {
                            fontScale: Number(
                              clamp((selectedElement.fontScale ?? 1) + 0.1, 0.6, 1.8).toFixed(2)
                            ),
                          })
                        }
                        className="h-6 px-1.5 text-[11px] font-medium text-fg-muted hover:text-fg rounded"
                      >
                        A+
                      </button>
                    </div>

                    {/* Text Case */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      {(
                        [
                          { id: 'none', label: 'Aa', title: 'Normal Case' },
                          { id: 'uppercase', label: 'AA', title: 'UPPERCASE' },
                          { id: 'capitalize', label: 'Tt', title: 'Title Case' },
                          { id: 'lowercase', label: 'aa', title: 'lowercase' },
                        ] as { id: TextCaseMode; label: string; title: string }[]
                      ).map((opt) => {
                        const active = (selectedElement.textTransform || 'none') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            title={opt.title}
                            onClick={() =>
                              handlePatchElement(selectedElement.id, { textTransform: opt.id })
                            }
                            className={`h-6 px-1.5 text-[10.5px] font-semibold rounded transition-colors ${
                              active
                                ? 'bg-surface text-fg shadow-xs'
                                : 'text-fg-muted hover:text-fg'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Bold / Italic / Underline */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      <button
                        type="button"
                        title="Bold"
                        onClick={() =>
                          handlePatchElement(selectedElement.id, {
                            fontWeightOverride:
                              selectedElement.fontWeightOverride === 'bold' ? 'normal' : 'bold',
                          })
                        }
                        className={`h-6 w-6 flex items-center justify-center rounded ${
                          selectedElement.fontWeightOverride === 'bold'
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Italic"
                        onClick={() =>
                          handlePatchElement(selectedElement.id, {
                            fontStyleOverride:
                              selectedElement.fontStyleOverride === 'italic' ? 'normal' : 'italic',
                          })
                        }
                        className={`h-6 w-6 flex items-center justify-center rounded ${
                          selectedElement.fontStyleOverride === 'italic'
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Underline"
                        onClick={() =>
                          handlePatchElement(selectedElement.id, {
                            textDecorationOverride:
                              selectedElement.textDecorationOverride === 'underline'
                                ? 'none'
                                : 'underline',
                          })
                        }
                        className={`h-6 w-6 flex items-center justify-center rounded ${
                          selectedElement.textDecorationOverride === 'underline'
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        <Underline className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Tracking & Leading */}
                    <select
                      value={
                        selectedElement.letterSpacingOverride !== undefined
                          ? String(selectedElement.letterSpacingOverride)
                          : ''
                      }
                      onChange={(e) =>
                        handlePatchElement(selectedElement.id, {
                          letterSpacingOverride:
                            e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      title="Letter Spacing"
                      className="h-7 px-1.5 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                    >
                      <option value="">Track</option>
                      <option value="-0.04">Tight</option>
                      <option value="0">Normal</option>
                      <option value="0.06">Wide</option>
                      <option value="0.14">Ultra</option>
                    </select>

                    <select
                      value={
                        selectedElement.lineHeightOverride !== undefined
                          ? String(selectedElement.lineHeightOverride)
                          : ''
                      }
                      onChange={(e) =>
                        handlePatchElement(selectedElement.id, {
                          lineHeightOverride:
                            e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      title="Line Height"
                      className="h-7 px-1.5 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                    >
                      <option value="">Lead</option>
                      <option value="1.05">1.05×</option>
                      <option value="1.25">1.25×</option>
                      <option value="1.5">1.50×</option>
                      <option value="1.75">1.75×</option>
                    </select>

                    {/* Align Horizontal */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      {(
                        [
                          { id: 'left', Icon: AlignLeft },
                          { id: 'center', Icon: AlignCenter },
                          { id: 'right', Icon: AlignRight },
                        ] as const
                      ).map(({ id, Icon }) => {
                        const active = (selectedElement.align || 'left') === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            title={`Align Horizontal: ${id}`}
                            onClick={() => handlePatchElement(selectedElement.id, { align: id })}
                            className={`h-6 w-6 flex items-center justify-center rounded ${
                              active ? 'bg-surface text-fg shadow-xs' : 'text-fg-muted hover:text-fg'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>

                    {/* Align Vertical (Text Position Top / Middle / Bottom) */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      {(
                        [
                          { id: 'top', label: 'Top', Icon: AlignVerticalJustifyStart },
                          { id: 'center', label: 'Middle', Icon: AlignVerticalJustifyCenter },
                          { id: 'bottom', label: 'Bottom', Icon: AlignVerticalJustifyEnd },
                        ] as const
                      ).map(({ id, label, Icon }) => {
                        const active = selectedElement.vAlign === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            title={`Text Position: ${label} (click again for auto)`}
                            onClick={() =>
                              handlePatchElement(selectedElement.id, {
                                vAlign: active ? undefined : id,
                              })
                            }
                            className={`h-6 w-6 flex items-center justify-center rounded ${
                              active ? 'bg-surface text-fg shadow-xs' : 'text-fg-muted hover:text-fg'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>

                    {/* Free Text Offset (dX / dY inside box) */}
                    <div
                      title="Nudge text position inside box (px)"
                      className="flex items-center gap-1 px-1.5 h-7 rounded bg-subtle border border-border font-studio-mono text-[10.5px]"
                    >
                      <span className="text-fg-subtle">dX</span>
                      <input
                        type="number"
                        step={8}
                        min={-400}
                        max={400}
                        value={selectedElement.textOffsetX || 0}
                        onChange={(e) =>
                          handlePatchElement(selectedElement.id, {
                            textOffsetX: clamp(Number(e.target.value) || 0, -400, 400),
                          })
                        }
                        className="w-8 bg-transparent text-fg outline-none tabular-nums"
                      />
                      <span className="text-fg-subtle">dY</span>
                      <input
                        type="number"
                        step={8}
                        min={-400}
                        max={400}
                        value={selectedElement.textOffsetY || 0}
                        onChange={(e) =>
                          handlePatchElement(selectedElement.id, {
                            textOffsetY: clamp(Number(e.target.value) || 0, -400, 400),
                          })
                        }
                        className="w-8 bg-transparent text-fg outline-none tabular-nums"
                      />
                    </div>

                    {/* Radius */}
                    <label
                      title="Corner Radius"
                      className="flex items-center gap-1 px-1.5 h-7 rounded bg-subtle border border-border font-studio-mono text-[11px]"
                    >
                      <span className="text-fg-subtle">R</span>
                      <input
                        type="number"
                        min={0}
                        max={48}
                        value={
                          selectedElement.cornerRadiusOverride !== undefined
                            ? selectedElement.cornerRadiusOverride
                            : activeSlide.dna.cornerRadius
                        }
                        onChange={(e) =>
                          handlePatchElement(selectedElement.id, {
                            cornerRadiusOverride: clamp(Number(e.target.value) || 0, 0, 48),
                          })
                        }
                        className="w-8 bg-transparent text-fg outline-none tabular-nums"
                      />
                    </label>
                  </div>
                  )}

                  {/* Right: Box Mode (Shape | Photo | Palette) + Palette/Table/Gradient/Fill + Arrange + Dup/Del */}
                  <div className="flex items-center gap-1 flex-wrap shrink-0">
                    {/* Box Mode: Shape | Photo Frame | Color Palette */}
                    {selectedElement.role !== 'custom-svg' &&
                      selectedElement.role !== 'free-icon' &&
                      (() => {
                        const isPaletteMode = selectedElement.boxMode === 'color-palette';
                        const isPhotoMode =
                          !isPaletteMode &&
                          (selectedElement.boxMode === 'photo-frame' ||
                            (selectedElement.boxMode !== 'shape' &&
                              selectedElement.role === 'media-placeholder'));
                        const activePaletteBox =
                          selectedElement.paletteBox ||
                          createDefaultPaletteBoxConfig(activeSlide.dna.palette);
                        return (
                          <div className="flex items-center gap-1 mr-1 flex-wrap">
                            <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handlePatchElement(selectedElement.id, { boxMode: 'shape' })
                                }
                                title="Use box as editable text/shape container"
                                className={`h-6 px-2 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                                  !isPhotoMode && !isPaletteMode
                                    ? 'bg-surface text-fg shadow-xs'
                                    : 'text-fg-muted hover:text-fg'
                                }`}
                              >
                                <Square className="w-3 h-3" />
                                <span>Shape</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handlePatchElement(selectedElement.id, { boxMode: 'photo-frame' });
                                  showToast('Box switched to Photo Frame — drag & drop an image onto it');
                                }}
                                title="Convert box into drag-and-drop Photo Frame"
                                className={`h-6 px-2 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                                  isPhotoMode
                                    ? 'bg-select text-select-fg shadow-xs'
                                    : 'text-fg-muted hover:text-fg'
                                }`}
                              >
                                <ImageIcon className="w-3 h-3" />
                                <span>Photo</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handlePatchElement(selectedElement.id, {
                                    boxMode: 'color-palette',
                                    paletteBox:
                                      selectedElement.paletteBox ||
                                      createDefaultPaletteBoxConfig(activeSlide.dna.palette),
                                  });
                                  showToast(
                                    'Switched to Color Palette Mode — auto HEX, RGB & CMYK swatches'
                                  );
                                }}
                                title="Convert box into customizable Brand Color Palette (auto HEX/RGB/CMYK)"
                                className={`h-6 px-2 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                                  isPaletteMode
                                    ? 'bg-inverse text-inverse-fg shadow-xs'
                                    : 'text-fg-muted hover:text-fg'
                                }`}
                              >
                                <Palette className="w-3 h-3" />
                                <span>Palette</span>
                              </button>
                            </div>

                            {/* INLINE BRAND COLOR PALETTE CUSTOMIZER */}
                            {isPaletteMode && (
                              <div className="flex items-center gap-1 flex-wrap pl-1 border-l border-border">
                                <select
                                  value={activePaletteBox.layout}
                                  onChange={(e) =>
                                    handlePatchElement(selectedElement.id, {
                                      paletteBox: {
                                        ...activePaletteBox,
                                        layout: e.target.value as ColorPaletteLayoutStyle,
                                      },
                                    })
                                  }
                                  title="Color Palette Shape / Layout"
                                  className="h-7 px-1.5 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                                >
                                  <option value="columns">Columns</option>
                                  <option value="rows">Rows</option>
                                  <option value="grid">Grid</option>
                                  <option value="circles">Circles</option>
                                  <option value="pills">Pills</option>
                                  <option value="hero-accent">Hero + Strip</option>
                                </select>

                                <select
                                  value=""
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (!v) return;
                                    if (v === '__deck__') {
                                      handlePatchElement(selectedElement.id, {
                                        paletteBox: {
                                          ...activePaletteBox,
                                          colors: createDefaultPaletteBoxConfig(
                                            activeSlide.dna.palette
                                          ).colors,
                                        },
                                      });
                                      return;
                                    }
                                    const preset = CURATED_PALETTE_BOX_PRESETS.find(
                                      (p) => p.name === v
                                    );
                                    if (preset) {
                                      handlePatchElement(selectedElement.id, {
                                        paletteBox: {
                                          ...activePaletteBox,
                                          colors: [...preset.colors],
                                        },
                                      });
                                    }
                                  }}
                                  title="Load Palette Preset"
                                  className="h-7 px-1.5 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                                >
                                  <option value="">Presets…</option>
                                  <option value="__deck__">Sync Deck Palette</option>
                                  {CURATED_PALETTE_BOX_PRESETS.map((p) => (
                                    <option key={p.name} value={p.name}>
                                      {p.name}
                                    </option>
                                  ))}
                                </select>

                                {/* Editable Swatch Color Pickers */}
                                <div className="flex items-center gap-0.5">
                                  {activePaletteBox.colors.map((hex, sIdx) => (
                                    <label
                                      key={sIdx}
                                      title={`Swatch ${sIdx + 1}: ${hex} (click to pick color)`}
                                      className="h-6 w-6 rounded border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden"
                                    >
                                      <input
                                        type="color"
                                        value={/^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : '#1883FF'}
                                        onChange={(e) => {
                                          const next = [...activePaletteBox.colors];
                                          next[sIdx] = e.target.value.toUpperCase();
                                          handlePatchElement(selectedElement.id, {
                                            paletteBox: { ...activePaletteBox, colors: next },
                                          });
                                        }}
                                        className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                                      />
                                    </label>
                                  ))}
                                  {activePaletteBox.colors.length < 8 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePatchElement(selectedElement.id, {
                                          paletteBox: {
                                            ...activePaletteBox,
                                            colors: [
                                              ...activePaletteBox.colors,
                                              activeSlide.dna.palette.accent,
                                            ],
                                          },
                                        })
                                      }
                                      title="Add swatch color"
                                      className="h-6 w-6 rounded border border-dashed border-border-strong text-fg-muted hover:text-fg text-[12px] font-bold flex items-center justify-center"
                                    >
                                      +
                                    </button>
                                  )}
                                  {activePaletteBox.colors.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePatchElement(selectedElement.id, {
                                          paletteBox: {
                                            ...activePaletteBox,
                                            colors: activePaletteBox.colors.slice(0, -1),
                                          },
                                        })
                                      }
                                      title="Remove last swatch"
                                      className="h-6 w-5 rounded bg-subtle text-fg-muted hover:text-danger text-[11px] flex items-center justify-center"
                                    >
                                      −
                                    </button>
                                  )}
                                </div>

                                {/* HEX / RGB / CMYK Auto-Code Toggles */}
                                <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5 text-[10px] font-studio-mono">
                                  {(
                                    [
                                      { key: 'showHex', label: 'HEX' },
                                      { key: 'showRgb', label: 'RGB' },
                                      { key: 'showCmyk', label: 'CMYK' },
                                    ] as const
                                  ).map((codeOpt) => {
                                    const on = activePaletteBox[codeOpt.key];
                                    return (
                                      <button
                                        key={codeOpt.key}
                                        type="button"
                                        onClick={() =>
                                          handlePatchElement(selectedElement.id, {
                                            paletteBox: {
                                              ...activePaletteBox,
                                              [codeOpt.key]: !on,
                                            },
                                          })
                                        }
                                        className={`h-6 px-1.5 rounded transition-colors ${
                                          on
                                            ? 'bg-surface text-fg font-semibold shadow-xs'
                                            : 'text-fg-subtle hover:text-fg'
                                        }`}
                                      >
                                        {codeOpt.label}
                                      </button>
                                    );
                                  })}
                                </div>

                                <label
                                  title="Swatch Gap (px)"
                                  className="flex items-center gap-0.5 px-1.5 h-7 rounded bg-subtle border border-border font-studio-mono text-[10.5px]"
                                >
                                  <span className="text-fg-subtle">Gap</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={32}
                                    step={4}
                                    value={activePaletteBox.swatchGap ?? 0}
                                    onChange={(e) =>
                                      handlePatchElement(selectedElement.id, {
                                        paletteBox: {
                                          ...activePaletteBox,
                                          swatchGap: clamp(Number(e.target.value) || 0, 0, 32),
                                        },
                                      })
                                    }
                                    className="w-7 bg-transparent text-fg outline-none tabular-nums"
                                  />
                                </label>
                              </div>
                            )}

                            {isPhotoMode && (
                              <>
                                <label className="h-7 px-2 rounded bg-select-soft text-select-text text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:opacity-90">
                                  <ImageIcon className="w-3 h-3" />
                                  <span>
                                    {selectedElement.content.customImageDataUrl ? 'Replace' : 'Upload'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      const reader = new FileReader();
                                      reader.onload = () => {
                                        if (typeof reader.result === 'string') {
                                          handleUpdateElementContent(selectedElement.id, {
                                            customImageDataUrl: reader.result,
                                            originalImageDataUrl: reader.result,
                                            bgRemoved: false,
                                            mediaLabel: file.name,
                                          });
                                          showToast(`Placed photo "${file.name}"`);
                                        }
                                      };
                                      reader.readAsDataURL(file);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>

                                {selectedElement.content.customImageDataUrl && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isRemovingBg}
                                      onClick={() =>
                                        handleRunRemoveBg(
                                          selectedElement.id,
                                          selectedElement.content.bgRemoveTolerance || 34
                                        )
                                      }
                                      title="Auto Remove Background (client-side transparent PNG cutout)"
                                      className={`h-7 px-2 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                                        selectedElement.content.bgRemoved
                                          ? 'bg-emerald-600 text-white hover:opacity-90'
                                          : 'bg-subtle border border-border text-fg hover:bg-muted'
                                      } disabled:opacity-50`}
                                    >
                                      <Wand2 className="w-3 h-3" />
                                      <span>{isRemovingBg ? 'Cutting...' : 'Remove BG'}</span>
                                    </button>

                                    {selectedElement.content.bgRemoved && (
                                      <>
                                        <select
                                          value={selectedElement.content.bgRemoveTolerance || 34}
                                          onChange={(e) =>
                                            handleRunRemoveBg(
                                              selectedElement.id,
                                              Number(e.target.value)
                                            )
                                          }
                                          title="Background Cutout Sensitivity"
                                          className="h-7 px-1 rounded bg-subtle border border-border text-[10.5px] text-fg outline-none"
                                        >
                                          <option value={22}>Soft</option>
                                          <option value={34}>Med</option>
                                          <option value={48}>Strong</option>
                                          <option value={64}>Max</option>
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() => handleRestoreBg(selectedElement.id)}
                                          title="Restore original photo background"
                                          className="h-7 w-7 flex items-center justify-center rounded bg-subtle border border-border text-fg-muted hover:text-fg"
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                        </button>
                                      </>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePatchElement(selectedElement.id, {
                                          photoFit:
                                            selectedElement.photoFit === 'contain'
                                              ? 'cover'
                                              : 'contain',
                                        })
                                      }
                                      title="Toggle Cover / Fit framing"
                                      className="h-7 px-2 rounded bg-subtle border border-border text-[11px] font-medium text-fg-muted hover:text-fg"
                                    >
                                      {selectedElement.photoFit === 'contain' ? 'Fit' : 'Cover'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateElementContent(selectedElement.id, {
                                          customImageDataUrl: undefined,
                                          originalImageDataUrl: undefined,
                                          bgRemoved: false,
                                        })
                                      }
                                      title="Clear uploaded photo"
                                      className="h-7 px-1.5 rounded bg-subtle text-fg-muted hover:text-danger text-[11px]"
                                    >
                                      Clear
                                    </button>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })()}

                    {/* INLINE TABLE CUSTOMIZER when comparison-table is selected */}
                    {selectedElement.role === 'comparison-table' &&
                      selectedElement.boxMode !== 'photo-frame' &&
                      selectedElement.boxMode !== 'color-palette' &&
                      (() => {
                        const ts: TableStyleConfig = {
                          headerVariant: 'tinted',
                          striped: true,
                          bordered: true,
                          ...(selectedElement.tableStyle || {}),
                        };
                        return (
                          <div className="flex items-center gap-1 pr-1.5 mr-1 border-r border-border flex-wrap">
                            <span className="text-[10.5px] font-semibold text-fg-subtle flex items-center gap-1">
                              <Table2 className="w-3 h-3" />
                              Table
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateTableStructure(selectedElement.id, 'add-row')}
                              className="h-7 px-1.5 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg hover:bg-muted"
                            >
                              +Row
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateTableStructure(selectedElement.id, 'del-row')}
                              className="h-7 px-1.5 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg-muted hover:text-danger"
                            >
                              −Row
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateTableStructure(selectedElement.id, 'add-col')}
                              className="h-7 px-1.5 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg hover:bg-muted"
                            >
                              +Col
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateTableStructure(selectedElement.id, 'del-col')}
                              className="h-7 px-1.5 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg-muted hover:text-danger"
                            >
                              −Col
                            </button>
                            <select
                              value={ts.headerVariant}
                              onChange={(e) =>
                                handlePatchElement(selectedElement.id, {
                                  tableStyle: {
                                    ...ts,
                                    headerVariant: e.target.value as TableStyleConfig['headerVariant'],
                                  },
                                })
                              }
                              title="Table Header Style"
                              className="h-7 px-1.5 rounded bg-subtle border border-border text-[10.5px] text-fg outline-none"
                            >
                              <option value="minimal">Hdr: Minimal</option>
                              <option value="tinted">Hdr: Tinted</option>
                              <option value="accent">Hdr: Accent</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                handlePatchElement(selectedElement.id, {
                                  tableStyle: { ...ts, striped: !ts.striped },
                                })
                              }
                              className={`h-7 px-1.5 rounded border text-[10.5px] font-medium ${
                                ts.striped
                                  ? 'bg-inverse text-inverse-fg border-inverse'
                                  : 'bg-subtle border-border text-fg-muted'
                              }`}
                            >
                              Stripes
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handlePatchElement(selectedElement.id, {
                                  tableStyle: { ...ts, bordered: !ts.bordered },
                                })
                              }
                              className={`h-7 px-1.5 rounded border text-[10.5px] font-medium ${
                                ts.bordered
                                  ? 'bg-inverse text-inverse-fg border-inverse'
                                  : 'bg-subtle border-border text-fg-muted'
                              }`}
                            >
                              Borders
                            </button>
                          </div>
                        );
                      })()}

                    {/* Free Icon Picker + Color when a free-icon is selected */}
                    {selectedElement.role === 'free-icon' && (
                      <div className="flex items-center gap-1 mr-1">
                        <select
                          value={selectedElement.content.freeIconId || 'sparkle'}
                          onChange={(e) =>
                            handleUpdateElementContent(selectedElement.id, {
                              freeIconId: e.target.value,
                            })
                          }
                          title="Choose Icon"
                          className="h-7 px-1.5 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                        >
                          {FREE_ICON_CATALOG.map((ic) => (
                            <option key={ic.id} value={ic.id}>
                              {ic.label}
                            </option>
                          ))}
                        </select>
                        <label
                          title="Icon Color"
                          className="h-7 px-1.5 rounded bg-subtle border border-border flex items-center gap-1 cursor-pointer"
                        >
                          <input
                            type="color"
                            value={selectedElement.textColorOverride || activeSlide.dna.palette.accent}
                            onChange={(e) =>
                              handlePatchElement(selectedElement.id, {
                                textColorOverride: e.target.value.toUpperCase(),
                              })
                            }
                            className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
                          />
                        </label>
                      </div>
                    )}

                    {/* Custom Uploaded SVG Vector Color Swatches (Editable <= 5 colors; Locked >= 6 colors) */}
                    {selectedElement.role === 'custom-svg' &&
                      selectedElement.content.customSvgVector &&
                      (() => {
                        const svgAsset = selectedElement.content.customSvgVector;
                        const hasCustomEdits =
                          svgAsset.colorEditable &&
                          svgAsset.detectedColors.some(
                            (orig) =>
                              (svgAsset.colorMap[orig] || orig).toUpperCase() !== orig.toUpperCase()
                          );
                        return (
                          <div className="flex items-center gap-1.5 pr-1.5 mr-1 border-r border-border">
                            {svgAsset.colorEditable ? (
                              <>
                                <span className="text-[10.5px] font-semibold text-fg-subtle whitespace-nowrap">
                                  SVG Colors ({svgAsset.totalColorCount})
                                </span>
                                <div className="flex items-center gap-1">
                                  {svgAsset.detectedColors.map((origHex, idx) => {
                                    const activeHex = svgAsset.colorMap[origHex] || origHex;
                                    return (
                                      <label
                                        key={`${origHex}-${idx}`}
                                        title={`Color ${idx + 1}: ${activeHex} (original ${origHex})`}
                                        className="h-6 w-6 rounded-md border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden hover:border-border-strong transition-colors"
                                      >
                                        <input
                                          type="color"
                                          value={activeHex}
                                          onChange={(e) =>
                                            handleUpdateSvgVectorColor(
                                              selectedElement.id,
                                              origHex,
                                              e.target.value
                                            )
                                          }
                                          className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                                        />
                                      </label>
                                    );
                                  })}
                                </div>
                                {hasCustomEdits && (
                                  <button
                                    type="button"
                                    onClick={() => handleResetSvgVectorColors(selectedElement.id)}
                                    title="Restore original SVG colors"
                                    className="h-7 px-1.5 rounded bg-subtle text-fg-muted hover:text-fg text-[10.5px] flex items-center gap-1"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Reset</span>
                                  </button>
                                )}
                              </>
                            ) : (
                              <span
                                title={`This SVG contains ${svgAsset.totalColorCount} unique colors. Only SVG vectors with up to ${MAX_EDITABLE_SVG_COLORS} colors can be recolored.`}
                                className="h-7 px-2 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg-subtle flex items-center gap-1 whitespace-nowrap"
                              >
                                <Lock className="w-3 h-3 shrink-0" />
                                <span>
                                  {svgAsset.totalColorCount} colors · Locked (max {MAX_EDITABLE_SVG_COLORS})
                                </span>
                              </span>
                            )}
                            <label
                              title="Replace with another SVG file"
                              className="h-7 px-2 rounded bg-subtle border border-border text-[11px] font-medium text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <FileCode2 className="w-3 h-3" />
                              <span>Replace SVG</span>
                              <input
                                type="file"
                                accept=".svg,image/svg+xml"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  handleUploadSvgFile(file, selectedElement.id);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        );
                      })()}

                    {/* Universal Asset Crop & Auto-Trim Controls (Double-click shortcut also opens Crop Mode) */}
                    {isCroppableElement(selectedElement) && (() => {
                      const isCroppingThis = croppingElementId === selectedElement.id;
                      const canAutoTrim =
                        (selectedElement.role === 'custom-svg' &&
                          Boolean(selectedElement.content.customSvgVector)) ||
                        Boolean(selectedElement.content.customImageDataUrl);
                      const hasCropOrTrim =
                        hasActiveCrop(selectedElement.crop) ||
                        Boolean(selectedElement.content.customSvgVector?.originalViewBox);
                      return (
                        <div className="flex items-center gap-1 pr-1.5 mr-1 border-r border-border">
                          <button
                            type="button"
                            onClick={() =>
                              setCroppingElementId(isCroppingThis ? null : selectedElement.id)
                            }
                            title="Crop asset (Shortcut: double-click asset on canvas)"
                            className={`h-7 px-2 rounded text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                              isCroppingThis
                                ? 'bg-select text-white shadow-xs'
                                : hasActiveCrop(selectedElement.crop)
                                ? 'bg-select-soft text-select-text border border-select/30'
                                : 'bg-subtle border border-border text-fg-muted hover:text-fg hover:bg-muted'
                            }`}
                          >
                            <Crop className="w-3 h-3" />
                            <span>{isCroppingThis ? 'Done Crop' : 'Crop'}</span>
                          </button>
                          {canAutoTrim && (
                            <button
                              type="button"
                              disabled={isTrimmingAsset}
                              onClick={() => handleAutoTrimElement(selectedElement.id)}
                              title="Automatically trim empty frame/margin around SVG or PNG"
                              className="h-7 px-2 rounded bg-subtle border border-border text-[11px] font-medium text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 transition-colors whitespace-nowrap disabled:opacity-50"
                            >
                              <Scissors className="w-3 h-3" />
                              <span>{isTrimmingAsset ? 'Trimming…' : 'Trim Margin'}</span>
                            </button>
                          )}
                          {hasCropOrTrim && (
                            <button
                              type="button"
                              onClick={() => handleResetElementCrop(selectedElement.id)}
                              title="Reset crop and restored un-trimmed asset"
                              className="h-7 px-1.5 rounded bg-subtle text-fg-muted hover:text-fg text-[10.5px]"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {selectedElement.role === 'chart-bars' &&
                      selectedElement.boxMode !== 'photo-frame' && (
                        <button
                          type="button"
                          onClick={() => setActiveRailTab('charts')}
                          className="h-7 px-2 rounded bg-select-soft text-select-text text-[11px] font-semibold flex items-center gap-1 mr-1"
                        >
                          <BarChart3 className="w-3 h-3" />
                          <span>Chart Data</span>
                        </button>
                      )}

                    {/* Palette Fill Presets */}
                    {(
                      [
                        { value: 'surface', label: 'Surface' },
                        { value: 'surfaceAlt', label: 'Alt' },
                        { value: 'accent', label: 'Accent' },
                        { value: 'accentSoft', label: 'Tint' },
                        { value: 'none', label: 'None' },
                      ] as { value: ElementFillType; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleUpdateElementFill(selectedElement.id, opt.value)}
                        className={`h-7 px-2 text-[11px] font-medium rounded transition-colors ${
                          !selectedElement.customBgHex && selectedElement.fillType === opt.value
                            ? 'bg-inverse text-inverse-fg'
                            : 'bg-subtle text-fg-muted hover:bg-muted hover:text-fg'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}

                    {/* Custom Box Color Picker (Auto-syncs #HEX inside box!) */}
                    {(() => {
                      const activeBoxHex =
                        selectedElement.customBgHex ||
                        resolveElementSurfaceHex(
                          selectedElement.fillType,
                          activeSlide.dna.palette
                        ).hex;
                      return (
                        <div className="flex items-center gap-1 ml-0.5">
                          <label
                            title="Custom Box Color (auto-updates #HEX code inside box)"
                            className={`h-7 px-1.5 rounded border flex items-center gap-1 cursor-pointer transition-colors ${
                              selectedElement.customBgHex
                                ? 'bg-select-soft border-select text-select-text'
                                : 'bg-subtle border-border text-fg-muted hover:text-fg'
                            }`}
                          >
                            <input
                              type="color"
                              value={/^#[0-9A-Fa-f]{6}$/.test(activeBoxHex) ? activeBoxHex : '#F3F0F0'}
                              onFocus={() => pushHistory()}
                              onChange={(e) =>
                                handleUpdateElementCustomColor(selectedElement.id, e.target.value)
                              }
                              className="w-4 h-4 rounded-sm border-0 bg-transparent cursor-pointer p-0"
                            />
                            <span className="font-studio-mono text-[10.5px] hidden xl:inline">
                              {activeBoxHex.toUpperCase()}
                            </span>
                          </label>
                          {selectedElement.customBgHex && (
                            <button
                              type="button"
                              onClick={() =>
                                handlePatchElement(selectedElement.id, { customBgHex: undefined })
                              }
                              title="Reset custom box color to palette"
                              className="h-7 px-1.5 rounded bg-subtle text-[10.5px] text-fg-muted hover:text-fg"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {/* GRADIENT FILL CUSTOMIZER (Linear · Radial · Mesh) */}
                    {selectedElement.role !== 'custom-svg' &&
                      selectedElement.role !== 'free-icon' &&
                      selectedElement.boxMode !== 'color-palette' &&
                      (() => {
                        const grad = selectedElement.gradient;
                        return (
                          <div className="flex items-center gap-1 pl-1 ml-0.5 border-l border-border">
                            <select
                              value={grad ? grad.kind : 'solid'}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === 'solid') {
                                  handlePatchElement(selectedElement.id, { gradient: undefined });
                                  return;
                                }
                                const kind = val as GradientKind;
                                const base =
                                  grad || createDefaultGradient(activeSlide.dna.palette.accent);
                                const nextStops =
                                  kind === 'mesh' && base.stops.length < 4
                                    ? [
                                        base.stops[0] || { color: activeSlide.dna.palette.accent, pos: 0 },
                                        base.stops[1] || { color: '#6366F1', pos: 33 },
                                        { color: '#EC4899', pos: 66 },
                                        { color: '#F59E0B', pos: 100 },
                                      ]
                                    : base.stops;
                                handlePatchElement(selectedElement.id, {
                                  fillType:
                                    selectedElement.fillType === 'none'
                                      ? 'surface'
                                      : selectedElement.fillType,
                                  gradient: { ...base, kind, stops: nextStops },
                                });
                              }}
                              title="Fill Type: Solid, Linear, Radial, or Mesh Gradient"
                              className={`h-7 px-1.5 rounded border text-[11px] outline-none ${
                                grad
                                  ? 'bg-select-soft border-select text-select-text font-medium'
                                  : 'bg-subtle border-border text-fg'
                              }`}
                            >
                              <option value="solid">Solid</option>
                              <option value="linear">Linear</option>
                              <option value="radial">Radial</option>
                              <option value="mesh">Mesh</option>
                            </select>

                            {grad && (
                              <>
                                {grad.stops.map((st, stIdx) => (
                                  <label
                                    key={stIdx}
                                    title={`Gradient Stop ${stIdx + 1}: ${st.color}`}
                                    className="h-6 w-6 rounded border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden"
                                  >
                                    <input
                                      type="color"
                                      value={/^#[0-9A-Fa-f]{6}$/.test(st.color) ? st.color : '#2563EB'}
                                      onChange={(e) => {
                                        const nextStops = grad.stops.map((s, i) =>
                                          i === stIdx
                                            ? { ...s, color: e.target.value.toUpperCase() }
                                            : s
                                        );
                                        handlePatchElement(selectedElement.id, {
                                          gradient: { ...grad, stops: nextStops },
                                        });
                                      }}
                                      className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                                    />
                                  </label>
                                ))}

                                {grad.kind === 'linear' && (
                                  <label
                                    title="Linear Gradient Angle (deg)"
                                    className="flex items-center gap-0.5 px-1 h-7 rounded bg-subtle border border-border font-studio-mono text-[10.5px]"
                                  >
                                    <input
                                      type="number"
                                      min={0}
                                      max={360}
                                      step={15}
                                      value={grad.angle}
                                      onChange={(e) =>
                                        handlePatchElement(selectedElement.id, {
                                          gradient: {
                                            ...grad,
                                            angle: ((Number(e.target.value) || 0) + 360) % 360,
                                          },
                                        })
                                      }
                                      className="w-8 bg-transparent text-fg outline-none tabular-nums"
                                    />
                                    <span className="text-fg-subtle">°</span>
                                  </label>
                                )}

                                <select
                                  value=""
                                  onChange={(e) => {
                                    const preset = GRADIENT_PRESETS.find(
                                      (p) => p.id === e.target.value
                                    );
                                    if (preset) {
                                      handlePatchElement(selectedElement.id, {
                                        gradient: structuredClone(preset.config) as GradientFillConfig,
                                      });
                                    }
                                  }}
                                  title="Quick Gradient Presets"
                                  className="h-7 px-1 rounded bg-subtle border border-border text-[10.5px] text-fg outline-none"
                                >
                                  <option value="">★</option>
                                  {GRADIENT_PRESETS.map((gp) => (
                                    <option key={gp.id} value={gp.id}>
                                      {gp.label}
                                    </option>
                                  ))}
                                </select>
                              </>
                            )}
                          </div>
                        );
                      })()}

                    {/* Show / Hide #HEX Badge Toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        handlePatchElement(selectedElement.id, {
                          hideHexBadge: !selectedElement.hideHexBadge,
                        })
                      }
                      title={
                        selectedElement.hideHexBadge
                          ? 'Show #HEX code in this box'
                          : 'Hide / Remove #HEX code from this box'
                      }
                      className={`h-7 px-2 rounded border text-[11px] font-medium flex items-center gap-1 transition-colors ${
                        selectedElement.hideHexBadge
                          ? 'bg-subtle border-border text-fg-subtle line-through'
                          : 'bg-subtle border-border text-fg hover:bg-muted'
                      }`}
                    >
                      <Hash className="w-3 h-3" />
                      <span>HEX</span>
                    </button>

                    <div className="h-4 w-px bg-border mx-0.5" />

                    {/* Split / Cut Selected Box ONLY (without affecting neighbors!) */}
                    <button
                      type="button"
                      onClick={() => handleSplitElement(selectedElement.id, 'horizontal')}
                      title="Split Box Top / Bottom (other boxes stay untouched)"
                      className="h-7 px-1.5 rounded bg-subtle border border-border text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 text-[11px]"
                    >
                      <Rows2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSplitElement(selectedElement.id, 'vertical')}
                      title="Split Box Left / Right (other boxes stay untouched)"
                      className="h-7 px-1.5 rounded bg-subtle border border-border text-fg-muted hover:text-fg hover:bg-muted flex items-center gap-1 text-[11px]"
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Full Arrange: Front · Fwd · Bwd · Back */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('front', [selectedElement.id])}
                        title="Bring to Front"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowUpToLine className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('forward', [selectedElement.id])}
                        title="Bring Forward"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('backward', [selectedElement.id])}
                        title="Send Backward"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArrangeElements('back', [selectedElement.id])}
                        title="Send to Back"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Quick Align to Canvas Center H / Center V */}
                    <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                      <button
                        type="button"
                        onClick={() => handleAlignElements('center-h', [selectedElement.id])}
                        title="Center Horizontally on Canvas"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignCenterVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAlignElements('center-v', [selectedElement.id])}
                        title="Center Vertically on Canvas"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface"
                      >
                        <AlignCenterHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {selectedElement.groupId && (
                      <button
                        type="button"
                        onClick={handleUngroupSelected}
                        title="Ungroup"
                        className="h-7 px-1.5 rounded bg-subtle border border-border text-fg-muted hover:text-fg text-[10.5px] flex items-center gap-1"
                      >
                        <Ungroup className="w-3 h-3" />
                      </button>
                    )}

                    <div className="h-4 w-px bg-border mx-0.5" />

                    <button
                      type="button"
                      onClick={() => handleDuplicateElement(selectedElement.id)}
                      title="Duplicate Element (Cmd/Ctrl+D)"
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
                      onClick={() => setSelectedElementId(null)}
                      title="Done editing element"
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
                      handlePatchElement(selectedElement.id, {
                        boxMode: 'color-palette',
                        paletteBox:
                          selectedElement.paletteBox ||
                          createDefaultPaletteBoxConfig(activeSlide.dna.palette),
                      });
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
