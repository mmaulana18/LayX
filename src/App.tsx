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
  LayoutLocks,
  LayoutStructure,
  ProportionSystem,
  SlideArchetype,
  VisualDNA,
} from './types/layout';
import { createDefaultContextSpec } from './engine/contentBank';
import {
  getAutoPaletteCount,
  resolvePalette,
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
import { exportSlidesToPptx } from './engine/pptxExporter';
import { CANVAS_H, CANVAS_W } from './engine/mathUtils';
import { SlideCanvas } from './components/SlideCanvas';
import { ControlPanel } from './components/ControlPanel';
import { DeckFilmstrip } from './components/DeckFilmstrip';
import { ExploreWall } from './components/ExploreWall';

const STORAGE_KEY = 'modula_studio_deck_v1';

interface PersistedState {
  deckDNA: VisualDNA;
  slides: GeneratedSlide[];
  activeSlideId: string;
  recentSignatures: string[];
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
      structure: 'bento',
      proportionSystem: 'golden',
      bentoCount: 5,
      bentoHeader: 'top',
      focalPreference: 'typography',
      contextSpec: createDefaultContextSpec(),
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

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [deckDNA, setDeckDNA] = useState<VisualDNA>(initial.deckDNA);
  const [slides, setSlides] = useState<GeneratedSlide[]>(initial.slides);
  const [activeSlideId, setActiveSlideId] = useState<string>(initial.activeSlideId);
  const [recentSignatures, setRecentSignatures] = useState<string[]>(initial.recentSignatures);

  // Undo / Redo snapshot stacks
  const [past, setPast] = useState<{ slides: GeneratedSlide[]; deckDNA: VisualDNA; activeSlideId: string }[]>([]);
  const [future, setFuture] = useState<{ slides: GeneratedSlide[]; deckDNA: VisualDNA; activeSlideId: string }[]>([]);

  const [locks, setLocks] = useState<LayoutLocks>({
    colors: true,
    fonts: true,
    dna: true,
  });
  const [showXRay, setShowXRay] = useState(false);
  const [viewMode, setViewMode] = useState<'canvas' | 'explore'>('canvas');
  const [exploreWorldStyles, setExploreWorldStyles] = useState(true);
  const [exploreCards, setExploreCards] = useState<ExploreWallCard[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'exporting' | 'done'>('idle');
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const activeSlide = useMemo(
    () => slides.find((s) => s.id === activeSlideId) || slides[0],
    [slides, activeSlideId]
  );

  const selectedElement = useMemo(
    () => activeSlide.elements.find((e) => e.id === selectedElementId) || null,
    [activeSlide, selectedElementId]
  );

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
          const nextIdx = (nextDNA.paletteIndex + 1 + Math.floor(Math.random() * Math.max(1, count - 1))) % count;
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

      const geometryChanged =
        patch.margin !== undefined || patch.gutter !== undefined;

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
        keys.every(
          (k) => k === 'customTitle' || k === 'brandName' || k === 'chapterNumber'
        );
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
          dna: deckDNA, // Automatic Visual DNA Inheritance!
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
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            elements: s.elements.map((el) =>
              el.id === elementId ? { ...el, content: { ...el.content, ...patch } } : el
            ),
          };
        })
      );
    },
    [activeSlide.id]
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

  // Keep Explore Wall synced automatically when switching context (mode/archetype) while wall is open
  useEffect(() => {
    if (viewMode === 'explore') {
      const batch = generateExploreWallBatch(buildExploreParams(), 9, exploreWorldStyles, []);
      setExploreCards(batch);
    }
  }, [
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
      const targetDNA = adoptStyle ? structuredClone(card.slide.dna) : structuredClone(activeSlide.dna);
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
    async (scope: 'deck' | 'current') => {
      setExportMenuOpen(false);
      setExportState('exporting');
      try {
        const targetSlides = scope === 'deck' ? slides : [activeSlide];
        const slug =
          scope === 'deck'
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
    [activeSlide, slides]
  );

  // Keyboard shortcuts: Space to generate new layout, Cmd/Ctrl+Z undo, Cmd/Ctrl+Shift+Z redo
  useEffect(() => {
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
      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo, regenerateActiveSlide, refreshExploreWall, viewMode]);

  const activeSlideIndex = slides.findIndex((s) => s.id === activeSlide.id);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F4F5F7] text-[#111315]">
      {/* TOP BAR CONTRACT: 3 clean zones separated by gap-8 */}
      <header className="h-14 shrink-0 bg-white border-b border-[#E4E6EB] px-6 flex items-center justify-between gap-8 z-30">
        {/* Zone 1: Single text element Brand Wordmark */}
        <span className="font-studio-display text-[17px] font-bold tracking-tight text-[#111315] whitespace-nowrap shrink-0">
          Modula
        </span>

        {/* Zone 2: Clean single-line canvas mode navigation */}
        <nav className="flex items-center gap-7 text-[13.5px] font-medium">
          {(
            [
              { id: 'presentation', label: 'Presentation' },
              { id: 'landing', label: 'Landing Hero' },
              { id: 'brand', label: 'Brand Guidelines' },
            ] as { id: CanvasMode; label: string }[]
          ).map((mode) => {
            const active = activeSlide.canvasMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  if (activeSlide.canvasMode !== mode.id) {
                    regenerateActiveSlide({ canvasMode: mode.id });
                  }
                }}
                className={`h-14 flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#111315] text-[#111315]'
                    : 'border-transparent text-[#6B7280] hover:text-[#111315]'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary CTA — Export Canva-Ready PPTX */}
        <div className="relative shrink-0" ref={exportMenuRef}>
          <div className="flex items-center">
            <button
              type="button"
              disabled={exportState === 'exporting'}
              onClick={() => handleExport('deck')}
              className="h-9 px-4 bg-[#111315] hover:bg-[#23272E] text-white text-[12.5px] font-medium rounded-l-md flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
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
                  : 'Export PPTX'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              aria-label="Export options"
              className="h-9 px-2 bg-[#111315] hover:bg-[#23272E] text-white border-l border-white/15 rounded-r-md flex items-center justify-center transition-colors"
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
              <div className="absolute right-0 mt-1.5 w-60 bg-white border border-[#D8DCE3] rounded-md shadow-lg py-1 z-50">
                <button
                  type="button"
                  onClick={() => handleExport('deck')}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#F4F5F7] transition-colors"
                >
                  <div className="text-[12.5px] font-medium text-[#111315]">
                    Export Full Deck ({slides.length} {slides.length === 1 ? 'Slide' : 'Slides'})
                  </div>
                  <div className="text-[11px] text-[#6B7280]">
                    Canva-ready 13.333 × 7.5 in editable shapes
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('current')}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#F4F5F7] transition-colors border-t border-[#ECEEF2]"
                >
                  <div className="text-[12.5px] font-medium text-[#111315]">
                    Export Current Slide Only
                  </div>
                  <div className="text-[11px] text-[#6B7280]">
                    Slide {String(activeSlideIndex + 1).padStart(2, '0')} · {activeSlide.name}
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* MAIN STUDIO BODY */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT CONTROL PANEL */}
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

        {/* CENTER LIVE 16:9 VIEWPORT + BOTTOM FILMSTRIP */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* STUDIO CANVAS TOOLBAR */}
          <div className="h-12 shrink-0 bg-white border-b border-[#E4E6EB] px-5 flex items-center justify-between gap-4">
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
                className="h-8 px-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12.5px] font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{viewMode === 'explore' ? 'Generate 9 Layouts' : 'Generate Layout'}</span>
              </button>

              <button
                type="button"
                onClick={() => regenerateActiveSlide(undefined, true)}
                title="Regenerate geometry plus any unlocked attributes (Colors, Fonts, Visual DNA)"
                className="h-8 px-3 bg-[#F4F5F7] hover:bg-[#E9ECF0] text-[#111315] text-[12.5px] font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Explore Unlocked</span>
              </button>

              <div className="h-5 w-px bg-[#E4E6EB] mx-1" />

              <button
                type="button"
                onClick={handleUndo}
                disabled={past.length === 0}
                title="Undo (Ctrl+Z)"
                className="h-8 w-8 flex items-center justify-center rounded-md text-[#374151] hover:bg-[#F4F5F7] disabled:opacity-35 transition-colors"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={future.length === 0}
                title="Redo (Ctrl+Shift+Z)"
                className="h-8 w-8 flex items-center justify-center rounded-md text-[#374151] hover:bg-[#F4F5F7] disabled:opacity-35 transition-colors"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>

            {/* Center View Mode Switcher (Canvas vs Explore Wall) + Quick Locks + Design X-Ray */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 p-0.5 bg-[#F4F5F7] rounded-md">
                <button
                  type="button"
                  onClick={() => setViewMode('canvas')}
                  className={`h-7 px-2.5 text-[12px] font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    viewMode === 'canvas'
                      ? 'bg-white text-[#111315] shadow-xs'
                      : 'text-[#525866] hover:text-[#111315]'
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
                      ? 'bg-[#111315] text-white shadow-xs'
                      : 'text-[#525866] hover:text-[#111315]'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>Explore Wall</span>
                </button>
              </div>

              <div className="hidden xl:flex items-center gap-1 p-0.5 bg-[#F4F5F7] rounded-md">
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
                          ? 'bg-white text-[#111315] shadow-xs'
                          : 'text-[#6B7280] hover:text-[#111315]'
                      }`}
                    >
                      {locked ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        <Unlock className="w-3 h-3" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {viewMode === 'canvas' && (
                <button
                  type="button"
                  onClick={() => setShowXRay((v) => !v)}
                  className={`h-8 px-3 text-[12px] font-medium rounded-md flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                    showXRay
                      ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                      : 'bg-white border-[#E2E5EA] text-[#374151] hover:border-[#111315] hover:text-[#111315]'
                  }`}
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Design X-Ray</span>
                </button>
              )}
            </div>
          </div>

          {/* LIVE 16:9 CANVAS STAGE OR MULTI-VARIATION EXPLORE WALL */}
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
            {/* Quiet unboxed canvas metadata line */}
            <div className="flex items-center justify-between text-[12px] text-[#525866] shrink-0">
              <div className="flex items-center gap-2 min-w-0 truncate">
                <span className="font-studio-mono font-medium text-[#111315]">
                  {String(activeSlideIndex + 1).padStart(2, '0')}
                </span>
                <span className="font-medium text-[#111315] truncate">{activeSlide.name}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{activeSlide.variantLabel}</span>
              </div>
              <div className="flex items-center gap-2 font-studio-mono text-[11.5px] text-[#6B7280] shrink-0">
                <span>1920 × 1080</span>
                <span aria-hidden="true">·</span>
                <span>16:9</span>
                <span aria-hidden="true">·</span>
                <span>Space to generate · Click text to edit</span>
              </div>
            </div>

            {/* 16:9 Aspect-Fitted Stage (guaranteed zero clipping on any viewport height) */}
            <div className="flex-1 min-h-0 w-full">
              <SlideCanvas
                slide={activeSlide}
                showXRay={showXRay}
                interactive={true}
                fitContainer={true}
                selectedElementId={selectedElementId}
                onSelectElement={setSelectedElementId}
                onUpdateElementContent={handleUpdateElementContent}
              />
            </div>

            {/* Contextual Box Geometry Inspector (shown when a box is clicked) */}
            {selectedElement && (
              <div className="shrink-0 flex items-center justify-between gap-4 px-3.5 py-2 bg-white border border-[#E4E6EB] rounded-md text-[12px]">
                  <div className="flex items-center gap-3 font-studio-mono text-[11.5px] text-[#525866] min-w-0 truncate">
                    <span className="font-sans font-semibold text-[#111315]">
                      {selectedElement.hierarchyTag}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {selectedElement.w} × {selectedElement.h}px
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Ratio {(selectedElement.w / selectedElement.h).toFixed(2)}:1
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Area {Math.round(((selectedElement.w * selectedElement.h) / (CANVAS_W * CANVAS_H)) * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11.5px] text-[#6B7280] mr-1">Container Fill:</span>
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
                        className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                          selectedElement.fillType === opt.value
                            ? 'bg-[#111315] text-white'
                            : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E9ECF0]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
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
    </div>
  );
}
