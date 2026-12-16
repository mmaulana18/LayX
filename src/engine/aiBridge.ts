import {
  AestheticStyle,
  GeneratedSlide,
  LayoutElement,
  SlideArchetype,
  VisualDNA,
} from '../types/layout';
import {
  buildNativeStyleDNA,
  CURATED_PATTERNS,
  getPatternById,
  instantiatePatternSlide,
  PatternSpec,
} from './patternRegistry';
import { resolvePalette } from './colorEngine';
import { loadGoogleFont } from './typographyEngine';

export type AiPromptOutputMode = 'modula-json' | 'direct-html';

export interface AiDeckSlideInput {
  patternId?: string;
  archetype?: SlideArchetype;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  brandName?: string;
  chapterNumber?: string;
  ctaPrimary?: string;
  ctaSecondary?: string;
  quote?: string;
  author?: string;
  authorRole?: string;
  bullets?: string[];
  metrics?: { value: string; label: string; delta?: string }[];
  steps?: { index?: string; date?: string; title: string; detail?: string; value?: string }[];
  columns?: { title: string; eyebrow?: string; bullets?: string[]; body?: string }[];
  items?: { title: string; detail?: string; value?: string }[];
}

export interface AiDeckPayload {
  schema?: string;
  deckTitle?: string;
  brandName?: string;
  style?: AestheticStyle;
  brandHex?: string[];
  headingFont?: string;
  bodyFont?: string;
  slides: AiDeckSlideInput[];
}

export interface CompileResult {
  ok: boolean;
  slides?: GeneratedSlide[];
  deckDNA?: VisualDNA;
  deckTitle?: string;
  matchedCount?: number;
  error?: string;
}

const VALID_STYLES: AestheticStyle[] = [
  'minimal-editorial',
  'modern-tech',
  'swiss-brutalist',
  'color-block-mosaic',
  'editorial-magazine',
  'corporate-bold',
  'warm-organic',
  'dark-mode',
];

function buildCompactCatalogReference(): string {
  return CURATED_PATTERNS.map(
    (p) =>
      `- ${p.id} [${p.category}] | Intent: ${p.intent} | Grid: ${p.gridTheory} | Max title: ${p.slotBudget.headlineMaxWords}w, items: ${p.slotBudget.itemsMin}-${p.slotBudget.itemsMax}`
  ).join('\n');
}

/**
 * Generates the "Modula AI Brain" prompt that users paste into ChatGPT, Claude, Gemini, or Cursor.
 * Forces external AI models to follow Modula's editorial design theory & pattern registry (zero AI slop).
 */
