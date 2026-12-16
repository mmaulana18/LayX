import React, { useMemo, useState } from 'react';
import {
  Lock,
  Unlock,
  Shuffle,
  Plus,
  X,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AestheticStyle,
  AgendaTopology,
  BentoHeaderPlacement,
  BrandTopology,
  CanvasMode,
  ClosingTopology,
  ColorMode,
  ComparisonMode,
  ComparisonTopology,
  ContentTopology,
  ContextSpec,
  CoverTopology,
  DividerTopology,
  FocalPreference,
  InfographicTopology,
  LandingTopology,
  LayoutLocks,
  LayoutStructure,
  ProportionSystem,
  QuoteTopology,
  SlideArchetype,
  SurfaceStyle,
  TimelineTopology,
  TypeScaleRatio,
  VisualDNA,
} from '../types/layout';
import { ARCHETYPE_META } from '../engine/layoutGenerator';
import { contrastRatio } from '../engine/colorEngine';
import {
  CURATED_FONT_PAIRINGS,
  GOOGLE_FONTS_CATALOG,
  loadGoogleFont,
} from '../engine/typographyEngine';

interface ControlPanelProps {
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
}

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
}) => {
  const [fontPickerTarget, setFontPickerTarget] = useState<'heading' | 'body' | null>(null);
  const [fontSearch, setFontSearch] = useState('');

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    if (!q) return GOOGLE_FONTS_CATALOG;
    return GOOGLE_FONTS_CATALOG.filter(
      (f) => f.family.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [fontSearch]);

  const activePairingId = useMemo(() => {
    const match = CURATED_FONT_PAIRINGS.find(
      (p) => p.heading === dna.headingFont && p.body === dna.bodyFont
    );
    return match ? match.id : 'custom';
  }, [dna.headingFont, dna.bodyFont]);

  const accentContrast = contrastRatio(dna.palette.accent, dna.palette.textOnAccent).toFixed(1);
  const bgContrast = contrastRatio(dna.palette.background, dna.palette.textOnBg).toFixed(1);
  const countMeta = getItemCountMeta(canvasMode, archetype);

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

  const clampedItemCount = Math.max(
    countMeta.min,
    Math.min(countMeta.max, contextSpec.itemCount)
  );

  const renderPatternSelector = () => {
    if (structure === 'bento') return null;

    if (canvasMode === 'landing') {
      return (
        <div className="space-y-1.5">
          <label className="block text-[12px] font-medium text-fg-muted">Hero Pattern</label>
          <select
            value={contextSpec.landingTopology}
            onChange={(e) =>
              onChangeContextSpec({ landingTopology: e.target.value as LandingTopology })
            }
            className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
          >
            <option value="auto">Auto Generate (Unlimited Variations)</option>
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
          <label className="block text-[12px] font-medium text-fg-muted">Sheet Pattern</label>
          <select
            value={contextSpec.brandTopology}
            onChange={(e) =>
              onChangeContextSpec({ brandTopology: e.target.value as BrandTopology })
            }
            className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
          >
            <option value="auto">Auto Generate (Unlimited Variations)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Timeline Pattern</label>
            <select
              value={contextSpec.timelineTopology}
              onChange={(e) =>
                onChangeContextSpec({ timelineTopology: e.target.value as TimelineTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Timelines)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Comparison Pattern</label>
            <select
              value={contextSpec.comparisonTopology}
              onChange={(e) =>
                onChangeContextSpec({ comparisonTopology: e.target.value as ComparisonTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Variations)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Data Layout Pattern</label>
            <select
              value={contextSpec.infographicTopology}
              onChange={(e) =>
                onChangeContextSpec({ infographicTopology: e.target.value as InfographicTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Data Layouts)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Agenda Pattern</label>
            <select
              value={contextSpec.agendaTopology}
              onChange={(e) =>
                onChangeContextSpec({ agendaTopology: e.target.value as AgendaTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Variations)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Cover Pattern</label>
            <select
              value={contextSpec.coverTopology}
              onChange={(e) =>
                onChangeContextSpec({ coverTopology: e.target.value as CoverTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Covers)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Content Pattern</label>
            <select
              value={contextSpec.contentTopology}
              onChange={(e) =>
                onChangeContextSpec({ contentTopology: e.target.value as ContentTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Variations)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Divider Pattern</label>
            <select
              value={contextSpec.dividerTopology}
              onChange={(e) =>
                onChangeContextSpec({ dividerTopology: e.target.value as DividerTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Variations)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Quote Pattern</label>
            <select
              value={contextSpec.quoteTopology}
              onChange={(e) =>
                onChangeContextSpec({ quoteTopology: e.target.value as QuoteTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Variations)</option>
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
            <label className="block text-[12px] font-medium text-fg-muted">Closing Pattern</label>
            <select
              value={contextSpec.closingTopology}
              onChange={(e) =>
                onChangeContextSpec({ closingTopology: e.target.value as ClosingTopology })
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              <option value="auto">Auto Generate (Unlimited Variations)</option>
              <option value="cta-takeaways">CTA Split + Takeaways</option>
              <option value="centered-summary">Centered CTA + Summary Row</option>
              <option value="visual-contact">Visual Anchor + Contact CTA</option>
              <option value="action-grid">Action & Contact Grid</option>
            </select>
          </div>
        );
    }
  };

  return (
    <aside className="w-[316px] shrink-0 bg-bg border-r border-border h-full overflow-y-auto">
      <div className="divide-y divide-border">
        {/* SECTION 0: CANVAS FORMAT */}
        <section className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-studio-display text-[13px] font-semibold text-fg">
              Canvas Format
            </h2>
            <span className="font-studio-mono text-[11px] text-fg-subtle">16:9</span>
          </div>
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
        </section>

        {/* SECTION 1: SLIDE ARCHETYPE (Presentation Mode) */}
        {canvasMode === 'presentation' && (
          <section className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-studio-display text-[13px] font-semibold text-fg">
                Slide Archetype
              </h2>
              <span className="text-[11px] text-fg-subtle">{ARCHETYPE_META[archetype].shortLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {ARCHETYPES.map((arch) => {
                const active = archetype === arch;
                return (
                  <button
                    key={arch}
                    type="button"
                    onClick={() => onChangeArchetype(arch)}
                    className={`px-2 py-2 text-[12px] font-medium rounded-md text-left transition-colors whitespace-nowrap truncate ${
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
          </section>
        )}

        {/* SECTION 1B: DYNAMIC CONTEXT & CONTENT FORM */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-studio-display text-[13px] font-semibold text-fg">
              Context & Content Form
            </h2>
            <span className="text-[11px] text-fg-subtle">Strict Context</span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-title-input" className="block text-[12px] font-medium text-fg-muted">
              Slide Headline / Topic
            </label>
            <input
              id="custom-title-input"
              type="text"
              value={contextSpec.customTitle}
              onChange={(e) => onChangeContextSpec({ customTitle: e.target.value })}
              placeholder={
                archetype === 'timeline'
                  ? 'e.g. 2026 Product Launch Roadmap'
                  : archetype === 'comparison'
                  ? 'e.g. Plan A vs. Enterprise Architecture'
                  : 'Optional custom title...'
              }
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg placeholder:text-fg-subtle focus:outline-none focus:border-select"
            />
          </div>

          {(canvasMode === 'brand' || (canvasMode === 'presentation' && archetype === 'cover')) && (
            <div className="space-y-1.5">
              <label htmlFor="brand-name-input" className="block text-[12px] font-medium text-fg-muted">
                Brand Wordmark
              </label>
              <input
                id="brand-name-input"
                type="text"
                value={contextSpec.brandName}
                onChange={(e) => onChangeContextSpec({ brandName: e.target.value })}
                placeholder="MODULA"
                className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
              />
            </div>
          )}

          {canvasMode === 'presentation' && archetype === 'divider' && (
            <div className="space-y-1.5">
              <label htmlFor="chapter-num-input" className="block text-[12px] font-medium text-fg-muted">
                Chapter Number
              </label>
              <input
                id="chapter-num-input"
                type="text"
                maxLength={4}
                value={contextSpec.chapterNumber}
                onChange={(e) => onChangeContextSpec({ chapterNumber: e.target.value })}
                placeholder="02"
                className="w-full h-9 px-2.5 font-studio-mono text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
              />
            </div>
          )}

          {canvasMode === 'presentation' && archetype === 'comparison' && (
            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-fg-muted">Comparison Type</label>
              <select
                value={contextSpec.comparisonMode}
                onChange={(e) =>
                  onChangeContextSpec({ comparisonMode: e.target.value as ComparisonMode })
                }
                className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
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
                <span className="text-[12px] font-medium text-fg-muted">{countMeta.label}</span>
                <span className="font-studio-mono text-[12px] font-semibold text-fg">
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
                    className={`flex-1 h-7 font-studio-mono text-[12px] font-medium rounded transition-colors ${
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
        </section>

        {/* SECTION 2: LAYOUT STRUCTURE (Editorial vs Bento Box) */}
        <section className="p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-studio-display text-[13px] font-semibold text-fg">
              Layout Structure
            </h2>
            <span className="font-studio-mono text-[11px] text-fg-subtle">
              {structure === 'bento' ? `N = ${bentoCount} boxes` : '16:9 Grid'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-subtle rounded-lg">
            <button
              type="button"
              onClick={() => onChangeStructure('editorial')}
              className={`py-1.5 px-2.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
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
              className={`py-1.5 px-2.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
                structure === 'bento'
                  ? 'bg-surface text-fg shadow-xs'
                  : 'text-fg-muted hover:text-fg'
              }`}
            >
              Bento Box Mode
            </button>
          </div>

          {structure === 'editorial' ? (
            <div className="space-y-1.5">
              <label
                htmlFor="proportion-select"
                className="block text-[12px] font-medium text-fg-muted"
              >
                Proportion System
              </label>
              <select
                id="proportion-select"
                value={proportionSystem}
                onChange={(e) => onChangeProportion(e.target.value as ProportionSystem)}
                className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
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
                  <label htmlFor="bento-count-range" className="text-[12px] font-medium text-fg-muted">
                    Box Count (N)
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onChangeBentoCount(Math.max(2, bentoCount - 1))}
                      className="w-6 h-6 flex items-center justify-center rounded border border-border text-fg hover:bg-subtle text-xs font-medium"
                      aria-label="Decrease box count"
                    >
                      -
                    </button>
                    <span className="w-7 text-center font-studio-mono text-[12.5px] font-semibold text-fg">
                      {bentoCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeBentoCount(Math.min(12, bentoCount + 1))}
                      className="w-6 h-6 flex items-center justify-center rounded border border-border text-fg hover:bg-subtle text-xs font-medium"
                      aria-label="Increase box count"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  id="bento-count-range"
                  type="range"
                  min={2}
                  max={12}
                  step={1}
                  value={bentoCount}
                  onChange={(e) => onChangeBentoCount(Number(e.target.value))}
                  className="w-full accent-select cursor-pointer"
                />
                <div className="flex justify-between font-studio-mono text-[10.5px] text-fg-subtle">
                  <span>2</span>
                  <span>6</span>
                  <span>12</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[12px] font-medium text-fg-muted">Header Reservation</span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-subtle rounded-lg">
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
        </section>

        {/* SECTION 3: FOCAL POINT PREFERENCE */}
        <section className="p-4 space-y-2.5">
          <h2 className="font-studio-display text-[13px] font-semibold text-fg">
            Focal Point Preference
          </h2>
          <div className="grid grid-cols-2 gap-1.5">
            {FOCALS.map((fp) => {
              const active = focalPreference === fp.value;
              return (
                <button
                  key={fp.value}
                  type="button"
                  onClick={() => onChangeFocal(fp.value)}
                  className={`px-2.5 py-2 text-[12px] font-medium rounded-md text-left transition-colors whitespace-nowrap truncate ${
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
        </section>

        {/* SECTION 4: STYLE & VISUAL DNA */}
        <section className="p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-studio-display text-[13px] font-semibold text-fg">
              Visual DNA & Geometry
            </h2>
            <button
              type="button"
              onClick={() => onToggleLock('dna')}
              title={locks.dna ? 'Unlock Visual DNA' : 'Lock Visual DNA during regeneration'}
              className={`flex items-center gap-1 text-[11.5px] font-medium px-2 py-1 rounded transition-colors ${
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
            <label className="flex items-center justify-between py-1.5 px-2.5 bg-subtle border border-border rounded-md cursor-pointer">
              <span className="text-[12px] font-medium text-fg-muted">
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

          <div className="space-y-1.5">
            <label htmlFor="aesthetic-select" className="block text-[12px] font-medium text-fg-muted">
              Aesthetic Preset
            </label>
            <select
              id="aesthetic-select"
              value={dna.aesthetic}
              onChange={(e) => onChangeDNA({ aesthetic: e.target.value as AestheticStyle })}
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
            >
              {AESTHETICS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12px] font-medium text-fg-muted">Surface Style</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-subtle rounded-lg">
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

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-fg-muted">
                <span>Radius</span>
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
              <div className="flex justify-between text-[11px] text-fg-muted">
                <span>Margin</span>
                <span className="font-studio-mono text-fg">{dna.margin}px</span>
              </div>
              <input
                type="range"
                min={64}
                max={96}
                step={8}
                value={dna.margin}
                onChange={(e) => onChangeDNA({ margin: Number(e.target.value) })}
                className="w-full accent-select cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-fg-muted">
                <span>Gutter</span>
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
        </section>

        {/* SECTION 5: COLOR SYSTEM (60-30-10 RULE) */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-studio-display text-[13px] font-semibold text-fg">
              Color System (60-30-10)
            </h2>
            <button
              type="button"
              onClick={() => onToggleLock('colors')}
              title={locks.colors ? 'Unlock Colors' : 'Lock Colors during regeneration'}
              className={`flex items-center gap-1 text-[11.5px] font-medium px-2 py-1 rounded transition-colors ${
                locks.colors
                  ? 'bg-inverse text-inverse-fg'
                  : 'text-fg-subtle hover:text-fg hover:bg-subtle'
              }`}
            >
              {locks.colors ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              <span>{locks.colors ? 'Locked' : 'Lock'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-subtle rounded-lg">
            {(['auto', 'custom'] as ColorMode[]).map((cm) => (
              <button
                key={cm}
                type="button"
                onClick={() => onChangeDNA({ colorMode: cm })}
                className={`py-1.5 px-2 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
                  dna.colorMode === cm
                    ? 'bg-surface text-fg shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                {cm === 'auto' ? 'Auto by Style' : 'Custom Brand Hex'}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="flex h-7 w-full rounded-md overflow-hidden border border-border">
              <div
                style={{ width: '60%', backgroundColor: dna.palette.background }}
                title={`60% Background: ${dna.palette.background}`}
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
            <div className="flex items-center justify-between text-[11px] text-fg-subtle font-studio-mono">
              <span>{dna.palette.background}</span>
              <span>{dna.palette.surface}</span>
              <span>{dna.palette.accent}</span>
            </div>
            <div className="text-[11px] text-fg-subtle">
              WCAG Contrast · Canvas {bgContrast}:1 · Accent {accentContrast}:1
            </div>
          </div>

          {dna.colorMode === 'auto' ? (
            <button
              type="button"
              onClick={onShuffleColors}
              className="w-full h-9 flex items-center justify-center gap-2 text-[12.5px] font-medium bg-subtle hover:bg-muted text-fg rounded-md transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle Colors</span>
            </button>
          ) : (
            <div className="space-y-2">
              {dna.customBrandHex.map((hex, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#2563EB'}
                    onChange={(e) => handleHexChange(idx, e.target.value.toUpperCase())}
                    className="w-8 h-8 rounded border border-border cursor-pointer shrink-0 p-0.5 bg-surface"
                    aria-label={`Brand color ${idx + 1}`}
                  />
                  <input
                    type="text"
                    value={hex}
                    onChange={(e) => handleHexChange(idx, e.target.value)}
                    placeholder="#2563EB"
                    className="flex-1 h-8 px-2.5 font-studio-mono text-[12px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                  />
                  <span className="text-[11px] text-fg-subtle w-14 shrink-0">
                    {idx === 0 ? 'Primary' : idx === 1 ? 'Surface' : 'Alt'}
                  </span>
                  {dna.customBrandHex.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveBrandHex(idx)}
                      className="p-1 text-fg-subtle hover:text-danger"
                      aria-label="Remove brand color"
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
                  className="w-full h-8 flex items-center justify-center gap-1.5 text-[12px] font-medium text-fg-muted border border-dashed border-border-strong hover:border-fg hover:text-fg rounded-md transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Brand Hex ({dna.customBrandHex.length}/3)</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* SECTION 6: TYPOGRAPHY (GOOGLE FONTS ONLY) */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-studio-display text-[13px] font-semibold text-fg">
              Typography (Google Fonts)
            </h2>
            <button
              type="button"
              onClick={() => onToggleLock('fonts')}
              title={locks.fonts ? 'Unlock Fonts' : 'Lock Fonts during regeneration'}
              className={`flex items-center gap-1 text-[11.5px] font-medium px-2 py-1 rounded transition-colors ${
                locks.fonts
                  ? 'bg-inverse text-inverse-fg'
                  : 'text-fg-subtle hover:text-fg hover:bg-subtle'
              }`}
            >
              {locks.fonts ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              <span>{locks.fonts ? 'Locked' : 'Lock'}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pairing-select" className="block text-[12px] font-medium text-fg-muted">
              Curated Font Pairing
            </label>
            <select
              id="pairing-select"
              value={activePairingId}
              onChange={(e) => {
                const found = CURATED_FONT_PAIRINGS.find((p) => p.id === e.target.value);
                if (found) {
                  loadGoogleFont(found.heading);
                  loadGoogleFont(found.body);
                  onChangeDNA({ headingFont: found.heading, bodyFont: found.body });
                }
              }}
              className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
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
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setFontSearch('');
                setFontPickerTarget(fontPickerTarget === 'heading' ? null : 'heading');
              }}
              className="flex flex-col items-start p-2 rounded-md border border-border hover:border-fg bg-subtle text-left transition-colors"
            >
              <span className="text-[10.5px] text-fg-subtle flex items-center justify-between w-full">
                Heading
                {fontPickerTarget === 'heading' ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </span>
              <span className="text-[12px] font-semibold text-fg truncate w-full">
                {dna.headingFont}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFontSearch('');
                setFontPickerTarget(fontPickerTarget === 'body' ? null : 'body');
              }}
              className="flex flex-col items-start p-2 rounded-md border border-border hover:border-fg bg-subtle text-left transition-colors"
            >
              <span className="text-[10.5px] text-fg-subtle flex items-center justify-between w-full">
                Body
                {fontPickerTarget === 'body' ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </span>
              <span className="text-[12px] font-semibold text-fg truncate w-full">
                {dna.bodyFont}
              </span>
            </button>
          </div>

          {fontPickerTarget && (
            <div className="border border-border rounded-md bg-surface overflow-hidden">
              <div className="flex items-center gap-2 px-2.5 py-2 border-b border-border">
                <Search className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
                <input
                  type="text"
                  value={fontSearch}
                  onChange={(e) => setFontSearch(e.target.value)}
                  placeholder={`Search ${fontPickerTarget} Google Font...`}
                  className="w-full text-[12px] text-fg focus:outline-none"
                  autoFocus
                />
              </div>
              <div className="max-h-40 overflow-y-auto divide-y divide-border">
                {filteredFonts.map((font) => {
                  const selected =
                    fontPickerTarget === 'heading'
                      ? dna.headingFont === font.family
                      : dna.bodyFont === font.family;
                  return (
                    <button
                      key={font.family}
                      type="button"
                      onClick={() => {
                        loadGoogleFont(font.family);
                        if (fontPickerTarget === 'heading') {
                          onChangeDNA({ headingFont: font.family });
                        } else {
                          onChangeDNA({ bodyFont: font.family });
                        }
                        setFontPickerTarget(null);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 text-[12px] text-left transition-colors ${
                        selected
                          ? 'bg-inverse text-inverse-fg'
                          : 'hover:bg-subtle text-fg'
                      }`}
                    >
                      <span className="truncate">{font.family}</span>
                      <span
                        className={`text-[10.5px] ${
                          selected ? 'text-inverse-fg/70' : 'text-fg-subtle'
                        }`}
                      >
                        {font.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-[12px] font-medium text-fg-muted">Modular Scale</span>
            <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-md">
              {([1.25, 1.333] as TypeScaleRatio[]).map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => onChangeDNA({ typeScale: scale })}
                  className={`px-2.5 py-1 font-studio-mono text-[11px] font-medium rounded transition-colors ${
                    dna.typeScale === scale
                      ? 'bg-surface text-fg shadow-xs'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {scale}×
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
};
