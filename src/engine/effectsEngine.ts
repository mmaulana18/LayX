import type React from 'react';
import {
  ElementEffects,
  ElementShadowEffect,
  ElementStrokeEffect,
} from '../types/layout';

export const DEFAULT_DROP_SHADOW: ElementShadowEffect = {
  enabled: true,
  x: 0,
  y: 16,
  blur: 36,
  spread: -4,
  color: '#0F172A',
  opacity: 16,
};

export const DEFAULT_INNER_SHADOW: ElementShadowEffect = {
  enabled: true,
  x: 0,
  y: 2,
  blur: 14,
  spread: 0,
  color: '#0F172A',
  opacity: 18,
};

export const DEFAULT_STROKE_EFFECT: ElementStrokeEffect = {
  enabled: true,
  width: 2,
  color: '#111827',
  style: 'solid',
  opacity: 20,
};

export interface EffectPreset {
  id: string;
  label: string;
  description: string;
  effects: ElementEffects;
}

export const ESSENTIAL_EFFECT_PRESETS: EffectPreset[] = [
  {
    id: 'soft-elevation',
    label: 'Soft Lift',
    description: 'Clean editorial card shadow',
    effects: {
      opacity: 100,
      dropShadow: {
        enabled: true,
        x: 0,
        y: 12,
        blur: 32,
        spread: -6,
        color: '#0F172A',
        opacity: 14,
      },
    },
  },
  {
    id: 'floating-card',
    label: 'Float',
    description: 'Deep diffused floating shadow',
    effects: {
      opacity: 100,
      dropShadow: {
        enabled: true,
        x: 0,
        y: 28,
        blur: 60,
        spread: -10,
        color: '#0F172A',
        opacity: 24,
      },
    },
  },
  {
    id: 'brutalist-hard',
    label: 'Hard Offset',
    description: 'Crisp Swiss brutalist shadow + border',
    effects: {
      opacity: 100,
      dropShadow: {
        enabled: true,
        x: 8,
        y: 8,
        blur: 0,
        spread: 0,
        color: '#111827',
        opacity: 90,
      },
      stroke: {
        enabled: true,
        width: 2,
        color: '#111827',
        style: 'solid',
        opacity: 100,
      },
    },
  },
  {
    id: 'inner-emboss',
    label: 'Inner Depth',
    description: 'Subtle inset shadow for recessed frames',
    effects: {
      opacity: 100,
      innerShadow: {
        enabled: true,
        x: 0,
        y: 4,
        blur: 18,
        spread: 0,
        color: '#0F172A',
        opacity: 22,
      },
    },
  },
  {
    id: 'frosted-glass',
    label: 'Glass Blur',
    description: 'Frosted glass backdrop blur + hairline rim',
    effects: {
      opacity: 92,
      backgroundBlur: 20,
      dropShadow: {
        enabled: true,
        x: 0,
        y: 12,
        blur: 32,
        spread: -4,
        color: '#0F172A',
        opacity: 12,
      },
      stroke: {
        enabled: true,
        width: 1.5,
        color: '#FFFFFF',
        style: 'solid',
        opacity: 45,
      },
    },
  },
  {
    id: 'ambient-glow',
    label: 'Soft Blur',
    description: 'Diffused ambient layer blur for orbs & accents',
    effects: {
      opacity: 90,
      layerBlur: 24,
    },
  },
];

