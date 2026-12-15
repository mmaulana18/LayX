import React from 'react';
import { Plus, RefreshCw, ArrowUpRight, Palette } from 'lucide-react';
import { ExploreWallCard } from '../engine/layoutGenerator';
import { SlideCanvas } from './SlideCanvas';

interface ExploreWallProps {
  contextLabel: string;
  cards: ExploreWallCard[];
  exploreWorldStyles: boolean;
  onToggleWorldStyles: (val: boolean) => void;
  onRefreshWall: () => void;
  onLoadMore: () => void;
  onUseLayoutOnly: (card: ExploreWallCard) => void;
  onApplyWithStyle: (card: ExploreWallCard) => void;
  onAddToDeck: (card: ExploreWallCard) => void;
}

export const ExploreWall: React.FC<ExploreWallProps> = ({
  contextLabel,
  cards,
  exploreWorldStyles,
  onToggleWorldStyles,
  onRefreshWall,
  onLoadMore,
  onUseLayoutOnly,
  onApplyWithStyle,
  onAddToDeck,
}) => {
  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F4F5F7]">
      {/* Discovery Wall Control Strip */}
      <div className="shrink-0 px-6 py-3 bg-white border-b border-[#E4E6EB] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-studio-display text-[14px] font-semibold text-[#111315] whitespace-nowrap">
            Explore Wall
          </h2>
          <span className="text-[#9CA3AF]" aria-hidden="true">·</span>
          <span className="text-[12.5px] text-[#525866] truncate">
            {contextLabel}
          </span>
          <span className="text-[#9CA3AF]" aria-hidden="true">·</span>
          <span className="font-studio-mono text-[12px] text-[#6B7280] tabular-nums whitespace-nowrap">
            {cards.length} unique layouts
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Functional Segmented Filter: World Styles vs Current Brand DNA */}
          <div className="flex items-center gap-1 p-0.5 bg-[#F4F5F7] rounded-md">
            <button
              type="button"
              onClick={() => onToggleWorldStyles(true)}
              className={`h-7 px-2.5 text-[12px] font-medium rounded transition-colors whitespace-nowrap ${
                exploreWorldStyles
                  ? 'bg-white text-[#111315] shadow-xs'
                  : 'text-[#525866] hover:text-[#111315]'
              }`}
            >
              World Styles
            </button>
            <button
              type="button"
              onClick={() => onToggleWorldStyles(false)}
              className={`h-7 px-2.5 text-[12px] font-medium rounded transition-colors whitespace-nowrap ${
                !exploreWorldStyles
                  ? 'bg-white text-[#111315] shadow-xs'
                  : 'text-[#525866] hover:text-[#111315]'
              }`}
            >
              Match My DNA
            </button>
          </div>

          <button
            type="button"
            onClick={onRefreshWall}
            className="h-8 px-3 bg-[#111315] hover:bg-[#23272E] text-white text-[12px] font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Generate 9 Fresh</span>
          </button>
        </div>
      </div>

      {/* Scrollable 3-Column Visual Discovery Grid */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {cards.map((card, idx) => (
            <article
              key={card.slide.id}
              className="group bg-white border border-[#E2E5EA] hover:border-[#111315] rounded-md overflow-hidden transition-colors flex flex-col"
            >
              {/* Live 16:9 Interactive Preview Thumbnail */}
              <div
                role="button"
                tabIndex={0}
                onClick={() =>
                  exploreWorldStyles ? onApplyWithStyle(card) : onUseLayoutOnly(card)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (exploreWorldStyles) onApplyWithStyle(card);
                    else onUseLayoutOnly(card);
                  }
                }}
                className="relative w-full aspect-video cursor-pointer overflow-hidden border-b border-[#ECEEF2] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <SlideCanvas slide={card.slide} interactive={false} />
                <div className="absolute inset-0 bg-[#111315]/0 group-hover:bg-[#111315]/8 transition-colors pointer-events-none" />
              </div>

              {/* Quiet Unboxed Metadata + Crisp Studio Actions */}
              <div className="px-3.5 py-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 text-[11.5px] text-[#525866] min-w-0 truncate">
                    <span className="font-studio-mono text-[#6B7280] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-medium text-[#111315] truncate">{card.styleLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{card.structureLabel}</span>
                  </div>
                </div>

                <div className="text-[11.5px] text-[#6B7280] truncate">
                  {card.slide.variantLabel}
                </div>

                <div className="pt-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUseLayoutOnly(card)}
                    className="flex-1 h-7 px-2.5 bg-[#F4F5F7] hover:bg-[#E5E8EE] text-[#111315] text-[11.5px] font-medium rounded flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <ArrowUpRight className="w-3 h-3" />
                    <span>Use Layout</span>
                  </button>

                  {exploreWorldStyles && (
                    <button
                      type="button"
                      onClick={() => onApplyWithStyle(card)}
                      className="flex-1 h-7 px-2.5 bg-[#111315] hover:bg-[#23272E] text-white text-[11.5px] font-medium rounded flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <Palette className="w-3 h-3" />
                      <span>Use + Style</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onAddToDeck(card)}
                    title="Add directly as a new slide in the deck"
                    className="h-7 px-2 border border-[#E2E5EA] hover:border-[#111315] text-[#374151] hover:text-[#111315] text-[11.5px] font-medium rounded flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Deck</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Infinite Discovery Continuation */}
        <div className="mt-6 mb-2 flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            className="h-9 px-5 bg-white hover:bg-[#111315] text-[#111315] hover:text-white border border-[#D8DCE3] hover:border-[#111315] text-[12.5px] font-medium rounded-md flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Load 9 More Unique Layouts</span>
          </button>
        </div>
      </div>
    </div>
  );
};
