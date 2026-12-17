export type CanvasMode = 'presentation' | 'landing' | 'brand';

export type SlideArchetype =
  | 'cover'
  | 'agenda'
  | 'content'
  | 'infographic'
  | 'divider'
  | 'comparison'
  | 'timeline'
  | 'quote'
  | 'closing';

export type LayoutStructure = 'editorial' | 'bento';

export type ProportionSystem =
  | '12-col'
  | 'thirds'
  | 'golden'
  | 'split-60-40'
  | 'split-70-30';

export type FocalPreference = 'typography' | 'media' | 'illustration' | 'data';

export type AestheticStyle =
  | 'minimal-editorial'
  | 'modern-tech'
  | 'corporate-bold'
  | 'warm-organic'
  | 'dark-mode'
  | 'swiss-brutalist'
  | 'color-block-mosaic'
  | 'editorial-magazine';

export type SurfaceStyle = 'flat' | 'outlined' | 'elevated';

export type BentoHeaderPlacement = 'top' | 'left' | 'none';

export type TypeScaleRatio = 1.25 | 1.333;

export type TextCaseMode = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

export type SizeUnit = 'px' | 'pt' | 'cm' | 'mm';

export type TextDirection = 'ltr' | 'rtl';

export interface CanvasDimensions {
  /** Always stored in canonical px for rendering and layout math */
  width: number;
  height: number;
  /** Display/editing unit selected by user */
  unit: SizeUnit;
  /** Preset identifier ('16:9', '4:3', '1:1', '4:5', '9:16', 'a4-landscape', 'a4-portrait', 'custom') */
  presetId: string;
  /** Human-readable aspect ratio label (e.g. '16:9', '297×210mm', 'custom') */
  ratioLabel?: string;
}

export type ChartKind =
  | 'bar'
  | 'horizontal-bar'
  | 'grouped-bar'
  | 'stacked-bar'
  | 'line'
  | 'area'
  | 'donut'
  | 'pie'
  | 'scatter'
  | 'radar'
  | 'funnel'
  | 'waterfall'
  | 'radial-gauge'
  | 'custom-svg';

export interface CustomSvgChartSpec {
  rawSvg: string;
  detectedMode: 'layer-bound' | 'auto-bars' | 'auto-ring' | 'auto-line' | 'static';
  boundCount: number;
  syncPalette: boolean;
  fileName?: string;
}

export type ColorMode = 'auto' | 'custom';

export type ElementTier = 'header' | 'hero' | 'secondary' | 'micro' | 'connector';

export type ElementFillType =
  | 'none'
  | 'surface'
  | 'surfaceAlt'
  | 'accent'
  | 'accentSoft'
  | 'media';

export type ElementRole =
  | 'header'
  | 'hero-text'
  | 'text-card'
  | 'metric-kpi'
  | 'micro-stat'
  | 'chart-bars'
  | 'chart-progress'
  | 'staircase-kpi'
  | 'arc-curve'
  | 'device-mockup'
  | 'icon-feature-card'
  | 'big-stat-mosaic'
  | 'funnel-stage'
  | 'gantt-track'
  | 'connector-rail'
  | 'comparison-table'
  | 'media-placeholder'
  | 'illustration-frame'
  | 'list-agenda'
  | 'comparison-col'
  | 'timeline-step'
  | 'quote-block'
  | 'cta-block'
  | 'brand-logo'
  | 'brand-swatches'
  | 'brand-type'
  | 'brand-grid'
  | 'divider-numeral'
  | 'free-icon'
  | 'custom-svg';

export type TimelineTopology =
  | 'auto'
  | 'horizontal-rail'
  | 'zigzag'
  | 'vertical-spine'
  | 'gantt-roadmap'
  | 'stepped'
  | 'serpentine'
  | 'hero-track'
  | 'arc-growth';

export type ComparisonMode =
  | 'before-after'
  | 'option-ab'
  | 'pros-cons'
  | 'tier-matrix';

export type ComparisonTopology =
  | 'auto'
  | 'split-columns'
  | 'asymmetric-verdict'
  | 'feature-matrix'
  | 'sidebar-matrix'
  | 'versus-focal';

export type InfographicTopology =
  | 'auto'
  | 'kpi-dashboard'
  | 'chart-matrix'
  | 'process-funnel'
  | 'dual-charts'
  | 'scorecard-ribbon'
  | 'staircase-growth'
  | 'mosaic-numbers';

