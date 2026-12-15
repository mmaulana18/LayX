import {
  ElementFillType,
  ElementRole,
  ElementTier,
  GenerationParams,
  LayoutElement,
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
import { CANVAS_H, CANVAS_W, createRng, PHI, snap8 } from './mathUtils';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  isHero?: boolean;
}

const HARMONIC_RATIOS = [
  0.5,
  0.4,
  0.6,
  1 / (1 + 1.5),
  1.5 / (1 + 1.5),
  1 / PHI,
  1 - 1 / PHI,
  1 / 3,
  2 / 3,
];
const MIN_ASPECT = 1 / 3.5;
const MAX_ASPECT = 3.5;
const MIN_BOX_DIM = 128;

function aspectValid(w: number, h: number): boolean {
  if (w < MIN_BOX_DIM || h < MIN_BOX_DIM) return false;
  const ratio = w / h;
  return ratio >= MIN_ASPECT && ratio <= MAX_ASPECT;
}

function trySplitRect(
  rect: Rect,
  axis: 'v' | 'h',
  ratio: number,
  gutter: number
): [Rect, Rect] | null {
  if (axis === 'v') {
    const availW = rect.w - gutter;
    if (availW < MIN_BOX_DIM * 2) return null;
    const w1 = snap8(availW * ratio);
    const w2 = availW - w1;
    if (!aspectValid(w1, rect.h) || !aspectValid(w2, rect.h)) return null;
    return [
      { x: rect.x, y: rect.y, w: w1, h: rect.h },
      { x: rect.x + w1 + gutter, y: rect.y, w: w2, h: rect.h },
    ];
  } else {
    const availH = rect.h - gutter;
    if (availH < MIN_BOX_DIM * 2) return null;
    const h1 = snap8(availH * ratio);
    const h2 = availH - h1;
    if (!aspectValid(rect.w, h1) || !aspectValid(rect.w, h2)) return null;
    return [
      { x: rect.x, y: rect.y, w: rect.w, h: h1 },
      { x: rect.x, y: rect.y + h1 + gutter, w: rect.w, h: h2 },
    ];
  }
}

/** Sorts rectangles in natural top-to-bottom, left-to-right visual reading order */
function sortReadingOrder(rects: Rect[]): Rect[] {
  return [...rects].sort((a, b) => {
    const rowDiff = Math.round(a.y / 120) - Math.round(b.y / 120);
    if (rowDiff !== 0) return rowDiff;
    return a.x - b.x;
  });
}

/**
 * Strict-Context Parametric Bento Box Engine (Box Count N = 2 to 12):
 * Guarantees every generated Bento box belongs strictly to the selected
 * Canvas Mode and Slide Archetype (e.g. Timeline Bento = 100% chronological milestones,
 * Infographic Bento = 100% data visualizations, Comparison Bento = 100% A/B comparison).
 */
