import React, { useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  BarChart3,
  Bold,
  BookmarkPlus,
  Check,
  Columns2,
  CopyPlus,
  Crop,
  FileCode2,
  Globe,
  Group,
  Hash,
  Image as ImageIcon,
  Italic,
  Layers,
  Lock,
  MoveUpRight,
  Palette,
  RotateCcw,
  Rows2,
  Scissors,
  Sparkles,
  Square,
  Trash2,
  Underline,
  Ungroup,
  Wand2,
  X,
} from 'lucide-react';
import {
  ColorPaletteLayoutStyle,
  ElementContent,
  ElementEffects,
  ElementFillType,
  GeneratedSlide,
  GradientFillConfig,
  GradientKind,
  LayoutElement,
  SavedColorPalette,
  SwatchLabelPosition,
  TableStyleConfig,
  TextCaseMode,
} from '../types/layout';
import { CURATED_FONT_PAIRINGS } from '../engine/typographyEngine';
import {
  CURATED_PALETTE_BOX_PRESETS,
  createDefaultPaletteBoxConfig,
  getPaletteSwatchMeta,
  normalizeHex6,
} from '../engine/colorPaletteBoxEngine';
import {
  GRADIENT_PRESETS,
  createDefaultGradient,
} from '../engine/gradientEngine';
import { FREE_ICON_CATALOG } from '../engine/freeElementCatalog';
import { MAX_EDITABLE_SVG_COLORS } from '../engine/customSvgVectorEngine';
import { hasActiveCrop, isCroppableElement } from '../engine/assetCropEngine';
import { resolveElementSurfaceHex } from '../engine/colorSpecimenEngine';
import {
  DEFAULT_DROP_SHADOW,
  DEFAULT_INNER_SHADOW,
  DEFAULT_STROKE_EFFECT,
  ESSENTIAL_EFFECT_PRESETS,
  hasActiveEffects,
} from '../engine/effectsEngine';
import { canDetachBoxAndText } from '../engine/layerSystemEngine';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export interface PropertyInspectorProps {
  slide: GeneratedSlide;
  selectedElements: LayoutElement[];
  elementFontChoices: string[];
  croppingElementId: string | null;
  isRemovingBg: boolean;
  isTrimmingAsset: boolean;
  viewMode?: 'properties' | 'effects';
  savedPalettes: SavedColorPalette[];
  onClose: () => void;
  onClearSelection: () => void;
  onNumericGeometryChange: (id: string, field: 'x' | 'y' | 'w' | 'h', val: number) => void;
  onPatchElement: (id: string, patch: Partial<LayoutElement>) => void;
  onPatchMultipleElements: (ids: string[], updater: (el: LayoutElement) => Partial<LayoutElement>) => void;
  onUpdateElementContent: (id: string, patch: Partial<ElementContent>) => void;
  onUpdateElementFill: (id: string, fill: ElementFillType) => void;
  onUpdateElementCustomColor: (id: string, hex: string) => void;
  onConvertBoxToPalette: (id: string, count?: number, layout?: ColorPaletteLayoutStyle) => void;
  onConvertSelectedSwatchesToMode: (mode: 'shape' | 'photo-frame') => void;
  onReflowSelectedSwatches: (opts: {
    layout?: ColorPaletteLayoutStyle;
    count?: number;
    gap?: number;
    radius?: number;
    colors?: string[];
    labelPosition?: SwatchLabelPosition;
  }) => void;
  onSaveColorPalette: (name: string, colors: string[]) => void;
  onApplyPaletteColorsToSlide: (colors: string[], name?: string) => void;
  onApplyPaletteColorsToAllSlides: (colors: string[], name?: string) => void;
  onDetachElementText: (id: string) => void;
  onDetachElementLayers: (id: string) => void;
  onSplitElement: (id: string, direction: 'horizontal' | 'vertical') => void;
  onArrangeElements: (op: 'front' | 'forward' | 'backward' | 'back', ids?: string[]) => void;
  onAlignElements: (
    op:
      | 'left'
      | 'center-h'
      | 'right'
      | 'top'
      | 'center-v'
      | 'bottom'
      | 'distribute-h'
      | 'distribute-v',
    ids?: string[]
  ) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onRunRemoveBg: (id: string, tolerance: number) => void;
  onRestoreBg: (id: string) => void;
  onUpdateTableStructure: (id: string, op: 'add-row' | 'del-row' | 'add-col' | 'del-col') => void;
  onUpdateSvgVectorColor: (id: string, origHex: string, nextHex: string) => void;
  onResetSvgVectorColors: (id: string) => void;
  onUploadSvgFile: (file: File, targetElementId?: string) => void;
  onSetCroppingElementId: (id: string | null) => void;
  onAutoTrimElement: (id: string) => void;
  onResetElementCrop: (id: string) => void;
  onOpenChartsPanel: () => void;
  onChangeCanvasBackground: (hex: string | undefined, applyToAll?: boolean) => void;
  onChangeCanvasBackgroundGradient: (grad: GradientFillConfig | undefined, applyToAll?: boolean) => void;
  onPushHistory: () => void;
  onShowToast: (msg: string) => void;
}

const SectionLabel: React.FC<{ title: string; right?: React.ReactNode }> = ({ title, right }) => (
  <div className="flex items-center justify-between mb-2">
    <span className="text-[11px] font-semibold text-fg tracking-tight">{title}</span>
    {right}
  </div>
);

