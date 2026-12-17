import { PaletteTokens, SavedColorPalette } from '../types/layout';
import { getContrastColorsForHex } from './colorSpecimenEngine';
import { hexToRgbValues, normalizeHex6 } from './colorPaletteBoxEngine';

const STORAGE_KEY = 'modula_saved_color_palettes_v1';

export function loadSavedColorPalettes(): SavedColorPalette[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === 'string' && Array.isArray(p.colors) && p.colors.length > 0)
      .map((p) => ({
        id: String(p.id),
        name: String(p.name || 'Custom Palette'),
        colors: p.colors.map((c: string) => normalizeHex6(c)),
        createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function persistSavedColorPalettes(palettes: SavedColorPalette[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(palettes));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgbValues(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function saturationScore(hex: string): number {
  const { r, g, b } = hexToRgbValues(hex);
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  return (max - min) / (1 - Math.abs(2 * l - 1));
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgbValues(hexA);
  const b = hexToRgbValues(hexB);
  const t = Math.max(0, Math.min(1, weightB));
  const r = Math.round(a.r * (1 - t) + b.r * t);
  const g = Math.round(a.g * (1 - t) + b.g * t);
  const bl = Math.round(a.b * (1 - t) + b.b * t);
  const toH = (v: number) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(bl)}`.toUpperCase();
}

/**
 * Derives a complete, WCAG-verified Modula deck PaletteTokens theme from any user-customized
 * Color Palette array so users can click "Apply to All Pages" or "Apply to This Slide"
 * and get an instant cohesive brand deck.
 */
export function buildPaletteTokensFromCustomColors(
  rawColors: string[],
  name = 'Custom Brand Palette'
): PaletteTokens {
  const colors = (rawColors.length > 0 ? rawColors : ['#042E7B', '#1883FF', '#E3F2FF']).map(
    normalizeHex6
  );

  // Sort by luminance (darkest -> lightest) and also find the most vivid accent color
  const byLum = [...colors].sort((a, b) => relativeLuminance(a) - relativeLuminance(b));
  const bySat = [...colors].sort((a, b) => {
    const scoreA = saturationScore(a) * (1 - Math.abs(relativeLuminance(a) - 0.35));
    const scoreB = saturationScore(b) * (1 - Math.abs(relativeLuminance(b) - 0.35));
    return scoreB - scoreA;
  });

  const lightest = byLum[byLum.length - 1];
  const darkest = byLum[0];
  const accent = bySat[0] || colors[Math.floor(colors.length / 2)] || colors[0];
  const lightestLum = relativeLuminance(lightest);
  const darkestLum = relativeLuminance(darkest);
  const avgLum = colors.reduce((acc, c) => acc + relativeLuminance(c), 0) / colors.length;

  // Decide light editorial vs dark mode cleanly based on the palette's own brightness
  const isDark = avgLum < 0.22 && lightestLum < 0.55;

  const background = isDark
    ? mixHex(darkest, '#0A0D14', 0.45)
    : lightestLum > 0.85
    ? mixHex(lightest, '#FFFFFF', 0.45)
    : mixHex(lightest, '#FFFFFF', 0.84);

  const surface = isDark
    ? mixHex(darkest, '#1A202C', 0.35)
    : lightestLum > 0.78
    ? mixHex(lightest, '#FFFFFF', 0.22)
    : mixHex(accent, '#FFFFFF', 0.9);

  const surfaceAlt = isDark
    ? mixHex(accent, '#141923', 0.76)
    : colors.length >= 2 && relativeLuminance(byLum[byLum.length - 2]) > 0.65
    ? mixHex(byLum[byLum.length - 2], '#FFFFFF', 0.32)
    : mixHex(accent, '#FFFFFF', 0.82);

  const accentSoft = isDark
    ? mixHex(accent, '#101522', 0.68)
    : mixHex(accent, '#FFFFFF', 0.82);

  const border = isDark
    ? mixHex(accent, '#FFFFFF', 0.16)
    : mixHex(darkest, '#FFFFFF', 0.82);

  const onBg = getContrastColorsForHex(background);
  const onSurface = getContrastColorsForHex(surface);
  const onAccent = getContrastColorsForHex(accent);
  const onAccentSoft = getContrastColorsForHex(accentSoft);

  return {
    name,
    isDark,
    background,
    surface,
    surfaceAlt,
    accent,
    accentSoft,
    border,
    textOnBg: onBg.text,
    mutedOnBg: onBg.muted,
    textOnSurface: onSurface.text,
    mutedOnSurface: onSurface.muted,
    textOnAccent: onAccent.text,
    textOnAccentSoft: onAccentSoft.text,
  };
}