export type AgendaTopology =
  | 'auto'
  | 'pillar-grid'
  | 'modular-cards'
  | 'editorial-directory'
  | 'horizontal-strips'
  | 'split-columns';

export type CoverTopology =
  | 'auto'
  | 'asymmetric-split'
  | 'panoramic-band'
  | 'accent-monograph'
  | 'editorial-poster'
  | 'gallery-frame'
  | 'color-block-mosaic'
  | 'device-hero'
  | 'editorial-portrait';

export type ContentTopology =
  | 'auto'
  | 'editorial-split'
  | 'multi-column'
  | 'media-kpi-narrative'
  | 'thesis-evidence'
  | 'sidebar-highlights'
  | 'icon-matrix'
  | 'device-showcase';

export type QuoteTopology =
  | 'auto'
  | 'monolith'
  | 'visual-split'
  | 'metric-spotlight'
  | 'contrast-band'
  | 'pullquote-context';

export type DividerTopology =
  | 'auto'
  | 'contrast-block'
  | 'minimal-center'
  | 'golden-band'
  | 'vertical-index'
  | 'framed-chapter';

export type ClosingTopology =
  | 'auto'
  | 'cta-takeaways'
  | 'centered-summary'
  | 'visual-contact'
  | 'action-grid';

export type LandingTopology =
  | 'auto'
  | 'split-proof'
  | 'mirrored-showcase'
  | 'centered-stack'
  | 'editorial-cards'
  | 'dual-device-grid';

export type BrandTopology =
  | 'auto'
  | 'matrix-2x2'
  | 'architectural-split'
  | 'monograph-3col'
  | 'specimen-board'
  | 'poster-specimen';

/**
 * Dynamic Context Form parameters tailored to the user's selected
 * Canvas Mode and Slide Archetype.
 */
export interface ContextSpec {
  /** Optional user-typed headline / slide topic */
  customTitle: string;
  /** Optional custom brand wordmark for Brand Guidelines / Cover */
  brandName: string;
  /** Contextual item count (e.g. 3-6 milestones, 3-8 chapters, 2-3 comparison options) */
  itemCount: number;
  /** Chapter numeral for Section Divider */
  chapterNumber: string;
  /** Specific pattern preference ('auto' lets the anti-repeat engine rotate all valid patterns) */
  timelineTopology: TimelineTopology;
  comparisonMode: ComparisonMode;
  comparisonTopology: ComparisonTopology;
  infographicTopology: InfographicTopology;
  agendaTopology: AgendaTopology;
  coverTopology: CoverTopology;
  contentTopology: ContentTopology;
  quoteTopology: QuoteTopology;
  dividerTopology: DividerTopology;
  closingTopology: ClosingTopology;
  landingTopology: LandingTopology;
  brandTopology: BrandTopology;
}

export interface PaletteTokens {
  name: string;
  isDark: boolean;
  /** 60% dominant canvas background */
  background: string;
  /** 30% structural container fill */
  surface: string;
  /** Alternate container fill for visual rhythm */
  surfaceAlt: string;
  /** 10% primary accent */
  accent: string;
  /** Tinted soft accent fill */
  accentSoft: string;
  /** Subtle hairline border */
  border: string;
  /** Contrast-verified primary text on background */
  textOnBg: string;
  /** Contrast-verified secondary text on background */
  mutedOnBg: string;
  /** Contrast-verified primary text on surface */
  textOnSurface: string;
  /** Contrast-verified secondary text on surface */
  mutedOnSurface: string;
  /** Contrast-verified text on accent */
  textOnAccent: string;
  /** Contrast-verified text on accentSoft */
  textOnAccentSoft: string;
}

export interface VisualDNA {
  aesthetic: AestheticStyle;
  cornerRadius: number; // 0 to 24
  surfaceStyle: SurfaceStyle;
  margin: number; // 64 to 96 (8px multiples)
  gutter: number; // 16 to 32 (8px multiples)
  colorMode: ColorMode;
  customBrandHex: string[]; // 1 to 3 HEX codes
  paletteIndex: number;
  palette: PaletteTokens;
  /** Optional direct override for the main 60% slide canvas background color */
  customBackgroundHex?: string;
  /** Optional gradient fill for the main slide canvas background */
  backgroundGradient?: GradientFillConfig;
  headingFont: string;
  bodyFont: string;
  typeScale: TypeScaleRatio;
}

