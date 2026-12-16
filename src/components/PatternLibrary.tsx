import React, { useMemo, useState } from 'react';
import {
  Search,
  Copy,
  Check,
  Plus,
  Shuffle,
  ArrowUpRight,
  Code2,
  X,
  ScanLine,
  FileCode2,
  Image as ImageIcon,
} from 'lucide-react';
import { AestheticStyle, GeneratedSlide, VisualDNA } from '../types/layout';
import {
  buildNativeStyleDNA,
  CURATED_PATTERNS,
  instantiatePatternSlide,
  PATTERN_CATEGORIES,
  PatternCategory,
  PatternSpec,
} from '../engine/patternRegistry';
import { buildSinglePatternPrompt } from '../engine/aiBridge';
import { WORLD_STYLE_PRESETS } from '../engine/colorEngine';
import {
  copySlideSvgToClipboard,
  exportSlideToFigmaSvg,
  exportSlideToPng,
} from '../engine/webAndFigmaExporter';
import { SlideCanvas } from './SlideCanvas';

interface PatternLibraryProps {
  deckDNA: VisualDNA;
  onChangeDeckStyle: (style: AestheticStyle) => void;
  onUsePattern: (slide: GeneratedSlide, applyDNA: boolean) => void;
  onRemixPattern: (spec: PatternSpec, dna: VisualDNA) => void;
  onAddPatternToDeck: (slide: GeneratedSlide) => void;
}

