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
    <div className="bg-white border-t border-[#E4E6EB] px-4 py-3 shrink-0 relative">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-[12px] text-[#525866]">
          <span className="font-studio-display font-semibold text-[#111315]">Deck Slides</span>
          <span aria-hidden="true">·</span>
          <span className="font-studio-mono">
            {slides.length} {slides.length === 1 ? 'slide' : 'slides'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#6B7280]">New slides inherit Visual DNA automatically</span>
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
                  ? 'border-[#111315] bg-[#F8F9FA]'
                  : 'border-[#E4E6EB] bg-white hover:border-[#9CA3AF]'
              }`}
              onClick={() => onSelectSlide(slide.id)}
            >
              {/* Miniature 16:9 Live Preview */}
              <div className="p-1.5">
                <div className="rounded-[3px] overflow-hidden border border-[#E4E6EB]">
                  <SlideCanvas slide={slide} interactive={false} />
                </div>
              </div>

              {/* Slide Metadata & Quick Actions */}
              <div className="px-2 pb-1.5 flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-studio-mono text-[11px] font-semibold text-[#111315]">
                      {num}
                    </span>
                    <span className="text-[11.5px] font-medium text-[#374151] truncate">
                      {slide.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#6B7280] truncate">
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
                      className="p-1 rounded hover:bg-[#E9ECF0] text-[#525866]"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                  )}
                  {idx < slides.length - 1 && (
                    <button
                      type="button"
                      onClick={() => onMoveSlide(slide.id, 1)}
                      title="Move Right"
                      className="p-1 rounded hover:bg-[#E9ECF0] text-[#525866]"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDuplicateSlide(slide.id)}
                    title="Duplicate Slide"
                    className="p-1 rounded hover:bg-[#E9ECF0] text-[#525866]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSlide(slide.id)}
                      title="Delete Slide"
                      className="p-1 rounded hover:bg-[#FEE2E2] text-[#DC2626]"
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
            className="w-[152px] h-full min-h-[126px] rounded-md border border-dashed border-[#C7CDD6] hover:border-[#111315] hover:bg-[#F8F9FA] flex flex-col items-center justify-center gap-1.5 text-[#374151] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="text-[12.5px] font-medium">Add Slide</span>
            <span className="text-[10.5px] text-[#6B7280]">Inherits DNA</span>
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
          <div className="absolute bottom-full mb-2 left-4 z-50 w-[440px] max-w-[calc(100vw-2rem)] bg-white border border-[#D8DCE3] rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#111315]" />
                <h3 className="font-studio-display text-[13px] font-semibold text-[#111315]">
                  Add New Slide to Deck
                </h3>
              </div>
              <span className="text-[11px] text-[#6B7280]">Inherits current Visual DNA</span>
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
                  className="flex items-center justify-between px-3 py-2 rounded-md border border-[#ECEEF2] hover:border-[#111315] hover:bg-[#F8F9FA] text-left transition-colors"
                >
                  <span className="text-[12px] font-medium text-[#111315] truncate">
                    {preset.label}
                  </span>
                  <span className="font-studio-mono text-[10.5px] text-[#6B7280] shrink-0 ml-2">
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
