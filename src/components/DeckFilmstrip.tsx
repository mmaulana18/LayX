import React, { useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Minimize2,
  Maximize2,
  EyeOff,
} from 'lucide-react';
import {
  CanvasMode,
  GeneratedSlide,
  LayoutStructure,
  SlideArchetype,
} from '../types/layout';
import { ARCHETYPE_META } from '../engine/layoutGenerator';
import { SlideCanvas } from './SlideCanvas';

export type FilmstripMode = 'hidden' | 'compact' | 'normal';

interface DeckFilmstripProps {
  slides: GeneratedSlide[];
  activeSlideId: string;
  mode: FilmstripMode;
  onChangeMode: (mode: FilmstripMode) => void;
  onSelectSlide: (id: string) => void;
  onAddSlide: (opts: {
    canvasMode: CanvasMode;
    archetype: SlideArchetype;
    structure: LayoutStructure;
    bentoCount?: number;
  }) => void;
  onAddBlankSlide?: () => void;
  onDuplicateSlide: (id: string) => void;
  onDeleteSlide: (id: string) => void;
  onMoveSlide: (id: string, direction: -1 | 1) => void;
}

const QUICK_ADD_PRESETS: {
  label: string;
  detail: string;
  canvasMode: CanvasMode;
  archetype: SlideArchetype;
  structure: LayoutStructure;
  bentoCount?: number;
}[] = [
  { label: 'Cover Design', detail: 'Editorial', canvasMode: 'presentation', archetype: 'cover', structure: 'editorial' },
  { label: 'Agenda / TOC', detail: 'Editorial', canvasMode: 'presentation', archetype: 'agenda', structure: 'editorial' },
  { label: 'Main Content', detail: 'Editorial', canvasMode: 'presentation', archetype: 'content', structure: 'editorial' },
  { label: 'Infographic / Data', detail: '8-Box Bento', canvasMode: 'presentation', archetype: 'infographic', structure: 'bento', bentoCount: 8 },
  { label: 'Section Divider', detail: 'Editorial', canvasMode: 'presentation', archetype: 'divider', structure: 'editorial' },
  { label: 'Comparison Matrix', detail: 'Editorial', canvasMode: 'presentation', archetype: 'comparison', structure: 'editorial' },
  { label: 'Timeline / Roadmap', detail: 'Editorial', canvasMode: 'presentation', archetype: 'timeline', structure: 'editorial' },
  { label: 'Quote / Callout', detail: 'Editorial', canvasMode: 'presentation', archetype: 'quote', structure: 'editorial' },
  { label: 'Closing Statement', detail: 'Editorial', canvasMode: 'presentation', archetype: 'closing', structure: 'editorial' },
  { label: 'Landing Page Hero', detail: 'Web Hero', canvasMode: 'landing', archetype: 'cover', structure: 'editorial' },
  { label: 'Brand Guidelines', detail: 'Brand Sheet', canvasMode: 'brand', archetype: 'content', structure: 'editorial' },
  { label: 'Custom Bento Slide', detail: '6-Box Bento', canvasMode: 'presentation', archetype: 'content', structure: 'bento', bentoCount: 6 },
];

