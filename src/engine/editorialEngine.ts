import {
  AgendaTopology,
  BrandTopology,
  ClosingTopology,
  ComparisonTopology,
  ContentTopology,
  CoverTopology,
  DividerTopology,
  ElementFillType,
  FocalPreference,
  GenerationParams,
  InfographicTopology,
  LandingTopology,
  LayoutElement,
  QuoteTopology,
  TimelineTopology,
} from '../types/layout';
import {
  AGENDA_ITEMS_POOL,
  buildGanttRows,
  buildIllustrationPrimitives,
  CHART_DATASETS,
  CLOSING_CONTENT,
  CONTENT_CARDS,
  COVER_SETS,
  DIVIDER_SETS,
  FUNNEL_STAGES_POOL,
  getComparisonDataset,
  KPI_METRICS,
  LANDING_HERO_CONTENT,
  QUOTE_SETS,
  TIMELINE_STEPS,
} from './contentBank';
import {
  CANVAS_H,
  CANVAS_W,
  createRng,
  getPrimarySplitRatio,
  getProportionLabel,
  INV_PHI,
  snap8,
} from './mathUtils';
import {
  buildNamedWorldTopology,
  generateProceduralEditorial,
} from './grammarEngine';

function pickTopology<T extends string>(
  preferred: T | 'auto',
  pool: readonly T[],
  rng: () => number
): T {
  if (preferred !== 'auto' && pool.includes(preferred)) {
    return preferred;
  }
  return pool[Math.floor(rng() * pool.length)];
}

function resolveHeadline(customTitle: string, fallback: string): string {
  const trimmed = customTitle.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function buildFocalVisualElement(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  focalPreference: FocalPreference,
  seed: number,
  label = 'Primary Editorial Visual'
): LayoutElement {
  const ratioStr = `${(w / h).toFixed(2)}:1`;
  if (focalPreference === 'illustration') {
    return {
      id,
      x,
      y,
      w,
      h,
      tier: 'hero',
      role: 'illustration-frame',
      hierarchyTag: 'Focal · Graphic',
      fillType: 'surfaceAlt',
      weightScore: 3.0,
      content: {
        eyebrow: 'ARCHITECTURAL MOTIF',
        primitives: buildIllustrationPrimitives(seed),
      },
    };
  }
  if (focalPreference === 'data') {
    const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];
    return {
      id,
      x,
      y,
      w,
      h,
      tier: 'hero',
      role: 'chart-bars',
      hierarchyTag: 'Focal · Data',
      fillType: 'surface',
      weightScore: 3.0,
      content: {
        eyebrow: ds.eyebrow,
        title: ds.title,
        bars: ds.bars,
      },
    };
  }
  return {
    id,
    x,
    y,
    w,
    h,
    tier: 'hero',
    role: 'media-placeholder',
    hierarchyTag: 'Focal · Visual',
    fillType: 'media',
    weightScore: 3.0,
    content: {
      eyebrow: 'VISUAL PLACEHOLDER',
      mediaLabel: label,
      mediaRatio: ratioStr,
      mediaStyle: focalPreference === 'media' ? 'architectural' : 'editorial-frame',
    },
  };
}

/**
 * Strict-Context Editorial Pattern Engine:
 * Generates mathematically balanced, non-repeating topologies strictly matched
 * to the chosen Canvas Mode, Slide Archetype, and Dynamic Context Form.
 */
