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
} from 'lucide-react';
import {
  AestheticStyle,
  BentoHeaderPlacement,
  CanvasMode,
  ContextSpec,
  ElementContent,
  ElementFillType,
  FocalPreference,
  GeneratedSlide,
  LayoutElement,
  LayoutLocks,
  LayoutStructure,
  ProportionSystem,
  SlideArchetype,
  TextCaseMode,
  VisualDNA,
} from './types/layout';
import { createDefaultContextSpec } from './engine/contentBank';
import {
  getAutoPaletteCount,
  resolvePalette,
  WORLD_STYLE_PRESETS,
} from './engine/colorEngine';
import {
  CURATED_FONT_PAIRINGS,
  loadGoogleFont,
} from './engine/typographyEngine';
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
import { CANVAS_H, CANVAS_W, clamp } from './engine/mathUtils';
import { solveNumericGeometryEdit } from './engine/autoLayoutSolver';
import { SlideCanvas } from './components/SlideCanvas';
import { ControlPanel } from './components/ControlPanel';
import { DeckFilmstrip } from './components/DeckFilmstrip';
import { ExploreWall } from './components/ExploreWall';
import { PatternLibrary } from './components/PatternLibrary';
import { AiDeckCompiler } from './components/AiDeckCompiler';
import { LivePresentation } from './components/LivePresentation';

const STORAGE_KEY = 'modula_studio_deck_v1';
const APPEARANCE_KEY = 'modula_ui_appearance_v1';