export function buildAiBrainPrompt(opts: {
  mode: AiPromptOutputMode;
  topic: string;
  slideCount: number;
  dna: VisualDNA;
  brandName?: string;
}): string {
  const topicText = opts.topic.trim() || '[INSERT YOUR PRESENTATION TOPIC OR RAW NOTES HERE]';
  const brand = opts.brandName?.trim() || 'MODULA';
  const catalog = buildCompactCatalogReference();

  if (opts.mode === 'direct-html') {
    return `# MODULA EDITORIAL DESIGN MATRIX — STANDALONE HTML PRESENTATION SPEC

You are acting as a Swiss/Editorial Art Director and Front-End Engineer.
Build a self-contained, single-file 16:9 HTML presentation (${opts.slideCount} slides) for the topic below, strictly obeying Modula's design theory matrix so it NEVER looks like generic AI slop.

## 1. PRESENTATION BRIEF
- Topic / Raw Notes: ${topicText}
- Brand / Presenter Wordmark: ${brand}
- Slide Count: ${opts.slideCount}

## 2. VISUAL DNA TOKENS (60-30-10 RULE)
- Aesthetic Movement: ${opts.dna.aesthetic}
- 60% Ground (Canvas): ${opts.dna.palette.background}
- 30% Surface (Cards/Containers): ${opts.dna.palette.surface} (Alt: ${opts.dna.palette.surfaceAlt})
- 10% Accent (Focal Only): ${opts.dna.palette.accent}
- Border Hairline: ${opts.dna.palette.border}
- Primary Ink: ${opts.dna.palette.textOnBg} | Muted Ink: ${opts.dna.palette.mutedOnBg}
- Display Font: "${opts.dna.headingFont}" | Body Font: "${opts.dna.bodyFont}" (load via Google Fonts)
- Corner Radius: ${opts.dna.cornerRadius}px | Outer Safe Margin: ${opts.dna.margin}px | Grid Gutter: ${opts.dna.gutter}px

## 3. ANTI-AI-SLOP DESIGN THEORY RULES (MANDATORY)
1. Fixed 1920x1080 virtual stage scaled cleanly to fit any viewport (aspect-ratio 16/9, zero scrolling or clipped text).
2. NEVER repeat the same layout topology on two consecutive slides.
3. Preserve at least 28% negative space (whitespace) per slide.
4. ZERO decorative pill badges, ZERO neon glows, ZERO heavy drop shadows, ZERO generic 3-equal-icon-card templates repeated across slides.
5. Enforce strict word budgets: headlines <= 6-8 words, body lines <= 16 words, tabular numerals for all KPIs and chapter numbers.
6. Include clean keyboard navigation (ArrowRight, ArrowLeft, Space, F for fullscreen) and a minimal bottom-right slide counter (01 / 0${opts.slideCount}).

## 4. MODULA CURATED PATTERN MATRIX (PICK DISTINCT PATTERNS PER SLIDE)
${catalog}

## 5. DELIVERABLE
Return ONE complete, runnable \`index.html\` file with embedded CSS and vanilla JS that opens directly offline in any browser.`;
  }

  return `# MODULA EDITORIAL SLIDE BRAIN (modula_deck_v1)

Act as an Editorial Presentation Strategist using the **Modula Pattern Registry**.
Your job is to structure the user's raw content into a sharp, executive-grade ${opts.slideCount}-slide presentation by choosing exact **patternId** layouts from Modula's curated design matrix below—so the final deck looks crafted by a design studio, never like generic AI slop.

## 1. PRESENTATION BRIEF
- Topic / Raw Notes: ${topicText}
- Brand Wordmark: ${brand}
- Target Slide Count: ${opts.slideCount}
- Preferred Aesthetic Style: ${opts.dna.aesthetic} (allowed: ${VALID_STYLES.join(', ')})

## 2. EDITORIAL DESIGN THEORY GUARDRAILS (STRICT)
1. **No Adjacent Repetition:** Never use the same \`patternId\` on two consecutive slides.
2. **Narrative Arc:** Start with a Cover pattern, alternate between narrative, data/infographic, timeline, comparison, or quote patterns, and finish with a Closing pattern.
3. **Strict Word Budgets:** Keep \`title\` under 6-7 words, \`subtitle\` under 16 words, and every bullet/item concise so the 1920x1080 typography breathes with >=28% whitespace.
4. **Quantified Data:** For infographic/timeline slides, invent realistic structured \`metrics\` or \`steps\` matching the user's context rather than vague filler.

## 3. CURATED MODULA PATTERN REGISTRY (USE EXACT patternId)
${catalog}

## 4. OUTPUT CONTRACT (CRITICAL)
Return **ONLY ONE valid JSON code block** matching this exact schema (no commentary outside the code block so the user can 1-click Copy & Paste into Modula Compiler):

\`\`\`json
{
  "schema": "modula_deck_v1",
  "deckTitle": "Short Deck Title",
  "brandName": "${brand}",
  "style": "${opts.dna.aesthetic}",
  "slides": [
    {
      "patternId": "cover-color-mosaic",
      "eyebrow": "STRATEGIC BRIEFING · 2026",
      "title": "Concise High-Impact Headline",
      "subtitle": "One crisp framing sentence summarizing the core thesis."
    },
    {
      "patternId": "infographic-staircase-kpi",
      "eyebrow": "TRACTION & MOMENTUM",
      "title": "Compounding Revenue Trajectory",
      "subtitle": "Three-year ARR expansion driven by enterprise adoption.",
      "metrics": [
        { "value": "$1.2M", "label": "Year 1 Seed", "delta": "+48%" },
        { "value": "$4.8M", "label": "Year 2 Scale", "delta": "+300%" },
        { "value": "$12.4M", "label": "Year 3 Target", "delta": "+158%" }
      ]
    },
    {
      "patternId": "timeline-arc-growth",
      "eyebrow": "EXECUTION ROADMAP",
      "title": "Four Milestones to Category Lead",
      "steps": [
        { "index": "01", "date": "Q1", "title": "Core Launch", "detail": "Ship v1 platform to 40 design partners." },
        { "index": "02", "date": "Q2", "title": "Workflow API", "detail": "Launch automated team sync and exports." },
        { "index": "03", "date": "Q3", "title": "Global Rollout", "detail": "Expand EMEA and APAC distribution." },
        { "index": "04", "date": "Q4", "title": "Enterprise Tier", "detail": "SOC2 compliance and multi-seat governance." }
      ]
    }
  ]
}
\`\`\``;
}