export function hexToRgba(hex: string, opacityPct: number): string {
  const clean = (hex || '#000000').trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const a = Math.max(0, Math.min(1, opacityPct / 100));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

export function hasActiveEffects(effects?: ElementEffects): boolean {
  if (!effects) return false;
  return Boolean(
    (effects.opacity !== undefined && effects.opacity < 100) ||
      effects.dropShadow?.enabled ||
      effects.innerShadow?.enabled ||
      (effects.layerBlur !== undefined && effects.layerBlur > 0) ||
      (effects.backgroundBlur !== undefined && effects.backgroundBlur > 0) ||
      effects.stroke?.enabled
  );
}

/**
 * Computes inline CSS properties for SlideCanvas rendering of an element's effects.
 * Handles drop shadow, inner shadow, layer blur, glassmorphism backdrop blur, stroke, and opacity.
 */
export function buildElementEffectsCss(
  effects: ElementEffects | undefined,
  baseBoxShadow?: string,
  baseBorder?: string
): React.CSSProperties {
  if (!effects) return {};
  const style: React.CSSProperties = {};

  if (effects.opacity !== undefined && effects.opacity < 100) {
    style.opacity = Math.max(0, Math.min(1, effects.opacity / 100));
  }

  const shadows: string[] = [];
  if (effects.dropShadow?.enabled) {
    const ds = effects.dropShadow;
    shadows.push(
      `${ds.x}px ${ds.y}px ${Math.max(0, ds.blur)}px ${ds.spread}px ${hexToRgba(ds.color, ds.opacity)}`
    );
  } else if (baseBoxShadow && baseBoxShadow !== 'none') {
    shadows.push(baseBoxShadow);
  }

  if (effects.innerShadow?.enabled) {
    const ins = effects.innerShadow;
    shadows.push(
      `inset ${ins.x}px ${ins.y}px ${Math.max(0, ins.blur)}px ${ins.spread}px ${hexToRgba(ins.color, ins.opacity)}`
    );
  }

  if (shadows.length > 0) {
    style.boxShadow = shadows.join(', ');
  }

  if (effects.layerBlur && effects.layerBlur > 0) {
    style.filter = `blur(${effects.layerBlur}px)`;
  }

  if (effects.backgroundBlur && effects.backgroundBlur > 0) {
    style.backdropFilter = `blur(${effects.backgroundBlur}px)`;
    (style as Record<string, unknown>).WebkitBackdropFilter = `blur(${effects.backgroundBlur}px)`;
  }

  if (effects.stroke?.enabled && effects.stroke.width > 0) {
    style.border = `${effects.stroke.width}px ${effects.stroke.style || 'solid'} ${hexToRgba(
      effects.stroke.color,
      effects.stroke.opacity
    )}`;
  } else if (baseBorder) {
    style.border = baseBorder;
  }

  return style;
}

/**
 * Generates an SVG <filter> definition string for SVG / Figma export when Drop Shadow or Layer Blur is active.
 */
export function buildSvgFilterForEffects(
  filterId: string,
  effects?: ElementEffects
): { defs: string; filterAttr: string; opacityAttr: string } {
  if (!effects) {
    return { defs: '', filterAttr: '', opacityAttr: '' };
  }

  const opacityAttr =
    effects.opacity !== undefined && effects.opacity < 100
      ? ` opacity="${Math.max(0, Math.min(1, effects.opacity / 100)).toFixed(3)}"`
      : '';

  const hasDrop = Boolean(effects.dropShadow?.enabled);
  const hasBlur = Boolean(effects.layerBlur && effects.layerBlur > 0);

  if (!hasDrop && !hasBlur) {
    return { defs: '', filterAttr: '', opacityAttr };
  }

  const primitives: string[] = [];
  if (hasBlur && effects.layerBlur) {
    primitives.push(
      `<feGaussianBlur in="SourceGraphic" stdDeviation="${(effects.layerBlur * 0.5).toFixed(2)}" result="blurred" />`
    );
  }

  if (hasDrop && effects.dropShadow) {
    const ds = effects.dropShadow;
    const input = hasBlur ? 'blurred' : 'SourceGraphic';
    primitives.push(
      `<feDropShadow in="${input}" dx="${ds.x}" dy="${ds.y}" stdDeviation="${Math.max(0, ds.blur * 0.45).toFixed(2)}" flood-color="${ds.color}" flood-opacity="${Math.max(0, Math.min(1, ds.opacity / 100)).toFixed(3)}" />`
    );
  }

  const defs = `<defs><filter id="${filterId}" x="-40%" y="-40%" width="180%" height="180%">${primitives.join('')}</filter></defs>`;
  return {
    defs,
    filterAttr: ` filter="url(#${filterId})"`,
    opacityAttr,
  };
}
