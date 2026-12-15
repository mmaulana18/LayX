import {
  AgendaItemDatum,
  ChartBarDatum,
  GeometricShapePrimitive,
} from '../types/layout';

export const COVER_SETS = [
  {
    eyebrow: 'ANNUAL STRATEGY BRIEF · 2026',
    title: 'Designing Systems That Scale Without Friction',
    subtitle:
      'Architectural grid foundations, modular product velocity, and measurable customer growth across every touchpoint.',
    author: 'Prepared by Strategy & Design Group · Q4 Edition',
  },
  {
    eyebrow: 'PRODUCT LAUNCH DECK',
    title: 'Next-Generation Spatial Commerce Platform',
    subtitle:
      'Unifying real-time inventory intelligence, sub-second checkout flows, and adaptive storefront architecture.',
    author: 'Product Leadership · Series B Showcase',
  },
  {
    eyebrow: 'MARKET OUTLOOK REPORT',
    title: 'Precision Infrastructure for Autonomous Operations',
    subtitle:
      'How distributed edge orchestration and predictive analytics cut enterprise latency by half.',
    author: 'Research & Insights Division · Global Briefing',
  },
];

export const AGENDA_SETS: {
  eyebrow: string;
  title: string;
  items: AgendaItemDatum[];
}[] = [
  {
    eyebrow: 'SESSION OVERVIEW',
    title: 'Key Chapters & Discussion Flow',
    items: [
      {
        number: '01',
        title: 'Market Landscape & Shift',
        detail: 'Macro adoption signals and emerging enterprise buyer expectations.',
      },
      {
        number: '02',
        title: 'Core Platform Architecture',
        detail: 'Modular services, data integrity, and zero-downtime deployment.',
      },
      {
        number: '03',
        title: 'Customer Impact Metrics',
        detail: 'Verified efficiency gains and retention benchmarks across cohorts.',
      },
      {
        number: '04',
        title: '2026 Delivery Roadmap',
        detail: 'Quarterly milestones, release gates, and regional expansion.',
      },
      {
        number: '05',
        title: 'Commercial Rollout Plan',
        detail: 'Pricing tiers, partner enablement, and launch calendar.',
      },
      {
        number: '06',
        title: 'Next Steps & Alignment',
        detail: 'Decision owners, resource allocation, and Q1 kickoff targets.',
      },
    ],
  },
];

export const CONTENT_CARDS = [
  {
    eyebrow: 'OPERATIONAL VELOCITY',
    title: 'Modular Design Governance',
    body: 'Standardized tokens and reusable geometry cut campaign production timelines by 58% while keeping visual output consistent.',
  },
  {
    eyebrow: 'DATA CLARITY',
    title: 'Single Source of Truth',
    body: 'Unified telemetry links product engagement directly to revenue retention, eliminating fragmented quarterly reporting.',
  },
  {
    eyebrow: 'CUSTOMER EXPERIENCE',
    title: 'Frictionless Onboarding',
    body: 'Guided setup milestones bring new enterprise teams from initial provisioning to live production in under four days.',
  },
  {
    eyebrow: 'SCALABLE INFRASTRUCTURE',
    title: 'Resilient Edge Delivery',
    body: 'Automated failover and regional caching sustain 99.98% uptime during peak global traffic windows.',
  },
  {
    eyebrow: 'BRAND COHESION',
    title: 'Cross-Channel Precision',
    body: 'Consistent typographic hierarchy and color contrast rules guarantee accessible legibility across web, print, and decks.',
  },
  {
    eyebrow: 'STRATEGIC LEVERAGE',
    title: 'Compounding Efficiency',
    body: 'Every automated workflow frees senior contributors to focus on high-margin client strategy and innovation.',
  },
];