/**
 * Generates an agent-ready single-pattern prompt (just like uistacks.dev component prompts)
 * embedding exact 1920x1080 bounding-box coordinates and tokens for a single curated pattern.
 */
export function buildSinglePatternPrompt(spec: PatternSpec, slide: GeneratedSlide): string {
  const matrixBoxes = slide.elements.map((el) => ({
    id: el.id,
    role: el.role,
    tier: el.tier,
    fill: el.fillType,
    rect_1920x1080: { x: Math.round(el.x), y: Math.round(el.y), w: Math.round(el.w), h: Math.round(el.h) },
    pct: {
      x: `${((el.x / 1920) * 100).toFixed(1)}%`,
      y: `${((el.y / 1080) * 100).toFixed(1)}%`,
      w: `${((el.w / 1920) * 100).toFixed(1)}%`,
      h: `${((el.h / 1080) * 100).toFixed(1)}%`,
    },
  }));

  return `# MODULA PATTERN SPEC — ${spec.name} (${spec.id})

Use this exact editorial spatial matrix to render a single 16:9 slide (1920x1080) or include it inside a Modula Deck JSON.

## DESIGN THEORY METADATA
- Pattern ID: ${spec.id}
- Communication Intent: ${spec.intent}
- Grid System: ${spec.gridTheory}
- Target Whitespace: ${spec.whitespaceTarget}
- Anti-AI-Slop Rule: ${spec.antiSlopRule}
- Word Budget: Headline <= ${spec.slotBudget.headlineMaxWords}w | Subtitle <= ${spec.slotBudget.subtitleMaxWords}w | Items: ${spec.slotBudget.itemsMin}-${spec.slotBudget.itemsMax}

## ACTIVE VISUAL DNA TOKENS (60-30-10)
- Style: ${slide.dna.aesthetic} | Surface: ${slide.dna.surfaceStyle} | Radius: ${slide.dna.cornerRadius}px
- Ground (60%): ${slide.dna.palette.background}
- Surface (30%): ${slide.dna.palette.surface} (Border: ${slide.dna.palette.border})
- Accent (10%): ${slide.dna.palette.accent}
- Typography: Heading "${slide.dna.headingFont}" / Body "${slide.dna.bodyFont}"

## SPATIAL COORDINATE MATRIX (1920x1080)
\`\`\`json
${JSON.stringify(matrixBoxes, null, 2)}
\`\`\``;
}

/**
 * Extracts and repairs JSON even if the user accidentally copied conversational AI text around it.
 */
function extractJsonPayload(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1. Prefer fenced ```json ... ``` or ``` ... ``` block
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  // 2. Slice from outermost { ... } or [ ... ]
  const firstBrace = candidate.indexOf('{');
  const firstBracket = candidate.indexOf('[');
  const start =
    firstBrace === -1
      ? firstBracket
      : firstBracket === -1
      ? firstBrace
      : Math.min(firstBrace, firstBracket);
  if (start === -1) return null;

  const isArray = candidate[start] === '[';
  const end = candidate.lastIndexOf(isArray ? ']' : '}');
  if (end <= start) return null;

  candidate = candidate.slice(start, end + 1);
  // 3. Remove trailing commas before } or ] (common LLM syntax slip)
  candidate = candidate.replace(/,\s*([}\]])/g, '$1');
  return candidate;
}

