import {
  AgendaItemDatum,
  ChartBarDatum,
  ComparisonMode,
  ComparisonTableRow,
  ContextSpec,
  FunnelStageDatum,
  GanttRowDatum,
  GeometricShapePrimitive,
} from '../types/layout';

export function createDefaultContextSpec(): ContextSpec {
  return {
    customTitle: '',
    brandName: 'MODULA',
    itemCount: 4,
    chapterNumber: '02',
    timelineTopology: 'auto',
    comparisonMode: 'before-after',
    comparisonTopology: 'auto',
    infographicTopology: 'auto',
    agendaTopology: 'auto',
    coverTopology: 'auto',
    contentTopology: 'auto',
    quoteTopology: 'auto',
    dividerTopology: 'auto',
    closingTopology: 'auto',
    landingTopology: 'auto',
    brandTopology: 'auto',
  };
}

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

export const AGENDA_ITEMS_POOL: AgendaItemDatum[] = [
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
    title: 'Risk & Governance Controls',
    detail: 'Security audits, compliance readiness, and continuity protocols.',
  },
  {
    number: '07',
    title: 'Financial Forecast',
    detail: 'Unit economics, margin expansion, and capital allocation.',
  },
  {
    number: '08',
    title: 'Next Steps & Alignment',
    detail: 'Decision owners, resource allocation, and Q1 kickoff targets.',
  },
];