export function generateEditorialLayout(
  params: GenerationParams,
  seed: number
): { elements: LayoutElement[]; variantLabel: string; splitTrace: string } {
  const rng = createRng(seed);
  const { canvasMode, archetype, proportionSystem, focalPreference, dna, contextSpec } = params;
  const m = dna.margin;
  const g = dna.gutter;
  const innerW = CANVAS_W - m * 2;
  const innerH = CANVAS_H - m * 2;
  const ratio = getPrimarySplitRatio(proportionSystem);
  const propLabel = getProportionLabel(proportionSystem);
  const mirror = rng() > 0.52;

  // Determine active explicit topology preference for the current context
  const activePreferredTopo =
    canvasMode === 'landing'
      ? contextSpec.landingTopology
      : canvasMode === 'brand'
      ? contextSpec.brandTopology
      : archetype === 'timeline'
      ? contextSpec.timelineTopology
      : archetype === 'comparison'
      ? contextSpec.comparisonTopology
      : archetype === 'infographic'
      ? contextSpec.infographicTopology
      : archetype === 'agenda'
      ? contextSpec.agendaTopology
      : archetype === 'cover'
      ? contextSpec.coverTopology
      : archetype === 'content'
      ? contextSpec.contentTopology
      : archetype === 'quote'
      ? contextSpec.quoteTopology
      : archetype === 'divider'
      ? contextSpec.dividerTopology
      : contextSpec.closingTopology;

  // 1. If user explicitly selected one of the new World Showcase Topologies, render it directly
  if (activePreferredTopo !== 'auto') {
    const namedWorld = buildNamedWorldTopology(params, seed, activePreferredTopo);
    if (namedWorld) {
      return namedWorld;
    }
  } else {
    // 2. In 'auto' (Unlimited Generative Mode), combine:
    //    - Combinatorial Procedural Grammar (continuous ratios, flips, framing, micro-swaps)
    //    - New World Showcase Topologies (Staircase KPI, Arc Growth, Color-Block Mosaic, Device Hero, Icon Matrix)
    //    - Curated Architectural Topologies below
    const worldPoolByContext: string[] =
      canvasMode === 'landing'
        ? ['dual-device-grid']
        : canvasMode === 'brand'
        ? ['poster-specimen']
        : archetype === 'timeline'
        ? ['arc-growth']
        : archetype === 'infographic'
        ? ['staircase-growth', 'mosaic-numbers']
        : archetype === 'cover'
        ? ['color-block-mosaic', 'device-hero']
        : archetype === 'content'
        ? ['icon-matrix', 'device-showcase']
        : [];

    const modeRoll = rng();
    if (modeRoll < 0.44) {
      return generateProceduralEditorial(params, seed);
    }
    if (worldPoolByContext.length > 0 && modeRoll < 0.72) {
      const pickedWorld = worldPoolByContext[Math.floor(rng() * worldPoolByContext.length)];
      const built = buildNamedWorldTopology(params, seed, pickedWorld);
      if (built) return built;
    }
  }

  // ==================================================================
  // MODE 1: LANDING PAGE HERO / HEADER (4 Distinct Topologies)
  // ==================================================================
  if (canvasMode === 'landing') {
    const topo = pickTopology<Exclude<LandingTopology, 'auto'>>(
      contextSpec.landingTopology,
      ['split-proof', 'mirrored-showcase', 'centered-stack', 'editorial-cards'],
      rng
    );
    const proofCount = Math.max(2, Math.min(4, contextSpec.itemCount));
    const headline = resolveHeadline(contextSpec.customTitle, LANDING_HERO_CONTENT.title);

    if (topo === 'split-proof') {
      const proofH = 144;
      const topH = innerH - proofH - g;
      const leftW = snap8((innerW - g) * ratio);
      const rightW = innerW - g - leftW;
      const statW = snap8((innerW - g * (proofCount - 1)) / proofCount);
      const elements: LayoutElement[] = [
        {
          id: 'land-hero-copy',
          x: m,
          y: m,
          w: leftW,
          h: topH,
          tier: 'hero',
          role: 'hero-text',
          hierarchyTag: 'Focal · H1 Hero',
          fillType: 'none',
          weightScore: 3.2,
          content: {
            eyebrow: LANDING_HERO_CONTENT.eyebrow,
            title: headline,
            subtitle: LANDING_HERO_CONTENT.subtitle,
            ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
            ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
          },
        },
        {
          id: 'land-hero-visual',
          x: m + leftW + g,
          y: m,
          w: rightW,
          h: topH,
          tier: 'secondary',
          role: focalPreference === 'illustration' ? 'illustration-frame' : 'media-placeholder',
          hierarchyTag: 'Focal · Mockup',
          fillType: focalPreference === 'illustration' ? 'surfaceAlt' : 'media',
          weightScore: 2.8,
          content:
            focalPreference === 'illustration'
              ? { eyebrow: 'HERO GRAPHIC', primitives: buildIllustrationPrimitives(seed) }
              : {
                  eyebrow: 'PRODUCT INTERFACE',
                  mediaLabel: 'Interactive App Mockup',
                  mediaRatio: `${(rightW / topH).toFixed(2)}:1`,
                  mediaStyle: 'browser-ui',
                },
        },
      ];
      LANDING_HERO_CONTENT.proofStats.slice(0, proofCount).forEach((st, idx) => {
        elements.push({
          id: `land-proof-${idx}`,
          x: m + idx * (statW + g),
          y: m + topH + g,
          w: idx === proofCount - 1 ? innerW - (statW + g) * (proofCount - 1) : statW,
          h: proofH,
          tier: 'micro',
          role: 'micro-stat',
          hierarchyTag: `Proof · 0${idx + 1}`,
          fillType: idx === 0 ? 'surfaceAlt' : 'surface',
          weightScore: 1.0,
          content: { metricValue: st.value, metricLabel: st.label },
        });
      });
      return {
        elements,
        variantLabel: `Hero Split + ${proofCount} Proof Strip · ${propLabel}`,
        splitTrace: `LAND-SPLIT-${proofCount}-${proportionSystem}`,
      };
    }

    if (topo === 'mirrored-showcase') {
      const visualW = snap8((innerW - g) * (1 - ratio + 0.12));
      const copyW = innerW - g - visualW;
      const kpiH = 176;
      const visualH = innerH - kpiH - g;
      const subW = snap8((visualW - g) / 2);
      return {
        elements: [
          {
            id: 'land-visual-left',
            x: m,
            y: m,
            w: visualW,
            h: visualH,
            tier: 'hero',
            role: 'media-placeholder',
            hierarchyTag: 'Focal · Device UI',
            fillType: 'media',
            weightScore: 3.1,
            content: {
              eyebrow: 'LIVE WORKSPACE PREVIEW',
              mediaLabel: 'Hero Showcase Mockup',
              mediaRatio: `${(visualW / visualH).toFixed(2)}:1`,
              mediaStyle: 'device-mockup',
            },
          },
          {
            id: 'land-kpi-1',
            x: m,
            y: m + visualH + g,
            w: subW,
            h: kpiH,
            tier: 'micro',
            role: 'micro-stat',
            hierarchyTag: 'Metric · Accent',
            fillType: 'accent',
            weightScore: 1.6,
            content: {
              metricValue: KPI_METRICS[0].value,
              metricLabel: KPI_METRICS[0].label,
              metricDelta: KPI_METRICS[0].delta,
            },
          },
          {
            id: 'land-kpi-2',
            x: m + subW + g,
            y: m + visualH + g,
            w: visualW - subW - g,
            h: kpiH,
            tier: 'micro',
            role: 'micro-stat',
            hierarchyTag: 'Metric · Proof',
            fillType: 'surface',
            weightScore: 1.2,
            content: {
              metricValue: KPI_METRICS[1].value,
              metricLabel: KPI_METRICS[1].label,
              metricDelta: KPI_METRICS[1].delta,
            },
          },
          {
            id: 'land-copy-right',
            x: m + visualW + g,
            y: m,
            w: copyW,
            h: innerH,
            tier: 'hero',
            role: 'hero-text',
            hierarchyTag: 'H1 · Value Prop',
            fillType: 'surface',
            weightScore: 2.9,
            content: {
              eyebrow: LANDING_HERO_CONTENT.eyebrow,
              title: headline,
              subtitle: LANDING_HERO_CONTENT.subtitle,
              ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
              ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
            },
          },
        ],
        variantLabel: `Mirrored Showcase Hero · ${propLabel}`,
        splitTrace: `LAND-MIRROR-${proportionSystem}`,
      };
    }

    if (topo === 'editorial-cards') {
      const heroH = snap8((innerH - g) * 0.56);
      const cardsH = innerH - g - heroH;
      const heroCopyW = snap8((innerW - g) * 0.62);
      const heroMediaW = innerW - g - heroCopyW;
      const cardW = snap8((innerW - g * (proofCount - 1)) / proofCount);
      const elements: LayoutElement[] = [
        {
          id: 'land-ed-copy',
          x: m,
          y: m,
          w: heroCopyW,
          h: heroH,
          tier: 'hero',
          role: 'hero-text',
          hierarchyTag: 'Focal · Hero Banner',
          fillType: 'accent',
          weightScore: 3.3,
          content: {
            eyebrow: LANDING_HERO_CONTENT.eyebrow,
            title: headline,
            subtitle: LANDING_HERO_CONTENT.subtitle,
            ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
            ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
          },
        },
        buildFocalVisualElement(
          'land-ed-media',
          m + heroCopyW + g,
          m,
          heroMediaW,
          heroH,
          focalPreference,
          seed,
          'Feature Spotlight Visual'
        ),
      ];
      CONTENT_CARDS.slice(0, proofCount).forEach((card, i) => {
        elements.push({
          id: `land-ed-card-${i}`,
          x: m + i * (cardW + g),
          y: m + heroH + g,
          w: i === proofCount - 1 ? innerW - (cardW + g) * (proofCount - 1) : cardW,
          h: cardsH,
          tier: 'secondary',
          role: 'text-card',
          hierarchyTag: `Feature · 0${i + 1}`,
          fillType: i % 2 === 0 ? 'surface' : 'surfaceAlt',
          weightScore: 1.5,
          content: card,
        });
      });
      return {
        elements,
        variantLabel: `Hero Banner + ${proofCount} Feature Cards · ${propLabel}`,
        splitTrace: `LAND-CARDS-${proofCount}-${proportionSystem}`,
      };
    }

    // centered-stack
    const topH = snap8(innerH * 0.44);
    const bottomH = innerH - topH - g;
    return {
      elements: [
        {
          id: 'land-center-copy',
          x: m + snap8(innerW * 0.08),
          y: m,
          w: snap8(innerW * 0.84),
          h: topH,
          tier: 'hero',
          role: 'hero-text',
          hierarchyTag: 'Focal · Centered H1',
          fillType: 'none',
          align: 'center',
          weightScore: 3.1,
          content: {
            eyebrow: LANDING_HERO_CONTENT.eyebrow,
            title: headline,
            subtitle: LANDING_HERO_CONTENT.subtitle,
            ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
            ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
          },
        },
        {
          id: 'land-wide-visual',
          x: m,
          y: m + topH + g,
          w: innerW,
          h: bottomH,
          tier: 'secondary',
          role: 'media-placeholder',
          hierarchyTag: 'Wide Mockup Stage',
          fillType: 'media',
          weightScore: 2.7,
          content: {
            eyebrow: 'WIDE INTERFACE CANVAS',
            mediaLabel: 'Panoramic Product Screenshot Zone',
            mediaRatio: `${(innerW / bottomH).toFixed(2)}:1`,
            mediaStyle: 'browser-ui',
          },
        },
      ],
      variantLabel: `Editorial Center Stack Hero · ${propLabel}`,
      splitTrace: `LAND-CENTER-${proportionSystem}`,
    };
  }

  // ==================================================================
  // MODE 2: BRAND GUIDELINES SHEET (4 Distinct Topologies)
  // ==================================================================
  if (canvasMode === 'brand') {
    const topo = pickTopology<Exclude<BrandTopology, 'auto'>>(
      contextSpec.brandTopology,
      ['matrix-2x2', 'architectural-split', 'monograph-3col', 'specimen-board'],
      rng
    );
    const brandName = contextSpec.brandName.trim() || 'MODULA';
    const headline = resolveHeadline(
      contextSpec.customTitle,
      `${brandName} Identity Architecture, Color & Type System`
    );
    const swatches = [
      { label: 'Canvas Neutral', hex: dna.palette.background, role: '60% Background', ratio: '60%' },
      { label: 'Structural Surface', hex: dna.palette.surface, role: '30% Container', ratio: '30%' },
      { label: 'Surface Elevated', hex: dna.palette.surfaceAlt, role: 'Secondary Card', ratio: '—' },
      { label: 'Brand Accent', hex: dna.palette.accent, role: '10% Primary CTA', ratio: '10%' },
    ];
    const headerH = 120;
    const bodyY = m + headerH + g;
    const bodyH = innerH - headerH - g;

    const headerEl: LayoutElement = {
      id: 'brand-header',
      x: m,
      y: m,
      w: innerW,
      h: headerH,
      tier: 'header',
      role: 'header',
      hierarchyTag: 'Header · Brand DNA',
      fillType: 'none',
      weightScore: 1.8,
      content: { eyebrow: 'BRAND GUIDELINES SHEET · 1920×1080', title: headline },
    };

    if (topo === 'matrix-2x2') {
      const leftW = snap8((innerW - g) * ratio);
      const rightW = innerW - g - leftW;
      const topH = snap8((bodyH - g) * 0.52);
      const botH = bodyH - g - topH;
      return {
        elements: [
          headerEl,
          {
            id: 'brand-logo',
            x: m,
            y: bodyY,
            w: leftW,
            h: topH,
            tier: 'hero',
            role: 'brand-logo',
            hierarchyTag: 'Focal · Logo Clear-Space',
            fillType: 'surface',
            weightScore: 3.0,
            content: {
              eyebrow: '01 · LOGO CLEAR SPACE',
              brandName,
              subtitle: 'Minimum isolation margin equal to cap-height (1x) around the wordmark.',
            },
          },
          {
            id: 'brand-type',
            x: m + leftW + g,
            y: bodyY,
            w: rightW,
            h: topH,
            tier: 'secondary',
            role: 'brand-type',
            hierarchyTag: 'Typography · Specimen',
            fillType: 'surfaceAlt',
            weightScore: 2.3,
            content: {
              eyebrow: '02 · TYPOGRAPHY HIERARCHY',
              title: dna.headingFont,
              subtitle: `Body: ${dna.bodyFont} · Modular Scale ${dna.typeScale}×`,
            },
          },
          {
            id: 'brand-swatches',
            x: m,
            y: bodyY + topH + g,
            w: leftW,
            h: botH,
            tier: 'secondary',
            role: 'brand-swatches',
            hierarchyTag: 'Color · 60-30-10',
            fillType: 'surface',
            weightScore: 2.4,
            content: { eyebrow: '03 · COLOR PALETTE TOKENS', title: dna.palette.name, swatches },
          },
          {
            id: 'brand-grid',
            x: m + leftW + g,
            y: bodyY + topH + g,
            w: rightW,
            h: botH,
            tier: 'secondary',
            role: 'brand-grid',
            hierarchyTag: 'Grid · System',
            fillType: 'accent',
            weightScore: 2.1,
            content: {
              eyebrow: '04 · LAYOUT GRID SPEC',
              title: propLabel,
              subtitle: `Margin ${dna.margin}px · Gutter ${dna.gutter}px · Radius ${dna.cornerRadius}px`,
            },
          },
        ],
        variantLabel: `Brand 2×2 Spec Matrix · ${propLabel}`,
        splitTrace: `BRAND-2X2-${proportionSystem}`,
      };
    }

    if (topo === 'architectural-split') {
      const leftW = snap8((innerW - g) * 0.42);
      const rightW = innerW - g - leftW;
      const logoH = snap8((bodyH - g) * 0.56);
      const gridH = bodyH - g - logoH;
      const typeH = snap8((bodyH - g) * 0.54);
      const swatchH = bodyH - g - typeH;
      return {
        elements: [
          headerEl,
          {
            id: 'brand-logo',
            x: m,
            y: bodyY,
            w: leftW,
            h: logoH,
            tier: 'hero',
            role: 'brand-logo',
            hierarchyTag: 'Focal · Logo Mark',
            fillType: 'accent',
            weightScore: 3.1,
            content: {
              eyebrow: '01 · WORDMARK CONSTRUCTION',
              brandName,
              subtitle: 'Aligned to 8px geometric grid with clear-space boundary.',
            },
          },
          {
            id: 'brand-grid',
            x: m,
            y: bodyY + logoH + g,
            w: leftW,
            h: gridH,
            tier: 'secondary',
            role: 'brand-grid',
            hierarchyTag: 'Spatial · Grid',
            fillType: 'surface',
            weightScore: 1.9,
            content: {
              eyebrow: '04 · PROPORTION SYSTEM',
              title: propLabel,
              subtitle: `${dna.margin}px Outer Safe Zone · ${dna.gutter}px Gutter`,
            },
          },
          {
            id: 'brand-type',
            x: m + leftW + g,
            y: bodyY,
            w: rightW,
            h: typeH,
            tier: 'secondary',
            role: 'brand-type',
            hierarchyTag: 'Type · Hierarchy',
            fillType: 'surface',
            weightScore: 2.5,
            content: {
              eyebrow: '02 · GOOGLE FONTS PAIRING',
              title: dna.headingFont,
              subtitle: `Secondary Body: ${dna.bodyFont} · ${dna.typeScale}× Type Scale`,
            },
          },
          {
            id: 'brand-swatches',
            x: m + leftW + g,
            y: bodyY + typeH + g,
            w: rightW,
            h: swatchH,
            tier: 'secondary',
            role: 'brand-swatches',
            hierarchyTag: 'Palette · HEX',
            fillType: 'surfaceAlt',
            weightScore: 2.3,
            content: { eyebrow: '03 · VERIFIED CONTRAST SWATCHES', title: dna.palette.name, swatches },
          },
        ],
        variantLabel: `Brand Architectural Split · ${propLabel}`,
        splitTrace: `BRAND-ARCH-${proportionSystem}`,
      };
    }

    if (topo === 'specimen-board') {
      const topH = snap8((bodyH - g) * 0.48);
      const botH = bodyH - g - topH;
      const logoW = snap8((innerW - g) * 0.45);
      const typeW = innerW - g - logoW;
      const swW = snap8((innerW - g) * 0.66);
      const gridW = innerW - g - swW;
      return {
        elements: [
          headerEl,
          {
            id: 'brand-sp-logo',
            x: m,
            y: bodyY,
            w: logoW,
            h: topH,
            tier: 'hero',
            role: 'brand-logo',
            hierarchyTag: 'Focal · Identity Mark',
            fillType: 'surface',
            weightScore: 3.0,
            content: { eyebrow: '01 · PRIMARY MARK', brandName, subtitle: '1x minimum safe clear space.' },
          },
          {
            id: 'brand-sp-type',
            x: m + logoW + g,
            y: bodyY,
            w: typeW,
            h: topH,
            tier: 'secondary',
            role: 'brand-type',
            hierarchyTag: 'Type · Specimen',
            fillType: 'accent',
            weightScore: 2.7,
            content: {
              eyebrow: '02 · DISPLAY & BODY PAIRING',
              title: dna.headingFont,
              subtitle: `Paired with ${dna.bodyFont} (${dna.typeScale}× modular scale)`,
            },
          },
          {
            id: 'brand-sp-sw',
            x: m,
            y: bodyY + topH + g,
            w: swW,
            h: botH,
            tier: 'secondary',
            role: 'brand-swatches',
            hierarchyTag: 'Color · 60-30-10',
            fillType: 'surfaceAlt',
            weightScore: 2.4,
            content: { eyebrow: '03 · FULL COLOR SPECTRUM', title: dna.palette.name, swatches },
          },
          {
            id: 'brand-sp-grid',
            x: m + swW + g,
            y: bodyY + topH + g,
            w: gridW,
            h: botH,
            tier: 'secondary',
            role: 'brand-grid',
            hierarchyTag: 'Grid · Tokens',
            fillType: 'surface',
            weightScore: 1.9,
            content: {
              eyebrow: '04 · SPATIAL GRID',
              title: propLabel,
              subtitle: `${dna.margin}px margin · ${dna.gutter}px gutter`,
            },
          },
        ],
        variantLabel: `Brand Specimen Board · ${propLabel}`,
        splitTrace: `BRAND-SPEC-${proportionSystem}`,
      };
    }

    // monograph-3col
    const colW = snap8((innerW - g * 2) / 3);
    const col3W = innerW - (colW + g) * 2;
    const halfH = snap8((bodyH - g) * 0.5);
    return {
      elements: [
        headerEl,
        {
          id: 'brand-logo',
          x: m,
          y: bodyY,
          w: colW,
          h: bodyH,
          tier: 'hero',
          role: 'brand-logo',
          hierarchyTag: 'Focal · Identity',
          fillType: 'surface',
          weightScore: 3.0,
          content: {
            eyebrow: '01 · LOGO CLEAR SPACE',
            brandName,
            subtitle: 'Preserve clear-space frame in digital and print headers.',
          },
        },
        {
          id: 'brand-type',
          x: m + colW + g,
          y: bodyY,
          w: colW,
          h: halfH,
          tier: 'secondary',
          role: 'brand-type',
          hierarchyTag: 'Type · Specimen',
          fillType: 'surfaceAlt',
          weightScore: 2.2,
          content: { eyebrow: '02 · TYPOGRAPHY', title: dna.headingFont, subtitle: `Body: ${dna.bodyFont} (${dna.typeScale}×)` },
        },
        {
          id: 'brand-grid',
          x: m + colW + g,
          y: bodyY + halfH + g,
          w: colW,
          h: bodyH - halfH - g,
          tier: 'secondary',
          role: 'brand-grid',
          hierarchyTag: 'Grid · Rules',
          fillType: 'surface',
          weightScore: 1.9,
          content: {
            eyebrow: '03 · GRID ANATOMY',
            title: propLabel,
            subtitle: `${dna.margin}px margin · ${dna.gutter}px gutter`,
          },
        },
        {
          id: 'brand-swatches',
          x: m + (colW + g) * 2,
          y: bodyY,
          w: col3W,
          h: bodyH,
          tier: 'secondary',
          role: 'brand-swatches',
          hierarchyTag: 'Color · System',
          fillType: 'surface',
          weightScore: 2.5,
          content: { eyebrow: '04 · PALETTE SWATCHES', title: dna.palette.name, swatches },
        },
      ],
      variantLabel: `Brand 3-Column Monograph · ${propLabel}`,
      splitTrace: `BRAND-3COL-${proportionSystem}`,
    };
  }

  // ==================================================================
  // MODE 3: PRESENTATION — STRICT CONTEXT ARCHETYPE PATTERN LIBRARY
  // ==================================================================
  switch (archetype) {
    // ----------------------------------------------------------------
    // 1. TIMELINE / ROADMAP (7 Pure Timeline Topologies · 3–6 Milestones)
    // ----------------------------------------------------------------
    case 'timeline': {
      const count = Math.max(3, Math.min(6, contextSpec.itemCount));
      const steps = TIMELINE_STEPS.slice(0, count);
      const topo = pickTopology<Exclude<TimelineTopology, 'auto'>>(
        contextSpec.timelineTopology,
        [
          'horizontal-rail',
          'zigzag',
          'vertical-spine',
          'gantt-roadmap',
          'stepped',
          'serpentine',
          'hero-track',
        ],
        rng
      );
      const title = resolveHeadline(
        contextSpec.customTitle,
        `${count}-Phase Strategic Delivery Roadmap`
      );
      const headerH = 136;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      // TOPOLOGY 1: Horizontal Connector Rail + Aligned Milestone Cards
      if (topo === 'horizontal-rail') {
        const railH = 72;
        const cardsY = bodyY + railH + 8;
        const cardsH = bodyH - railH - 8;
        const colW = snap8((innerW - g * (count - 1)) / count);
        const nodes = steps.map((_, idx) => {
          const cardX = m + idx * (colW + g);
          const w = idx === count - 1 ? innerW - (colW + g) * (count - 1) : colW;
          return (cardX - m + w / 2) / innerW;
        });

        return {
          elements: [
            {
              id: 'tl-hr-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Timeline',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'HORIZONTAL MILESTONE TRACK', title },
            },
            {
              id: 'tl-hr-rail',
              x: m,
              y: bodyY,
              w: innerW,
              h: railH,
              tier: 'connector',
              role: 'connector-rail',
              hierarchyTag: 'Timeline · Rail',
              fillType: 'none',
              weightScore: 0.6,
              content: {
                railOrientation: 'horizontal',
                railNodes: nodes,
                railActiveIndex: count - 1,
              },
            },
            ...steps.map((st, idx) => ({
              id: `tl-hr-step-${idx}`,
              x: m + idx * (colW + g),
              y: cardsY,
              w: idx === count - 1 ? innerW - (colW + g) * (count - 1) : colW,
              h: cardsH,
              tier: (idx === count - 1 ? 'hero' : 'secondary') as 'hero' | 'secondary',
              role: 'timeline-step' as const,
              hierarchyTag: `Phase · ${st.stepIndex}`,
              fillType: (idx === count - 1 ? 'accent' : idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: idx === count - 1 ? 2.8 : 1.6,
              content: st,
            })),
          ],
          variantLabel: `Timeline · Horizontal Track (${count} Milestones)`,
          splitTrace: `TL-HRAIL-N${count}`,
        };
      }

      // TOPOLOGY 2: Alternating Zig-Zag (Above / Below Center Spine)
      if (topo === 'zigzag') {
        const spineH = 56;
        const laneH = snap8((bodyH - spineH - 24) / 2);
        const spineY = bodyY + laneH + 12;
        const botY = spineY + spineH + 12;
        const slotW = snap8((innerW - g * (count - 1)) / count);
        const cardW = Math.min(innerW * 0.44, Math.max(slotW, snap8(slotW * 1.25)));

        const nodes = steps.map((_, idx) => (idx + 0.5) / count);
        const elements: LayoutElement[] = [
          {
            id: 'tl-zz-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · Timeline',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: 'ALTERNATING ROADMAP FLOW', title },
          },
          {
            id: 'tl-zz-rail',
            x: m,
            y: spineY,
            w: innerW,
            h: spineH,
            tier: 'connector',
            role: 'connector-rail',
            hierarchyTag: 'Timeline · Center Spine',
            fillType: 'none',
            weightScore: 0.7,
            content: {
              railOrientation: 'horizontal',
              railNodes: nodes,
              railActiveIndex: count - 1,
            },
          },
        ];

        steps.forEach((st, idx) => {
          const isTop = idx % 2 === 0;
          const centerX = m + nodes[idx] * innerW;
          const clampedX = Math.max(m, Math.min(m + innerW - cardW, snap8(centerX - cardW / 2)));
          elements.push({
            id: `tl-zz-step-${idx}`,
            x: clampedX,
            y: isTop ? bodyY : botY,
            w: cardW,
            h: laneH,
            tier: idx === count - 1 ? 'hero' : 'secondary',
            role: 'timeline-step',
            hierarchyTag: `Step ${st.stepIndex} · ${isTop ? 'Upper' : 'Lower'}`,
            fillType: idx === count - 1 ? 'accent' : isTop ? 'surface' : 'surfaceAlt',
            weightScore: idx === count - 1 ? 2.7 : 1.5,
            content: st,
          });
        });

        return {
          elements,
          variantLabel: `Timeline · Alternating Zig-Zag (${count} Milestones)`,
          splitTrace: `TL-ZIGZAG-N${count}`,
        };
      }

      // TOPOLOGY 3: Vertical Chronological Spine (Left Pillar + Spine + Right Stacked Rows)
      if (topo === 'vertical-spine') {
        const pillarW = snap8((innerW - g * 2) * 0.32);
        const railW = 56;
        const rowsW = innerW - pillarW - railW - g * 2;
        const rowH = snap8((innerH - g * (count - 1)) / count);
        const nodes = steps.map((_, idx) => (idx * (rowH + g) + rowH / 2) / innerH);

        return {
          elements: [
            {
              id: 'tl-vs-pillar',
              x: m,
              y: m,
              w: pillarW,
              h: innerH,
              tier: 'hero',
              role: 'header',
              hierarchyTag: 'Focal · Roadmap Pillar',
              fillType: 'accent',
              weightScore: 3.1,
              content: {
                eyebrow: 'CHRONOLOGICAL SEQUENCE',
                title,
                subtitle: `${count} sequential delivery phases tracked from discovery through global rollout.`,
              },
            },
            {
              id: 'tl-vs-rail',
              x: m + pillarW + g,
              y: m,
              w: railW,
              h: innerH,
              tier: 'connector',
              role: 'connector-rail',
              hierarchyTag: 'Timeline · Vertical Spine',
              fillType: 'none',
              weightScore: 0.6,
              content: {
                railOrientation: 'vertical',
                railNodes: nodes,
                railActiveIndex: count - 1,
              },
            },
            ...steps.map((st, idx) => ({
              id: `tl-vs-step-${idx}`,
              x: m + pillarW + railW + g * 2,
              y: m + idx * (rowH + g),
              w: rowsW,
              h: idx === count - 1 ? innerH - (rowH + g) * (count - 1) : rowH,
              tier: 'secondary' as const,
              role: 'timeline-step' as const,
              hierarchyTag: `Phase · ${st.stepIndex}`,
              fillType: (idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: 1.6,
              content: st,
            })),
          ],
          variantLabel: `Timeline · Vertical Spine (${count} Milestones)`,
          splitTrace: `TL-VSPINE-N${count}`,
        };
      }

      // TOPOLOGY 4: Gantt Roadmap Bars (BoardUI-inspired Duration Schedule)
      if (topo === 'gantt-roadmap') {
        const gantt = buildGanttRows(count);
        return {
          elements: [
            {
              id: 'tl-gt-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Gantt Roadmap',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'DURATION SCHEDULE · GANTT VIEW', title },
            },
            {
              id: 'tl-gt-board',
              x: m,
              y: bodyY,
              w: innerW,
              h: bodyH,
              tier: 'hero',
              role: 'gantt-track',
              hierarchyTag: `Focal · ${count}-Phase Gantt`,
              fillType: 'surface',
              weightScore: 3.2,
              content: {
                eyebrow: 'QUARTERLY EXECUTION WINDOW',
                ganttColumns: gantt.columns,
                ganttRows: gantt.rows,
              },
            },
          ],
          variantLabel: `Timeline · Gantt Roadmap (${count} Phases)`,
          splitTrace: `TL-GANTT-N${count}`,
        };
      }

      // TOPOLOGY 5: Stepped Ascending Escalation
      if (topo === 'stepped') {
        const colW = snap8((innerW - g * (count - 1)) / count);
        const maxOffset = Math.min(240, (count - 1) * 48);
        const stepDelta = count > 1 ? snap8(maxOffset / (count - 1)) : 0;
        return {
          elements: [
            {
              id: 'tl-st-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Escalation',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'STEPPED PROGRESSION', title },
            },
            ...steps.map((st, idx) => {
              const offset = (count - 1 - idx) * stepDelta;
              return {
                id: `tl-st-card-${idx}`,
                x: m + idx * (colW + g),
                y: bodyY + offset,
                w: idx === count - 1 ? innerW - (colW + g) * (count - 1) : colW,
                h: bodyH - offset,
                tier: (idx === count - 1 ? 'hero' : 'secondary') as 'hero' | 'secondary',
                role: 'timeline-step' as const,
                hierarchyTag: `Milestone · ${st.stepIndex}`,
                fillType: (idx === count - 1 ? 'accent' : idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
                weightScore: 1.4 + idx * 0.35,
                content: st,
              };
            }),
          ],
          variantLabel: `Timeline · Stepped Escalation (${count} Milestones)`,
          splitTrace: `TL-STEPPED-N${count}`,
        };
      }

      // TOPOLOGY 6: 2-Row Serpentine Flow (01→02→03 then 04→05→06)
      if (topo === 'serpentine') {
        const topCount = Math.ceil(count / 2);
        const botCount = count - topCount;
        const railH = 40;
        const rowH = snap8((bodyH - railH - g * 2) / 2);
        const topColW = snap8((innerW - g * (topCount - 1)) / topCount);
        const botColW = botCount > 0 ? snap8((innerW - g * (botCount - 1)) / botCount) : innerW;

        const elements: LayoutElement[] = [
          {
            id: 'tl-serp-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · S-Flow',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: 'TWO-STAGE CHRONOLOGICAL FLOW', title },
          },
          {
            id: 'tl-serp-rail',
            x: m,
            y: bodyY + rowH + g,
            w: innerW,
            h: railH,
            tier: 'connector',
            role: 'connector-rail',
            hierarchyTag: 'Timeline · Flow Rail',
            fillType: 'none',
            weightScore: 0.6,
            content: {
              railOrientation: 'horizontal',
              railNodes: Array.from({ length: topCount }, (_, i) => (i + 0.5) / topCount),
              railActiveIndex: topCount - 1,
            },
          },
        ];

        steps.slice(0, topCount).forEach((st, idx) => {
          elements.push({
            id: `tl-serp-top-${idx}`,
            x: m + idx * (topColW + g),
            y: bodyY,
            w: idx === topCount - 1 ? innerW - (topColW + g) * (topCount - 1) : topColW,
            h: rowH,
            tier: 'secondary',
            role: 'timeline-step',
            hierarchyTag: `Phase · ${st.stepIndex}`,
            fillType: idx % 2 === 0 ? 'surface' : 'surfaceAlt',
            weightScore: 1.6,
            content: st,
          });
        });

        steps.slice(topCount).forEach((st, idx) => {
          const isLast = topCount + idx === count - 1;
          elements.push({
            id: `tl-serp-bot-${idx}`,
            x: m + idx * (botColW + g),
            y: bodyY + rowH + railH + g * 2,
            w: idx === botCount - 1 ? innerW - (botColW + g) * (botCount - 1) : botColW,
            h: bodyH - rowH - railH - g * 2,
            tier: isLast ? 'hero' : 'secondary',
            role: 'timeline-step',
            hierarchyTag: `Phase · ${st.stepIndex}`,
            fillType: isLast ? 'accent' : idx % 2 === 0 ? 'surfaceAlt' : 'surface',
            weightScore: isLast ? 2.7 : 1.6,
            content: st,
          });
        });

        return {
          elements,
          variantLabel: `Timeline · 2-Row Serpentine (${count} Milestones)`,
          splitTrace: `TL-SERP-N${count}`,
        };
      }

      // TOPOLOGY 7: Focal Hero Milestone + Supporting Chronological Track
      const heroW = snap8((innerW - g) * (1 - INV_PHI + 0.08));
      const trackW = innerW - g - heroW;
      const otherSteps = steps.slice(0, count - 1);
      const heroStep = steps[count - 1];
      const trackRowH = snap8((bodyH - g * (otherSteps.length - 1)) / otherSteps.length);
      const heroOnRight = !mirror;
      return {
        elements: [
          {
            id: 'tl-ht-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · Milestone Spotlight',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: 'KEY MILESTONE SPOTLIGHT', title },
          },
          {
            id: 'tl-ht-hero',
            x: heroOnRight ? m + trackW + g : m,
            y: bodyY,
            w: heroW,
            h: bodyH,
            tier: 'hero',
            role: 'timeline-step',
            hierarchyTag: `Focal · Phase ${heroStep.stepIndex}`,
            fillType: 'accent',
            weightScore: 3.2,
            content: heroStep,
          },
          ...otherSteps.map((st, idx) => ({
            id: `tl-ht-sub-${idx}`,
            x: heroOnRight ? m : m + heroW + g,
            y: bodyY + idx * (trackRowH + g),
            w: trackW,
            h: idx === otherSteps.length - 1 ? bodyH - (trackRowH + g) * (otherSteps.length - 1) : trackRowH,
            tier: 'secondary' as const,
            role: 'timeline-step' as const,
            hierarchyTag: `Phase · ${st.stepIndex}`,
            fillType: (idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
            weightScore: 1.5,
            content: st,
          })),
        ],
        variantLabel: `Timeline · Hero Milestone + Track (${count} Phases)`,
        splitTrace: `TL-HERO-N${count}-${heroOnRight ? 'R' : 'L'}`,
      };
    }

    // ----------------------------------------------------------------
    // 2. COMPARISON / SPLIT MATRIX (5 Pure Comparison Topologies)
    // ----------------------------------------------------------------
    case 'comparison': {
      const ds = getComparisonDataset(contextSpec.comparisonMode);
      const colCount = contextSpec.comparisonMode === 'tier-matrix'
        ? 3
        : Math.max(2, Math.min(3, contextSpec.itemCount));
      const topo = pickTopology<Exclude<ComparisonTopology, 'auto'>>(
        contextSpec.comparisonTopology,
        ['split-columns', 'asymmetric-verdict', 'feature-matrix', 'sidebar-matrix', 'versus-focal'],
        rng
      );
      const title = resolveHeadline(contextSpec.customTitle, ds.title);
      const headerH = 136;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      // TOPOLOGY 1: Structured Feature Matrix Table (BoardUI-inspired)
      if (topo === 'feature-matrix') {
        const verdictH = 136;
        const tableH = bodyH - verdictH - g;
        return {
          elements: [
            {
              id: 'cmp-fm-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Matrix',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: ds.eyebrow, title },
            },
            {
              id: 'cmp-fm-table',
              x: m,
              y: bodyY,
              w: innerW,
              h: tableH,
              tier: 'hero',
              role: 'comparison-table',
              hierarchyTag: 'Focal · Feature Matrix',
              fillType: 'surface',
              weightScore: 3.1,
              content: {
                eyebrow: 'CRITERIA BENCHMARK',
                tableHeaders: ds.tableHeaders,
                tableRows: ds.tableRows,
              },
            },
            {
              id: 'cmp-fm-verdict',
              x: m,
              y: bodyY + tableH + g,
              w: innerW,
              h: verdictH,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Verdict · Summary',
              fillType: 'accent',
              weightScore: 2.0,
              content: {
                metricValue: ds.verdictValue,
                metricLabel: ds.verdictLabel,
                metricDelta: ds.verdictDelta,
              },
            },
          ],
          variantLabel: `Comparison · Structured Feature Matrix`,
          splitTrace: `CMP-TABLE-${contextSpec.comparisonMode}`,
        };
      }

      // TOPOLOGY 2: Balanced 2-Column or 3-Column Comparison Split
      if (topo === 'split-columns') {
        const colW = snap8((innerW - g * (colCount - 1)) / colCount);
        const cols = ds.columns.slice(0, colCount);
        return {
          elements: [
            {
              id: 'cmp-sc-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Comparison',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: ds.eyebrow, title },
            },
            ...cols.map((c, idx) => {
              const isFocus = idx === (colCount === 3 ? 1 : 1);
              return {
                id: `cmp-sc-col-${idx}`,
                x: m + idx * (colW + g),
                y: bodyY,
                w: idx === colCount - 1 ? innerW - (colW + g) * (colCount - 1) : colW,
                h: bodyH,
                tier: (isFocus ? 'hero' : 'secondary') as 'hero' | 'secondary',
                role: 'comparison-col' as const,
                hierarchyTag: isFocus ? 'Focal · Recommended' : `Option · 0${idx + 1}`,
                fillType: (isFocus ? 'accent' : idx === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
                weightScore: isFocus ? 3.1 : 2.0,
                content: c,
              };
            }),
          ],
          variantLabel: `Comparison · ${colCount}-Column Split (${contextSpec.comparisonMode})`,
          splitTrace: `CMP-COLS-${colCount}-${contextSpec.comparisonMode}`,
        };
      }

      // TOPOLOGY 3: Asymmetric Split + Bottom Verdict Strip
      if (topo === 'asymmetric-verdict') {
        const verdictH = 144;
        const colsH = bodyH - verdictH - g;
        const leftW = snap8((innerW - g) * (1 - ratio));
        const rightW = innerW - g - leftW;
        return {
          elements: [
            {
              id: 'cmp-av-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Comparison',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: ds.eyebrow, title },
            },
            {
              id: 'cmp-av-left',
              x: m,
              y: bodyY,
              w: leftW,
              h: colsH,
              tier: 'secondary',
              role: 'comparison-col',
              hierarchyTag: 'Baseline · Option A',
              fillType: 'surfaceAlt',
              weightScore: 1.9,
              content: ds.columns[0],
            },
            {
              id: 'cmp-av-right',
              x: m + leftW + g,
              y: bodyY,
              w: rightW,
              h: colsH,
              tier: 'hero',
              role: 'comparison-col',
              hierarchyTag: 'Focal · Option B',
              fillType: 'surface',
              weightScore: 3.0,
              content: ds.columns[1],
            },
            {
              id: 'cmp-av-verdict',
              x: m,
              y: bodyY + colsH + g,
              w: innerW,
              h: verdictH,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Verdict · Delta',
              fillType: 'accent',
              weightScore: 2.1,
              content: {
                metricValue: ds.verdictValue,
                metricLabel: ds.verdictLabel,
                metricDelta: ds.verdictDelta,
              },
            },
          ],
          variantLabel: `Comparison · Asymmetric + Verdict · ${propLabel}`,
          splitTrace: `CMP-ASYM-${proportionSystem}-${contextSpec.comparisonMode}`,
        };
      }

      // TOPOLOGY 4: Left Context Sidebar + Comparison Columns
      if (topo === 'sidebar-matrix') {
        const sideW = snap8((innerW - g * 2) * 0.28);
        const colW = snap8((innerW - sideW - g * 2) / 2);
        return {
          elements: [
            {
              id: 'cmp-sb-side',
              x: m,
              y: m,
              w: sideW,
              h: innerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Context',
              fillType: 'surfaceAlt',
              weightScore: 2.1,
              content: {
                eyebrow: ds.eyebrow,
                title,
                subtitle: ds.verdictLabel,
              },
            },
            {
              id: 'cmp-sb-a',
              x: m + sideW + g,
              y: m,
              w: colW,
              h: innerH,
              tier: 'secondary',
              role: 'comparison-col',
              hierarchyTag: 'Option A',
              fillType: 'surface',
              weightScore: 2.2,
              content: ds.columns[0],
            },
            {
              id: 'cmp-sb-b',
              x: m + sideW + g + colW + g,
              y: m,
              w: innerW - sideW - colW - g * 2,
              h: innerH,
              tier: 'hero',
              role: 'comparison-col',
              hierarchyTag: 'Focal · Option B',
              fillType: 'accent',
              weightScore: 3.1,
              content: ds.columns[1],
            },
          ],
          variantLabel: `Comparison · Sidebar + Dual Columns`,
          splitTrace: `CMP-SIDE-${contextSpec.comparisonMode}`,
        };
      }

      // TOPOLOGY 5: Versus Focal Split (Center Metric Rail between Option A & Option B)
      const centerW = 240;
      const wingW = snap8((innerW - centerW - g * 2) / 2);
      const rightWingW = innerW - centerW - wingW - g * 2;
      const midH = snap8((bodyH - g) / 2);
      return {
        elements: [
          {
            id: 'cmp-vs-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · Versus',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: ds.eyebrow, title },
          },
          {
            id: 'cmp-vs-left',
            x: m,
            y: bodyY,
            w: wingW,
            h: bodyH,
            tier: 'secondary',
            role: 'comparison-col',
            hierarchyTag: 'Option A',
            fillType: 'surface',
            weightScore: 2.3,
            content: ds.columns[0],
          },
          {
            id: 'cmp-vs-badge',
            x: m + wingW + g,
            y: bodyY,
            w: centerW,
            h: midH,
            tier: 'micro',
            role: 'divider-numeral',
            hierarchyTag: 'Anchor · VS',
            fillType: 'accent',
            weightScore: 2.0,
            content: { stepIndex: 'VS', eyebrow: 'HEAD TO HEAD' },
          },
          {
            id: 'cmp-vs-stat',
            x: m + wingW + g,
            y: bodyY + midH + g,
            w: centerW,
            h: bodyH - midH - g,
            tier: 'micro',
            role: 'micro-stat',
            hierarchyTag: 'Delta · Gain',
            fillType: 'surfaceAlt',
            weightScore: 1.5,
            content: {
              metricValue: ds.verdictValue,
              metricLabel: ds.verdictDelta,
            },
          },
          {
            id: 'cmp-vs-right',
            x: m + wingW + centerW + g * 2,
            y: bodyY,
            w: rightWingW,
            h: bodyH,
            tier: 'hero',
            role: 'comparison-col',
            hierarchyTag: 'Focal · Option B',
            fillType: 'surface',
            weightScore: 2.9,
            content: ds.columns[1],
          },
        ],
        variantLabel: `Comparison · Head-to-Head Versus Split`,
        splitTrace: `CMP-VS-${contextSpec.comparisonMode}`,
      };
    }

    // ----------------------------------------------------------------
    // 3. INFOGRAPHIC / DATA VISUALIZATION (5 Pure Data Topologies)
    // ----------------------------------------------------------------
    case 'infographic': {
      const kpiCount = Math.max(3, Math.min(6, contextSpec.itemCount));
      const topo = pickTopology<Exclude<InfographicTopology, 'auto'>>(
        contextSpec.infographicTopology,
        ['kpi-dashboard', 'chart-matrix', 'process-funnel', 'dual-charts', 'scorecard-ribbon'],
        rng
      );
      const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];
      const ds2 = CHART_DATASETS[(Math.abs(seed) + 1) % CHART_DATASETS.length];
      const title = resolveHeadline(
        contextSpec.customTitle,
        'Quarterly Growth Telemetry & Performance Breakdown'
      );
      const headerH = 136;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      // TOPOLOGY 1: Conversion / Process Funnel + Supporting KPI Stack
      if (topo === 'process-funnel') {
        const stages = FUNNEL_STAGES_POOL.slice(0, Math.min(5, Math.max(3, kpiCount)));
        const funnelW = snap8((innerW - g) * ratio);
        const sideW = innerW - g - funnelW;
        const kpiH = snap8((bodyH - g * 2) / 3);
        return {
          elements: [
            {
              id: 'inf-fn-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Funnel Data',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'CONVERSION PIPELINE', title },
            },
            {
              id: 'inf-fn-chart',
              x: m,
              y: bodyY,
              w: funnelW,
              h: bodyH,
              tier: 'hero',
              role: 'funnel-stage',
              hierarchyTag: `Focal · ${stages.length}-Stage Funnel`,
              fillType: 'surface',
              weightScore: 3.2,
              content: {
                eyebrow: 'STAGE-BY-STAGE CONVERSION',
                title: 'End-to-End Pipeline Velocity',
                funnelStages: stages,
              },
            },
            ...[0, 1, 2].map((idx) => ({
              id: `inf-fn-kpi-${idx}`,
              x: m + funnelW + g,
              y: bodyY + idx * (kpiH + g),
              w: sideW,
              h: idx === 2 ? bodyH - (kpiH + g) * 2 : kpiH,
              tier: 'secondary' as const,
              role: 'metric-kpi' as const,
              hierarchyTag: `KPI · 0${idx + 1}`,
              fillType: (idx === 0 ? 'accent' : idx === 1 ? 'surfaceAlt' : 'surface') as ElementFillType,
              weightScore: idx === 0 ? 2.4 : 1.5,
              content: {
                eyebrow: 'PIPELINE METRIC',
                metricValue: KPI_METRICS[idx].value,
                metricLabel: KPI_METRICS[idx].label,
                metricDelta: KPI_METRICS[idx].delta,
              },
            })),
          ],
          variantLabel: `Infographic · ${stages.length}-Stage Funnel + KPI Stack`,
          splitTrace: `INF-FUNNEL-N${stages.length}`,
        };
      }

      // TOPOLOGY 2: Dual Comparative Bar Charts + Top KPI Strip
      if (topo === 'dual-charts') {
        const stripH = 176;
        const chartH = bodyH - stripH - g;
        const halfW = snap8((innerW - g) / 2);
        const ribbonCount = Math.min(4, kpiCount);
        const kpiW = snap8((innerW - g * (ribbonCount - 1)) / ribbonCount);
        return {
          elements: [
            {
              id: 'inf-dc-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Dual Telemetry',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'COMPARATIVE BENCHMARKS', title },
            },
            ...KPI_METRICS.slice(0, ribbonCount).map((kpi, idx) => ({
              id: `inf-dc-kpi-${idx}`,
              x: m + idx * (kpiW + g),
              y: bodyY,
              w: idx === ribbonCount - 1 ? innerW - (kpiW + g) * (ribbonCount - 1) : kpiW,
              h: stripH,
              tier: 'micro' as const,
              role: 'micro-stat' as const,
              hierarchyTag: `Stat · 0${idx + 1}`,
              fillType: (idx === 0 ? 'accent' : 'surface') as ElementFillType,
              weightScore: idx === 0 ? 2.2 : 1.3,
              content: { metricValue: kpi.value, metricLabel: kpi.label, metricDelta: kpi.delta },
            })),
            {
              id: 'inf-dc-chart1',
              x: m,
              y: bodyY + stripH + g,
              w: halfW,
              h: chartH,
              tier: 'hero',
              role: 'chart-bars',
              hierarchyTag: 'Focal · Primary Bars',
              fillType: 'surface',
              weightScore: 2.9,
              content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars },
            },
            {
              id: 'inf-dc-chart2',
              x: m + halfW + g,
              y: bodyY + stripH + g,
              w: innerW - halfW - g,
              h: chartH,
              tier: 'secondary',
              role: 'chart-bars',
              hierarchyTag: 'Data · Secondary Bars',
              fillType: 'surfaceAlt',
              weightScore: 2.5,
              content: { eyebrow: ds2.eyebrow, title: ds2.title, bars: ds2.bars },
            },
          ],
          variantLabel: `Infographic · Dual Comparative Charts + ${ribbonCount} KPIs`,
          splitTrace: `INF-DUAL-N${ribbonCount}`,
        };
      }

      // TOPOLOGY 3: KPI Ribbon + Bar Chart + Composite Gauge
      if (topo === 'kpi-dashboard') {
        const topKpis = Math.min(4, Math.max(3, kpiCount));
        const kpiH = 200;
        const chartH = bodyH - kpiH - g;
        const kpiW = snap8((innerW - g * (topKpis - 1)) / topKpis);
        const chartW = snap8((innerW - g) * ratio);
        const gaugeW = innerW - g - chartW;
        return {
          elements: [
            {
              id: 'info-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Data H1',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'EXECUTIVE TELEMETRY', title },
            },
            ...KPI_METRICS.slice(0, topKpis).map((kpi, i) => ({
              id: `info-kpi-${i}`,
              x: m + i * (kpiW + g),
              y: bodyY,
              w: i === topKpis - 1 ? innerW - (kpiW + g) * (topKpis - 1) : kpiW,
              h: kpiH,
              tier: 'secondary' as const,
              role: 'metric-kpi' as const,
              hierarchyTag: `KPI · 0${i + 1}`,
              fillType: (i === 0 ? 'accent' : 'surface') as ElementFillType,
              weightScore: i === 0 ? 2.4 : 1.6,
              content: {
                eyebrow: 'VERIFIED METRIC',
                metricValue: kpi.value,
                metricLabel: kpi.label,
                metricDelta: kpi.delta,
              },
            })),
            {
              id: 'info-bars',
              x: m,
              y: bodyY + kpiH + g,
              w: chartW,
              h: chartH,
              tier: 'hero',
              role: 'chart-bars',
              hierarchyTag: 'Focal · Bar Chart',
              fillType: 'surface',
              weightScore: 3.1,
              content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars },
            },
            {
              id: 'info-gauge',
              x: m + chartW + g,
              y: bodyY + kpiH + g,
              w: gaugeW,
              h: chartH,
              tier: 'secondary',
              role: 'chart-progress',
              hierarchyTag: 'Data · Index',
              fillType: 'surfaceAlt',
              weightScore: 2.0,
              content: {
                eyebrow: 'COMPOSITE SCORE',
                progressValue: 92,
                progressLabel: 'Enterprise Readiness Index',
              },
            },
          ],
          variantLabel: `Infographic · ${topKpis}-KPI Dashboard + Chart · ${propLabel}`,
          splitTrace: `INF-DASH-N${topKpis}-${proportionSystem}`,
        };
      }

      // TOPOLOGY 4: Primary Bar Chart + 2x2 Metric Matrix
      if (topo === 'chart-matrix') {
        const chartW = snap8((innerW - g) * ratio);
        const gridW = innerW - g - chartW;
        const cellW = snap8((gridW - g) / 2);
        const cellH = snap8((bodyH - g) / 2);
        return {
          elements: [
            {
              id: 'info-v1-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Data Matrix',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'DATA VISUALIZATION', title },
            },
            {
              id: 'info-v1-chart',
              x: m,
              y: bodyY,
              w: chartW,
              h: bodyH,
              tier: 'hero',
              role: 'chart-bars',
              hierarchyTag: 'Focal · Primary Chart',
              fillType: 'surface',
              weightScore: 3.2,
              content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars },
            },
            ...[0, 1, 2, 3].map((idx) => {
              const col = idx % 2;
              const row = Math.floor(idx / 2);
              return {
                id: `info-v1-kpi-${idx}`,
                x: m + chartW + g + col * (cellW + g),
                y: bodyY + row * (cellH + g),
                w: col === 1 ? gridW - cellW - g : cellW,
                h: row === 1 ? bodyH - cellH - g : cellH,
                tier: 'secondary' as const,
                role: 'metric-kpi' as const,
                hierarchyTag: `Metric · 0${idx + 1}`,
                fillType: (idx === 3 ? 'accent' : idx === 0 ? 'surfaceAlt' : 'surface') as ElementFillType,
                weightScore: idx === 3 ? 2.2 : 1.5,
                content: {
                  eyebrow: 'Q4 SIGNAL',
                  metricValue: KPI_METRICS[idx + 2].value,
                  metricLabel: KPI_METRICS[idx + 2].label,
                  metricDelta: KPI_METRICS[idx + 2].delta,
                },
              };
            }),
          ],
          variantLabel: `Infographic · Chart + 2×2 Metric Matrix · ${propLabel}`,
          splitTrace: `INF-MAT-${proportionSystem}`,
        };
      }

      // TOPOLOGY 5: Full-Width Scorecard Ribbon + Wide Bar Breakdown
      const ribbonN = Math.min(5, Math.max(3, kpiCount));
      const colW = snap8((innerW - g * (ribbonN - 1)) / ribbonN);
      const topH = snap8((bodyH - g) * 0.42);
      const botH = bodyH - g - topH;
      return {
        elements: [
          {
            id: 'info-v2-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · Scorecard',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: 'OPERATIONAL SCORECARD', title },
          },
          ...KPI_METRICS.slice(0, ribbonN).map((kpi, i) => ({
            id: `info-v2-stat-${i}`,
            x: m + i * (colW + g),
            y: bodyY,
            w: i === ribbonN - 1 ? innerW - (colW + g) * (ribbonN - 1) : colW,
            h: topH,
            tier: 'secondary' as const,
            role: 'metric-kpi' as const,
            hierarchyTag: `KPI · 0${i + 1}`,
            fillType: (i === 1 ? 'accent' : 'surface') as ElementFillType,
            weightScore: i === 1 ? 2.3 : 1.5,
            content: {
              eyebrow: 'BENCHMARK',
              metricValue: kpi.value,
              metricLabel: kpi.label,
              metricDelta: kpi.delta,
            },
          })),
          {
            id: 'info-v2-bars',
            x: m,
            y: bodyY + topH + g,
            w: innerW,
            h: botH,
            tier: 'hero',
            role: 'chart-bars',
            hierarchyTag: 'Focal · Full-Width Chart',
            fillType: 'surfaceAlt',
            weightScore: 3.0,
            content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars },
          },
        ],
        variantLabel: `Infographic · ${ribbonN}-Metric Scorecard + Wide Chart`,
        splitTrace: `INF-RIBBON-N${ribbonN}`,
      };
    }

    // ----------------------------------------------------------------
    // 4. AGENDA / TABLE OF CONTENTS (5 Pure Agenda Topologies · 3–8 Chapters)
    // ----------------------------------------------------------------
    case 'agenda': {
      const count = Math.max(3, Math.min(8, contextSpec.itemCount));
      const items = AGENDA_ITEMS_POOL.slice(0, count);
      const topo = pickTopology<Exclude<AgendaTopology, 'auto'>>(
        contextSpec.agendaTopology,
        ['pillar-grid', 'modular-cards', 'editorial-directory', 'horizontal-strips', 'split-columns'],
        rng
      );
      const title = resolveHeadline(contextSpec.customTitle, 'Key Chapters & Discussion Flow');
      const headerH = 136;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      if (topo === 'pillar-grid') {
        const leftW = snap8((innerW - g) * 0.33);
        const rightW = innerW - g - leftW;
        const cols = count <= 4 ? 1 : 2;
        const rows = Math.ceil(count / cols);
        const cellW = cols === 1 ? rightW : snap8((rightW - g) / 2);
        const cellH = snap8((innerH - g * (rows - 1)) / rows);
        return {
          elements: [
            {
              id: 'ag-pg-pillar',
              x: m,
              y: m,
              w: leftW,
              h: innerH,
              tier: 'hero',
              role: 'header',
              hierarchyTag: 'Focal · Agenda H1',
              fillType: 'accent',
              weightScore: 3.0,
              content: {
                eyebrow: 'SESSION OVERVIEW',
                title,
                subtitle: `${count} structured chapters guiding the executive review.`,
              },
            },
            ...items.map((item, i) => {
              const c = i % cols;
              const r = Math.floor(i / cols);
              return {
                id: `ag-pg-mod-${i}`,
                x: m + leftW + g + c * (cellW + g),
                y: m + r * (cellH + g),
                w: c === cols - 1 ? rightW - c * (cellW + g) : cellW,
                h: r === rows - 1 ? innerH - r * (cellH + g) : cellH,
                tier: 'secondary' as const,
                role: 'timeline-step' as const,
                hierarchyTag: `Chapter · ${item.number}`,
                fillType: (i % 3 === 0 ? 'surfaceAlt' : 'surface') as ElementFillType,
                weightScore: 1.4,
                content: { stepIndex: item.number, title: item.title, body: item.detail },
              };
            }),
          ],
          variantLabel: `Agenda · Pillar + ${count}-Chapter Grid`,
          splitTrace: `AG-PG-N${count}`,
        };
      }

      if (topo === 'modular-cards') {
        const cols = count <= 3 ? count : count <= 4 ? 2 : count <= 6 ? 3 : 4;
        const rows = Math.ceil(count / cols);
        const colW = snap8((innerW - g * (cols - 1)) / cols);
        const rowH = snap8((bodyH - g * (rows - 1)) / rows);
        return {
          elements: [
            {
              id: 'ag-mc-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Agenda',
              fillType: 'none',
              weightScore: 2.1,
              content: { eyebrow: 'SESSION OVERVIEW', title },
            },
            ...items.map((item, i) => {
              const c = i % cols;
              const r = Math.floor(i / cols);
              return {
                id: `ag-mc-card-${i}`,
                x: m + c * (colW + g),
                y: bodyY + r * (rowH + g),
                w: c === cols - 1 ? innerW - c * (colW + g) : colW,
                h: r === rows - 1 ? bodyH - r * (rowH + g) : rowH,
                tier: (i === 0 ? 'hero' : 'secondary') as 'hero' | 'secondary',
                role: 'timeline-step' as const,
                hierarchyTag: `Chapter · ${item.number}`,
                fillType: (i === 0 ? 'accent' : 'surface') as ElementFillType,
                weightScore: i === 0 ? 2.4 : 1.5,
                content: { stepIndex: item.number, title: item.title, body: item.detail },
              };
            }),
          ],
          variantLabel: `Agenda · ${cols}×${rows} Modular Cards (${count} Chapters)`,
          splitTrace: `AG-MC-N${count}`,
        };
      }

      if (topo === 'horizontal-strips') {
        const stripH = snap8((bodyH - g * (count - 1)) / count);
        return {
          elements: [
            {
              id: 'ag-hs-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Swiss Index',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'TABLE OF CONTENTS', title },
            },
            ...items.map((item, i) => ({
              id: `ag-hs-row-${i}`,
              x: m,
              y: bodyY + i * (stripH + g),
              w: innerW,
              h: i === count - 1 ? bodyH - (stripH + g) * (count - 1) : stripH,
              tier: (i === 0 ? 'hero' : 'secondary') as 'hero' | 'secondary',
              role: 'timeline-step' as const,
              hierarchyTag: `Row · ${item.number}`,
              fillType: (i === 0 ? 'accent' : i % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: i === 0 ? 2.2 : 1.3,
              content: {
                stepIndex: item.number,
                stepDate: `CHAPTER ${item.number}`,
                title: item.title,
                body: count <= 5 ? item.detail : undefined,
              },
            })),
          ],
          variantLabel: `Agenda · ${count} Horizontal Index Strips`,
          splitTrace: `AG-STRIP-N${count}`,
        };
      }

      if (topo === 'split-columns') {
        const mid = Math.ceil(count / 2);
        const halfW = snap8((innerW - g) / 2);
        return {
          elements: [
            {
              id: 'ag-sc-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Dual Directory',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'TABLE OF CONTENTS', title },
            },
            {
              id: 'ag-sc-left',
              x: m,
              y: bodyY,
              w: halfW,
              h: bodyH,
              tier: 'hero',
              role: 'list-agenda',
              hierarchyTag: 'Part I · Index',
              fillType: 'surface',
              weightScore: 2.6,
              content: { eyebrow: `CHAPTERS 01–0${mid}`, agendaItems: items.slice(0, mid) },
            },
            {
              id: 'ag-sc-right',
              x: m + halfW + g,
              y: bodyY,
              w: innerW - halfW - g,
              h: bodyH,
              tier: 'secondary',
              role: 'list-agenda',
              hierarchyTag: 'Part II · Index',
              fillType: 'surfaceAlt',
              weightScore: 2.3,
              content: { eyebrow: `CHAPTERS 0${mid + 1}–0${count}`, agendaItems: items.slice(mid) },
            },
          ],
          variantLabel: `Agenda · Dual Directory Columns (${count} Chapters)`,
          splitTrace: `AG-SPLIT2-N${count}`,
        };
      }

      // editorial-directory
      const leftW = snap8((innerW - g) * (1 - ratio));
      const rightW = innerW - g - leftW;
      return {
        elements: [
          buildFocalVisualElement(
            'agenda-visual',
            m,
            m,
            leftW,
            innerH,
            focalPreference,
            seed,
            'Agenda Context Visual'
          ),
          {
            id: 'agenda-list',
            x: m + leftW + g,
            y: m,
            w: rightW,
            h: innerH,
            tier: 'hero',
            role: 'list-agenda',
            hierarchyTag: 'Focal · TOC Index',
            fillType: 'surface',
            weightScore: 2.9,
            content: { eyebrow: 'SESSION OVERVIEW', title, agendaItems: items },
          },
        ],
        variantLabel: `Agenda · Visual + Editorial Directory (${count} Chapters)`,
        splitTrace: `AG-DIR-N${count}-${proportionSystem}`,
      };
    }

    // ----------------------------------------------------------------
    // 5. COVER DESIGN (6 Distinct Cover Topologies)
    // ----------------------------------------------------------------
    case 'cover': {
      const base = COVER_SETS[Math.abs(seed) % COVER_SETS.length];
      const copy = { ...base, title: resolveHeadline(contextSpec.customTitle, base.title) };
      const topo = pickTopology<Exclude<CoverTopology, 'auto'>>(
        contextSpec.coverTopology,
        [
          'asymmetric-split',
          'panoramic-band',
          'accent-monograph',
          'editorial-poster',
          'gallery-frame',
          'editorial-portrait',
        ],
        rng
      );

      if (topo === 'editorial-portrait') {
        const customRaw = contextSpec.customTitle.trim();
        let leadLine = 'A little story';
        let ribbonLine = 'about me';
        if (customRaw.length > 0) {
          const words = customRaw.split(/\s+/);
          if (words.length >= 2) {
            const splitAt = Math.ceil(words.length / 2);
            leadLine = words.slice(0, splitAt).join(' ');
            ribbonLine = words.slice(splitAt).join(' ');
          } else {
            leadLine = contextSpec.brandName?.trim() || 'Introducing';
            ribbonLine = customRaw;
          }
        }

        const introText =
          contextSpec.brandName?.trim() && contextSpec.brandName.trim() !== 'MODULA'
            ? `Hello, This Is ${contextSpec.brandName.trim()}`
            : 'Hello, This Is Me';

        return {
          elements: [
            {
              id: 'cov-port-intro',
              x: 112,
              y: 104,
              w: 560,
              h: 64,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Intro · Tagline',
              fillType: 'none',
              weightScore: 1.0,
              fontWeightOverride: 'normal',
              editedFields: ['title'],
              content: {
                title: introText,
                displayBand: 'minimal-tag',
              },
            },
            {
              id: 'cov-port-lead',
              x: 112,
              y: 336,
              w: 780,
              h: 128,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'H1 · Lead Line',
              fillType: 'none',
              weightScore: 2.6,
              fontWeightOverride: 'normal',
              editedFields: ['title'],
              content: {
                title: leadLine,
                displayBand: 'lead',
              },
            },
            {
              id: 'cov-port-ribbon',
              x: 84,
              y: 472,
              w: 968,
              h: 168,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'Focal · Ribbon H1',
              fillType: 'accentSoft',
              cornerRadiusOverride: 28,
              weightScore: 3.6,
              fontWeightOverride: 'bold',
              editedFields: ['title'],
              content: {
                title: ribbonLine,
                displayBand: 'ribbon',
              },
            },
            {
              id: 'cov-port-portrait',
              x: 836,
              y: 104,
              w: 980,
              h: 976,
              tier: 'hero',
              role: 'media-placeholder',
              hierarchyTag: 'Focal · Portrait Cutout',
              fillType: 'none',
              weightScore: 3.4,
              editedFields: ['eyebrow', 'mediaLabel'],
              content: {
                eyebrow: 'PORTRAIT CUTOUT',
                mediaLabel: 'Drop Transparent PNG Cutout',
                mediaRatio: '1:1',
                mediaStyle: 'portrait-cutout',
              },
            },
            {
              id: 'cov-port-footer',
              x: 112,
              y: 904,
              w: 680,
              h: 64,
              tier: 'micro',
              role: 'header',
              hierarchyTag: 'Meta · Topics',
              fillType: 'none',
              weightScore: 1.0,
              fontWeightOverride: 'normal',
              fontStyleOverride: 'italic',
              editedFields: ['title'],
              content: {
                title: 'Personal  •  Lifestyle  •  Everyday Me',
                displayBand: 'minimal-tag',
              },
            },
          ],
          variantLabel: 'Cover · Editorial Portrait Ribbon',
          splitTrace: 'COV-PORTRAIT-RIBBON',
        };
      }

      if (topo === 'asymmetric-split') {
        const leftW = snap8((innerW - g) * ratio);
        const rightW = innerW - g - leftW;
        return {
          elements: [
            {
              id: 'cover-title',
              x: m,
              y: m,
              w: leftW,
              h: innerH,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'Focal · H1 Cover',
              fillType: 'none',
              weightScore: 3.2,
              content: copy,
            },
            buildFocalVisualElement(
              'cover-visual',
              m + leftW + g,
              m,
              rightW,
              innerH,
              focalPreference,
              seed,
              'Cover Visual Anchor'
            ),
          ],
          variantLabel: `Cover · Asymmetric Split · ${propLabel}`,
          splitTrace: `COV-SPLIT-${proportionSystem}`,
        };
      }

      if (topo === 'panoramic-band') {
        const topH = snap8((innerH - g) * (focalPreference === 'typography' ? 0.42 : 0.56));
        const botH = innerH - g - topH;
        const metaW = snap8((innerW - g) * 0.32);
        const titleW = innerW - g - metaW;
        return {
          elements: [
            buildFocalVisualElement(
              'cover-band-visual',
              m,
              m,
              innerW,
              topH,
              focalPreference,
              seed,
              'Panoramic Cover Frame'
            ),
            {
              id: 'cover-band-title',
              x: m,
              y: m + topH + g,
              w: titleW,
              h: botH,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'H1 · Cover Title',
              fillType: 'surface',
              weightScore: 3.0,
              content: { eyebrow: copy.eyebrow, title: copy.title, subtitle: copy.subtitle },
            },
            {
              id: 'cover-band-meta',
              x: m + titleW + g,
              y: m + topH + g,
              w: metaW,
              h: botH,
              tier: 'secondary',
              role: 'text-card',
              hierarchyTag: 'Meta · Edition',
              fillType: 'accent',
              weightScore: 2.0,
              content: { eyebrow: 'PRESENTATION BRIEF', title: '2026 Edition', body: copy.author },
            },
          ],
          variantLabel: `Cover · Panoramic Visual Band`,
          splitTrace: `COV-BAND-${proportionSystem}`,
        };
      }

      if (topo === 'editorial-poster') {
        const metaH = 152;
        const mainH = innerH - metaH - g;
        const colW = snap8((innerW - g * 2) / 3);
        return {
          elements: [
            {
              id: 'cov-post-hero',
              x: m,
              y: m,
              w: innerW,
              h: mainH,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'Focal · Swiss Poster H1',
              fillType: 'surface',
              weightScore: 3.4,
              content: copy,
            },
            {
              id: 'cov-post-m1',
              x: m,
              y: m + mainH + g,
              w: colW,
              h: metaH,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Edition · Year',
              fillType: 'accent',
              weightScore: 1.5,
              content: { metricValue: '2026', metricLabel: 'Strategic Edition' },
            },
            {
              id: 'cov-post-m2',
              x: m + colW + g,
              y: m + mainH + g,
              w: colW,
              h: metaH,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Format · Ratio',
              fillType: 'surfaceAlt',
              weightScore: 1.2,
              content: { metricValue: '16:9', metricLabel: 'Executive Widescreen' },
            },
            {
              id: 'cov-post-m3',
              x: m + (colW + g) * 2,
              y: m + mainH + g,
              w: innerW - (colW + g) * 2,
              h: metaH,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Author · Group',
              fillType: 'surface',
              weightScore: 1.2,
              content: { metricValue: contextSpec.brandName || 'MODULA', metricLabel: copy.author },
            },
          ],
          variantLabel: `Cover · Swiss Typographic Poster`,
          splitTrace: `COV-POSTER`,
        };
      }

      if (topo === 'gallery-frame') {
        const leftW = snap8((innerW - g) * 0.44);
        const rightW = innerW - g - leftW;
        return {
          elements: [
            buildFocalVisualElement(
              'cov-gal-visual',
              m,
              m,
              leftW,
              innerH,
              focalPreference,
              seed,
              'Gallery Cover Visual'
            ),
            {
              id: 'cov-gal-copy',
              x: m + leftW + g,
              y: m,
              w: rightW,
              h: innerH,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'Focal · Editorial Title',
              fillType: 'surface',
              weightScore: 3.1,
              content: copy,
            },
          ],
          variantLabel: `Cover · Left Gallery Visual Split`,
          splitTrace: `COV-GALLERY`,
        };
      }

      // accent-monograph
      const accentW = snap8((innerW - g) * INV_PHI);
      const sideW = innerW - g - accentW;
      const topSideH = snap8((innerH - g) * 0.65);
      return {
        elements: [
          {
            id: 'cover-accent-hero',
            x: m,
            y: m,
            w: accentW,
            h: innerH,
            tier: 'hero',
            role: 'hero-text',
            hierarchyTag: 'Focal · Accent Cover',
            fillType: 'accent',
            weightScore: 3.4,
            content: copy,
          },
          buildFocalVisualElement(
            'cover-side-visual',
            m + accentW + g,
            m,
            sideW,
            topSideH,
            focalPreference,
            seed,
            'Featured Visual'
          ),
          {
            id: 'cover-side-kpi',
            x: m + accentW + g,
            y: m + topSideH + g,
            w: sideW,
            h: innerH - topSideH - g,
            tier: 'secondary',
            role: 'micro-stat',
            hierarchyTag: 'Highlight · KPI',
            fillType: 'surface',
            weightScore: 1.5,
            content: {
              metricValue: KPI_METRICS[0].value,
              metricLabel: KPI_METRICS[0].label,
              metricDelta: KPI_METRICS[0].delta,
            },
          },
        ],
        variantLabel: `Cover · Bold Accent Monograph`,
        splitTrace: `COV-MONO`,
      };
    }

    // ----------------------------------------------------------------
    // 6. MAIN CONTENT (5 Distinct Content Topologies · 2–4 Points)
    // ----------------------------------------------------------------
    case 'content': {
      const pointCount = Math.max(2, Math.min(4, contextSpec.itemCount));
      const topo = pickTopology<Exclude<ContentTopology, 'auto'>>(
        contextSpec.contentTopology,
        ['editorial-split', 'multi-column', 'media-kpi-narrative', 'thesis-evidence', 'sidebar-highlights'],
        rng
      );
      const title = resolveHeadline(
        contextSpec.customTitle,
        'Operational Excellence Through Structured Systems'
      );
      const headerH = 136;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      if (topo === 'editorial-split') {
        const leftW = snap8((innerW - g) * ratio);
        const rightW = innerW - g - leftW;
        const rows = Math.min(3, pointCount);
        const cardH = snap8((bodyH - g * (rows - 1)) / rows);
        return {
          elements: [
            {
              id: 'content-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · H1',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'STRATEGIC INSIGHTS', title },
            },
            ...CONTENT_CARDS.slice(0, rows).map((card, i) => ({
              id: `content-card-${i}`,
              x: m,
              y: bodyY + i * (cardH + g),
              w: leftW,
              h: i === rows - 1 ? bodyH - (cardH + g) * (rows - 1) : cardH,
              tier: 'secondary' as const,
              role: 'text-card' as const,
              hierarchyTag: `H2 · Point 0${i + 1}`,
              fillType: (i % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: 1.9,
              content: card,
            })),
            buildFocalVisualElement(
              'content-focal',
              m + leftW + g,
              bodyY,
              rightW,
              bodyH,
              focalPreference,
              seed,
              'Editorial Feature Visual'
            ),
          ],
          variantLabel: `Content · Editorial Split (${rows} Points) · ${propLabel}`,
          splitTrace: `CON-SPLIT-N${rows}-${proportionSystem}`,
        };
      }

      if (topo === 'multi-column') {
        const colW = snap8((innerW - g * (pointCount - 1)) / pointCount);
        return {
          elements: [
            {
              id: 'content-mc-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · H1',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: `${pointCount} CORE PILLARS`, title },
            },
            ...CONTENT_CARDS.slice(0, pointCount).map((card, idx) => ({
              id: `content-col-${idx}`,
              x: m + idx * (colW + g),
              y: bodyY,
              w: idx === pointCount - 1 ? innerW - (colW + g) * (pointCount - 1) : colW,
              h: bodyH,
              tier: (idx === 0 ? 'hero' : 'secondary') as 'hero' | 'secondary',
              role: 'text-card' as const,
              hierarchyTag: idx === 0 ? 'Focal · Pillar 01' : `H2 · Pillar 0${idx + 1}`,
              fillType: (idx === 0 ? 'accent' : idx % 2 === 1 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: idx === 0 ? 2.8 : 1.7,
              content: card,
            })),
          ],
          variantLabel: `Content · ${pointCount}-Column Insights Grid`,
          splitTrace: `CON-COLS-N${pointCount}`,
        };
      }

      if (topo === 'thesis-evidence') {
        const topH = snap8((bodyH - g) * 0.44);
        const botH = bodyH - g - topH;
        const colW = snap8((innerW - g * (pointCount - 1)) / pointCount);
        return {
          elements: [
            {
              id: 'con-te-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Thesis',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: 'KEY THESIS & EVIDENCE', title },
            },
            {
              id: 'con-te-thesis',
              x: m,
              y: bodyY,
              w: innerW,
              h: topH,
              tier: 'hero',
              role: 'text-card',
              hierarchyTag: 'Focal · Core Thesis',
              fillType: 'accent',
              weightScore: 3.1,
              content: CONTENT_CARDS[0],
            },
            ...CONTENT_CARDS.slice(1, 1 + pointCount).map((card, idx) => ({
              id: `con-te-ev-${idx}`,
              x: m + idx * (colW + g),
              y: bodyY + topH + g,
              w: idx === pointCount - 1 ? innerW - (colW + g) * (pointCount - 1) : colW,
              h: botH,
              tier: 'secondary' as const,
              role: 'text-card' as const,
              hierarchyTag: `Evidence · 0${idx + 1}`,
              fillType: (idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: 1.6,
              content: card,
            })),
          ],
          variantLabel: `Content · Top Thesis + ${pointCount} Evidence Columns`,
          splitTrace: `CON-THESIS-N${pointCount}`,
        };
      }

      if (topo === 'sidebar-highlights') {
        const sideW = snap8((innerW - g) * 0.34);
        const mainW = innerW - g - sideW;
        const rows = Math.min(4, pointCount);
        const cardH = snap8((innerH - g * (rows - 1)) / rows);
        return {
          elements: [
            {
              id: 'con-sh-side',
              x: m,
              y: m,
              w: sideW,
              h: innerH,
              tier: 'hero',
              role: 'header',
              hierarchyTag: 'Focal · Summary Pillar',
              fillType: 'accent',
              weightScore: 3.1,
              content: {
                eyebrow: 'EXECUTIVE BRIEF',
                title,
                subtitle: 'Structured narrative pillars linking system governance to measurable delivery speed.',
              },
            },
            ...CONTENT_CARDS.slice(0, rows).map((card, idx) => ({
              id: `con-sh-row-${idx}`,
              x: m + sideW + g,
              y: m + idx * (cardH + g),
              w: mainW,
              h: idx === rows - 1 ? innerH - (cardH + g) * (rows - 1) : cardH,
              tier: 'secondary' as const,
              role: 'text-card' as const,
              hierarchyTag: `Insight · 0${idx + 1}`,
              fillType: (idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: 1.6,
              content: card,
            })),
          ],
          variantLabel: `Content · Left Sidebar + ${rows} Stacked Highlights`,
          splitTrace: `CON-SIDE-N${rows}`,
        };
      }

      // media-kpi-narrative
      const leftW = snap8((innerW - g) * 0.46);
      const rightW = innerW - g - leftW;
      const topH = snap8((bodyH - g) * 0.62);
      const botH = bodyH - g - topH;
      const kpiW = snap8((rightW - g) / 2);
      return {
        elements: [
          {
            id: 'content-v2-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · H1',
            fillType: 'none',
            weightScore: 2.0,
            content: { eyebrow: 'PRODUCT IMPACT', title },
          },
          buildFocalVisualElement(
            'content-v2-visual',
            m,
            bodyY,
            leftW,
            bodyH,
            focalPreference,
            seed,
            'Case Study Visual'
          ),
          {
            id: 'content-v2-narrative',
            x: m + leftW + g,
            y: bodyY,
            w: rightW,
            h: topH,
            tier: 'secondary',
            role: 'text-card',
            hierarchyTag: 'H2 · Key Thesis',
            fillType: 'surface',
            weightScore: 2.3,
            content: CONTENT_CARDS[2],
          },
          {
            id: 'content-v2-kpi1',
            x: m + leftW + g,
            y: bodyY + topH + g,
            w: kpiW,
            h: botH,
            tier: 'micro',
            role: 'micro-stat',
            hierarchyTag: 'KPI · Accent',
            fillType: 'accent',
            weightScore: 1.7,
            content: {
              metricValue: KPI_METRICS[2].value,
              metricLabel: KPI_METRICS[2].label,
              metricDelta: KPI_METRICS[2].delta,
            },
          },
          {
            id: 'content-v2-kpi2',
            x: m + leftW + g + kpiW + g,
            y: bodyY + topH + g,
            w: rightW - kpiW - g,
            h: botH,
            tier: 'micro',
            role: 'micro-stat',
            hierarchyTag: 'KPI · Support',
            fillType: 'surfaceAlt',
            weightScore: 1.3,
            content: {
              metricValue: KPI_METRICS[3].value,
              metricLabel: KPI_METRICS[3].label,
              metricDelta: KPI_METRICS[3].delta,
            },
          },
        ],
        variantLabel: `Content · Media + Narrative & KPI Pair`,
        splitTrace: `CON-MEDIA-KPI`,
      };
    }

    // ----------------------------------------------------------------
    // 7. SECTION DIVIDER (5 Distinct Chapter Topologies)
    // ----------------------------------------------------------------
    case 'divider': {
      const base = DIVIDER_SETS[Math.abs(seed) % DIVIDER_SETS.length];
      const chapterNum = contextSpec.chapterNumber.trim() || base.stepIndex;
      const div = {
        ...base,
        stepIndex: chapterNum,
        title: resolveHeadline(contextSpec.customTitle, base.title),
      };
      const topo = pickTopology<Exclude<DividerTopology, 'auto'>>(
        contextSpec.dividerTopology,
        ['contrast-block', 'minimal-center', 'golden-band', 'vertical-index', 'framed-chapter'],
        rng
      );

      if (topo === 'contrast-block') {
        const leftW = snap8((innerW - g) * 0.34);
        const rightW = innerW - g - leftW;
        return {
          elements: [
            {
              id: 'div-num',
              x: m,
              y: m,
              w: leftW,
              h: innerH,
              tier: 'hero',
              role: 'divider-numeral',
              hierarchyTag: 'Focal · Chapter',
              fillType: 'accent',
              weightScore: 3.3,
              content: { stepIndex: div.stepIndex, eyebrow: div.eyebrow },
            },
            {
              id: 'div-title',
              x: m + leftW + g,
              y: m,
              w: rightW,
              h: innerH,
              tier: 'secondary',
              role: 'hero-text',
              hierarchyTag: 'H1 · Transition',
              fillType: 'surface',
              weightScore: 2.5,
              content: { eyebrow: 'CHAPTER TRANSITION', title: div.title, subtitle: div.subtitle },
            },
          ],
          variantLabel: `Divider · Contrast Chapter Block (${chapterNum})`,
          splitTrace: `DIV-BLOCK-${chapterNum}`,
        };
      }

      if (topo === 'minimal-center') {
        return {
          elements: [
            {
              id: 'div-center',
              x: m + snap8(innerW * 0.12),
              y: m + snap8(innerH * 0.16),
              w: snap8(innerW * 0.76),
              h: snap8(innerH * 0.68),
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'Focal · Minimal Divider',
              fillType: 'none',
              align: 'center',
              weightScore: 3.0,
              content: {
                eyebrow: `${div.eyebrow} · PART ${div.stepIndex}`,
                title: div.title,
                subtitle: div.subtitle,
              },
            },
          ],
          variantLabel: `Divider · Minimalist Typographic Center`,
          splitTrace: `DIV-MIN-${chapterNum}`,
        };
      }

      if (topo === 'vertical-index') {
        const rightW = snap8((innerW - g) * 0.3);
        const leftW = innerW - g - rightW;
        return {
          elements: [
            {
              id: 'div-vi-title',
              x: m,
              y: m,
              w: leftW,
              h: innerH,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'Focal · Chapter Title',
              fillType: 'surface',
              weightScore: 3.0,
              content: { eyebrow: div.eyebrow, title: div.title, subtitle: div.subtitle },
            },
            {
              id: 'div-vi-num',
              x: m + leftW + g,
              y: m,
              w: rightW,
              h: innerH,
              tier: 'secondary',
              role: 'divider-numeral',
              hierarchyTag: 'Index · Numeral',
              fillType: 'accent',
              weightScore: 2.9,
              content: { stepIndex: div.stepIndex, eyebrow: 'SECTION' },
            },
          ],
          variantLabel: `Divider · Right Chapter Index (${chapterNum})`,
          splitTrace: `DIV-VIND-${chapterNum}`,
        };
      }

      if (topo === 'framed-chapter') {
        const topH = snap8((innerH - g) * 0.64);
        const botH = innerH - g - topH;
        const numW = snap8((innerW - g) * 0.28);
        return {
          elements: [
            {
              id: 'div-fc-hero',
              x: m,
              y: m,
              w: innerW,
              h: topH,
              tier: 'hero',
              role: 'hero-text',
              hierarchyTag: 'Focal · Chapter H1',
              fillType: 'surface',
              weightScore: 3.2,
              content: { eyebrow: div.eyebrow, title: div.title, subtitle: div.subtitle },
            },
            {
              id: 'div-fc-num',
              x: m,
              y: m + topH + g,
              w: numW,
              h: botH,
              tier: 'secondary',
              role: 'divider-numeral',
              hierarchyTag: 'Numeral · Accent',
              fillType: 'accent',
              weightScore: 2.3,
              content: { stepIndex: div.stepIndex, eyebrow: 'CHAPTER' },
            },
            buildFocalVisualElement(
              'div-fc-vis',
              m + numW + g,
              m + topH + g,
              innerW - numW - g,
              botH,
              focalPreference,
              seed,
              'Section Atmospheric Strip'
            ),
          ],
          variantLabel: `Divider · Framed Chapter + Visual Strip`,
          splitTrace: `DIV-FRAME-${chapterNum}`,
        };
      }

      // golden-band
      const topH = snap8((innerH - g) * (1 - INV_PHI));
      return {
        elements: [
          {
            id: 'div-top-band',
            x: m,
            y: m,
            w: innerW,
            h: topH,
            tier: 'secondary',
            role: 'divider-numeral',
            hierarchyTag: 'Chapter · Numeral',
            fillType: 'surfaceAlt',
            weightScore: 2.0,
            content: { stepIndex: div.stepIndex, eyebrow: div.eyebrow },
          },
          {
            id: 'div-bot-band',
            x: m,
            y: m + topH + g,
            w: innerW,
            h: innerH - topH - g,
            tier: 'hero',
            role: 'hero-text',
            hierarchyTag: 'Focal · Chapter H1',
            fillType: 'accent',
            weightScore: 3.2,
            content: { eyebrow: 'NEXT CHAPTER', title: div.title, subtitle: div.subtitle },
          },
        ],
        variantLabel: `Divider · Golden Band Transition`,
        splitTrace: `DIV-GOLD-${chapterNum}`,
      };
    }

    // ----------------------------------------------------------------
    // 8. QUOTE / HIGHLIGHT CALLOUT (5 Distinct Statement Topologies)
    // ----------------------------------------------------------------
    case 'quote': {
      const base = QUOTE_SETS[Math.abs(seed) % QUOTE_SETS.length];
      const q = { ...base, title: resolveHeadline(contextSpec.customTitle, base.title) };
      const topo = pickTopology<Exclude<QuoteTopology, 'auto'>>(
        contextSpec.quoteTopology,
        ['monolith', 'visual-split', 'metric-spotlight', 'contrast-band', 'pullquote-context'],
        rng
      );

      if (topo === 'monolith') {
        return {
          elements: [
            {
              id: 'quote-hero',
              x: m,
              y: m,
              w: innerW,
              h: innerH,
              tier: 'hero',
              role: 'quote-block',
              hierarchyTag: 'Focal · Statement',
              fillType: 'surface',
              weightScore: 3.3,
              content: q,
            },
          ],
          variantLabel: `Quote · Monolith Statement Frame`,
          splitTrace: `QUO-MONO`,
        };
      }

      if (topo === 'visual-split') {
        const leftW = snap8((innerW - g) * (1 - ratio));
        const rightW = innerW - g - leftW;
        return {
          elements: [
            buildFocalVisualElement(
              'quote-visual',
              m,
              m,
              leftW,
              innerH,
              focalPreference,
              seed,
              'Speaker Portrait / Editorial Visual'
            ),
            {
              id: 'quote-split',
              x: m + leftW + g,
              y: m,
              w: rightW,
              h: innerH,
              tier: 'hero',
              role: 'quote-block',
              hierarchyTag: 'Focal · Quote',
              fillType: 'accent',
              weightScore: 3.2,
              content: q,
            },
          ],
          variantLabel: `Quote · Visual + Contrast Statement Split`,
          splitTrace: `QUO-VSPLIT-${proportionSystem}`,
        };
      }

      if (topo === 'contrast-band') {
        const topH = snap8((innerH - g) * 0.72);
        const botH = innerH - g - topH;
        const halfW = snap8((innerW - g) / 2);
        return {
          elements: [
            {
              id: 'quo-cb-main',
              x: m,
              y: m,
              w: innerW,
              h: topH,
              tier: 'hero',
              role: 'quote-block',
              hierarchyTag: 'Focal · Accent Statement',
              fillType: 'accent',
              weightScore: 3.4,
              content: q,
            },
            {
              id: 'quo-cb-p1',
              x: m,
              y: m + topH + g,
              w: halfW,
              h: botH,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Proof · Stat 01',
              fillType: 'surface',
              weightScore: 1.4,
              content: { metricValue: KPI_METRICS[0].value, metricLabel: KPI_METRICS[0].label },
            },
            {
              id: 'quo-cb-p2',
              x: m + halfW + g,
              y: m + topH + g,
              w: innerW - halfW - g,
              h: botH,
              tier: 'micro',
              role: 'micro-stat',
              hierarchyTag: 'Proof · Stat 02',
              fillType: 'surfaceAlt',
              weightScore: 1.4,
              content: { metricValue: KPI_METRICS[1].value, metricLabel: KPI_METRICS[1].label },
            },
          ],
          variantLabel: `Quote · Contrast Band + Dual Proof Strip`,
          splitTrace: `QUO-BAND`,
        };
      }

      if (topo === 'pullquote-context') {
        const leftW = snap8((innerW - g) * 0.64);
        const rightW = innerW - g - leftW;
        const halfH = snap8((innerH - g) / 2);
        return {
          elements: [
            {
              id: 'quo-pc-main',
              x: m,
              y: m,
              w: leftW,
              h: innerH,
              tier: 'hero',
              role: 'quote-block',
              hierarchyTag: 'Focal · Editorial Quote',
              fillType: 'surface',
              weightScore: 3.2,
              content: q,
            },
            {
              id: 'quo-pc-c1',
              x: m + leftW + g,
              y: m,
              w: rightW,
              h: halfH,
              tier: 'secondary',
              role: 'text-card',
              hierarchyTag: 'Context · Background',
              fillType: 'surfaceAlt',
              weightScore: 1.8,
              content: CONTENT_CARDS[0],
            },
            {
              id: 'quo-pc-c2',
              x: m + leftW + g,
              y: m + halfH + g,
              w: rightW,
              h: innerH - halfH - g,
              tier: 'secondary',
              role: 'metric-kpi',
              hierarchyTag: 'Impact · Metric',
              fillType: 'accent',
              weightScore: 2.1,
              content: {
                eyebrow: 'VERIFIED OUTCOME',
                metricValue: KPI_METRICS[5].value,
                metricLabel: KPI_METRICS[5].label,
                metricDelta: KPI_METRICS[5].delta,
              },
            },
          ],
          variantLabel: `Quote · Editorial Pullquote + Context Stack`,
          splitTrace: `QUO-CONTEXT`,
        };
      }

      // metric-spotlight
      const leftW = snap8((innerW - g) * 0.44);
      const rightW = innerW - g - leftW;
      return {
        elements: [
          {
            id: 'quote-kpi-spotlight',
            x: m,
            y: m,
            w: leftW,
            h: innerH,
            tier: 'hero',
            role: 'metric-kpi',
            hierarchyTag: 'Focal · Hero Stat',
            fillType: 'accent',
            weightScore: 3.4,
            content: {
              eyebrow: 'HEADLINE BENCHMARK',
              metricValue: KPI_METRICS[0].value,
              metricLabel: KPI_METRICS[0].label,
              metricDelta: KPI_METRICS[0].delta,
            },
          },
          {
            id: 'quote-companion',
            x: m + leftW + g,
            y: m,
            w: rightW,
            h: innerH,
            tier: 'secondary',
            role: 'quote-block',
            hierarchyTag: 'Statement · Proof',
            fillType: 'surface',
            weightScore: 2.6,
            content: q,
          },
        ],
        variantLabel: `Quote · Hero Metric + Statement Spotlight`,
        splitTrace: `QUO-METRIC`,
      };
    }

    // ----------------------------------------------------------------
    // 9. CLOSING STATEMENT (4 Distinct Closing Topologies · 2–4 Takeaways)
    // ----------------------------------------------------------------
    case 'closing':
    default: {
      const tkCount = Math.max(2, Math.min(4, contextSpec.itemCount));
      const takeaways = CLOSING_CONTENT.takeaways.slice(0, tkCount);
      const title = resolveHeadline(contextSpec.customTitle, CLOSING_CONTENT.title);
      const topo = pickTopology<Exclude<ClosingTopology, 'auto'>>(
        contextSpec.closingTopology,
        ['cta-takeaways', 'centered-summary', 'visual-contact', 'action-grid'],
        rng
      );

      if (topo === 'cta-takeaways') {
        const leftW = snap8((innerW - g) * ratio);
        const rightW = innerW - g - leftW;
        const cardH = snap8((innerH - g * (tkCount - 1)) / tkCount);
        return {
          elements: [
            {
              id: 'close-cta',
              x: m,
              y: m,
              w: leftW,
              h: innerH,
              tier: 'hero',
              role: 'cta-block',
              hierarchyTag: 'Focal · Closing CTA',
              fillType: 'accent',
              weightScore: 3.3,
              content: {
                eyebrow: CLOSING_CONTENT.eyebrow,
                title,
                subtitle: CLOSING_CONTENT.subtitle,
                ctaPrimary: CLOSING_CONTENT.ctaPrimary,
                ctaSecondary: CLOSING_CONTENT.ctaSecondary,
              },
            },
            ...takeaways.map((tk, i) => ({
              id: `close-tk-${i}`,
              x: m + leftW + g,
              y: m + i * (cardH + g),
              w: rightW,
              h: i === tkCount - 1 ? innerH - (cardH + g) * (tkCount - 1) : cardH,
              tier: 'secondary' as const,
              role: 'timeline-step' as const,
              hierarchyTag: `Takeaway · 0${i + 1}`,
              fillType: (i % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: 1.5,
              content: { stepIndex: `0${i + 1}`, title: `Key Takeaway ${i + 1}`, body: tk },
            })),
          ],
          variantLabel: `Closing · CTA Split + ${tkCount} Takeaways`,
          splitTrace: `CLS-SPLIT-N${tkCount}`,
        };
      }

      if (topo === 'centered-summary') {
        const topH = snap8((innerH - g) * 0.56);
        const botH = innerH - g - topH;
        const colW = snap8((innerW - g * (tkCount - 1)) / tkCount);
        return {
          elements: [
            {
              id: 'close-v1-cta',
              x: m,
              y: m,
              w: innerW,
              h: topH,
              tier: 'hero',
              role: 'cta-block',
              hierarchyTag: 'Focal · Thank You',
              fillType: 'surface',
              align: 'center',
              weightScore: 3.2,
              content: {
                eyebrow: CLOSING_CONTENT.eyebrow,
                title,
                subtitle: CLOSING_CONTENT.subtitle,
                ctaPrimary: CLOSING_CONTENT.ctaPrimary,
                ctaSecondary: CLOSING_CONTENT.ctaSecondary,
              },
            },
            ...takeaways.map((tk, i) => ({
              id: `close-v1-tk-${i}`,
              x: m + i * (colW + g),
              y: m + topH + g,
              w: i === tkCount - 1 ? innerW - (colW + g) * (tkCount - 1) : colW,
              h: botH,
              tier: 'secondary' as const,
              role: 'timeline-step' as const,
              hierarchyTag: `Point · 0${i + 1}`,
              fillType: (i === 0 ? 'accent' : 'surfaceAlt') as ElementFillType,
              weightScore: i === 0 ? 2.2 : 1.5,
              content: { stepIndex: `0${i + 1}`, title: `Summary 0${i + 1}`, body: tk },
            })),
          ],
          variantLabel: `Closing · Centered CTA + ${tkCount} Takeaways`,
          splitTrace: `CLS-CENTER-N${tkCount}`,
        };
      }

      if (topo === 'action-grid') {
        const topH = snap8((innerH - g) * 0.58);
        const botH = innerH - g - topH;
        const leftW = snap8((innerW - g) * 0.62);
        const rightW = innerW - g - leftW;
        const halfW = snap8((innerW - g) / 2);
        return {
          elements: [
            {
              id: 'cls-ag-cta',
              x: m,
              y: m,
              w: leftW,
              h: topH,
              tier: 'hero',
              role: 'cta-block',
              hierarchyTag: 'Focal · Next Steps',
              fillType: 'accent',
              weightScore: 3.2,
              content: {
                eyebrow: CLOSING_CONTENT.eyebrow,
                title,
                subtitle: CLOSING_CONTENT.subtitle,
                ctaPrimary: CLOSING_CONTENT.ctaPrimary,
              },
            },
            {
              id: 'cls-ag-contact',
              x: m + leftW + g,
              y: m,
              w: rightW,
              h: topH,
              tier: 'secondary',
              role: 'text-card',
              hierarchyTag: 'Contact · Direct',
              fillType: 'surface',
              weightScore: 2.0,
              content: {
                eyebrow: 'DIRECT CONTACT',
                title: CLOSING_CONTENT.ctaSecondary,
                body: 'Reach out for design system workshops, pitch deck reviews, or enterprise onboarding.',
              },
            },
            {
              id: 'cls-ag-t1',
              x: m,
              y: m + topH + g,
              w: halfW,
              h: botH,
              tier: 'secondary',
              role: 'timeline-step',
              hierarchyTag: 'Takeaway · 01',
              fillType: 'surfaceAlt',
              weightScore: 1.5,
              content: { stepIndex: '01', title: 'Immediate Action', body: takeaways[0] },
            },
            {
              id: 'cls-ag-t2',
              x: m + halfW + g,
              y: m + topH + g,
              w: innerW - halfW - g,
              h: botH,
              tier: 'secondary',
              role: 'timeline-step',
              hierarchyTag: 'Takeaway · 02',
              fillType: 'surface',
              weightScore: 1.5,
              content: { stepIndex: '02', title: 'Long-Term Value', body: takeaways[1] || takeaways[0] },
            },
          ],
          variantLabel: `Closing · Action & Contact Grid`,
          splitTrace: `CLS-ACTION`,
        };
      }

      // visual-contact
      const leftW = snap8((innerW - g) * (1 - ratio));
      const rightW = innerW - g - leftW;
      return {
        elements: [
          buildFocalVisualElement(
            'close-v2-visual',
            m,
            m,
            leftW,
            innerH,
            focalPreference,
            seed,
            'Brand Closing Visual'
          ),
          {
            id: 'close-v2-cta',
            x: m + leftW + g,
            y: m,
            w: rightW,
            h: innerH,
            tier: 'hero',
            role: 'cta-block',
            hierarchyTag: 'Focal · Contact CTA',
            fillType: 'surface',
            weightScore: 3.1,
            content: {
              eyebrow: CLOSING_CONTENT.eyebrow,
              title,
              subtitle: CLOSING_CONTENT.subtitle,
              ctaPrimary: CLOSING_CONTENT.ctaPrimary,
              ctaSecondary: CLOSING_CONTENT.ctaSecondary,
            },
          },
        ],
        variantLabel: `Closing · Visual Anchor + Contact CTA`,
        splitTrace: `CLS-VIS-${proportionSystem}`,
      };
    }
  }
}