function resolvePatternForAiSlide(input: AiDeckSlideInput, index: number): PatternSpec {
  if (input.patternId) {
    const exact = getPatternById(input.patternId);
    if (exact) return exact;

    // Fuzzy substring match on patternId
    const lower = input.patternId.toLowerCase();
    const fuzzy = CURATED_PATTERNS.find(
      (p) => lower.includes(p.id) || p.id.includes(lower) || lower.includes(p.category)
    );
    if (fuzzy) return fuzzy;
  }

  if (input.archetype) {
    const byArch = CURATED_PATTERNS.filter((p) => p.archetype === input.archetype);
    if (byArch.length > 0) return byArch[index % byArch.length];
  }

  // Infer from provided fields
  if (input.quote) return getPatternById('quote-metric-spotlight') || CURATED_PATTERNS[0];
  if (input.columns && input.columns.length >= 2)
    return getPatternById('comparison-split-columns') || CURATED_PATTERNS[0];
  if (input.steps && input.steps.length >= 2)
    return getPatternById('timeline-horizontal-rail') || CURATED_PATTERNS[0];
  if (input.metrics && input.metrics.length >= 2)
    return getPatternById('infographic-staircase-kpi') || CURATED_PATTERNS[0];
  if (index === 0) return getPatternById('cover-color-mosaic') || CURATED_PATTERNS[0];

  return getPatternById('content-thesis-evidence') || CURATED_PATTERNS[0];
}

/**
 * Injects AI-authored semantic text & structured data into Modula's calculated 1920x1080 elements
 * without disturbing grid alignment, coordinates, or typography hierarchy.
 */