export function generateBentoLayout(
  params: GenerationParams,
  seed: number
): { elements: LayoutElement[]; variantLabel: string; splitTrace: string } {
  const rng = createRng(seed);
  const { dna, bentoCount, bentoHeader, focalPreference, canvasMode, archetype } = params;
  const N = Math.max(2, Math.min(12, Math.round(bentoCount)));
  const margin = dna.margin;
  const gutter = dna.gutter;

  const elements: LayoutElement[] = [];
  let gridX = margin;
  let gridY = margin;
  let gridW = CANVAS_W - margin * 2;
  let gridH = CANVAS_H - margin * 2;

  const traceParts: string[] = [`N${N}`, `H:${bentoHeader}`, `A:${canvasMode}-${archetype}`];

  // Step 1: Header Reservation
  if (bentoHeader === 'top') {
    const headerH = snap8(Math.min(184, Math.max(132, gridH * 0.17)));
    elements.push(
      buildHeaderElement('bento-header', gridX, gridY, gridW, headerH, params, 'top', seed)
    );
    gridY += headerH + gutter;
    gridH -= headerH + gutter;
  } else if (bentoHeader === 'left') {
    const headerW = snap8(Math.min(504, Math.max(384, gridW * 0.285)));
    elements.push(
      buildHeaderElement('bento-header', gridX, gridY, headerW, gridH, params, 'left', seed)
    );
    gridX += headerW + gutter;
    gridW -= headerW + gutter;
  }

  // Step 2: Focal / Hero Box Allocation (25%–40% of remaining grid area)
  const heroRects: Rect[] = [];
  const remainingPool: Rect[] = [];
  const fullGrid: Rect = { x: gridX, y: gridY, w: gridW, h: gridH };

  if (N === 2) {
    const axis: 'v' | 'h' = rng() > 0.3 ? 'v' : 'h';
    const ratio = [1 / PHI, 1 - 1 / PHI, 0.6, 0.4, 0.5][Math.floor(rng() * 5)];
    const pair = trySplitRect(fullGrid, axis, ratio, gutter) || trySplitRect(fullGrid, 'v', 0.5, gutter)!;
    const heroFirst = rng() > 0.5;
    pair[heroFirst ? 0 : 1].isHero = true;
    heroRects.push(pair[heroFirst ? 0 : 1]);
    remainingPool.push(pair[heroFirst ? 1 : 0]);
    traceParts.push(`S2:${axis}:${Math.round(ratio * 100)}`);
  } else {
    const placementMode = Math.floor(rng() * 4);
    traceParts.push(`P${placementMode}`);

    if (placementMode === 0 || placementMode === 1) {
      const heroWShare = 0.34 + rng() * 0.08;
      const ratio = placementMode === 0 ? heroWShare : 1 - heroWShare;
      const split = trySplitRect(fullGrid, 'v', ratio, gutter);
      if (split) {
        const heroSide = placementMode === 0 ? split[0] : split[1];
        const otherSide = placementMode === 0 ? split[1] : split[0];
        if (N >= 6 && rng() > 0.35) {
          const heroHShare = 0.64 + rng() * 0.12;
          const vSplit = trySplitRect(heroSide, 'h', rng() > 0.5 ? heroHShare : 1 - heroHShare, gutter);
          if (vSplit) {
            const big = vSplit[0].h >= vSplit[1].h ? vSplit[0] : vSplit[1];
            const small = vSplit[0].h >= vSplit[1].h ? vSplit[1] : vSplit[0];
            big.isHero = true;
            heroRects.push(big);
            remainingPool.push(small, otherSide);
          } else {
            heroSide.isHero = true;
            heroRects.push(heroSide);
            remainingPool.push(otherSide);
          }
        } else {
          heroSide.isHero = true;
          heroRects.push(heroSide);
          remainingPool.push(otherSide);
        }
      } else {
        remainingPool.push(fullGrid);
      }
    } else {
      const bandRatio = 0.54 + rng() * 0.1;
      const heroOnTop = placementMode === 2 || rng() > 0.45;
      const hSplit = trySplitRect(fullGrid, 'h', heroOnTop ? bandRatio : 1 - bandRatio, gutter);
      if (hSplit) {
        const heroBand = heroOnTop ? hSplit[0] : hSplit[1];
        const otherBand = heroOnTop ? hSplit[1] : hSplit[0];
        const heroWShare = 0.5 + rng() * 0.14;
        const heroOnLeft = placementMode === 2;
        const vSplit = trySplitRect(heroBand, 'v', heroOnLeft ? heroWShare : 1 - heroWShare, gutter);
        if (vSplit) {
          const heroBox = heroOnLeft ? vSplit[0] : vSplit[1];
          const sideBox = heroOnLeft ? vSplit[1] : vSplit[0];
          heroBox.isHero = true;
          heroRects.push(heroBox);
          remainingPool.push(sideBox, otherBand);
        } else {
          heroBand.isHero = true;
          heroRects.push(heroBand);
          remainingPool.push(otherBand);
        }
      } else {
        remainingPool.push(fullGrid);
      }
    }
  }

  // Step 3 & 4: Recursive BSP with Aspect Ratio Guard
  let guard = 0;
  while (heroRects.length + remainingPool.length < N && guard < 80) {
    guard++;
    remainingPool.sort((a, b) => {
      const scoreA = a.w * a.h * (1 + Math.abs(Math.log(a.w / a.h)) * 0.4);
      const scoreB = b.w * b.h * (1 + Math.abs(Math.log(b.w / b.h)) * 0.4);
      return scoreB - scoreA;
    });

    let splitDone = false;
    for (let i = 0; i < remainingPool.length; i++) {
      const candidate = remainingPool[i];
      const preferVertical =
        candidate.w / candidate.h > 1.25
          ? true
          : candidate.h / candidate.w > 1.25
          ? false
          : rng() > 0.5;
      const axes: ('v' | 'h')[] = preferVertical ? ['v', 'h'] : ['h', 'v'];
      const ratioOrder = [...HARMONIC_RATIOS].sort(() => rng() - 0.5);
      ratioOrder.push(0.5);

      for (const axis of axes) {
        for (const r of ratioOrder) {
          const result = trySplitRect(candidate, axis, r, gutter);
          if (result) {
            remainingPool.splice(i, 1, result[0], result[1]);
            traceParts.push(`${axis}${Math.round(r * 10)}`);
            splitDone = true;
            break;
          }
        }
        if (splitDone) break;
      }
      if (splitDone) break;
    }

    if (!splitDone && heroRects.length > 0) {
      const hBox = heroRects[0];
      const axis: 'v' | 'h' = hBox.w >= hBox.h ? 'v' : 'h';
      const result = trySplitRect(hBox, axis, 0.5, gutter);
      if (result) {
        result[0].isHero = true;
        heroRects.splice(0, 1, result[0]);
        remainingPool.push(result[1]);
        traceParts.push(`H${axis}`);
      } else {
        break;
      }
    }
  }

  const allBoxes = [...heroRects, ...remainingPool];
  const gridTotalArea = gridW * gridH;

  // Reading-order numbering for chronological / sequential contexts (Timeline, Agenda)
  const isSequentialContext =
    canvasMode === 'presentation' && (archetype === 'timeline' || archetype === 'agenda');

  const orderedBoxes = isSequentialContext
    ? sortReadingOrder(allBoxes)
    : [...allBoxes].sort((a, b) => {
        if (a.isHero && !b.isHero) return -1;
        if (!a.isHero && b.isHero) return 1;
        return b.w * b.h - a.w * a.h;
      });

  // Identify largest box index as Hero in sequential order
  let biggestIdx = 0;
  orderedBoxes.forEach((b, i) => {
    if (b.w * b.h > orderedBoxes[biggestIdx].w * orderedBoxes[biggestIdx].h) {
      biggestIdx = i;
    }
  });

  const heroTargetCount = N >= 8 ? 2 : 1;
  const secondaryTargetCount = Math.max(1, Math.round((N - heroTargetCount) * 0.55));

  let leftWeight = 0;
  let rightWeight = 0;
  let accentAssigned = false;

  orderedBoxes.forEach((rect, idx) => {
    const areaPct = (rect.w * rect.h) / gridTotalArea;
    let tier: ElementTier;
    if (isSequentialContext) {
      tier = idx === biggestIdx ? 'hero' : areaPct >= 0.1 ? 'secondary' : 'micro';
    } else if (idx < heroTargetCount) {
      tier = 'hero';
    } else if (idx < heroTargetCount + secondaryTargetCount && areaPct >= 0.085) {
      tier = 'secondary';
    } else {
      tier = 'micro';
    }

    const cx = rect.x + rect.w / 2;
    const isLeft = cx < CANVAS_W / 2;

    let fillType: ElementFillType = 'surface';
    if (isSequentialContext) {
      if (idx === orderedBoxes.length - 1 || (idx === biggestIdx && !accentAssigned)) {
        fillType = 'accent';
        accentAssigned = true;
      } else {
        fillType = idx % 2 === 0 ? 'surface' : 'surfaceAlt';
      }
    } else if (tier === 'hero' && idx === 0) {
      if (focalPreference === 'media' && archetype !== 'infographic' && archetype !== 'comparison') {
        fillType = 'media';
      } else if (focalPreference === 'typography' && rng() > 0.45) {
        fillType = 'accent';
        accentAssigned = true;
      } else {
        fillType = 'surface';
      }
    } else if (!accentAssigned && (tier === 'secondary' || tier === 'micro')) {
      const lighterSide = leftWeight <= rightWeight ? isLeft : !isLeft;
      if (lighterSide || idx === orderedBoxes.length - 1) {
        fillType = 'accent';
        accentAssigned = true;
      } else {
        fillType = idx % 2 === 0 ? 'surfaceAlt' : 'surface';
      }
    } else if (idx % 3 === 1) {
      fillType = 'surfaceAlt';
    } else if (tier === 'micro' && rng() > 0.65) {
      fillType = 'accentSoft';
    } else {
      fillType = 'surface';
    }

    const weightScore = tier === 'hero' ? 3.2 : tier === 'secondary' ? 1.8 : 1.0;
    const effectiveWeight = weightScore * (fillType === 'accent' ? 1.8 : 1);
    if (isLeft) leftWeight += effectiveWeight;
    else rightWeight += effectiveWeight;

    elements.push(
      populateStrictContextBentoBox({
        id: `bento-box-${idx + 1}`,
        rect,
        index: idx,
        total: orderedBoxes.length,
        tier,
        fillType,
        weightScore,
        params,
        seed: seed + idx * 37,
      })
    );
  });

  const contextTag =
    canvasMode === 'landing'
      ? 'Landing Hero'
      : canvasMode === 'brand'
      ? 'Brand System'
      : archetype.charAt(0).toUpperCase() + archetype.slice(1);

  return {
    elements,
    variantLabel: `${contextTag} Bento · ${allBoxes.length} Contextual Boxes`,
    splitTrace: traceParts.join('-'),
  };
}