export const KPI_METRICS = [
  { value: '+148%', label: 'Net Revenue Expansion', delta: '+24% YoY' },
  { value: '4.2x', label: 'Faster Design Handoff', delta: 'Verified Q3' },
  { value: '99.98%', label: 'Platform Uptime SLA', delta: 'Zero Outages' },
  { value: '$14.6M', label: 'Annual Recurring Value', delta: '+38% QoQ' },
  { value: '62ms', label: 'Median API Response', delta: '-41% Latency' },
  { value: '94.2%', label: 'Enterprise Retention', delta: 'Top Decile' },
  { value: '18.4K', label: 'Active Workspaces', delta: '+3.1K Added' },
  { value: '3.8 hrs', label: 'Time Saved per Deck', delta: 'Per Designer' },
];

export const CHART_DATASETS: { title: string; eyebrow: string; bars: ChartBarDatum[] }[] = [
  {
    eyebrow: 'REGIONAL PERFORMANCE',
    title: 'Quarterly Adoption by Segment',
    bars: [
      { label: 'North America', value: 92, displayValue: '$6.4M' },
      { label: 'Western Europe', value: 78, displayValue: '$4.8M' },
      { label: 'Asia-Pacific', value: 66, displayValue: '$3.5M' },
      { label: 'Nordics', value: 54, displayValue: '$2.2M' },
      { label: 'Latin America', value: 42, displayValue: '$1.4M' },
    ],
  },
  {
    eyebrow: 'EFFICIENCY BENCHMARK',
    title: 'Production Hours Saved by Workflow',
    bars: [
      { label: 'Layout Systems', value: 88, displayValue: '88%' },
      { label: 'Deck Creation', value: 76, displayValue: '76%' },
      { label: 'Brand Audits', value: 64, displayValue: '64%' },
      { label: 'Asset Handoff', value: 59, displayValue: '59%' },
    ],
  },
];

export const COMPARISON_PAIR = {
  eyebrow: 'ARCHITECTURAL COMPARISON',
  title: 'Legacy Workflow vs. Algorithmic Layout System',
  left: {
    eyebrow: 'LEGACY APPROACH',
    title: 'Manual Slide Assembly',
    bullets: [
      'Inconsistent margins and ad-hoc spacing across contributors',
      'Hours spent nudging boxes and aligning typography manually',
      'Contrast issues and overflow errors discovered late in review',
      'Brand guidelines drift whenever decks are duplicated',
    ],
  },
  right: {
    eyebrow: 'ALGORITHMIC ENGINE',
    title: 'Parametric Grid & Bento System',
    bullets: [
      'Strict 8px spatial rhythm with mathematically balanced gutters',
      'Instant non-repeating compositions tuned to visual hierarchy',
      'Automatic WCAG contrast calculation on every surface fill',
      'Editable Canva-ready PPTX export preserving exact fonts & HEX',
    ],
  },
};

export const TIMELINE_STEPS = [
  {
    stepIndex: '01',
    stepDate: 'Q1 · FOUNDATION',
    title: 'Design System Audit',
    body: 'Establish typographic scales, 60–30–10 color tokens, and baseline grid specifications.',
  },
  {
    stepIndex: '02',
    stepDate: 'Q2 · ARCHITECTURE',
    title: 'Parametric Layout Engine',
    body: 'Deploy binary space partitioning and visual weight balancing for automated slide drafting.',
  },
  {
    stepIndex: '03',
    stepDate: 'Q3 · INTEGRATION',
    title: 'Canva & Deck Pipeline',
    body: 'Enable native shape export and team-wide style inheritance across presentation decks.',
  },
  {
    stepIndex: '04',
    stepDate: 'Q4 · SCALE',
    title: 'Global Brand Rollout',
    body: 'Standardize external pitch decks, landing headers, and partner brand sheets worldwide.',
  },
];

export const QUOTE_SETS = [
  {
    eyebrow: 'DESIGN PRINCIPLE',
    title:
      '“Good grid systems do not constrain creativity—they eliminate structural guesswork so every idea lands with immediate clarity.”',
    author: 'Elena Vance',
    authorRole: 'VP of Brand Architecture, Northstar Labs',
  },
  {
    eyebrow: 'EXECUTIVE PERSPECTIVE',
    title:
      '“When proportion, contrast, and typography work in mathematical harmony, an audience grasps the thesis in three seconds.”',
    author: 'Marcus Lindqvist',
    authorRole: 'Principal Design Director, Forma Studio',
  },
];