type WorkspaceTab = 'library' | 'studio' | 'compiler';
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
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'exporting' | 'done'>('idle');
  const [exportToast, setExportToast] = useState<string | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const elementFontChoices = useMemo(() => {
    const names = new Set<string>();
    CURATED_FONT_PAIRINGS.forEach((p) => {
      names.add(p.heading);
      names.add(p.body);
    });
    return Array.from(names).sort();
  }, []);

  const activeSlide = useMemo(
    () => slides.find((s) => s.id === activeSlideId) || slides[0],
    [slides, activeSlideId]
  );

  const selectedElement = useMemo(
    () => activeSlide.elements.find((e) => e.id === selectedElementId) || null,
    [activeSlide, selectedElementId]
  );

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

  // Preload active slide fonts
  useEffect(() => {
    loadGoogleFont(activeSlide.dna.headingFont);
    loadGoogleFont(activeSlide.dna.bodyFont);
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
          loadGoogleFont(pairing.heading);
          loadGoogleFont(pairing.body);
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

      setSlides((prev) =>
        prev.map((s) => {
          if (s.id === activeSlide.id) return regenerated;
          if (!activeSlide.overrideDNA && !s.overrideDNA && mutateUnlocked) {
            return { ...s, dna: structuredClone(nextDNA) };
          }
          return s;
        })
      );
      if (!activeSlide.overrideDNA && mutateUnlocked) {
        setDeckDNA(nextDNA);
      }
      setRecentSignatures((prev) => [...prev.slice(-20), regenerated.signature]);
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
        loadGoogleFont(recipe.headingFont);
        loadGoogleFont(recipe.bodyFont);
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
              el.id === elementId ? { ...el, fillType } : el
            ),
          };
        })
      );
    },
    [activeSlide.id, pushHistory]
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
      if (patch.headingFontOverride) loadGoogleFont(patch.headingFontOverride);
      if (patch.bodyFontOverride) loadGoogleFont(patch.bodyFontOverride);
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
          const solved = solveNumericGeometryEdit(s.elements, elementId, field, nextValue, {
            fixAutoLayout,
            gutter: s.dna.gutter,
            margin: s.dna.margin,
            snap: 1,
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
      const copy: LayoutElement = {
        ...structuredClone(target),
        id: `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: Math.round(clamp(target.x + 32, 0, CANVAS_W - target.w)),
        y: Math.round(clamp(target.y + 32, 0, CANVAS_H - target.h)),
      };
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id ? { ...s, elements: [...s.elements, copy] } : s
        )
      );
      setSelectedElementId(copy.id);
    },
    [activeSlide.elements, activeSlide.id, pushHistory]
  );

  const handleDeleteElement = useCallback(
    (elementId: string) => {
      if (activeSlide.elements.length <= 1) return;
      pushHistory();
      setSlides((prev) =>
        prev.map((s) =>
          s.id === activeSlide.id
            ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
            : s
        )
      );
      setSelectedElementId(null);
    },
    [activeSlide.elements.length, activeSlide.id, pushHistory]
  );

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
        loadGoogleFont(targetDNA.headingFont);
        loadGoogleFont(targetDNA.bodyFont);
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
        loadGoogleFont(targetDNA.headingFont);
        loadGoogleFont(targetDNA.bodyFont);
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

      if (
        workspaceTab === 'studio' &&
        viewMode === 'canvas' &&
        selectedElementId &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'd'
      ) {
        e.preventDefault();
        handleDuplicateElement(selectedElementId);
        return;
      }

      if (
        workspaceTab === 'studio' &&
        viewMode === 'canvas' &&
        selectedElementId &&
        (e.key === 'Delete' || e.key === 'Backspace')
      ) {
        e.preventDefault();
        handleDeleteElement(selectedElementId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDeleteElement,
    handleDuplicateElement,
    handleRedo,
    handleUndo,
    isPresenting,
    regenerateActiveSlide,
    refreshExploreWall,
    selectedElementId,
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

        {/* Zone 2: Clean single-line 3-workspace navigation */}
        <nav className="flex items-center gap-7 text-[13.5px] font-medium">
          {(
            [
              { id: 'library', label: 'Pattern Library' },
              { id: 'studio', label: 'Studio Canvas' },
              { id: 'compiler', label: 'AI Compiler' },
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

      {/* WORKSPACE 2: STUDIO CANVAS + EXPLORE WALL + DECK FILMSTRIP */}
      {workspaceTab === 'studio' && (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <ControlPanel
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
          />

          <main className="flex-1 flex flex-col min-w-0 min-h-0">
            {/* STUDIO CANVAS TOOLBAR */}
            <div className="h-12 shrink-0 bg-bg border-b border-border px-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (viewMode === 'explore') {
                      refreshExploreWall();
                    } else {
                      regenerateActiveSlide(undefined, false);
                    }
                  }}
                  className="h-8 px-3.5 bg-select hover:opacity-90 text-white text-[12.5px] font-medium rounded-md flex items-center gap-1.5 transition-opacity whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{viewMode === 'explore' ? 'Generate 9 Layouts' : 'Generate Layout'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => regenerateActiveSlide(undefined, true)}
                  title="Regenerate geometry plus any unlocked attributes (Colors, Fonts, Visual DNA)"
                  className="h-8 px-3 bg-subtle hover:bg-muted text-fg text-[12.5px] font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Explore Unlocked</span>
                </button>

                <div className="h-5 w-px bg-border mx-1" />

                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl+Z)"
                  className="h-8 w-8 flex items-center justify-center rounded-md text-fg-muted hover:text-fg hover:bg-subtle disabled:opacity-35 transition-colors"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl+Shift+Z)"
                  className="h-8 w-8 flex items-center justify-center rounded-md text-fg-muted hover:text-fg hover:bg-subtle disabled:opacity-35 transition-colors"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
              </div>

              {/* View Mode Switcher + Quick Locks + Design X-Ray */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-border">
                  <button
                    type="button"
                    onClick={() => setViewMode('canvas')}
                    className={`h-7 px-2.5 text-[12px] font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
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
                    className={`h-7 px-2.5 text-[12px] font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      viewMode === 'explore'
                        ? 'bg-inverse text-inverse-fg shadow-xs'
                        : 'text-fg-muted hover:text-fg'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Explore Wall</span>
                  </button>
                </div>

                <div className="hidden xl:flex items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-border">
                  {(
                    [
                      { key: 'colors', label: 'Colors' },
                      { key: 'fonts', label: 'Fonts' },
                      { key: 'dna', label: 'DNA' },
                    ] as { key: keyof LayoutLocks; label: string }[]
                  ).map((item) => {
                    const locked = locks[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setLocks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                        }
                        className={`h-7 px-2 text-[11.5px] font-medium rounded flex items-center gap-1 transition-colors whitespace-nowrap ${
                          locked
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-subtle hover:text-fg'
                        }`}
                      >
                        {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {viewMode === 'canvas' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleExport('copy-svg')}
                      title="Copy editable 1920×1080 SVG — Cmd/Ctrl+V straight into Figma or Figma Slides"
                      className="h-8 px-3 text-[12px] font-medium rounded-md flex items-center gap-1.5 border bg-surface border-border text-fg hover:border-fg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Figma SVG</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowXRay((v) => !v)}
                      className={`h-8 px-3 text-[12px] font-medium rounded-md flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                        showXRay
                          ? 'bg-select-soft border-select text-select-text'
                          : 'bg-surface border-border text-fg-muted hover:border-fg hover:text-fg'
                      }`}
                    >
                      <ScanLine className="w-3.5 h-3.5" />
                      <span>Design X-Ray</span>
                    </button>
                  </>
                )}
              </div>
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
              <div className="flex-1 min-h-0 flex flex-col px-6 py-4 gap-2.5 overflow-hidden">
                {/* Quiet Canvas Bar: Slide Title · Fix Auto Layout Checkbox · Pro Zoom Controls */}
                <div className="flex items-center justify-between gap-4 text-[12px] text-fg-muted shrink-0">
                  <div className="flex items-center gap-2 min-w-0 truncate">
                    <span className="font-studio-mono font-medium text-fg">
                      {String(activeSlideIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="font-medium text-fg truncate">{activeSlide.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{activeSlide.variantLabel}</span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {/* Color Specimen Dummy Copy Toggle */}
                    <label
                      title="Show live #HEX code (phase), Color Name (title), and Color Description (body) automatically on unedited boxes."
                      className="flex items-center gap-1.5 cursor-pointer select-none px-2 py-1 rounded-md border border-border bg-surface hover:border-border-strong transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={activeSlide.specimenMode !== false}
                        onChange={(e) => handleToggleSpecimenMode(e.target.checked)}
                        className="w-3.5 h-3.5 accent-select rounded cursor-pointer"
                      />
                      <span className="text-[11.5px] font-medium text-fg whitespace-nowrap">
                        Color Specimen
                      </span>
                    </label>

                    {/* Elastic Fix Auto Layout Checkbox */}
                    <label
                      title="When checked, resizing any shape automatically adjusts neighboring shapes to preserve exact gutter spacing. Dragging a card swaps slots cleanly."
                      className="flex items-center gap-1.5 cursor-pointer select-none px-2 py-1 rounded-md border border-border bg-surface hover:border-border-strong transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={fixAutoLayout}
                        onChange={(e) => setFixAutoLayout(e.target.checked)}
                        className="w-3.5 h-3.5 accent-select rounded cursor-pointer"
                      />
                      <span className="text-[11.5px] font-medium text-fg whitespace-nowrap">
                        Fix Auto Layout
                      </span>
                    </label>

                    {/* Pro Zoom Control Cluster */}
                    <div className="flex items-center gap-0.5 px-1 py-0.5 rounded-md border border-border bg-surface">
                      <button
                        type="button"
                        onClick={() =>
                          setZoom((z) => Number(clamp(z - 0.15, 0.35, 3.0).toFixed(2)))
                        }
                        title="Zoom Out (Cmd/Ctrl -)"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-subtle transition-colors"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoom(1)}
                        title="Reset to Fit (Cmd/Ctrl 0)"
                        className="h-6 px-1.5 font-studio-mono text-[11px] font-medium tabular-nums text-fg hover:bg-subtle rounded transition-colors whitespace-nowrap"
                      >
                        {Math.round(zoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setZoom((z) => Number(clamp(z + 0.15, 0.35, 3.0).toFixed(2)))
                        }
                        title="Zoom In (Cmd/Ctrl +)"
                        className="h-6 w-6 flex items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-subtle transition-colors"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      {Math.abs(zoom - 1) > 0.02 && (
                        <button
                          type="button"
                          onClick={() => setZoom(1)}
                          className="h-6 px-1.5 text-[10.5px] font-medium text-select-text bg-select-soft rounded ml-0.5 transition-colors whitespace-nowrap"
                        >
                          Fit
                        </button>
                      )}
                    </div>

                    <span className="hidden 2xl:inline font-studio-mono text-[11px] text-fg-subtle whitespace-nowrap">
                      Pinch / Ctrl+Scroll zoom · Click text to edit
                    </span>
                  </div>
                </div>

                {/* 16:9 Interactive Zoomable & Editable Stage */}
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
                    onSelectElement={setSelectedElementId}
                    onUpdateElementContent={handleUpdateElementContent}
                    onElementsChange={handleUpdateElementsLive}
                    onStartHistoryBatch={pushHistory}
                  />
                </div>

                {/* FULL ELEMENT EDITOR BAR (Geometry · Typography · Radius · Fill · Actions) */}
                {selectedElement && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3.5 py-2 bg-surface border border-border rounded-md text-[12px]">
                    {/* Left: Tag + Editable X / Y / W / H Geometry */}
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-semibold text-fg whitespace-nowrap">
                        {selectedElement.hierarchyTag}
                      </span>

                      <div className="flex items-center gap-1.5 font-studio-mono text-[11px]">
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
                              className="w-11 bg-transparent text-fg outline-none tabular-nums"
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Center: Typography Override + Font Scale + Alignment + Radius */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={selectedElement.headingFontOverride || ''}
                        onChange={(e) => {
                          const v = e.target.value || undefined;
                          handlePatchElement(selectedElement.id, {
                            headingFontOverride: v,
                            bodyFontOverride: v,
                          });
                        }}
                        title="Per-Element Font Override"
                        className="h-7 px-2 rounded bg-subtle border border-border text-[11.5px] text-fg outline-none max-w-[140px]"
                      >
                        <option value="">Deck Font</option>
                        {elementFontChoices.map((font) => (
                          <option key={font} value={font}>
                            {font}
                          </option>
                        ))}
                      </select>

                      {/* Font Scale Stepper */}
                      <div className="flex items-center h-7 rounded bg-subtle border border-border px-0.5">
                        <button
                          type="button"
                          title="Decrease Element Font Size"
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
                          title="Reset Element Font Scale"
                          onClick={() =>
                            handlePatchElement(selectedElement.id, { fontScale: 1 })
                          }
                          className="h-6 px-1 font-studio-mono text-[10.5px] tabular-nums text-fg"
                        >
                          {Math.round((selectedElement.fontScale ?? 1) * 100)}%
                        </button>
                        <button
                          type="button"
                          title="Increase Element Font Size"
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

                      {/* Text Case: Normal · UPPERCASE · Title Case · lowercase */}
                      <div
                        title="Text Case (Normal / UPPERCASE / Title Case / lowercase)"
                        className="flex items-center h-7 rounded bg-subtle border border-border p-0.5"
                      >
                        {(
                          [
                            { id: 'none', label: 'Aa', title: 'Normal Case' },
                            { id: 'uppercase', label: 'AA', title: 'UPPERCASE (Caps Lock)' },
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

                      {/* Font Style: Bold · Italic · Underline */}
                      <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                        <button
                          type="button"
                          title="Toggle Bold"
                          onClick={() =>
                            handlePatchElement(selectedElement.id, {
                              fontWeightOverride:
                                selectedElement.fontWeightOverride === 'bold' ? 'normal' : 'bold',
                            })
                          }
                          className={`h-6 w-6 flex items-center justify-center rounded transition-colors ${
                            selectedElement.fontWeightOverride === 'bold'
                              ? 'bg-surface text-fg shadow-xs'
                              : 'text-fg-muted hover:text-fg'
                          }`}
                        >
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Toggle Italic"
                          onClick={() =>
                            handlePatchElement(selectedElement.id, {
                              fontStyleOverride:
                                selectedElement.fontStyleOverride === 'italic'
                                  ? 'normal'
                                  : 'italic',
                            })
                          }
                          className={`h-6 w-6 flex items-center justify-center rounded transition-colors ${
                            selectedElement.fontStyleOverride === 'italic'
                              ? 'bg-surface text-fg shadow-xs'
                              : 'text-fg-muted hover:text-fg'
                          }`}
                        >
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Toggle Underline"
                          onClick={() =>
                            handlePatchElement(selectedElement.id, {
                              textDecorationOverride:
                                selectedElement.textDecorationOverride === 'underline'
                                  ? 'none'
                                  : 'underline',
                            })
                          }
                          className={`h-6 w-6 flex items-center justify-center rounded transition-colors ${
                            selectedElement.textDecorationOverride === 'underline'
                              ? 'bg-surface text-fg shadow-xs'
                              : 'text-fg-muted hover:text-fg'
                          }`}
                        >
                          <Underline className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Letter Spacing (Tracking) & Line Height (Leading) */}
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
                        title="Letter Spacing (Tracking)"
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
                        title="Line Height (Leading)"
                        className="h-7 px-1.5 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                      >
                        <option value="">Lead</option>
                        <option value="1.05">1.05×</option>
                        <option value="1.25">1.25×</option>
                        <option value="1.5">1.50×</option>
                        <option value="1.75">1.75×</option>
                      </select>

                      {/* Text Alignment */}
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
                              title={`Align ${id}`}
                              onClick={() => handlePatchElement(selectedElement.id, { align: id })}
                              className={`h-6 w-6 flex items-center justify-center rounded transition-colors ${
                                active
                                  ? 'bg-surface text-fg shadow-xs'
                                  : 'text-fg-muted hover:text-fg'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          );
                        })}
                      </div>

                      {/* Corner Radius */}
                      <label
                        title="Element Corner Radius (px)"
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
                          className="w-9 bg-transparent text-fg outline-none tabular-nums"
                        />
                      </label>
                    </div>

                    {/* Right: Container Fill + Duplicate + Delete */}
                    <div className="flex items-center gap-1.5 shrink-0">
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
                            selectedElement.fillType === opt.value
                              ? 'bg-inverse text-inverse-fg'
                              : 'bg-subtle text-fg-muted hover:bg-muted hover:text-fg'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}

                      <div className="h-4 w-px bg-border mx-0.5" />

                      <button
                        type="button"
                        onClick={() => handleDuplicateElement(selectedElement.id)}
                        title="Duplicate Element (Cmd/Ctrl+D)"
                        className="h-7 w-7 flex items-center justify-center rounded bg-subtle text-fg-muted hover:text-fg hover:bg-muted transition-colors"
                      >
                        <CopyPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={activeSlide.elements.length <= 1}
                        onClick={() => handleDeleteElement(selectedElement.id)}
                        title="Delete Element (Delete)"
                        className="h-7 w-7 flex items-center justify-center rounded bg-subtle text-fg-muted hover:text-red-500 hover:bg-muted disabled:opacity-35 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* BOTTOM MULTI-SLIDE DECK FILMSTRIP */}
            <DeckFilmstrip
              slides={slides}
              activeSlideId={activeSlide.id}
              onSelectSlide={(id) => {
                setActiveSlideId(id);
                setSelectedElementId(null);
              }}
              onAddSlide={handleAddSlide}
              onDuplicateSlide={handleDuplicateSlide}
              onDeleteSlide={handleDeleteSlide}
              onMoveSlide={handleMoveSlide}
            />
          </main>
        </div>
      )}

      {/* WORKSPACE 3: AI PRESENTATION BRAIN & DECK COMPILER */}
      {workspaceTab === 'compiler' && (
        <AiDeckCompiler
          deckDNA={deckDNA}
          onApplyCompiledDeck={handleApplyCompiledDeck}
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
