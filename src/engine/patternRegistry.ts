import {
  AestheticStyle,
  CanvasMode,
  ContextSpec,
  GeneratedSlide,
  LayoutStructure,
  ProportionSystem,
  SlideArchetype,
  VisualDNA,
} from '../types/layout';
import { createDefaultContextSpec } from './contentBank';
import { generateUniqueSlide } from './layoutGenerator';
import { getAutoPaletteCount, resolvePalette, WORLD_STYLE_PRESETS } from './colorEngine';

export type PatternCategory =
  | 'all'
  | 'cover'
  | 'agenda'
  | 'content'
  | 'infographic'
  | 'timeline'
  | 'comparison'
  | 'divider'
  | 'quote'
  | 'closing'
  | 'landing'
  | 'brand'
  | 'bento';

export interface PatternSlotBudget {
  headlineMaxWords: number;
  subtitleMaxWords: number;
  itemsMin: number;
  itemsMax: number;
  itemBodyMaxWords: number;
}

export interface PatternSpec {
  id: string;
  name: string;
  category: Exclude<PatternCategory, 'all'>;
  intent: string;
  gridTheory: string;
  whitespaceTarget: string;
  recommendedStyle: AestheticStyle;
  antiSlopRule: string;
  slotBudget: PatternSlotBudget;
  canvasMode: CanvasMode;
  archetype: SlideArchetype;
  structure: LayoutStructure;
  proportionSystem: ProportionSystem;
  contextPatch: Partial<ContextSpec>;
  bentoCount?: number;
  bentoHeader?: 'top' | 'left' | 'none';
  previewSeed: number;
}

export const PATTERN_CATEGORIES: { id: PatternCategory; label: string }[] = [
  { id: 'all', label: 'All Patterns' },
  { id: 'cover', label: 'Cover' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'content', label: 'Content' },
  { id: 'infographic', label: 'Data & KPI' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'divider', label: 'Divider' },
  { id: 'quote', label: 'Quote' },
  { id: 'closing', label: 'Closing' },
  { id: 'bento', label: 'Bento Systems' },
  { id: 'landing', label: 'Landing Hero' },
  { id: 'brand', label: 'Brand Sheet' },
];