function hydrateElementsWithAiContent(
  elements: LayoutElement[],
  input: AiDeckSlideInput,
  fallbackBrand?: string
): LayoutElement[] {
  const metrics = input.metrics || [];
  const steps = input.steps || [];
  const columns = input.columns || [];
  const items = input.items || [];
  const bullets = input.bullets || [];

  let metricCursor = 0;
  let stepCursor = 0;
  let colCursor = 0;
  let itemCursor = 0;
  let textCardCursor = 0;

  return elements.map((el) => {
    const c = { ...el.content };

    // Header / Hero text slots
    if (el.role === 'header' || el.role === 'hero-text') {
      if (input.eyebrow) c.eyebrow = input.eyebrow;
      if (input.title) c.title = input.title;
      if (input.subtitle) c.subtitle = input.subtitle;
      if (input.body) c.body = input.body;
      if (input.brandName || fallbackBrand) c.brandName = input.brandName || fallbackBrand;
      if (input.ctaPrimary) c.ctaPrimary = input.ctaPrimary;
      if (input.ctaSecondary) c.ctaSecondary = input.ctaSecondary;
      if (bullets.length > 0 && el.role === 'hero-text') c.bullets = bullets;
    }

    // Divider numeral
    if (el.role === 'divider-numeral') {
      if (input.chapterNumber) c.metricValue = input.chapterNumber;
      if (input.title) c.title = input.title;
      if (input.subtitle) c.subtitle = input.subtitle;
      if (input.eyebrow) c.eyebrow = input.eyebrow;
    }

    // Quote block
    if (el.role === 'quote-block') {
      if (input.quote || input.title) c.title = input.quote || input.title;
      if (input.author) c.author = input.author;
      if (input.authorRole) c.authorRole = input.authorRole;
      if (input.eyebrow) c.eyebrow = input.eyebrow;
    }

    // Closing CTA block
    if (el.role === 'cta-block') {
      if (input.title) c.title = input.title;
      if (input.subtitle) c.subtitle = input.subtitle;
      if (input.eyebrow) c.eyebrow = input.eyebrow;
      if (input.ctaPrimary) c.ctaPrimary = input.ctaPrimary;
      if (input.ctaSecondary) c.ctaSecondary = input.ctaSecondary;
    }

    // Metric / Micro stat / Big stat mosaic
    if (el.role === 'metric-kpi' || el.role === 'micro-stat' || el.role === 'big-stat-mosaic') {
      const m = (metrics[metricCursor] || items[metricCursor]) as
        | { value?: string; label?: string; title?: string; delta?: string; detail?: string }
        | undefined;
      if (m) {
        if (m.value) c.metricValue = m.value;
        if (m.label) c.metricLabel = m.label;
        else if (m.title) c.metricLabel = m.title;
        if (m.delta) c.metricDelta = m.delta;
        if (m.detail) c.body = m.detail;
        metricCursor++;
      }
    }

    // Staircase KPI
    if (el.role === 'staircase-kpi' && (metrics.length > 0 || steps.length > 0)) {
      const source = metrics.length > 0 ? metrics : steps;
      const count = Math.min(5, Math.max(3, source.length));
      c.staircaseSteps = source.slice(0, count).map((entry, idx) => ({
        value: ('value' in entry && entry.value) || `0${idx + 1}`,
        label: ('label' in entry ? entry.label : entry.title) || `Stage ${idx + 1}`,
        sublabel: 'delta' in entry ? entry.delta : 'detail' in entry ? entry.detail : undefined,
        heightPct: Math.round(34 + ((idx + 1) / count) * 66),
        highlighted: idx === count - 1,
      }));
    }

    // Curved Growth Arc
    if (el.role === 'arc-curve' && (steps.length > 0 || items.length > 0)) {
      const source: { index?: string; title: string; detail?: string }[] =
        steps.length > 0 ? steps : items;
      c.arcMilestones = source.slice(0, 5).map((st, idx) => ({
        index: st.index || String(idx + 1).padStart(2, '0'),
        label: st.title,
        detail: st.detail || '',
      }));
    }

    // Chart bars
    if (el.role === 'chart-bars' && metrics.length > 0) {
      c.bars = metrics.slice(0, 5).map((m, idx) => {
        const numeric = parseFloat(m.value.replace(/[^0-9.]/g, ''));
        return {
          label: m.label,
          value: Number.isFinite(numeric) ? Math.min(100, Math.max(18, numeric)) : 35 + idx * 15,
          displayValue: m.value,
        };
      });
    }

    // Funnel stage
    if (el.role === 'funnel-stage' && (metrics.length > 0 || steps.length > 0)) {
      const source = metrics.length > 0 ? metrics : steps;
      c.funnelStages = source.slice(0, 5).map((entry, idx) => ({
        stage: ('label' in entry ? entry.label : entry.title) || `Stage ${idx + 1}`,
        value: ('value' in entry && entry.value) || `${100 - idx * 20}%`,
        pct: Math.max(28, 100 - idx * 18),
        note: ('delta' in entry && entry.delta) || ('detail' in entry && entry.detail) || '',
      }));
    }

    // Timeline individual step cards
    if (el.role === 'timeline-step') {
      const st = steps[stepCursor] || items[stepCursor];
      if (st) {
        c.stepIndex = ('index' in st && st.index) || String(stepCursor + 1).padStart(2, '0');
        c.stepDate = ('date' in st && st.date) || `Phase ${stepCursor + 1}`;
        c.title = st.title;
        if (st.detail) c.body = st.detail;
        stepCursor++;
      }
    }

    // Gantt roadmap
    if (el.role === 'gantt-track' && steps.length > 0) {
      c.ganttRows = steps.slice(0, 5).map((st, idx) => ({
        phase: st.index || `0${idx + 1}`,
        title: st.title,
        startPct: Math.min(60, idx * 16),
        spanPct: Math.max(24, 42 - idx * 3),
        tag: st.date || `Q${(idx % 4) + 1}`,
        highlighted: idx === steps.length - 1,
      }));
    }

    // Agenda list
    if (el.role === 'list-agenda' && (steps.length > 0 || items.length > 0)) {
      const source: { index?: string; title: string; detail?: string }[] =
        steps.length > 0 ? steps : items;
      c.agendaItems = source.slice(0, 6).map((it, idx) => ({
        number: it.index || String(idx + 1).padStart(2, '0'),
        title: it.title,
        detail: it.detail || '',
      }));
    }

    // Comparison columns
    if (el.role === 'comparison-col') {
      const col = columns[colCursor];
      if (col) {
        if (col.eyebrow) c.eyebrow = col.eyebrow;
        c.title = col.title;
        if (col.body) c.body = col.body;
        if (col.bullets && col.bullets.length > 0) c.bullets = col.bullets;
        colCursor++;
      }
    }

    // Comparison table
    if (el.role === 'comparison-table' && columns.length >= 2) {
      c.tableHeaders = ['Criterion', ...columns.map((col) => col.title)];
      const maxRows = Math.min(
        5,
        Math.max(...columns.map((col) => col.bullets?.length || 0), 3)
      );
      c.tableRows = Array.from({ length: maxRows }, (_, rIdx) => ({
        criterion: items[rIdx]?.title || `Dimension 0${rIdx + 1}`,
        values: columns.map((col) => col.bullets?.[rIdx] || 'Included'),
      }));
    }

    // Icon feature cards
    if (el.role === 'icon-feature-card') {
      const it = items[itemCursor] || steps[itemCursor];
      if (it) {
        c.title = it.title;
        if (it.detail) c.body = it.detail;
        itemCursor++;
      }
    }

    // Generic text cards (takeaways, evidence columns, highlights)
    if (el.role === 'text-card') {
      const it = (items[textCardCursor] || steps[textCardCursor] || columns[textCardCursor]) as
        | { eyebrow?: string; title: string; detail?: string; body?: string; bullets?: string[] }
        | undefined;
      if (it) {
        if (it.eyebrow) c.eyebrow = it.eyebrow;
        c.title = it.title;
        if (it.detail) c.body = it.detail;
        else if (it.body) c.body = it.body;
        if (Array.isArray(it.bullets)) c.bullets = it.bullets;
        textCardCursor++;
      } else if (bullets[textCardCursor]) {
        c.title = bullets[textCardCursor];
        textCardCursor++;
      }
    }

    // Brand logo card
    if (el.role === 'brand-logo' && (input.brandName || fallbackBrand)) {
      c.brandName = input.brandName || fallbackBrand;
    }

    return { ...el, content: c };
  });
}

