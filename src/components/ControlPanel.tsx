import React, { useMemo, useRef, useState } from 'react';
import {
  Lock,
  Unlock,
  Shuffle,
  Plus,
  X,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Maximize2,
  LayoutTemplate,
  Grid,
  Palette,
  Type,
  Sliders,
  BarChart3,
  Upload,
  Download,
  Info,
  Trash2,
  BookmarkPlus,
  LayoutGrid,
  BookOpen,
  ArrowLeftRight,
  CheckCircle2,
  PlusSquare,
  FilePlus2,
  Image as ImageIcon,
  Square,
  Table2,
  Sparkles,
  Hash,
  MoveUpRight,
  PenTool,
  Shapes,
} from 'lucide-react';
import {
  AestheticStyle,
  AgendaTopology,
  BentoHeaderPlacement,
  BrandTopology,
  CanvasDimensions,
  CanvasMode,
  ChartKind,
  ClosingTopology,
  ColorMode,
  ComparisonMode,
  ComparisonTopology,
  ContentTopology,
  ContextSpec,
  CoverTopology,
  DividerTopology,
  ElementContent,
  FocalPreference,
  InfographicTopology,
  LandingTopology,
  LayoutElement,
  LayoutLocks,
  LayoutStructure,
  PageNumberFormat,
  PageNumberPosition,
  ProportionSystem,
  QuoteTopology,
  SavedColorPalette,
  SizeUnit,
  SlideArchetype,
  SlidePageNumberConfig,
  SurfaceStyle,
  TextDirection,
  TimelineTopology,
  TypeScaleRatio,
  VisualDNA,
} from '../types/layout';
import { ARCHETYPE_META } from '../engine/layoutGenerator';
import { contrastRatio } from '../engine/colorEngine';
import { CURATED_FONT_PAIRINGS } from '../engine/typographyEngine';
import {
  GOOGLE_FONTS_CATALOG,
  GoogleFontCategory,
  loadAnyGoogleFont,
} from '../engine/googleFontsCatalog';
import {
  CANVAS_PRESETS,
  CanvasPresetCategory,
  pxToUnit,
  unitToPx,
} from '../engine/canvasMetrics';
import {
  GENERIC_CHART_CATALOG,
  analyzeCustomSvgChart,
  downloadSampleFigmaChartSvg,
} from '../engine/svgChartEngine';
import { FREE_ICON_CATALOG, buildFreeIconSvg } from '../engine/freeElementCatalog';
import { DEFAULT_PAGE_NUMBER_CONFIG } from '../engine/pageNumberEngine';

export type ControlRailTab =
  | 'insert'
  | 'size'
  | 'archetype'
  | 'layout'
  | 'colors'
  | 'typography'
  | 'dna'
  | 'charts';

interface ControlPanelProps {
  activeTab: ControlRailTab | null;
  onChangeActiveTab: (tab: ControlRailTab | null) => void;
  dimensions: CanvasDimensions;
  direction: TextDirection;
  onChangeDimensions: (dims: CanvasDimensions) => void;
  onChangeDirection: (dir: TextDirection) => void;
  canvasMode: CanvasMode;
  archetype: SlideArchetype;
  structure: LayoutStructure;
  proportionSystem: ProportionSystem;
  bentoCount: number;
  bentoHeader: BentoHeaderPlacement;
  focalPreference: FocalPreference;
  contextSpec: ContextSpec;
  dna: VisualDNA;
  locks: LayoutLocks;
  canOverrideDNA: boolean;
  overrideDNA: boolean;
  selectedElement: LayoutElement | null;
  activeChartElement: LayoutElement | null;
  pageNumber?: SlidePageNumberConfig;
  onUpdatePageNumber: (patch: Partial<SlidePageNumberConfig>) => void;
  onApplyPageNumberToAll: (hideCovers: boolean) => void;
  onAddBlankSlide: () => void;
  onInsertFreeText: () => void;
  onInsertFreeShape: () => void;
  onInsertPhotoFrame: () => void;
  onInsertColorPaletteBox: () => void;
  onInsertTable: () => void;
  onInsertIllustration: () => void;
  onInsertFreeIcon: (iconId: string) => void;
  onInsertChartKind: (kind: Exclude<ChartKind, 'custom-svg'>) => void;
  onTriggerUploadPhoto: () => void;
  onTriggerUploadSvgVector: () => void;
  onApplyPairingToSelected: (heading: string, body: string) => void;
  onDetachSelectedText: () => void;
  onAddChartElement: () => void;
  onUpdateElementContent: (elementId: string, patch: Partial<ElementContent>) => void;
  onSelectElement: (id: string | null) => void;
  onChangeCanvasMode: (m: CanvasMode) => void;
  onChangeArchetype: (a: SlideArchetype) => void;
  onChangeStructure: (s: LayoutStructure) => void;
  onChangeProportion: (p: ProportionSystem) => void;
  onChangeBentoCount: (n: number) => void;
  onChangeBentoHeader: (h: BentoHeaderPlacement) => void;
  onChangeFocal: (f: FocalPreference) => void;
  onChangeContextSpec: (patch: Partial<ContextSpec>) => void;
  onChangeDNA: (patch: Partial<VisualDNA>) => void;
  onShuffleColors: () => void;
  onToggleLock: (key: keyof LayoutLocks) => void;
  onToggleOverrideDNA: (val: boolean) => void;
  onOpenExploreWall: () => void;
  onSavePatternSpec: () => void;
  onOpenDocs: () => void;
  savedPalettes: SavedColorPalette[];
  onSaveColorPalette: (name: string, colors: string[]) => void;
  onDeleteSavedPalette: (id: string) => void;
  onApplyPaletteColorsToSlide: (colors: string[], name?: string) => void;
  onApplyPaletteColorsToAllSlides: (colors: string[], name?: string) => void;
  onApplySavedColorToSelection: (hex: string) => void;
  onChangeCanvasBackground: (hex: string | undefined, applyToAll?: boolean) => void;
}

const RAIL_ITEMS: {
  id: ControlRailTab;
  label: string;
  shortDesc: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'insert', label: 'Insert', shortDesc: 'Blocks, photos, SVG, charts & icons', Icon: PlusSquare },
  { id: 'size', label: 'Format & Size', shortDesc: 'Social, deck ratios & page numbers', Icon: Maximize2 },
  { id: 'archetype', label: 'Archetype', shortDesc: 'Slide type & copy', Icon: LayoutTemplate },
  { id: 'layout', label: 'Layout Grid', shortDesc: 'Editorial & Bento', Icon: Grid },
  { id: 'colors', label: 'Colors', shortDesc: '2,048+ 60-30-10 palettes', Icon: Palette },
  { id: 'typography', label: 'Typography', shortDesc: 'All Google Fonts', Icon: Type },
  { id: 'dna', label: 'Visual DNA', shortDesc: 'Style, radius & grid', Icon: Sliders },
  { id: 'charts', label: 'Data & Charts', shortDesc: '13 Charts & Custom SVG', Icon: BarChart3 },
];

const ARCHETYPES: SlideArchetype[] = [
  'cover',
  'agenda',
  'content',
  'infographic',
  'divider',
  'comparison',
  'timeline',
  'quote',
  'closing',
];

const PROPORTIONS: { value: ProportionSystem; label: string }[] = [
  { value: '12-col', label: '12-Column Grid' },
  { value: 'golden', label: 'Golden Ratio (1:1.618)' },
  { value: 'thirds', label: 'Rule of Thirds' },
  { value: 'split-60-40', label: 'Asymmetric 60 / 40' },
  { value: 'split-70-30', label: 'Asymmetric 70 / 30' },
];

const FOCALS: { value: FocalPreference; label: string }[] = [
  { value: 'typography', label: 'Typography-Led' },
  { value: 'media', label: 'Photo / Mockup' },
  { value: 'illustration', label: 'Illustration' },
  { value: 'data', label: 'Data / Chart' },
];

const AESTHETICS: { value: AestheticStyle; label: string }[] = [
  { value: 'minimal-editorial', label: 'Minimal Editorial' },
  { value: 'modern-tech', label: 'Clean Tech Bento' },
  { value: 'swiss-brutalist', label: 'Swiss Brutalist' },
  { value: 'color-block-mosaic', label: 'Color-Block Mosaic' },
  { value: 'editorial-magazine', label: 'Editorial Magazine' },
  { value: 'corporate-bold', label: 'Corporate Narrative' },
  { value: 'warm-organic', label: 'Warm Organic' },
  { value: 'dark-mode', label: 'Dark Studio' },
];

const SURFACES: { value: SurfaceStyle; label: string }[] = [
  { value: 'flat', label: 'Flat' },
  { value: 'outlined', label: 'Outlined' },
  { value: 'elevated', label: 'Elevated' },
];

const CHART_KINDS: { id: Exclude<ChartKind, 'custom-svg'>; label: string }[] = [
  { id: 'bar', label: 'Bar' },
  { id: 'horizontal-bar', label: 'H-Bar' },
  { id: 'grouped-bar', label: 'Grouped' },
  { id: 'stacked-bar', label: 'Stacked' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'donut', label: 'Donut' },
  { id: 'pie', label: 'Pie' },
  { id: 'scatter', label: 'Scatter' },
  { id: 'radar', label: 'Radar' },
  { id: 'funnel', label: 'Funnel' },
  { id: 'waterfall', label: 'Waterfall' },
  { id: 'radial-gauge', label: 'Gauge' },
];

const SIZE_CATEGORIES: ('All' | CanvasPresetCategory)[] = [
  'All',
  'Presentation',
  'Instagram',
  'TikTok & Shorts',
  'YouTube',
  'LinkedIn',
  'X / Twitter',
  'Facebook',
  'Print & Poster',
];

const FONT_CATEGORIES: { id: 'all' | GoogleFontCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'mono', label: 'Mono' },
  { id: 'arabic-rtl', label: 'Arabic' },
];