export const AGENDA_SETS = [
  {
    eyebrow: 'SESSION OVERVIEW',
    title: 'Key Chapters & Discussion Flow',
    items: AGENDA_ITEMS_POOL,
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
  {
    eyebrow: 'RETENTION BY COHORT',
    title: '12-Month Enterprise Expansion Rate',
    bars: [
      { label: 'Enterprise Tier', value: 96, displayValue: '134%' },
      { label: 'Mid-Market', value: 82, displayValue: '118%' },
      { label: 'Growth Teams', value: 71, displayValue: '109%' },
      { label: 'Agency Partners', value: 64, displayValue: '104%' },
    ],
  },
];

export const FUNNEL_STAGES_POOL: FunnelStageDatum[] = [
  { stage: '01 · Awareness & Inbound', value: '48,200', pct: 100, note: 'Organic & partner visits' },
  { stage: '02 · Qualified Workspaces', value: '14,600', pct: 76, note: '30.3% signup conversion' },
  { stage: '03 · Active Deck Export', value: '8,940', pct: 56, note: '61.2% activation rate' },
  { stage: '04 · Team Expansion', value: '3,410', pct: 38, note: 'Multi-seat adoption' },
  { stage: '05 · Annual Enterprise', value: '1,280', pct: 24, note: '94% renewal retention' },
];

export interface ComparisonDataset {
  eyebrow: string;
  title: string;
  columns: { eyebrow: string; title: string; bullets: string[] }[];
  tableHeaders: string[];
  tableRows: ComparisonTableRow[];
  verdictValue: string;
  verdictLabel: string;
  verdictDelta: string;
}

export function getComparisonDataset(mode: ComparisonMode): ComparisonDataset {
  if (mode === 'pros-cons') {
    return {
      eyebrow: 'TRADE-OFF EVALUATION',
      title: 'Strengths & Operational Considerations',
      columns: [
        {
          eyebrow: 'KEY ADVANTAGES',
          title: 'Strategic Strengths',
          bullets: [
            'Instant mathematically verified layout balance on every slide',
            'Zero visual drift across large multi-contributor decks',
            'Automatic WCAG AA/AAA text legibility across brand palettes',
            'Direct editable native shape export for Canva workflows',
          ],
        },
        {
          eyebrow: 'CONSIDERATIONS',
          title: 'Constraints to Plan For',
          bullets: [
            'Requires defining core brand tokens upfront before scaling',
            'Highly bespoke editorial art pieces still need manual polish',
            'Dense tables should be split cleanly across multiple slides',
            'Teams must align on shared Google Fonts library choices',
          ],
        },
        {
          eyebrow: 'MITIGATION',
          title: 'Recommended Safeguards',
          bullets: [
            'Enable per-slide Visual DNA override for hero contrast slides',
            'Use Design X-Ray overlay to audit focal hierarchy in seconds',
            'Pair strict grid geometry with final copy tweaks inside Canva',
            'Standardize 16:9 templates per department archetype',
          ],
        },
      ],
      tableHeaders: ['Dimension', 'Advantages', 'Considerations'],
      tableRows: [
        { criterion: 'Production Speed', values: ['Seconds per slide', 'Initial DNA setup'] },
        { criterion: 'Grid Consistency', values: ['Strict 8px spatial math', 'Requires discipline'] },
        { criterion: 'Brand Contrast', values: ['WCAG auto-adjusted', 'Review dark photo overlays'] },
        { criterion: 'Canva Editing', values: ['100% native editable shapes', 'Swap media frames manually'] },
      ],
      verdictValue: '92% Net Gain',
      verdictLabel: 'Faster Turnaround While Maintaining Strict Brand Governance',
      verdictDelta: 'Recommended Rollout',
    };
  }

  if (mode === 'option-ab') {
    return {
      eyebrow: 'OPTION EVALUATION',
      title: 'Option A: Standard Grid vs. Option B: Modular Bento',
      columns: [
        {
          eyebrow: 'OPTION A · EDITORIAL',
          title: 'Classic Proportion Grid',
          bullets: [
            'Guided by Golden Ratio (1:1.618), Rule of Thirds, or 12-Col',
            'Ideal for executive storytelling, keynote narratives, and quotes',
            'Generous whitespace creates calm reading cadence',
            'Strong single focal anchor per slide frame',
          ],
        },
        {
          eyebrow: 'OPTION B · BENTO',
          title: 'Parametric Bento Architecture',
          bullets: [
            'Recursive space partitioning fits 2–12 distinct data modules',
            'Ideal for dashboards, product showcases, and capability maps',
            'Built-in aspect ratio guard eliminates awkward slivers',
            'Tiered hierarchy cleanly separates Hero, Secondary, and Micro stats',
          ],
        },
        {
          eyebrow: 'OPTION C · HYBRID',
          title: 'Mixed Deck Sequence',
          bullets: [
            'Open with Editorial Cover & Agenda for narrative clarity',
            'Switch to Bento Infographic for dense KPI storytelling',
            'Inherit unified Visual DNA across both layout paradigms',
            'Close with clean Editorial CTA & Takeaways',
          ],
        },
      ],
      tableHeaders: ['Criteria', 'Option A (Editorial)', 'Option B (Bento)'],
      tableRows: [
        { criterion: 'Best Use Case', values: ['Keynote narratives & covers', 'KPI dashboards & product maps'] },
        { criterion: 'Density Capacity', values: ['2–4 structured zones', '2–12 parametric modules'] },
        { criterion: 'Math Foundation', values: ['Golden Ratio & 12-Column', 'Recursive BSP + Ratio Guard'] },
        { criterion: 'Visual Rhythm', values: ['Airy editorial whitespace', 'Modular card hierarchy'] },
      ],
      verdictValue: 'Best Together',
      verdictLabel: 'Combine Editorial Openings with Bento Data Slides Under Shared DNA',
      verdictDelta: 'Hybrid Deck Standard',
    };
  }

  if (mode === 'tier-matrix') {
    return {
      eyebrow: 'TIER ARCHITECTURE',
      title: 'Capability Matrix Across Deployment Tiers',
      columns: [
        {
          eyebrow: 'TIER 01 · STARTER',
          title: 'Core Studio',
          bullets: [
            'All 9 presentation slide archetypes & 16:9 canvas',
            'Auto 60–30–10 palettes & curated Google Fonts',
            'Instant Canva-ready PPTX export per slide',
            'Local session undo/redo & anti-repeat engine',
          ],
        },
        {
          eyebrow: 'TIER 02 · GROWTH',
          title: 'Brand System Pro',
          bullets: [
            'Custom 3-HEX brand derivation & WCAG verification',
            'Multi-slide deck builder with Visual DNA inheritance',
            'Parametric Bento Engine up to 12 balanced boxes',
            'Design X-Ray proportion & quadrant weight inspector',
          ],
        },
        {
          eyebrow: 'TIER 03 · ENTERPRISE',
          title: 'Global Organization',
          bullets: [
            'Locked corporate typography & approved HEX governance',
            'Dedicated Landing Hero & Brand Guidelines sheet exports',
            'Unlimited deck sequences with consistent spatial math',
            'Zero-latency browser-native privacy & offline execution',
          ],
        },
      ],
      tableHeaders: ['Feature', 'Starter', 'Growth', 'Enterprise'],
      tableRows: [
        { criterion: 'Slide Archetypes', values: ['All 9 Modes', 'All 9 + Bento', 'Full Suite + Brand'] },
        { criterion: 'Color Governance', values: ['Auto Palettes', 'Custom Brand HEX', 'Locked Brand DNA'] },
        { criterion: 'Grid Inspection', values: ['Safe Margins', 'Design X-Ray', 'X-Ray + Weight Math'] },
        { criterion: 'Export Format', values: ['Editable PPTX', 'Full Deck PPTX', 'Canva-Ready PPTX'] },
      ],
      verdictValue: '100% Native',
      verdictLabel: 'Every Tier Exports Editable Shapes Ready for Immediate Canva Editing',
      verdictDelta: 'Zero Raster Lock-In',
    };
  }

  // Default: before-after
  return {
    eyebrow: 'ARCHITECTURAL COMPARISON',
    title: 'Legacy Workflow vs. Algorithmic Layout System',
    columns: [
      {
        eyebrow: 'BEFORE · LEGACY',
        title: 'Manual Slide Assembly',
        bullets: [
          'Inconsistent margins and ad-hoc spacing across contributors',
          'Hours spent nudging boxes and aligning typography manually',
          'Contrast issues and overflow errors discovered late in review',
          'Brand guidelines drift whenever decks are duplicated',
        ],
      },
      {
        eyebrow: 'AFTER · ALGORITHMIC',
        title: 'Parametric Grid & Bento System',
        bullets: [
          'Strict 8px spatial rhythm with mathematically balanced gutters',
          'Instant non-repeating compositions tuned to visual hierarchy',
          'Automatic WCAG contrast calculation on every surface fill',
          'Editable Canva-ready PPTX export preserving exact fonts & HEX',
        ],
      },
      {
        eyebrow: 'MEASURED OUTCOME',
        title: 'Team-Wide Impact',
        bullets: [
          '4.2× faster first-draft turnaround for pitch & strategy decks',
          'Zero broken typography or text clipping during reviews',
          'Unified Visual DNA inherited automatically across all slides',
          'Consistent executive polish from slide 01 to closing CTA',
        ],
      },
    ],
    tableHeaders: ['Workflow Step', 'Before (Manual)', 'After (Algorithmic)'],
    tableRows: [
      { criterion: 'Grid & Spacing', values: ['Eyeballed alignments', 'Strict 8px spatial rhythm'] },
      { criterion: 'Layout Exploration', values: ['20–40 min per draft', 'Instant unique generation'] },
      { criterion: 'Color Contrast', values: ['Manual guesswork', 'Auto WCAG AA/AAA ink'] },
      { criterion: 'Multi-Slide Brand', values: ['Manual copy-paste drift', 'Automatic DNA inheritance'] },
    ],
    verdictValue: '4.2× Faster',
    verdictLabel: 'Verified Production Velocity Gain with Algorithmic Grids',
    verdictDelta: 'Zero Overflow Errors',
  };
}

export const COMPARISON_PAIR = {
  eyebrow: 'ARCHITECTURAL COMPARISON',
  title: 'Legacy Workflow vs. Algorithmic Layout System',
  left: getComparisonDataset('before-after').columns[0],
  right: getComparisonDataset('before-after').columns[1],
};

export const TIMELINE_STEPS = [
  {
    stepIndex: '01',
    stepDate: 'PHASE 01 · Q1',
    title: 'Discovery & Audit',
    body: 'Establish baseline tokens, typographic scales, and audience narrative goals.',
  },
  {
    stepIndex: '02',
    stepDate: 'PHASE 02 · Q2',
    title: 'Core Architecture',
    body: 'Build parametric grid geometry, modular components, and contrast validation.',
  },
  {
    stepIndex: '03',
    stepDate: 'PHASE 03 · Q3',
    title: 'Pilot & Validation',
    body: 'Run live deck testing across design and strategy squads with Canva handoff.',
  },
  {
    stepIndex: '04',
    stepDate: 'PHASE 04 · Q4',
    title: 'Global Rollout',
    body: 'Standardize pitch decks, landing headers, and partner brand sheets company-wide.',
  },
  {
    stepIndex: '05',
    stepDate: 'PHASE 05 · NEXT',
    title: 'Automation & Scale',
    body: 'Expand modular archetype libraries and continuous design-system governance.',
  },
  {
    stepIndex: '06',
    stepDate: 'PHASE 06 · HORIZON',
    title: 'Ecosystem Maturity',
    body: 'Unify cross-regional brand telemetry, executive reporting, and partner kits.',
  },
  {
    stepIndex: '07',
    stepDate: 'PHASE 07 · EXPAND',
    title: 'Multi-Brand Kits',
    body: 'Support subsidiary palettes and localized typographic hierarchies seamlessly.',
  },
  {
    stepIndex: '08',
    stepDate: 'PHASE 08 · OPTIMIZE',
    title: 'Continuous Refinement',
    body: 'Measure production velocity gains and iterate core layout grammars quarterly.',
  },
  {
    stepIndex: '09',
    stepDate: 'PHASE 09 · ENABLE',
    title: 'Team Certification',
    body: 'Onboard regional leads with curated blueprint libraries and QA checklists.',
  },
  {
    stepIndex: '10',
    stepDate: 'PHASE 10 · REVIEW',
    title: 'Annual Audit',
    body: 'Benchmark deck consistency, accessibility compliance, and brand recall metrics.',
  },
  {
    stepIndex: '11',
    stepDate: 'PHASE 11 · EVOLVE',
    title: 'System v2 Spec',
    body: 'Introduce next-generation interactive storytelling modules and spatial templates.',
  },
  {
    stepIndex: '12',
    stepDate: 'PHASE 12 · ARCHIVE',
    title: 'Milestone Review',
    body: 'Publish annual impact report and lock next-year strategic roadmap priorities.',
  },
];

export function buildGanttRows(count: number): { columns: string[]; rows: GanttRowDatum[] } {
  const n = Math.max(3, Math.min(6, count));
  const columns = ['Q1 · Foundation', 'Q2 · Build', 'Q3 · Launch', 'Q4 · Scale'];
  const spanStep = Math.round(78 / n);
  const rows: GanttRowDatum[] = TIMELINE_STEPS.slice(0, n).map((st, idx) => {
    const startPct = Math.min(72, Math.round((idx / n) * 68));
    const spanPct = Math.min(100 - startPct, Math.max(24, spanStep + 16));
    return {
      phase: st.stepIndex,
      title: st.title,
      startPct,
      spanPct,
      tag: st.stepDate.split('·')[1]?.trim() || `M${idx + 1}`,
      highlighted: idx === n - 1,
    };
  });
  return { columns, rows };
}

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
    'Instant context-aware layouts tailored to every narrative goal',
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
    { value: '<10ms', label: 'Algorithmic Speed' },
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

export const STAIRCASE_KPI_SETS = [
  {
    eyebrow: 'COMPOUNDING OUTCOMES',
    title: 'Verified Performance Progression by Stage',
    steps: [
      { value: '42%', label: 'Baseline Adoption', sublabel: 'Quarter 1', heightPct: 34 },
      { value: '69%', label: 'Team Standardization', sublabel: 'Quarter 2', heightPct: 56 },
      { value: '76%', label: 'Faster Conversions', sublabel: 'Quarter 3', heightPct: 76 },
      { value: '91%', label: 'Enterprise Retention', sublabel: 'Quarter 4', heightPct: 100, highlighted: true },
    ],
  },
  {
    eyebrow: 'MARKET POTENTIAL',
    title: 'Projected Annual Value Across Segments',
    steps: [
      { value: '$120M', label: 'Core Mid-Market', sublabel: 'Phase 1', heightPct: 36 },
      { value: '$230M', label: 'Regional Expansion', sublabel: 'Phase 2', heightPct: 60 },
      { value: '$340M', label: 'Platform Ecosystem', sublabel: 'Phase 3', heightPct: 80 },
      { value: '$410M', label: 'Global Enterprise', sublabel: 'Phase 4', heightPct: 100, highlighted: true },
    ],
  },
];

export const ARC_CURVE_SETS = [
  {
    eyebrow: 'GROWTH TRAJECTORY',
    title: 'Continuous Capability & Maturity Curve',
    milestones: [
      { index: '01', label: 'Foundation', detail: 'Core audit & shared tokens' },
      { index: '02', label: 'Alignment', detail: 'Unified multi-team templates' },
      { index: '03', label: 'Velocity', detail: 'Automated spatial governance' },
      { index: '04', label: 'Scale', detail: 'Global cross-channel rollout' },
      { index: '05', label: 'Leadership', detail: 'Category-defining brand craft' },
    ],
  },
];

export const ICON_FEATURE_CARDS: {
  eyebrow: string;
  title: string;
  body: string;
  iconKind: 'rings' | 'bars' | 'compass' | 'layers' | 'grid' | 'spark-diamond';
}[] = [
  {
    eyebrow: '01 · ACCESS',
    title: 'Zero-Friction Architecture',
    body: 'Launch structured visual frameworks instantly without manual box nudging.',
    iconKind: 'rings',
  },
  {
    eyebrow: '02 · AUTOMATION',
    title: 'Smart Ratio Enforcement',
    body: 'Automatic golden-ratio and 8px spatial alignment keeps every slide balanced.',
    iconKind: 'bars',
  },
  {
    eyebrow: '03 · DIRECTION',
    title: 'Single Focal Anchor',
    body: 'Guides viewer eye flow intentionally from headline thesis to proof metrics.',
    iconKind: 'compass',
  },
  {
    eyebrow: '04 · MODULARITY',
    title: 'Composable Design Blocks',
    body: 'Mix timelines, charts, mockups, and brand swatches under unified Visual DNA.',
    iconKind: 'layers',
  },
  {
    eyebrow: '05 · PRECISION',
    title: 'Cross-Deck Consistency',
    body: 'Every new slide inherits approved typography, contrast rules, and margins.',
    iconKind: 'grid',
  },
  {
    eyebrow: '06 · EXPORT',
    title: 'Canva-Ready Native Shapes',
    body: 'Export editable vector blocks, text frames, and charts directly to PPTX.',
    iconKind: 'spark-diamond',
  },
];

export const BIG_STAT_MOSAIC_ITEMS = [
  { value: '50', label: 'Global Markets Served', eyebrow: 'REACH' },
  { value: '24/7', label: 'Autonomous Reliability', eyebrow: 'UPTIME' },
  { value: '84%', label: 'Faster Slide Production', eyebrow: 'VELOCITY' },
  { value: '62x', label: 'Layout Exploration Speed', eyebrow: 'SCALE' },
  { value: '3.8h', label: 'Saved Per Presentation', eyebrow: 'EFFICIENCY' },
  { value: '99.9%', label: 'Contrast Verification', eyebrow: 'ACCESSIBILITY' },
];