/**
 * Compiles pasted AI JSON output (from ChatGPT, Claude, Gemini, or Cursor)
 * into a complete, studio-ready multi-slide Modula deck ready for PPTX, Local HTML, and Figma SVG export.
 */
export function compileAiDeckOutput(rawText: string, fallbackDNA: VisualDNA): CompileResult {
  const extracted = extractJsonPayload(rawText);
  if (!extracted) {
    return {
      ok: false,
      error:
        'Could not detect a JSON deck block. Copy the entire code block from ChatGPT, Claude, or Gemini and paste it here.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extracted);
  } catch {
    return {
      ok: false,
      error:
        'The pasted JSON appears incomplete or truncated. Make sure the AI finished generating the entire code block before copying.',
    };
  }

  let payload: AiDeckPayload;
  if (Array.isArray(parsed)) {
    payload = { slides: parsed as AiDeckSlideInput[] };
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as AiDeckPayload).slides)) {
    payload = parsed as AiDeckPayload;
  } else if (parsed && typeof parsed === 'object' && ('patternId' in parsed || 'title' in parsed)) {
    payload = { slides: [parsed as AiDeckSlideInput] };
  } else {
    return {
      ok: false,
      error:
        'JSON parsed cleanly, but no "slides" array was found. Use the Modula AI Brain prompt so the AI returns the modula_deck_v1 format.',
    };
  }

  if (payload.slides.length === 0) {
    return { ok: false, error: 'The "slides" array is empty. Include at least 1 slide.' };
  }

  // Resolve cohesive Deck Visual DNA
  let deckDNA: VisualDNA = structuredClone(fallbackDNA);
  if (payload.style && VALID_STYLES.includes(payload.style)) {
    deckDNA = buildNativeStyleDNA(payload.style, 0);
  }
  if (Array.isArray(payload.brandHex) && payload.brandHex.length > 0) {
    const cleanHex = payload.brandHex
      .filter((h) => typeof h === 'string' && /^#[0-9a-fA-F]{6}$/.test(h.trim()))
      .slice(0, 3);
    if (cleanHex.length > 0) {
      deckDNA = {
        ...deckDNA,
        colorMode: 'custom',
        customBrandHex: cleanHex,
        palette: resolvePalette('custom', deckDNA.aesthetic, 0, cleanHex),
      };
    }
  }
  if (payload.headingFont) {
    deckDNA.headingFont = payload.headingFont;
    loadGoogleFont(payload.headingFont);
  }
  if (payload.bodyFont) {
    deckDNA.bodyFont = payload.bodyFont;
    loadGoogleFont(payload.bodyFont);
  }

  const compiledSlides: GeneratedSlide[] = payload.slides.slice(0, 24).map((slideInput, idx) => {
    const spec = resolvePatternForAiSlide(slideInput, idx);
    const inferredCount =
      slideInput.steps?.length ||
      slideInput.metrics?.length ||
      slideInput.items?.length ||
      slideInput.columns?.length ||
      undefined;

    const baseSlide = instantiatePatternSlide(spec, deckDNA, {
      customTitle: slideInput.title,
      brandName: slideInput.brandName || payload.brandName,
      itemCount: inferredCount,
      chapterNumber: slideInput.chapterNumber || String(idx + 1).padStart(2, '0'),
      seed: spec.previewSeed + idx * 97,
      slideId: `ai-slide-${Date.now()}-${idx}`,
    });

    const hydratedElements = hydrateElementsWithAiContent(
      baseSlide.elements,
      slideInput,
      payload.brandName
    );

    return {
      ...baseSlide,
      name: slideInput.title ? slideInput.title.slice(0, 34) : spec.name,
      specimenMode: false,
      elements: hydratedElements,
    };
  });

  return {
    ok: true,
    slides: compiledSlides,
    deckDNA,
    deckTitle: payload.deckTitle || 'AI Compiled Editorial Deck',
    matchedCount: compiledSlides.length,
  };
}

