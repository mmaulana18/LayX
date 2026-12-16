import {
  GeneratedSlide,
  GenerationParams,
  LayoutElement,
  SlideArchetype,
} from '../types/layout';
import { generateBentoLayout } from './bentoEngine';
import { generateEditorialLayout } from './editorialEngine';
import { buildGuideOverlay, CANVAS_H, CANVAS_W } from './mathUtils';
import {
  getAutoPaletteCount,
  resolvePalette,
  WORLD_STYLE_PRESETS,
} from './colorEngine';

export const ARCHETYPE_META: Record<
  SlideArchetype,
  { label: string; shortLabel: string; description: string }
> = {
  cover: {
    label: 'Cover Design',
    shortLabel: 'Cover',
    description: 'High-impact title, subtitle, author metadata, and primary focal area.',
  },
  agenda: {
    label: 'Agenda / TOC',
    shortLabel: 'Agenda',
    description: 'Structured numbered chapters and reading flow.',
  },
  content: {
    label: 'Main Content',
    shortLabel: 'Content',
    description: 'Editorial split, multi-column insights, or media + narrative.',
  },
  infographic: {
    label: 'Infographic / Data',
    shortLabel: 'Infographic',
    description: 'KPI callouts, comparison bar charts, funnels, and metric scorecards.',
  },
  divider: {
    label: 'Section Divider',
    shortLabel: 'Divider',
    description: 'Minimalist chapter transition with strong typographic contrast.',
  },
  comparison: {
    label: 'Comparison Matrix',
    shortLabel: 'Comparison',
    description: 'Side-by-side matrix (Before/After, Option A/B, Pros/Cons, Feature Table).',
  },
  timeline: {
    label: 'Timeline / Roadmap',
    shortLabel: 'Timeline',
    description: 'Sequential horizontal rail, zig-zag, vertical spine, stepped, or Gantt milestones.',
  },
  quote: {
    label: 'Quote / Callout',
    shortLabel: 'Quote',
    description: 'Statement-driven focal quote or single hero metric.',
  },
  closing: {
    label: 'Closing Statement',
    shortLabel: 'Closing',
    description: 'Thank you, key takeaways, and contact CTA block.',
  },
};

export function computeLayoutSignature(
  elements: LayoutElement[],
  splitTrace: string
): string {
  const boxes = elements
    .map((el) => {
      const nx = Math.round((el.x / CANVAS_W) * 20);
      const ny = Math.round((el.y / CANVAS_H) * 20);
      const nw = Math.round((el.w / CANVAS_W) * 20);
      const nh = Math.round((el.h / CANVAS_H) * 20);
      const acc = el.fillType === 'accent' ? 'A' : el.tier === 'hero' ? 'H' : el.role.slice(0, 2);
      return `${nx},${ny},${nw},${nh},${acc}`;
    })
    .sort()
    .join('|');
  return `${splitTrace}::${boxes}`;
}

function signatureSimilarity(sigA: string, sigB: string): number {
  if (sigA === sigB) return 1;
  const traceA = sigA.split('::')[0] || '';
  const traceB = sigB.split('::')[0] || '';
  if (traceA === traceB) return 0.96;

  const boxesA = new Set((sigA.split('::')[1] || '').split('|').filter(Boolean));
  const boxesB = new Set((sigB.split('::')[1] || '').split('|').filter(Boolean));
  if (boxesA.size === 0 || boxesB.size === 0) return 0;

  let overlap = 0;
  boxesA.forEach((b) => {
    if (boxesB.has(b)) overlap++;
  });
  const union = new Set([...boxesA, ...boxesB]).size;
  return overlap / union;
}

let seedCounter = Math.floor(Date.now() % 100000);

export function createSlideTitle(params: GenerationParams): string {
  if (params.canvasMode === 'landing') {
    return params.structure === 'bento'
      ? `Landing Hero · ${params.bentoCount}-Box Bento`
      : 'Landing Page Hero';
  }
  if (params.canvasMode === 'brand') {
    return params.structure === 'bento'
      ? `Brand Sheet · ${params.bentoCount}-Box Bento`
      : 'Brand Guidelines Sheet';
  }
  const base = ARCHETYPE_META[params.archetype].shortLabel;
  return params.structure === 'bento' ? `${base} · ${params.bentoCount}-Box Bento` : base;
}

/**
 * Orchestrates strict-context layout generation with Anti-Repeat Signature Checking.
 * Guarantees consecutive clicks cycle through distinct topological layouts within the selected context.
 */