export const PropertyInspector: React.FC<PropertyInspectorProps> = ({
  slide,
  selectedElements,
  elementFontChoices,
  croppingElementId,
  isRemovingBg,
  isTrimmingAsset,
  viewMode = 'properties',
  savedPalettes,
  onClose,
  onNumericGeometryChange,
  onPatchElement,
  onPatchMultipleElements,
  onUpdateElementContent,
  onUpdateElementFill,
  onUpdateElementCustomColor,
  onConvertBoxToPalette,
  onConvertSelectedSwatchesToMode,
  onReflowSelectedSwatches,
  onSaveColorPalette,
  onApplyPaletteColorsToSlide,
  onApplyPaletteColorsToAllSlides,
  onDetachElementText,
  onDetachElementLayers,
  onSplitElement,
  onArrangeElements,
  onAlignElements,
  onGroupSelected,
  onUngroupSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onRunRemoveBg,
  onRestoreBg,
  onUpdateTableStructure,
  onUpdateSvgVectorColor,
  onResetSvgVectorColors,
  onUploadSvgFile,
  onSetCroppingElementId,
  onAutoTrimElement,
  onResetElementCrop,
  onOpenChartsPanel,
  onChangeCanvasBackground,
  onChangeCanvasBackgroundGradient,
  onPushHistory,
  onShowToast,
}) => {
  const [savePaletteName, setSavePaletteName] = useState('');
  const [savedJustNow, setSavedJustNow] = useState(false);

  if (selectedElements.length === 0) {
    const activeBgHex = normalizeHex6(slide.dna.palette.background);
    const activeBgGrad = slide.dna.backgroundGradient;
    const QUICK_BG_SWATCHES = [
      { label: 'Pure White', hex: '#FFFFFF' },
      { label: 'Warm Paper', hex: '#FAFAF8' },
      { label: 'Sand Stone', hex: '#F3F1EC' },
      { label: 'Cool Mist', hex: '#F1F5F9' },
      { label: 'Slate Ink', hex: '#18181B' },
      { label: 'Midnight', hex: '#0B1120' },
      { label: 'Pure Black', hex: '#000000' },
    ];

    if (viewMode === 'effects') {
      return (
        <aside className="w-[272px] shrink-0 bg-raised border-l border-border flex flex-col h-full select-none z-20">
          <div className="h-10 px-3.5 border-b border-border flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-fg-muted" />
              <span className="text-[12px] font-semibold text-fg">Effects &amp; Stroke</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              title="Hide Panel"
              className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-subtle border border-border flex items-center justify-center text-fg-subtle">
              <Sparkles className="w-4 h-4" />
            </div>
            <p className="text-[12px] font-medium text-fg">No object selected</p>
            <p className="text-[11px] text-fg-subtle leading-relaxed">
              Select any box, photo, swatch, or text on the canvas to apply Drop Shadow, Inner Shadow, Blur, or Border Stroke.
            </p>
          </div>
        </aside>
      );
    }

    return (
      <aside className="w-[272px] shrink-0 bg-raised border-l border-border flex flex-col h-full select-none z-20">
        <div className="h-10 px-3.5 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-fg-muted" />
            <span className="text-[12px] font-semibold text-fg">Canvas Background</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Hide Panel"
            className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {/* Main Background Color & Gradient */}
          <div className="p-3.5 space-y-3">
            <SectionLabel
              title="Slide Background"
              right={
                slide.dna.customBackgroundHex || activeBgGrad ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeCanvasBackground(undefined, false);
                      onChangeCanvasBackgroundGradient(undefined, false);
                    }}
                    className="text-[10.5px] text-fg-muted hover:text-fg"
                  >
                    Reset
                  </button>
                ) : undefined
              }
            />

            {/* Color Picker + Editable HEX */}
            <div className="flex items-center gap-1.5">
              <label
                title="Pick main canvas background color"
                className="h-8 w-8 rounded-md border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden shrink-0"
              >
                <input
                  type="color"
                  value={activeBgHex}
                  onFocus={onPushHistory}
                  onChange={(e) => onChangeCanvasBackground(e.target.value.toUpperCase(), false)}
                  className="w-8 h-8 border-0 bg-transparent cursor-pointer p-0"
                />
              </label>
              <input
                type="text"
                value={activeBgHex}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  if (/^#?[0-9A-Fa-f]{6}$/.test(raw)) {
                    onChangeCanvasBackground(normalizeHex6(raw), false);
                  }
                }}
                className="flex-1 h-8 px-2.5 rounded-md bg-subtle border border-border font-studio-mono text-[11.5px] font-semibold text-fg outline-none uppercase"
              />
            </div>

            {/* Quick Neutral / Paper / Dark Swatches */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {QUICK_BG_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  title={`${sw.label} (${sw.hex})`}
                  onClick={() => onChangeCanvasBackground(sw.hex, false)}
                  className={`h-6 w-6 rounded-md border transition-transform hover:scale-110 ${
                    !activeBgGrad && activeBgHex === sw.hex
                      ? 'border-select ring-1 ring-select'
                      : 'border-border'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>

            {/* Solid / Linear / Radial / Mesh Gradient */}
            <div className="space-y-2 pt-1">
              <div className="text-[10.5px] text-fg-subtle">Fill Mode</div>
              <div className="grid grid-cols-4 gap-1">
                {(['solid', 'linear', 'radial', 'mesh'] as const).map((kindOpt) => {
                  const active = kindOpt === 'solid' ? !activeBgGrad : activeBgGrad?.kind === kindOpt;
                  return (
                    <button
                      key={kindOpt}
                      type="button"
                      onClick={() => {
                        if (kindOpt === 'solid') {
                          onChangeCanvasBackgroundGradient(undefined, false);
                          return;
                        }
                        const base =
                          activeBgGrad || createDefaultGradient(slide.dna.palette.accent);
                        const nextStops =
                          kindOpt === 'mesh' && base.stops.length < 4
                            ? [
                                { color: activeBgHex, pos: 0 },
                                { color: slide.dna.palette.accentSoft, pos: 35 },
                                { color: slide.dna.palette.accent, pos: 70 },
                                { color: slide.dna.palette.surface, pos: 100 },
                              ]
                            : base.stops;
                        onChangeCanvasBackgroundGradient(
                          { ...base, kind: kindOpt as GradientKind, stops: nextStops },
                          false
                        );
                      }}
                      className={`h-6.5 rounded text-[10.5px] font-medium capitalize border transition-colors ${
                        active
                          ? 'bg-surface border-fg text-fg'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      {kindOpt}
                    </button>
                  );
                })}
              </div>

              {activeBgGrad && (
                <div className="space-y-2 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {activeBgGrad.stops.map((st, sIdx) => (
                        <label
                          key={sIdx}
                          title={`Stop ${sIdx + 1}: ${st.color}`}
                          className="h-6.5 w-6.5 rounded border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden"
                        >
                          <input
                            type="color"
                            value={normalizeHex6(st.color)}
                            onChange={(e) => {
                              const nextStops = activeBgGrad.stops.map((item, idx) =>
                                idx === sIdx
                                  ? { ...item, color: e.target.value.toUpperCase() }
                                  : item
                              );
                              onChangeCanvasBackgroundGradient(
                                { ...activeBgGrad, stops: nextStops },
                                false
                              );
                            }}
                            className="w-5.5 h-5.5 border-0 bg-transparent cursor-pointer p-0"
                          />
                        </label>
                      ))}
                    </div>
                    {activeBgGrad.kind === 'linear' && (
                      <label className="flex items-center gap-1 px-1.5 h-6.5 rounded bg-subtle border border-border font-studio-mono text-[10.5px]">
                        <input
                          type="number"
                          min={0}
                          max={360}
                          step={15}
                          value={activeBgGrad.angle}
                          onChange={(e) =>
                            onChangeCanvasBackgroundGradient(
                              {
                                ...activeBgGrad,
                                angle: ((Number(e.target.value) || 0) + 360) % 360,
                              },
                              false
                            )
                          }
                          className="w-8 bg-transparent text-fg outline-none tabular-nums"
                        />
                        <span className="text-fg-subtle">°</span>
                      </label>
                    )}
                  </div>
                  <select
                    value=""
                    onChange={(e) => {
                      const preset = GRADIENT_PRESETS.find((p) => p.id === e.target.value);
                      if (preset) {
                        onChangeCanvasBackgroundGradient(
                          structuredClone(preset.config) as GradientFillConfig,
                          false
                        );
                      }
                    }}
                    className="w-full h-7 px-2 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                  >
                    <option value="">Gradient Presets…</option>
                    {GRADIENT_PRESETS.map((gp) => (
                      <option key={gp.id} value={gp.id}>
                        {gp.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Apply Background to All Pages */}
            <button
              type="button"
              onClick={() => {
                if (activeBgGrad) {
                  onChangeCanvasBackgroundGradient(activeBgGrad, true);
                } else {
                  onChangeCanvasBackground(activeBgHex, true);
                }
              }}
              className="w-full h-7.5 rounded bg-select-soft text-select-text hover:opacity-90 text-[11px] font-semibold flex items-center justify-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Apply Background to All Pages</span>
            </button>
          </div>

          {/* Saved Brand Palettes Chips for Canvas Background */}
          {savedPalettes.length > 0 && (
            <div className="p-3.5 space-y-2">
              <SectionLabel title="Saved Brand Palettes" />
              <div className="space-y-2">
                {savedPalettes.map((pal) => (
                  <div key={pal.id} className="space-y-1">
                    <div className="text-[10.5px] text-fg-muted truncate">{pal.name}</div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {pal.colors.map((hex, cIdx) => {
                        const norm = normalizeHex6(hex);
                        return (
                          <button
                            key={`${pal.id}-${cIdx}`}
                            type="button"
                            onClick={() => onChangeCanvasBackground(norm, false)}
                            title={`Set canvas background to ${norm}`}
                            className="h-5.5 w-5.5 rounded border border-border hover:scale-110 transition-transform shrink-0"
                            style={{ backgroundColor: norm }}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-3.5 text-[11px] text-fg-subtle leading-relaxed">
            Click any box, text, photo, or swatch on the canvas to inspect its individual layout, fill, typography, and effects.
          </div>
        </div>
      </aside>
    );
  }

  const isMulti = selectedElements.length > 1;
  const el = selectedElements[0];
  const allAreSwatches = selectedElements.every((item) => item.boxMode === 'color-palette');
  const anyGrouped = selectedElements.some((item) => Boolean(item.groupId));
  const ids = selectedElements.map((item) => item.id);

  const patchEffectsForSelection = (updater: (prev: ElementEffects) => ElementEffects | undefined) => {
    if (isMulti) {
      onPatchMultipleElements(ids, (item) => ({
        effects: updater(item.effects || {}),
      }));
    } else {
      onPatchElement(el.id, {
        effects: updater(el.effects || {}),
      });
    }
  };

  const renderSavedPaletteColorBar = (onPickHex: (hex: string) => void) => {
    if (!savedPalettes || savedPalettes.length === 0) return null;
    return (
      <div className="space-y-1.5 pt-1">
        <div className="text-[10px] font-medium text-fg-subtle uppercase tracking-wider">
          Saved Brand Palettes
        </div>
        <div className="space-y-1.5 max-h-28 overflow-y-auto pr-0.5">
          {savedPalettes.map((pal) => (
            <div key={pal.id} className="space-y-0.5">
              <div className="text-[10px] text-fg-muted truncate">{pal.name}</div>
              <div className="flex items-center gap-1 flex-wrap">
                {pal.colors.map((hex, cIdx) => {
                  const norm = normalizeHex6(hex);
                  return (
                    <button
                      key={`${pal.id}-${cIdx}`}
                      type="button"
                      onClick={() => onPickHex(norm)}
                      title={`${pal.name}: ${norm}`}
                      className="h-5 w-5 rounded border border-border hover:scale-110 transition-transform shrink-0"
                      style={{ backgroundColor: norm }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderEffectsSection = () => {
    const fx: ElementEffects = el.effects || {};
    const opacityVal = fx.opacity ?? 100;
    const drop = fx.dropShadow;
    const inner = fx.innerShadow;
    const stroke = fx.stroke;
    const layerBlur = fx.layerBlur ?? 0;
    const bgBlur = fx.backgroundBlur ?? 0;
    const activeAny = hasActiveEffects(fx);

    return (
      <div className="p-3.5 space-y-3">
        <SectionLabel
          title="Effects & Stroke"
          right={
            activeAny ? (
              <button
                type="button"
                onClick={() => patchEffectsForSelection(() => undefined)}
                className="text-[10.5px] text-fg-muted hover:text-fg"
              >
                Reset
              </button>
            ) : undefined
          }
        />

        {/* Quick Essential Presets */}
        <div className="grid grid-cols-3 gap-1">
          {ESSENTIAL_EFFECT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.description}
              onClick={() => {
                onPushHistory();
                patchEffectsForSelection(() => structuredClone(preset.effects));
              }}
              className="h-6.5 px-1.5 rounded bg-subtle border border-border hover:bg-muted text-[10px] font-medium text-fg truncate transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Opacity */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-fg-subtle">Opacity</span>
            <span className="font-studio-mono text-fg tabular-nums">{Math.round(opacityVal)}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={1}
            value={opacityVal}
            onChange={(e) => {
              const val = clamp(Number(e.target.value), 5, 100);
              patchEffectsForSelection((prev) => ({ ...prev, opacity: val }));
            }}
            className="w-full accent-fg h-1.5"
          />
        </div>

        {/* Drop Shadow */}
        <div className="rounded-md border border-border bg-subtle/40 p-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-fg">Drop Shadow</span>
            <button
              type="button"
              onClick={() => {
                onPushHistory();
                patchEffectsForSelection((prev) => ({
                  ...prev,
                  dropShadow: prev.dropShadow?.enabled
                    ? { ...prev.dropShadow, enabled: false }
                    : { ...(prev.dropShadow || DEFAULT_DROP_SHADOW), enabled: true },
                }));
              }}
              className={`h-5 px-2 rounded text-[10px] font-semibold transition-colors ${
                drop?.enabled
                  ? 'bg-inverse text-inverse-fg'
                  : 'bg-subtle border border-border text-fg-muted hover:text-fg'
              }`}
            >
              {drop?.enabled ? 'On' : 'Add'}
            </button>
          </div>
          {drop?.enabled && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-4 gap-1 font-studio-mono text-[10px]">
                {(
                  [
                    { key: 'x', label: 'X', min: -120, max: 120 },
                    { key: 'y', label: 'Y', min: -120, max: 120 },
                    { key: 'blur', label: 'Blur', min: 0, max: 160 },
                    { key: 'spread', label: 'Spr', min: -60, max: 60 },
                  ] as const
                ).map((f) => (
                  <label
                    key={f.key}
                    className="flex flex-col gap-0.5 px-1.5 py-1 rounded bg-surface border border-border"
                  >
                    <span className="text-[9px] text-fg-subtle">{f.label}</span>
                    <input
                      type="number"
                      min={f.min}
                      max={f.max}
                      value={drop[f.key]}
                      onChange={(e) => {
                        const v = clamp(Number(e.target.value) || 0, f.min, f.max);
                        patchEffectsForSelection((prev) => ({
                          ...prev,
                          dropShadow: {
                            ...(prev.dropShadow || DEFAULT_DROP_SHADOW),
                            enabled: true,
                            [f.key]: v,
                          },
                        }));
                      }}
                      className="w-full bg-transparent text-fg outline-none tabular-nums"
                    />
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <label className="h-6.5 w-7 rounded border border-border bg-surface flex items-center justify-center cursor-pointer overflow-hidden shrink-0">
                  <input
                    type="color"
                    value={normalizeHex6(drop.color)}
                    onChange={(e) => {
                      const c = e.target.value.toUpperCase();
                      patchEffectsForSelection((prev) => ({
                        ...prev,
                        dropShadow: {
                          ...(prev.dropShadow || DEFAULT_DROP_SHADOW),
                          enabled: true,
                          color: c,
                        },
                      }));
                    }}
                    className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0"
                  />
                </label>
                <div className="flex-1 flex items-center gap-1.5">
                  <input
                    type="range"
                    min={2}
                    max={100}
                    value={drop.opacity}
                    onChange={(e) => {
                      const op = clamp(Number(e.target.value), 2, 100);
                      patchEffectsForSelection((prev) => ({
                        ...prev,
                        dropShadow: {
                          ...(prev.dropShadow || DEFAULT_DROP_SHADOW),
                          enabled: true,
                          opacity: op,
                        },
                      }));
                    }}
                    className="flex-1 accent-fg h-1.5"
                  />
                  <span className="font-studio-mono text-[10px] text-fg-muted w-7 text-right tabular-nums">
                    {drop.opacity}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Inner Shadow */}
        <div className="rounded-md border border-border bg-subtle/40 p-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-fg">Inner Shadow</span>
            <button
              type="button"
              onClick={() => {
                onPushHistory();
                patchEffectsForSelection((prev) => ({
                  ...prev,
                  innerShadow: prev.innerShadow?.enabled
                    ? { ...prev.innerShadow, enabled: false }
                    : { ...(prev.innerShadow || DEFAULT_INNER_SHADOW), enabled: true },
                }));
              }}
              className={`h-5 px-2 rounded text-[10px] font-semibold transition-colors ${
                inner?.enabled
                  ? 'bg-inverse text-inverse-fg'
                  : 'bg-subtle border border-border text-fg-muted hover:text-fg'
              }`}
            >
              {inner?.enabled ? 'On' : 'Add'}
            </button>
          </div>
          {inner?.enabled && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-4 gap-1 font-studio-mono text-[10px]">
                {(
                  [
                    { key: 'x', label: 'X', min: -80, max: 80 },
                    { key: 'y', label: 'Y', min: -80, max: 80 },
                    { key: 'blur', label: 'Blur', min: 0, max: 100 },
                    { key: 'spread', label: 'Spr', min: -40, max: 40 },
                  ] as const
                ).map((f) => (
                  <label
                    key={f.key}
                    className="flex flex-col gap-0.5 px-1.5 py-1 rounded bg-surface border border-border"
                  >
                    <span className="text-[9px] text-fg-subtle">{f.label}</span>
                    <input
                      type="number"
                      min={f.min}
                      max={f.max}
                      value={inner[f.key]}
                      onChange={(e) => {
                        const v = clamp(Number(e.target.value) || 0, f.min, f.max);
                        patchEffectsForSelection((prev) => ({
                          ...prev,
                          innerShadow: {
                            ...(prev.innerShadow || DEFAULT_INNER_SHADOW),
                            enabled: true,
                            [f.key]: v,
                          },
                        }));
                      }}
                      className="w-full bg-transparent text-fg outline-none tabular-nums"
                    />
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <label className="h-6.5 w-7 rounded border border-border bg-surface flex items-center justify-center cursor-pointer overflow-hidden shrink-0">
                  <input
                    type="color"
                    value={normalizeHex6(inner.color)}
                    onChange={(e) => {
                      const c = e.target.value.toUpperCase();
                      patchEffectsForSelection((prev) => ({
                        ...prev,
                        innerShadow: {
                          ...(prev.innerShadow || DEFAULT_INNER_SHADOW),
                          enabled: true,
                          color: c,
                        },
                      }));
                    }}
                    className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0"
                  />
                </label>
                <div className="flex-1 flex items-center gap-1.5">
                  <input
                    type="range"
                    min={2}
                    max={100}
                    value={inner.opacity}
                    onChange={(e) => {
                      const op = clamp(Number(e.target.value), 2, 100);
                      patchEffectsForSelection((prev) => ({
                        ...prev,
                        innerShadow: {
                          ...(prev.innerShadow || DEFAULT_INNER_SHADOW),
                          enabled: true,
                          opacity: op,
                        },
                      }));
                    }}
                    className="flex-1 accent-fg h-1.5"
                  />
                  <span className="font-studio-mono text-[10px] text-fg-muted w-7 text-right tabular-nums">
                    {inner.opacity}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Layer Blur & Glass Background Blur */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-fg-subtle">Layer Blur</span>
              <span className="font-studio-mono text-fg tabular-nums">{layerBlur}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={1}
              value={layerBlur}
              onChange={(e) => {
                const v = clamp(Number(e.target.value), 0, 60);
                patchEffectsForSelection((prev) => ({ ...prev, layerBlur: v }));
              }}
              className="w-full accent-fg h-1.5"
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-fg-subtle">Glass Blur</span>
              <span className="font-studio-mono text-fg tabular-nums">{bgBlur}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={48}
              step={1}
              value={bgBlur}
              onChange={(e) => {
                const v = clamp(Number(e.target.value), 0, 48);
                patchEffectsForSelection((prev) => ({ ...prev, backgroundBlur: v }));
              }}
              className="w-full accent-fg h-1.5"
            />
          </div>
        </div>

        {/* Border Stroke */}
        <div className="rounded-md border border-border bg-subtle/40 p-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-fg">Border Stroke</span>
            <button
              type="button"
              onClick={() => {
                onPushHistory();
                patchEffectsForSelection((prev) => ({
                  ...prev,
                  stroke: prev.stroke?.enabled
                    ? { ...prev.stroke, enabled: false }
                    : { ...(prev.stroke || DEFAULT_STROKE_EFFECT), enabled: true },
                }));
              }}
              className={`h-5 px-2 rounded text-[10px] font-semibold transition-colors ${
                stroke?.enabled
                  ? 'bg-inverse text-inverse-fg'
                  : 'bg-subtle border border-border text-fg-muted hover:text-fg'
              }`}
            >
              {stroke?.enabled ? 'On' : 'Add'}
            </button>
          </div>
          {stroke?.enabled && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-3 gap-1">
                <label className="flex items-center justify-between px-1.5 h-6.5 rounded bg-surface border border-border font-studio-mono text-[10px]">
                  <span className="text-fg-subtle">W</span>
                  <input
                    type="number"
                    min={0.5}
                    max={16}
                    step={0.5}
                    value={stroke.width}
                    onChange={(e) => {
                      const w = clamp(Number(e.target.value) || 1, 0.5, 16);
                      patchEffectsForSelection((prev) => ({
                        ...prev,
                        stroke: { ...(prev.stroke || DEFAULT_STROKE_EFFECT), enabled: true, width: w },
                      }));
                    }}
                    className="w-9 text-right bg-transparent text-fg outline-none tabular-nums"
                  />
                </label>
                <select
                  value={stroke.style}
                  onChange={(e) => {
                    const styleVal = e.target.value as 'solid' | 'dashed' | 'dotted';
                    patchEffectsForSelection((prev) => ({
                      ...prev,
                      stroke: {
                        ...(prev.stroke || DEFAULT_STROKE_EFFECT),
                        enabled: true,
                        style: styleVal,
                      },
                    }));
                  }}
                  className="col-span-2 h-6.5 px-1.5 rounded bg-surface border border-border text-[10.5px] text-fg outline-none"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="h-6.5 w-7 rounded border border-border bg-surface flex items-center justify-center cursor-pointer overflow-hidden shrink-0">
                  <input
                    type="color"
                    value={normalizeHex6(stroke.color)}
                    onChange={(e) => {
                      const c = e.target.value.toUpperCase();
                      patchEffectsForSelection((prev) => ({
                        ...prev,
                        stroke: {
                          ...(prev.stroke || DEFAULT_STROKE_EFFECT),
                          enabled: true,
                          color: c,
                        },
                      }));
                    }}
                    className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0"
                  />
                </label>
                <div className="flex-1 flex items-center gap-1.5">
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={stroke.opacity}
                    onChange={(e) => {
                      const op = clamp(Number(e.target.value), 5, 100);
                      patchEffectsForSelection((prev) => ({
                        ...prev,
                        stroke: {
                          ...(prev.stroke || DEFAULT_STROKE_EFFECT),
                          enabled: true,
                          opacity: op,
                        },
                      }));
                    }}
                    className="flex-1 accent-fg h-1.5"
                  />
                  <span className="font-studio-mono text-[10px] text-fg-muted w-7 text-right tabular-nums">
                    {stroke.opacity}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Dedicated Effects Tab view (opened manually via Right Rail Effects button)
  if (viewMode === 'effects') {
    return (
      <aside className="w-[272px] shrink-0 bg-raised border-l border-border flex flex-col h-full select-none z-20">
        <div className="h-10 px-3.5 border-b border-border flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-select-text shrink-0" />
            <span className="text-[12px] font-semibold text-fg truncate">
              {isMulti ? `Effects (${selectedElements.length} Objects)` : `Effects · ${el.hierarchyTag}`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Hide Effects Panel"
            className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{renderEffectsSection()}</div>
      </aside>
    );
  }

  // =========================================================================
  // MULTI-SELECTION INSPECTOR (includes Smart Multi-Swatch Palette Reflow!)
  // =========================================================================
  if (isMulti) {
    const firstCfg = el.paletteBox || createDefaultPaletteBoxConfig(slide.dna.palette);
    const activeColors = selectedElements.map(
      (item) => item.paletteBox?.colors?.[0] || item.customBgHex || slide.dna.palette.accent
    );
    const activeRadius = el.cornerRadiusOverride ?? firstCfg.swatchRadius ?? 0;
    const activeGap = firstCfg.swatchGap ?? 0;
    const activeLayout = firstCfg.layout || 'columns';
    const activeLabelPos = firstCfg.labelPosition || 'bottom-center';

    return (
      <aside className="w-[272px] shrink-0 bg-raised border-l border-border flex flex-col h-full select-none z-20">
        {/* Header */}
        <div className="h-10 px-3.5 border-b border-border flex items-center justify-between shrink-0">
          <span className="text-[12px] font-semibold text-fg truncate">
            {allAreSwatches
              ? `Color Palette (${selectedElements.length} Swatches)`
              : `${selectedElements.length} Selected`}
          </span>
          <button
            type="button"
            onClick={onClose}
            title="Hide Properties Panel"
            className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {/* Alignment & Distribution */}
          <div className="p-3.5">
            <SectionLabel title="Align & Distribute" />
            <div className="grid grid-cols-6 gap-1">
              {(
                [
                  { op: 'left', Icon: AlignStartVertical, title: 'Align Left' },
                  { op: 'center-h', Icon: AlignCenterVertical, title: 'Align Horizontal Center' },
                  { op: 'right', Icon: AlignEndVertical, title: 'Align Right' },
                  { op: 'top', Icon: AlignStartHorizontal, title: 'Align Top' },
                  { op: 'center-v', Icon: AlignCenterHorizontal, title: 'Align Vertical Middle' },
                  { op: 'bottom', Icon: AlignEndHorizontal, title: 'Align Bottom' },
                ] as const
              ).map(({ op, Icon, title }) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => onAlignElements(op)}
                  title={title}
                  className="h-7 rounded bg-subtle hover:bg-muted text-fg-muted hover:text-fg flex items-center justify-center transition-colors"
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
            {selectedElements.length >= 3 && (
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                <button
                  type="button"
                  onClick={() => onAlignElements('distribute-h')}
                  className="h-7 rounded bg-subtle hover:bg-muted text-[11px] font-medium text-fg-muted hover:text-fg flex items-center justify-center gap-1"
                >
                  <AlignHorizontalDistributeCenter className="w-3.5 h-3.5" />
                  <span>Distribute H</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAlignElements('distribute-v')}
                  className="h-7 rounded bg-subtle hover:bg-muted text-[11px] font-medium text-fg-muted hover:text-fg flex items-center justify-center gap-1"
                >
                  <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
                  <span>Distribute V</span>
                </button>
              </div>
            )}
          </div>

          {/* SMART MULTI-SWATCH PALETTE STUDIO (when multiple Color Swatch shapes are selected) */}
          {allAreSwatches && (
            <div className="p-3.5 space-y-3">
              {/* Convert Multi-Selected Palette Area back to Shape or Photo Frame! */}
              <div>
                <div className="text-[10.5px] text-fg-subtle mb-1">Convert Area Mode</div>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-subtle border border-border">
                  <button
                    type="button"
                    onClick={() => onConvertSelectedSwatchesToMode('shape')}
                    className="h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 text-fg-muted hover:text-fg hover:bg-surface/70 transition-colors"
                  >
                    <Square className="w-3 h-3" />
                    <span>Shape</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onConvertSelectedSwatchesToMode('photo-frame')}
                    className="h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 text-fg-muted hover:text-fg hover:bg-surface/70 transition-colors"
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>Photo</span>
                  </button>
                  <div className="h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 bg-inverse text-inverse-fg shadow-xs">
                    <Palette className="w-3 h-3" />
                    <span>Palette</span>
                  </div>
                </div>
              </div>

              <SectionLabel
                title="Palette Swatches"
                right={
                  <span className="text-[10px] text-fg-subtle">
                    Click 1 to edit
                  </span>
                }
              />

              {/* Layout Arrangement (Recalculates shared bounding area cleanly!) */}
              <div>
                <div className="text-[10.5px] text-fg-subtle mb-1">Arrange in Area</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'columns', label: 'Columns' },
                      { id: 'rows', label: 'Rows' },
                      { id: 'grid', label: 'Grid' },
                      { id: 'pills', label: 'Pills' },
                      { id: 'circles', label: 'Circles' },
                      { id: 'hero-accent', label: 'Hero' },
                    ] as { id: ColorPaletteLayoutStyle; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onReflowSelectedSwatches({
                          layout: opt.id,
                          radius:
                            opt.id === 'circles' || opt.id === 'pills'
                              ? 999
                              : activeRadius >= 900
                              ? 12
                              : activeRadius,
                          labelPosition:
                            opt.id === 'circles'
                              ? 'below'
                              : opt.id === 'rows'
                              ? activeGap < 0
                                ? 'top-left'
                                : 'split-bar'
                              : opt.id === 'grid' || opt.id === 'hero-accent'
                              ? 'bottom-left'
                              : 'bottom-center',
                        })
                      }
                      className={`h-7 rounded text-[11px] font-medium border transition-colors ${
                        activeLayout === opt.id
                          ? 'bg-inverse text-inverse-fg border-inverse'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Swatch Count (1 = merge into single shape, 2..6 = subdivide) */}
              <div>
                <div className="text-[10.5px] text-fg-subtle mb-1">Swatch Count</div>
                <div className="grid grid-cols-6 gap-1">
                  {[1, 2, 3, 4, 5, 6].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => onReflowSelectedSwatches({ count: cnt })}
                      className={`h-7 rounded text-[11px] font-studio-mono font-semibold border transition-colors ${
                        selectedElements.length === cnt
                          ? 'bg-inverse text-inverse-fg border-inverse'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Negative Overlap Gap & Corner Radius */}
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[10.5px] text-fg-subtle">Gap / Overlap (px)</span>
                  <input
                    type="number"
                    min={-140}
                    max={72}
                    step={4}
                    value={activeGap}
                    onChange={(e) => {
                      const nextGap = clamp(Number(e.target.value) || 0, -140, 72);
                      onReflowSelectedSwatches({
                        gap: nextGap,
                        ...(nextGap < 0 && activeLayout === 'rows' && activeLabelPos === 'split-bar'
                          ? { labelPosition: 'top-left' }
                          : {}),
                      });
                    }}
                    className="h-7 px-2 rounded bg-subtle border border-border font-studio-mono text-[11px] text-fg outline-none tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[10.5px] text-fg-subtle">Corner Radius</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    step={4}
                    value={activeRadius}
                    onChange={(e) => {
                      const nextR = clamp(Number(e.target.value) || 0, 0, 999);
                      onPatchMultipleElements(ids, (item) => ({
                        cornerRadiusOverride: nextR,
                        paletteBox: item.paletteBox
                          ? { ...item.paletteBox, swatchRadius: nextR }
                          : undefined,
                      }));
                    }}
                    className="h-7 px-2 rounded bg-subtle border border-border font-studio-mono text-[11px] text-fg outline-none tabular-nums"
                  />
                </label>
              </div>

              {/* Quick Overlap / Spacing Shortcuts (Flush to edges!) */}
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: '−44', g: -44 },
                  { label: '−24', g: -24 },
                  { label: '0', g: 0 },
                  { label: '+12', g: 12 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    title={preset.g < 0 ? `Overlap cards by ${Math.abs(preset.g)}px (flush edges)` : `Gap ${preset.g}px`}
                    onClick={() =>
                      onReflowSelectedSwatches({
                        gap: preset.g,
                        ...(preset.g < 0 && activeLayout === 'rows' && activeLabelPos === 'split-bar'
                          ? { labelPosition: 'top-left' }
                          : {}),
                      })
                    }
                    className={`h-6.5 rounded font-studio-mono text-[10px] font-medium border transition-colors ${
                      activeGap === preset.g
                        ? 'bg-surface border-fg text-fg'
                        : 'bg-subtle border-border text-fg-muted hover:text-fg'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Quick Shape Radius Shortcuts */}
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: 'Sharp', r: 0 },
                  { label: 'Soft', r: 16 },
                  { label: 'Card', r: 28 },
                  { label: 'Pill', r: 999 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onPatchMultipleElements(ids, (item) => ({
                        cornerRadiusOverride: preset.r,
                        paletteBox: item.paletteBox
                          ? { ...item.paletteBox, swatchRadius: preset.r }
                          : undefined,
                      }))
                    }
                    className={`h-6.5 rounded text-[10.5px] font-medium border transition-colors ${
                      activeRadius === preset.r
                        ? 'bg-surface border-fg text-fg'
                        : 'bg-subtle border-border text-fg-muted hover:text-fg'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Editable Swatch Colors + Presets (including Saved Palettes!) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10.5px] text-fg-subtle">Colors</span>
                  <select
                    value=""
                    onChange={(e) => {
                      const v = e.target.value;
                      if (!v) return;
                      if (v === '__deck__') {
                        onReflowSelectedSwatches({
                          colors: createDefaultPaletteBoxConfig(slide.dna.palette).colors,
                        });
                        return;
                      }
                      if (v.startsWith('saved:')) {
                        const foundSaved = savedPalettes.find((p) => p.id === v.slice(6));
                        if (foundSaved) {
                          onReflowSelectedSwatches({ colors: [...foundSaved.colors] });
                        }
                        return;
                      }
                      const found = CURATED_PALETTE_BOX_PRESETS.find((p) => p.name === v);
                      if (found) {
                        onReflowSelectedSwatches({ colors: [...found.colors] });
                      }
                    }}
                    className="h-6 px-1.5 rounded bg-subtle border border-border text-[10.5px] text-fg outline-none max-w-[140px]"
                  >
                    <option value="">Load Preset…</option>
                    <option value="__deck__">Sync Deck Palette</option>
                    {savedPalettes.length > 0 && (
                      <optgroup label="Saved Brand Palettes">
                        {savedPalettes.map((p) => (
                          <option key={p.id} value={`saved:${p.id}`}>
                            ★ {p.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Curated Presets">
                      {CURATED_PALETTE_BOX_PRESETS.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {selectedElements.map((item, idx) => {
                    const hex = normalizeHex6(activeColors[idx]);
                    return (
                      <label
                        key={item.id}
                        title={`Swatch ${idx + 1}: ${hex}`}
                        className="h-7 w-7 rounded-md border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden"
                      >
                        <input
                          type="color"
                          value={hex}
                          onChange={(e) => {
                            const nextHex = e.target.value.toUpperCase();
                            const curCfg =
                              item.paletteBox || createDefaultPaletteBoxConfig(slide.dna.palette);
                            onPatchElement(item.id, {
                              customBgHex: nextHex,
                              hierarchyTag: `Swatch · ${nextHex}`,
                              paletteBox: { ...curCfg, colors: [nextHex] },
                            });
                          }}
                          className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Save Custom Palette & Apply Across Slide / All Pages */}
              <div className="rounded-md border border-border bg-subtle/50 p-2 space-y-2">
                <div className="text-[10px] font-semibold text-fg-muted uppercase tracking-wider">
                  Save &amp; Apply Brand Palette
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="Palette name…"
                    value={savePaletteName}
                    onChange={(e) => setSavePaletteName(e.target.value)}
                    className="flex-1 min-w-0 h-7 px-2 rounded bg-surface border border-border text-[11px] text-fg outline-none placeholder:text-fg-subtle"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const cleanColors = activeColors.map((c) => normalizeHex6(c));
                      onSaveColorPalette(
                        savePaletteName.trim() || `Brand Palette ${savedPalettes.length + 1}`,
                        cleanColors
                      );
                      setSavePaletteName('');
                      setSavedJustNow(true);
                      setTimeout(() => setSavedJustNow(false), 1800);
                    }}
                    className="h-7 px-2.5 rounded bg-inverse text-inverse-fg text-[10.5px] font-semibold flex items-center gap-1 shrink-0 hover:opacity-90"
                  >
                    {savedJustNow ? <Check className="w-3 h-3" /> : <BookmarkPlus className="w-3 h-3" />}
                    <span>{savedJustNow ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onApplyPaletteColorsToSlide(
                        activeColors.map((c) => normalizeHex6(c)),
                        savePaletteName.trim() || 'Custom Palette'
                      )
                    }
                    className="h-6.5 rounded bg-surface border border-border hover:bg-muted text-[10.5px] font-medium text-fg flex items-center justify-center gap-1"
                  >
                    <Palette className="w-3 h-3" />
                    <span>Apply Slide</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyPaletteColorsToAllSlides(
                        activeColors.map((c) => normalizeHex6(c)),
                        savePaletteName.trim() || 'Custom Palette'
                      )
                    }
                    className="h-6.5 rounded bg-select-soft text-select-text hover:opacity-90 text-[10.5px] font-semibold flex items-center justify-center gap-1"
                  >
                    <Globe className="w-3 h-3" />
                    <span>All Pages</span>
                  </button>
                </div>
              </div>

              {/* Auto Color Codes */}
              <div>
                <div className="text-[10.5px] text-fg-subtle mb-1">Auto Color Codes</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { key: 'showHex', label: 'HEX' },
                      { key: 'showRgb', label: 'RGB' },
                      { key: 'showCmyk', label: 'CMYK' },
                    ] as const
                  ).map((codeOpt) => {
                    const on = Boolean(firstCfg[codeOpt.key]);
                    return (
                      <button
                        key={codeOpt.key}
                        type="button"
                        onClick={() =>
                          onPatchMultipleElements(ids, (item) => ({
                            paletteBox: item.paletteBox
                              ? { ...item.paletteBox, [codeOpt.key]: !on }
                              : undefined,
                          }))
                        }
                        className={`h-7 rounded font-studio-mono text-[10.5px] font-semibold border transition-colors ${
                          on
                            ? 'bg-inverse text-inverse-fg border-inverse'
                            : 'bg-subtle border-border text-fg-muted hover:text-fg'
                        }`}
                      >
                        {codeOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Label Position */}
              <div>
                <div className="text-[10.5px] text-fg-subtle mb-1">Code Placement</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'bottom-center', label: 'Bottom' },
                      { id: 'bottom-left', label: 'B-Left' },
                      { id: 'top-left', label: 'T-Left' },
                      { id: 'top-right', label: 'T-Right' },
                      { id: 'split-bar', label: 'Split Bar' },
                      { id: 'below', label: 'Below' },
                    ] as { id: SwatchLabelPosition; label: string }[]
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() =>
                        onPatchMultipleElements(ids, (item) => ({
                          paletteBox: item.paletteBox
                            ? { ...item.paletteBox, labelPosition: pos.id }
                            : undefined,
                        }))
                      }
                      className={`h-6.5 rounded text-[10.5px] font-medium border transition-colors ${
                        activeLabelPos === pos.id
                          ? 'bg-surface border-fg text-fg'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Layer & Group Actions */}
          <div className="p-3.5 space-y-2.5">
            <SectionLabel title="Layer & Group" />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onGroupSelected}
                className="h-7.5 rounded bg-subtle border border-border hover:bg-muted text-[11px] font-medium text-fg flex items-center justify-center gap-1.5"
              >
                <Group className="w-3.5 h-3.5" />
                <span>Group</span>
              </button>
              <button
                type="button"
                disabled={!anyGrouped}
                onClick={onUngroupSelected}
                className="h-7.5 rounded bg-subtle border border-border hover:bg-muted text-[11px] font-medium text-fg flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Ungroup className="w-3.5 h-3.5" />
                <span>Ungroup</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { op: 'front', Icon: ArrowUpToLine, title: 'Bring to Front' },
                  { op: 'forward', Icon: ArrowUp, title: 'Bring Forward' },
                  { op: 'backward', Icon: ArrowDown, title: 'Send Backward' },
                  { op: 'back', Icon: ArrowDownToLine, title: 'Send to Back' },
                ] as const
              ).map(({ op, Icon, title }) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => onArrangeElements(op)}
                  title={title}
                  className="h-7 rounded bg-subtle hover:bg-muted text-fg-muted hover:text-fg flex items-center justify-center"
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={onDuplicateSelected}
                className="h-7.5 rounded bg-subtle border border-border hover:bg-muted text-[11px] font-medium text-fg flex items-center justify-center gap-1.5"
              >
                <CopyPlus className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={onDeleteSelected}
                className="h-7.5 rounded bg-subtle border border-border hover:bg-muted text-[11px] font-medium text-fg-muted hover:text-danger flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Multi-Selection Effects & Stroke */}
          {renderEffectsSection()}
        </div>
      </aside>
    );
  }

  // =========================================================================
  // SINGLE-ELEMENT FIGMA DESIGN INSPECTOR
  // =========================================================================
  const isPaletteMode = el.boxMode === 'color-palette';
  const isPhotoMode =
    !isPaletteMode &&
    (el.boxMode === 'photo-frame' ||
      (el.boxMode !== 'shape' && el.role === 'media-placeholder'));
  const isSvgOrIcon = el.role === 'custom-svg' || el.role === 'free-icon';
  const isTable = el.role === 'comparison-table' && !isPhotoMode && !isPaletteMode;
  const isChart = el.role === 'chart-bars' && !isPhotoMode && !isPaletteMode;
  const showTypography = !isSvgOrIcon && !isPhotoMode && !isPaletteMode;

  const activeRadius =
    el.cornerRadiusOverride !== undefined ? el.cornerRadiusOverride : slide.dna.cornerRadius;

  const activePaletteBox =
    el.paletteBox || createDefaultPaletteBoxConfig(slide.dna.palette);
  const isSingleSwatch = isPaletteMode && (activePaletteBox.colors?.length || 1) === 1;
  const primarySwatchHex = normalizeHex6(
    activePaletteBox.colors?.[0] || el.customBgHex || slide.dna.palette.accent
  );
  const swatchMeta = getPaletteSwatchMeta(primarySwatchHex);

  const activeBoxHex =
    el.customBgHex || resolveElementSurfaceHex(el.fillType, slide.dna.palette).hex;

  return (
    <aside className="w-[272px] shrink-0 bg-raised border-l border-border flex flex-col h-full select-none z-20">
      {/* Inspector Header */}
      <div className="h-10 px-3.5 border-b border-border flex items-center justify-between shrink-0 gap-2">
        <span className="text-[12px] font-semibold text-fg truncate">{el.hierarchyTag}</span>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onDuplicateSelected}
            title="Duplicate (Cmd/Ctrl+D)"
            className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle"
          >
            <CopyPlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDeleteSelected}
            title="Delete"
            className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-danger hover:bg-subtle"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Hide Inspector"
            className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-border">
        {/* 1. FIGMA TOP ALIGNMENT ROW */}
        <div className="px-3.5 py-2.5">
          <div className="grid grid-cols-6 gap-1">
            {(
              [
                { op: 'left', Icon: AlignStartVertical, title: 'Align Left to Canvas' },
                { op: 'center-h', Icon: AlignCenterVertical, title: 'Center Horizontally' },
                { op: 'right', Icon: AlignEndVertical, title: 'Align Right to Canvas' },
                { op: 'top', Icon: AlignStartHorizontal, title: 'Align Top to Canvas' },
                { op: 'center-v', Icon: AlignCenterHorizontal, title: 'Center Vertically' },
                { op: 'bottom', Icon: AlignEndHorizontal, title: 'Align Bottom to Canvas' },
              ] as const
            ).map(({ op, Icon, title }) => (
              <button
                key={op}
                type="button"
                onClick={() => onAlignElements(op, [el.id])}
                title={title}
                className="h-7 rounded hover:bg-subtle text-fg-muted hover:text-fg flex items-center justify-center transition-colors"
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>

        {/* 2. BOX MODE (Shape | Photo | Palette) */}
        {!isSvgOrIcon && (
          <div className="p-3.5">
            <SectionLabel title="Container Mode" />
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-subtle border border-border">
              <button
                type="button"
                onClick={() =>
                  onPatchElement(el.id, {
                    boxMode: 'shape',
                    fillType: el.fillType === 'none' ? 'surface' : el.fillType,
                  })
                }
                className={`h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                  !isPhotoMode && !isPaletteMode
                    ? 'bg-surface text-fg shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Square className="w-3 h-3" />
                <span>Shape</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onPatchElement(el.id, { boxMode: 'photo-frame' });
                  onShowToast('Switched to Photo Frame — drag & drop an image onto it');
                }}
                className={`h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                  isPhotoMode
                    ? 'bg-select text-select-fg shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                <ImageIcon className="w-3 h-3" />
                <span>Photo</span>
              </button>
              <button
                type="button"
                onClick={() => onConvertBoxToPalette(el.id)}
                className={`h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                  isPaletteMode
                    ? 'bg-inverse text-inverse-fg shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Palette className="w-3 h-3" />
                <span>Palette</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. POSITION & LAYOUT (X, Y, W, H, Radius, Arrange, Split) */}
        <div className="p-3.5 space-y-2.5">
          <SectionLabel title="Layout" />
          <div className="grid grid-cols-2 gap-1.5 font-studio-mono text-[11px]">
            {(
              [
                { key: 'x', label: 'X', val: el.x },
                { key: 'y', label: 'Y', val: el.y },
                { key: 'w', label: 'W', val: el.w },
                { key: 'h', label: 'H', val: el.h },
              ] as const
            ).map((dim) => (
              <label
                key={dim.key}
                className="flex items-center justify-between px-2 h-7 rounded bg-subtle border border-border"
              >
                <span className="text-fg-subtle">{dim.label}</span>
                <input
                  type="number"
                  value={Math.round(dim.val)}
                  onChange={(e) =>
                    onNumericGeometryChange(el.id, dim.key, Number(e.target.value))
                  }
                  className="w-14 text-right bg-transparent text-fg outline-none tabular-nums"
                />
              </label>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <label className="flex-1 flex items-center justify-between px-2 h-7 rounded bg-subtle border border-border font-studio-mono text-[11px]">
              <span className="text-fg-subtle">Radius</span>
              <input
                type="number"
                min={0}
                max={999}
                value={activeRadius}
                onChange={(e) => {
                  const nextR = clamp(Number(e.target.value) || 0, 0, 999);
                  onPatchElement(el.id, {
                    cornerRadiusOverride: nextR,
                    ...(isPaletteMode && el.paletteBox
                      ? { paletteBox: { ...el.paletteBox, swatchRadius: nextR } }
                      : {}),
                  });
                }}
                className="w-12 text-right bg-transparent text-fg outline-none tabular-nums"
              />
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSplitElement(el.id, 'horizontal')}
                title="Split Box Top / Bottom"
                className="h-7 w-7 rounded bg-subtle border border-border text-fg-muted hover:text-fg hover:bg-muted flex items-center justify-center"
              >
                <Rows2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSplitElement(el.id, 'vertical')}
                title="Split Box Left / Right"
                className="h-7 w-7 rounded bg-subtle border border-border text-fg-muted hover:text-fg hover:bg-muted flex items-center justify-center"
              >
                <Columns2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Layer Order */}
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10.5px] text-fg-subtle">Layer</span>
            <div className="flex items-center gap-0.5">
              {(
                [
                  { op: 'front', Icon: ArrowUpToLine, title: 'Bring to Front' },
                  { op: 'forward', Icon: ArrowUp, title: 'Bring Forward' },
                  { op: 'backward', Icon: ArrowDown, title: 'Send Backward' },
                  { op: 'back', Icon: ArrowDownToLine, title: 'Send to Back' },
                ] as const
              ).map(({ op, Icon, title }) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => onArrangeElements(op, [el.id])}
                  title={title}
                  className="h-6.5 w-7 rounded bg-subtle hover:bg-muted text-fg-muted hover:text-fg flex items-center justify-center"
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
              {el.groupId && (
                <button
                  type="button"
                  onClick={onUngroupSelected}
                  title="Ungroup"
                  className="h-6.5 px-1.5 rounded bg-subtle hover:bg-muted text-fg-muted hover:text-fg text-[10px] flex items-center gap-0.5 ml-1"
                >
                  <Ungroup className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Detach Box & Text into Separate Layers */}
          {canDetachBoxAndText(el) && (
            <button
              type="button"
              onClick={() => onDetachElementLayers(el.id)}
              className="w-full h-7 rounded bg-subtle border border-border hover:bg-muted text-[11px] font-medium text-fg flex items-center justify-center gap-1.5"
            >
              <Scissors className="w-3 h-3 text-select-text" />
              <span>Separate Box &amp; Text Layers</span>
            </button>
          )}
        </div>

        {/* 4A. COLOR SWATCH STUDIO (Single customizable Swatch Shape — Img 4 & 5 Freedom!) */}
        {isPaletteMode && (
          <div className="p-3.5 space-y-3">
            <SectionLabel
              title={isSingleSwatch ? 'Color Swatch Shape' : 'Color Palette'}
              right={
                !isSingleSwatch ? (
                  <button
                    type="button"
                    onClick={() =>
                      onConvertBoxToPalette(
                        el.id,
                        activePaletteBox.colors.length,
                        activePaletteBox.layout
                      )
                    }
                    className="text-[10.5px] font-medium text-select-text hover:underline"
                  >
                    Break into Shapes
                  </button>
                ) : undefined
              }
            />

            {/* Primary Swatch Color + Auto HEX/RGB/CMYK readout */}
            <div className="flex items-center gap-2">
              <label className="h-9 w-9 rounded-md border border-border shrink-0 overflow-hidden cursor-pointer">
                <input
                  type="color"
                  value={primarySwatchHex}
                  onFocus={onPushHistory}
                  onChange={(e) => {
                    const nextHex = e.target.value.toUpperCase();
                    onPatchElement(el.id, {
                      customBgHex: nextHex,
                      hierarchyTag: `Swatch · ${nextHex}`,
                      paletteBox: {
                        ...activePaletteBox,
                        colors: isSingleSwatch
                          ? [nextHex]
                          : [nextHex, ...activePaletteBox.colors.slice(1)],
                      },
                    });
                  }}
                  className="w-9 h-9 border-0 bg-transparent cursor-pointer p-0"
                />
              </label>
              <div className="flex-1 min-w-0">
                <input
                  type="text"
                  value={primarySwatchHex}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (/^#?[0-9A-Fa-f]{6}$/.test(raw)) {
                      const nextHex = normalizeHex6(raw);
                      onPatchElement(el.id, {
                        customBgHex: nextHex,
                        hierarchyTag: `Swatch · ${nextHex}`,
                        paletteBox: { ...activePaletteBox, colors: [nextHex] },
                      });
                    }
                  }}
                  className="w-full h-7 px-2 rounded bg-subtle border border-border font-studio-mono text-[11.5px] font-semibold text-fg outline-none uppercase"
                />
                <div className="flex items-center gap-2 mt-1 font-studio-mono text-[9.5px] text-fg-subtle truncate">
                  <span>RGB {swatchMeta.rgb}</span>
                  <span>·</span>
                  <span>CMYK {swatchMeta.cmyk}</span>
                </div>
              </div>
            </div>

            {renderSavedPaletteColorBar((nextHex) =>
              onPatchElement(el.id, {
                customBgHex: nextHex,
                hierarchyTag: `Swatch · ${nextHex}`,
                paletteBox: {
                  ...activePaletteBox,
                  colors: isSingleSwatch
                    ? [nextHex]
                    : [nextHex, ...activePaletteBox.colors.slice(1)],
                },
              })
            )}

            {/* Optional Color Name (e.g. "Royal Blue", "Portland Orange") */}
            {isSingleSwatch && (
              <label className="flex flex-col gap-1">
                <span className="text-[10.5px] text-fg-subtle">Swatch Name (optional)</span>
                <input
                  type="text"
                  placeholder="e.g. Royal Blue, Energy Orange"
                  value={activePaletteBox.swatchName || ''}
                  onChange={(e) =>
                    onPatchElement(el.id, {
                      paletteBox: {
                        ...activePaletteBox,
                        swatchName: e.target.value,
                        showNames: e.target.value.trim().length > 0,
                      },
                    })
                  }
                  className="h-7 px-2 rounded bg-subtle border border-border text-[11px] text-fg outline-none placeholder:text-fg-subtle"
                />
              </label>
            )}

            {/* Shape Presets (Sharp / Card / Pill / Circle) */}
            <div>
              <div className="text-[10.5px] text-fg-subtle mb-1">Shape Form</div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: 'Sharp', r: 0, below: false },
                  { label: 'Card', r: 20, below: false },
                  { label: 'Pill', r: 999, below: false },
                  { label: 'Circle', r: 999, below: true },
                ].map((shapeOpt) => {
                  const active =
                    activeRadius === shapeOpt.r &&
                    (shapeOpt.below
                      ? activePaletteBox.labelPosition === 'below'
                      : activePaletteBox.labelPosition !== 'below');
                  return (
                    <button
                      key={shapeOpt.label}
                      type="button"
                      onClick={() =>
                        onPatchElement(el.id, {
                          cornerRadiusOverride: shapeOpt.r,
                          paletteBox: {
                            ...activePaletteBox,
                            swatchRadius: shapeOpt.r,
                            labelPosition: shapeOpt.below
                              ? 'below'
                              : activePaletteBox.labelPosition === 'below'
                              ? 'bottom-center'
                              : activePaletteBox.labelPosition,
                          },
                        })
                      }
                      className={`h-6.5 rounded text-[10.5px] font-medium border transition-colors ${
                        active
                          ? 'bg-inverse text-inverse-fg border-inverse'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      {shapeOpt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto Color Codes Toggles */}
            <div>
              <div className="text-[10.5px] text-fg-subtle mb-1">Auto Color Codes</div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { key: 'showHex', label: 'HEX' },
                    { key: 'showRgb', label: 'RGB' },
                    { key: 'showCmyk', label: 'CMYK' },
                  ] as const
                ).map((opt) => {
                  const on = Boolean(activePaletteBox[opt.key]);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        onPatchElement(el.id, {
                          paletteBox: { ...activePaletteBox, [opt.key]: !on },
                        })
                      }
                      className={`h-7 rounded font-studio-mono text-[10.5px] font-semibold border transition-colors ${
                        on
                          ? 'bg-inverse text-inverse-fg border-inverse'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Code Placement */}
            {isSingleSwatch && (
              <div>
                <div className="text-[10.5px] text-fg-subtle mb-1">Code Placement</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'bottom-center', label: 'Bottom' },
                      { id: 'bottom-left', label: 'B-Left' },
                      { id: 'top-left', label: 'T-Left' },
                      { id: 'top-right', label: 'T-Right' },
                      { id: 'split-bar', label: 'Split Bar' },
                      { id: 'below', label: 'Below' },
                    ] as { id: SwatchLabelPosition; label: string }[]
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() =>
                        onPatchElement(el.id, {
                          paletteBox: { ...activePaletteBox, labelPosition: pos.id },
                        })
                      }
                      className={`h-6.5 rounded text-[10.5px] font-medium border transition-colors ${
                        (activePaletteBox.labelPosition || 'bottom-center') === pos.id
                          ? 'bg-surface border-fg text-fg'
                          : 'bg-subtle border-border text-fg-muted hover:text-fg'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Subdivide this single swatch area into N editable Swatch shapes */}
            <div>
              <div className="text-[10.5px] text-fg-subtle mb-1">
                Divide Area into Swatches
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() =>
                      onConvertBoxToPalette(el.id, cnt, activePaletteBox.layout || 'columns')
                    }
                    className="h-7 rounded bg-subtle border border-border hover:bg-muted text-[11px] font-studio-mono font-semibold text-fg"
                  >
                    {cnt}×
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 4B. PHOTO FRAME CONTROLS */}
        {isPhotoMode && (
          <div className="p-3.5 space-y-2.5">
            <SectionLabel title="Photo Frame" />
            <div className="grid grid-cols-2 gap-1.5">
              <label className="h-7.5 px-2.5 rounded bg-select-soft text-select-text text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{el.content.customImageDataUrl ? 'Replace' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        const isAlphaFormat =
                          file.type === 'image/png' ||
                          file.type === 'image/webp' ||
                          file.type === 'image/svg+xml' ||
                          file.type === 'image/gif' ||
                          /\.(png|webp|svg|gif)$/i.test(file.name);
                        onPatchElement(el.id, {
                          boxMode: 'photo-frame',
                          ...(isAlphaFormat
                            ? {
                                fillType: 'none',
                                customBgHex: undefined,
                                gradient: undefined,
                                photoFit: 'contain',
                              }
                            : {}),
                          content: {
                            ...el.content,
                            customImageDataUrl: reader.result,
                            originalImageDataUrl: reader.result,
                            bgRemoved: false,
                            mediaLabel: file.name,
                          },
                        });
                        onShowToast(
                          isAlphaFormat
                            ? `Placed transparent "${file.name}"`
                            : `Placed photo "${file.name}"`
                        );
                      }
                    };
                    reader.readAsDataURL(file);
                    e.target.value = '';
                  }}
                />
              </label>
              {el.content.customImageDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, {
                      photoFit: el.photoFit === 'contain' ? 'cover' : 'contain',
                    })
                  }
                  className="h-7.5 rounded bg-subtle border border-border text-[11px] font-medium text-fg hover:bg-muted"
                >
                  Fit: {el.photoFit === 'contain' ? 'Contain' : 'Cover'}
                </button>
              )}
            </div>

            {el.content.customImageDataUrl && (
              <>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isRemovingBg}
                    onClick={() =>
                      onRunRemoveBg(el.id, el.content.bgRemoveTolerance || 34)
                    }
                    className={`flex-1 h-7.5 px-2.5 rounded text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      el.content.bgRemoved
                        ? 'bg-emerald-600 text-white'
                        : 'bg-subtle border border-border text-fg hover:bg-muted'
                    } disabled:opacity-50`}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{isRemovingBg ? 'Cutting…' : 'Remove BG'}</span>
                  </button>
                  {el.content.bgRemoved && (
                    <button
                      type="button"
                      onClick={() => onRestoreBg(el.id)}
                      title="Restore Original Background"
                      className="h-7.5 w-7.5 rounded bg-subtle border border-border text-fg-muted hover:text-fg flex items-center justify-center"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {el.content.bgRemoved && (
                  <select
                    value={el.content.bgRemoveTolerance || 34}
                    onChange={(e) => onRunRemoveBg(el.id, Number(e.target.value))}
                    className="w-full h-7 px-2 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                  >
                    <option value={22}>Cutout Sensitivity: Soft</option>
                    <option value={34}>Cutout Sensitivity: Medium</option>
                    <option value={48}>Cutout Sensitivity: Strong</option>
                    <option value={64}>Cutout Sensitivity: Max</option>
                  </select>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onUpdateElementContent(el.id, {
                      customImageDataUrl: undefined,
                      originalImageDataUrl: undefined,
                      bgRemoved: false,
                    })
                  }
                  className="w-full h-7 rounded bg-subtle text-[11px] text-fg-muted hover:text-danger"
                >
                  Clear Uploaded Photo
                </button>
              </>
            )}
          </div>
        )}

        {/* 4C. VECTOR ICON / CUSTOM SVG CONTROLS */}
        {el.role === 'free-icon' && (
          <div className="p-3.5 space-y-2.5">
            <SectionLabel title="Vector Icon" />
            <div className="flex items-center gap-1.5">
              <select
                value={el.content.freeIconId || 'sparkle'}
                onChange={(e) =>
                  onUpdateElementContent(el.id, { freeIconId: e.target.value })
                }
                className="flex-1 h-7.5 px-2 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
              >
                {FREE_ICON_CATALOG.map((ic) => (
                  <option key={ic.id} value={ic.id}>
                    {ic.label}
                  </option>
                ))}
              </select>
              <label className="h-7.5 w-8 rounded border border-border bg-subtle flex items-center justify-center cursor-pointer">
                <input
                  type="color"
                  value={el.textColorOverride || slide.dna.palette.accent}
                  onChange={(e) =>
                    onPatchElement(el.id, {
                      textColorOverride: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                />
              </label>
            </div>
          </div>
        )}

        {el.role === 'custom-svg' && el.content.customSvgVector && (() => {
          const svgAsset = el.content.customSvgVector;
          const hasCustomEdits =
            svgAsset.colorEditable &&
            svgAsset.detectedColors.some(
              (orig) => (svgAsset.colorMap[orig] || orig).toUpperCase() !== orig.toUpperCase()
            );
          return (
            <div className="p-3.5 space-y-2.5">
              <SectionLabel title="Custom SVG Vector" />
              {svgAsset.colorEditable ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] text-fg-subtle">
                    <span>Detected Colors ({svgAsset.totalColorCount})</span>
                    {hasCustomEdits && (
                      <button
                        type="button"
                        onClick={() => onResetSvgVectorColors(el.id)}
                        className="text-fg hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {svgAsset.detectedColors.map((origHex, idx) => {
                      const activeHex = svgAsset.colorMap[origHex] || origHex;
                      return (
                        <label
                          key={`${origHex}-${idx}`}
                          title={`Color ${idx + 1}: ${activeHex}`}
                          className="h-7 w-7 rounded border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden"
                        >
                          <input
                            type="color"
                            value={activeHex}
                            onChange={(e) =>
                              onUpdateSvgVectorColor(el.id, origHex, e.target.value)
                            }
                            className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="px-2.5 py-2 rounded bg-subtle border border-border text-[10.5px] text-fg-subtle flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {svgAsset.totalColorCount} colors · Locked (max {MAX_EDITABLE_SVG_COLORS})
                  </span>
                </div>
              )}
              <label className="w-full h-7.5 px-2.5 rounded bg-subtle border border-border text-[11px] font-medium text-fg hover:bg-muted flex items-center justify-center gap-1.5 cursor-pointer">
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Replace SVG File</span>
                <input
                  type="file"
                  accept=".svg,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadSvgFile(file, el.id);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          );
        })()}

        {/* 4D. UNIVERSAL CROP & AUTO-TRIM */}
        {isCroppableElement(el) && (() => {
          const isCroppingThis = croppingElementId === el.id;
          const canAutoTrim =
            (el.role === 'custom-svg' && Boolean(el.content.customSvgVector)) ||
            Boolean(el.content.customImageDataUrl);
          const hasCropOrTrim =
            hasActiveCrop(el.crop) ||
            Boolean(el.content.customSvgVector?.originalViewBox);
          return (
            <div className="p-3.5 space-y-2">
              <SectionLabel
                title="Crop & Trim"
                right={
                  hasCropOrTrim ? (
                    <button
                      type="button"
                      onClick={() => onResetElementCrop(el.id)}
                      className="text-[10.5px] text-fg-muted hover:text-fg"
                    >
                      Reset
                    </button>
                  ) : undefined
                }
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSetCroppingElementId(isCroppingThis ? null : el.id)}
                  className={`h-7.5 rounded text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                    isCroppingThis
                      ? 'bg-select text-white'
                      : 'bg-subtle border border-border text-fg hover:bg-muted'
                  }`}
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>{isCroppingThis ? 'Done Crop' : 'Crop'}</span>
                </button>
                {canAutoTrim && (
                  <button
                    type="button"
                    disabled={isTrimmingAsset}
                    onClick={() => onAutoTrimElement(el.id)}
                    className="h-7.5 rounded bg-subtle border border-border text-[11px] font-medium text-fg hover:bg-muted flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{isTrimmingAsset ? 'Trimming…' : 'Trim Margin'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* 4E. TABLE STRUCTURE & STYLE */}
        {isTable && (() => {
          const ts: TableStyleConfig = {
            headerVariant: 'tinted',
            striped: true,
            bordered: true,
            ...(el.tableStyle || {}),
          };
          return (
            <div className="p-3.5 space-y-2.5">
              <SectionLabel title="Table Structure & Style" />
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => onUpdateTableStructure(el.id, 'add-row')}
                  className="h-7 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg hover:bg-muted"
                >
                  +Row
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTableStructure(el.id, 'del-row')}
                  className="h-7 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg-muted hover:text-danger"
                >
                  −Row
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTableStructure(el.id, 'add-col')}
                  className="h-7 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg hover:bg-muted"
                >
                  +Col
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTableStructure(el.id, 'del-col')}
                  className="h-7 rounded bg-subtle border border-border text-[10.5px] font-medium text-fg-muted hover:text-danger"
                >
                  −Col
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['minimal', 'tinted', 'accent'] as const).map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() =>
                      onPatchElement(el.id, { tableStyle: { ...ts, headerVariant: variant } })
                    }
                    className={`h-6.5 rounded text-[10.5px] font-medium border capitalize ${
                      ts.headerVariant === variant
                        ? 'bg-inverse text-inverse-fg border-inverse'
                        : 'bg-subtle border-border text-fg-muted hover:text-fg'
                    }`}
                  >
                    {variant}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, { tableStyle: { ...ts, striped: !ts.striped } })
                  }
                  className={`h-7 rounded border text-[11px] font-medium ${
                    ts.striped
                      ? 'bg-surface border-fg text-fg'
                      : 'bg-subtle border-border text-fg-muted'
                  }`}
                >
                  Zebra Stripes
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, { tableStyle: { ...ts, bordered: !ts.bordered } })
                  }
                  className={`h-7 rounded border text-[11px] font-medium ${
                    ts.bordered
                      ? 'bg-surface border-fg text-fg'
                      : 'bg-subtle border-border text-fg-muted'
                  }`}
                >
                  Row Borders
                </button>
              </div>
            </div>
          );
        })()}

        {/* 4F. CHART QUICK TRIGGER */}
        {isChart && (
          <div className="p-3.5">
            <SectionLabel title="Chart Data" />
            <button
              type="button"
              onClick={onOpenChartsPanel}
              className="w-full h-8 rounded bg-select-soft text-select-text text-[11.5px] font-semibold flex items-center justify-center gap-1.5 hover:opacity-90"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Edit Chart Data & Type</span>
            </button>
          </div>
        )}

        {/* 5. FILL & GRADIENT (Also supports Gradient on Single Swatch Shapes!) */}
        {!isSvgOrIcon && (
          <div className="p-3.5 space-y-2.5">
            <SectionLabel
              title={isPaletteMode ? 'Gradient Overlay' : 'Fill & Gradient'}
              right={
                !isPaletteMode ? (
                  <button
                    type="button"
                    onClick={() =>
                      onPatchElement(el.id, { hideHexBadge: !el.hideHexBadge })
                    }
                    title={el.hideHexBadge ? 'Show #HEX code in box' : 'Hide #HEX code in box'}
                    className={`h-5.5 px-1.5 rounded border text-[10px] font-studio-mono flex items-center gap-0.5 ${
                      el.hideHexBadge
                        ? 'bg-subtle border-border text-fg-subtle line-through'
                        : 'bg-subtle border-border text-fg'
                    }`}
                  >
                    <Hash className="w-2.5 h-2.5" />
                    <span>HEX</span>
                  </button>
                ) : undefined
              }
            />

            {/* Solid Palette Fill Presets & Custom Picker (for non-swatch shapes) */}
            {!isPaletteMode && (
              <>
                <div className="grid grid-cols-5 gap-1">
                  {(
                    [
                      { value: 'surface', label: 'Card' },
                      { value: 'surfaceAlt', label: 'Alt' },
                      { value: 'accent', label: 'Accent' },
                      { value: 'accentSoft', label: 'Tint' },
                      { value: 'none', label: 'None' },
                    ] as { value: ElementFillType; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onUpdateElementFill(el.id, opt.value)}
                      className={`h-6.5 text-[10.5px] font-medium rounded transition-colors ${
                        !el.customBgHex && !el.gradient && el.fillType === opt.value
                          ? 'bg-inverse text-inverse-fg'
                          : 'bg-subtle text-fg-muted hover:bg-muted hover:text-fg'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="flex-1 h-7.5 px-2 rounded bg-subtle border border-border flex items-center gap-2 cursor-pointer">
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(activeBoxHex) ? activeBoxHex : '#F3F0F0'}
                      onFocus={onPushHistory}
                      onChange={(e) => onUpdateElementCustomColor(el.id, e.target.value)}
                      className="w-4 h-4 rounded-sm border-0 bg-transparent cursor-pointer p-0"
                    />
                    <span className="font-studio-mono text-[11px] text-fg">
                      {activeBoxHex.toUpperCase()}
                    </span>
                  </label>
                  {el.customBgHex && (
                    <button
                      type="button"
                      onClick={() => onPatchElement(el.id, { customBgHex: undefined })}
                      className="h-7.5 px-2 rounded bg-subtle text-[10.5px] text-fg-muted hover:text-fg"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {renderSavedPaletteColorBar((hex) => onUpdateElementCustomColor(el.id, hex))}
              </>
            )}

            {/* Gradient Selector (Solid | Linear | Radial | Mesh) */}
            {(() => {
              const grad = el.gradient;
              return (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-1">
                    {(['solid', 'linear', 'radial', 'mesh'] as const).map((kindOpt) => {
                      const active = kindOpt === 'solid' ? !grad : grad?.kind === kindOpt;
                      return (
                        <button
                          key={kindOpt}
                          type="button"
                          onClick={() => {
                            if (kindOpt === 'solid') {
                              onPatchElement(el.id, { gradient: undefined });
                              return;
                            }
                            const base =
                              grad ||
                              createDefaultGradient(
                                isPaletteMode ? primarySwatchHex : slide.dna.palette.accent
                              );
                            const nextStops =
                              kindOpt === 'mesh' && base.stops.length < 4
                                ? [
                                    base.stops[0] || { color: primarySwatchHex, pos: 0 },
                                    base.stops[1] || { color: '#6366F1', pos: 33 },
                                    { color: '#EC4899', pos: 66 },
                                    { color: '#F59E0B', pos: 100 },
                                  ]
                                : base.stops;
                            onPatchElement(el.id, {
                              fillType:
                                !isPaletteMode && el.fillType === 'none' ? 'surface' : el.fillType,
                              gradient: { ...base, kind: kindOpt as GradientKind, stops: nextStops },
                            });
                          }}
                          className={`h-6.5 rounded text-[10.5px] font-medium capitalize border transition-colors ${
                            active
                              ? 'bg-surface border-fg text-fg'
                              : 'bg-subtle border-border text-fg-muted hover:text-fg'
                          }`}
                        >
                          {kindOpt}
                        </button>
                      );
                    })}
                  </div>

                  {grad && (
                    <div className="space-y-2 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {grad.stops.map((st, sIdx) => (
                            <label
                              key={sIdx}
                              title={`Stop ${sIdx + 1}: ${st.color}`}
                              className="h-6.5 w-6.5 rounded border border-border bg-subtle flex items-center justify-center cursor-pointer overflow-hidden"
                            >
                              <input
                                type="color"
                                value={/^#[0-9A-Fa-f]{6}$/.test(st.color) ? st.color : '#2563EB'}
                                onChange={(e) => {
                                  const nextStops = grad.stops.map((item, idx) =>
                                    idx === sIdx
                                      ? { ...item, color: e.target.value.toUpperCase() }
                                      : item
                                  );
                                  onPatchElement(el.id, {
                                    gradient: { ...grad, stops: nextStops },
                                  });
                                }}
                                className="w-5.5 h-5.5 border-0 bg-transparent cursor-pointer p-0"
                              />
                            </label>
                          ))}
                        </div>
                        {grad.kind === 'linear' && (
                          <label className="flex items-center gap-1 px-1.5 h-6.5 rounded bg-subtle border border-border font-studio-mono text-[10.5px]">
                            <input
                              type="number"
                              min={0}
                              max={360}
                              step={15}
                              value={grad.angle}
                              onChange={(e) =>
                                onPatchElement(el.id, {
                                  gradient: {
                                    ...grad,
                                    angle: ((Number(e.target.value) || 0) + 360) % 360,
                                  },
                                })
                              }
                              className="w-8 bg-transparent text-fg outline-none tabular-nums"
                            />
                            <span className="text-fg-subtle">°</span>
                          </label>
                        )}
                      </div>
                      <select
                        value=""
                        onChange={(e) => {
                          const preset = GRADIENT_PRESETS.find((p) => p.id === e.target.value);
                          if (preset) {
                            onPatchElement(el.id, {
                              gradient: structuredClone(preset.config) as GradientFillConfig,
                            });
                          }
                        }}
                        className="w-full h-7 px-2 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
                      >
                        <option value="">Gradient Presets…</option>
                        {GRADIENT_PRESETS.map((gp) => (
                          <option key={gp.id} value={gp.id}>
                            {gp.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* 6. TYPOGRAPHY (Cleanly shown ONLY for text-bearing boxes) */}
        {showTypography && (
          <div className="p-3.5 space-y-2.5">
            <SectionLabel
              title="Typography"
              right={
                !isTable && !isChart && !el.id.startsWith('detached-text-') ? (
                  <button
                    type="button"
                    onClick={() => onDetachElementText(el.id)}
                    title="Detach text into a freeform movable text layer"
                    className="text-[10.5px] font-medium text-select-text hover:underline flex items-center gap-0.5"
                  >
                    <MoveUpRight className="w-3 h-3" />
                    <span>Move Text</span>
                  </button>
                ) : undefined
              }
            />

            {/* Font Family & Recommended Pairings */}
            <select
              value={el.headingFontOverride || ''}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw.startsWith('pairing:')) {
                  const found = CURATED_FONT_PAIRINGS.find((p) => p.id === raw.slice(8));
                  if (found) {
                    onPatchElement(el.id, {
                      headingFontOverride: found.heading,
                      bodyFontOverride: found.body,
                    });
                  }
                  return;
                }
                const v = raw || undefined;
                onPatchElement(el.id, { headingFontOverride: v, bodyFontOverride: v });
              }}
              className="w-full h-7.5 px-2 rounded bg-subtle border border-border text-[11.5px] text-fg outline-none"
            >
              <option value="">Deck Font ({slide.dna.headingFont})</option>
              <optgroup label="Recommended Pairings">
                {CURATED_FONT_PAIRINGS.map((p) => (
                  <option key={`pair-${p.id}`} value={`pairing:${p.id}`}>
                    ★ {p.heading} + {p.body}
                  </option>
                ))}
              </optgroup>
              <optgroup label="All Google Fonts">
                {elementFontChoices.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </optgroup>
            </select>

            {/* Scale + Bold/Italic/Underline */}
            <div className="flex items-center gap-1.5">
              <div className="flex-1 flex items-center justify-between h-7 rounded bg-subtle border border-border px-1">
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, {
                      fontScale: Number(clamp((el.fontScale ?? 1) - 0.1, 0.6, 1.8).toFixed(2)),
                    })
                  }
                  className="h-6 px-1.5 text-[11px] font-medium text-fg-muted hover:text-fg"
                >
                  A−
                </button>
                <button
                  type="button"
                  onClick={() => onPatchElement(el.id, { fontScale: 1 })}
                  className="font-studio-mono text-[10.5px] tabular-nums text-fg"
                >
                  {Math.round((el.fontScale ?? 1) * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, {
                      fontScale: Number(clamp((el.fontScale ?? 1) + 0.1, 0.6, 1.8).toFixed(2)),
                    })
                  }
                  className="h-6 px-1.5 text-[11px] font-medium text-fg-muted hover:text-fg"
                >
                  A+
                </button>
              </div>
              <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, {
                      fontWeightOverride: el.fontWeightOverride === 'bold' ? 'normal' : 'bold',
                    })
                  }
                  className={`h-6 w-6 flex items-center justify-center rounded ${
                    el.fontWeightOverride === 'bold' ? 'bg-surface text-fg shadow-xs' : 'text-fg-muted'
                  }`}
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, {
                      fontStyleOverride: el.fontStyleOverride === 'italic' ? 'normal' : 'italic',
                    })
                  }
                  className={`h-6 w-6 flex items-center justify-center rounded ${
                    el.fontStyleOverride === 'italic' ? 'bg-surface text-fg shadow-xs' : 'text-fg-muted'
                  }`}
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(el.id, {
                      textDecorationOverride:
                        el.textDecorationOverride === 'underline' ? 'none' : 'underline',
                    })
                  }
                  className={`h-6 w-6 flex items-center justify-center rounded ${
                    el.textDecorationOverride === 'underline'
                      ? 'bg-surface text-fg shadow-xs'
                      : 'text-fg-muted'
                  }`}
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Track & Lead */}
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={el.letterSpacingOverride !== undefined ? String(el.letterSpacingOverride) : ''}
                onChange={(e) =>
                  onPatchElement(el.id, {
                    letterSpacingOverride:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                className="h-7 px-2 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
              >
                <option value="">Track: Auto</option>
                <option value="-0.04">Tight</option>
                <option value="0">Normal</option>
                <option value="0.06">Wide</option>
                <option value="0.14">Ultra</option>
              </select>
              <select
                value={el.lineHeightOverride !== undefined ? String(el.lineHeightOverride) : ''}
                onChange={(e) =>
                  onPatchElement(el.id, {
                    lineHeightOverride:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                className="h-7 px-2 rounded bg-subtle border border-border text-[11px] text-fg outline-none"
              >
                <option value="">Lead: Auto</option>
                <option value="1.05">1.05×</option>
                <option value="1.25">1.25×</option>
                <option value="1.5">1.50×</option>
                <option value="1.75">1.75×</option>
              </select>
            </div>

            {/* Case + H-Align + V-Align */}
            <div className="flex items-center gap-1.5">
              <div className="flex-1 flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                {(
                  [
                    { id: 'left', Icon: AlignLeft },
                    { id: 'center', Icon: AlignCenter },
                    { id: 'right', Icon: AlignRight },
                  ] as const
                ).map(({ id, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onPatchElement(el.id, { align: id })}
                    className={`flex-1 h-6 flex items-center justify-center rounded ${
                      (el.align || 'left') === id ? 'bg-surface text-fg shadow-xs' : 'text-fg-muted'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
              <div className="flex-1 flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                {(
                  [
                    { id: 'top', Icon: AlignVerticalJustifyStart },
                    { id: 'center', Icon: AlignVerticalJustifyCenter },
                    { id: 'bottom', Icon: AlignVerticalJustifyEnd },
                  ] as const
                ).map(({ id, Icon }) => {
                  const active = el.vAlign === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        onPatchElement(el.id, { vAlign: active ? undefined : id })
                      }
                      className={`flex-1 h-6 flex items-center justify-center rounded ${
                        active ? 'bg-surface text-fg shadow-xs' : 'text-fg-muted'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Case & Text Offset dX/dY */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center h-7 rounded bg-subtle border border-border p-0.5">
                {(
                  [
                    { id: 'none', label: 'Aa' },
                    { id: 'uppercase', label: 'AA' },
                    { id: 'capitalize', label: 'Tt' },
                    { id: 'lowercase', label: 'aa' },
                  ] as { id: TextCaseMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPatchElement(el.id, { textTransform: opt.id })}
                    className={`h-6 px-1.5 text-[10px] font-semibold rounded ${
                      (el.textTransform || 'none') === opt.id
                        ? 'bg-surface text-fg shadow-xs'
                        : 'text-fg-muted'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex-1 flex items-center justify-between gap-1 px-1.5 h-7 rounded bg-subtle border border-border font-studio-mono text-[10px]">
                <span className="text-fg-subtle">dX</span>
                <input
                  type="number"
                  step={8}
                  min={-400}
                  max={400}
                  value={el.textOffsetX || 0}
                  onChange={(e) =>
                    onPatchElement(el.id, {
                      textOffsetX: clamp(Number(e.target.value) || 0, -400, 400),
                    })
                  }
                  className="w-7 bg-transparent text-fg outline-none tabular-nums"
                />
                <span className="text-fg-subtle">dY</span>
                <input
                  type="number"
                  step={8}
                  min={-400}
                  max={400}
                  value={el.textOffsetY || 0}
                  onChange={(e) =>
                    onPatchElement(el.id, {
                      textOffsetY: clamp(Number(e.target.value) || 0, -400, 400),
                    })
                  }
                  className="w-7 bg-transparent text-fg outline-none tabular-nums"
                />
              </div>
            </div>

            {/* Text Color + Saved Brand Palette Chips */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <label className="flex-1 h-7 px-2 rounded bg-subtle border border-border flex items-center gap-2 cursor-pointer">
                  <input
                    type="color"
                    value={normalizeHex6(el.textColorOverride || slide.dna.palette.textOnSurface)}
                    onFocus={onPushHistory}
                    onChange={(e) =>
                      onPatchElement(el.id, {
                        textColorOverride: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-4 h-4 rounded-sm border-0 bg-transparent cursor-pointer p-0"
                  />
                  <span className="text-[10.5px] text-fg-subtle">Text</span>
                  <span className="font-studio-mono text-[10.5px] text-fg ml-auto">
                    {(el.textColorOverride || 'Auto').toUpperCase()}
                  </span>
                </label>
                {el.textColorOverride && (
                  <button
                    type="button"
                    onClick={() => onPatchElement(el.id, { textColorOverride: undefined })}
                    className="h-7 px-2 rounded bg-subtle text-[10.5px] text-fg-muted hover:text-fg"
                  >
                    Auto
                  </button>
                )}
              </div>
              {renderSavedPaletteColorBar((hex) =>
                onPatchElement(el.id, { textColorOverride: hex })
              )}
            </div>
          </div>
        )}

        {/* 7. ESSENTIAL EFFECTS & STROKE STUDIO */}
        {renderEffectsSection()}
      </div>
    </aside>
  );
};