export interface LayoutLocks {
  colors: boolean;
  fonts: boolean;
  dna: boolean;
}

export interface ChartBarDatum {
  label: string;
  value: number; // 0 to 100
  displayValue: string;
}

export interface AgendaItemDatum {
  number: string;
  title: string;
  detail: string;
}

export interface GanttRowDatum {
  phase: string;
  title: string;
  startPct: number; // 0..100
  spanPct: number; // 10..100
  tag: string;
  highlighted?: boolean;
}

export interface FunnelStageDatum {
  stage: string;
  value: string;
  pct: number; // 20..100
  note: string;
}

export interface ComparisonTableRow {
  criterion: string;
  values: string[];
}

export interface StaircaseStepDatum {
  value: string;
  label: string;
  sublabel?: string;
  heightPct: number; // 28..100
  highlighted?: boolean;
}

export interface ArcMilestoneDatum {
  index: string;
  label: string;
  detail: string;
}

export type GeometricIconKind =
  | 'rings'
  | 'bars'
  | 'compass'
  | 'layers'
  | 'grid'
  | 'spark-diamond';

export interface GeometricShapePrimitive {
  kind: 'rect' | 'circle' | 'line' | 'pill';
  /** Normalized 0..1 coordinates inside element */
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  colorRole: 'accent' | 'accentSoft' | 'text' | 'surfaceAlt' | 'border';
  opacity: number;
}