export function generateUniqueSlide(
  params: GenerationParams,
  recentSignatures: string[],
  existingId?: string,
  overrideDNA = false,
  fixedSeed?: number
): GeneratedSlide {
  const MAX_ATTEMPTS = fixedSeed !== undefined ? 1 : 18;
  const SIMILARITY_THRESHOLD = 0.78;
  // Prioritize avoiding immediate recent patterns (last 6) first so topologies cycle cleanly
  const immediateRecent = recentSignatures.slice(-6);

  let bestCandidate: {
    elements: LayoutElement[];
    variantLabel: string;
    signature: string;
    maxSim: number;
    seed: number;
  } | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let runSeed: number;
    if (fixedSeed !== undefined) {
      runSeed = fixedSeed;
    } else {
      seedCounter = (seedCounter + 7919 + attempt * 104729) % 2147483647;
      runSeed = seedCounter;
    }

    const raw =
      params.structure === 'bento'
        ? generateBentoLayout(params, runSeed)
        : generateEditorialLayout(params, runSeed);

    const signature = computeLayoutSignature(raw.elements, raw.splitTrace);
    const maxSim = immediateRecent.reduce(
      (max, prev) => Math.max(max, signatureSimilarity(signature, prev)),
      0
    );

    if (!bestCandidate || maxSim < bestCandidate.maxSim) {
      bestCandidate = {
        elements: raw.elements,
        variantLabel: raw.variantLabel,
        signature,
        maxSim,
        seed: runSeed,
      };
    }

    if (maxSim < SIMILARITY_THRESHOLD) {
      break;
    }
  }

  const chosen = bestCandidate!;
  const guides = buildGuideOverlay(
    params.proportionSystem,
    params.dna.margin,
    params.dna.gutter,
    chosen.elements
  );

  return {
    id: existingId || `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: createSlideTitle(params),
    canvasMode: params.canvasMode,
    archetype: params.archetype,
    structure: params.structure,
    proportionSystem: params.proportionSystem,
    bentoCount: params.bentoCount,
    bentoHeader: params.bentoHeader,
    focalPreference: params.focalPreference,
    contextSpec: structuredClone(params.contextSpec),
    overrideDNA,
    specimenMode: !params.contextSpec.customTitle?.trim(),
    dna: structuredClone(params.dna),
    elements: chosen.elements,
    guides,
    signature: chosen.signature,
    variantLabel: chosen.variantLabel,
    seed: chosen.seed,
    createdAt: Date.now(),
  };
}

export interface ExploreWallCard {
  slide: GeneratedSlide;
  styleLabel: string;
  structureLabel: string;
}

/**
 * Generates a curated Pinterest-style batch of distinct layouts at once
 * strictly within the user's selected Canvas Mode & Archetype.
 * When `exploreWorldStyles` is true, each card showcases a different World Design Movement
 * (Swiss Brutalist, Clean Tech Bento, Editorial Magazine, Color-Block Mosaic, Dark Studio, etc.)
 * and mixes Editorial Generative Grammar with Parametric Bento compositions.
 */
export function generateExploreWallBatch(
  baseParams: GenerationParams,
  count = 9,
  exploreWorldStyles = true,
  existingSignatures: string[] = []
): ExploreWallCard[] {
  const results: ExploreWallCard[] = [];
  const localSignatures = [...existingSignatures];
  const bentoCounts = [4, 5, 6, 7];
  const headers: ('top' | 'left' | 'none')[] = ['top', 'left', 'none'];
  const proportions: GenerationParams['proportionSystem'][] = [
    'golden',
    '12-col',
    'thirds',
    'split-60-40',
    'split-70-30',
  ];

  for (let i = 0; i < count; i++) {
    // Alternate between Editorial Generative Grammar and Parametric Bento Box for maximum visual range
    const useBento = i % 3 === 1;
    let cardDNA = structuredClone(baseParams.dna);
    let styleLabel =
      WORLD_STYLE_PRESETS.find((w) => w.id === cardDNA.aesthetic)?.label || 'Current DNA';

    if (exploreWorldStyles) {
      const recipe = WORLD_STYLE_PRESETS[(i + Math.floor(Math.random() * 2)) % WORLD_STYLE_PRESETS.length];
      const palCount = getAutoPaletteCount(recipe.id);
      const palIdx = (i + Math.floor(Math.random() * palCount)) % palCount;
      cardDNA = {
        ...cardDNA,
        aesthetic: recipe.id,
        surfaceStyle: recipe.surfaceStyle,
        cornerRadius: recipe.cornerRadius,
        headingFont: recipe.headingFont,
        bodyFont: recipe.bodyFont,
        colorMode: 'auto',
        paletteIndex: palIdx,
        palette: resolvePalette('auto', recipe.id, palIdx, cardDNA.customBrandHex),
      };
      styleLabel = recipe.label;
    }

    // Force topology to 'auto' inside Explore Wall so every card explores a distinct composition
    const exploreContext = {
      ...baseParams.contextSpec,
      timelineTopology: 'auto' as const,
      comparisonTopology: 'auto' as const,
      infographicTopology: 'auto' as const,
      agendaTopology: 'auto' as const,
      coverTopology: 'auto' as const,
      contentTopology: 'auto' as const,
      quoteTopology: 'auto' as const,
      dividerTopology: 'auto' as const,
      closingTopology: 'auto' as const,
      landingTopology: 'auto' as const,
      brandTopology: 'auto' as const,
    };

    const slide = generateUniqueSlide(
      {
        ...baseParams,
        structure: useBento ? 'bento' : 'editorial',
        bentoCount: bentoCounts[i % bentoCounts.length],
        bentoHeader: headers[i % headers.length],
        proportionSystem: proportions[i % proportions.length],
        contextSpec: exploreContext,
        dna: cardDNA,
      },
      localSignatures
    );

    localSignatures.push(slide.signature);
    results.push({
      slide,
      styleLabel,
      structureLabel: useBento ? `Bento (${slide.bentoCount})` : 'Generative Grid',
    });
  }

  return results;
}

