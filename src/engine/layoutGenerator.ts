import {
  GeneratedSlide,
  GenerationParams,
  LayoutElement,
  SlideArchetype,
} from '../types/layout';
import { generateBentoLayout } from './bentoEngine';
import { generateEditorialLayout } from './editorialEngine';
import { buildGuideOverlay, CANVAS_H, CANVAS_W } from './mathUtils';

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
    dna: structuredClone(params.dna),
    elements: chosen.elements,
    guides,
    signature: chosen.signature,
    variantLabel: chosen.variantLabel,
    seed: chosen.seed,
    createdAt: Date.now(),
  };
}
