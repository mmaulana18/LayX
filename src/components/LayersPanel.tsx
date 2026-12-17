import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Eye,
  EyeOff,
  FileCode2,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Lock,
  Palette,
  Scissors,
  Sparkles,
  Square,
  Table2,
  Trash2,
  Type,
  Unlock,
  X,
} from 'lucide-react';
import { GeneratedSlide, LayoutElement } from '../types/layout';
import {
  canDetachBoxAndText,
  getElementLayerLabel,
} from '../engine/layerSystemEngine';
import { hasActiveEffects } from '../engine/effectsEngine';

export interface LayersPanelProps {
  slide: GeneratedSlide;
  selectedElementIds: string[];
  onClose: () => void;
  onSelectElements: (ids: string[]) => void;
  onPatchElement: (id: string, patch: Partial<LayoutElement>) => void;
  onDeleteElement: (id: string) => void;
  onReorderLayer: (draggedId: string, targetId: string) => void;
  onArrangeElement: (id: string, op: 'front' | 'forward' | 'backward' | 'back') => void;
  onDetachElementLayers: (id: string) => void;
  onSeparateAllSlideLayers: () => void;
}

function getLayerIcon(el: LayoutElement): React.ReactNode {
  if (el.boxMode === 'color-palette') return <Palette className="w-3.5 h-3.5 text-amber-500" />;
  if (el.boxMode === 'photo-frame' || el.role === 'media-placeholder') {
    return <ImageIcon className="w-3.5 h-3.5 text-sky-500" />;
  }
  if (el.role === 'chart-bars' || el.role === 'chart-progress') {
    return <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />;
  }
  if (el.role === 'comparison-table') {
    return <Table2 className="w-3.5 h-3.5 text-emerald-500" />;
  }
  if (el.role === 'custom-svg' || el.role === 'free-icon') {
    return <FileCode2 className="w-3.5 h-3.5 text-violet-500" />;
  }
  const hasVisibleBox =
    el.fillType !== 'none' || Boolean(el.customBgHex) || Boolean(el.gradient?.stops?.length);
  const c = el.content || {};
  const hasText = Boolean(
    c.title || c.eyebrow || c.body || c.metricValue || c.subtitle || c.bullets?.length
  );
  if (hasText && !hasVisibleBox) {
    return <Type className="w-3.5 h-3.5 text-fg-muted" />;
  }
  if (hasText && hasVisibleBox) {
    return <Layers className="w-3.5 h-3.5 text-select-text" />;
  }
  return <Square className="w-3.5 h-3.5 text-fg-subtle" />;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  slide,
  selectedElementIds,
  onClose,
  onSelectElements,
  onPatchElement,
  onDeleteElement,
  onReorderLayer,
  onArrangeElement,
  onDetachElementLayers,
  onSeparateAllSlideLayers,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  // Top-most rendered element appears at TOP of the Layers stack (Figma convention)
  const orderedLayers = useMemo(() => {
    return [...slide.elements]
      .map((el, idx) => ({ el, z: el.zIndex ?? idx + 1, idx }))
      .sort((a, b) => (b.z !== a.z ? b.z - a.z : b.idx - a.idx))
      .map((item) => item.el);
  }, [slide.elements]);

  const detachableCount = useMemo(
    () => slide.elements.filter((el) => canDetachBoxAndText(el)).length,
    [slide.elements]
  );

  const commitRename = (id: string) => {
    const clean = draftName.trim();
    onPatchElement(id, { layerName: clean || undefined });
    setEditingId(null);
  };

  return (
    <aside className="w-[272px] shrink-0 bg-raised border-l border-border flex flex-col h-full select-none z-20">
      {/* Header */}
      <div className="h-10 px-3.5 border-b border-border flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-fg-muted shrink-0" />
          <span className="text-[12px] font-semibold text-fg truncate">
            Layers ({orderedLayers.length})
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Layers Panel"
          className="h-6 w-6 rounded flex items-center justify-center text-fg-subtle hover:text-fg hover:bg-subtle"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Helper banner if any composite card+text layers still exist */}
      {detachableCount > 0 && (
        <div className="px-3 py-2 border-b border-border bg-subtle/60 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[10.5px] text-fg-muted leading-tight">
            {detachableCount} card{detachableCount > 1 ? 's' : ''} combine box &amp; text
          </span>
          <button
            type="button"
            onClick={onSeparateAllSlideLayers}
            className="h-6 px-2 rounded bg-inverse text-inverse-fg text-[10px] font-semibold shrink-0 hover:opacity-90 flex items-center gap-1"
          >
            <Scissors className="w-2.5 h-2.5" />
            <span>Separate All</span>
          </button>
        </div>
      )}

      {/* Stack List (Front -> Back) */}
      <div className="flex-1 overflow-y-auto py-1.5 px-1.5 space-y-0.5">
        {orderedLayers.length === 0 ? (
          <div className="px-3 py-10 text-center text-[11px] text-fg-subtle">
            No layers on this slide yet. Use Insert on the left to add objects.
          </div>
        ) : (
          orderedLayers.map((el) => {
            const isSelected = selectedElementIds.includes(el.id);
            const isHidden = Boolean(el.hidden);
            const isLocked = Boolean(el.locked);
            const isDetachable = canDetachBoxAndText(el);
            const hasFx = hasActiveEffects(el.effects);
            const label = getElementLayerLabel(el);

            return (
              <div
                key={el.id}
                draggable={!editingId}
                onDragStart={() => setDragId(el.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragId && dragId !== el.id) setOverId(el.id);
                }}
                onDragLeave={() => {
                  if (overId === el.id) setOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId && dragId !== el.id) {
                    onReorderLayer(dragId, el.id);
                  }
                  setDragId(null);
                  setOverId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
                onClick={(e) => {
                  if (e.shiftKey || e.metaKey || e.ctrlKey) {
                    const next = isSelected
                      ? selectedElementIds.filter((id) => id !== el.id)
                      : [...selectedElementIds, el.id];
                    onSelectElements(next);
                  } else {
                    onSelectElements([el.id]);
                  }
                }}
                className={`group flex items-center gap-1.5 px-1.5 h-8 rounded-md cursor-pointer transition-colors border ${
                  overId === el.id
                    ? 'border-select bg-select-soft/60'
                    : isSelected
                    ? 'bg-select-soft border-select/40 text-fg'
                    : 'border-transparent hover:bg-subtle text-fg-muted hover:text-fg'
                } ${isHidden ? 'opacity-45' : ''}`}
              >
                <GripVertical className="w-3 h-3 text-fg-subtle/60 shrink-0 cursor-grab" />
                <span className="shrink-0 flex items-center justify-center">
                  {getLayerIcon(el)}
                </span>

                {/* Name or Rename input */}
                <div
                  className="flex-1 min-w-0"
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingId(el.id);
                    setDraftName(label);
                  }}
                >
                  {editingId === el.id ? (
                    <input
                      autoFocus
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onBlur={() => commitRename(el.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(el.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full h-5.5 px-1 rounded bg-surface border border-select text-[11px] text-fg outline-none"
                    />
                  ) : (
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="text-[11px] font-medium truncate">{label}</span>
                      {hasFx && (
                        <Sparkles
                          className="w-2.5 h-2.5 text-select-text shrink-0"
                          aria-label="Has Effects"
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Quick hover/active actions */}
                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {isDetachable && (
                    <button
                      type="button"
                      onClick={() => onDetachElementLayers(el.id)}
                      title="Separate Box & Text into independent layers"
                      className="h-5.5 w-5.5 rounded hover:bg-muted text-select-text flex items-center justify-center"
                    >
                      <Scissors className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onArrangeElement(el.id, 'forward')}
                    title="Move Layer Up (Forward)"
                    className="h-5.5 w-5 rounded hover:bg-muted text-fg-subtle hover:text-fg hidden group-hover:flex items-center justify-center"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onArrangeElement(el.id, 'backward')}
                    title="Move Layer Down (Backward)"
                    className="h-5.5 w-5 rounded hover:bg-muted text-fg-subtle hover:text-fg hidden group-hover:flex items-center justify-center"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPatchElement(el.id, { locked: !isLocked })}
                    title={isLocked ? 'Unlock Layer' : 'Lock Layer'}
                    className={`h-5.5 w-5 rounded hover:bg-muted flex items-center justify-center ${
                      isLocked
                        ? 'text-fg'
                        : 'text-fg-subtle opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isLocked ? (
                      <Lock className="w-3 h-3" />
                    ) : (
                      <Unlock className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onPatchElement(el.id, { hidden: !isHidden })}
                    title={isHidden ? 'Show Layer' : 'Hide Layer'}
                    className={`h-5.5 w-5 rounded hover:bg-muted flex items-center justify-center ${
                      isHidden
                        ? 'text-fg'
                        : 'text-fg-subtle opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isHidden ? (
                      <EyeOff className="w-3 h-3" />
                    ) : (
                      <Eye className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteElement(el.id)}
                    title="Delete Layer"
                    className="h-5.5 w-5 rounded hover:bg-muted text-fg-subtle hover:text-danger hidden group-hover:flex items-center justify-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Tip */}
      <div className="px-3.5 py-2 border-t border-border bg-subtle/40 text-[10px] text-fg-subtle shrink-0">
        Drag layers to reorder stacking. Place photos between Box &amp; Text layers freely.
      </div>
    </aside>
  );
};
