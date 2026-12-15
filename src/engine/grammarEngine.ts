import {
  ElementFillType,
  GenerationParams,
  LayoutElement,
} from '../types/layout';
import {
  AGENDA_ITEMS_POOL,
  ARC_CURVE_SETS,
  BIG_STAT_MOSAIC_ITEMS,
  buildGanttRows,
  buildIllustrationPrimitives,
  CHART_DATASETS,
  CLOSING_CONTENT,
  CONTENT_CARDS,
  COVER_SETS,
  DIVIDER_SETS,
  FUNNEL_STAGES_POOL,
  getComparisonDataset,
  ICON_FEATURE_CARDS,
  KPI_METRICS,
  LANDING_HERO_CONTENT,
  QUOTE_SETS,
  STAIRCASE_KPI_SETS,
  TIMELINE_STEPS,
} from './contentBank';
import {
  CANVAS_H,
  CANVAS_W,
  createRng,
  getProportionLabel,
  snap8,
} from './mathUtils';

function resolveTitle(customTitle: string, fallback: string): string {
  const trimmed = customTitle.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/**
 * Named showcase topologies inspired by real-world presentation & brand design systems:
 * - Curved Growth Arc Timeline (Zekerheid style)
 * - Staircase Ascending KPIs (Prime Slide / Zekerheid style)
 * - Bold Color-Block Mosaic (Mavence / Carbon style)
 * - Multi-Device Showcase Hero (AI-Agents style)
 * - 2x3 Geometric Icon Feature Grid (Robinhood / Eco-Protection style)
 * - Typographic Brand Poster Specimen (Carbon Brand style)
 */
export function buildNamedWorldTopology(
  params: GenerationParams,
  seed: number,
  explicitTopo: string
): { elements: LayoutElement[]; variantLabel: string; splitTrace: string } | null {
  const rng = createRng(seed);
  const { canvasMode, archetype, dna, contextSpec, proportionSystem } = params;
  const m = dna.margin;
  const g = dna.gutter;
  const innerW = CANVAS_W - m * 2;
  const innerH = CANVAS_H - m * 2;
  const propLabel = getProportionLabel(proportionSystem);
  const mirror = rng() > 0.5;
  const headerH = 132;
  const bodyY = m + headerH + g;
  const bodyH = innerH - headerH - g;

  // 1. TIMELINE: Curved Growth Arc
  if (canvasMode === 'presentation' && archetype === 'timeline' && explicitTopo === 'arc-growth') {
    const count = Math.max(3, Math.min(5, contextSpec.itemCount));
    const arcSet = ARC_CURVE_SETS[0];
    const title = resolveTitle(contextSpec.customTitle, arcSet.title);
    const milestones = TIMELINE_STEPS.slice(0, count).map((st) => ({
      index: st.stepIndex,
      label: st.title,
      detail: st.body,
    }));
    const splitBottom = rng() > 0.45;
    const arcH = splitBottom ? snap8(bodyH * 0.62) : bodyH;
    const elements: LayoutElement[] = [
      {
        id: 'arc-tl-header',
        x: m,
        y: m,
        w: innerW,
        h: headerH,
        tier: 'header',
        role: 'header',
        hierarchyTag: 'Header · Arc Timeline',
        fillType: 'none',
        weightScore: 2.0,
        content: { eyebrow: arcSet.eyebrow, title },
      },
      {
        id: 'arc-tl-curve',
        x: m,
        y: bodyY,
        w: innerW,
        h: arcH,
        tier: 'hero',
        role: 'arc-curve',
        hierarchyTag: `Focal · ${count}-Stage Arc`,
        fillType: 'surface',
        weightScore: 3.3,
        content: {
          eyebrow: 'TRAJECTORY CURVE',
          arcMilestones: milestones,
        },
      },
    ];

    if (splitBottom) {
      const stripY = bodyY + arcH + g;
      const stripH = bodyH - arcH - g;
      const colW = snap8((innerW - g * (count - 1)) / count);
      TIMELINE_STEPS.slice(0, count).forEach((st, idx) => {
        elements.push({
          id: `arc-tl-step-${idx}`,
          x: m + idx * (colW + g),
          y: stripY,
          w: idx === count - 1 ? innerW - (colW + g) * (count - 1) : colW,
          h: stripH,
          tier: idx === count - 1 ? 'hero' : 'secondary',
          role: 'timeline-step',
          hierarchyTag: `Phase · ${st.stepIndex}`,
          fillType: idx === count - 1 ? 'accent' : idx % 2 === 0 ? 'surfaceAlt' : 'surface',
          weightScore: 1.5,
          content: st,
        });
      });
    }

    return {
      elements,
      variantLabel: `Timeline · Curved Growth Arc (${count} Stages)`,
      splitTrace: `TL-ARC-N${count}-${splitBottom ? 'CARDS' : 'FULL'}`,
    };
  }

  // 2. INFOGRAPHIC: Staircase Ascending KPIs (Prime Slide / Zekerheid style)
  if (canvasMode === 'presentation' && archetype === 'infographic' && explicitTopo === 'staircase-growth') {
    const ds = STAIRCASE_KPI_SETS[Math.abs(seed) % STAIRCASE_KPI_SETS.length];
    const title = resolveTitle(contextSpec.customTitle, ds.title);
    const withSideNarrative = rng() > 0.4;
    if (withSideNarrative) {
      const sideW = snap8((innerW - g) * (0.3 + rng() * 0.08));
      const chartW = innerW - g - sideW;
      const sideX = mirror ? m + chartW + g : m;
      const chartX = mirror ? m : m + sideW + g;
      const kpiH = 180;
      return {
        elements: [
          {
            id: 'stair-side-copy',
            x: sideX,
            y: m,
            w: sideW,
            h: innerH - kpiH - g,
            tier: 'header',
            role: 'hero-text',
            hierarchyTag: 'Narrative · Thesis',
            fillType: rng() > 0.5 ? 'none' : 'surface',
            weightScore: 2.3,
            content: {
              eyebrow: ds.eyebrow,
              title,
              subtitle: 'Measurable compounding gains validated across quarterly enterprise cohorts.',
            },
          },
          {
            id: 'stair-side-kpi',
            x: sideX,
            y: m + innerH - kpiH,
            w: sideW,
            h: kpiH,
            tier: 'micro',
            role: 'micro-stat',
            hierarchyTag: 'Highlight · Peak',
            fillType: 'accent',
            weightScore: 1.8,
            content: {
              metricValue: KPI_METRICS[0].value,
              metricLabel: KPI_METRICS[0].label,
              metricDelta: KPI_METRICS[0].delta,
            },
          },
          {
            id: 'stair-main',
            x: chartX,
            y: m,
            w: chartW,
            h: innerH,
            tier: 'hero',
            role: 'staircase-kpi',
            hierarchyTag: 'Focal · Staircase KPI',
            fillType: 'surfaceAlt',
            weightScore: 3.4,
            content: {
              eyebrow: 'PROGRESSION BENCHMARK',
              staircaseSteps: ds.steps,
            },
          },
        ],
        variantLabel: `Infographic · Staircase KPI + Narrative`,
        splitTrace: `INFO-STAIR-SIDE-${mirror ? 'R' : 'L'}-${Math.round(sideW / 40)}`,
      };
    }

    return {
      elements: [
        {
          id: 'stair-hdr',
          x: m,
          y: m,
          w: innerW,
          h: headerH,
          tier: 'header',
          role: 'header',
          hierarchyTag: 'Header · Progression',
          fillType: 'none',
          weightScore: 2.0,
          content: { eyebrow: ds.eyebrow, title },
        },
        {
          id: 'stair-full',
          x: m,
          y: bodyY,
          w: innerW,
          h: bodyH,
          tier: 'hero',
          role: 'staircase-kpi',
          hierarchyTag: 'Focal · Stepped KPIs',
          fillType: 'surface',
          weightScore: 3.4,
          content: {
            eyebrow: 'QUARTERLY ESCALATION',
            staircaseSteps: ds.steps,
          },
        },
      ],
      variantLabel: `Infographic · Full-Width Staircase KPIs`,
      splitTrace: `INFO-STAIR-FULL`,
    };
  }

  // 3. INFOGRAPHIC: Bold Color-Block Numbers Mosaic (Mavence style)
  if (canvasMode === 'presentation' && archetype === 'infographic' && explicitTopo === 'mosaic-numbers') {
    const title = resolveTitle(contextSpec.customTitle, 'Key Performance Signals at Scale');
    const leftW = snap8((innerW - g) * (0.44 + rng() * 0.12));
    const rightW = innerW - g - leftW;
    const topH = snap8((innerH - g) * 0.5);
    const botH = innerH - g - topH;
    const halfRightW = snap8((rightW - g) / 2);
    const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];
    return {
      elements: [
        {
          id: 'mos-hero-stat',
          x: mirror ? m + rightW + g : m,
          y: m,
          w: leftW,
          h: topH,
          tier: 'hero',
          role: 'big-stat-mosaic',
          hierarchyTag: 'Focal · Monument Stat',
          fillType: 'accent',
          weightScore: 3.4,
          content: {
            eyebrow: BIG_STAT_MOSAIC_ITEMS[2].eyebrow,
            metricValue: BIG_STAT_MOSAIC_ITEMS[2].value,
            metricLabel: title,
          },
        },
        {
          id: 'mos-chart',
          x: mirror ? m + rightW + g : m,
          y: m + topH + g,
          w: leftW,
          h: botH,
          tier: 'secondary',
          role: 'chart-bars',
          hierarchyTag: 'Data · Breakdown',
          fillType: 'surface',
          weightScore: 2.5,
          content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars.slice(0, 4) },
        },
        {
          id: 'mos-num-1',
          x: mirror ? m : m + leftW + g,
          y: m,
          w: halfRightW,
          h: topH,
          tier: 'secondary',
          role: 'big-stat-mosaic',
          hierarchyTag: 'Stat · Block 01',
          fillType: 'surfaceAlt',
          weightScore: 2.2,
          content: {
            eyebrow: BIG_STAT_MOSAIC_ITEMS[0].eyebrow,
            metricValue: BIG_STAT_MOSAIC_ITEMS[0].value,
            metricLabel: BIG_STAT_MOSAIC_ITEMS[0].label,
          },
        },
        {
          id: 'mos-num-2',
          x: (mirror ? m : m + leftW + g) + halfRightW + g,
          y: m,
          w: rightW - halfRightW - g,
          h: topH,
          tier: 'secondary',
          role: 'big-stat-mosaic',
          hierarchyTag: 'Stat · Block 02',
          fillType: 'surface',
          weightScore: 2.2,
          content: {
            eyebrow: BIG_STAT_MOSAIC_ITEMS[1].eyebrow,
            metricValue: BIG_STAT_MOSAIC_ITEMS[1].value,
            metricLabel: BIG_STAT_MOSAIC_ITEMS[1].label,
          },
        },
        {
          id: 'mos-stair-bot',
          x: mirror ? m : m + leftW + g,
          y: m + topH + g,
          w: rightW,
          h: botH,
          tier: 'secondary',
          role: 'staircase-kpi',
          hierarchyTag: 'Growth · Staircase',
          fillType: 'surfaceAlt',
          weightScore: 2.4,
          content: {
            eyebrow: STAIRCASE_KPI_SETS[0].eyebrow,
            staircaseSteps: STAIRCASE_KPI_SETS[0].steps,
          },
        },
      ],
      variantLabel: `Infographic · Color-Block Number Mosaic`,
      splitTrace: `INFO-MOSAIC-${mirror ? 'R' : 'L'}-${Math.round(leftW / 48)}`,
    };
  }

  // 4. COVER: Bold Color-Block Mosaic Poster (Mavence / Digital Marketing Proposal style)
  if (canvasMode === 'presentation' && archetype === 'cover' && explicitTopo === 'color-block-mosaic') {
    const cov = COVER_SETS[Math.abs(seed) % COVER_SETS.length];
    const title = resolveTitle(contextSpec.customTitle, cov.title);
    const brand = contextSpec.brandName.trim() || 'MODULA';
    const leftW = snap8((innerW - g) * (0.54 + rng() * 0.1));
    const rightW = innerW - g - leftW;
    const topRightH = snap8((innerH - g) * 0.44);
    const botRightH = innerH - g - topRightH;
    const halfRightW = snap8((rightW - g) / 2);

    return {
      elements: [
        {
          id: 'cov-cb-hero',
          x: mirror ? m + rightW + g : m,
          y: m,
          w: leftW,
          h: innerH,
          tier: 'hero',
          role: 'hero-text',
          hierarchyTag: 'Focal · Color Block Title',
          fillType: 'accent',
          weightScore: 3.6,
          content: {
            eyebrow: `${brand} · ${cov.eyebrow}`,
            title,
            subtitle: cov.subtitle,
            author: cov.author,
          },
        },
        {
          id: 'cov-cb-stat1',
          x: mirror ? m : m + leftW + g,
          y: m,
          w: halfRightW,
          h: topRightH,
          tier: 'secondary',
          role: 'big-stat-mosaic',
          hierarchyTag: 'Proof · Edition',
          fillType: 'surface',
          weightScore: 2.1,
          content: {
            eyebrow: 'EDITION',
            metricValue: '26',
            metricLabel: 'Annual Strategy Deck',
          },
        },
        {
          id: 'cov-cb-stat2',
          x: (mirror ? m : m + leftW + g) + halfRightW + g,
          y: m,
          w: rightW - halfRightW - g,
          h: topRightH,
          tier: 'secondary',
          role: 'illustration-frame',
          hierarchyTag: 'Motif · Geometry',
          fillType: 'surfaceAlt',
          weightScore: 2.0,
          content: {
            eyebrow: 'MARK',
            primitives: buildIllustrationPrimitives(seed + 3),
          },
        },
        {
          id: 'cov-cb-media',
          x: mirror ? m : m + leftW + g,
          y: m + topRightH + g,
          w: rightW,
          h: botRightH,
          tier: 'secondary',
          role: 'media-placeholder',
          hierarchyTag: 'Visual · Showcase',
          fillType: 'media',
          weightScore: 2.5,
          content: {
            eyebrow: 'COVER VISUAL',
            mediaLabel: 'Brand Photography / Product Visual',
            mediaRatio: `${(rightW / botRightH).toFixed(2)}:1`,
            mediaStyle: 'architectural',
          },
        },
      ],
      variantLabel: `Cover · Bold Color-Block Mosaic · ${propLabel}`,
      splitTrace: `COV-CBMOSAIC-${mirror ? 'R' : 'L'}-${Math.round(leftW / 48)}`,
    };
  }

  // 5. COVER: Device Showcase Hero (AI-Agents style)
  if (canvasMode === 'presentation' && archetype === 'cover' && explicitTopo === 'device-hero') {
    const cov = COVER_SETS[Math.abs(seed) % COVER_SETS.length];
    const title = resolveTitle(contextSpec.customTitle, cov.title);
    const copyW = snap8((innerW - g) * (0.48 + rng() * 0.08));
    const devW = innerW - g - copyW;
    const variant = rng() > 0.5 ? 'dual-phone' : 'laptop';
    return {
      elements: [
        {
          id: 'cov-dev-copy',
          x: mirror ? m + devW + g : m,
          y: m,
          w: copyW,
          h: innerH,
          tier: 'hero',
          role: 'hero-text',
          hierarchyTag: 'Focal · Cover Copy',
          fillType: 'none',
          weightScore: 3.2,
          content: {
            eyebrow: cov.eyebrow,
            title,
            subtitle: cov.subtitle,
            author: cov.author,
          },
        },
        {
          id: 'cov-dev-frame',
          x: mirror ? m : m + copyW + g,
          y: m,
          w: devW,
          h: innerH,
          tier: 'hero',
          role: 'device-mockup',
          hierarchyTag: 'Focal · Device Showcase',
          fillType: 'surfaceAlt',
          weightScore: 3.1,
          content: {
            eyebrow: 'PRODUCT PREVIEW',
            title: contextSpec.brandName.trim() || 'MODULA',
            subtitle: 'Interactive Workspace Showcase',
            deviceVariant: variant,
          },
        },
      ],
      variantLabel: `Cover · Device Showcase Hero (${variant})`,
      splitTrace: `COV-DEV-${variant}-${mirror ? 'R' : 'L'}`,
    };
  }

  // 6. CONTENT: 2x3 or 2x2 Geometric Icon Feature Grid (Robinhood / Eco-Protection style)
  if (canvasMode === 'presentation' && archetype === 'content' && explicitTopo === 'icon-matrix') {
    const count = Math.max(4, Math.min(6, contextSpec.itemCount >= 4 ? 6 : 4));
    const cols = count === 6 ? 3 : 2;
    const rows = 2;
    const title = resolveTitle(contextSpec.customTitle, 'Core Capabilities & Modular Advantages');
    const colW = snap8((innerW - g * (cols - 1)) / cols);
    const rowH = snap8((bodyH - g * (rows - 1)) / rows);
    const cards = ICON_FEATURE_CARDS.slice(0, count);
    const accentIdx = Math.abs(seed) % count;

    return {
      elements: [
        {
          id: 'cnt-im-header',
          x: m,
          y: m,
          w: innerW,
          h: headerH,
          tier: 'header',
          role: 'header',
          hierarchyTag: 'Header · Feature Matrix',
          fillType: 'none',
          align: rng() > 0.5 ? 'center' : 'left',
          weightScore: 2.0,
          content: { eyebrow: 'CAPABILITY MATRIX', title },
        },
        ...cards.map((card, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          return {
            id: `cnt-im-card-${idx}`,
            x: m + c * (colW + g),
            y: bodyY + r * (rowH + g),
            w: c === cols - 1 ? innerW - (colW + g) * (cols - 1) : colW,
            h: r === rows - 1 ? bodyH - (rowH + g) * (rows - 1) : rowH,
            tier: (idx === accentIdx ? 'hero' : 'secondary') as 'hero' | 'secondary',
            role: 'icon-feature-card' as const,
            hierarchyTag: `Feature · 0${idx + 1}`,
            fillType: (idx === accentIdx ? 'accent' : idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
            weightScore: idx === accentIdx ? 2.4 : 1.5,
            content: {
              eyebrow: card.eyebrow,
              title: card.title,
              body: card.body,
              iconKind: card.iconKind,
            },
          };
        }),
      ],
      variantLabel: `Content · ${cols}×${rows} Geometric Icon Matrix`,
      splitTrace: `CNT-ICONGRID-${cols}X${rows}-A${accentIdx}`,
    };
  }

  // 7. CONTENT: Device Showcase + Modular Points (AI-Agents style)
  if (canvasMode === 'presentation' && archetype === 'content' && explicitTopo === 'device-showcase') {
    const title = resolveTitle(contextSpec.customTitle, 'Live Product Workflow & Operational Impact');
    const devW = snap8((innerW - g) * (0.44 + rng() * 0.08));
    const listW = innerW - g - devW;
    const pts = Math.max(2, Math.min(3, contextSpec.itemCount));
    const cardH = snap8((bodyH - g * (pts - 1)) / pts);
    const variant = rng() > 0.45 ? 'dual-phone' : 'phone';

    return {
      elements: [
        {
          id: 'cnt-ds-hdr',
          x: m,
          y: m,
          w: innerW,
          h: headerH,
          tier: 'header',
          role: 'header',
          hierarchyTag: 'Header · Product Flow',
          fillType: 'none',
          weightScore: 2.0,
          content: { eyebrow: 'PRODUCT SHOWCASE', title },
        },
        {
          id: 'cnt-ds-device',
          x: mirror ? m + listW + g : m,
          y: bodyY,
          w: devW,
          h: bodyH,
          tier: 'hero',
          role: 'device-mockup',
          hierarchyTag: 'Focal · Device Frame',
          fillType: 'surfaceAlt',
          weightScore: 3.2,
          content: {
            eyebrow: 'MOBILE INTERFACE',
            title: contextSpec.brandName.trim() || 'MODULA',
            subtitle: 'Editable UI Screen Frame',
            deviceVariant: variant,
          },
        },
        ...ICON_FEATURE_CARDS.slice(0, pts).map((card, i) => ({
          id: `cnt-ds-pt-${i}`,
          x: mirror ? m : m + devW + g,
          y: bodyY + i * (cardH + g),
          w: listW,
          h: i === pts - 1 ? bodyH - (cardH + g) * (pts - 1) : cardH,
          tier: 'secondary' as const,
          role: 'icon-feature-card' as const,
          hierarchyTag: `Highlight · 0${i + 1}`,
          fillType: (i === 0 ? 'accent' : i % 2 === 1 ? 'surface' : 'surfaceAlt') as ElementFillType,
          weightScore: 1.7,
          content: {
            eyebrow: card.eyebrow,
            title: card.title,
            body: card.body,
            iconKind: card.iconKind,
          },
        })),
      ],
      variantLabel: `Content · Device Showcase + ${pts} Highlights`,
      splitTrace: `CNT-DEVSHOW-${variant}-${pts}-${mirror ? 'R' : 'L'}`,
    };
  }

  // 8. LANDING: Dual Device Showcase Grid
  if (canvasMode === 'landing' && explicitTopo === 'dual-device-grid') {
    const headline = resolveTitle(contextSpec.customTitle, LANDING_HERO_CONTENT.title);
    const leftW = snap8((innerW - g) * 0.5);
    const rightW = innerW - g - leftW;
    const stripH = 148;
    const mainH = innerH - stripH - g;
    const proofCount = 3;
    const pW = snap8((innerW - g * (proofCount - 1)) / proofCount);
    return {
      elements: [
        {
          id: 'land-dd-copy',
          x: mirror ? m + rightW + g : m,
          y: m,
          w: leftW,
          h: mainH,
          tier: 'hero',
          role: 'hero-text',
          hierarchyTag: 'Focal · Hero Copy',
          fillType: 'none',
          weightScore: 3.3,
          content: {
            eyebrow: LANDING_HERO_CONTENT.eyebrow,
            title: headline,
            subtitle: LANDING_HERO_CONTENT.subtitle,
            ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
            ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
          },
        },
        {
          id: 'land-dd-mock',
          x: mirror ? m : m + leftW + g,
          y: m,
          w: rightW,
          h: mainH,
          tier: 'hero',
          role: 'device-mockup',
          hierarchyTag: 'Focal · Dual Mobile',
          fillType: 'surfaceAlt',
          weightScore: 3.1,
          content: {
            eyebrow: 'CROSS-DEVICE SUITE',
            title: contextSpec.brandName.trim() || 'MODULA',
            subtitle: 'Responsive Product Showcase',
            deviceVariant: 'dual-phone',
          },
        },
        ...LANDING_HERO_CONTENT.proofStats.slice(0, proofCount).map((st, idx) => ({
          id: `land-dd-proof-${idx}`,
          x: m + idx * (pW + g),
          y: m + mainH + g,
          w: idx === proofCount - 1 ? innerW - (pW + g) * (proofCount - 1) : pW,
          h: stripH,
          tier: 'micro' as const,
          role: 'micro-stat' as const,
          hierarchyTag: `Proof · 0${idx + 1}`,
          fillType: (idx === 0 ? 'accent' : 'surface') as ElementFillType,
          weightScore: 1.2,
          content: { metricValue: st.value, metricLabel: st.label },
        })),
      ],
      variantLabel: `Landing · Dual Device Showcase + Proof`,
      splitTrace: `LAND-DUALDEV-${mirror ? 'R' : 'L'}`,
    };
  }

  // 9. BRAND GUIDELINES: Carbon-Style Typographic Specimen Poster
  if (canvasMode === 'brand' && explicitTopo === 'poster-specimen') {
    const brandName = contextSpec.brandName.trim() || 'MODULA';
    const headline = resolveTitle(
      contextSpec.customTitle,
      `Clean, Modern Typography & Color Architecture`
    );
    const swatches = [
      { label: 'Canvas', hex: dna.palette.background, role: '60% Base', ratio: '60%' },
      { label: 'Surface', hex: dna.palette.surface, role: '30% Card', ratio: '30%' },
      { label: 'Elevated', hex: dna.palette.surfaceAlt, role: 'Sub-Grid', ratio: '—' },
      { label: 'Accent', hex: dna.palette.accent, role: '10% Signal', ratio: '10%' },
    ];
    const leftW = snap8((innerW - g) * 0.44);
    const rightW = innerW - g - leftW;
    const topH = snap8((bodyH - g) * 0.56);
    const botH = bodyH - g - topH;

    return {
      elements: [
        {
          id: 'br-ps-hdr',
          x: m,
          y: m,
          w: innerW,
          h: headerH,
          tier: 'header',
          role: 'header',
          hierarchyTag: 'Header · Brand Poster',
          fillType: 'none',
          weightScore: 2.0,
          content: { eyebrow: `${brandName} · IDENTITY SPECIMEN`, title: headline },
        },
        {
          id: 'br-ps-type-primary',
          x: m,
          y: bodyY,
          w: leftW,
          h: topH,
          tier: 'hero',
          role: 'brand-type',
          hierarchyTag: 'Primary · Display Font',
          fillType: 'accent',
          weightScore: 3.3,
          content: {
            eyebrow: '01 · DISPLAY TYPEFACE',
            title: dna.headingFont,
            subtitle: `Headlines & Monumental Figures · ${dna.typeScale}× Scale`,
          },
        },
        {
          id: 'br-ps-aa',
          x: m + leftW + g,
          y: bodyY,
          w: snap8((rightW - g) * 0.45),
          h: topH,
          tier: 'secondary',
          role: 'big-stat-mosaic',
          hierarchyTag: 'Specimen · Glyph',
          fillType: 'surface',
          weightScore: 2.6,
          content: {
            eyebrow: 'GLYPH SPECIMEN',
            metricValue: 'Aa',
            metricLabel: `${dna.headingFont} · Regular / Bold`,
          },
        },
        {
          id: 'br-ps-logo',
          x: m + leftW + g + snap8((rightW - g) * 0.45) + g,
          y: bodyY,
          w: rightW - snap8((rightW - g) * 0.45) - g,
          h: topH,
          tier: 'secondary',
          role: 'brand-logo',
          hierarchyTag: 'Identity · Mark',
          fillType: 'surfaceAlt',
          weightScore: 2.4,
          content: {
            eyebrow: '02 · WORDMARK',
            brandName,
            subtitle: '1x clear-space minimum',
          },
        },
        {
          id: 'br-ps-swatches',
          x: m,
          y: bodyY + topH + g,
          w: snap8((innerW - g) * 0.68),
          h: botH,
          tier: 'secondary',
          role: 'brand-swatches',
          hierarchyTag: 'Palette · 60-30-10',
          fillType: 'surface',
          weightScore: 2.6,
          content: { eyebrow: '03 · COLOR TOKENS', title: dna.palette.name, swatches },
        },
        {
          id: 'br-ps-grid',
          x: m + snap8((innerW - g) * 0.68) + g,
          y: bodyY + topH + g,
          w: innerW - snap8((innerW - g) * 0.68) - g,
          h: botH,
          tier: 'secondary',
          role: 'brand-grid',
          hierarchyTag: 'Spatial · Grid',
          fillType: 'surfaceAlt',
          weightScore: 2.0,
          content: {
            eyebrow: '04 · GRID SPEC',
            title: propLabel,
            subtitle: `${dna.margin}px · ${dna.gutter}px`,
          },
        },
      ],
      variantLabel: `Brand · Typographic Specimen Poster`,
      splitTrace: `BRAND-POSTER-${proportionSystem}`,
    };
  }

  return null;
}