export const SAMPLE_AI_DECK_JSON = JSON.stringify(
  {
    schema: 'modula_deck_v1',
    deckTitle: 'Lumen Energy — Series A Briefing',
    brandName: 'LUMEN',
    style: 'swiss-brutalist',
    slides: [
      {
        patternId: 'cover-color-mosaic',
        eyebrow: 'SERIES A INVESTOR BRIEFING · 2026',
        title: 'Grid-Scale Battery Intelligence',
        subtitle: 'Autonomous dispatch software cutting industrial peak energy costs by 42%.',
      },
      {
        patternId: 'content-icon-matrix',
        eyebrow: 'PLATFORM ARCHITECTURE',
        title: 'Six Core Capabilities Built for Utilities',
        subtitle: 'Engineered for sub-second load balancing across distributed microgrids.',
        items: [
          { title: 'Predictive Dispatch', detail: '15-minute price forecasting with 98.4% accuracy.' },
          { title: 'Zero-Downtime Sync', detail: 'Direct Modbus and SCADA protocol bridge.' },
          { title: 'Battery Longevity', detail: 'Thermal-aware cycling extends cell life by 31%.' },
          { title: 'Carbon Telemetry', detail: 'Real-time Scope 2 emissions reporting per site.' },
          { title: 'Grid Arbitrage', detail: 'Automated wholesale bid execution at peak spikes.' },
          { title: 'Fleet Governance', detail: 'Unified audit trail across 400+ industrial assets.' },
        ],
      },
      {
        patternId: 'infographic-staircase-kpi',
        eyebrow: 'COMMERCIAL TRACTION',
        title: 'Compounding Annual Recurring Revenue',
        subtitle: 'Net dollar retention stands at 144% across Fortune 500 manufacturing plants.',
        metrics: [
          { value: '$1.4M', label: '2024 Seed', delta: '14 Sites' },
          { value: '$5.2M', label: '2025 Growth', delta: '68 Sites' },
          { value: '$14.8M', label: '2026 Run-Rate', delta: '210 Sites' },
          { value: '$36.0M', label: '2027 Target', delta: '500+ Sites' },
        ],
      },
      {
        patternId: 'timeline-arc-growth',
        eyebrow: '18-MONTH DEPLOYMENT PLAN',
        title: 'Scaling from Regional Pilots to National Grid',
        steps: [
          { index: '01', date: 'Q1 2026', title: 'ERCOT Expansion', detail: 'Onboard 90 cold-storage facilities.' },
          { index: '02', date: 'Q2 2026', title: 'Hardware SDK', detail: 'Native firmware for top 4 inverter OEMs.' },
          { index: '03', date: 'Q4 2026', title: 'EU Grid Entry', detail: 'Launch Germany and Nordics wholesale desk.' },
          { index: '04', date: 'Q2 2027', title: '1.2 GWh Managed', detail: 'Reach full autonomous fleet profitability.' },
        ],
      },
      {
        patternId: 'closing-cta-takeaways',
        eyebrow: 'SERIES A · $18M TARGET',
        title: 'Partner With Us to Modernize Energy',
        subtitle: 'Data room, live telemetry demo, and customer references ready on request.',
        ctaPrimary: 'founders@lumengrid.io',
        ctaSecondary: 'Schedule 20-Min Live Demo',
        items: [
          { title: 'Proven Economics', detail: '9-month payback for industrial customers.' },
          { title: 'Defensible Data Moat', detail: '4.2 billion telemetry points trained on real grids.' },
          { title: 'Immediate Deployment', detail: 'Zero hardware rip-and-replace required.' },
        ],
      },
    ],
  },
  null,
  2
);
