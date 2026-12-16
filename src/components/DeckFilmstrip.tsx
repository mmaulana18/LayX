import React, { useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
} from 'lucide-react';
import {
  CanvasMode,
  GeneratedSlide,
  LayoutStructure,
  SlideArchetype,
} from '../types/layout';
import { ARCHETYPE_META } from '../engine/layoutGenerator';
import { SlideCanvas } from './SlideCanvas';

interface DeckFilmstripProps {
  slides: GeneratedSlide[];
  activeSlideId: string;
  onSelectSlide: (id: string) => void;
  onAddSlide: (opts: {
    canvasMode: CanvasMode;
    archetype: SlideArchetype;
    structure: LayoutStructure;
    bentoCount?: number;
  }) => void;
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
  { label: 'Landing Page Hero', detail: '16:9 Web', canvasMode: 'landing', archetype: 'cover', structure: 'editorial' },
  { label: 'Brand Guidelines', detail: '16:9 Sheet', canvasMode: 'brand', archetype: 'content', structure: 'editorial' },
  { label: 'Custom Bento Slide', detail: '6-Box Bento', canvasMode: 'presentation', archetype: 'content', structure: 'bento', bentoCount: 6 },
];

export const DeckFilmstrip: React.FC<DeckFilmstripProps> = ({
  slides,
  activeSlideId,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
}) => {
  const [addOpen, setAddOpen] = useState(false);

  return (
    <div className="bg-bg border-t border-border px-4 py-3 shrink-0 relative">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-[12px] text-fg-muted">
          <span className="font-studio-display font-semibold text-fg">Deck Slides</span>
          <span aria-hidden="true">·</span>
          <span className="font-studio-mono">
            {slides.length} {slides.length === 1 ? 'slide' : 'slides'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-fg-subtle">New slides inherit Visual DNA automatically</span>
        </div>
      </div>

      <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
        {slides.map((slide, idx) => {
          const isActive = slide.id === activeSlideId;
          const num = String(idx + 1).padStart(2, '0');
          return (
            <div
              key={slide.id}
              className={`group relative shrink-0 w-[184px] rounded-md border transition-colors cursor-pointer ${
                isActive
                  ? 'border-fg bg-subtle'
                  : 'border-border bg-surface hover:border-border-strong'
              }`}
              onClick={() => onSelectSlide(slide.id)}
            >
              {/* Miniature 16:9 Live Preview */}
              <div className="p-1.5">
                <div className="rounded-[3px] overflow-hidden border border-border">
                  <SlideCanvas slide={slide} interactive={false} />
                </div>
              </div>

              {/* Slide Metadata & Quick Actions */}
              <div className="px-2 pb-1.5 flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-studio-mono text-[11px] font-semibold text-fg">
                      {num}
                    </span>
                    <span className="text-[11.5px] font-medium text-fg-muted truncate">
                      {slide.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-fg-subtle truncate">
                    {slide.overrideDNA ? 'Custom DNA' : 'Inherited DNA'} ·{' '}
                    {slide.structure === 'bento'
                      ? `${slide.bentoCount}-Box`
                      : ARCHETYPE_META[slide.archetype].shortLabel}
                  </div>
                </div>

                {/* Hover slide controls */}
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

        {/* + Add Slide Trigger */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setAddOpen((prev) => !prev)}
            className="w-[152px] h-full min-h-[126px] rounded-md border border-dashed border-border-strong hover:border-fg hover:bg-subtle flex flex-col items-center justify-center gap-1.5 text-fg-muted hover:text-fg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="text-[12.5px] font-medium">Add Slide</span>
            <span className="text-[10.5px] text-fg-subtle">Inherits DNA</span>
          </button>
        </div>
      </div>

      {/* Add Slide Archetype Picker Popover */}
      {addOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setAddOpen(false)}
          />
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
                  <span className="text-[12px] font-medium text-fg truncate">
                    {preset.label}
                  </span>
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