export const CLOSING_CONTENT = {
  eyebrow: 'THANK YOU · NEXT STEPS',
  title: 'Ready to Build Your Next Visual System?',
  subtitle:
    'Export this deck directly to Canva as native editable slides or schedule a working session with our team.',
  ctaPrimary: 'Start a Project',
  ctaSecondary: 'hello@modula.studio',
  takeaways: [
    'Mathematically balanced 16:9 grids with zero visual drift',
    'Unified typography and WCAG-safe color tokens across every slide',
    '100% editable native shapes ready for instant Canva refinement',
  ],
};

export const LANDING_HERO_CONTENT = {
  eyebrow: 'DESIGN SYSTEMS · EDITION 2026',
  title: 'Build High-Hierarchy Layouts in Seconds, Not Hours',
  subtitle:
    'Transform mathematical grid theory, golden ratios, and parametric Bento architecture into crisp, client-ready visuals with one click.',
  ctaPrimary: 'Start Building Free',
  ctaSecondary: 'View Architecture',
  proofStats: [
    { value: '1920×1080', label: 'Native 16:9 Canvas' },
    { value: '60/30/10', label: 'Color Contrast Math' },
    { value: '100%', label: 'Canva Editable PPTX' },
  ],
};

export const DIVIDER_SETS = [
  {
    stepIndex: '02',
    eyebrow: 'SECTION TWO',
    title: 'Spatial Architecture & Visual Hierarchy',
    subtitle: 'How proportion systems and focal anchors guide viewer attention.',
  },
  {
    stepIndex: '03',
    eyebrow: 'SECTION THREE',
    title: 'Performance Benchmarks & Growth Signals',
    subtitle: 'Verified operational metrics across enterprise deployments.',
  },
];

/** Generates clean Bauhaus / Swiss vector primitives for illustration frames (also exported to PPTX!) */
export function buildIllustrationPrimitives(seed: number): GeometricShapePrimitive[] {
  const variant = Math.abs(seed) % 3;
  if (variant === 0) {
    return [
      { kind: 'circle', nx: 0.14, ny: 0.16, nw: 0.42, nh: 0.56, colorRole: 'accent', opacity: 0.92 },
      { kind: 'rect', nx: 0.44, ny: 0.34, nw: 0.42, nh: 0.48, colorRole: 'surfaceAlt', opacity: 1 },
      { kind: 'circle', nx: 0.54, ny: 0.14, nw: 0.24, nh: 0.32, colorRole: 'text', opacity: 0.14 },
      { kind: 'line', nx: 0.12, ny: 0.84, nw: 0.76, nh: 0.02, colorRole: 'text', opacity: 0.28 },
    ];
  }
  if (variant === 1) {
    return [
      { kind: 'rect', nx: 0.1, ny: 0.12, nw: 0.34, nh: 0.76, colorRole: 'accent', opacity: 0.9 },
      { kind: 'rect', nx: 0.5, ny: 0.12, nw: 0.4, nh: 0.34, colorRole: 'text', opacity: 0.12 },
      { kind: 'circle', nx: 0.54, ny: 0.52, nw: 0.3, nh: 0.38, colorRole: 'accentSoft', opacity: 1 },
      { kind: 'circle', nx: 0.62, ny: 0.6, nw: 0.14, nh: 0.18, colorRole: 'accent', opacity: 0.95 },
    ];
  }
  return [
    { kind: 'circle', nx: 0.26, ny: 0.14, nw: 0.48, nh: 0.64, colorRole: 'accentSoft', opacity: 1 },
    { kind: 'rect', nx: 0.14, ny: 0.48, nw: 0.72, nh: 0.34, colorRole: 'accent', opacity: 0.92 },
    { kind: 'circle', nx: 0.38, ny: 0.28, nw: 0.24, nh: 0.32, colorRole: 'text', opacity: 0.85 },
  ];
}