export interface AssetCropRect {
  /** Normalized inset from each edge (0..0.85, keeping at least 10% width/height visible) */
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type ColorPaletteLayoutStyle =
  | 'columns'
  | 'rows'
  | 'grid'
  | 'circles'
  | 'pills'
  | 'hero-accent';

export type SwatchLabelPosition =
  | 'bottom-center'
  | 'bottom-left'
  | 'top-left'
  | 'top-right'
  | 'split-bar'
  | 'below';

export interface ColorPaletteConfig {
  /** 1..8 customizable hex colors (length === 1 means this element IS an independent customizable Color Swatch shape) */
  colors: string[];
  layout: ColorPaletteLayoutStyle;
  showHex: boolean;
  showRgb: boolean;
  showCmyk: boolean;
  showNames?: boolean;
  /** Optional human color label (e.g. "Royal Blue", "Portland Orange") */
  swatchName?: string;
  /** Placement of auto-generated HEX / RGB / CMYK labels on a swatch shape */
  labelPosition?: SwatchLabelPosition;
  swatchGap: number;
  swatchRadius: number;
}

export interface SavedColorPalette {
  id: string;
  name: string;
  colors: string[];
  createdAt: number;
}

export interface ElementShadowEffect {
  enabled: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number; // 0..100
}

export interface ElementStrokeEffect {
  enabled: boolean;
  width: number; // px (0.5..12)
  color: string;
  style: 'solid' | 'dashed' | 'dotted';
  opacity: number; // 0..100
}

export interface ElementEffects {
  /** Overall layer opacity 0..100 (default 100) */
  opacity?: number;
  dropShadow?: ElementShadowEffect;
  innerShadow?: ElementShadowEffect;
  /** CSS filter blur in px (0..60) */
  layerBlur?: number;
  /** Glassmorphism backdrop-filter blur in px (0..48) */
  backgroundBlur?: number;
  /** Optional custom border stroke */
  stroke?: ElementStrokeEffect;
}

export type GradientKind = 'linear' | 'radial' | 'mesh';

export interface GradientStop {
  color: string;
  /** 0..100 percentage */
  pos: number;
}

export interface GradientFillConfig {
  kind: GradientKind;
  /** Linear gradient angle in degrees (0..360) */
  angle: number;
  stops: GradientStop[];
}

export interface TableStyleConfig {
  headerVariant: 'accent' | 'tinted' | 'minimal';
  striped: boolean;
  bordered: boolean;
}

export type PageNumberFormat = 'arabic' | 'arabic-padded' | 'roman-lower' | 'roman-upper';
export type PageNumberPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'top-right'
  | 'top-left';

export interface SlidePageNumberConfig {
  enabled: boolean;
  format: PageNumberFormat;
  /** Optional restart value (e.g. 1) to begin a new numbering section on this slide */
  restartAt?: number;
  position: PageNumberPosition;
  prefix?: string;
  showTotal?: boolean;
}

export interface CustomSvgVectorAsset {
  name: string;
  /** Sanitized, normalized raw SVG markup */
  svgMarkup: string;
  /** Original un-trimmed viewBox preserved so Auto-Trim can be reset */
  originalViewBox?: string;
  /** Natural width/height aspect ratio extracted from viewBox */
  aspectRatio: number;
  /** Unique visible hex colors detected in the SVG (sorted by prominence) */
  detectedColors: string[];
  /** Total unique visible color count detected in the SVG */
  totalColorCount: number;
  /** True when totalColorCount <= 5 (6+ colors locks color editing) */
  colorEditable: boolean;
  /** Original normalized #RRGGBB -> customized #RRGGBB */
  colorMap: Record<string, string>;
}

export interface ElementContent {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  metricValue?: string;
  metricLabel?: string;
  metricDelta?: string;
  author?: string;
  authorRole?: string;
  ctaPrimary?: string;
  ctaSecondary?: string;
  bullets?: string[];
  bars?: ChartBarDatum[];
  progressValue?: number;
  progressLabel?: string;
  agendaItems?: AgendaItemDatum[];
  stepIndex?: string;
  stepDate?: string;
  mediaLabel?: string;
  mediaRatio?: string;
  mediaStyle?: 'editorial-frame' | 'device-mockup' | 'browser-ui' | 'architectural' | 'portrait-cutout';
  /** User-uploaded image/cutout PNG data URL for media placeholders */
  customImageDataUrl?: string;
  /** Original untouched photo data URL saved prior to Auto Remove BG so user can restore or re-tune */
  originalImageDataUrl?: string;
  /** Whether Auto Remove BG has been applied to the placed photo */
  bgRemoved?: boolean;
  /** Sensitivity threshold used for Auto Remove BG (14..68) */
  bgRemoveTolerance?: number;
  /** Freely inserted vector icon identifier */
  freeIconId?: string;
  /** User-uploaded SVG vector asset (color-editable when <= 5 unique colors; locked when 6+) */
  customSvgVector?: CustomSvgVectorAsset;
  /** Editorial display band treatment for bespoke typographic cover elements */
  displayBand?: 'ribbon' | 'lead' | 'minimal-tag';
  primitives?: GeometricShapePrimitive[];
  swatches?: { label: string; hex: string; role: string; ratio: string }[];
  brandName?: string;
  /** Connector rail metadata (for Timeline tracks & flow lines) */
  railOrientation?: 'horizontal' | 'vertical';
  railNodes?: number[]; // normalized 0..1 positions along the spine
  railActiveIndex?: number;
  /** Gantt roadmap data */
  ganttColumns?: string[];
  ganttRows?: GanttRowDatum[];
  /** Funnel / process stage data */
  funnelStages?: FunnelStageDatum[];
  /** Structured comparison table data */
  tableHeaders?: string[];
  tableRows?: ComparisonTableRow[];
  /** Stepped / Staircase KPI data (Prime Slide / Zekerheid style) */
  staircaseSteps?: StaircaseStepDatum[];
  /** Curved growth arc milestones (Zekerheid style) */
  arcMilestones?: ArcMilestoneDatum[];
  /** Geometric vector icon badge for feature grids (Robinhood style) */
  iconKind?: GeometricIconKind;
  /** Device mockup style (AI-Agents / mobile showcase style) */
  deviceVariant?: 'phone' | 'dual-phone' | 'laptop';
  /** Interactive Data Visualization chart kind */
  chartKind?: ChartKind;
  /** Uploaded Custom SVG chart with automatic or layer-ID data binding */
  customSvgChart?: CustomSvgChartSpec;
}

export interface LayoutElement {
  id: string;
  /** Exact 1920x1080 coordinate space */
  x: number;
  y: number;
  w: number;
  h: number;
  tier: ElementTier;
  role: ElementRole;
  /** X-Ray overlay badge label: H1, H2, Body, Focal, Tier 1, etc. */
  hierarchyTag: string;
  fillType: ElementFillType;
  weightScore: number;
  align?: 'left' | 'center' | 'right';
  /** Vertical text/content alignment inside the box */
  vAlign?: 'top' | 'center' | 'bottom';
  /** Free horizontal text offset inside box (px in 1920-space) */
  textOffsetX?: number;
  /** Free vertical text offset inside box (px in 1920-space) */
  textOffsetY?: number;
  /** Per-element live editor overrides */
  fontScale?: number;
  headingFontOverride?: string;
  bodyFontOverride?: string;
  textColorOverride?: string;
  /** Per-box custom background fill HEX (overrides palette fillType and auto-syncs HEX badge) */
  customBgHex?: string;
  /** Hides displayed #HEX specimen codes inside this box */
  hideHexBadge?: boolean;
  /** Freely added floating element (moves/resizes freely above boxes without Auto Layout seam coupling) */
  freeform?: boolean;
  /** Explicit stacking z-layer offset */
  zIndex?: number;
  cornerRadiusOverride?: number;
  textTransform?: TextCaseMode;
  fontWeightOverride?: 'normal' | 'medium' | 'bold';
  fontStyleOverride?: 'normal' | 'italic';
  textDecorationOverride?: 'none' | 'underline';
  letterSpacingOverride?: number; // em units
  lineHeightOverride?: number;
  /** Toggle any editorial/bento box between normal content Shape, Photo Frame, or Brand Color Palette */
  boxMode?: 'shape' | 'photo-frame' | 'color-palette';
  /** Image framing fit inside a Photo Frame box */
  photoFit?: 'cover' | 'contain';
  /** Brand guideline Color Palette widget configuration when boxMode === 'color-palette' */
  paletteBox?: ColorPaletteConfig;
  /** Optional gradient surface fill (Linear, Radial, or Mesh) */
  gradient?: GradientFillConfig;
  /** Optional custom table visual style when role === 'comparison-table' */
  tableStyle?: TableStyleConfig;
  /** Optional shared group identifier for grouped multi-element selection */
  groupId?: string;
  /** Fields manually edited by user (protected from live Color Specimen sync) */
  editedFields?: (keyof ElementContent)[];
  /** Non-destructive edge crop insets (0..1) for SVG vectors, icons, photos/PNGs, and illustrations */
  crop?: AssetCropRect;
  /** Visual effects (Drop Shadow, Inner Shadow, Layer Blur, Background Blur, Opacity, Stroke) */
  effects?: ElementEffects;
  /** Layer visibility toggle (Layers panel) */
  hidden?: boolean;
  /** Layer lock toggle (prevents accidental drag/edit on canvas) */
  locked?: boolean;
  /** Custom user-assigned layer name in the Layers panel */
  layerName?: string;
  /** Preserves theme-reactive contrast ink when a text layer is separated from an accent/tinted box */
  inkTone?: 'surface' | 'accent' | 'accentSoft';
  content: ElementContent;
}

export interface GuideLine {
  orientation: 'v' | 'h';
  position: number; // in 1920 or 1080 px
  kind: 'margin' | 'column' | 'golden' | 'third' | 'split';
  label?: string;
}

export interface GuideOverlayData {
  proportionSystem: ProportionSystem;
  margin: number;
  gutter: number;
  focalPoint: { x: number; y: number; label: string };
  lines: GuideLine[];
  quadrantWeights: [number, number, number, number]; // TL, TR, BL, BR
}

export interface GeneratedSlide {
  id: string;
  name: string;
  canvasMode: CanvasMode;
  archetype: SlideArchetype;
  structure: LayoutStructure;
  proportionSystem: ProportionSystem;
  bentoCount: number;
  bentoHeader: BentoHeaderPlacement;
  focalPreference: FocalPreference;
  contextSpec: ContextSpec;
  overrideDNA: boolean;
  /** When true, unedited box copy dynamically shows #HEX phase, Color Name title, and Color Description */
  specimenMode?: boolean;
  /** Custom canvas dimensions & aspect ratio (defaults to 1920x1080 px / 16:9) */
  dimensions?: CanvasDimensions;
  /** Reading & layout direction (LTR or RTL for Arabic/Hebrew/Persian) */
  direction?: TextDirection;
  /** Flexible per-slide page numbering (hide on cover, Roman for intro, Arabic for main content) */
  pageNumber?: SlidePageNumberConfig;
  /** Indicates card containers and text blocks have been separated into independent layers */
  layersSeparated?: boolean;
  dna: VisualDNA;
  elements: LayoutElement[];
  guides: GuideOverlayData;
  signature: string;
  variantLabel: string;
  seed?: number;
  createdAt: number;
}

export interface GenerationParams {
  canvasMode: CanvasMode;
  archetype: SlideArchetype;
  structure: LayoutStructure;
  proportionSystem: ProportionSystem;
  bentoCount: number;
  bentoHeader: BentoHeaderPlacement;
  focalPreference: FocalPreference;
  contextSpec: ContextSpec;
  dna: VisualDNA;
}