export const DeckFilmstrip: React.FC<DeckFilmstripProps> = ({
  slides,
  activeSlideId,
  mode,
  onChangeMode,
  onSelectSlide,
  onAddSlide,
  onAddBlankSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
}) => {
  const [addOpen, setAddOpen] = useState(false);

  if (mode === 'hidden') return null;

  const isCompact = mode === 'compact';

  return (
    <div
      className={`bg-bg border-t border-border shrink-0 relative ${
        isCompact ? 'px-3 py-1.5' : 'px-4 py-2.5'
      }`}
    >
      {/* Filmstrip Header Controls */}
      <div className={`flex items-center justify-between ${isCompact ? 'mb-1' : 'mb-2'}`}>
        <div className="flex items-center gap-2 text-[11.5px] text-fg-muted">
          <span className="font-studio-display font-semibold text-fg">Deck Slides</span>
          <span aria-hidden="true">·</span>
          <span className="font-studio-mono">
            {slides.length} {slides.length === 1 ? 'slide' : 'slides'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeMode(isCompact ? 'normal' : 'compact')}
            title={isCompact ? 'Expand slide previews' : 'Compact slide strip'}
            className="h-6 px-2 rounded text-[11px] font-medium text-fg-muted hover:text-fg hover:bg-subtle flex items-center gap-1 transition-colors"
          >
            {isCompact ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
            <span>{isCompact ? 'Expand' : 'Compact'}</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('hidden')}
            title="Hide deck slides bar"
            className="h-6 px-2 rounded text-[11px] font-medium text-fg-muted hover:text-fg hover:bg-subtle flex items-center gap-1 transition-colors"
          >
            <EyeOff className="w-3 h-3" />
            <span>Hide</span>
          </button>
        </div>
      </div>

      {/* Horizontal Slide Thumbnails */}
      <div className={`flex items-stretch overflow-x-auto pb-0.5 ${isCompact ? 'gap-2' : 'gap-3'}`}>
        {slides.map((slide, idx) => {
          const isActive = slide.id === activeSlideId;
          const num = String(idx + 1).padStart(2, '0');

          if (isCompact) {
            return (
              <div
                key={slide.id}
                onClick={() => onSelectSlide(slide.id)}
                title={`${num} · ${slide.name}`}
                className={`group relative shrink-0 w-[104px] rounded border transition-colors cursor-pointer p-1 ${
                  isActive
                    ? 'border-select bg-select-soft/40'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="rounded-[2px] overflow-hidden border border-border">
                  <SlideCanvas slide={slide} interactive={false} />
                </div>
                <span className="absolute top-1.5 left-1.5 px-1 py-0.2 rounded bg-inverse/85 text-inverse-fg font-studio-mono text-[9.5px] font-semibold">
                  {num}
                </span>
                {/* Compact hover delete/dup */}
                <div
                  className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-surface/95 rounded border border-border p-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onDuplicateSlide(slide.id)}
                    title="Duplicate"
                    className="p-0.5 text-fg-muted hover:text-fg"
                  >
                    <Copy className="w-2.5 h-2.5" />
                  </button>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSlide(slide.id)}
                      title="Delete"
                      className="p-0.5 text-fg-muted hover:text-danger"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div
              key={slide.id}
              className={`group relative shrink-0 w-[166px] rounded-md border transition-colors cursor-pointer ${
                isActive
                  ? 'border-fg bg-subtle'
                  : 'border-border bg-surface hover:border-border-strong'
              }`}
              onClick={() => onSelectSlide(slide.id)}
            >
              <div className="p-1.5">
                <div className="rounded-[3px] overflow-hidden border border-border">
                  <SlideCanvas slide={slide} interactive={false} />
                </div>
              </div>

              <div className="px-2 pb-1.5 flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-studio-mono text-[10.5px] font-semibold text-fg">
                      {num}
                    </span>
                    <span className="text-[11px] font-medium text-fg-muted truncate">
                      {slide.name}
                    </span>
                  </div>
                  <div className="text-[9.5px] text-fg-subtle truncate">
                    {slide.structure === 'bento'
                      ? `${slide.bentoCount}-Box`
                      : ARCHETYPE_META[slide.archetype].shortLabel}
                  </div>
                </div>

                <div
                  className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => onMoveSlide(slide.id, -1)}
                      title="Move Left"
                      className="p-1 rounded hover:bg-muted text-fg-muted"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                  )}
                  {idx < slides.length - 1 && (
                    <button
                      type="button"
                      onClick={() => onMoveSlide(slide.id, 1)}
                      title="Move Right"
                      className="p-1 rounded hover:bg-muted text-fg-muted"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDuplicateSlide(slide.id)}
                    title="Duplicate Slide"
                    className="p-1 rounded hover:bg-muted text-fg-muted"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSlide(slide.id)}
                      title="Delete Slide"
                      className="p-1 rounded hover:bg-danger-soft text-danger"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* + Add Blank Slide Quick Trigger */}
        {onAddBlankSlide && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={onAddBlankSlide}
              title="Add an empty Blank Canvas slide"
              className={`rounded-md border border-dashed border-border-strong hover:border-select hover:bg-subtle flex flex-col items-center justify-center gap-1 text-fg-muted hover:text-fg transition-colors ${
                isCompact ? 'w-[76px] h-full min-h-[58px]' : 'w-[120px] h-full min-h-[112px]'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span className={isCompact ? 'text-[10.5px] font-medium' : 'text-[12px] font-medium'}>
                Blank
              </span>
            </button>
          </div>
        )}

        {/* + Add Slide Trigger */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setAddOpen((prev) => !prev)}
            title="Add new template slide"
            className={`rounded-md border border-dashed border-border-strong hover:border-fg hover:bg-subtle flex flex-col items-center justify-center gap-1 text-fg-muted hover:text-fg transition-colors ${
              isCompact ? 'w-[76px] h-full min-h-[58px]' : 'w-[136px] h-full min-h-[112px]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span className={isCompact ? 'text-[10.5px] font-medium' : 'text-[12px] font-medium'}>
              {isCompact ? 'Template' : 'Add Slide'}
            </span>
          </button>
        </div>
      </div>

      {/* Add Slide Archetype Picker Popover */}
      {addOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAddOpen(false)} />
          <div className="absolute bottom-full mb-2 left-4 z-50 w-[440px] max-w-[calc(100vw-2rem)] bg-raised border border-border rounded-lg shadow-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-fg" />
                <h3 className="font-studio-display text-[13px] font-semibold text-fg">
                  Add New Slide to Deck
                </h3>
              </div>
              <span className="text-[11px] text-fg-subtle">Inherits current Visual DNA</span>
            </div>
            {onAddBlankSlide && (
              <button
                type="button"
                onClick={() => {
                  onAddBlankSlide();
                  setAddOpen(false);
                }}
                className="w-full mb-2.5 flex items-center justify-between px-3 py-2 rounded-md bg-inverse text-inverse-fg hover:opacity-90 text-left transition-opacity"
              >
                <span className="text-[12px] font-semibold">Blank Canvas Slide</span>
                <span className="font-studio-mono text-[10.5px] opacity-80">Empty · Free Design</span>
              </button>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_ADD_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    onAddSlide({
                      canvasMode: preset.canvasMode,
                      archetype: preset.archetype,
                      structure: preset.structure,
                      bentoCount: preset.bentoCount,
                    });
                    setAddOpen(false);
                  }}
                  className="flex items-center justify-between px-3 py-2 rounded-md border border-border hover:border-fg hover:bg-subtle text-left transition-colors"
                >
                  <span className="text-[12px] font-medium text-fg truncate">{preset.label}</span>
                  <span className="font-studio-mono text-[10.5px] text-fg-subtle shrink-0 ml-2">
                    {preset.detail}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