function buildHeaderElement(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  params: GenerationParams,
  placement: 'top' | 'left',
  seed: number
): LayoutElement {
  const { canvasMode, archetype, contextSpec } = params;
  const custom = contextSpec.customTitle.trim();

  if (canvasMode === 'landing') {
    return {
      id,
      x,
      y,
      w,
      h,
      tier: 'header',
      role: 'header',
      hierarchyTag: 'Header · H1',
      fillType: 'none',
      weightScore: 2.2,
      content: {
        eyebrow: LANDING_HERO_CONTENT.eyebrow,
        title: custom || LANDING_HERO_CONTENT.title,
        subtitle: placement === 'left' ? LANDING_HERO_CONTENT.subtitle : undefined,
      },
    };
  }
  if (canvasMode === 'brand') {
    const brand = contextSpec.brandName.trim() || 'MODULA';
    return {
      id,
      x,
      y,
      w,
      h,
      tier: 'header',
      role: 'header',
      hierarchyTag: 'Header · Identity',
      fillType: 'none',
      weightScore: 2.0,
      content: {
        eyebrow: 'BRAND IDENTITY SYSTEM · 16:9 SHEET',
        title: custom || `${brand} Visual Guidelines & Modular Grid`,
        subtitle:
          placement === 'left'
            ? 'Core typography, 60–30–10 color tokens, clear-space rules, and grid proportions.'
            : undefined,
      },
    };
  }

  const cmp = getComparisonDataset(contextSpec.comparisonMode);
  const headerMap: Record<string, { eyebrow: string; title: string; subtitle: string }> = {
    cover: COVER_SETS[Math.abs(seed) % COVER_SETS.length],
    agenda: {
      eyebrow: 'SESSION OVERVIEW',
      title: 'Key Chapters & Discussion Flow',
      subtitle: 'Structured modules sequenced for rapid alignment.',
    },
    content: {
      eyebrow: 'STRATEGIC ARCHITECTURE',
      title: 'Core Pillars & Operational Proof',
      subtitle: 'Balanced visual hierarchy combining narrative, proof, and spatial clarity.',
    },
    infographic: {
      eyebrow: 'PERFORMANCE TELEMETRY',
      title: 'Key Growth Indicators & Segment Breakdown',
      subtitle: 'Verified quarterly metrics across active enterprise cohorts.',
    },
    divider: {
      eyebrow: `SECTION ${contextSpec.chapterNumber || '02'}`,
      title: DIVIDER_SETS[0].title,
      subtitle: DIVIDER_SETS[0].subtitle,
    },
    comparison: {
      eyebrow: cmp.eyebrow,
      title: cmp.title,
      subtitle: 'Side-by-side structural evaluation across decision criteria.',
    },
    timeline: {
      eyebrow: 'CHRONOLOGICAL ROADMAP',
      title: 'Sequential Delivery Milestones & Phases',
      subtitle: 'Phased execution from baseline discovery to global scale.',
    },
    quote: {
      eyebrow: 'LEADERSHIP INSIGHT',
      title: 'Design Principles in Practice',
      subtitle: 'Executive statement supported by verified proof signals.',
    },
    closing: {
      eyebrow: CLOSING_CONTENT.eyebrow,
      title: CLOSING_CONTENT.title,
      subtitle: CLOSING_CONTENT.subtitle,
    },
  };

  const info = headerMap[archetype] || headerMap.content;
  return {
    id,
    x,
    y,
    w,
    h,
    tier: 'header',
    role: 'header',
    hierarchyTag: 'Header · H1',
    fillType: 'none',
    weightScore: 2.0,
    content: {
      eyebrow: info.eyebrow,
      title: custom || info.title,
      subtitle: placement === 'left' ? info.subtitle : undefined,
    },
  };
}

