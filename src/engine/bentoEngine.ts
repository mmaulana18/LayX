import {
  ElementFillType,
  ElementRole,
  ElementTier,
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
import { CANVAS_H, CANVAS_W, createRng, PHI, snap8 } from './mathUtils';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  isHero?: boolean;
}

const HARMONIC_RATIOS = [0.5, 0.4, 0.6, 1 / (1 + 1.5), 1.5 / (1 + 1.5), 1 / PHI, 1 - 1 / PHI, 1 / 3, 2 / 3];
const MIN_ASPECT = 1 / 3.5;
const MAX_ASPECT = 3.5;
const MIN_BOX_DIM = 128;

function aspectValid(w: number, h: number): boolean {
  if (w < MIN_BOX_DIM || h < MIN_BOX_DIM) return false;
  const ratio = w / h;
  return ratio >= MIN_ASPECT && ratio <= MAX_ASPECT;
}

/**
 * Splits a rectangle along axis 'v' (vertical cut -> left/right) or 'h' (horizontal cut -> top/bottom)
 * enforcing the Aspect Ratio Guard (1:3.5 to 3.5:1) and exact gutter spacing.
 */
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

/**
 * Parametric Bento Box Engine (User-defined Box Count N from 2 to 12):
 * 1. Header Reservation (top, left, or none)
 * 2. Focal / Hero Box Allocation (25%–40% of grid area)
 * 3. Recursive Binary Space Partitioning (BSP) with harmonic ratios
 * 4. Aspect Ratio Guard (1:3.5 to 3.5:1)
 * 5. Hierarchy Tier Ranking + Visual Weight Balancing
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

  const traceParts: string[] = [`N${N}`, `H:${bentoHeader}`];

  // Step 1: Header Reservation
  if (bentoHeader === 'top') {
    const headerH = snap8(Math.min(192, Math.max(136, gridH * 0.175)));
    elements.push(
      buildHeaderElement(
        'bento-header',
        gridX,
        gridY,
        gridW,
        headerH,
        canvasMode,
        archetype,
        'top',
        seed
      )
    );
    gridY += headerH + gutter;
    gridH -= headerH + gutter;
  } else if (bentoHeader === 'left') {
    const headerW = snap8(Math.min(520, Math.max(384, gridW * 0.285)));
    elements.push(
      buildHeaderElement(
        'bento-header',
        gridX,
        gridY,
        headerW,
        gridH,
        canvasMode,
        archetype,
        'left',
        seed
      )
    );
    gridX += headerW + gutter;
    gridW -= headerW + gutter;
  }

  // Step 2: Focal / Hero Box Allocation (25%–40% of remaining grid area)
  const heroRects: Rect[] = [];
  const remainingPool: Rect[] = [];
  const fullGrid: Rect = { x: gridX, y: gridY, w: gridW, h: gridH };

  if (N === 2) {
    // Direct harmonic split for 2 boxes
    const axis: 'v' | 'h' = rng() > 0.3 ? 'v' : 'h';
    const ratio = [1 / PHI, 1 - 1 / PHI, 0.6, 0.4, 0.5][Math.floor(rng() * 5)];
    const pair = trySplitRect(fullGrid, axis, ratio, gutter) || trySplitRect(fullGrid, 'v', 0.5, gutter)!;
    const heroFirst = rng() > 0.5;
    pair[heroFirst ? 0 : 1].isHero = true;
    heroRects.push(pair[heroFirst ? 0 : 1]);
    remainingPool.push(pair[heroFirst ? 1 : 0]);
    traceParts.push(`S2:${axis}:${Math.round(ratio * 100)}`);
  } else {
    // Carve 1 Hero Box (or 2 Hero Boxes when N >= 8 and rng favors dual hero)
    const placementMode = Math.floor(rng() * 4); // 0: left-col hero, 1: right-col hero, 2: top-left quadrant hero, 3: top-right quadrant hero
    traceParts.push(`P${placementMode}`);

    if (placementMode === 0 || placementMode === 1) {
      // Hero spans full height or large vertical share on left or right (34%–42% width)
      const heroWShare = 0.34 + rng() * 0.08;
      const ratio = placementMode === 0 ? heroWShare : 1 - heroWShare;
      const split = trySplitRect(fullGrid, 'v', ratio, gutter);
      if (split) {
        const heroSide = placementMode === 0 ? split[0] : split[1];
        const otherSide = placementMode === 0 ? split[1] : split[0];
        // Optionally split hero column vertically if N >= 6 so hero stays ~28-38% area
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
      // Horizontal band first, then carve Hero Box inside top or bottom band (26%–38% area)
      const bandRatio = 0.54 + rng() * 0.1; // ~54-64% height band
      const heroOnTop = placementMode === 2 || rng() > 0.45;
      const hSplit = trySplitRect(fullGrid, 'h', heroOnTop ? bandRatio : 1 - bandRatio, gutter);
      if (hSplit) {
        const heroBand = heroOnTop ? hSplit[0] : hSplit[1];
        const otherBand = heroOnTop ? hSplit[1] : hSplit[0];
        const heroWShare = 0.5 + rng() * 0.14; // ~50-64% of band width -> ~28-39% total area!
        const heroOnLeft = placementMode === 2;
        const vSplit = trySplitRect(
          heroBand,
          'v',
          heroOnLeft ? heroWShare : 1 - heroWShare,
          gutter
        );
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

  // Step 3 & 4: Recursive Binary Space Partitioning until total rects === N
  let guard = 0;
  while (heroRects.length + remainingPool.length < N && guard < 80) {
    guard++;
    // Rank pool by area weighted by elongation so big/wide rectangles split cleanly first
    remainingPool.sort((a, b) => {
      const scoreA = a.w * a.h * (1 + Math.abs(Math.log(a.w / a.h)) * 0.4);
      const scoreB = b.w * b.h * (1 + Math.abs(Math.log(b.w / b.h)) * 0.4);
      return scoreB - scoreA;
    });

    let splitDone = false;
    for (let i = 0; i < remainingPool.length; i++) {
      const candidate = remainingPool[i];
      // Prefer splitting along the longer axis to keep aspect ratios healthy
      const preferVertical =
        candidate.w / candidate.h > 1.25
          ? true
          : candidate.h / candidate.w > 1.25
          ? false
          : rng() > 0.5;
      const axes: ('v' | 'h')[] = preferVertical ? ['v', 'h'] : ['h', 'v'];

      // Shuffle harmonic ratios per step
      const ratioOrder = [...HARMONIC_RATIOS].sort(() => rng() - 0.5);
      // Always include 0.5 as ultimate safe fallback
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

    // If remainingPool cannot be subdivided further without violating aspect guard,
    // allow subdividing a hero box if there's only 1 and N is large (e.g. N=11..12)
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

  // Combine all N Bento Boxes and rank by area for Tier assignment
  const allBoxes = [...heroRects, ...remainingPool];
  const gridTotalArea = gridW * gridH;

  // Sort copy by area descending to rank Tiers cleanly
  const sortedByArea = [...allBoxes].sort((a, b) => {
    if (a.isHero && !b.isHero) return -1;
    if (!a.isHero && b.isHero) return 1;
    return b.w * b.h - a.w * a.h;
  });

  const heroTargetCount = N >= 8 ? 2 : 1;
  const secondaryTargetCount = Math.max(1, Math.round((N - heroTargetCount) * 0.55));

  // Track quadrant visual weight to balance solid Accent fills across opposite sides
  let leftWeight = 0;
  let rightWeight = 0;
  let accentAssigned = false;

  sortedByArea.forEach((rect, rank) => {
    const areaPct = (rect.w * rect.h) / gridTotalArea;
    let tier: ElementTier;
    if (rank < heroTargetCount) {
      tier = 'hero';
    } else if (rank < heroTargetCount + secondaryTargetCount && areaPct >= 0.085) {
      tier = 'secondary';
    } else {
      tier = 'micro';
    }

    const cx = rect.x + rect.w / 2;
    const isLeft = cx < CANVAS_W / 2;

    // Choose Fill Type enforcing 60-30-10 rule & quadrant balance
    let fillType: ElementFillType = 'surface';
    if (tier === 'hero' && rank === 0) {
      if (focalPreference === 'media') {
        fillType = 'media';
      } else if (focalPreference === 'typography' && rng() > 0.45) {
        fillType = 'accent';
        accentAssigned = true;
      } else {
        fillType = 'surface';
      }
    } else if (!accentAssigned && (tier === 'secondary' || tier === 'micro')) {
      // Place the 10% Accent solid fill on the lighter quadrant to counterbalance Hero!
      const lighterSide = leftWeight <= rightWeight ? isLeft : !isLeft;
      if (lighterSide || rank === sortedByArea.length - 1) {
        fillType = 'accent';
        accentAssigned = true;
      } else {
        fillType = rank % 2 === 0 ? 'surfaceAlt' : 'surface';
      }
    } else if (rank % 3 === 1) {
      fillType = 'surfaceAlt';
    } else if (tier === 'micro' && rng() > 0.65) {
      fillType = 'accentSoft';
    } else {
      fillType = 'surface';
    }

    const weightScore =
      tier === 'hero' ? 3.2 : tier === 'secondary' ? 1.8 : 1.0;
    const effectiveWeight = weightScore * (fillType === 'accent' ? 1.8 : 1);
    if (isLeft) leftWeight += effectiveWeight;
    else rightWeight += effectiveWeight;

    const el = populateBentoBox({
      id: `bento-box-${rank + 1}`,
      rect,
      rank,
      tier,
      fillType,
      weightScore,
      params,
      seed: seed + rank * 37,
    });
    elements.push(el);
  });

  const variantLabel = `Bento BSP · ${allBoxes.length} Boxes (${bentoHeader === 'none' ? 'Full Grid' : `${bentoHeader} header`})`;
  return {
    elements,
    variantLabel,
    splitTrace: traceParts.join('-'),
  };
}

function buildHeaderElement(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  canvasMode: GenerationParams['canvasMode'],
  archetype: GenerationParams['archetype'],
  placement: 'top' | 'left',
  seed: number
): LayoutElement {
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
        title: LANDING_HERO_CONTENT.title,
        subtitle: placement === 'left' ? LANDING_HERO_CONTENT.subtitle : undefined,
      },
    };
  }
  if (canvasMode === 'brand') {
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
        title: 'Visual Guidelines & Modular Grid Standards',
        subtitle:
          placement === 'left'
            ? 'Core typography, 60–30–10 color tokens, clear-space rules, and grid proportions.'
            : undefined,
      },
    };
  }

  const headerMap: Record<string, { eyebrow: string; title: string; subtitle: string }> = {
    cover: COVER_SETS[Math.abs(seed) % COVER_SETS.length],
    agenda: {
      eyebrow: AGENDA_SETS[0].eyebrow,
      title: AGENDA_SETS[0].title,
      subtitle: 'Six structured modules designed for rapid alignment.',
    },
    content: {
      eyebrow: 'STRATEGIC ARCHITECTURE',
      title: 'Core Pillars & Operational Proof',
      subtitle: 'Balanced visual hierarchy combining metrics, narrative, and spatial clarity.',
    },
    infographic: {
      eyebrow: 'PERFORMANCE TELEMETRY',
      title: 'Key Growth Indicators & Segment Breakdown',
      subtitle: 'Verified quarterly performance across active enterprise accounts.',
    },
    divider: {
      eyebrow: DIVIDER_SETS[0].eyebrow,
      title: DIVIDER_SETS[0].title,
      subtitle: DIVIDER_SETS[0].subtitle,
    },
    comparison: {
      eyebrow: COMPARISON_PAIR.eyebrow,
      title: COMPARISON_PAIR.title,
      subtitle: 'Side-by-side structural evaluation of speed, accuracy, and consistency.',
    },
    timeline: {
      eyebrow: 'DELIVERY ROADMAP',
      title: 'Four-Quarter Execution Milestones',
      subtitle: 'Phased rollout from baseline design tokens to global adoption.',
    },
    quote: {
      eyebrow: 'LEADERSHIP INSIGHT',
      title: 'Design Principles in Practice',
      subtitle: 'Why mathematical consistency accelerates team output.',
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
      title: info.title,
      subtitle: placement === 'left' ? info.subtitle : undefined,
    },
  };
}

function populateBentoBox(opts: {
  id: string;
  rect: Rect;
  rank: number;
  tier: ElementTier;
  fillType: ElementFillType;
  weightScore: number;
  params: GenerationParams;
  seed: number;
}): LayoutElement {
  const { id, rect, rank, tier, fillType, weightScore, params, seed } = opts;
  const { canvasMode, archetype, focalPreference, dna } = params;
  const isCompact = rect.w < 340 || rect.h < 220;
  const ratio = `${(rect.w / rect.h).toFixed(2)}:1`;

  // Specialized Brand Guidelines Bento population
  if (canvasMode === 'brand') {
    if (rank === 0) {
      return {
        id,
        ...rect,
        tier,
        role: 'brand-logo',
        hierarchyTag: 'Tier 1 · Logo',
        fillType: fillType === 'media' ? 'surface' : fillType,
        weightScore,
        content: {
          eyebrow: 'PRIMARY MARK & CLEAR SPACE',
          brandName: 'MODULA',
          subtitle: 'Maintain minimum 1x clear-space margin on all four edges.',
        },
      };
    }
    if (rank === 1) {
      return {
        id,
        ...rect,
        tier,
        role: 'brand-swatches',
        hierarchyTag: 'Tier 1 · Palette',
        fillType: 'surface',
        weightScore,
        content: {
          eyebrow: '60 / 30 / 10 COLOR SYSTEM',
          title: dna.palette.name,
          swatches: [
            { label: 'Canvas', hex: dna.palette.background, role: 'Background', ratio: '60%' },
            { label: 'Surface', hex: dna.palette.surface, role: 'Container', ratio: '30%' },
            { label: 'Accent', hex: dna.palette.accent, role: 'Primary CTA', ratio: '10%' },
          ],
        },
      };
    }
    if (rank === 2) {
      return {
        id,
        ...rect,
        tier,
        role: 'brand-type',
        hierarchyTag: 'Tier 2 · Type',
        fillType: 'surfaceAlt',
        weightScore,
        content: {
          eyebrow: 'TYPOGRAPHY SPECIMEN',
          title: dna.headingFont,
          subtitle: `Body paired with ${dna.bodyFont} · ${dna.typeScale}× Modular Scale`,
        },
      };
    }
    if (rank === 3) {
      return {
        id,
        ...rect,
        tier,
        role: 'brand-grid',
        hierarchyTag: 'Tier 2 · Grid',
        fillType: 'surface',
        weightScore,
        content: {
          eyebrow: 'SPATIAL SYSTEM',
          title: `${dna.margin}px Margin · ${dna.gutter}px Gutter`,
          subtitle: `8px baseline unit · ${dna.cornerRadius}px radius`,
        },
      };
    }
  }

  // Specialized Landing Page Hero Bento population
  if (canvasMode === 'landing') {
    if (rank === 0) {
      if (focalPreference === 'media' || params.bentoHeader !== 'none') {
        return {
          id,
          ...rect,
          tier,
          role: 'media-placeholder',
          hierarchyTag: 'Tier 1 · Focal UI',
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
        hierarchyTag: 'Tier 1 · Focal H1',
        fillType,
        weightScore,
        content: {
          eyebrow: LANDING_HERO_CONTENT.eyebrow,
          title: LANDING_HERO_CONTENT.title,
          subtitle: LANDING_HERO_CONTENT.subtitle,
          ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
          ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
        },
      };
    }
    if (rank === 1 && params.bentoHeader === 'none' && focalPreference === 'media') {
      return {
        id,
        ...rect,
        tier,
        role: 'hero-text',
        hierarchyTag: 'Tier 2 · Value Prop',
        fillType: 'surface',
        weightScore,
        content: {
          eyebrow: LANDING_HERO_CONTENT.eyebrow,
          title: LANDING_HERO_CONTENT.title,
          subtitle: LANDING_HERO_CONTENT.subtitle,
          ctaPrimary: LANDING_HERO_CONTENT.ctaPrimary,
          ctaSecondary: LANDING_HERO_CONTENT.ctaSecondary,
        },
      };
    }
  }

  // Tier 1 (Hero Box) tailored by Focal Preference & Archetype
  if (tier === 'hero' && rank === 0) {
    if (archetype === 'quote') {
      const q = QUOTE_SETS[Math.abs(seed) % QUOTE_SETS.length];
      return {
        id,
        ...rect,
        tier,
        role: 'quote-block',
        hierarchyTag: 'Tier 1 · Focal Quote',
        fillType: fillType === 'media' ? 'accent' : fillType,
        weightScore,
        content: {
          eyebrow: q.eyebrow,
          title: q.title,
          author: q.author,
          authorRole: q.authorRole,
        },
      };
    }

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

    if (focalPreference === 'data' || archetype === 'infographic') {
      const ds = CHART_DATASETS[Math.abs(seed) % CHART_DATASETS.length];
      return {
        id,
        ...rect,
        tier,
        role: 'chart-bars',
        hierarchyTag: 'Tier 1 · Primary Chart',
        fillType: fillType === 'accent' ? 'surface' : fillType,
        weightScore,
        content: {
          eyebrow: ds.eyebrow,
          title: ds.title,
          bars: ds.bars,
        },
      };
    }

    // Default Typography-led Hero Box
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
        title: cover.title,
        subtitle: cover.subtitle,
        author: archetype === 'cover' ? cover.author : undefined,
        ctaPrimary: archetype === 'closing' ? CLOSING_CONTENT.ctaPrimary : undefined,
      },
    };
  }

  // Archetype-specific Secondary & Micro boxes
  if (archetype === 'timeline' && rank <= 4) {
    const step = TIMELINE_STEPS[(rank - 1 + TIMELINE_STEPS.length) % TIMELINE_STEPS.length];
    return {
      id,
      ...rect,
      tier,
      role: 'timeline-step',
      hierarchyTag: `Tier ${tier === 'secondary' ? '2' : '3'} · Step ${step.stepIndex}`,
      fillType,
      weightScore,
      content: {
        stepIndex: step.stepIndex,
        stepDate: step.stepDate,
        title: step.title,
        body: isCompact ? undefined : step.body,
      },
    };
  }

  if (archetype === 'comparison' && (rank === 1 || rank === 2)) {
    const side = rank === 1 ? COMPARISON_PAIR.left : COMPARISON_PAIR.right;
    return {
      id,
      ...rect,
      tier,
      role: 'comparison-col',
      hierarchyTag: `Tier 2 · Option ${rank === 1 ? 'A' : 'B'}`,
      fillType,
      weightScore,
      content: {
        eyebrow: side.eyebrow,
        title: side.title,
        bullets: side.bullets.slice(0, isCompact ? 2 : 4),
      },
    };
  }

  if (archetype === 'agenda' && rank === 1 && !isCompact) {
    return {
      id,
      ...rect,
      tier,
      role: 'list-agenda',
      hierarchyTag: 'Tier 2 · Index',
      fillType,
      weightScore,
      content: {
        eyebrow: 'CHAPTER DIRECTORY',
        agendaItems: AGENDA_SETS[0].items.slice(0, rect.h > 440 ? 5 : 3),
      },
    };
  }

  // Tier 3 Micro Boxes -> crisp KPI stat badges or compact progress meters
  if (tier === 'micro' || isCompact) {
    const kpi = KPI_METRICS[(rank + Math.abs(seed)) % KPI_METRICS.length];
    const useProgress = rank % 3 === 2 && rect.w >= 240;
    if (useProgress) {
      return {
        id,
        ...rect,
        tier: 'micro',
        role: 'chart-progress',
        hierarchyTag: 'Tier 3 · Gauge',
        fillType,
        weightScore,
        content: {
          eyebrow: 'EFFICIENCY INDEX',
          progressValue: 74 + ((rank * 7) % 22),
          progressLabel: 'Grid Alignment Score',
        },
      };
    }
    return {
      id,
      ...rect,
      tier: 'micro',
      role: 'micro-stat',
      hierarchyTag: 'Tier 3 · Stat',
      fillType,
      weightScore,
      content: {
        metricValue: kpi.value,
        metricLabel: kpi.label,
        metricDelta: kpi.delta,
      },
    };
  }

  // Tier 2 Secondary Boxes -> rich variety of KPI, Chart, Media, Illustration, or Narrative Card
  const roleCycle: ElementRole[] =
    focalPreference === 'data'
      ? ['metric-kpi', 'chart-bars', 'text-card', 'chart-progress']
      : focalPreference === 'media'
      ? ['text-card', 'metric-kpi', 'media-placeholder', 'chart-progress']
      : focalPreference === 'illustration'
      ? ['text-card', 'illustration-frame', 'metric-kpi', 'chart-bars']
      : ['text-card', 'metric-kpi', 'media-placeholder', 'illustration-frame'];

  const chosenRole = roleCycle[(rank - 1) % roleCycle.length];

  if (chosenRole === 'metric-kpi') {
    const kpi = KPI_METRICS[(rank + Math.abs(seed)) % KPI_METRICS.length];
    return {
      id,
      ...rect,
      tier,
      role: 'metric-kpi',
      hierarchyTag: 'Tier 2 · KPI',
      fillType,
      weightScore,
      content: {
        eyebrow: 'BENCHMARK METRIC',
        metricValue: kpi.value,
        metricLabel: kpi.label,
        metricDelta: kpi.delta,
      },
    };
  }

  if (chosenRole === 'chart-bars' && rect.w >= 380 && rect.h >= 240) {
    const ds = CHART_DATASETS[(rank + Math.abs(seed)) % CHART_DATASETS.length];
    return {
      id,
      ...rect,
      tier,
      role: 'chart-bars',
      hierarchyTag: 'Tier 2 · Chart',
      fillType: fillType === 'accent' ? 'surface' : fillType,
      weightScore,
      content: {
        eyebrow: ds.eyebrow,
        title: ds.title,
        bars: ds.bars.slice(0, 4),
      },
    };
  }

  if (chosenRole === 'media-placeholder') {
    return {
      id,
      ...rect,
      tier,
      role: 'media-placeholder',
      hierarchyTag: 'Tier 2 · Visual',
      fillType: 'media',
      weightScore,
      content: {
        eyebrow: 'MEDIA SLOT',
        mediaLabel: 'Supporting Image Frame',
        mediaRatio: ratio,
        mediaStyle: 'editorial-frame',
      },
    };
  }

  if (chosenRole === 'illustration-frame') {
    return {
      id,
      ...rect,
      tier,
      role: 'illustration-frame',
      hierarchyTag: 'Tier 2 · Graphic',
      fillType: 'surfaceAlt',
      weightScore,
      content: {
        eyebrow: 'VECTOR ACCENT',
        primitives: buildIllustrationPrimitives(seed + rank),
      },
    };
  }

  const card = CONTENT_CARDS[(rank + Math.abs(seed)) % CONTENT_CARDS.length];
  return {
    id,
    ...rect,
    tier,
    role: 'text-card',
    hierarchyTag: 'Tier 2 · H2 Card',
    fillType,
    weightScore,
    content: {
      eyebrow: card.eyebrow,
      title: card.title,
      body: card.body,
    },
  };
}