export const PatternLibrary: React.FC<PatternLibraryProps> = ({
  deckDNA,
  onChangeDeckStyle,
  onUsePattern,
  onRemixPattern,
  onAddPatternToDeck,
}) => {
  const [category, setCategory] = useState<PatternCategory>('all');
  const [query, setQuery] = useState('');
  const [useMyDNA, setUseMyDNA] = useState(true);
  const [inspectedPatternId, setInspectedPatternId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'preview' | 'matrix' | 'ai'>('preview');
  const [inspectorXRay, setInspectorXRay] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCardSvgId, setCopiedCardSvgId] = useState<string | null>(null);
  const [svgCopied, setSvgCopied] = useState(false);

  const filteredPatterns = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURATED_PATTERNS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.intent.toLowerCase().includes(q) ||
        p.gridTheory.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const renderedItems = useMemo(() => {
    return filteredPatterns.map((spec) => {
      const targetDNA = useMyDNA
        ? deckDNA
        : buildNativeStyleDNA(spec.recommendedStyle, spec.previewSeed);
      const slide = instantiatePatternSlide(spec, targetDNA);
      return { spec, slide, dna: targetDNA };
    });
  }, [filteredPatterns, useMyDNA, deckDNA]);

  const inspectedItem = useMemo(() => {
    if (!inspectedPatternId) return null;
    const found = renderedItems.find((item) => item.spec.id === inspectedPatternId);
    if (found) return found;
    const fallbackSpec = CURATED_PATTERNS.find((p) => p.id === inspectedPatternId);
    if (!fallbackSpec) return null;
    const targetDNA = useMyDNA
      ? deckDNA
      : buildNativeStyleDNA(fallbackSpec.recommendedStyle, fallbackSpec.previewSeed);
    return {
      spec: fallbackSpec,
      dna: targetDNA,
      slide: instantiatePatternSlide(fallbackSpec, targetDNA),
    };
  }, [inspectedPatternId, renderedItems, useMyDNA, deckDNA]);

  const handleCopyPrompt = async (spec: PatternSpec, slide: GeneratedSlide) => {
    const prompt = buildSinglePatternPrompt(spec, slide);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(spec.id);
      setTimeout(() => setCopiedId((prev) => (prev === spec.id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleCopyCardSvg = async (specId: string, slide: GeneratedSlide) => {
    const ok = await copySlideSvgToClipboard(slide, 0);
    if (ok) {
      setCopiedCardSvgId(specId);
      setTimeout(() => setCopiedCardSvgId((prev) => (prev === specId ? null : prev)), 1800);
    }
  };

  const handleCopyFigmaSvg = async (slide: GeneratedSlide) => {
    const ok = await copySlideSvgToClipboard(slide, 0);
    if (ok) {
      setSvgCopied(true);
      setTimeout(() => setSvgCopied(false), 1800);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden bg-canvas">
      {/* LEFT CATEGORY RAIL */}
      <aside className="w-[232px] shrink-0 bg-bg border-r border-border flex flex-col overflow-hidden">
        <div className="p-3.5 border-b border-border">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-fg-subtle absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter patterns..."
              className="w-full h-8 pl-8 pr-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg placeholder:text-fg-subtle focus:outline-none focus:border-select"
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {PATTERN_CATEGORIES.map((cat) => {
            const count =
              cat.id === 'all'
                ? CURATED_PATTERNS.length
                : CURATED_PATTERNS.filter((p) => p.category === cat.id).length;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`w-full px-2.5 py-2 rounded-md text-[12.5px] flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-inverse text-inverse-fg font-medium'
                    : 'text-fg-muted hover:text-fg hover:bg-subtle'
                }`}
              >
                <span className="truncate">{cat.label}</span>
                <span
                  className={`font-studio-mono text-[11px] tabular-nums ${
                    active ? 'text-inverse-fg/75' : 'text-fg-subtle'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-border text-[11.5px] text-fg-subtle space-y-1">
          <div className="font-medium text-fg">AI Registry Endpoints</div>
          <div className="font-studio-mono text-[11px] truncate">/llms.txt</div>
          <div className="font-studio-mono text-[11px] truncate">/registry/index.json</div>
        </div>
      </aside>

      {/* RIGHT CATALOG WORKSPACE */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Live Global Theme Bar */}
        <div className="shrink-0 bg-bg border-b border-border px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="font-studio-display text-[14.5px] font-semibold text-fg whitespace-nowrap">
              Editorial Pattern Registry
            </h1>
            <span className="text-fg-subtle" aria-hidden="true">·</span>
            <span className="font-studio-mono text-[12px] text-fg-muted tabular-nums whitespace-nowrap">
              {renderedItems.length} curated matrices
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Live Theme Toggle: Apply My Brand DNA across every card vs Native World Styles */}
            <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-border">
              <button
                type="button"
                onClick={() => setUseMyDNA(true)}
                className={`h-7 px-2.5 text-[12px] font-medium rounded transition-colors whitespace-nowrap ${
                  useMyDNA
                    ? 'bg-surface text-fg shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                Live Brand DNA
              </button>
              <button
                type="button"
                onClick={() => setUseMyDNA(false)}
                className={`h-7 px-2.5 text-[12px] font-medium rounded transition-colors whitespace-nowrap ${
                  !useMyDNA
                    ? 'bg-surface text-fg shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                Native Styles
              </button>
            </div>

            {useMyDNA && (
              <select
                aria-label="Global preview aesthetic"
                value={deckDNA.aesthetic}
                onChange={(e) => onChangeDeckStyle(e.target.value as AestheticStyle)}
                className="h-8 px-2.5 text-[12px] bg-surface border border-border rounded-md text-fg focus:outline-none focus:border-select"
              >
                {WORLD_STYLE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Scrollable 3-Column Pattern Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {renderedItems.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-border-strong rounded-lg bg-surface">
              <p className="text-[13.5px] font-medium text-fg">No patterns match "{query}"</p>
              <p className="text-[12px] text-fg-muted mt-1">
                Try clearing the search query or selecting All Patterns.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {renderedItems.map(({ spec, slide, dna }) => {
                const isCopied = copiedId === spec.id;
                return (
                  <article
                    key={spec.id}
                    className="group bg-surface border border-border hover:border-fg rounded-md overflow-hidden transition-colors flex flex-col"
                  >
                    {/* Live 16:9 Vector Canvas Thumbnail */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setInspectedPatternId(spec.id);
                        setInspectorTab('preview');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setInspectedPatternId(spec.id);
                          setInspectorTab('preview');
                        }
                      }}
                      className="relative w-full aspect-video cursor-pointer overflow-hidden border-b border-border focus-visible:outline-2 focus-visible:outline-select"
                    >
                      <SlideCanvas slide={slide} interactive={false} />
                      <div className="absolute inset-0 bg-inverse/0 group-hover:bg-inverse/8 transition-colors pointer-events-none" />
                    </div>

                    {/* Crisp Unboxed Metadata & Agent-First Controls */}
                    <div className="p-3.5 flex flex-col gap-2 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-studio-display text-[13px] font-semibold text-fg truncate">
                            {spec.name}
                          </h2>
                          <div className="font-studio-mono text-[11px] text-fg-subtle truncate mt-0.5">
                            {spec.id} · {spec.whitespaceTarget} air
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyCardSvg(spec.id, slide)}
                            title="Copy Editable 1920×1080 SVG — Paste straight into Figma"
                            className="h-7 px-2 rounded border border-border hover:border-fg text-fg-muted hover:text-fg text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
                          >
                            {copiedCardSvgId === spec.id ? (
                              <Check className="w-3 h-3 text-success" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedCardSvgId === spec.id ? 'Figma SVG' : 'SVG'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyPrompt(spec, slide)}
                            title="Copy Matrix Prompt for Claude / ChatGPT / Cursor"
                            className="h-7 px-2 rounded border border-border hover:border-fg text-fg-muted hover:text-fg text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
                          >
                            {isCopied ? (
                              <Check className="w-3 h-3 text-success" />
                            ) : (
                              <Code2 className="w-3 h-3" />
                            )}
                            <span>{isCopied ? 'Copied' : 'AI'}</span>
                          </button>
                        </div>
                      </div>

                      <p className="text-[12px] text-fg-muted leading-snug line-clamp-2 flex-1">
                        {spec.intent}
                      </p>

                      <div className="pt-1.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUsePattern(slide, !useMyDNA)}
                          className="flex-1 h-7 px-2.5 bg-inverse hover:opacity-90 text-inverse-fg text-[11.5px] font-medium rounded flex items-center justify-center gap-1 transition-opacity whitespace-nowrap"
                        >
                          <ArrowUpRight className="w-3 h-3" />
                          <span>Open Studio</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemixPattern(spec, dna)}
                          title="Generate a unique non-identical topological remix of this pattern"
                          className="h-7 px-2.5 bg-subtle hover:bg-muted text-fg text-[11.5px] font-medium rounded flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Remix</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onAddPatternToDeck(slide)}
                          title="Append directly to your deck"
                          className="h-7 px-2 border border-border hover:border-fg text-fg-muted hover:text-fg text-[11.5px] font-medium rounded flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Deck</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* AGENT-FIRST PATTERN INSPECTOR MODAL (Preview · Matrix Tokens · Copy for AI) */}
      {inspectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-6"
          onClick={() => setInspectedPatternId(null)}
        >
          <div
            className="w-full max-w-[1060px] max-h-[90vh] bg-surface border border-border rounded-lg shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Inspector Header */}
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-4 bg-bg">
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-studio-display text-[15px] font-semibold text-fg truncate">
                    {inspectedItem.spec.name}
                  </h2>
                  <span className="text-fg-subtle" aria-hidden="true">·</span>
                  <span className="font-studio-mono text-[12px] text-fg-muted truncate">
                    {inspectedItem.spec.id}
                  </span>
                </div>
                <p className="text-[12px] text-fg-muted truncate mt-0.5">
                  {inspectedItem.spec.gridTheory} · Whitespace {inspectedItem.spec.whitespaceTarget}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-border">
                  {(
                    [
                      { id: 'preview', label: 'Preview' },
                      { id: 'matrix', label: 'Matrix & Rules' },
                      { id: 'ai', label: 'Copy for AI' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInspectorTab(t.id)}
                      className={`h-7 px-2.5 text-[12px] font-medium rounded transition-colors whitespace-nowrap ${
                        inspectorTab === t.id
                          ? 'bg-surface text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setInspectedPatternId(null)}
                  className="h-8 w-8 rounded-md flex items-center justify-center text-fg-muted hover:text-fg hover:bg-subtle transition-colors"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inspector Content */}
            <div className="flex-1 overflow-y-auto p-5 bg-canvas">
              {inspectorTab === 'preview' && (
                <div className="space-y-3">
                  <div className="w-full aspect-video rounded-md overflow-hidden border border-border shadow-md">
                    <SlideCanvas
                      slide={inspectedItem.slide}
                      showXRay={inspectorXRay}
                      interactive={false}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setInspectorXRay((v) => !v)}
                      className={`h-8 px-3 text-[12px] font-medium rounded-md border flex items-center gap-1.5 transition-colors ${
                        inspectorXRay
                          ? 'bg-select-soft border-select text-select-text'
                          : 'bg-surface border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      <ScanLine className="w-3.5 h-3.5" />
                      <span>Design X-Ray</span>
                    </button>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleCopyFigmaSvg(inspectedItem.slide)}
                        className="h-8 px-3 bg-surface border border-border hover:border-fg text-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors"
                      >
                        {svgCopied ? (
                          <Check className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{svgCopied ? 'SVG Copied for Figma' : 'Copy Figma SVG'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => exportSlideToFigmaSvg(inspectedItem.slide, 0)}
                        className="h-8 px-3 bg-surface border border-border hover:border-fg text-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors"
                      >
                        <FileCode2 className="w-3.5 h-3.5" />
                        <span>.svg</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => exportSlideToPng(inspectedItem.slide, 0)}
                        className="h-8 px-3 bg-surface border border-border hover:border-fg text-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>.png</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onUsePattern(inspectedItem.slide, !useMyDNA);
                          setInspectedPatternId(null);
                        }}
                        className="h-8 px-3.5 bg-select hover:opacity-90 text-white text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-opacity"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Edit in Studio</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {inspectorTab === 'matrix' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-4 bg-surface border border-border rounded-md space-y-1">
                      <div className="text-[11px] font-studio-mono text-fg-subtle uppercase">
                        Grid & Proportion
                      </div>
                      <div className="text-[13px] font-medium text-fg">
                        {inspectedItem.spec.gridTheory}
                      </div>
                    </div>
                    <div className="p-4 bg-surface border border-border rounded-md space-y-1">
                      <div className="text-[11px] font-studio-mono text-fg-subtle uppercase">
                        Word & Slot Budget
                      </div>
                      <div className="font-studio-mono text-[12.5px] text-fg">
                        Headline ≤ {inspectedItem.spec.slotBudget.headlineMaxWords}w · Sub ≤{' '}
                        {inspectedItem.spec.slotBudget.subtitleMaxWords}w · Items{' '}
                        {inspectedItem.spec.slotBudget.itemsMin}–
                        {inspectedItem.spec.slotBudget.itemsMax}
                      </div>
                    </div>
                    <div className="p-4 bg-surface border border-border rounded-md space-y-1">
                      <div className="text-[11px] font-studio-mono text-fg-subtle uppercase">
                        Anti-AI-Slop Guardrail
                      </div>
                      <div className="text-[12.5px] text-fg-muted leading-snug">
                        {inspectedItem.spec.antiSlopRule}
                      </div>
                    </div>
                  </div>

                  <div className="bg-surface border border-border rounded-md overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-border flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-fg">
                        1920 × 1080 Bounding-Box Matrix
                      </span>
                      <span className="font-studio-mono text-fg-subtle">
                        {inspectedItem.slide.elements.length} vector layers
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-subtle text-fg-muted border-b border-border">
                          <tr>
                            <th className="px-4 py-2 font-medium">Role</th>
                            <th className="px-4 py-2 font-medium">Tier</th>
                            <th className="px-4 py-2 font-medium">Fill Token</th>
                            <th className="px-4 py-2 font-medium font-studio-mono">X / Y (px)</th>
                            <th className="px-4 py-2 font-medium font-studio-mono">W × H (px)</th>
                            <th className="px-4 py-2 font-medium font-studio-mono">Area</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border font-studio-mono text-[11.5px]">
                          {inspectedItem.slide.elements.map((el) => (
                            <tr key={el.id} className="text-fg">
                              <td className="px-4 py-2 font-medium">{el.role}</td>
                              <td className="px-4 py-2 text-fg-muted">{el.tier}</td>
                              <td className="px-4 py-2 text-fg-muted">{el.fillType}</td>
                              <td className="px-4 py-2">
                                {Math.round(el.x)}, {Math.round(el.y)}
                              </td>
                              <td className="px-4 py-2">
                                {Math.round(el.w)} × {Math.round(el.h)}
                              </td>
                              <td className="px-4 py-2 text-fg-muted">
                                {Math.round(((el.w * el.h) / (1920 * 1080)) * 100)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {inspectorTab === 'ai' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12.5px] text-fg-muted">
                      Hand this exact matrix spec to ChatGPT, Claude, Gemini, or Cursor so the AI
                      obeys this layout geometry and design tokens.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPrompt(inspectedItem.spec, inspectedItem.slide)
                      }
                      className="h-8 px-3.5 bg-select hover:opacity-90 text-white text-[12px] font-medium rounded-md flex items-center gap-1.5 shrink-0"
                    >
                      {copiedId === inspectedItem.spec.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedId === inspectedItem.spec.id ? 'Copied to Clipboard' : 'Copy AI Spec'}
                      </span>
                    </button>
                  </div>
                  <pre className="p-4 bg-surface border border-border rounded-md font-studio-mono text-[11.5px] text-fg overflow-x-auto leading-relaxed whitespace-pre-wrap">
                    {buildSinglePatternPrompt(inspectedItem.spec, inspectedItem.slide)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