/**
 * STRICT-CONTEXT BENTO POPULATOR:
 * Every single box inside Bento mode strictly matches the chosen archetype/mode.
 */
function populateStrictContextBentoBox(opts: {
  id: string;
  rect: Rect;
  index: number;
  total: number;
  tier: ElementTier;
  fillType: ElementFillType;
  weightScore: number;
  params: GenerationParams;
  seed: number;
}): LayoutElement {
  const { id, rect, index, total, tier, fillType, weightScore, params, seed } = opts;
  const { canvasMode, archetype, focalPreference, dna, contextSpec } = params;
  const isCompact = rect.w < 340 || rect.h < 210;
  const ratio = `${(rect.w / rect.h).toFixed(2)}:1`;
  const customTitle = contextSpec.customTitle.trim();
  const brandName = contextSpec.brandName.trim() || 'MODULA';

  // ------------------------------------------------------------------
  // 1. BRAND GUIDELINES BENTO (100% Brand Identity Modules)
  // ------------------------------------------------------------------
  if (canvasMode === 'brand') {
    const brandModules = [
      () => ({
        role: 'brand-logo' as ElementRole,
        hierarchyTag: 'Tier 1 · Logo',
        fillType: fillType === 'media' ? 'surface' : fillType,
        content: {
          eyebrow: 'PRIMARY MARK & CLEAR SPACE',
          brandName,
          subtitle: 'Maintain minimum 1x clear-space margin on all four edges.',
        },
      }),
      () => ({
        role: 'brand-swatches' as ElementRole,
        hierarchyTag: 'Tier 1 · Palette',
        fillType: 'surface' as ElementFillType,
        content: {
          eyebrow: '60 / 30 / 10 COLOR SYSTEM',
          title: dna.palette.name,
          swatches: [
            { label: 'Canvas', hex: dna.palette.background, role: 'Background', ratio: '60%' },
            { label: 'Surface', hex: dna.palette.surface, role: 'Container', ratio: '30%' },
            { label: 'Accent', hex: dna.palette.accent, role: 'Primary CTA', ratio: '10%' },
          ],
        },
      }),
      () => ({
        role: 'brand-type' as ElementRole,
        hierarchyTag: 'Tier 2 · Type',
        fillType: 'surfaceAlt' as ElementFillType,
        content: {
          eyebrow: 'TYPOGRAPHY SPECIMEN',
          title: dna.headingFont,
          subtitle: `Body paired with ${dna.bodyFont} · ${dna.typeScale}× Scale`,
        },
      }),
      () => ({
        role: 'brand-grid' as ElementRole,
        hierarchyTag: 'Tier 2 · Grid',
        fillType,
        content: {
          eyebrow: 'SPATIAL GRID SYSTEM',
          title: `${dna.margin}px Margin · ${dna.gutter}px Gutter`,
          subtitle: `8px baseline unit · ${dna.cornerRadius}px corner radius`,
        },
      }),
      () => ({
        role: 'micro-stat' as ElementRole,
        hierarchyTag: 'Spec · Spacing',
        fillType,
        content: { metricValue: '8px', metricLabel: 'Base Spatial Rhythm Unit', metricDelta: 'Strict Grid' },
      }),
      () => ({
        role: 'micro-stat' as ElementRole,
        hierarchyTag: 'Spec · Contrast',
        fillType,
        content: { metricValue: 'WCAG AA+', metricLabel: 'Verified Foreground Legibility', metricDelta: 'Auto Ink' },
      }),
    ];
    const mod = brandModules[index % brandModules.length]();
    return { id, ...rect, tier, weightScore, ...mod };
  }

  // ------------------------------------------------------------------
  // 2. LANDING PAGE HERO BENTO (100% Hero Conversion Modules)
  // ------------------------------------------------------------------
  if (canvasMode === 'landing') {
    if (index === 0) {
      if (focalPreference === 'media' || params.bentoHeader !== 'none') {
        return {
          id,
          ...rect,
          tier,
          role: 'media-placeholder',
          hierarchyTag: 'Tier 1 · Product UI',
          fillType: 'media',
          weightScore,
          content: {
            eyebrow: 'INTERACTIVE PRODUCT PREVIEW',
            mediaLabel: 'Hero Dashboard Mockup Zone',
            mediaRatio: ratio,
            mediaStyle: 'browser-ui',
          },
        };
      }
      return {
        id,
        ...rect,
        tier,
        role: 'hero-text',
        hierarchyTag: 'Tier 1 · Hero H1',
        fillType,
        weightScore,
        content: {
          eyebrow: LANDING_HERO_CONTENT.eyebrow,
          title: customTitle || LANDING_HERO_CONTENT.title,
          subtitle: LANDING_HERO_CONTENT.subtitle,
          ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
          ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
        },
      };
    }
    if (index === 1 && params.bentoHeader === 'none' && focalPreference === 'media') {
      return {
        id,
        ...rect,
        tier,
        role: 'hero-text',
        hierarchyTag: 'Tier 1 · Value Prop',
        fillType: 'surface',
        weightScore,
        content: {
          eyebrow: LANDING_HERO_CONTENT.eyebrow,
          title: customTitle || LANDING_HERO_CONTENT.title,
          subtitle: LANDING_HERO_CONTENT.subtitle,
          ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
          ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
        },
      };
    }
    if (isCompact || tier === 'micro') {
      const st = LANDING_HERO_CONTENT.proofStats[index % LANDING_HERO_CONTENT.proofStats.length];
      return {
        id,
        ...rect,
        tier: 'micro',
        role: 'micro-stat',
        hierarchyTag: 'Proof · Signal',
        fillType,
        weightScore,
        content: { metricValue: st.value, metricLabel: st.label },
      };
    }
    const feat = CONTENT_CARDS[index % CONTENT_CARDS.length];
    return {
      id,
      ...rect,
      tier,
      role: 'text-card',
      hierarchyTag: 'Hero · Feature',
      fillType,
      weightScore,
      content: feat,
    };
  }

  // ------------------------------------------------------------------
  // 3. STRICT CONTEXT PRESENTATION ARCHETYPES IN BENTO MODE
  // ------------------------------------------------------------------

  // A. TIMELINE BENTO -> 100% Chronological Milestones (or Hero Gantt + Milestones)
  if (archetype === 'timeline') {
    if (tier === 'hero' && rect.w >= 760 && rect.h >= 340 && total <= 5 && index === 0) {
      const gantt = buildGanttRows(Math.min(5, Math.max(3, contextSpec.itemCount)));
      return {
        id,
        ...rect,
        tier: 'hero',
        role: 'gantt-track',
        hierarchyTag: 'Tier 1 · Roadmap Schedule',
        fillType: 'surface',
        weightScore,
        content: {
          eyebrow: 'ROADMAP SCHEDULE OVERVIEW',
          ganttColumns: gantt.columns,
          ganttRows: gantt.rows,
        },
      };
    }
    const step = TIMELINE_STEPS[index % TIMELINE_STEPS.length];
    const num = String(index + 1).padStart(2, '0');
    return {
      id,
      ...rect,
      tier,
      role: 'timeline-step',
      hierarchyTag: `Phase · ${num}`,
      fillType,
      weightScore,
      content: {
        stepIndex: num,
        stepDate: `PHASE ${num} · Q${(index % 4) + 1}`,
        title: step.title,
        body: isCompact ? undefined : step.body,
      },
    };
  }

  // B. AGENDA BENTO -> 100% Numbered Chapters in Reading Order
  if (archetype === 'agenda') {
    const item = AGENDA_ITEMS_POOL[index % AGENDA_ITEMS_POOL.length];
    const num = String(index + 1).padStart(2, '0');
    return {
      id,
      ...rect,
      tier,
      role: 'timeline-step',
      hierarchyTag: `Chapter · ${num}`,
      fillType,
      weightScore,
      content: {
        stepIndex: num,
        stepDate: `SECTION ${num}`,
        title: item.title,
        body: isCompact ? undefined : item.detail,
      },
    };
  }

  // C. COMPARISON BENTO -> 100% A/B Comparison, Feature Table & Verdict
  if (archetype === 'comparison') {
    const ds = getComparisonDataset(contextSpec.comparisonMode);
    if (index === 0) {
      return {
        id,
        ...rect,
        tier: 'hero',
        role: 'comparison-col',
        hierarchyTag: 'Option B · Focal',
        fillType: fillType === 'media' ? 'accent' : fillType,
        weightScore,
        content: {
          eyebrow: ds.columns[1].eyebrow,
          title: ds.columns[1].title,
          bullets: ds.columns[1].bullets.slice(0, isCompact ? 2 : 4),
        },
      };
    }
    if (index === 1) {
      return {
        id,
        ...rect,
        tier: 'secondary',
        role: 'comparison-col',
        hierarchyTag: 'Option A · Baseline',
        fillType: 'surface',
        weightScore,
        content: {
          eyebrow: ds.columns[0].eyebrow,
          title: ds.columns[0].title,
          bullets: ds.columns[0].bullets.slice(0, isCompact ? 2 : 4),
        },
      };
    }
    if (index === 2 && rect.w >= 520 && rect.h >= 240) {
      return {
        id,
        ...rect,
        tier: 'secondary',
        role: 'comparison-table',
        hierarchyTag: 'Matrix · Criteria',
        fillType: 'surfaceAlt',
        weightScore,
        content: {
          eyebrow: 'CRITERIA MATRIX',
          tableHeaders: ds.tableHeaders.slice(0, 3),
          tableRows: ds.tableRows.slice(0, 3),
        },
      };
    }
    if (index === total - 1) {
      return {
        id,
        ...rect,
        tier: 'micro',
        role: 'micro-stat',
        hierarchyTag: 'Verdict · Delta',
        fillType: 'accent',
        weightScore,
        content: {
          metricValue: ds.verdictValue,
          metricLabel: ds.verdictDelta,
        },
      };
    }
    const row = ds.tableRows[(index - 2 + ds.tableRows.length) % ds.tableRows.length];
    return {
      id,
      ...rect,
      tier,
      role: 'text-card',
      hierarchyTag: `Criterion · 0${index}`,
      fillType,
      weightScore,
      content: {
        eyebrow: row.criterion.toUpperCase(),
        title: row.values[1] || row.values[0],
        body: isCompact ? undefined : `vs. ${row.values[0]}`,
      },
    };
  }

  // D. INFOGRAPHIC / DATA BENTO -> 100% Charts, Funnels, KPIs, and Gauges
  if (archetype === 'infographic') {
    if (index === 0) {
      if (rect.w >= 460 && rect.h >= 280 && seed % 2 === 0) {
        return {
          id,
          ...rect,
          tier: 'hero',
          role: 'funnel-stage',
          hierarchyTag: 'Tier 1 · Funnel',
          fillType: 'surface',
          weightScore,
          content: {
            eyebrow: 'CONVERSION PIPELINE',
            title: 'Active Funnel Stages',
            funnelStages: FUNNEL_STAGES_POOL.slice(0, 4),
          },
        };
      }
      const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];
      return {
        id,
        ...rect,
        tier: 'hero',
        role: 'chart-bars',
        hierarchyTag: 'Tier 1 · Bar Chart',
        fillType: 'surface',
        weightScore,
        content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars },
      };
    }
    if (index === 1 && rect.w >= 400 && rect.h >= 250) {
      const ds = CHART_DATASETS[(Math.abs(seed) + 1) % CHART_DATASETS.length];
      return {
        id,
        ...rect,
        tier: 'secondary',
        role: 'chart-bars',
        hierarchyTag: 'Tier 2 · Chart',
        fillType: 'surfaceAlt',
        weightScore,
        content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars.slice(0, 4) },
      };
    }
    if (index % 3 === 2) {
      return {
        id,
        ...rect,
        tier,
        role: 'chart-progress',
        hierarchyTag: 'Data · Gauge',
        fillType,
        weightScore,
        content: {
          eyebrow: 'PERFORMANCE INDEX',
          progressValue: 76 + ((index * 6) % 21),
          progressLabel: 'Cohort Efficiency Score',
        },
      };
    }
    const kpi = KPI_METRICS[(index + Math.abs(seed)) % KPI_METRICS.length];
    return {
      id,
      ...rect,
      tier,
      role: isCompact ? 'micro-stat' : 'metric-kpi',
      hierarchyTag: isCompact ? 'Tier 3 · Stat' : 'Tier 2 · KPI',
      fillType,
      weightScore,
      content: {
        eyebrow: isCompact ? undefined : 'TELEMETRY KPI',
        metricValue: kpi.value,
        metricLabel: kpi.label,
        metricDelta: kpi.delta,
      },
    };
  }

  // E. QUOTE BENTO -> Focal Quote + Supporting Proof & Context
  if (archetype === 'quote') {
    const q = QUOTE_SETS[Math.abs(seed) % QUOTE_SETS.length];
    if (index === 0) {
      return {
        id,
        ...rect,
        tier: 'hero',
        role: 'quote-block',
        hierarchyTag: 'Tier 1 · Focal Quote',
        fillType: fillType === 'media' ? 'accent' : fillType,
        weightScore,
        content: { ...q, title: customTitle || q.title },
      };
    }
    if (index === 1 && focalPreference === 'media') {
      return {
        id,
        ...rect,
        tier: 'secondary',
        role: 'media-placeholder',
        hierarchyTag: 'Speaker · Visual',
        fillType: 'media',
        weightScore,
        content: {
          eyebrow: 'SPEAKER PORTRAIT',
          mediaLabel: q.author,
          mediaRatio: ratio,
          mediaStyle: 'editorial-frame',
        },
      };
    }
    const kpi = KPI_METRICS[index % KPI_METRICS.length];
    return {
      id,
      ...rect,
      tier,
      role: isCompact ? 'micro-stat' : 'text-card',
      hierarchyTag: 'Quote · Proof',
      fillType,
      weightScore,
      content: isCompact
        ? { metricValue: kpi.value, metricLabel: kpi.label }
        : CONTENT_CARDS[index % CONTENT_CARDS.length],
    };
  }

  // F. SECTION DIVIDER BENTO -> Chapter Numeral + Transition Framing
  if (archetype === 'divider') {
    const div = DIVIDER_SETS[Math.abs(seed) % DIVIDER_SETS.length];
    const chap = contextSpec.chapterNumber.trim() || div.stepIndex;
    if (index === 0) {
      return {
        id,
        ...rect,
        tier: 'hero',
        role: 'hero-text',
        hierarchyTag: 'Tier 1 · Chapter H1',
        fillType: fillType === 'media' ? 'surface' : fillType,
        weightScore,
        content: {
          eyebrow: `CHAPTER ${chap}`,
          title: customTitle || div.title,
          subtitle: div.subtitle,
        },
      };
    }
    if (index === 1) {
      return {
        id,
        ...rect,
        tier: 'secondary',
        role: 'divider-numeral',
        hierarchyTag: 'Chapter · Numeral',
        fillType: 'accent',
        weightScore,
        content: { stepIndex: chap, eyebrow: 'SECTION INDEX' },
      };
    }
    const ag = AGENDA_ITEMS_POOL[(index - 2) % AGENDA_ITEMS_POOL.length];
    return {
      id,
      ...rect,
      tier,
      role: 'timeline-step',
      hierarchyTag: `Preview · ${ag.number}`,
      fillType,
      weightScore,
      content: { stepIndex: ag.number, title: ag.title, body: isCompact ? undefined : ag.detail },
    };
  }

  // G. CLOSING BENTO -> CTA Hero + Takeaways + Contact
  if (archetype === 'closing') {
    if (index === 0) {
      return {
        id,
        ...rect,
        tier: 'hero',
        role: 'cta-block',
        hierarchyTag: 'Tier 1 · Closing CTA',
        fillType: fillType === 'media' ? 'accent' : fillType,
        weightScore,
        content: {
          eyebrow: CLOSING_CONTENT.eyebrow,
          title: customTitle || CLOSING_CONTENT.title,
          subtitle: CLOSING_CONTENT.subtitle,
          ctaPrimary: CLOSING_CONTENT.ctaPrimary,
          ctaSecondary: CLOSING_CONTENT.ctaSecondary,
        },
      };
    }
    const tk = CLOSING_CONTENT.takeaways[(index - 1) % CLOSING_CONTENT.takeaways.length];
    return {
      id,
      ...rect,
      tier,
      role: 'timeline-step',
      hierarchyTag: `Takeaway · 0${index}`,
      fillType,
      weightScore,
      content: { stepIndex: `0${index}`, title: `Key Takeaway ${index}`, body: isCompact ? undefined : tk },
    };
  }

  // H. COVER & MAIN CONTENT BENTO (Rich Narrative + Visual / Graphic / Data Focal)
  if (tier === 'hero' && index === 0) {
    if (focalPreference === 'media') {
      return {
        id,
        ...rect,
        tier,
        role: 'media-placeholder',
        hierarchyTag: 'Tier 1 · Focal Media',
        fillType: 'media',
        weightScore,
        content: {
          eyebrow: 'PRIMARY VISUAL ZONE',
          mediaLabel: archetype === 'cover' ? 'Editorial Hero Visual' : 'Product / Feature Visual',
          mediaRatio: ratio,
          mediaStyle: archetype === 'cover' ? 'architectural' : 'device-mockup',
        },
      };
    }
    if (focalPreference === 'illustration') {
      return {
        id,
        ...rect,
        tier,
        role: 'illustration-frame',
        hierarchyTag: 'Tier 1 · Graphic',
        fillType: 'surfaceAlt',
        weightScore,
        content: {
          eyebrow: 'GEOMETRIC COMPOSITION',
          title: 'Modular Visual Motif',
          primitives: buildIllustrationPrimitives(seed),
        },
      };
    }
    if (focalPreference === 'data') {
      const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];
      return {
        id,
        ...rect,
        tier,
        role: 'chart-bars',
        hierarchyTag: 'Tier 1 · Data Focal',
        fillType: fillType === 'accent' ? 'surface' : fillType,
        weightScore,
        content: { eyebrow: ds.eyebrow, title: ds.title, bars: ds.bars },
      };
    }
    const cover = COVER_SETS[Math.abs(seed) % COVER_SETS.length];
    return {
      id,
      ...rect,
      tier,
      role: 'hero-text',
      hierarchyTag: 'Tier 1 · Focal H1',
      fillType,
      weightScore,
      content: {
        eyebrow: cover.eyebrow,
        title: customTitle || cover.title,
        subtitle: cover.subtitle,
        author: archetype === 'cover' ? cover.author : undefined,
      },
    };
  }

  if (tier === 'micro' || isCompact) {
    const kpi = KPI_METRICS[(index + Math.abs(seed)) % KPI_METRICS.length];
    return {
      id,
      ...rect,
      tier: 'micro',
      role: 'micro-stat',
      hierarchyTag: 'Tier 3 · Stat',
      fillType,
      weightScore,
      content: { metricValue: kpi.value, metricLabel: kpi.label, metricDelta: kpi.delta },
    };
  }

  const card = CONTENT_CARDS[(index + Math.abs(seed)) % CONTENT_CARDS.length];
  return {
    id,
    ...rect,
    tier,
    role: 'text-card',
    hierarchyTag: 'Tier 2 · Insight',
    fillType,
    weightScore,
    content: card,
  };
}
