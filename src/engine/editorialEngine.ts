import {
  ElementFillType,
  FocalPreference,
  GenerationParams,
  LayoutElement,
} from '../types/layout';
import {
  AGENDA_SETS,
  buildIllustrationPrimitives,
  CHART_DATASETS,
  CLOSING_CONTENT,
  COMPARISON_PAIR,
  CONTENT_CARDS,
  COVER_SETS,
  DIVIDER_SETS,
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
 * Standard Editorial Grid Engine covering:
 * - All 9 Presentation Archetypes (each with 3 distinct mathematical variants)
 * - Landing Page Hero / Header (3 distinct architectural variants)
 * - Brand Guidelines Sheet (3 distinct modular sheet variants)
 */
export function generateEditorialLayout(
  params: GenerationParams,
  seed: number
): { elements: LayoutElement[]; variantLabel: string; splitTrace: string } {
  const rng = createRng(seed);
  const { canvasMode, archetype, proportionSystem, focalPreference, dna } = params;
  const m = dna.margin;
  const g = dna.gutter;
  const innerW = CANVAS_W - m * 2;
  const innerH = CANVAS_H - m * 2;
  const ratio = getPrimarySplitRatio(proportionSystem);
  const propLabel = getProportionLabel(proportionSystem);
  const variant = Math.floor(rng() * 3); // 0, 1, or 2

  // ------------------------------------------------------------------
  // NON-PRESENTATION MODE 1: LANDING PAGE HERO / HEADER
  // ------------------------------------------------------------------
  if (canvasMode === 'landing') {
    const elements: LayoutElement[] = [];
    if (variant === 0) {
      // Left-heavy split (ratio) hero copy + Right mockup + Bottom 3-column proof bar
      const proofH = 144;
      const topH = innerH - proofH - g;
      const leftW = snap8((innerW - g) * ratio);
      const rightW = innerW - g - leftW;

      elements.push({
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
          title: LANDING_HERO_CONTENT.title,
          subtitle: LANDING_HERO_CONTENT.subtitle,
          ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
          ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
        },
      });

      elements.push({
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
      });

      const statW = snap8((innerW - g * 2) / 3);
      LANDING_HERO_CONTENT.proofStats.forEach((st, idx) => {
        elements.push({
          id: `land-proof-${idx}`,
          x: m + idx * (statW + g),
          y: m + topH + g,
          w: idx === 2 ? innerW - (statW + g) * 2 : statW,
          h: proofH,
          tier: 'micro',
          role: 'micro-stat',
          hierarchyTag: 'Proof · Stat',
          fillType: idx === 0 ? 'surfaceAlt' : 'surface',
          weightScore: 1.0,
          content: {
            metricValue: st.value,
            metricLabel: st.label,
          },
        });
      });

      return {
        elements,
        variantLabel: `Hero Split + Proof Strip · ${propLabel}`,
        splitTrace: `LAND-V0-${proportionSystem}`,
      };
    }

    if (variant === 1) {
      // Mirrored Right-Text / Left-Visual editorial hero with accent KPI overlay zone
      const visualW = snap8((innerW - g) * (1 - ratio + 0.12));
      const copyW = innerW - g - visualW;
      const kpiH = 176;
      const visualH = innerH - kpiH - g;

      elements.push({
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
      });

      const subW = snap8((visualW - g) / 2);
      elements.push(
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
        }
      );

      elements.push({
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
          title: LANDING_HERO_CONTENT.title,
          subtitle: LANDING_HERO_CONTENT.subtitle,
          ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
          ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
        },
      });

      return {
        elements,
        variantLabel: `Mirrored Showcase Hero · ${propLabel}`,
        splitTrace: `LAND-V1-${proportionSystem}`,
      };
    }

    // Variant 2: Centered editorial thesis on top + wide panoramic product canvas below
    const topH = snap8(innerH * 0.44);
    const bottomH = innerH - topH - g;
    elements.push({
      id: 'land-center-copy',
      x: m + snap8(innerW * 0.1),
      y: m,
      w: snap8(innerW * 0.8),
      h: topH,
      tier: 'hero',
      role: 'hero-text',
      hierarchyTag: 'Focal · Centered H1',
      fillType: 'none',
      align: 'center',
      weightScore: 3.1,
      content: {
        eyebrow: LANDING_HERO_CONTENT.eyebrow,
        title: LANDING_HERO_CONTENT.title,
        subtitle: LANDING_HERO_CONTENT.subtitle,
        ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
        ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
      },
    });
    elements.push({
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
    });

    return {
      elements,
      variantLabel: `Editorial Center Stack Hero · ${propLabel}`,
      splitTrace: `LAND-V2-${proportionSystem}`,
    };
  }

  // ------------------------------------------------------------------
  // NON-PRESENTATION MODE 2: BRAND GUIDELINES SHEET
  // ------------------------------------------------------------------
  if (canvasMode === 'brand') {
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
      content: {
        eyebrow: 'BRAND GUIDELINES SHEET · 1920×1080',
        title: 'Identity Architecture, Color & Type System',
      },
    };

    if (variant === 0) {
      // Golden / Proportion 2x2 Quadrant Sheet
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
              brandName: 'MODULA',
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
            content: {
              eyebrow: '03 · COLOR PALETTE TOKENS',
              title: dna.palette.name,
              swatches,
            },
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
        variantLabel: `Brand Sheet 2×2 Matrix · ${propLabel}`,
        splitTrace: `BRAND-V0-${proportionSystem}`,
      };
    }

    if (variant === 1) {
      // Left tall Logo + Swatches column, Right Typography + Grid stack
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
              brandName: 'MODULA',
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
            content: {
              eyebrow: '03 · VERIFIED CONTRAST SWATCHES',
              title: dna.palette.name,
              swatches,
            },
          },
        ],
        variantLabel: `Brand Architectural Sheet · ${propLabel}`,
        splitTrace: `BRAND-V1-${proportionSystem}`,
      };
    }

    // Variant 2: 3-column Swiss brand board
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
            brandName: 'MODULA',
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
          content: {
            eyebrow: '02 · TYPOGRAPHY',
            title: dna.headingFont,
            subtitle: `Body: ${dna.bodyFont} (${dna.typeScale}×)`,
          },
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
          content: {
            eyebrow: '04 · PALETTE SWATCHES',
            title: dna.palette.name,
            swatches,
          },
        },
      ],
      variantLabel: `Brand 3-Column Monograph · ${propLabel}`,
      splitTrace: `BRAND-V2-${proportionSystem}`,
    };
  }

  // ------------------------------------------------------------------
  // PRESENTATION MODE — ALL 9 ARCHETYPES
  // ------------------------------------------------------------------
  switch (archetype) {
    case 'cover': {
      const copy = COVER_SETS[Math.abs(seed) % COVER_SETS.length];
      if (variant === 0) {
        // Proportion split: Left Editorial Title + Right Full-Height Visual Focal Zone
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
          variantLabel: `Asymmetric Cover Split · ${propLabel}`,
          splitTrace: `COV-V0-${proportionSystem}`,
        };
      }
      if (variant === 1) {
        // Top panoramic visual band + Bottom typographic cover band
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
              content: {
                eyebrow: copy.eyebrow,
                title: copy.title,
                subtitle: copy.subtitle,
              },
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
              content: {
                eyebrow: 'PRESENTATION BRIEF',
                title: '2026 Edition',
                body: copy.author,
              },
            },
          ],
          variantLabel: `Panoramic Cover Band · ${propLabel}`,
          splitTrace: `COV-V1-${proportionSystem}`,
        };
      }
      // Variant 2: High-impact Accent Anchor Card on Left + Visual + Subtitle stack on Right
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
        variantLabel: `Bold Accent Monograph Cover · ${propLabel}`,
        splitTrace: `COV-V2-${proportionSystem}`,
      };
    }

    case 'agenda': {
      const ag = AGENDA_SETS[0];
      if (variant === 0) {
        // Left header pillar + Right 2x3 structured numbered modules
        const leftW = snap8((innerW - g) * 0.34);
        const rightW = innerW - g - leftW;
        const cellW = snap8((rightW - g) / 2);
        const cellH = snap8((innerH - g * 2) / 3);
        const elements: LayoutElement[] = [
          {
            id: 'agenda-left-title',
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
              eyebrow: ag.eyebrow,
              title: ag.title,
              subtitle: 'Structured narrative sequence designed for executive decision-making.',
            },
          },
        ];
        ag.items.forEach((item, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          elements.push({
            id: `agenda-mod-${i}`,
            x: m + leftW + g + col * (cellW + g),
            y: m + row * (cellH + g),
            w: col === 1 ? rightW - cellW - g : cellW,
            h: row === 2 ? innerH - (cellH + g) * 2 : cellH,
            tier: 'secondary',
            role: 'timeline-step',
            hierarchyTag: `Chapter · ${item.number}`,
            fillType: i % 3 === 0 ? 'surfaceAlt' : 'surface',
            weightScore: 1.4,
            content: {
              stepIndex: item.number,
              title: item.title,
              body: item.detail,
            },
          });
        });
        return {
          elements,
          variantLabel: `Pillar + 6-Module Agenda · ${propLabel}`,
          splitTrace: `AG-V0-${proportionSystem}`,
        };
      }
      if (variant === 1) {
        // Top header + 3-column chapter grid (top 3 + bottom 3)
        const headerH = 144;
        const bodyY = m + headerH + g;
        const bodyH = innerH - headerH - g;
        const colW = snap8((innerW - g * 2) / 3);
        const rowH = snap8((bodyH - g) / 2);
        const elements: LayoutElement[] = [
          {
            id: 'agenda-top-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · H1',
            fillType: 'none',
            weightScore: 2.2,
            content: { eyebrow: ag.eyebrow, title: ag.title },
          },
        ];
        ag.items.forEach((item, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          elements.push({
            id: `agenda-card-${i}`,
            x: m + col * (colW + g),
            y: bodyY + row * (rowH + g),
            w: col === 2 ? innerW - (colW + g) * 2 : colW,
            h: row === 1 ? bodyH - rowH - g : rowH,
            tier: i === 0 ? 'hero' : 'secondary',
            role: 'timeline-step',
            hierarchyTag: `Section · ${item.number}`,
            fillType: i === 0 ? 'accent' : 'surface',
            weightScore: i === 0 ? 2.4 : 1.5,
            content: { stepIndex: item.number, title: item.title, body: item.detail },
          });
        });
        return {
          elements,
          variantLabel: `3×2 Modular Agenda Grid · ${propLabel}`,
          splitTrace: `AG-V1-${proportionSystem}`,
        };
      }
      // Variant 2: Split visual on left + structured directory list on right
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
            content: {
              eyebrow: ag.eyebrow,
              title: ag.title,
              agendaItems: ag.items,
            },
          },
        ],
        variantLabel: `Editorial Directory Split · ${propLabel}`,
        splitTrace: `AG-V2-${proportionSystem}`,
      };
    }

    case 'content': {
      const headerH = 144;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      if (variant === 0) {
        // Classic Editorial Split: Narrative stack + Focal Media/Visual
        const leftW = snap8((innerW - g) * ratio);
        const rightW = innerW - g - leftW;
        const cardH = snap8((bodyH - g) / 2);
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
              content: {
                eyebrow: 'STRATEGIC INSIGHTS',
                title: 'Operational Excellence Through Structured Systems',
              },
            },
            {
              id: 'content-card-1',
              x: m,
              y: bodyY,
              w: leftW,
              h: cardH,
              tier: 'secondary',
              role: 'text-card',
              hierarchyTag: 'H2 · Narrative',
              fillType: 'surface',
              weightScore: 2.0,
              content: CONTENT_CARDS[0],
            },
            {
              id: 'content-card-2',
              x: m,
              y: bodyY + cardH + g,
              w: leftW,
              h: bodyH - cardH - g,
              tier: 'secondary',
              role: 'text-card',
              hierarchyTag: 'H2 · Proof',
              fillType: 'surfaceAlt',
              weightScore: 1.9,
              content: CONTENT_CARDS[1],
            },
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
          variantLabel: `Editorial Split + Visual · ${propLabel}`,
          splitTrace: `CON-V0-${proportionSystem}`,
        };
      }

      if (variant === 1) {
        // 3-Column Insights Architecture
        const colW = snap8((innerW - g * 2) / 3);
        const cols: LayoutElement[] = [
          {
            id: 'content-3col-header',
            x: m,
            y: m,
            w: innerW,
            h: headerH,
            tier: 'header',
            role: 'header',
            hierarchyTag: 'Header · H1',
            fillType: 'none',
            weightScore: 2.0,
            content: {
              eyebrow: 'THREE CORE PILLARS',
              title: 'How Modular Architecture Accelerates Delivery',
            },
          },
        ];
        [0, 1, 2].forEach((idx) => {
          cols.push({
            id: `content-col-${idx}`,
            x: m + idx * (colW + g),
            y: bodyY,
            w: idx === 2 ? innerW - (colW + g) * 2 : colW,
            h: bodyH,
            tier: idx === 0 ? 'hero' : 'secondary',
            role: 'text-card',
            hierarchyTag: idx === 0 ? 'Focal · Pillar 01' : `H2 · Pillar 0${idx + 1}`,
            fillType: idx === 0 ? 'accent' : idx === 1 ? 'surface' : 'surfaceAlt',
            weightScore: idx === 0 ? 2.8 : 1.8,
            content: CONTENT_CARDS[idx],
          });
        });
        return {
          elements: cols,
          variantLabel: `3-Column Editorial Insights · ${propLabel}`,
          splitTrace: `CON-V1-${proportionSystem}`,
        };
      }

      // Variant 2: Left dominant visual + Right narrative & KPI duo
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
            content: {
              eyebrow: 'PRODUCT IMPACT',
              title: 'Connecting Design Rigor to Measurable Outcomes',
            },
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
        variantLabel: `Media + Narrative & KPI Pair · ${propLabel}`,
        splitTrace: `CON-V2-${proportionSystem}`,
      };
    }

    case 'infographic': {
      const headerH = 136;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;
      const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];

      if (variant === 0) {
        // Top 3 KPI cards + Bottom wide Bar Chart & Progress Gauge
        const kpiH = 208;
        const chartH = bodyH - kpiH - g;
        const kpiW = snap8((innerW - g * 2) / 3);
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
              content: {
                eyebrow: 'EXECUTIVE TELEMETRY',
                title: 'Quarterly Growth & Regional Conversion',
              },
            },
            ...[0, 1, 2].map((i) => ({
              id: `info-kpi-${i}`,
              x: m + i * (kpiW + g),
              y: bodyY,
              w: i === 2 ? innerW - (kpiW + g) * 2 : kpiW,
              h: kpiH,
              tier: 'secondary' as const,
              role: 'metric-kpi' as const,
              hierarchyTag: `KPI · 0${i + 1}`,
              fillType: (i === 0 ? 'accent' : 'surface') as ElementFillType,
              weightScore: i === 0 ? 2.4 : 1.6,
              content: {
                eyebrow: 'VERIFIED METRIC',
                metricValue: KPI_METRICS[i].value,
                metricLabel: KPI_METRICS[i].label,
                metricDelta: KPI_METRICS[i].delta,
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
          variantLabel: `KPI Strip + Bar Chart Dashboard · ${propLabel}`,
          splitTrace: `INF-V0-${proportionSystem}`,
        };
      }

      if (variant === 1) {
        // Left Hero Chart + Right 2x2 KPI Matrix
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
              hierarchyTag: 'Header · H1',
              fillType: 'none',
              weightScore: 2.0,
              content: {
                eyebrow: 'DATA VISUALIZATION',
                title: 'Benchmark Velocity Across Active Segments',
              },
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
          variantLabel: `Split Chart + 2×2 Metric Matrix · ${propLabel}`,
          splitTrace: `INF-V1-${proportionSystem}`,
        };
      }

      // Variant 2: 4-Column Metric & Process Scorecard
      const colW = snap8((innerW - g * 3) / 4);
      const topH = snap8((bodyH - g) * 0.44);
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
            hierarchyTag: 'Header · H1',
            fillType: 'none',
            weightScore: 2.0,
            content: {
              eyebrow: 'OPERATIONAL SCORECARD',
              title: 'Four-Quarter KPI Overview & Distribution',
            },
          },
          ...[0, 1, 2, 3].map((i) => ({
            id: `info-v2-stat-${i}`,
            x: m + i * (colW + g),
            y: bodyY,
            w: i === 3 ? innerW - (colW + g) * 3 : colW,
            h: topH,
            tier: 'secondary' as const,
            role: 'metric-kpi' as const,
            hierarchyTag: `KPI · 0${i + 1}`,
            fillType: (i === 1 ? 'accent' : 'surface') as ElementFillType,
            weightScore: i === 1 ? 2.3 : 1.5,
            content: {
              eyebrow: 'BENCHMARK',
              metricValue: KPI_METRICS[i].value,
              metricLabel: KPI_METRICS[i].label,
              metricDelta: KPI_METRICS[i].delta,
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
        variantLabel: `4-Metric Ribbon + Wide Bar Chart · ${propLabel}`,
        splitTrace: `INF-V2-${proportionSystem}`,
      };
    }

    case 'divider': {
      const div = DIVIDER_SETS[Math.abs(seed) % DIVIDER_SETS.length];
      if (variant === 0) {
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
          variantLabel: `Contrast Chapter Block Divider · ${propLabel}`,
          splitTrace: `DIV-V0-${proportionSystem}`,
        };
      }
      if (variant === 1) {
        // Minimalist editorial centered chapter divider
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
          variantLabel: `Minimalist Typographic Divider · ${propLabel}`,
          splitTrace: `DIV-V1-${proportionSystem}`,
        };
      }
      // Variant 2: Golden horizontal band divider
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
        variantLabel: `Golden Band Section Divider · ${propLabel}`,
        splitTrace: `DIV-V2-${proportionSystem}`,
      };
    }

    case 'comparison': {
      const headerH = 144;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      if (variant === 0) {
        const halfW = snap8((innerW - g) / 2);
        return {
          elements: [
            {
              id: 'cmp-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · H1',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: COMPARISON_PAIR.eyebrow, title: COMPARISON_PAIR.title },
            },
            {
              id: 'cmp-left',
              x: m,
              y: bodyY,
              w: halfW,
              h: bodyH,
              tier: 'secondary',
              role: 'comparison-col',
              hierarchyTag: 'Option A · Baseline',
              fillType: 'surface',
              weightScore: 2.2,
              content: COMPARISON_PAIR.left,
            },
            {
              id: 'cmp-right',
              x: m + halfW + g,
              y: bodyY,
              w: innerW - halfW - g,
              h: bodyH,
              tier: 'hero',
              role: 'comparison-col',
              hierarchyTag: 'Focal · Recommended',
              fillType: 'accent',
              weightScore: 3.1,
              content: COMPARISON_PAIR.right,
            },
          ],
          variantLabel: `50/50 Balanced Comparison Matrix · ${propLabel}`,
          splitTrace: `CMP-V0-${proportionSystem}`,
        };
      }

      if (variant === 1) {
        // Asymmetric comparison + bottom verdict KPI bar
        const verdictH = 152;
        const colsH = bodyH - verdictH - g;
        const leftW = snap8((innerW - g) * (1 - ratio));
        const rightW = innerW - g - leftW;
        return {
          elements: [
            {
              id: 'cmp-v1-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · H1',
              fillType: 'none',
              weightScore: 2.0,
              content: { eyebrow: COMPARISON_PAIR.eyebrow, title: COMPARISON_PAIR.title },
            },
            {
              id: 'cmp-v1-left',
              x: m,
              y: bodyY,
              w: leftW,
              h: colsH,
              tier: 'secondary',
              role: 'comparison-col',
              hierarchyTag: 'Before · Legacy',
              fillType: 'surfaceAlt',
              weightScore: 1.9,
              content: COMPARISON_PAIR.left,
            },
            {
              id: 'cmp-v1-right',
              x: m + leftW + g,
              y: bodyY,
              w: rightW,
              h: colsH,
              tier: 'hero',
              role: 'comparison-col',
              hierarchyTag: 'Focal · After',
              fillType: 'surface',
              weightScore: 3.0,
              content: COMPARISON_PAIR.right,
            },
            {
              id: 'cmp-v1-verdict',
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
                metricValue: '4.2× Faster',
                metricLabel: 'Verified Production Velocity Gain with Algorithmic Grids',
                metricDelta: 'Zero Overflow Errors',
              },
            },
          ],
          variantLabel: `Asymmetric Before/After + Verdict · ${propLabel}`,
          splitTrace: `CMP-V1-${proportionSystem}`,
        };
      }

      // Variant 2: Left Context Sidebar + Dual Comparison Columns
      const sideW = snap8((innerW - g * 2) * 0.28);
      const colW = snap8((innerW - sideW - g * 2) / 2);
      return {
        elements: [
          {
            id: 'cmp-v2-side',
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
              eyebrow: COMPARISON_PAIR.eyebrow,
              title: COMPARISON_PAIR.title,
              subtitle: 'Evaluating structural speed, precision, and brand fidelity.',
            },
          },
          {
            id: 'cmp-v2-a',
            x: m + sideW + g,
            y: m,
            w: colW,
            h: innerH,
            tier: 'secondary',
            role: 'comparison-col',
            hierarchyTag: 'Option A',
            fillType: 'surface',
            weightScore: 2.2,
            content: COMPARISON_PAIR.left,
          },
          {
            id: 'cmp-v2-b',
            x: m + sideW + g + colW + g,
            y: m,
            w: innerW - sideW - colW - g * 2,
            h: innerH,
            tier: 'hero',
            role: 'comparison-col',
            hierarchyTag: 'Focal · Option B',
            fillType: 'accent',
            weightScore: 3.1,
            content: COMPARISON_PAIR.right,
          },
        ],
        variantLabel: `Sidebar + Dual Matrix Split · ${propLabel}`,
        splitTrace: `CMP-V2-${proportionSystem}`,
      };
    }

    case 'timeline': {
      const headerH = 144;
      const bodyY = m + headerH + g;
      const bodyH = innerH - headerH - g;

      if (variant === 0) {
        // 4 Horizontal Milestone Columns
        const colW = snap8((innerW - g * 3) / 4);
        return {
          elements: [
            {
              id: 'tl-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · Roadmap',
              fillType: 'none',
              weightScore: 2.0,
              content: {
                eyebrow: 'EXECUTION TIMELINE',
                title: 'Four-Phase Strategic Delivery Roadmap',
              },
            },
            ...TIMELINE_STEPS.map((st, idx) => ({
              id: `tl-step-${idx}`,
              x: m + idx * (colW + g),
              y: bodyY,
              w: idx === 3 ? innerW - (colW + g) * 3 : colW,
              h: bodyH,
              tier: (idx === 3 ? 'hero' : 'secondary') as 'hero' | 'secondary',
              role: 'timeline-step' as const,
              hierarchyTag: `Phase · ${st.stepIndex}`,
              fillType: (idx === 3 ? 'accent' : idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: idx === 3 ? 2.8 : 1.7,
              content: st,
            })),
          ],
          variantLabel: `4-Column Horizontal Roadmap · ${propLabel}`,
          splitTrace: `TL-V0-${proportionSystem}`,
        };
      }

      if (variant === 1) {
        // Stepped Ascending Diagonal Milestones
        const colW = snap8((innerW - g * 3) / 4);
        const stepOffset = 56;
        return {
          elements: [
            {
              id: 'tl-v1-header',
              x: m,
              y: m,
              w: innerW,
              h: headerH,
              tier: 'header',
              role: 'header',
              hierarchyTag: 'Header · H1',
              fillType: 'none',
              weightScore: 2.0,
              content: {
                eyebrow: 'STEPPED PROGRESSION',
                title: 'Escalating Capability Milestones Across 2026',
              },
            },
            ...TIMELINE_STEPS.map((st, idx) => {
              const offset = (3 - idx) * stepOffset;
              return {
                id: `tl-stepped-${idx}`,
                x: m + idx * (colW + g),
                y: bodyY + offset,
                w: idx === 3 ? innerW - (colW + g) * 3 : colW,
                h: bodyH - offset,
                tier: (idx === 3 ? 'hero' : 'secondary') as 'hero' | 'secondary',
                role: 'timeline-step' as const,
                hierarchyTag: `Milestone · ${st.stepIndex}`,
                fillType: (idx === 3 ? 'accent' : 'surface') as ElementFillType,
                weightScore: 1.5 + idx * 0.4,
                content: st,
              };
            }),
          ],
          variantLabel: `Stepped Ascending Timeline · ${propLabel}`,
          splitTrace: `TL-V1-${proportionSystem}`,
        };
      }

      // Variant 2: Left Header Pillar + 2x2 Chronological Grid
      const leftW = snap8((innerW - g) * 0.34);
      const rightW = innerW - g - leftW;
      const cellW = snap8((rightW - g) / 2);
      const cellH = snap8((innerH - g) / 2);
      return {
        elements: [
          {
            id: 'tl-v2-pillar',
            x: m,
            y: m,
            w: leftW,
            h: innerH,
            tier: 'hero',
            role: 'header',
            hierarchyTag: 'Focal · Roadmap',
            fillType: 'accent',
            weightScore: 3.1,
            content: {
              eyebrow: '2026 MILESTONES',
              title: 'Quarterly Execution Plan',
              subtitle: 'Clear ownership, measurable gates, and disciplined pacing.',
            },
          },
          ...TIMELINE_STEPS.map((st, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            return {
              id: `tl-v2-card-${idx}`,
              x: m + leftW + g + col * (cellW + g),
              y: m + row * (cellH + g),
              w: col === 1 ? rightW - cellW - g : cellW,
              h: row === 1 ? innerH - cellH - g : cellH,
              tier: 'secondary' as const,
              role: 'timeline-step' as const,
              hierarchyTag: `Q${idx + 1} · Step`,
              fillType: (idx % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: 1.7,
              content: st,
            };
          }),
        ],
        variantLabel: `Sidebar + 2×2 Milestone Grid · ${propLabel}`,
        splitTrace: `TL-V2-${proportionSystem}`,
      };
    }

    case 'quote': {
      const q = QUOTE_SETS[Math.abs(seed) % QUOTE_SETS.length];
      if (variant === 0) {
        // Statement-driven full editorial quote frame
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
          variantLabel: `Monolith Statement Quote · ${propLabel}`,
          splitTrace: `QUO-V0-${proportionSystem}`,
        };
      }
      if (variant === 1) {
        // Split Visual / Portrait + Editorial Quote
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
          variantLabel: `Visual + Contrast Quote Split · ${propLabel}`,
          splitTrace: `QUO-V1-${proportionSystem}`,
        };
      }
      // Variant 2: Hero Metric Spotlight + Supporting Quote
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
        variantLabel: `Hero Metric + Quote Spotlight · ${propLabel}`,
        splitTrace: `QUO-V2-${proportionSystem}`,
      };
    }

    case 'closing':
    default: {
      if (variant === 0) {
        // Left Closing CTA Hero + Right 3 Stacked Takeaways
        const leftW = snap8((innerW - g) * ratio);
        const rightW = innerW - g - leftW;
        const cardH = snap8((innerH - g * 2) / 3);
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
                title: CLOSING_CONTENT.title,
                subtitle: CLOSING_CONTENT.subtitle,
                ctaPrimary: CLOSING_CONTENT.ctaPrimary,
                ctaSecondary: CLOSING_CONTENT.ctaSecondary,
              },
            },
            ...CLOSING_CONTENT.takeaways.map((tk, i) => ({
              id: `close-tk-${i}`,
              x: m + leftW + g,
              y: m + i * (cardH + g),
              w: rightW,
              h: i === 2 ? innerH - (cardH + g) * 2 : cardH,
              tier: 'secondary' as const,
              role: 'timeline-step' as const,
              hierarchyTag: `Takeaway · 0${i + 1}`,
              fillType: (i % 2 === 0 ? 'surface' : 'surfaceAlt') as ElementFillType,
              weightScore: 1.5,
              content: {
                stepIndex: `0${i + 1}`,
                title: `Key Takeaway ${i + 1}`,
                body: tk,
              },
            })),
          ],
          variantLabel: `CTA Split + Takeaways Stack · ${propLabel}`,
          splitTrace: `CLS-V0-${proportionSystem}`,
        };
      }

      if (variant === 1) {
        // Top Centered Closing Statement + Bottom 3-Column Takeaways
        const topH = snap8((innerH - g) * 0.56);
        const botH = innerH - g - topH;
        const colW = snap8((innerW - g * 2) / 3);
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
                title: CLOSING_CONTENT.title,
                subtitle: CLOSING_CONTENT.subtitle,
                ctaPrimary: CLOSING_CONTENT.ctaPrimary,
                ctaSecondary: CLOSING_CONTENT.ctaSecondary,
              },
            },
            ...CLOSING_CONTENT.takeaways.map((tk, i) => ({
              id: `close-v1-tk-${i}`,
              x: m + i * (colW + g),
              y: m + topH + g,
              w: i === 2 ? innerW - (colW + g) * 2 : colW,
              h: botH,
              tier: 'secondary' as const,
              role: 'timeline-step' as const,
              hierarchyTag: `Point · 0${i + 1}`,
              fillType: (i === 0 ? 'accent' : 'surfaceAlt') as ElementFillType,
              weightScore: i === 0 ? 2.2 : 1.5,
              content: { stepIndex: `0${i + 1}`, title: `Summary 0${i + 1}`, body: tk },
            })),
          ],
          variantLabel: `Centered Closing + 3 Takeaways · ${propLabel}`,
          splitTrace: `CLS-V1-${proportionSystem}`,
        };
      }

      // Variant 2: Visual Showcase + Contact / Next Steps Card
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
              title: CLOSING_CONTENT.title,
              subtitle: CLOSING_CONTENT.subtitle,
              ctaPrimary: CLOSING_CONTENT.ctaPrimary,
              ctaSecondary: CLOSING_CONTENT.ctaSecondary,
            },
          },
        ],
        variantLabel: `Visual Anchor + Closing CTA · ${propLabel}`,
        splitTrace: `CLS-V2-${proportionSystem}`,
      };
    }
  }
}
