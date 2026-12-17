import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  LayoutGrid,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { GeneratedSlide } from '../types/layout';
import { SlideCanvas } from './SlideCanvas';
import { computeDeckPageNumbers } from '../engine/pageNumberEngine';

interface LivePresentationProps {
  slides: GeneratedSlide[];
  initialSlideId: string;
  onClose: (lastSlideId: string) => void;
}

export const LivePresentation: React.FC<LivePresentationProps> = ({
  slides,
  initialSlideId,
  onClose,
}) => {
  const initialIndex = Math.max(
    0,
    slides.findIndex((s) => s.id === initialSlideId)
  );
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [showOverview, setShowOverview] = useState(false);
  const [laserEnabled, setLaserEnabled] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [hudVisible, setHudVisible] = useState(true);
  const hideTimerRef = useRef<number | null>(null);

  const currentSlide = slides[currentIndex] || slides[0];
  const progressPct = slides.length > 0 ? ((currentIndex + 1) / slides.length) * 100 : 100;
  const deckPageNumbers = computeDeckPageNumbers(slides);

  const bumpHud = useCallback(() => {
    setHudVisible(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setHudVisible(false);
    }, 2400);
  }, []);

  const handleExit = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose(currentSlide?.id || initialSlideId);
  }, [currentSlide?.id, initialSlideId, onClose]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((i) => Math.min(slides.length - 1, i + 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setCurrentIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    bumpHud();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [bumpHud]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showOverview) {
          setShowOverview(false);
        } else {
          handleExit();
        }
        return;
      }

      if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowOverview((v) => !v);
        bumpHud();
        return;
      }

      if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setLaserEnabled((v) => !v);
        bumpHud();
        return;
      }

      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
        bumpHud();
        return;
      }

      if (showOverview) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'Backspace') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        setCurrentIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setCurrentIndex(Math.max(0, slides.length - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [bumpHud, goNext, goPrev, handleExit, showOverview, slides.length, toggleFullscreen]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    bumpHud();
    if (laserEnabled) {
      setLaserPos({ x: e.clientX, y: e.clientY });
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#07080A] flex flex-col select-none ${
        laserEnabled && !showOverview ? 'cursor-none' : ''
      }`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setLaserPos(null)}
    >
      {/* Ultra-thin Progress Hairline */}
      <div className="fixed top-0 left-0 right-0 h-[2px] bg-white/10 z-50 pointer-events-none">
        <div
          className="h-full bg-white/80 transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main 16:9 Cinema Stage */}
      {!showOverview ? (
        <div
          className="flex-1 w-full h-full flex items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (laserEnabled) return;
            const ratio = e.clientX / window.innerWidth;
            if (ratio < 0.28) goPrev();
            else goNext();
          }}
        >
          {currentSlide && (
            <SlideCanvas
              slide={currentSlide}
              interactive={false}
              fitContainer={true}
              frameless={true}
              pageNumberText={deckPageNumbers[currentSlide.id] || null}
            />
          )}
        </div>
      ) : (
        /* Slide Overview Grid */
        <div className="flex-1 overflow-y-auto px-8 py-14">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex items-center justify-between text-white">
              <div>
                <h2 className="font-studio-display text-[20px] font-semibold tracking-tight">
                  Slide Overview
                </h2>
                <p className="text-[13px] text-white/55">
                  Select any slide to jump directly into Live Presentation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOverview(false)}
                className="h-9 px-3.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-[12.5px] font-medium transition-colors"
              >
                Back to Slide
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {slides.map((s, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowOverview(false);
                    }}
                    className={`group text-left rounded-lg overflow-hidden border-2 transition-all bg-[#121418] ${
                      isActive
                        ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/30'
                        : 'border-white/10 hover:border-white/40'
                    }`}
                  >
                    <div className="w-full aspect-video overflow-hidden">
                      <SlideCanvas
                        slide={s}
                        interactive={false}
                        fitContainer={false}
                        pageNumberText={deckPageNumbers[s.id] || null}
                      />
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between text-[12px] text-white/80">
                      <span className="truncate font-medium">{s.name}</span>
                      <span className="font-studio-mono text-[11px] text-white/50 ml-2 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Presenter Laser Pointer */}
      {laserEnabled && !showOverview && laserPos && (
        <div
          className="fixed pointer-events-none z-50"
          style={{
            left: `${laserPos.x}px`,
            top: `${laserPos.y}px`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-[#EF4444] shadow-[0_0_16px_5px_rgba(239,68,68,0.75)]" />
        </div>
      )}

      {/* Auto-Hiding Presenter Control Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#111315]/92 border border-white/12 text-white shadow-2xl backdrop-blur-md transition-opacity duration-200 ${
          hudVisible || showOverview ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={goPrev}
          disabled={currentIndex === 0}
          title="Previous Slide (Left Arrow)"
          className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-white/12 disabled:opacity-30 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="px-2 font-studio-mono text-[12px] font-medium tabular-nums text-white/90 whitespace-nowrap">
          {String(currentIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={goNext}
          disabled={currentIndex >= slides.length - 1}
          title="Next Slide (Right Arrow / Space)"
          className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-white/12 disabled:opacity-30 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-white/15 mx-1" />

        <button
          type="button"
          onClick={() => setShowOverview((v) => !v)}
          title="Slide Overview Grid (G)"
          className={`h-8 px-2.5 rounded-md flex items-center gap-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
            showOverview ? 'bg-white text-[#111315]' : 'hover:bg-white/12 text-white/85'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Grid</span>
        </button>

        <button
          type="button"
          onClick={() => setLaserEnabled((v) => !v)}
          title="Toggle Laser Pointer (L)"
          className={`h-8 px-2.5 rounded-md flex items-center gap-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
            laserEnabled
              ? 'bg-[#EF4444] text-white'
              : 'hover:bg-white/12 text-white/85'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Laser</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title="Toggle Fullscreen (F)"
          className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-white/12 text-white/85 transition-colors"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="h-4 w-px bg-white/15 mx-1" />

        <button
          type="button"
          onClick={handleExit}
          title="Exit Presentation (Esc)"
          className="h-8 px-2.5 rounded-md flex items-center gap-1 text-[12px] font-medium hover:bg-white/12 text-white/85 transition-colors whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
      </div>
    </div>
  );
};