/**
 * Combinatorial Procedural Editorial Grammar Engine:
 * Generates virtually unlimited, mathematically balanced non-repeating layouts
 * strictly constrained to the active Canvas Mode and Slide Archetype.
 * Combines continuous ratio shifts, framing grammar (borderless/outlined/accent-hero),
 * header placement variations, and context-matched micro-component swapping.
 */
export function generateProceduralEditorial(
  params: GenerationParams,
  seed: number
): { elements: LayoutElement[]; variantLabel: string; splitTrace: string } {
  const rng = createRng(seed);
  const { canvasMode, archetype, dna, contextSpec } = params;
  const m = dna.margin;
  const g = dna.gutter;
  const innerW = CANVAS_W - m * 2;
  const innerH = CANVAS_H - m * 2;

  // Continuous spatial parameters (thousands of distinct geometric states!)
  const splitRatio = 0.34 + Math.floor(rng() * 17) * 0.02; // 0.34 .. 0.66 in 0.02 steps
  const vSplitRatio = 0.36 + Math.floor(rng() * 15) * 0.02; // 0.36 .. 0.64
  const mirrorX = rng() > 0.5;
  const mirrorY = rng() > 0.5;
  const headerMode = rng() > 0.62 ? 'left-pillar' : 'top-bar';
  const framingGrammar = (['framed', 'borderless-hero', 'accent-anchor', 'dual-contrast'] as const)[
    Math.floor(rng() * 4)
  ];
  const rCode = `${Math.round(splitRatio * 100)}-${Math.round(vSplitRatio * 100)}-${mirrorX ? 'MX' : 'NX'}-${mirrorY ? 'MY' : 'NY'}-${framingGrammar.slice(0, 2)}`;

  const primaryW = snap8((innerW - g) * splitRatio);
  const secondaryW = innerW - g - primaryW;
  const leftX = mirrorX ? m + secondaryW + g : m;
  const rightX = mirrorX ? m : m + primaryW + g;
  const heroFill: ElementFillType =
    framingGrammar === 'accent-anchor'
      ? 'accent'
      : framingGrammar === 'borderless-hero'
      ? 'none'
      : 'surface';

  // ---------------- LANDING PROCEDURAL ----------------
  if (canvasMode === 'landing') {
    const headline = resolveTitle(contextSpec.customTitle, LANDING_HERO_CONTENT.title);
    const topH = snap8((innerH - g) * vSplitRatio);
    const botH = innerH - g - topH;
    const useDevice = rng() > 0.4;
    const subCount = 2 + Math.floor(rng() * 3); // 2..4
    const subW = snap8((innerW - g * (subCount - 1)) / subCount);

    const elements: LayoutElement[] = [
      {
        id: 'proc-land-hero',
        x: leftX,
        y: mirrorY ? m + botH + g : m,
        w: primaryW,
        h: mirrorY ? botH : topH,
        tier: 'hero',
        role: 'hero-text',
        hierarchyTag: 'Focal · Hero Copy',
        fillType: heroFill,
        weightScore: 3.3,
        content: {
          eyebrow: LANDING_HERO_CONTENT.eyebrow,
          title: headline,
          subtitle: LANDING_HERO_CONTENT.subtitle,
          ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
          ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
        },
      },
      {
        id: 'proc-land-vis',
        x: rightX,
        y: mirrorY ? m + botH + g : m,
        w: secondaryW,
        h: mirrorY ? botH : topH,
        tier: 'hero',
        role: useDevice ? 'device-mockup' : 'media-placeholder',
        hierarchyTag: useDevice ? 'Focal · Device UI' : 'Focal · Product Media',
        fillType: useDevice ? 'surfaceAlt' : 'media',
        weightScore: 3.0,
        content: useDevice
          ? {
              eyebrow: 'LIVE INTERFACE',
              title: contextSpec.brandName.trim() || 'MODULA',
              subtitle: 'Editable Product Frame',
              deviceVariant: rng() > 0.5 ? 'laptop' : 'dual-phone',
            }
          : {
              eyebrow: 'PRODUCT PREVIEW',
              mediaLabel: 'Interactive Interface Canvas',
              mediaRatio: `${(secondaryW / (mirrorY ? botH : topH)).toFixed(2)}:1`,
              mediaStyle: 'browser-ui',
            },
      },
    ];

    const stripY = mirrorY ? m : m + topH + g;
    const stripH = mirrorY ? topH : botH;
    for (let i = 0; i < subCount; i++) {
      const card = ICON_FEATURE_CARDS[i % ICON_FEATURE_CARDS.length];
      const st = LANDING_HERO_CONTENT.proofStats[i % LANDING_HERO_CONTENT.proofStats.length];
      const useIconCard = stripH >= 240 && rng() > 0.4;
      elements.push({
        id: `proc-land-sub-${i}`,
        x: m + i * (subW + g),
        y: stripY,
        w: i === subCount - 1 ? innerW - (subW + g) * (subCount - 1) : subW,
        h: stripH,
        tier: 'secondary',
        role: useIconCard ? 'icon-feature-card' : 'micro-stat',
        hierarchyTag: useIconCard ? `Feature · 0${i + 1}` : `Proof · 0${i + 1}`,
        fillType:
          framingGrammar === 'dual-contrast' && i === 0
            ? 'accent'
            : i % 2 === 0
            ? 'surface'
            : 'surfaceAlt',
        weightScore: 1.5,
        content: useIconCard
          ? { eyebrow: card.eyebrow, title: card.title, body: card.body, iconKind: card.iconKind }
          : { metricValue: st.value, metricLabel: st.label },
      });
    }

    return {
      elements,
      variantLabel: `Generative Landing · ${Math.round(splitRatio * 100)}/${Math.round((1 - splitRatio) * 100)} ${framingGrammar}`,
      splitTrace: `PROC-LAND-${rCode}-C${subCount}`,
    };
  }

  // ---------------- BRAND PROCEDURAL ----------------
  if (canvasMode === 'brand') {
    const brandName = contextSpec.brandName.trim() || 'MODULA';
    const headline = resolveTitle(contextSpec.customTitle, `${brandName} Visual System & Identity`);
    const swatches = [
      { label: 'Canvas', hex: dna.palette.background, role: '60% Base', ratio: '60%' },
      { label: 'Surface', hex: dna.palette.surface, role: '30% Card', ratio: '30%' },
      { label: 'Elevated', hex: dna.palette.surfaceAlt, role: 'Secondary', ratio: '—' },
      { label: 'Accent', hex: dna.palette.accent, role: '10% Primary', ratio: '10%' },
    ];
    const hdrH = 116;
    const bY = m + hdrH + g;
    const bH = innerH - hdrH - g;
    const rTopH = snap8((bH - g) * vSplitRatio);
    const rBotH = bH - g - rTopH;
    const lTopH = snap8((bH - g) * (1 - vSplitRatio + 0.08));
    const lBotH = bH - g - lTopH;

    return {
      elements: [
        {
          id: 'proc-br-hdr',
          x: m,
          y: m,
          w: innerW,
          h: hdrH,
          tier: 'header',
          role: 'header',
          hierarchyTag: 'Header · Brand Sheet',
          fillType: 'none',
          weightScore: 1.8,
          content: { eyebrow: 'BRAND SYSTEM ARCHITECTURE', title: headline },
        },
        {
          id: 'proc-br-logo',
          x: leftX,
          y: bY,
          w: primaryW,
          h: lTopH,
          tier: 'hero',
          role: 'brand-logo',
          hierarchyTag: 'Identity · Mark',
          fillType: framingGrammar === 'accent-anchor' ? 'accent' : 'surface',
          weightScore: 3.1,
          content: { eyebrow: '01 · WORDMARK', brandName, subtitle: '1x cap-height clear space.' },
        },
        {
          id: 'proc-br-sw',
          x: leftX,
          y: bY + lTopH + g,
          w: primaryW,
          h: lBotH,
          tier: 'secondary',
          role: 'brand-swatches',
          hierarchyTag: 'Color · Tokens',
          fillType: 'surfaceAlt',
          weightScore: 2.4,
          content: { eyebrow: '02 · COLOR SYSTEM', title: dna.palette.name, swatches },
        },
        {
          id: 'proc-br-type',
          x: rightX,
          y: bY,
          w: secondaryW,
          h: rTopH,
          tier: 'secondary',
          role: 'brand-type',
          hierarchyTag: 'Typography · Pairing',
          fillType: framingGrammar === 'dual-contrast' ? 'accent' : 'surface',
          weightScore: 2.5,
          content: {
            eyebrow: '03 · TYPOGRAPHY',
            title: dna.headingFont,
            subtitle: `Paired with ${dna.bodyFont} · ${dna.typeScale}× Scale`,
          },
        },
        {
          id: 'proc-br-grid',
          x: rightX,
          y: bY + rTopH + g,
          w: secondaryW,
          h: rBotH,
          tier: 'secondary',
          role: 'brand-grid',
          hierarchyTag: 'Spatial · Grid',
          fillType: 'surface',
          weightScore: 2.0,
          content: {
            eyebrow: '04 · SPATIAL GRID',
            title: `${dna.margin}px Margin`,
            subtitle: `${dna.gutter}px Gutter · ${dna.cornerRadius}px Radius`,
          },
        },
      ],
      variantLabel: `Generative Brand Board · ${Math.round(splitRatio * 100)}/${Math.round((1 - splitRatio) * 100)} Split`,
      splitTrace: `PROC-BRAND-${rCode}`,
    };
  }

  // ---------------- PRESENTATION PROCEDURAL BY STRICT ARCHETYPE ----------------
  switch (archetype) {
    case 'cover': {
      const cov = COVER_SETS[Math.abs(seed) % COVER_SETS.length];
      const title = resolveTitle(contextSpec.customTitle, cov.title);
      const brand = contextSpec.brandName.trim() || 'MODULA';
      const topH = snap8((innerH - g) * vSplitRatio);
      const botH = innerH - g - topH;
      const visualKind = (['media', 'device', 'illustration'] as const)[Math.floor(rng() * 3)];
      const stat = BIG_STAT_MOSAIC_ITEMS[Math.abs(seed) % BIG_STAT_MOSAIC_ITEMS.length];

      return {
        elements: [
          {
            id: 'proc-cov-title',
            x: leftX,
            y: m,
            w: primaryW,
            h: innerH,
            tier: 'hero',
            role: 'hero-text',
            hierarchyTag: 'Focal · Cover Title',
            fillType: heroFill,
            weightScore: 3.5,
            content: {
              eyebrow: `${brand} · ${cov.eyebrow}`,
              title,
              subtitle: cov.subtitle,
              author: cov.author,
            },
          },
          {
            id: 'proc-cov-visual',
            x: rightX,
            y: mirrorY ? m + botH + g : m,
            w: secondaryW,
            h: mirrorY ? botH : topH,
            tier: 'secondary',
            role:
              visualKind === 'device'
                ? 'device-mockup'
                : visualKind === 'illustration'
                ? 'illustration-frame'
                : 'media-placeholder',
            hierarchyTag: 'Focal · Cover Visual',
            fillType: visualKind === 'media' ? 'media' : 'surfaceAlt',
            weightScore: 2.8,
            content:
              visualKind === 'device'
                ? {
                    eyebrow: 'SHOWCASE',
                    title: brand,
                    subtitle: 'Interactive Product Preview',
                    deviceVariant: rng() > 0.5 ? 'phone' : 'laptop',
                  }
                : visualKind === 'illustration'
                ? { eyebrow: 'GRAPHIC MOTIF', primitives: buildIllustrationPrimitives(seed) }
                : {
                    eyebrow: 'EDITORIAL FRAME',
                    mediaLabel: 'Keynote Cover Visual',
                    mediaRatio: `${(secondaryW / (mirrorY ? botH : topH)).toFixed(2)}:1`,
                    mediaStyle: 'architectural',
                  },
          },
          {
            id: 'proc-cov-accent',
            x: rightX,
            y: mirrorY ? m : m + topH + g,
            w: secondaryW,
            h: mirrorY ? topH : botH,
            tier: 'micro',
            role: 'big-stat-mosaic',
            hierarchyTag: 'Proof · Cover Highlight',
            fillType: heroFill === 'accent' ? 'surface' : 'accent',
            weightScore: 2.1,
            content: {
              eyebrow: stat.eyebrow,
              metricValue: stat.value,
              metricLabel: stat.label,
            },
          },
        ],
        variantLabel: `Generative Cover · ${Math.round(splitRatio * 100)}/${Math.round((1 - splitRatio) * 100)} ${visualKind}`,
        splitTrace: `PROC-COV-${rCode}-${visualKind}`,
      };
    }

    case 'timeline': {
      const count = Math.max(3, Math.min(6, contextSpec.itemCount));
      const steps = TIMELINE_STEPS.slice(0, count);
      const title = resolveTitle(contextSpec.customTitle, `${count}-Phase Execution Timeline`);
      const useGanttCombo = rng() > 0.65;
      const useArcCombo = !useGanttCombo && rng() > 0.5;
      const hdrH = 128;
      const bY = m + hdrH + g;
      const bH = innerH - hdrH - g;

      if (useGanttCombo) {
        const gantt = buildGanttRows(count);
        const sideW = snap8((innerW - g) * (0.3 + rng() * 0.1));
        const boardW = innerW - g - sideW;
        return {
          elements: [
            {
              id: 'proc-tl-side',
              x: mirrorX ? m + boardW + g : m,
              y: m,
              w: sideW,
              h: innerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Context · Roadmap',
              fillType: heroFill === 'none' ? 'surface' : heroFill,
              weightScore: 2.6,
              content: {
                eyebrow: 'ROADMAP OVERVIEW',
                title,
                subtitle: `${count} synchronized phases mapped across quarterly milestones.`,
              },
            },
            {
              id: 'proc-tl-gantt',
              x: mirrorX ? m : m + sideW + g,
              y: m,
              w: boardW,
              h: innerH,
              tier: 'hero',
              role: 'gantt-track',
              hierarchyTag: `Focal · ${count}-Phase Schedule`,
              fillType: 'surface',
              weightScore: 3.3,
              content: {
                eyebrow: 'DELIVERY SCHEDULE',
                ganttColumns: gantt.columns,
                ganttRows: gantt.rows,
              },
            },
          ],
          variantLabel: `Generative Timeline · Pillar + Gantt (${count} Phases)`,
          splitTrace: `PROC-TL-GANTT-${rCode}-N${count}`,
        };
      }

      if (useArcCombo) {
        const arcW = snap8((innerW - g) * (0.58 + rng() * 0.1));
        const listW = innerW - g - arcW;
        const rowH = snap8((bH - g * (Math.min(3, count) - 1)) / Math.min(3, count));
        return {
          elements: [
            {
              id: 'proc-tl-ahdr',
              x: m,
              y: m,
              w: innerW,
              h: hdrH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Trajectory',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'GROWTH ROADMAP', title },
            },
            {
              id: 'proc-tl-arc',
              x: mirrorX ? m + listW + g : m,
              y: bY,
              w: arcW,
              h: bH,
              tier: 'hero',
              role: 'arc-curve',
              hierarchyTag: 'Focal · Growth Arc',
              fillType: 'surface',
              weightScore: 3.3,
              content: {
                eyebrow: 'MILESTONE CURVE',
                arcMilestones: steps.slice(0, 4).map((s) => ({
                  index: s.stepIndex,
                  label: s.title,
                  detail: s.body,
                })),
              },
            },
            ...steps.slice(0, 3).map((st, idx) => ({
              id: `proc-tl-astep-${idx}`,
              x: mirrorX ? m : m + arcW + g,
              y: bY + idx * (rowH + g),
              w: listW,
              h: idx === 2 ? bH - (rowH + g) * 2 : rowH,
              tier: (idx === 2 ? 'hero' : 'secondary') as 'hero' | 'secondary',
              role: 'timeline-step' as const,
              hierarchyTag: `Phase · ${st.stepIndex}`,
              fillType: (idx === 2 ? 'accent' : idx % 2 === 0 ? 'surfaceAlt' : 'surface') as ElementFillType,
              weightScore: 1.6,
              content: st,
            })),
          ],
          variantLabel: `Generative Timeline · Arc + Milestone Stack`,
          splitTrace: `PROC-TL-ARC-${rCode}-N${count}`,
        };
      }

      // Asymmetric staggered chronological grid with connector rail
      const topN = Math.max(2, Math.ceil(count / 2));
      const botN = count - topN;
      const topRowH = snap8((bH - g * 2 - 44) * vSplitRatio);
      const botRowH = bH - g * 2 - 44 - topRowH;
      const topColW = snap8((innerW - g * (topN - 1)) / topN);
      const botColW = botN > 0 ? snap8((innerW - g * (botN - 1)) / botN) : innerW;

      return {
        elements: [
          {
            id: 'proc-tl-hdr',
            x: m,
            y: m,
            w: innerW,
            h: hdrH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · Timeline',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: 'CHRONOLOGICAL SEQUENCE', title },
          },
          ...steps.slice(0, topN).map((st, idx) => ({
            id: `proc-tl-t-${idx}`,
            x: m + idx * (topColW + g),
            y: bY,
            w: idx === topN - 1 ? innerW - (topColW + g) * (topN - 1) : topColW,
            h: topRowH,
            tier: 'secondary' as const,
            role: 'timeline-step' as const,
            hierarchyTag: `Phase · ${st.stepIndex}`,
            fillType: (idx === 0 && framingGrammar === 'accent-anchor' ? 'accent' : idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
            weightScore: 1.7,
            content: st,
          })),
          {
            id: 'proc-tl-midrail',
            x: m,
            y: bY + topRowH + g,
            w: innerW,
            h: 44,
            tier: 'connector',
            role: 'connector-rail',
            hierarchyTag: 'Timeline · Spine',
            fillType: 'none',
            weightScore: 0.6,
            content: {
              railOrientation: 'horizontal',
              railNodes: Array.from({ length: count }, (_, i) => (i + 0.5) / count),
              railActiveIndex: count - 1,
            },
          },
          ...steps.slice(topN).map((st, idx) => {
            const isLast = topN + idx === count - 1;
            return {
              id: `proc-tl-b-${idx}`,
              x: m + idx * (botColW + g),
              y: bY + topRowH + 44 + g * 2,
              w: idx === botN - 1 ? innerW - (botColW + g) * (botN - 1) : botColW,
              h: botRowH,
              tier: (isLast ? 'hero' : 'secondary') as 'hero' | 'secondary',
              role: 'timeline-step' as const,
              hierarchyTag: `Phase · ${st.stepIndex}`,
              fillType: (isLast ? 'accent' : idx % 2 === 0 ? 'surfaceAlt' : 'surface') as ElementFillType,
              weightScore: isLast ? 2.6 : 1.6,
              content: st,
            };
          }),
        ],
        variantLabel: `Generative Timeline · Asymmetric Spine (${count} Phases)`,
        splitTrace: `PROC-TL-SPLIT-${rCode}-N${count}`,
      };
    }

    case 'infographic': {
      const title = resolveTitle(contextSpec.customTitle, 'Data Performance & Growth Signals');
      const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];
      const stair = STAIRCASE_KPI_SETS[Math.abs(seed) % STAIRCASE_KPI_SETS.length];
      const hdrH = 124;
      const bY = m + hdrH + g;
      const bH = innerH - hdrH - g;
      const mainVizRole = (['staircase-kpi', 'chart-bars', 'funnel-stage', 'arc-curve'] as const)[
        Math.floor(rng() * 4)
      ];
      const topSubH = snap8((bH - g) * vSplitRatio);
      const botSubH = bH - g - topSubH;
      const statA = BIG_STAT_MOSAIC_ITEMS[Math.abs(seed) % BIG_STAT_MOSAIC_ITEMS.length];
      const statB = BIG_STAT_MOSAIC_ITEMS[(Math.abs(seed) + 2) % BIG_STAT_MOSAIC_ITEMS.length];

      return {
        elements: [
          {
            id: 'proc-inf-hdr',
            x: m,
            y: m,
            w: innerW,
            h: hdrH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · Data Story',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: ds.eyebrow, title },
          },
          {
            id: 'proc-inf-main',
            x: leftX,
            y: bY,
            w: primaryW,
            h: bH,
            tier: 'hero',
            role: mainVizRole,
            hierarchyTag: `Focal · ${mainVizRole}`,
            fillType: 'surface',
            weightScore: 3.4,
            content:
              mainVizRole === 'staircase-kpi'
                ? { eyebrow: stair.eyebrow, staircaseSteps: stair.steps }
                : mainVizRole === 'funnel-stage'
                ? { eyebrow: 'CONVERSION PIPELINE', title: 'Stage Retention', funnelStages: FUNNEL_STAGES_POOL.slice(0, 4) }
                : mainVizRole === 'arc-curve'
                ? { eyebrow: 'GROWTH CURVE', arcMilestones: ARC_CURVE_SETS[0].milestones.slice(0, 4) }
                : { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars },
          },
          {
            id: 'proc-inf-top-stat',
            x: rightX,
            y: bY,
            w: secondaryW,
            h: topSubH,
            tier: 'secondary',
            role: 'big-stat-mosaic',
            hierarchyTag: 'Metric · Accent Anchor',
            fillType: 'accent',
            weightScore: 2.5,
            content: {
              eyebrow: statA.eyebrow,
              metricValue: statA.value,
              metricLabel: statA.label,
            },
          },
          {
            id: 'proc-inf-bot-stat',
            x: rightX,
            y: bY + topSubH + g,
            w: secondaryW,
            h: botSubH,
            tier: 'secondary',
            role: rng() > 0.5 ? 'chart-progress' : 'big-stat-mosaic',
            hierarchyTag: 'Metric · Benchmark',
            fillType: 'surfaceAlt',
            weightScore: 2.0,
            content:
              rng() > 0.5
                ? { eyebrow: 'TARGET INDEX', progressValue: 88, progressLabel: 'Enterprise Benchmark Score' }
                : { eyebrow: statB.eyebrow, metricValue: statB.value, metricLabel: statB.label },
          },
        ],
        variantLabel: `Generative Infographic · ${mainVizRole} + Stat Stack`,
        splitTrace: `PROC-INFO-${mainVizRole}-${rCode}`,
      };
    }

    case 'content': {
      const title = resolveTitle(contextSpec.customTitle, 'Modular Narrative & Key Capabilities');
      const hdrH = 128;
      const bY = m + hdrH + g;
      const bH = innerH - hdrH - g;
      const useIcons = rng() > 0.4;
      const useDevice = rng() > 0.55;
      const rightTopH = snap8((bH - g) * vSplitRatio);
      const rightBotH = bH - g - rightTopH;

      return {
        elements: [
          {
            id: 'proc-cnt-hdr',
            x: m,
            y: m,
            w: innerW,
            h: hdrH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · Narrative',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: 'STRATEGIC OVERVIEW', title },
          },
          {
            id: 'proc-cnt-focal',
            x: leftX,
            y: bY,
            w: primaryW,
            h: bH,
            tier: 'hero',
            role: useDevice ? 'device-mockup' : 'media-placeholder',
            hierarchyTag: useDevice ? 'Focal · Product Frame' : 'Focal · Editorial Media',
            fillType: useDevice ? 'surfaceAlt' : 'media',
            weightScore: 3.1,
            content: useDevice
              ? {
                  eyebrow: 'PRODUCT SCREEN',
                  title: contextSpec.brandName.trim() || 'MODULA',
                  subtitle: 'Editable UI Mockup',
                  deviceVariant: rng() > 0.5 ? 'phone' : 'laptop',
                }
              : {
                  eyebrow: 'VISUAL ANCHOR',
                  mediaLabel: 'Editorial Photography / Illustration',
                  mediaRatio: `${(primaryW / bH).toFixed(2)}:1`,
                  mediaStyle: 'editorial-frame',
                },
          },
          {
            id: 'proc-cnt-card1',
            x: rightX,
            y: bY,
            w: secondaryW,
            h: rightTopH,
            tier: 'secondary',
            role: useIcons ? 'icon-feature-card' : 'text-card',
            hierarchyTag: 'Point · 01',
            fillType: framingGrammar === 'accent-anchor' ? 'accent' : 'surface',
            weightScore: 2.0,
            content: useIcons ? ICON_FEATURE_CARDS[0] : CONTENT_CARDS[0],
          },
          {
            id: 'proc-cnt-card2',
            x: rightX,
            y: bY + rightTopH + g,
            w: secondaryW,
            h: rightBotH,
            tier: 'secondary',
            role: useIcons ? 'icon-feature-card' : 'text-card',
            hierarchyTag: 'Point · 02',
            fillType: framingGrammar === 'dual-contrast' ? 'accent' : 'surfaceAlt',
            weightScore: 1.8,
            content: useIcons ? ICON_FEATURE_CARDS[1] : CONTENT_CARDS[1],
          },
        ],
        variantLabel: `Generative Content · ${Math.round(splitRatio * 100)}/${Math.round((1 - splitRatio) * 100)} ${useDevice ? 'Device' : 'Editorial'}`,
        splitTrace: `PROC-CNT-${rCode}-${useIcons ? 'IC' : 'TX'}-${useDevice ? 'DV' : 'MD'}`,
      };
    }

    case 'comparison': {
      const ds = getComparisonDataset(contextSpec.comparisonMode);
      const title = resolveTitle(contextSpec.customTitle, ds.title);
      const useTableHybrid = rng() > 0.5;
      const hdrH = 128;
      const bY = m + hdrH + g;
      const bH = innerH - hdrH - g;

      if (useTableHybrid) {
        return {
          elements: [
            {
              id: 'proc-cmp-hdr',
              x: m,
              y: m,
              w: innerW,
              h: hdrH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Benchmark',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: ds.eyebrow, title },
            },
            {
              id: 'proc-cmp-table',
              x: leftX,
              y: bY,
              w: primaryW,
              h: bH,
              tier: 'hero',
              role: 'comparison-table',
              hierarchyTag: 'Focal · Matrix',
              fillType: 'surface',
              weightScore: 3.2,
              content: {
                eyebrow: 'BENCHMARK MATRIX',
                tableHeaders: ds.tableHeaders,
                tableRows: ds.tableRows,
              },
            },
            {
              id: 'proc-cmp-col',
              x: rightX,
              y: bY,
              w: secondaryW,
              h: snap8((bH - g) * 0.68),
              tier: 'secondary',
              role: 'comparison-col',
              hierarchyTag: 'Recommended · Detail',
              fillType: 'surfaceAlt',
              weightScore: 2.2,
              content: ds.columns[1],
            },
            {
              id: 'proc-cmp-verdict',
              x: rightX,
              y: bY + snap8((bH - g) * 0.68) + g,
              w: secondaryW,
              h: bH - snap8((bH - g) * 0.68) - g,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Verdict · Delta',
              fillType: 'accent',
              weightScore: 1.9,
              content: {
                metricValue: ds.verdictValue,
                metricLabel: ds.verdictLabel,
                metricDelta: ds.verdictDelta,
              },
            },
          ],
          variantLabel: `Generative Comparison · Hybrid Matrix + Verdict`,
          splitTrace: `PROC-CMP-HYB-${rCode}-${contextSpec.comparisonMode}`,
        };
      }

      const sideW = snap8((innerW - g * 2) * 0.28);
      const colW = snap8((innerW - sideW - g * 2) / 2);
      return {
        elements: [
          {
            id: 'proc-cmp-pillar',
            x: mirrorX ? m + (colW + g) * 2 : m,
            y: m,
            w: sideW,
            h: innerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Pillar · Context',
            fillType: heroFill === 'none' ? 'surfaceAlt' : heroFill,
            weightScore: 2.4,
            content: {
              eyebrow: ds.eyebrow,
              title,
              subtitle: `${ds.verdictValue} · ${ds.verdictDelta}`,
            },
          },
          {
            id: 'proc-cmp-a',
            x: mirrorX ? m : m + sideW + g,
            y: m,
            w: colW,
            h: innerH,
            tier: 'secondary',
            role: 'comparison-col',
            hierarchyTag: 'Option · A',
            fillType: 'surface',
            weightScore: 2.3,
            content: ds.columns[0],
          },
          {
            id: 'proc-cmp-b',
            x: (mirrorX ? m : m + sideW + g) + colW + g,
            y: m,
            w: innerW - sideW - colW - g * 2,
            h: innerH,
            tier: 'hero',
            role: 'comparison-col',
            hierarchyTag: 'Option · B (Focal)',
            fillType: heroFill === 'accent' ? 'surfaceAlt' : 'accent',
            weightScore: 3.1,
            content: ds.columns[1],
          },
        ],
        variantLabel: `Generative Comparison · Pillar + Side-by-Side`,
        splitTrace: `PROC-CMP-PIL-${rCode}-${contextSpec.comparisonMode}`,
      };
    }

    case 'agenda': {
      const count = Math.max(3, Math.min(6, contextSpec.itemCount));
      const items = AGENDA_ITEMS_POOL.slice(0, count);
      const title = resolveTitle(contextSpec.customTitle, 'Session Chapters & Structure');
      const useDirectory = rng() > 0.45;
      return {
        elements: [
          {
            id: 'proc-ag-pillar',
            x: leftX,
            y: m,
            w: primaryW,
            h: innerH,
            tier: 'hero',
            role: 'header',
            hierarchyTag: 'Focal · Agenda Cover',
            fillType: heroFill,
            weightScore: 3.0,
            content: {
              eyebrow: `AGENDA · ${count} CHAPTERS`,
              title,
              subtitle: 'Structured pacing from market thesis through execution roadmap.',
            },
          },
          ...(useDirectory
            ? [
                {
                  id: 'proc-ag-list',
                  x: rightX,
                  y: m,
                  w: secondaryW,
                  h: innerH,
                  tier: 'secondary' as const,
                  role: 'list-agenda' as const,
                  hierarchyTag: 'Chapters · Directory',
                  fillType: (heroFill === 'surface' ? 'surfaceAlt' : 'surface') as ElementFillType,
                  weightScore: 2.5,
                  content: { eyebrow: 'TABLE OF CONTENTS', agendaItems: items },
                },
              ]
            : items.map((it, idx) => {
                const rowH = snap8((innerH - g * (count - 1)) / count);
                return {
                  id: `proc-ag-row-${idx}`,
                  x: rightX,
                  y: m + idx * (rowH + g),
                  w: secondaryW,
                  h: idx === count - 1 ? innerH - (rowH + g) * (count - 1) : rowH,
                  tier: 'secondary' as const,
                  role: 'timeline-step' as const,
                  hierarchyTag: `Chapter · ${it.number}`,
                  fillType: (idx === 0 && heroFill !== 'accent' ? 'accent' : idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
                  weightScore: 1.5,
                  content: { stepIndex: it.number, title: it.title, body: it.detail },
                };
              })),
        ],
        variantLabel: `Generative Agenda · ${Math.round(splitRatio * 100)}/${Math.round((1 - splitRatio) * 100)} Split`,
        splitTrace: `PROC-AG-${rCode}-N${count}-${useDirectory ? 'DIR' : 'ROW'}`,
      };
    }

    case 'divider': {
      const div = DIVIDER_SETS[Math.abs(seed) % DIVIDER_SETS.length];
      const num = contextSpec.chapterNumber.trim() || div.stepIndex;
      const title = resolveTitle(contextSpec.customTitle, div.title);
      return {
        elements: [
          {
            id: 'proc-div-num',
            x: leftX,
            y: m,
            w: primaryW,
            h: innerH,
            tier: 'hero',
            role: 'divider-numeral',
            hierarchyTag: 'Focal · Chapter Index',
            fillType: heroFill === 'none' ? 'accent' : heroFill,
            weightScore: 3.4,
            content: { eyebrow: `SECTION ${num}`, stepIndex: num },
          },
          {
            id: 'proc-div-copy',
            x: rightX,
            y: m,
            w: secondaryW,
            h: snap8((innerH - g) * vSplitRatio),
            tier: 'secondary',
            role: 'hero-text',
            hierarchyTag: 'Chapter · Title',
            fillType: 'surface',
            weightScore: 2.5,
            content: { eyebrow: div.eyebrow, title, subtitle: div.subtitle },
          },
          {
            id: 'proc-div-vis',
            x: rightX,
            y: m + snap8((innerH - g) * vSplitRatio) + g,
            w: secondaryW,
            h: innerH - snap8((innerH - g) * vSplitRatio) - g,
            tier: 'micro',
            role: 'illustration-frame',
            hierarchyTag: 'Motif · Transition',
            fillType: 'surfaceAlt',
            weightScore: 1.6,
            content: { eyebrow: 'TRANSITION MOTIF', primitives: buildIllustrationPrimitives(seed + 7) },
          },
        ],
        variantLabel: `Generative Divider · Asymmetric Chapter ${num}`,
        splitTrace: `PROC-DIV-${rCode}`,
      };
    }

    case 'quote': {
      const q = QUOTE_SETS[Math.abs(seed) % QUOTE_SETS.length];
      const title = resolveTitle(contextSpec.customTitle, q.title);
      const stat = BIG_STAT_MOSAIC_ITEMS[Math.abs(seed) % BIG_STAT_MOSAIC_ITEMS.length];
      return {
        elements: [
          {
            id: 'proc-qt-main',
            x: leftX,
            y: m,
            w: primaryW,
            h: innerH,
            tier: 'hero',
            role: 'quote-block',
            hierarchyTag: 'Focal · Statement',
            fillType: heroFill,
            weightScore: 3.5,
            content: { eyebrow: q.eyebrow, title, author: q.author, authorRole: q.authorRole },
          },
          {
            id: 'proc-qt-stat',
            x: rightX,
            y: m,
            w: secondaryW,
            h: snap8((innerH - g) * vSplitRatio),
            tier: 'secondary',
            role: 'big-stat-mosaic',
            hierarchyTag: 'Proof · Highlight',
            fillType: heroFill === 'accent' ? 'surface' : 'accent',
            weightScore: 2.3,
            content: { eyebrow: stat.eyebrow, metricValue: stat.value, metricLabel: stat.label },
          },
          {
            id: 'proc-qt-media',
            x: rightX,
            y: m + snap8((innerH - g) * vSplitRatio) + g,
            w: secondaryW,
            h: innerH - snap8((innerH - g) * vSplitRatio) - g,
            tier: 'secondary',
            role: 'illustration-frame',
            hierarchyTag: 'Visual · Editorial',
            fillType: 'surfaceAlt',
            weightScore: 1.9,
            content: { eyebrow: 'EDITORIAL ACCENT', primitives: buildIllustrationPrimitives(seed + 5) },
          },
        ],
        variantLabel: `Generative Quote · ${headerMode === 'left-pillar' ? 'Monument' : 'Editorial'} Split`,
        splitTrace: `PROC-QT-${rCode}`,
      };
    }

    case 'closing':
    default: {
      const title = resolveTitle(contextSpec.customTitle, CLOSING_CONTENT.title);
      const count = Math.max(2, Math.min(3, contextSpec.itemCount));
      const rowH = snap8((innerH - g * (count - 1)) / count);
      return {
        elements: [
          {
            id: 'proc-cls-cta',
            x: leftX,
            y: m,
            w: primaryW,
            h: innerH,
            tier: 'hero',
            role: 'cta-block',
            hierarchyTag: 'Focal · Closing CTA',
            fillType: heroFill === 'none' ? 'accent' : heroFill,
            weightScore: 3.4,
            content: {
              eyebrow: CLOSING_CONTENT.eyebrow,
              title,
              subtitle: CLOSING_CONTENT.subtitle,
              ctaPrimary: CLOSING_CONTENT.ctaPrimary,
              ctaSecondary: CLOSING_CONTENT.ctaSecondary,
            },
          },
          ...ICON_FEATURE_CARDS.slice(0, count).map((c, idx) => ({
            id: `proc-cls-tk-${idx}`,
            x: rightX,
            y: m + idx * (rowH + g),
            w: secondaryW,
            h: idx === count - 1 ? innerH - (rowH + g) * (count - 1) : rowH,
            tier: 'secondary' as const,
            role: 'icon-feature-card' as const,
            hierarchyTag: `Takeaway · 0${idx + 1}`,
            fillType: (idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
            weightScore: 1.6,
            content: {
              eyebrow: `TAKEAWAY 0${idx + 1}`,
              title: c.title,
              body: CLOSING_CONTENT.takeaways[idx] || c.body,
              iconKind: c.iconKind,
            },
          })),
        ],
        variantLabel: `Generative Closing · CTA + ${count} Action Takeaways`,
        splitTrace: `PROC-CLS-${rCode}-N${count}`,
      };
    }
  }
}
