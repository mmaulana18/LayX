import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Play,
  Download,
  Globe,
  FileCode2,
  ArrowUpRight,
  Sparkles,
  AlertCircle,
  Printer,
  Layers,
} from 'lucide-react';
import { AestheticStyle, GeneratedSlide, VisualDNA } from '../types/layout';
import {
  AiPromptOutputMode,
  buildAiBrainPrompt,
  compileAiDeckOutput,
  SAMPLE_AI_DECK_JSON,
} from '../engine/aiBridge';
import { WORLD_STYLE_PRESETS } from '../engine/colorEngine';
import { exportSlidesToPptx } from '../engine/pptxExporter';
import {
  copyDeckSvgToClipboard,
  exportDeckToFigmaSvg,
  exportSlidesToHtmlDeck,
  exportSlidesToPdfPrint,
} from '../engine/webAndFigmaExporter';
import { SlideCanvas } from './SlideCanvas';

interface AiDeckCompilerProps {
  deckDNA: VisualDNA;
  onApplyCompiledDeck: (slides: GeneratedSlide[], deckDNA: VisualDNA) => void;
}

export const AiDeckCompiler: React.FC<AiDeckCompilerProps> = ({
  deckDNA,
  onApplyCompiledDeck,
}) => {
  const [topic, setTopic] = useState('');
  const [brandName, setBrandName] = useState('MODULA');
  const [slideCount, setSlideCount] = useState(6);
  const [promptMode, setPromptMode] = useState<AiPromptOutputMode>('modula-json');
  const [preferredStyle, setPreferredStyle] = useState<AestheticStyle>(deckDNA.aesthetic);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const [rawAiOutput, setRawAiOutput] = useState('');
  const [compileError, setCompileError] = useState<string | null>(null);
  const [compiledDeck, setCompiledDeck] = useState<{
    slides: GeneratedSlide[];
    dna: VisualDNA;
    title: string;
  } | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const effectiveDNA = useMemo<VisualDNA>(
    () => ({
      ...deckDNA,
      aesthetic: preferredStyle,
    }),
    [deckDNA, preferredStyle]
  );

  const generatedPrompt = useMemo(
    () =>
      buildAiBrainPrompt({
        mode: promptMode,
        topic,
        slideCount,
        dna: effectiveDNA,
        brandName,
      }),
    [promptMode, topic, slideCount, effectiveDNA, brandName]
  );

  const handleCopyBrain = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCompile = (inputOverride?: string) => {
    const source = inputOverride !== undefined ? inputOverride : rawAiOutput;
    const result = compileAiDeckOutput(source, effectiveDNA);
    if (!result.ok || !result.slides || !result.deckDNA) {
      setCompileError(result.error || 'Unable to compile pasted output.');
      setCompiledDeck(null);
      return;
    }
    setCompileError(null);
    setCompiledDeck({
      slides: result.slides,
      dna: result.deckDNA,
      title: result.deckTitle || 'AI Compiled Deck',
    });
  };

  const handleLoadDemo = () => {
    setRawAiOutput(SAMPLE_AI_DECK_JSON);
    handleCompile(SAMPLE_AI_DECK_JSON);
  };

  const handleExportPptx = async () => {
    if (!compiledDeck) return;
    setExportStatus('Building PPTX...');
    try {
      await exportSlidesToPptx(compiledDeck.slides, 'modula-ai-compiled-deck');
      setExportStatus('PPTX Downloaded');
    } finally {
      setTimeout(() => setExportStatus(null), 1800);
    }
  };

  const handleExportHtml = () => {
    if (!compiledDeck) return;
    exportSlidesToHtmlDeck(compiledDeck.slides, compiledDeck.title);
    setExportStatus('Local Web Deck Downloaded');
    setTimeout(() => setExportStatus(null), 1800);
  };

  const handleCopyDeckFigmaSvg = async () => {
    if (!compiledDeck || compiledDeck.slides.length === 0) return;
    const ok = await copyDeckSvgToClipboard(compiledDeck.slides);
    if (ok) {
      setExportStatus(`All ${compiledDeck.slides.length} Slides Copied — Paste in Figma`);
      setTimeout(() => setExportStatus(null), 2200);
    }
  };

  const handleDownloadDeckSvg = () => {
    if (!compiledDeck) return;
    exportDeckToFigmaSvg(compiledDeck.slides);
    setExportStatus('Figma Deck SVG Downloaded');
    setTimeout(() => setExportStatus(null), 1800);
  };

  const handleExportPdf = () => {
    if (!compiledDeck) return;
    exportSlidesToPdfPrint(compiledDeck.slides, compiledDeck.title);
    setExportStatus('Print-to-PDF Ready');
    setTimeout(() => setExportStatus(null), 1800);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-canvas">
      <div className="max-w-[1380px] mx-auto px-6 py-6 space-y-6">
        {/* Clean Editorial Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h1 className="font-studio-display text-[20px] font-semibold text-fg tracking-tight">
              AI Presentation Brain & Multi-Format Compiler
            </h1>
            <p className="text-[13px] text-fg-muted max-w-2xl">
              Use ChatGPT, Claude, Gemini, or Cursor for your content—grounded strictly in
              Modula&apos;s design theory matrix so output never looks like AI slop. Paste the AI
              code below to compile directly into Editable PPTX, Offline Local HTML, or Figma SVG.
            </p>
          </div>

          <div className="font-studio-mono text-[11.5px] text-fg-subtle">
            Zero AI fees · Bring Your Own AI · /llms.txt ready
          </div>
        </div>

        {/* 2-STEP WORKBENCH */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* STEP 1: COPY MODULA AI BRAIN */}
          <section className="bg-surface border border-border rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-border bg-bg flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-studio-mono text-[12px] font-semibold text-select-text">
                  01
                </span>
                <h2 className="font-studio-display text-[14px] font-semibold text-fg">
                  Copy Modula AI Brain
                </h2>
              </div>

              <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-border">
                <button
                  type="button"
                  onClick={() => setPromptMode('modula-json')}
                  className={`h-7 px-2.5 text-[11.5px] font-medium rounded transition-colors whitespace-nowrap ${
                    promptMode === 'modula-json'
                      ? 'bg-surface text-fg shadow-xs'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  Deck JSON (PPTX/Web/Figma)
                </button>
                <button
                  type="button"
                  onClick={() => setPromptMode('direct-html')}
                  className={`h-7 px-2.5 text-[11.5px] font-medium rounded transition-colors whitespace-nowrap ${
                    promptMode === 'direct-html'
                      ? 'bg-surface text-fg shadow-xs'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  Direct HTML Spec
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="ai-topic-input" className="block text-[12px] font-medium text-fg-muted">
                  Presentation Topic or Raw Notes (optional — you can also type it directly in your AI)
                </label>
                <textarea
                  id="ai-topic-input"
                  rows={3}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Series A pitch deck for an autonomous energy dispatch platform cutting factory peak costs by 42%..."
                  className="w-full px-3 py-2 text-[12.5px] bg-subtle border border-border rounded-md text-fg placeholder:text-fg-subtle focus:outline-none focus:border-select resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="ai-brand-input" className="block text-[12px] font-medium text-fg-muted">
                    Brand Wordmark
                  </label>
                  <input
                    id="ai-brand-input"
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ai-slides-select" className="block text-[12px] font-medium text-fg-muted">
                    Slide Count
                  </label>
                  <select
                    id="ai-slides-select"
                    value={slideCount}
                    onChange={(e) => setSlideCount(Number(e.target.value))}
                    className="w-full h-9 px-2.5 font-studio-mono text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                  >
                    {[4, 5, 6, 8, 10, 12].map((n) => (
                      <option key={n} value={n}>
                        {n} Slides
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ai-style-select" className="block text-[12px] font-medium text-fg-muted">
                    Design Movement
                  </label>
                  <select
                    id="ai-style-select"
                    value={preferredStyle}
                    onChange={(e) => setPreferredStyle(e.target.value as AestheticStyle)}
                    className="w-full h-9 px-2.5 text-[12.5px] bg-subtle border border-border rounded-md text-fg focus:outline-none focus:border-select"
                  >
                    {WORLD_STYLE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[11.5px] text-fg-subtle">
                  Embeds all 33 curated Pattern IDs + anti-slop guardrails
                </span>
                <button
                  type="button"
                  onClick={handleCopyBrain}
                  className="h-9 px-4 bg-select hover:opacity-90 text-white text-[12.5px] font-medium rounded-md flex items-center gap-2 transition-opacity shrink-0"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrompt ? 'Brain Prompt Copied' : 'Copy AI Brain Prompt'}</span>
                </button>
              </div>

              <pre className="h-[260px] overflow-y-auto p-3.5 bg-subtle border border-border rounded-md font-studio-mono text-[11px] text-fg-muted leading-relaxed whitespace-pre-wrap">
                {generatedPrompt}
              </pre>
            </div>
          </section>

          {/* STEP 2: PASTE AI OUTPUT & COMPILE */}
          <section className="bg-surface border border-border rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-border bg-bg flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-studio-mono text-[12px] font-semibold text-select-text">
                  02
                </span>
                <h2 className="font-studio-display text-[14px] font-semibold text-fg">
                  Paste AI Output &amp; Compile Presentation
                </h2>
              </div>

              <button
                type="button"
                onClick={handleLoadDemo}
                className="h-7 px-2.5 bg-subtle hover:bg-muted text-fg text-[11.5px] font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3" />
                <span>Load 5-Slide Demo</span>
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="ai-paste-area" className="block text-[12px] font-medium text-fg-muted">
                  Paste response from ChatGPT, Claude, Gemini, or Cursor (surrounding chat text is
                  cleaned automatically)
                </label>
                <textarea
                  id="ai-paste-area"
                  rows={12}
                  value={rawAiOutput}
                  onChange={(e) => setRawAiOutput(e.target.value)}
                  placeholder={'{\n  "schema": "modula_deck_v1",\n  "deckTitle": "Your Presentation",\n  "slides": [ ... ]\n}'}
                  className="w-full p-3.5 font-studio-mono text-[11.5px] bg-subtle border border-border rounded-md text-fg placeholder:text-fg-subtle focus:outline-none focus:border-select resize-y leading-relaxed"
                />
              </div>

              {compileError && (
                <div className="px-3.5 py-2.5 rounded-md bg-danger-soft border border-danger/30 text-danger text-[12px] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{compileError}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-fg-subtle">
                  Compiles locally in browser · 100% editable vector geometry
                </span>
                <button
                  type="button"
                  onClick={() => handleCompile()}
                  disabled={!rawAiOutput.trim()}
                  className="h-9 px-4 bg-inverse hover:opacity-90 disabled:opacity-40 text-inverse-fg text-[12.5px] font-medium rounded-md flex items-center gap-2 transition-opacity shrink-0"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Compile Deck</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* COMPILED DECK PREVIEW & MULTI-FORMAT EXPORT STAGE */}
        {compiledDeck && (
          <section className="bg-surface border border-border rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border bg-bg flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-studio-display text-[14px] font-semibold text-fg truncate">
                  {compiledDeck.title}
                </span>
                <span className="text-fg-subtle" aria-hidden="true">·</span>
                <span className="font-studio-mono text-[12px] text-fg-muted tabular-nums">
                  {compiledDeck.slides.length} slides compiled
                </span>
                {exportStatus && (
                  <>
                    <span className="text-fg-subtle" aria-hidden="true">·</span>
                    <span className="text-[12px] font-medium text-success">{exportStatus}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => onApplyCompiledDeck(compiledDeck.slides, compiledDeck.dna)}
                  className="h-8 px-3.5 bg-select hover:opacity-90 text-white text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-opacity"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Open in Studio Canvas</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPptx}
                  className="h-8 px-3 bg-inverse hover:opacity-90 text-inverse-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-opacity"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PPTX (Canva / PowerPoint)</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyDeckFigmaSvg}
                  className="h-8 px-3 bg-surface border border-border hover:border-fg text-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 text-select" />
                  <span>Copy All for Figma</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadDeckSvg}
                  className="h-8 px-3 bg-surface border border-border hover:border-fg text-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Deck .svg</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="h-8 px-3 bg-surface border border-border hover:border-fg text-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportHtml}
                  className="h-8 px-3 bg-surface border border-border hover:border-fg text-fg text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Local Web (.html)</span>
                </button>
              </div>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 bg-canvas">
              {compiledDeck.slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="bg-surface border border-border rounded-md overflow-hidden"
                >
                  <div className="aspect-video border-b border-border">
                    <SlideCanvas slide={slide} interactive={false} />
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between text-[11.5px]">
                    <span className="font-medium text-fg truncate">
                      <span className="font-studio-mono text-fg-subtle mr-1.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {slide.name}
                    </span>
                    <span className="font-studio-mono text-[10.5px] text-fg-subtle shrink-0 ml-2">
                      16:9
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