function getItemCountMeta(canvasMode: CanvasMode, archetype: SlideArchetype): {
  show: boolean;
  label: string;
  min: number;
  max: number;
} {
  if (canvasMode === 'landing') return { show: true, label: 'Proof / Feature Count', min: 2, max: 4 };
  if (canvasMode === 'brand') return { show: false, label: '', min: 2, max: 4 };
  switch (archetype) {
    case 'timeline':
      return { show: true, label: 'Milestones', min: 3, max: 6 };
    case 'agenda':
      return { show: true, label: 'Chapters', min: 3, max: 8 };
    case 'comparison':
      return { show: true, label: 'Options / Columns', min: 2, max: 3 };
    case 'infographic':
      return { show: true, label: 'Metrics / Stages', min: 3, max: 6 };
    case 'content':
      return { show: true, label: 'Content Points', min: 2, max: 4 };
    case 'closing':
      return { show: true, label: 'Takeaways', min: 2, max: 4 };
    default:
      return { show: false, label: '', min: 2, max: 4 };
  }
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  activeTab,
  onChangeActiveTab,
  dimensions,
  direction,
  onChangeDimensions,
  onChangeDirection,
  canvasMode,
  archetype,
  structure,
  proportionSystem,
  bentoCount,
  bentoHeader,
  focalPreference,
  contextSpec,
  dna,
  locks,
  canOverrideDNA,
  overrideDNA,
  selectedElement,
  activeChartElement,
  pageNumber,
  onUpdatePageNumber,
  onApplyPageNumberToAll,
  onAddBlankSlide,
  onInsertFreeText,
  onInsertFreeShape,
  onInsertPhotoFrame,
  onInsertColorPaletteBox,
  onInsertTable,
  onInsertIllustration,
  onInsertFreeIcon,
  onInsertChartKind,
  onTriggerUploadPhoto,
  onTriggerUploadSvgVector,
  onApplyPairingToSelected,
  onDetachSelectedText,
  onAddChartElement,
  onUpdateElementContent,
  onSelectElement,
  onChangeCanvasMode,
  onChangeArchetype,
  onChangeStructure,
  onChangeProportion,
  onChangeBentoCount,
  onChangeBentoHeader,
  onChangeFocal,
  onChangeContextSpec,
  onChangeDNA,
  onShuffleColors,
  onToggleLock,
  onToggleOverrideDNA,
  onOpenExploreWall,
  onSavePatternSpec,
  onOpenDocs,
  savedPalettes,
  onSaveColorPalette,
  onDeleteSavedPalette,
  onApplyPaletteColorsToSlide,
  onApplyPaletteColorsToAllSlides,
  onApplySavedColorToSelection,
  onChangeCanvasBackground,
}) => {
  // Pointsale-inspired 2-mode rail: Expanded (Icon + Label) vs Collapsed (Icon-only)
  const [railExpanded, setRailExpanded] = useState(true);

  // Insert drawer state
  const [insertSubTab, setInsertSubTab] = useState<'elements' | 'charts' | 'icons'>('elements');
  const [iconSearch, setIconSearch] = useState('');

  // Format & Size category filter state
  const [sizeCategory, setSizeCategory] = useState<'All' | CanvasPresetCategory>('All');

  // Typography search & live arbitrary Google Font loader
  const [fontTarget, setFontTarget] = useState<'heading' | 'body'>('heading');
  const [fontSearch, setFontSearch] = useState('');
  const [fontCategory, setFontCategory] = useState<'all' | GoogleFontCategory>('all');
  const [customFontInput, setCustomFontInput] = useState('');

  // Custom size editor state
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>(dimensions.unit || 'px');
  const [customW, setCustomW] = useState<string>(String(pxToUnit(dimensions.width, dimensions.unit || 'px')));
  const [customH, setCustomH] = useState<string>(String(pxToUnit(dimensions.height, dimensions.unit || 'px')));

  // Custom SVG upload state
  const svgFileInputRef = useRef<HTMLInputElement>(null);
  const [svgGuideOpen, setSvgGuideOpen] = useState(true);
  const [svgUploadError, setSvgUploadError] = useState<string | null>(null);

  const filteredPresets = useMemo(
    () =>
      sizeCategory === 'All'
        ? CANVAS_PRESETS
        : CANVAS_PRESETS.filter((p) => p.category === sizeCategory),
    [sizeCategory]
  );

  const filteredIcons = useMemo(() => {
    const q = iconSearch.trim().toLowerCase();
    if (!q) return FREE_ICON_CATALOG;
    return FREE_ICON_CATALOG.filter(
      (ic) => ic.label.toLowerCase().includes(q) || ic.id.toLowerCase().includes(q)
    );
  }, [iconSearch]);

  const effectivePageNumber: SlidePageNumberConfig = {
    ...DEFAULT_PAGE_NUMBER_CONFIG,
    ...(pageNumber || {}),
  };

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return GOOGLE_FONTS_CATALOG.filter((f) => {
      if (fontCategory !== 'all' && f.category !== fontCategory) return false;
      if (!q) return true;
      return f.family.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    });
  }, [fontCategory, fontSearch]);

  const activePairingId = useMemo(() => {
    const match = CURATED_FONT_PAIRINGS.find(
      (p) => p.heading === dna.headingFont && p.body === dna.bodyFont
    );
    return match ? match.id : 'custom';
  }, [dna.headingFont, dna.bodyFont]);

  const accentContrast = contrastRatio(dna.palette.accent, dna.palette.textOnAccent).toFixed(1);
  const bgContrast = contrastRatio(dna.palette.background, dna.palette.textOnBg).toFixed(1);
  const countMeta = getItemCountMeta(canvasMode, archetype);
  const clampedItemCount = Math.max(
    countMeta.min,
    Math.min(countMeta.max, contextSpec.itemCount)
  );

  const handleUnitSwitch = (nextUnit: SizeUnit) => {
    setSizeUnit(nextUnit);
    setCustomW(String(pxToUnit(dimensions.width, nextUnit)));
    setCustomH(String(pxToUnit(dimensions.height, nextUnit)));
    onChangeDimensions({ ...dimensions, unit: nextUnit });
  };

  const handleApplyCustomSize = () => {
    const wNum = Number(customW);
    const hNum = Number(customH);
    if (!Number.isFinite(wNum) || !Number.isFinite(hNum) || wNum <= 0 || hNum <= 0) return;
    const widthPx = Math.max(400, Math.min(4096, unitToPx(wNum, sizeUnit)));
    const heightPx = Math.max(400, Math.min(4096, unitToPx(hNum, sizeUnit)));
    onChangeDimensions({
      width: widthPx,
      height: heightPx,
      unit: sizeUnit,
      presetId: 'custom',
      ratioLabel: `${wNum}×${hNum}${sizeUnit}`,
    });
  };

  const handleHexChange = (index: number, value: string) => {
    const next = [...dna.customBrandHex];
    next[index] = value;
    onChangeDNA({ customBrandHex: next, colorMode: 'custom' });
  };

  const handleAddBrandHex = () => {
    if (dna.customBrandHex.length >= 3) return;
    const defaults = ['#2563EB', '#0F172A', '#10B981'];
    const next = [...dna.customBrandHex, defaults[dna.customBrandHex.length] || '#6366F1'];
    onChangeDNA({ customBrandHex: next, colorMode: 'custom' });
  };

  const handleRemoveBrandHex = (index: number) => {
    if (dna.customBrandHex.length <= 1) return;
    const next = dna.customBrandHex.filter((_, i) => i !== index);
    onChangeDNA({ customBrandHex: next, colorMode: 'custom' });
  };

  const handleApplyFont = (family: string) => {
    const clean = family.trim();
    if (!clean) return;
    loadAnyGoogleFont(clean);
    if (fontTarget === 'heading') {
      onChangeDNA({ headingFont: clean });
    } else {
      onChangeDNA({ bodyFont: clean });
    }
  };

  const handleSvgFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSvgUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.svg') && file.type !== 'image/svg+xml') {
      setSvgUploadError('Please upload a valid .svg vector file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawText = typeof reader.result === 'string' ? reader.result : '';
      if (!rawText.includes('<svg')) {
        setSvgUploadError('File does not contain valid SVG markup.');
        return;
      }
      const spec = analyzeCustomSvgChart(rawText, file.name, true);
      if (!spec) {
        setSvgUploadError('Could not parse SVG chart markup.');
        return;
      }
      if (activeChartElement) {
        onUpdateElementContent(activeChartElement.id, {
          chartKind: 'custom-svg',
          customSvgChart: spec,
        });
        onSelectElement(activeChartElement.id);
      }
    };
    reader.onerror = () => setSvgUploadError('Failed to read SVG file.');
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderPatternSelector = () => {
    if (structure === 'bento') return null;

    if (canvasMode === 'landing') {
      return (
        <div className="space-y-1.5">
          <label className="block text-[11.5px] font-medium text-fg-muted">Hero Pattern</label>
          <select
            value={contextSpec.landingTopology}
            onChange={(e) =>
              onChangeContextSpec({ landingTopology: e.target.value as LandingTopology })
            }
            className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
          >
            <option value="auto">Auto Generate (Unlimited)</option>
            <option value="split-proof">Split Hero + Proof Strip</option>
            <option value="dual-device-grid">Dual Device Showcase + Proof</option>
            <option value="mirrored-showcase">Mirrored Device Showcase</option>
            <option value="centered-stack">Centered Product Stack</option>
            <option value="editorial-cards">Hero Banner + Feature Cards</option>
          </select>
        </div>
      );
    }

    if (canvasMode === 'brand') {
      return (
        <div className="space-y-1.5">
          <label className="block text-[11.5px] font-medium text-fg-muted">Sheet Pattern</label>
          <select
            value={contextSpec.brandTopology}
            onChange={(e) =>
              onChangeContextSpec({ brandTopology: e.target.value as BrandTopology })
            }
            className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
          >
            <option value="auto">Auto Generate (Unlimited)</option>
            <option value="poster-specimen">Typographic Specimen Poster</option>
            <option value="matrix-2x2">2×2 Spec Matrix</option>
            <option value="architectural-split">Architectural Split</option>
            <option value="monograph-3col">3-Column Monograph</option>
            <option value="specimen-board">Specimen Board</option>
          </select>
        </div>
      );
    }

    switch (archetype) {
      case 'timeline':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Timeline Pattern</label>
            <select
              value={contextSpec.timelineTopology}
              onChange={(e) =>
                onChangeContextSpec({ timelineTopology: e.target.value as TimelineTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="horizontal-rail">Horizontal Connector Rail</option>
              <option value="arc-growth">Curved Growth Arc Trajectory</option>
              <option value="zigzag">Alternating Zig-Zag Spine</option>
              <option value="vertical-spine">Vertical Pillar Spine</option>
              <option value="gantt-roadmap">Gantt Duration Roadmap</option>
              <option value="stepped">Stepped Ascending Escalation</option>
              <option value="serpentine">2-Row Serpentine S-Flow</option>
              <option value="hero-track">Hero Milestone + Track</option>
            </select>
          </div>
        );
      case 'comparison':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Comparison Pattern</label>
            <select
              value={contextSpec.comparisonTopology}
              onChange={(e) =>
                onChangeContextSpec({ comparisonTopology: e.target.value as ComparisonTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="split-columns">Balanced Split Columns</option>
              <option value="feature-matrix">Structured Feature Matrix Table</option>
              <option value="asymmetric-verdict">Asymmetric Split + Verdict</option>
              <option value="sidebar-matrix">Sidebar + Dual Columns</option>
              <option value="versus-focal">Head-to-Head Versus Split</option>
            </select>
          </div>
        );
      case 'infographic':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Data Layout Pattern</label>
            <select
              value={contextSpec.infographicTopology}
              onChange={(e) =>
                onChangeContextSpec({ infographicTopology: e.target.value as InfographicTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="staircase-growth">Staircase Ascending KPIs</option>
              <option value="mosaic-numbers">Color-Block Number Mosaic</option>
              <option value="kpi-dashboard">KPI Ribbon + Chart + Gauge</option>
              <option value="process-funnel">Conversion / Process Funnel</option>
              <option value="chart-matrix">Bar Chart + 2×2 Metric Matrix</option>
              <option value="dual-charts">Dual Comparative Bar Charts</option>
              <option value="scorecard-ribbon">Executive Scorecard + Wide Chart</option>
            </select>
          </div>
        );
      case 'agenda':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Agenda Pattern</label>
            <select
              value={contextSpec.agendaTopology}
              onChange={(e) =>
                onChangeContextSpec({ agendaTopology: e.target.value as AgendaTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="pillar-grid">Accent Pillar + Chapter Grid</option>
              <option value="modular-cards">Modular Chapter Cards</option>
              <option value="editorial-directory">Visual + Editorial Directory</option>
              <option value="horizontal-strips">Horizontal Index Strips</option>
              <option value="split-columns">Dual Directory Columns</option>
            </select>
          </div>
        );
      case 'cover':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Cover Pattern</label>
            <select
              value={contextSpec.coverTopology}
              onChange={(e) =>
                onChangeContextSpec({ coverTopology: e.target.value as CoverTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="editorial-portrait">Editorial Portrait Ribbon</option>
              <option value="color-block-mosaic">Bold Color-Block Mosaic</option>
              <option value="device-hero">Device Showcase Hero</option>
              <option value="asymmetric-split">Asymmetric Title + Visual</option>
              <option value="panoramic-band">Panoramic Visual Band</option>
              <option value="accent-monograph">Bold Accent Monograph</option>
              <option value="editorial-poster">Swiss Typographic Poster</option>
              <option value="gallery-frame">Left Gallery Frame Split</option>
            </select>
          </div>
        );
      case 'content':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Content Pattern</label>
            <select
              value={contextSpec.contentTopology}
              onChange={(e) =>
                onChangeContextSpec({ contentTopology: e.target.value as ContentTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="icon-matrix">Geometric Icon Matrix (2×3)</option>
              <option value="device-showcase">Device Showcase + Highlights</option>
              <option value="editorial-split">Editorial Split + Visual</option>
              <option value="multi-column">Multi-Column Insights</option>
              <option value="media-kpi-narrative">Media + Narrative & KPIs</option>
              <option value="thesis-evidence">Top Thesis + Evidence Row</option>
              <option value="sidebar-highlights">Sidebar Pillar + Highlights</option>
            </select>
          </div>
        );
      case 'divider':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Divider Pattern</label>
            <select
              value={contextSpec.dividerTopology}
              onChange={(e) =>
                onChangeContextSpec({ dividerTopology: e.target.value as DividerTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="contrast-block">Contrast Chapter Block</option>
              <option value="minimal-center">Minimalist Center</option>
              <option value="golden-band">Golden Ratio Band</option>
              <option value="vertical-index">Right Vertical Index</option>
              <option value="framed-chapter">Framed Chapter + Visual Strip</option>
            </select>
          </div>
        );
      case 'quote':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Quote Pattern</label>
            <select
              value={contextSpec.quoteTopology}
              onChange={(e) =>
                onChangeContextSpec({ quoteTopology: e.target.value as QuoteTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="monolith">Monolith Statement Frame</option>
              <option value="visual-split">Visual + Contrast Quote</option>
              <option value="metric-spotlight">Hero Metric + Statement</option>
              <option value="contrast-band">Contrast Band + Proof Strip</option>
              <option value="pullquote-context">Pullquote + Context Stack</option>
            </select>
          </div>
        );
      case 'closing':
        return (
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-fg-muted">Closing Pattern</label>
            <select
              value={contextSpec.closingTopology}
              onChange={(e) =>
                onChangeContextSpec({ closingTopology: e.target.value as ClosingTopology })
              }
              className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate</option>
              <option value="cta-takeaways">CTA Split + Takeaways</option>
              <option value="centered-summary">Centered CTA + Summary Row</option>
              <option value="visual-contact">Visual Anchor + Contact CTA</option>
              <option value="action-grid">Action & Contact Grid</option>
            </select>
          </div>
        );
    }
  };

  const activeRailMeta = RAIL_ITEMS.find((item) => item.id === activeTab) || null;

  return (
    <div className="flex h-full shrink-0 z-20">
      {/* POINTSALE-STYLE 2-MODE COLLAPSIBLE CATEGORY RAIL */}
      <aside
        className={`h-full bg-bg border-r border-border flex flex-col justify-between transition-[width] duration-150 shrink-0 ${
          railExpanded ? 'w-[206px]' : 'w-[56px]'
        }`}
      >
        <div className="flex flex-col min-h-0 overflow-y-auto">
          {/* Rail Top Toggle Row */}
          <div
            className={`h-11 px-3 border-b border-border flex items-center ${
              railExpanded ? 'justify-between' : 'justify-center'
            }`}
          >
            {railExpanded && (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                Preferences
              </span>
            )}
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              title={railExpanded ? 'Switch to Icon-Only Rail' : 'Expand Rail with Labels'}
              className="w-7 h-7 rounded-md flex items-center justify-center text-fg-muted hover:text-fg hover:bg-subtle transition-colors"
            >
              {railExpanded ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Primary Preference Categories */}
          <nav className="p-2 space-y-1">
            {RAIL_ITEMS.map(({ id, label, Icon }) => {
              const isSelected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={!railExpanded ? label : undefined}
                  onClick={() => onChangeActiveTab(isSelected ? null : id)}
                  className={`w-full h-9 rounded-md flex items-center transition-colors ${
                    railExpanded ? 'px-2.5 gap-2.5 justify-start' : 'justify-center'
                  } ${
                    isSelected
                      ? 'bg-surface border border-border text-fg shadow-xs font-semibold'
                      : 'text-fg-muted hover:text-fg hover:bg-subtle border border-transparent font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {railExpanded && (
                    <span className="text-[12.5px] truncate whitespace-nowrap">{label}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Utility Footer (Separated by subtle divider — matching Pointsale reference) */}
        <div className="p-2 border-t border-border space-y-1 shrink-0">
          <button
            type="button"
            onClick={onOpenExploreWall}
            title={!railExpanded ? 'Explore Variations Wall' : undefined}
            className={`w-full h-8.5 rounded-md flex items-center text-fg-muted hover:text-fg hover:bg-subtle transition-colors ${
              railExpanded ? 'px-2.5 gap-2.5 justify-start' : 'justify-center'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            {railExpanded && <span className="text-[12px] font-medium truncate">Explore Wall</span>}
          </button>

          <button
            type="button"
            onClick={onSavePatternSpec}
            title={!railExpanded ? 'Save Current Slide as Pattern Spec JSON' : undefined}
            className={`w-full h-8.5 rounded-md flex items-center text-fg-muted hover:text-fg hover:bg-subtle transition-colors ${
              railExpanded ? 'px-2.5 gap-2.5 justify-start' : 'justify-center'
            }`}
          >
            <BookmarkPlus className="w-4 h-4 shrink-0" />
            {railExpanded && <span className="text-[12px] font-medium truncate">Save Pattern</span>}
          </button>

          <button
            type="button"
            onClick={onOpenDocs}
            title={!railExpanded ? 'Docs, MCP & Agent Skill' : undefined}
            className={`w-full h-8.5 rounded-md flex items-center text-fg-muted hover:text-fg hover:bg-subtle transition-colors ${
              railExpanded ? 'px-2.5 gap-2.5 justify-start' : 'justify-center'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            {railExpanded && <span className="text-[12px] font-medium truncate">Docs &amp; MCP</span>}
          </button>
        </div>
      </aside>

      {/* PROGRESSIVE-DISCLOSURE SINGLE PREFERENCE DRAWER */}
      {activeTab && activeRailMeta && (
        <section className="w-[296px] h-full bg-surface border-r border-border flex flex-col min-h-0 shrink-0 shadow-[4px_0_16px_rgba(15,23,42,0.04)]">
          {/* Drawer Header */}
          <div className="h-11 px-4 border-b border-border flex items-center justify-between shrink-0">
            <div className="min-w-0">
              <h2 className="font-studio-display text-[13px] font-semibold text-fg truncate">
                {activeRailMeta.label}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onChangeActiveTab(null)}
              title="Close preference drawer"
              className="w-6 h-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Drawer Content (Strictly ONLY the selected preference category) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* TAB 0: SPACIOUS INSERT SIDEBAR (BLANK CANVAS, UPLOAD, ELEMENTS, 13 CHARTS, ICONS) */}
            {activeTab === 'insert' && (
              <>
                {/* Blank Canvas + Upload Triggers */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={onAddBlankSlide}
                    className="w-full h-9 px-3 rounded-md bg-inverse text-inverse-fg hover:opacity-90 text-[12px] font-medium flex items-center justify-center gap-2 transition-opacity"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    <span>+ Add Blank Canvas Slide</span>
                  </button>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onTriggerUploadPhoto}
                      className="h-9 px-2 rounded-md bg-subtle border border-border hover:border-select text-fg text-[11.5px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-fg-muted" />
                      <span>Photo / PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={onTriggerUploadSvgVector}
                      title="Editable up to 5 colors; locked at 6+ colors"
                      className="h-9 px-2 rounded-md bg-subtle border border-border hover:border-select text-fg text-[11.5px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <PenTool className="w-3.5 h-3.5 text-fg-muted" />
                      <span>Vector SVG</span>
                    </button>
                  </div>
                </div>

                {/* Sub-tabs for spacious asset exploration */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-subtle rounded-lg border border-border">
                  {(
                    [
                      { id: 'elements', label: 'Elements' },
                      { id: 'charts', label: 'Charts (13)' },
                      { id: 'icons', label: 'Icons' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setInsertSubTab(st.id)}
                      className={`py-1.5 px-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        insertSubTab === st.id
                          ? 'bg-surface text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {insertSubTab === 'elements' && (
                  <div className="space-y-2.5">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                      Freeform Building Blocks
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={onInsertFreeText}
                        className="p-2.5 rounded-lg bg-subtle border border-border hover:border-select text-left space-y-1 transition-colors"
                      >
                        <Type className="w-4 h-4 text-fg" />
                        <div className="text-[12px] font-semibold text-fg">Text Box</div>
                        <div className="text-[10.5px] text-fg-subtle">Headline &amp; copy</div>
                      </button>

                      <button
                        type="button"
                        onClick={onInsertFreeShape}
                        className="p-2.5 rounded-lg bg-subtle border border-border hover:border-select text-left space-y-1 transition-colors"
                      >
                        <Square className="w-4 h-4 text-fg" />
                        <div className="text-[12px] font-semibold text-fg">Shape / Card</div>
                        <div className="text-[10.5px] text-fg-subtle">Solid or gradient</div>
                      </button>

                      <button
                        type="button"
                        onClick={onInsertPhotoFrame}
                        className="p-2.5 rounded-lg bg-subtle border border-border hover:border-select text-left space-y-1 transition-colors"
                      >
                        <ImageIcon className="w-4 h-4 text-fg" />
                        <div className="text-[12px] font-semibold text-fg">Photo Frame</div>
                        <div className="text-[10.5px] text-fg-subtle">Drag &amp; drop image</div>
                      </button>

                      <button
                        type="button"
                        onClick={onInsertColorPaletteBox}
                        className="p-2.5 rounded-lg bg-subtle border border-border hover:border-select text-left space-y-1 transition-colors"
                      >
                        <Palette className="w-4 h-4 text-fg" />
                        <div className="text-[12px] font-semibold text-fg">Color Palette</div>
                        <div className="text-[10.5px] text-fg-subtle">Auto HEX/RGB/CMYK</div>
                      </button>

                      <button
                        type="button"
                        onClick={onInsertTable}
                        className="p-2.5 rounded-lg bg-subtle border border-border hover:border-select text-left space-y-1 transition-colors"
                      >
                        <Table2 className="w-4 h-4 text-fg" />
                        <div className="text-[12px] font-semibold text-fg">Data Table</div>
                        <div className="text-[10.5px] text-fg-subtle">Editable rows &amp; cols</div>
                      </button>

                      <button
                        type="button"
                        onClick={onInsertIllustration}
                        className="p-2.5 rounded-lg bg-subtle border border-border hover:border-select text-left space-y-1 transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-fg" />
                        <div className="text-[12px] font-semibold text-fg">Illustration</div>
                        <div className="text-[10.5px] text-fg-subtle">Vector editorial art</div>
                      </button>
                    </div>
                    <p className="text-[11px] text-fg-subtle leading-relaxed pt-1">
                      Double-click any photo, SVG, icon, or illustration to crop or auto-trim
                      whitespace. Right-click objects for arrange, align, and grouping.
                    </p>
                  </div>
                )}

                {insertSubTab === 'charts' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                        Generic Chart Library
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeActiveTab('charts')}
                        className="text-[11px] font-medium text-select-text hover:underline"
                      >
                        Edit Data →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {GENERIC_CHART_CATALOG.map((preset) => (
                        <button
                          key={preset.kind}
                          type="button"
                          onClick={() => onInsertChartKind(preset.kind)}
                          className="p-2 rounded-md bg-subtle border border-border hover:border-select text-left transition-colors"
                        >
                          <div className="text-[11.5px] font-semibold text-fg truncate">
                            {preset.label}
                          </div>
                          <div className="text-[10px] text-fg-subtle truncate">
                            {preset.shortDesc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {insertSubTab === 'icons' && (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-fg-subtle absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={iconSearch}
                        onChange={(e) => setIconSearch(e.target.value)}
                        placeholder="Search vector icons..."
                        className="w-full h-8 pl-8 pr-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg placeholder:text-fg-subtle outline-none focus:border-select"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {filteredIcons.map((ic) => (
                        <button
                          key={ic.id}
                          type="button"
                          onClick={() => onInsertFreeIcon(ic.id)}
                          title={`Insert ${ic.label}`}
                          className="p-2 rounded-md bg-subtle border border-border hover:border-select flex flex-col items-center justify-center gap-1 transition-colors"
                        >
                          <div
                            className="w-6 h-6"
                            dangerouslySetInnerHTML={{
                              __html: buildFreeIconSvg(ic.id, dna.palette.textOnBg),
                            }}
                          />
                          <span className="text-[9.5px] text-fg-muted truncate w-full text-center">
                            {ic.label}
                          </span>
                        </button>
                      ))}
                    </div>
                    {filteredIcons.length === 0 && (
                      <div className="text-[11.5px] text-fg-subtle text-center py-4">
                        No matching icons. Try uploading a custom SVG vector above.
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* TAB 1: FORMAT, SOCIAL MEDIA TEMPLATES, CUSTOM SIZE (px/pt/cm/mm), PAGE NUMBERS & RTL */}
            {activeTab === 'size' && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-fg">
                      Deck &amp; Social Media Sizes
                    </span>
                    <span className="font-studio-mono text-[11px] text-fg-subtle">
                      {dimensions.ratioLabel || '16:9'}
                    </span>
                  </div>

                  {/* Platform Category Filter */}
                  <div className="flex flex-wrap gap-1">
                    {SIZE_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSizeCategory(cat)}
                        className={`px-2 py-0.5 text-[10.5px] font-medium rounded transition-colors ${
                          sizeCategory === cat
                            ? 'bg-inverse text-inverse-fg'
                            : 'bg-subtle text-fg-muted hover:text-fg'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 max-h-[230px] overflow-y-auto pr-0.5">
                    {filteredPresets.map((preset) => {
                      const active =
                        dimensions.width === preset.widthPx && dimensions.height === preset.heightPx;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            onChangeDimensions({
                              width: preset.widthPx,
                              height: preset.heightPx,
                              unit: sizeUnit,
                              presetId: preset.id,
                              ratioLabel: preset.ratioLabel,
                            });
                            setCustomW(String(pxToUnit(preset.widthPx, sizeUnit)));
                            setCustomH(String(pxToUnit(preset.heightPx, sizeUnit)));
                          }}
                          className={`px-2.5 py-2 rounded-md border text-left transition-colors ${
                            active
                              ? 'bg-inverse text-inverse-fg border-inverse'
                              : 'bg-subtle border-border text-fg hover:border-border-strong'
                          }`}
                        >
                          <div className="text-[11px] font-semibold truncate">{preset.label}</div>
                          <div
                            className={`font-studio-mono text-[9.5px] ${
                              active ? 'opacity-75' : 'text-fg-subtle'
                            }`}
                          >
                            {preset.widthPx}×{preset.heightPx} · {preset.ratioLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Dimensions + Units */}
                <div className="pt-3 border-t border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-fg">Custom Size</span>
                    <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded border border-border">
                      {(['px', 'pt', 'cm', 'mm'] as SizeUnit[]).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => handleUnitSwitch(u)}
                          className={`px-1.5 py-0.5 font-studio-mono text-[10.5px] rounded transition-colors ${
                            sizeUnit === u
                              ? 'bg-surface text-fg font-semibold shadow-xs'
                              : 'text-fg-muted hover:text-fg'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-fg-muted">Width ({sizeUnit})</span>
                      <input
                        type="number"
                        step="any"
                        value={customW}
                        onChange={(e) => setCustomW(e.target.value)}
                        className="w-full h-8 px-2 font-studio-mono text-[12px] bg-subtle border border-border rounded-md text-fg outline-none focus:border-select"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-fg-muted">Height ({sizeUnit})</span>
                      <input
                        type="number"
                        step="any"
                        value={customH}
                        onChange={(e) => setCustomH(e.target.value)}
                        className="w-full h-8 px-2 font-studio-mono text-[12px] bg-subtle border border-border rounded-md text-fg outline-none focus:border-select"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyCustomSize}
                    className="w-full h-8 bg-select hover:opacity-90 text-white text-[12px] font-medium rounded-md transition-opacity"
                  >
                    Apply Custom Dimensions
                  </button>
                </div>

                {/* FLEXIBLE PAGE NUMBERS */}
                <div className="pt-3 border-t border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-fg flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-fg-muted" />
                      <span>Page Numbers</span>
                    </span>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-fg">
                      <input
                        type="checkbox"
                        checked={effectivePageNumber.enabled}
                        onChange={(e) => onUpdatePageNumber({ enabled: e.target.checked })}
                        className="w-3.5 h-3.5 accent-select cursor-pointer"
                      />
                      <span>Show on Slide</span>
                    </label>
                  </div>

                  <div className="space-y-2">
                    <div className="space-y-1">
                      <span className="block text-[11px] text-fg-muted">Numbering Style</span>
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            { id: 'arabic', label: '1, 2, 3' },
                            { id: 'arabic-padded', label: '01, 02' },
                            { id: 'roman-lower', label: 'i, ii, iii' },
                            { id: 'roman-upper', label: 'I, II, III' },
                          ] as { id: PageNumberFormat; label: string }[]
                        ).map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() =>
                              onUpdatePageNumber({ enabled: true, format: fmt.id })
                            }
                            className={`h-7 font-studio-mono text-[10.5px] rounded border transition-colors ${
                              effectivePageNumber.format === fmt.id
                                ? 'bg-inverse text-inverse-fg border-inverse'
                                : 'bg-subtle border-border text-fg-muted hover:text-fg'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[11px] text-fg-muted">Position</span>
                        <select
                          value={effectivePageNumber.position}
                          onChange={(e) =>
                            onUpdatePageNumber({
                              position: e.target.value as PageNumberPosition,
                            })
                          }
                          className="w-full h-7.5 px-2 text-[11.5px] bg-subtle border border-border rounded text-fg outline-none focus:border-select"
                        >
                          <option value="bottom-right">Bottom Right</option>
                          <option value="bottom-center">Bottom Center</option>
                          <option value="bottom-left">Bottom Left</option>
                          <option value="top-right">Top Right</option>
                          <option value="top-left">Top Left</option>
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[11px] text-fg-muted">Restart At (Optional)</span>
                        <input
                          type="number"
                          min={1}
                          placeholder="Auto"
                          value={effectivePageNumber.restartAt ?? ''}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            onUpdatePageNumber({
                              restartAt: raw === '' ? undefined : Math.max(1, Number(raw) || 1),
                            });
                          }}
                          className="w-full h-7.5 px-2 font-studio-mono text-[11.5px] bg-subtle border border-border rounded text-fg outline-none focus:border-select"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 items-center">
                      <input
                        type="text"
                        value={effectivePageNumber.prefix || ''}
                        onChange={(e) => onUpdatePageNumber({ prefix: e.target.value })}
                        placeholder="Prefix (e.g. Page )"
                        className="h-7.5 px-2 text-[11px] bg-subtle border border-border rounded text-fg outline-none focus:border-select"
                      />
                      <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-fg-muted">
                        <input
                          type="checkbox"
                          checked={!!effectivePageNumber.showTotal}
                          onChange={(e) => onUpdatePageNumber({ showTotal: e.target.checked })}
                          className="w-3.5 h-3.5 accent-select cursor-pointer"
                        />
                        <span>Show Total (1 / 8)</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onApplyPageNumberToAll(true)}
                        className="h-7.5 px-2 rounded bg-subtle border border-border hover:border-fg text-[10.5px] font-medium text-fg transition-colors"
                      >
                        All (Hide Covers)
                      </button>
                      <button
                        type="button"
                        onClick={() => onApplyPageNumberToAll(false)}
                        className="h-7.5 px-2 rounded bg-subtle border border-border hover:border-fg text-[10.5px] font-medium text-fg transition-colors"
                      >
                        Apply to All Slides
                      </button>
                    </div>
                    <p className="text-[10.5px] text-fg-subtle leading-relaxed">
                      Tip: Set Intro slides to Roman (<code className="font-studio-mono">i, ii</code>)
                      and Main slides to Arabic (<code className="font-studio-mono">1, 2, 3</code>).
                      Numbering restarts automatically when format switches.
                    </p>
                  </div>
                </div>

                {/* Writing Direction: LTR / RTL */}
                <div className="pt-3 border-t border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-fg flex items-center gap-1.5">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-fg-muted" />
                      <span>Writing Direction (RTL)</span>
                    </span>
                    <span className="font-studio-mono text-[10.5px] text-fg-subtle uppercase">
                      {direction}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-subtle rounded-lg border border-border">
                    {(
                      [
                        { id: 'ltr', label: 'LTR · Left to Right' },
                        { id: 'rtl', label: 'RTL · Right to Left' },
                      ] as { id: TextDirection; label: string }[]
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onChangeDirection(d.id)}
                        className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          direction === d.id
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                  {direction === 'rtl' && (
                    <div className="p-2.5 rounded-md bg-subtle border border-border space-y-2">
                      <p className="text-[11px] text-fg-muted">
                        RTL mirrors layout coordinates and text alignment. Pair with an Arabic
                        Google Font:
                      </p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            loadAnyGoogleFont('Cairo');
                            onChangeDNA({ headingFont: 'Cairo', bodyFont: 'Cairo' });
                          }}
                          className="flex-1 h-7 text-[11px] font-medium rounded bg-surface border border-border hover:border-fg text-fg"
                        >
                          Use Cairo
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            loadAnyGoogleFont('IBM Plex Sans Arabic');
                            onChangeDNA({
                              headingFont: 'IBM Plex Sans Arabic',
                              bodyFont: 'IBM Plex Sans Arabic',
                            });
                          }}
                          className="flex-1 h-7 text-[11px] font-medium rounded bg-surface border border-border hover:border-fg text-fg"
                        >
                          IBM Plex Arabic
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: ARCHETYPE & CONTENT FORM */}
            {activeTab === 'archetype' && (
              <>
                <div className="space-y-2">
                  <span className="block text-[12px] font-semibold text-fg">Canvas Mode</span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-subtle rounded-lg border border-border">
                    {(
                      [
                        { id: 'presentation', label: 'Slide' },
                        { id: 'landing', label: 'Hero' },
                        { id: 'brand', label: 'Brand' },
                      ] as { id: CanvasMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeCanvasMode(m.id)}
                        className={`py-1.5 px-2 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          canvasMode === m.id
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {canvasMode === 'presentation' && (
                  <div className="space-y-2">
                    <span className="block text-[12px] font-semibold text-fg">Slide Archetype</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {ARCHETYPES.map((arch) => {
                        const active = archetype === arch;
                        return (
                          <button
                            key={arch}
                            type="button"
                            onClick={() => onChangeArchetype(arch)}
                            className={`px-2 py-2 text-[11.5px] font-medium rounded-md text-left transition-colors whitespace-nowrap truncate ${
                              active
                                ? 'bg-inverse text-inverse-fg'
                                : 'bg-subtle text-fg-muted hover:bg-muted hover:text-fg'
                            }`}
                          >
                            {ARCHETYPE_META[arch].shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-border space-y-3">
                  <span className="block text-[12px] font-semibold text-fg">
                    Context &amp; Content
                  </span>

                  <div className="space-y-1">
                    <label className="block text-[11.5px] font-medium text-fg-muted">
                      Slide Headline / Topic
                    </label>
                    <input
                      type="text"
                      value={contextSpec.customTitle}
                      onChange={(e) => onChangeContextSpec({ customTitle: e.target.value })}
                      placeholder="Optional custom title..."
                      className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg placeholder:text-fg-subtle focus:outline-none focus:border-select"
                    />
                  </div>

                  {(canvasMode === 'brand' ||
                    (canvasMode === 'presentation' && archetype === 'cover')) && (
                    <div className="space-y-1">
                      <label className="block text-[11.5px] font-medium text-fg-muted">
                        Brand Wordmark
                      </label>
                      <input
                        type="text"
                        value={contextSpec.brandName}
                        onChange={(e) => onChangeContextSpec({ brandName: e.target.value })}
                        placeholder="MODULA"
                        className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                      />
                    </div>
                  )}

                  {canvasMode === 'presentation' && archetype === 'divider' && (
                    <div className="space-y-1">
                      <label className="block text-[11.5px] font-medium text-fg-muted">
                        Chapter Number
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        value={contextSpec.chapterNumber}
                        onChange={(e) => onChangeContextSpec({ chapterNumber: e.target.value })}
                        placeholder="02"
                        className="w-full h-8.5 px-2.5 font-studio-mono text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                      />
                    </div>
                  )}

                  {canvasMode === 'presentation' && archetype === 'comparison' && (
                    <div className="space-y-1">
                      <label className="block text-[11.5px] font-medium text-fg-muted">
                        Comparison Mode
                      </label>
                      <select
                        value={contextSpec.comparisonMode}
                        onChange={(e) =>
                          onChangeContextSpec({ comparisonMode: e.target.value as ComparisonMode })
                        }
                        className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                      >
                        <option value="before-after">Before vs. After</option>
                        <option value="option-ab">Option A vs. Option B</option>
                        <option value="pros-cons">Pros vs. Cons</option>
                        <option value="tier-matrix">3-Tier Capability Matrix</option>
                      </select>
                    </div>
                  )}

                  {countMeta.show && structure === 'editorial' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-medium text-fg-muted">
                          {countMeta.label}
                        </span>
                        <span className="font-studio-mono text-[11.5px] font-semibold text-fg">
                          {clampedItemCount}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from(
                          { length: countMeta.max - countMeta.min + 1 },
                          (_, i) => countMeta.min + i
                        ).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => onChangeContextSpec({ itemCount: n })}
                            className={`flex-1 h-7 font-studio-mono text-[11.5px] font-medium rounded transition-colors ${
                              clampedItemCount === n
                                ? 'bg-inverse text-inverse-fg'
                                : 'bg-subtle text-fg-muted hover:bg-muted'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {renderPatternSelector()}
                </div>
              </>
            )}

            {/* TAB 3: LAYOUT GRID & BENTO */}
            {activeTab === 'layout' && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-fg">Structure Mode</span>
                    <span className="font-studio-mono text-[11px] text-fg-subtle">
                      {structure === 'bento' ? `N = ${bentoCount}` : 'Editorial'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-subtle rounded-lg border border-border">
                    <button
                      type="button"
                      onClick={() => onChangeStructure('editorial')}
                      className={`py-1.5 px-2 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        structure === 'editorial'
                          ? 'bg-surface text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      Editorial Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeStructure('bento')}
                      className={`py-1.5 px-2 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        structure === 'bento'
                          ? 'bg-surface text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      Bento Box
                    </button>
                  </div>

                  {structure === 'editorial' ? (
                    <div className="space-y-1.5">
                      <label className="block text-[11.5px] font-medium text-fg-muted">
                        Proportion System
                      </label>
                      <select
                        value={proportionSystem}
                        onChange={(e) => onChangeProportion(e.target.value as ProportionSystem)}
                        className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                      >
                        {PROPORTIONS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11.5px] font-medium text-fg-muted">
                            Box Count (N)
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onChangeBentoCount(Math.max(2, bentoCount - 1))}
                              className="w-6 h-6 flex items-center justify-center rounded border border-border text-fg hover:bg-subtle text-xs"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-studio-mono text-[12px] font-semibold text-fg">
                              {bentoCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => onChangeBentoCount(Math.min(12, bentoCount + 1))}
                              className="w-6 h-6 flex items-center justify-center rounded border border-border text-fg hover:bg-subtle text-xs"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={12}
                          step={1}
                          value={bentoCount}
                          onChange={(e) => onChangeBentoCount(Number(e.target.value))}
                          className="w-full accent-select cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-[11.5px] font-medium text-fg-muted">
                          Header Reservation
                        </span>
                        <div className="grid grid-cols-3 gap-1 p-1 bg-subtle rounded-lg border border-border">
                          {(['top', 'left', 'none'] as BentoHeaderPlacement[]).map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => onChangeBentoHeader(pos)}
                              className={`py-1 px-2 text-[11.5px] font-medium rounded-md capitalize transition-colors ${
                                bentoHeader === pos
                                  ? 'bg-surface text-fg shadow-xs'
                                  : 'text-fg-muted hover:text-fg'
                              }`}
                            >
                              {pos}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-border space-y-2">
                  <span className="block text-[12px] font-semibold text-fg">
                    Focal Point Preference
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FOCALS.map((fp) => {
                      const active = focalPreference === fp.value;
                      return (
                        <button
                          key={fp.value}
                          type="button"
                          onClick={() => onChangeFocal(fp.value)}
                          className={`px-2.5 py-2 text-[11.5px] font-medium rounded-md text-left transition-colors whitespace-nowrap truncate ${
                            active
                              ? 'bg-inverse text-inverse-fg'
                              : 'bg-subtle text-fg-muted hover:bg-muted hover:text-fg'
                          }`}
                        >
                          {fp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* TAB 4: COLORS (HYBRID 2,048+ PALETTES) */}
            {activeTab === 'colors' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-fg">60-30-10 Color Engine</span>
                  <button
                    type="button"
                    onClick={() => onToggleLock('colors')}
                    className={`flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                      locks.colors
                        ? 'bg-inverse text-inverse-fg'
                        : 'text-fg-subtle hover:text-fg hover:bg-subtle'
                    }`}
                  >
                    {locks.colors ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    <span>{locks.colors ? 'Locked' : 'Lock'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 bg-subtle rounded-lg border border-border">
                  {(['auto', 'custom'] as ColorMode[]).map((cm) => (
                    <button
                      key={cm}
                      type="button"
                      onClick={() => onChangeDNA({ colorMode: cm })}
                      className={`py-1.5 px-2 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        dna.colorMode === cm
                          ? 'bg-surface text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      {cm === 'auto' ? 'Auto Harmony' : 'Custom Brand Hex'}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="flex h-8 w-full rounded-md overflow-hidden border border-border">
                    <div
                      style={{ width: '60%', backgroundColor: dna.palette.background }}
                      title={`60% Canvas: ${dna.palette.background}`}
                    />
                    <div
                      style={{ width: '30%', backgroundColor: dna.palette.surface }}
                      title={`30% Surface: ${dna.palette.surface}`}
                    />
                    <div
                      style={{ width: '10%', backgroundColor: dna.palette.accent }}
                      title={`10% Accent: ${dna.palette.accent}`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] text-fg-subtle font-studio-mono">
                    <span>{dna.palette.background}</span>
                    <span>{dna.palette.surface}</span>
                    <span>{dna.palette.accent}</span>
                  </div>
                  <div className="text-[11px] text-fg-subtle">
                    WCAG AA/AAA · Canvas {bgContrast}:1 · Accent {accentContrast}:1
                  </div>
                </div>

                {/* DIRECT MAIN CANVAS BACKGROUND PICKER */}
                <div className="p-2.5 rounded-lg bg-subtle/70 border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-fg">
                      Main Canvas Background
                    </span>
                    {(dna.customBackgroundHex || dna.backgroundGradient) && (
                      <button
                        type="button"
                        onClick={() => onChangeCanvasBackground(undefined, false)}
                        className="text-[10.5px] text-fg-muted hover:text-fg"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={
                        /^#[0-9a-fA-F]{6}$/.test(dna.palette.background)
                          ? dna.palette.background
                          : '#FFFFFF'
                      }
                      onChange={(e) =>
                        onChangeCanvasBackground(e.target.value.toUpperCase(), false)
                      }
                      className="w-8 h-8 rounded border border-border cursor-pointer shrink-0 p-0.5 bg-surface"
                    />
                    <input
                      type="text"
                      value={dna.palette.background}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
                          const norm = raw.startsWith('#') ? raw.toUpperCase() : `#${raw.toUpperCase()}`;
                          onChangeCanvasBackground(norm, false);
                        }
                      }}
                      className="flex-1 min-w-0 h-8 px-2 font-studio-mono text-[11.5px] bg-surface border border-border rounded-md text-fg focus:outline-none focus:border-select uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeCanvasBackground(dna.palette.background, true)}
                      title="Apply this background color to all pages"
                      className="h-8 px-2 rounded-md bg-surface border border-border hover:bg-muted text-[10.5px] font-medium text-fg whitespace-nowrap shrink-0"
                    >
                      All Pages
                    </button>
                  </div>
                </div>

                {dna.colorMode === 'auto' ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={onShuffleColors}
                      className="w-full h-9 flex items-center justify-center gap-2 text-[12.5px] font-medium bg-select hover:opacity-90 text-white rounded-md transition-opacity"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Shuffle Rich Colors</span>
                    </button>
                    <p className="text-[11px] text-fg-subtle leading-relaxed">
                      Hybrid color engine cycles through 2,048+ curated &amp; golden-angle procedural
                      palettes with automatic contrast validation.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dna.customBrandHex.map((hex, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="color"
                          value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#2563EB'}
                          onChange={(e) => handleHexChange(idx, e.target.value.toUpperCase())}
                          className="w-8 h-8 rounded border border-border cursor-pointer shrink-0 p-0.5 bg-surface"
                        />
                        <input
                          type="text"
                          value={hex}
                          onChange={(e) => handleHexChange(idx, e.target.value)}
                          placeholder="#2563EB"
                          className="flex-1 h-8 px-2 font-studio-mono text-[11.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                        />
                        <span className="text-[10.5px] text-fg-subtle w-12 shrink-0">
                          {idx === 0 ? 'Primary' : idx === 1 ? 'Surface' : 'Alt'}
                        </span>
                        {dna.customBrandHex.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveBrandHex(idx)}
                            className="p-1 text-fg-subtle hover:text-danger"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    {dna.customBrandHex.length < 3 && (
                      <button
                        type="button"
                        onClick={handleAddBrandHex}
                        className="w-full h-8 flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-fg-muted border border-dashed border-border-strong hover:border-fg hover:text-fg rounded-md transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Brand Hex ({dna.customBrandHex.length}/3)</span>
                      </button>
                    )}
                  </div>
                )}

                {/* SAVED BRAND PALETTES (Persisted & Reusable Across All Pages & Canvas Elements) */}
                <div className="pt-3 border-t border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-semibold text-fg">
                      Saved Palettes ({savedPalettes.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveColorPalette(`Deck Palette ${savedPalettes.length + 1}`, [
                          dna.palette.accent,
                          dna.palette.accentSoft,
                          dna.palette.background,
                          dna.palette.surface,
                          dna.palette.textOnBg,
                        ])
                      }
                      className="h-6 px-2 rounded bg-subtle border border-border hover:bg-muted text-[10.5px] font-medium text-fg flex items-center gap-1"
                    >
                      <BookmarkPlus className="w-3 h-3" />
                      <span>Save Current</span>
                    </button>
                  </div>

                  {savedPalettes.length === 0 ? (
                    <p className="text-[11px] text-fg-subtle leading-relaxed">
                      Customize any Color Palette on the canvas and click Save to reuse its colors across all pages and elements.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {savedPalettes.map((pal) => (
                        <div
                          key={pal.id}
                          className="p-2 rounded-lg bg-subtle/60 border border-border space-y-2"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-fg truncate">
                              {pal.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteSavedPalette(pal.id)}
                              title="Delete Saved Palette"
                              className="h-5 w-5 rounded flex items-center justify-center text-fg-subtle hover:text-danger hover:bg-subtle shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            {pal.colors.map((hex, cIdx) => (
                              <button
                                key={`${pal.id}-${cIdx}`}
                                type="button"
                                onClick={() => onApplySavedColorToSelection(hex)}
                                title={
                                  selectedElement
                                    ? `Apply ${hex} to selected element`
                                    : `${hex} (select an element to apply)`
                                }
                                className="flex-1 h-6 rounded border border-border/70 hover:scale-105 transition-transform"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => onApplyPaletteColorsToSlide(pal.colors, pal.name)}
                              className="h-6 rounded bg-surface border border-border hover:bg-muted text-[10px] font-medium text-fg"
                            >
                              Apply Slide
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyPaletteColorsToAllSlides(pal.colors, pal.name)}
                              className="h-6 rounded bg-select-soft text-select-text hover:opacity-90 text-[10px] font-semibold"
                            >
                              All Pages
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 5: FULL GOOGLE FONTS TYPOGRAPHY */}
            {activeTab === 'typography' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-fg">Google Fonts Studio</span>
                  <button
                    type="button"
                    onClick={() => onToggleLock('fonts')}
                    className={`flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                      locks.fonts
                        ? 'bg-inverse text-inverse-fg'
                        : 'text-fg-subtle hover:text-fg hover:bg-subtle'
                    }`}
                  >
                    {locks.fonts ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    <span>{locks.fonts ? 'Locked' : 'Lock'}</span>
                  </button>
                </div>

                {/* Curated Pairings (Deck-wide or Transfer to Selected Bento/Editorial Element) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11.5px] font-medium text-fg-muted">
                      Bento &amp; Editorial Font Pairings
                    </label>
                    {selectedElement && (
                      <button
                        type="button"
                        onClick={onDetachSelectedText}
                        title="Detach text from selected box into a freeform movable text layer"
                        className="flex items-center gap-1 text-[10.5px] font-medium text-select-text hover:underline"
                      >
                        <MoveUpRight className="w-3 h-3" />
                        <span>Detach Text</span>
                      </button>
                    )}
                  </div>
                  <select
                    value={activePairingId}
                    onChange={(e) => {
                      const found = CURATED_FONT_PAIRINGS.find((p) => p.id === e.target.value);
                      if (found) {
                        loadAnyGoogleFont(found.heading);
                        loadAnyGoogleFont(found.body);
                        onChangeDNA({ headingFont: found.heading, bodyFont: found.body });
                      }
                    }}
                    className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                  >
                    {CURATED_FONT_PAIRINGS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                    {activePairingId === 'custom' && (
                      <option value="custom">
                        Custom: {dna.headingFont} + {dna.bodyFont}
                      </option>
                    )}
                  </select>

                  {selectedElement && (
                    <button
                      type="button"
                      onClick={() => onApplyPairingToSelected(dna.headingFont, dna.bodyFont)}
                      className="w-full h-7.5 px-2.5 rounded-md bg-subtle border border-border hover:border-select text-[11px] font-medium text-fg flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Shapes className="w-3 h-3 text-fg-muted" />
                      <span>Apply Pairing to Selected Object Only</span>
                    </button>
                  )}
                </div>

                {/* Target Slot Toggle: Heading vs Body */}
                <div className="grid grid-cols-2 gap-1 p-1 bg-subtle rounded-lg border border-border">
                  <button
                    type="button"
                    onClick={() => setFontTarget('heading')}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-colors truncate ${
                      fontTarget === 'heading'
                        ? 'bg-surface text-fg shadow-xs'
                        : 'text-fg-muted hover:text-fg'
                    }`}
                  >
                    Heading: {dna.headingFont}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontTarget('body')}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-colors truncate ${
                      fontTarget === 'body'
                        ? 'bg-surface text-fg shadow-xs'
                        : 'text-fg-muted hover:text-fg'
                    }`}
                  >
                    Body: {dna.bodyFont}
                  </button>
                </div>

                {/* Load ANY of Google Fonts' 1,700+ fonts on demand */}
                <div className="space-y-1.5 p-2.5 rounded-md bg-subtle border border-border">
                  <span className="block text-[11px] font-semibold text-fg">
                    Load Any Google Font (1,700+ Families)
                  </span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customFontInput}
                      onChange={(e) => setCustomFontInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customFontInput.trim()) {
                          handleApplyFont(customFontInput);
                          setCustomFontInput('');
                        }
                      }}
                      placeholder="e.g. Syne, Clash, Tajawal..."
                      className="flex-1 h-7.5 px-2 text-[11.5px] bg-surface border border-border rounded text-fg placeholder:text-fg-subtle outline-none focus:border-select"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (customFontInput.trim()) {
                          handleApplyFont(customFontInput);
                          setCustomFontInput('');
                        }
                      }}
                      className="h-7.5 px-2.5 bg-inverse text-inverse-fg text-[11px] font-medium rounded hover:opacity-90 whitespace-nowrap"
                    >
                      Apply
                    </button>
                  </div>
                </div>

                {/* Searchable 160+ Curated Google Fonts Browser */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-fg-subtle absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fontSearch}
                      onChange={(e) => setFontSearch(e.target.value)}
                      placeholder="Search 160+ curated fonts..."
                      className="w-full h-8 pl-8 pr-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg placeholder:text-fg-subtle outline-none focus:border-select"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {FONT_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFontCategory(cat.id)}
                        className={`px-2 py-0.5 text-[10.5px] font-medium rounded transition-colors ${
                          fontCategory === cat.id
                            ? 'bg-inverse text-inverse-fg'
                            : 'bg-subtle text-fg-muted hover:text-fg'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-[240px] overflow-y-auto border border-border rounded-md divide-y divide-border bg-bg">
                    {filteredFonts.map((font) => {
                      const currentFont = fontTarget === 'heading' ? dna.headingFont : dna.bodyFont;
                      const isActive = currentFont === font.family;
                      return (
                        <button
                          key={font.family}
                          type="button"
                          onClick={() => handleApplyFont(font.family)}
                          className={`w-full px-2.5 py-2 flex items-center justify-between text-left transition-colors ${
                            isActive ? 'bg-select-soft text-select-text font-semibold' : 'hover:bg-subtle text-fg'
                          }`}
                        >
                          <span className="text-[12px] truncate">{font.family}</span>
                          <span className="font-studio-mono text-[10px] text-fg-subtle capitalize shrink-0 ml-2">
                            {font.category.replace('-serif', '')}
                          </span>
                        </button>
                      );
                    })}
                    {filteredFonts.length === 0 && (
                      <div className="p-3 text-[11.5px] text-fg-subtle text-center space-y-2">
                        <div>Not in quick list — load directly from Google Fonts:</div>
                        <button
                          type="button"
                          onClick={() => {
                            handleApplyFont(fontSearch);
                            setFontSearch('');
                          }}
                          className="px-2.5 py-1 bg-select text-white rounded text-[11px] font-medium"
                        >
                          Load &ldquo;{fontSearch.trim()}&rdquo;
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Modular Type Scale */}
                <div className="pt-2 border-t border-border space-y-1">
                  <label className="block text-[11.5px] font-medium text-fg-muted">
                    Modular Type Scale
                  </label>
                  <select
                    value={dna.typeScale}
                    onChange={(e) =>
                      onChangeDNA({ typeScale: Number(e.target.value) as TypeScaleRatio })
                    }
                    className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                  >
                    <option value={1.2}>1.200 · Minor Third (Compact)</option>
                    <option value={1.25}>1.250 · Major Third (Balanced)</option>
                    <option value={1.333}>1.333 · Perfect Fourth (Editorial)</option>
                  </select>
                </div>
              </>
            )}

            {/* TAB 6: VISUAL DNA & GEOMETRY */}
            {activeTab === 'dna' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-fg">Visual DNA &amp; Grid</span>
                  <button
                    type="button"
                    onClick={() => onToggleLock('dna')}
                    className={`flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                      locks.dna
                        ? 'bg-inverse text-inverse-fg'
                        : 'text-fg-subtle hover:text-fg hover:bg-subtle'
                    }`}
                  >
                    {locks.dna ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    <span>{locks.dna ? 'Locked' : 'Lock'}</span>
                  </button>
                </div>

                {canOverrideDNA && (
                  <label className="flex items-center justify-between py-2 px-2.5 bg-subtle border border-border rounded-md cursor-pointer">
                    <span className="text-[11.5px] font-medium text-fg-muted">
                      Override Deck Style on Slide
                    </span>
                    <input
                      type="checkbox"
                      checked={overrideDNA}
                      onChange={(e) => onToggleOverrideDNA(e.target.checked)}
                      className="accent-select w-4 h-4 cursor-pointer"
                    />
                  </label>
                )}

                <div className="space-y-1">
                  <label className="block text-[11.5px] font-medium text-fg-muted">
                    Aesthetic Preset
                  </label>
                  <select
                    value={dna.aesthetic}
                    onChange={(e) => onChangeDNA({ aesthetic: e.target.value as AestheticStyle })}
                    className="w-full h-8.5 px-2.5 text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                  >
                    {AESTHETICS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11.5px] font-medium text-fg-muted">Surface Style</span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-subtle rounded-lg border border-border">
                    {SURFACES.map((sf) => (
                      <button
                        key={sf.value}
                        type="button"
                        onClick={() => onChangeDNA({ surfaceStyle: sf.value })}
                        className={`py-1 px-2 text-[11.5px] font-medium rounded-md transition-colors ${
                          dna.surfaceStyle === sf.value
                            ? 'bg-surface text-fg shadow-xs'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        {sf.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11.5px] text-fg-muted">
                      <span>Corner Radius</span>
                      <span className="font-studio-mono text-fg">{dna.cornerRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={4}
                      value={dna.cornerRadius}
                      onChange={(e) => onChangeDNA({ cornerRadius: Number(e.target.value) })}
                      className="w-full accent-select cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11.5px] text-fg-muted">
                      <span>Safe Margin</span>
                      <span className="font-studio-mono text-fg">{dna.margin}px</span>
                    </div>
                    <input
                      type="range"
                      min={48}
                      max={96}
                      step={8}
                      value={dna.margin}
                      onChange={(e) => onChangeDNA({ margin: Number(e.target.value) })}
                      className="w-full accent-select cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11.5px] text-fg-muted">
                      <span>Grid Gutter</span>
                      <span className="font-studio-mono text-fg">{dna.gutter}px</span>
                    </div>
                    <input
                      type="range"
                      min={16}
                      max={32}
                      step={8}
                      value={dna.gutter}
                      onChange={(e) => onChangeDNA({ gutter: Number(e.target.value) })}
                      className="w-full accent-select cursor-pointer"
                    />
                  </div>
                </div>
              </>
            )}

            {/* TAB 7: DATA VISUALIZATION & SMART CUSTOM SVG CHARTS (WITH PRE-UPLOAD GUIDE) */}
            {activeTab === 'charts' && (
              <>
                {!activeChartElement ? (
                  <div className="p-3.5 rounded-lg bg-subtle border border-border space-y-3">
                    <div className="space-y-1">
                      <h3 className="text-[12.5px] font-semibold text-fg">
                        Add Interactive Data Chart
                      </h3>
                      <p className="text-[11.5px] text-fg-muted leading-relaxed">
                        Insert a live editable chart box (Bar, Line, Area, Donut, Funnel, or your
                        own custom SVG chart) onto the current slide.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onAddChartElement}
                      className="w-full h-9 bg-select hover:opacity-90 text-white text-[12px] font-medium rounded-md flex items-center justify-center gap-1.5 transition-opacity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Insert Chart Box</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Chart Type Switcher */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-fg">Chart Type</span>
                        <button
                          type="button"
                          onClick={onAddChartElement}
                          className="text-[11px] font-medium text-select-text hover:underline"
                        >
                          + Add Another
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {CHART_KINDS.map((ck) => {
                          const currentKind = activeChartElement.content.chartKind || 'bar';
                          const active = currentKind === ck.id;
                          return (
                            <button
                              key={ck.id}
                              type="button"
                              onClick={() =>
                                onUpdateElementContent(activeChartElement.id, { chartKind: ck.id })
                              }
                              className={`py-1.5 px-2 text-[11.5px] font-medium rounded-md transition-colors ${
                                active
                                  ? 'bg-inverse text-inverse-fg'
                                  : 'bg-subtle text-fg-muted hover:text-fg'
                              }`}
                            >
                              {ck.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Data Table Editor */}
                    <div className="pt-3 border-t border-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-fg">Chart Data Table</span>
                        <button
                          type="button"
                          onClick={() => {
                            const existing = activeChartElement.content.bars || [];
                            const nextIdx = existing.length + 1;
                            onUpdateElementContent(activeChartElement.id, {
                              bars: [
                                ...existing,
                                { label: `Item ${nextIdx}`, value: 64, displayValue: '64%' },
                              ],
                            });
                          }}
                          className="h-6 px-2 text-[11px] font-medium rounded bg-subtle hover:bg-muted text-fg flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Row</span>
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {(activeChartElement.content.bars || []).map((row, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-[1fr_54px_56px_22px] gap-1 items-center"
                          >
                            <input
                              type="text"
                              value={row.label}
                              onChange={(e) => {
                                const next = [...(activeChartElement.content.bars || [])];
                                next[idx] = { ...next[idx], label: e.target.value };
                                onUpdateElementContent(activeChartElement.id, { bars: next });
                              }}
                              placeholder="Label"
                              className="h-7 px-1.5 text-[11px] bg-subtle border border-border rounded text-fg outline-none focus:border-select"
                            />
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={row.value}
                              onChange={(e) => {
                                const v = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                                const next = [...(activeChartElement.content.bars || [])];
                                next[idx] = { ...next[idx], value: v, displayValue: `${v}%` };
                                onUpdateElementContent(activeChartElement.id, { bars: next });
                              }}
                              title="Numeric value (1-100)"
                              className="h-7 px-1.5 font-studio-mono text-[11px] bg-subtle border border-border rounded text-fg outline-none focus:border-select"
                            />
                            <input
                              type="text"
                              value={row.displayValue}
                              onChange={(e) => {
                                const next = [...(activeChartElement.content.bars || [])];
                                next[idx] = { ...next[idx], displayValue: e.target.value };
                                onUpdateElementContent(activeChartElement.id, { bars: next });
                              }}
                              placeholder="Display"
                              className="h-7 px-1.5 font-studio-mono text-[11px] bg-subtle border border-border rounded text-fg outline-none focus:border-select"
                            />
                            <button
                              type="button"
                              disabled={(activeChartElement.content.bars || []).length <= 1}
                              onClick={() => {
                                const next = (activeChartElement.content.bars || []).filter(
                                  (_, i) => i !== idx
                                );
                                onUpdateElementContent(activeChartElement.id, { bars: next });
                              }}
                              className="h-7 w-5.5 flex items-center justify-center text-fg-subtle hover:text-danger disabled:opacity-30"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* UPLOAD CUSTOM SVG CHART + MANDATORY PRE-UPLOAD GUIDE */}
                    <div className="pt-3 border-t border-border space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-fg">
                          Custom SVG Chart Upload
                        </span>
                        <button
                          type="button"
                          onClick={() => setSvgGuideOpen((v) => !v)}
                          className="text-[11px] text-select-text font-medium flex items-center gap-1 hover:underline"
                        >
                          <Info className="w-3 h-3" />
                          <span>{svgGuideOpen ? 'Hide Guide' : 'Show Guide'}</span>
                        </button>
                      </div>

                      {/* Mandatory Pre-Upload Instructions Guide */}
                      {svgGuideOpen && (
                        <div className="p-3 rounded-md bg-subtle border border-border space-y-2.5 text-[11px] leading-relaxed">
                          <div className="font-semibold text-fg">
                            Before You Upload — How Smart SVG Binding Works
                          </div>
                          <div className="space-y-1.5 text-fg-muted">
                            <p>
                              <strong className="text-fg">1. Auto-Detect Mode:</strong> Upload any
                              standard bar, ring, or line chart SVG. Modula automatically detects
                              bars (<code className="font-studio-mono text-fg">&lt;rect&gt;</code>),
                              donut rings (<code className="font-studio-mono text-fg">&lt;circle&gt;</code>),
                              or sparklines and resizes them to your table data.
                            </p>
                            <p>
                              <strong className="text-fg">2. Figma Precision Layer IDs:</strong> For
                              custom artistic shapes, name your layers in Figma before exporting
                              SVG (enable <em>Include &ldquo;id&rdquo; attribute</em>):
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5 font-studio-mono text-[10px]">
                              {['bar-1..N', 'label-1..N', 'value-1..N', 'ring-1'].map((tag) => (
                                <span
                                  key={tag}
                                  className="px-1.5 py-0.5 rounded bg-surface border border-border text-fg"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={downloadSampleFigmaChartSvg}
                            className="w-full h-7.5 px-2.5 rounded border border-border bg-surface hover:border-fg text-fg text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Download className="w-3 h-3" />
                            <span>Download Sample Figma-Ready SVG</span>
                          </button>
                        </div>
                      )}

                      <input
                        ref={svgFileInputRef}
                        type="file"
                        accept=".svg,image/svg+xml"
                        onChange={handleSvgFileChange}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => svgFileInputRef.current?.click()}
                        className="w-full h-9 rounded-md border border-dashed border-border-strong hover:border-select bg-bg hover:bg-subtle text-fg text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {activeChartElement.content.customSvgChart
                            ? 'Replace Custom SVG File'
                            : 'Upload Custom Chart (.svg)'}
                        </span>
                      </button>

                      {svgUploadError && (
                        <div className="text-[11px] text-danger font-medium">{svgUploadError}</div>
                      )}

                      {activeChartElement.content.customSvgChart && (
                        <div className="p-2.5 rounded-md bg-subtle border border-border space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                              <span className="text-[11.5px] font-semibold text-fg truncate">
                                {activeChartElement.content.customSvgChart.fileName}
                              </span>
                            </div>
                            <span className="font-studio-mono text-[10px] px-1.5 py-0.5 rounded bg-surface border border-border text-fg-muted shrink-0">
                              {activeChartElement.content.customSvgChart.detectedMode} ·{' '}
                              {activeChartElement.content.customSvgChart.boundCount} bound
                            </span>
                          </div>

                          <label className="flex items-center justify-between cursor-pointer text-[11.5px] text-fg-muted">
                            <span>Sync Colors to Slide Palette</span>
                            <input
                              type="checkbox"
                              checked={activeChartElement.content.customSvgChart.syncPalette}
                              onChange={(e) =>
                                onUpdateElementContent(activeChartElement.id, {
                                  customSvgChart: {
                                    ...activeChartElement.content.customSvgChart!,
                                    syncPalette: e.target.checked,
                                  },
                                })
                              }
                              className="w-3.5 h-3.5 accent-select cursor-pointer"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateElementContent(activeChartElement.id, {
                                chartKind: 'bar',
                                customSvgChart: undefined,
                              })
                            }
                            className="w-full h-7 text-[11px] font-medium text-danger hover:bg-danger-soft rounded transition-colors"
                          >
                            Remove Custom SVG &amp; Revert to Native Chart
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