export const CURATED_PATTERNS: PatternSpec[] = [
  // COVER
  {
    id: 'cover-editorial-portrait',
    name: 'Editorial Portrait Ribbon',
    category: 'cover',
    intent: 'Personal, creator, or executive story cover pairing a two-weight display headline and soft highlight ribbon with a bottom-anchored portrait cutout.',
    gridTheory: '12-Col Editorial · Overlapping Highlight Band + Flush Portrait Cutout',
    whitespaceTarget: '36–44%',
    recommendedStyle: 'warm-organic',
    antiSlopRule: 'Keep the intro line and italic metadata unboxed; let the single rounded highlight band carry the chromatic anchor behind the portrait.',
    slotBudget: { headlineMaxWords: 5, subtitleMaxWords: 6, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'cover',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { coverTopology: 'editorial-portrait' },
    previewSeed: 1004,
  },
  {
    id: 'cover-color-mosaic',
    name: 'Editorial Color-Block Mosaic',
    category: 'cover',
    intent: 'High-impact opening cover pairing a typographic masthead with bold chromatic blocks.',
    gridTheory: '12-Col Swiss · 58/42 Asymmetric Block Split',
    whitespaceTarget: '26–32%',
    recommendedStyle: 'color-block-mosaic',
    antiSlopRule: 'Zero floating drop shadows; anchor contrast through flat chromatic proportion.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 16, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'cover',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { coverTopology: 'color-block-mosaic' },
    previewSeed: 1011,
  },
  {
    id: 'cover-device-hero',
    name: 'Product Device Hero Cover',
    category: 'cover',
    intent: 'Product launch or investor cover putting an editable device mockup beside the thesis.',
    gridTheory: 'Golden Ratio (1:1.618) · Left Thesis / Right Hardware',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'dark-mode',
    antiSlopRule: 'Keep hardware bezels razor-clean without neon glow rings or cluttered badges.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 18, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'cover',
    structure: 'editorial',
    proportionSystem: 'golden',
    contextPatch: { coverTopology: 'device-hero' },
    previewSeed: 1024,
  },
  {
    id: 'cover-swiss-poster',
    name: 'Swiss Typographic Poster',
    category: 'cover',
    intent: 'Authoritative keynote or annual report cover led by monumental display typography.',
    gridTheory: '12-Col Swiss Grid · Rule-of-Thirds Horizontal Baseline',
    whitespaceTarget: '34–42%',
    recommendedStyle: 'swiss-brutalist',
    antiSlopRule: 'Typography carries 70%+ of visual weight; avoid decorative clipart or icons.',
    slotBudget: { headlineMaxWords: 5, subtitleMaxWords: 14, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'cover',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { coverTopology: 'editorial-poster' },
    previewSeed: 1037,
  },
  {
    id: 'cover-panoramic-band',
    name: 'Panoramic Visual Band Cover',
    category: 'cover',
    intent: 'Editorial magazine opening with a wide panoramic visual anchor above structured metadata.',
    gridTheory: '12-Col Horizontal Split · 48/52 Panoramic Ratio',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'editorial-magazine',
    antiSlopRule: 'Align caption metadata strictly to the primary vertical baseline.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 16, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'cover',
    structure: 'editorial',
    proportionSystem: 'thirds',
    contextPatch: { coverTopology: 'panoramic-band' },
    previewSeed: 1049,
  },

  // AGENDA
  {
    id: 'agenda-pillar-grid',
    name: 'Accent Pillar + Chapter Grid',
    category: 'agenda',
    intent: 'Structured table of contents pairing a dark/accent left pillar with numbered chapters.',
    gridTheory: 'Asymmetric 32/68 Split · 2-Column Index Grid',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'minimal-editorial',
    antiSlopRule: 'Use tabular chapter numerals (01–06) instead of bullet icons.',
    slotBudget: { headlineMaxWords: 4, subtitleMaxWords: 12, itemsMin: 4, itemsMax: 6, itemBodyMaxWords: 8 },
    canvasMode: 'presentation',
    archetype: 'agenda',
    structure: 'editorial',
    proportionSystem: 'split-70-30',
    contextPatch: { agendaTopology: 'pillar-grid', itemCount: 4 },
    previewSeed: 2011,
  },
  {
    id: 'agenda-horizontal-strips',
    name: 'Editorial Index Strips',
    category: 'agenda',
    intent: 'Clean full-width numbered rows ideal for board briefings and structured chapter summaries.',
    gridTheory: '12-Col Horizontal Rhythm · Equal Row Cadence',
    whitespaceTarget: '32–38%',
    recommendedStyle: 'corporate-bold',
    antiSlopRule: 'Separate chapters with crisp hairline borders, never heavy boxed cards.',
    slotBudget: { headlineMaxWords: 5, subtitleMaxWords: 12, itemsMin: 3, itemsMax: 5, itemBodyMaxWords: 10 },
    canvasMode: 'presentation',
    archetype: 'agenda',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { agendaTopology: 'horizontal-strips', itemCount: 4 },
    previewSeed: 2029,
  },

  // CONTENT
  {
    id: 'content-icon-matrix',
    name: '2×3 Geometric Icon Matrix',
    category: 'content',
    intent: 'Present 6 crisp product capabilities, principles, or pillars with geometric vector glyphs.',
    gridTheory: '12-Col Modular · 3×2 Equal Grid with Optical Gutters',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'minimal-editorial',
    antiSlopRule: 'Limit each feature cell to a 3-word title and 1-sentence caption.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 4, itemsMax: 6, itemBodyMaxWords: 12 },
    canvasMode: 'presentation',
    archetype: 'content',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { contentTopology: 'icon-matrix', itemCount: 6 },
    previewSeed: 3011,
  },
  {
    id: 'content-device-showcase',
    name: 'Device Showcase + Highlights',
    category: 'content',
    intent: 'Explain a software workflow or mobile feature alongside a structured hardware showcase.',
    gridTheory: 'Asymmetric 44/56 Split · Hardware Anchor + Narrative Stack',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'modern-tech',
    antiSlopRule: 'Pair at most 3 concise highlight cards next to the primary device focal point.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 2, itemsMax: 3, itemBodyMaxWords: 14 },
    canvasMode: 'presentation',
    archetype: 'content',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { contentTopology: 'device-showcase', itemCount: 3 },
    previewSeed: 3025,
  },
  {
    id: 'content-editorial-split',
    name: 'Editorial Narrative + Media Split',
    category: 'content',
    intent: 'Classic storytelling slide pairing a focused thesis with an editorial visual frame.',
    gridTheory: 'Golden Ratio (1:1.618) · Dual Column Split',
    whitespaceTarget: '30–38%',
    recommendedStyle: 'editorial-magazine',
    antiSlopRule: 'Maintain 45–60ch reading measure; avoid stuffing paragraphs into tiny boxes.',
    slotBudget: { headlineMaxWords: 7, subtitleMaxWords: 18, itemsMin: 2, itemsMax: 3, itemBodyMaxWords: 18 },
    canvasMode: 'presentation',
    archetype: 'content',
    structure: 'editorial',
    proportionSystem: 'golden',
    contextPatch: { contentTopology: 'editorial-split', itemCount: 3 },
    previewSeed: 3041,
  },
  {
    id: 'content-thesis-evidence',
    name: 'Top Thesis + Evidence Columns',
    category: 'content',
    intent: 'Consulting-grade executive slide: one overarching claim supported by 3 structured proofs.',
    gridTheory: '12-Col Consulting Grid · 30% Thesis Band / 70% 3-Col Proof',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'corporate-bold',
    antiSlopRule: 'Every evidence column must start with a clear anchor label and scannable body.',
    slotBudget: { headlineMaxWords: 8, subtitleMaxWords: 16, itemsMin: 3, itemsMax: 3, itemBodyMaxWords: 16 },
    canvasMode: 'presentation',
    archetype: 'content',
    structure: 'editorial',
    proportionSystem: 'thirds',
    contextPatch: { contentTopology: 'thesis-evidence', itemCount: 3 },
    previewSeed: 3053,
  },

  // INFOGRAPHIC / DATA
  {
    id: 'infographic-staircase-kpi',
    name: 'Staircase Ascending KPIs',
    category: 'infographic',
    intent: 'Communicate compounding growth, revenue expansion, or phased financial targets visually.',
    gridTheory: '12-Col Progressive Elevation · Baseline-Aligned Stepped Bars',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'swiss-brutalist',
    antiSlopRule: 'Highlight only the terminal target step in the 10% accent color.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 3, itemsMax: 5, itemBodyMaxWords: 6 },
    canvasMode: 'presentation',
    archetype: 'infographic',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { infographicTopology: 'staircase-growth', itemCount: 4 },
    previewSeed: 4013,
  },
  {
    id: 'infographic-number-mosaic',
    name: 'Color-Block Number Mosaic',
    category: 'infographic',
    intent: 'Turn 3–4 headline traction stats into bold architectural typographic tiles.',
    gridTheory: 'Asymmetric Mosaic Grid · Varied Area Weighting',
    whitespaceTarget: '24–30%',
    recommendedStyle: 'color-block-mosaic',
    antiSlopRule: 'Use tabular numerals at high display scale; keep metric labels under 4 words.',
    slotBudget: { headlineMaxWords: 5, subtitleMaxWords: 12, itemsMin: 3, itemsMax: 4, itemBodyMaxWords: 8 },
    canvasMode: 'presentation',
    archetype: 'infographic',
    structure: 'editorial',
    proportionSystem: 'golden',
    contextPatch: { infographicTopology: 'mosaic-numbers', itemCount: 4 },
    previewSeed: 4027,
  },
  {
    id: 'infographic-kpi-dashboard',
    name: 'KPI Ribbon + Bar Chart + Gauge',
    category: 'infographic',
    intent: 'Quarterly review dashboard combining top-line KPIs, comparative bars, and target progress.',
    gridTheory: '12-Col Executive Grid · Top KPI Strip + 65/35 Data Split',
    whitespaceTarget: '26–32%',
    recommendedStyle: 'modern-tech',
    antiSlopRule: 'Use direct inline data labels on bars; omit redundant gridlines and legends.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 3, itemsMax: 5, itemBodyMaxWords: 6 },
    canvasMode: 'presentation',
    archetype: 'infographic',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { infographicTopology: 'kpi-dashboard', itemCount: 4 },
    previewSeed: 4039,
  },
  {
    id: 'infographic-process-funnel',
    name: 'Conversion & Process Funnel',
    category: 'infographic',
    intent: 'Visualize sales pipeline drop-off, onboarding conversion, or multi-stage filtering.',
    gridTheory: 'Asymmetric 38/62 Split · Summary Callout + Stepped Funnel',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'corporate-bold',
    antiSlopRule: 'Order stages strictly monotonically from 100% down with crisp percentage readouts.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 3, itemsMax: 5, itemBodyMaxWords: 8 },
    canvasMode: 'presentation',
    archetype: 'infographic',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { infographicTopology: 'process-funnel', itemCount: 4 },
    previewSeed: 4051,
  },

  // TIMELINE
  {
    id: 'timeline-arc-growth',
    name: 'Curved Growth Arc Trajectory',
    category: 'timeline',
    intent: 'Illustrate strategic momentum or product evolution along an ascending parabolic curve.',
    gridTheory: '12-Col Trajectory Canvas · Parabolic Vector Node Distribution',
    whitespaceTarget: '32–40%',
    recommendedStyle: 'warm-organic',
    antiSlopRule: 'Place 3–5 concise milestone nodes cleanly along the arc with zero overlapping labels.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 3, itemsMax: 5, itemBodyMaxWords: 10 },
    canvasMode: 'presentation',
    archetype: 'timeline',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { timelineTopology: 'arc-growth', itemCount: 4 },
    previewSeed: 5011,
  },
  {
    id: 'timeline-horizontal-rail',
    name: 'Horizontal Connector Rail',
    category: 'timeline',
    intent: 'Classic chronological roadmap with connected milestone nodes across 4–5 phases.',
    gridTheory: '12-Col Horizontal Spine · Equal-Width Milestone Columns',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'minimal-editorial',
    antiSlopRule: 'Keep phase headers short (Q1, Q2, Phase 1) and maintain uniform vertical alignment.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 3, itemsMax: 5, itemBodyMaxWords: 12 },
    canvasMode: 'presentation',
    archetype: 'timeline',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { timelineTopology: 'horizontal-rail', itemCount: 4 },
    previewSeed: 5023,
  },
  {
    id: 'timeline-gantt-roadmap',
    name: 'Gantt Duration Roadmap',
    category: 'timeline',
    intent: 'Show overlapping execution tracks, dependencies, and delivery windows across quarters.',
    gridTheory: '12-Col Schedule Matrix · Track Rows × Quarter Columns',
    whitespaceTarget: '26–32%',
    recommendedStyle: 'corporate-bold',
    antiSlopRule: 'Limit to 4–5 parallel workstreams so row labels remain crisp at projector distance.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 12, itemsMin: 3, itemsMax: 5, itemBodyMaxWords: 8 },
    canvasMode: 'presentation',
    archetype: 'timeline',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { timelineTopology: 'gantt-roadmap', itemCount: 4 },
    previewSeed: 5039,
  },
  {
    id: 'timeline-zigzag-spine',
    name: 'Alternating Zig-Zag Milestones',
    category: 'timeline',
    intent: 'Dynamic visual rhythm alternating milestone cards above and below a central axis.',
    gridTheory: 'Centered Horizontal Axis · Alternating Upper/Lower Grid',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'editorial-magazine',
    antiSlopRule: 'Keep card heights balanced so alternating nodes never crowd the spine.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 12, itemsMin: 4, itemsMax: 5, itemBodyMaxWords: 10 },
    canvasMode: 'presentation',
    archetype: 'timeline',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { timelineTopology: 'zigzag', itemCount: 4 },
    previewSeed: 5051,
  },

  // COMPARISON
  {
    id: 'comparison-feature-matrix',
    name: 'Structured Feature Matrix Table',
    category: 'comparison',
    intent: 'Compare capabilities, tiers, or vendors across clear evaluation criteria in a crisp table.',
    gridTheory: '12-Col Tabular Grid · Aligned Row Baselines',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'minimal-editorial',
    antiSlopRule: 'Max 5–6 criteria rows and 3 comparison columns; highlight only the recommended column.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 2, itemsMax: 3, itemBodyMaxWords: 6 },
    canvasMode: 'presentation',
    archetype: 'comparison',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { comparisonTopology: 'feature-matrix', comparisonMode: 'tier-matrix', itemCount: 3 },
    previewSeed: 6011,
  },
  {
    id: 'comparison-split-columns',
    name: 'Before vs. After Split Columns',
    category: 'comparison',
    intent: 'Contrast legacy friction against the new solution with clear chromatic hierarchy.',
    gridTheory: '50/50 Symmetrical Split · Muted Surface vs Accent Emphasis',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'corporate-bold',
    antiSlopRule: 'Mute the "Before" column and reserve the 10% accent exclusively for the target state.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 2, itemsMax: 2, itemBodyMaxWords: 14 },
    canvasMode: 'presentation',
    archetype: 'comparison',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { comparisonTopology: 'split-columns', comparisonMode: 'before-after', itemCount: 2 },
    previewSeed: 6029,
  },
  {
    id: 'comparison-versus-focal',
    name: 'Head-to-Head Versus Verdict',
    category: 'comparison',
    intent: 'Executive decision slide weighing Option A vs Option B with an explicit verdict band.',
    gridTheory: '12-Col Dual Contrast · Opposing Columns + Synthesis Strip',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'swiss-brutalist',
    antiSlopRule: 'Keep bullet lists strictly parallel in length across both compared options.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 2, itemsMax: 2, itemBodyMaxWords: 12 },
    canvasMode: 'presentation',
    archetype: 'comparison',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { comparisonTopology: 'versus-focal', comparisonMode: 'option-ab', itemCount: 2 },
    previewSeed: 6043,
  },

  // DIVIDER
  {
    id: 'divider-contrast-block',
    name: 'Contrast Chapter Divider',
    category: 'divider',
    intent: 'Reset audience attention between major narrative acts with a bold chromatic chapter numeral.',
    gridTheory: 'Asymmetric 35/65 Split · Accent Numeral Block + Title',
    whitespaceTarget: '40–48%',
    recommendedStyle: 'swiss-brutalist',
    antiSlopRule: 'Keep copy to a chapter numeral, 3–5 word title, and single-line subtitle.',
    slotBudget: { headlineMaxWords: 5, subtitleMaxWords: 12, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'divider',
    structure: 'editorial',
    proportionSystem: 'split-70-30',
    contextPatch: { dividerTopology: 'contrast-block', chapterNumber: '02' },
    previewSeed: 7011,
  },
  {
    id: 'divider-golden-band',
    name: 'Golden Ratio Section Band',
    category: 'divider',
    intent: 'Quiet editorial pause using generous negative space and a golden-ratio focal band.',
    gridTheory: 'Golden Ratio (1:1.618) · Minimalist Negative-Space Pause',
    whitespaceTarget: '45–55%',
    recommendedStyle: 'editorial-magazine',
    antiSlopRule: 'Never add filler bullet lists on section dividers; let negative space work.',
    slotBudget: { headlineMaxWords: 5, subtitleMaxWords: 12, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'divider',
    structure: 'editorial',
    proportionSystem: 'golden',
    contextPatch: { dividerTopology: 'golden-band', chapterNumber: '03' },
    previewSeed: 7027,
  },

  // QUOTE
  {
    id: 'quote-metric-spotlight',
    name: 'Hero Metric + Editorial Statement',
    category: 'quote',
    intent: 'Anchor a bold customer proof point or market statistic beside a single unforgettable quote.',
    gridTheory: 'Asymmetric 42/58 Split · Monumental Stat + Pullquote',
    whitespaceTarget: '34–42%',
    recommendedStyle: 'dark-mode',
    antiSlopRule: 'Feature exactly one headline statistic and one 15–24 word statement.',
    slotBudget: { headlineMaxWords: 22, subtitleMaxWords: 8, itemsMin: 1, itemsMax: 1, itemBodyMaxWords: 12 },
    canvasMode: 'presentation',
    archetype: 'quote',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { quoteTopology: 'metric-spotlight' },
    previewSeed: 8011,
  },
  {
    id: 'quote-visual-split',
    name: 'Visual Frame + Contrast Pullquote',
    category: 'quote',
    intent: 'Pair a founder/customer portrait frame with an editorial quotation and attribution.',
    gridTheory: 'Golden Ratio Split · Visual Portrait + High-Contrast Quote',
    whitespaceTarget: '32–40%',
    recommendedStyle: 'warm-organic',
    antiSlopRule: 'Use serif or high-contrast display typography for the pullquote with clear attribution.',
    slotBudget: { headlineMaxWords: 24, subtitleMaxWords: 8, itemsMin: 0, itemsMax: 0, itemBodyMaxWords: 0 },
    canvasMode: 'presentation',
    archetype: 'quote',
    structure: 'editorial',
    proportionSystem: 'golden',
    contextPatch: { quoteTopology: 'visual-split' },
    previewSeed: 8029,
  },

  // CLOSING
  {
    id: 'closing-cta-takeaways',
    name: 'Executive CTA + Key Takeaways',
    category: 'closing',
    intent: 'End with 3 memorable takeaways alongside a crisp call-to-action and contact block.',
    gridTheory: 'Asymmetric 55/45 Split · Primary CTA + Action Checklist',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'minimal-editorial',
    antiSlopRule: 'Keep the final CTA singular and unmistakable; avoid cramming 6 social links.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 2, itemsMax: 3, itemBodyMaxWords: 10 },
    canvasMode: 'presentation',
    archetype: 'closing',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { closingTopology: 'cta-takeaways', itemCount: 3 },
    previewSeed: 9011,
  },
  {
    id: 'closing-action-grid',
    name: 'Next Steps & Contact Grid',
    category: 'closing',
    intent: 'Structured decision-room closing mapping immediate next owners, timeline, and contact.',
    gridTheory: '12-Col Modular Grid · Closing Header + Action Cards',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'corporate-bold',
    antiSlopRule: 'Give each next-step card one clear verb phrase and owner/milestone.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 14, itemsMin: 3, itemsMax: 4, itemBodyMaxWords: 10 },
    canvasMode: 'presentation',
    archetype: 'closing',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { closingTopology: 'action-grid', itemCount: 3 },
    previewSeed: 9023,
  },

  // BENTO SYSTEMS
  {
    id: 'bento-executive-5',
    name: '5-Box Executive Bento Overview',
    category: 'bento',
    intent: 'Synthesize product highlights, a hero metric, and visual proof in a cohesive 5-tile bento.',
    gridTheory: 'Recursive BSP Partition · 1 Hero Anchor + 4 Support Tiles',
    whitespaceTarget: '24–30%',
    recommendedStyle: 'modern-tech',
    antiSlopRule: 'Enforce strict 1-hero hierarchy; never give every tile the same visual weight.',
    slotBudget: { headlineMaxWords: 6, subtitleMaxWords: 12, itemsMin: 4, itemsMax: 5, itemBodyMaxWords: 10 },
    canvasMode: 'presentation',
    archetype: 'content',
    structure: 'bento',
    proportionSystem: 'golden',
    contextPatch: {},
    bentoCount: 5,
    bentoHeader: 'top',
    previewSeed: 11011,
  },
  {
    id: 'bento-metrics-6',
    name: '6-Box Traction & Metrics Bento',
    category: 'bento',
    intent: 'Investor-grade metrics wall combining KPI callouts, progress bars, and visual telemetry.',
    gridTheory: 'Recursive BSP Partition · 6-Cell Proportional Data Matrix',
    whitespaceTarget: '22–28%',
    recommendedStyle: 'dark-mode',
    antiSlopRule: 'Reserve accent fill for at most 1 out of 6 tiles to preserve visual calm.',
    slotBudget: { headlineMaxWords: 5, subtitleMaxWords: 12, itemsMin: 5, itemsMax: 6, itemBodyMaxWords: 8 },
    canvasMode: 'presentation',
    archetype: 'infographic',
    structure: 'bento',
    proportionSystem: '12-col',
    contextPatch: {},
    bentoCount: 6,
    bentoHeader: 'top',
    previewSeed: 11027,
  },

  // LANDING HERO
  {
    id: 'landing-dual-device',
    name: 'Dual Device Landing Hero',
    category: 'landing',
    intent: 'Above-the-fold product pitch pairing value proposition, CTA, and multi-device preview.',
    gridTheory: '12-Col Web Hero · 48/52 Headline + Hardware Stage',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'modern-tech',
    antiSlopRule: 'One primary CTA + one muted secondary CTA; zero floating badge clutter.',
    slotBudget: { headlineMaxWords: 7, subtitleMaxWords: 18, itemsMin: 2, itemsMax: 3, itemBodyMaxWords: 8 },
    canvasMode: 'landing',
    archetype: 'cover',
    structure: 'editorial',
    proportionSystem: 'split-60-40',
    contextPatch: { landingTopology: 'dual-device-grid', itemCount: 3 },
    previewSeed: 12011,
  },
  {
    id: 'landing-split-proof',
    name: 'Split Hero + Social Proof Strip',
    category: 'landing',
    intent: 'Conversion-focused SaaS hero with quantified proof anchors aligned along the lower rail.',
    gridTheory: '12-Col Editorial Hero · Upper Split + Bottom Proof Strip',
    whitespaceTarget: '30–36%',
    recommendedStyle: 'minimal-editorial',
    antiSlopRule: 'Anchor proof metrics cleanly on one shared horizontal baseline.',
    slotBudget: { headlineMaxWords: 7, subtitleMaxWords: 18, itemsMin: 3, itemsMax: 3, itemBodyMaxWords: 6 },
    canvasMode: 'landing',
    archetype: 'cover',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { landingTopology: 'split-proof', itemCount: 3 },
    previewSeed: 12029,
  },

  // BRAND SHEET
  {
    id: 'brand-poster-specimen',
    name: 'Typographic Brand Specimen Poster',
    category: 'brand',
    intent: 'Present wordmark, 60-30-10 color ratios, and type scale on a single museum-grade sheet.',
    gridTheory: '12-Col Swiss Specimen · Asymmetric Monograph Grid',
    whitespaceTarget: '26–32%',
    recommendedStyle: 'swiss-brutalist',
    antiSlopRule: 'Display exact HEX codes and 60-30-10 ratios in tabular monospace.',
    slotBudget: { headlineMaxWords: 4, subtitleMaxWords: 12, itemsMin: 3, itemsMax: 4, itemBodyMaxWords: 8 },
    canvasMode: 'brand',
    archetype: 'content',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { brandTopology: 'poster-specimen' },
    previewSeed: 13011,
  },
  {
    id: 'brand-matrix-2x2',
    name: '2×2 Identity System Matrix',
    category: 'brand',
    intent: 'Complete one-page brand guideline covering logo, palette, typography, and grid spec.',
    gridTheory: 'Balanced 2×2 Architectural Matrix · Equal Optical Margins',
    whitespaceTarget: '28–34%',
    recommendedStyle: 'minimal-editorial',
    antiSlopRule: 'Keep all 4 quadrants aligned to identical inner padding and corner radius.',
    slotBudget: { headlineMaxWords: 4, subtitleMaxWords: 12, itemsMin: 4, itemsMax: 4, itemBodyMaxWords: 8 },
    canvasMode: 'brand',
    archetype: 'content',
    structure: 'editorial',
    proportionSystem: '12-col',
    contextPatch: { brandTopology: 'matrix-2x2' },
    previewSeed: 13027,
  },
];

export function getPatternById(id: string): PatternSpec | undefined {
  const clean = id.trim().toLowerCase();
  return CURATED_PATTERNS.find((p) => p.id.toLowerCase() === clean);
}

/**
 * Resolves a VisualDNA tailored to a pattern's native World Design Movement
 * (used when the user toggles "Native Styles" in the Pattern Library).
 */
export function buildNativeStyleDNA(style: AestheticStyle, seed = 0): VisualDNA {
  const recipe =
    WORLD_STYLE_PRESETS.find((w) => w.id === style) || WORLD_STYLE_PRESETS[0];
  const palCount = getAutoPaletteCount(recipe.id);
  const palIdx = Math.abs(seed) % Math.max(1, palCount);
  return {
    aesthetic: recipe.id,
    cornerRadius: recipe.cornerRadius,
    surfaceStyle: recipe.surfaceStyle,
    margin: 72,
    gutter: 24,
    colorMode: 'auto',
    customBrandHex: ['#2563EB'],
    paletteIndex: palIdx,
    palette: resolvePalette('auto', recipe.id, palIdx, ['#2563EB']),
    headingFont: recipe.headingFont,
    bodyFont: recipe.bodyFont,
    typeScale: 1.25,
  };
}

/**
 * Instantiates a live 1920x1080 GeneratedSlide directly from a curated PatternSpec
 * under either the user's current VisualDNA or the pattern's native World Movement style.
 */
export function instantiatePatternSlide(
  spec: PatternSpec,
  dna: VisualDNA,
  opts?: {
    customTitle?: string;
    brandName?: string;
    itemCount?: number;
    chapterNumber?: string;
    seed?: number;
    slideId?: string;
    overrideDNA?: boolean;
  }
): GeneratedSlide {
  const contextSpec: ContextSpec = {
    ...createDefaultContextSpec(),
    ...spec.contextPatch,
    ...(opts?.customTitle ? { customTitle: opts.customTitle } : {}),
    ...(opts?.brandName ? { brandName: opts.brandName } : {}),
    ...(opts?.itemCount ? { itemCount: opts.itemCount } : {}),
    ...(opts?.chapterNumber ? { chapterNumber: opts.chapterNumber } : {}),
  };

  const slide = generateUniqueSlide(
    {
      canvasMode: spec.canvasMode,
      archetype: spec.archetype,
      structure: spec.structure,
      proportionSystem: spec.proportionSystem,
      bentoCount: spec.bentoCount ?? 5,
      bentoHeader: spec.bentoHeader ?? 'top',
      focalPreference: spec.archetype === 'infographic' ? 'data' : 'typography',
      contextSpec,
      dna,
    },
    [],
    opts?.slideId,
    opts?.overrideDNA ?? false,
    opts?.seed ?? spec.previewSeed
  );

  return {
    ...slide,
    name: spec.name,
    variantLabel: `${spec.id} · ${spec.gridTheory}`,
  };
}
