import { AestheticStyle, ColorMode, PaletteTokens } from '../types/layout';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface Hsl {
  h: number;
  s: number;
  l: number;
}

export function normalizeHex(input: string, fallback = '#2563EB'): string {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return fallback.toUpperCase();
}

export function hexToRgb(hex: string): Rgb {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function hslToHex(hsl: Hsl): string {
  return rgbToHex(hslToRgb(hsl));
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, weightB));
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * WCAG Contrast Auto-Adjustment: selects the highest-contrast readable ink
 * and a balanced secondary muted tone against any background surface.
 */
export function computeReadableInk(bgHex: string): { primary: string; muted: string } {
  const lightCandidate = '#FFFFFF';
  const darkCandidate = '#111315';
  const lightContrast = contrastRatio(bgHex, lightCandidate);
  const darkContrast = contrastRatio(bgHex, darkCandidate);

  if (lightContrast >= darkContrast) {
    return {
      primary: '#F9FAFB',
      muted: mixHex('#F9FAFB', bgHex, 0.34),
    };
  }
  return {
    primary: '#111315',
    muted: mixHex('#111315', bgHex, 0.42),
  };
}

interface RawPaletteSeed {
  name: string;
  isDark: boolean;
  background: string;
  surface: string;
  surfaceAlt: string;
  accent: string;
}

const STYLE_PALETTES: Record<AestheticStyle, RawPaletteSeed[]> = {
  'minimal-editorial': [
    {
      name: 'Swiss Paper & Cobalt',
      isDark: false,
      background: '#FAFAF9',
      surface: '#F2F2EF',
      surfaceAlt: '#E7E7E2',
      accent: '#1D4ED8',
    },
    {
      name: 'Gallery Alabaster & Vermilion',
      isDark: false,
      background: '#FFFFFF',
      surface: '#F5F5F4',
      surfaceAlt: '#ECECE9',
      accent: '#D9381E',
    },
    {
      name: 'Monolith Ink & Stone',
      isDark: false,
      background: '#F7F7F5',
      surface: '#FFFFFF',
      surfaceAlt: '#EAEAE6',
      accent: '#18181B',
    },
    {
      name: 'Nordic Chalk & Pine',
      isDark: false,
      background: '#F8F9F8',
      surface: '#EEF1EF',
      surfaceAlt: '#E2E7E4',
      accent: '#166534',
    },
  ],
  'modern-tech': [
    {
      name: 'Crisp Ice & Electric Blue',
      isDark: false,
      background: '#F6F8FC',
      surface: '#FFFFFF',
      surfaceAlt: '#EAEFF8',
      accent: '#2563EB',
    },
    {
      name: 'Cool Slate & Indigo',
      isDark: false,
      background: '#F4F6FA',
      surface: '#FFFFFF',
      surfaceAlt: '#E6EAF3',
      accent: '#4F46E5',
    },
    {
      name: 'Titanium White & Teal',
      isDark: false,
      background: '#F5F9FA',
      surface: '#FFFFFF',
      surfaceAlt: '#E5F0F2',
      accent: '#0D9488',
    },
    {
      name: 'Carbon Mist & Signal Orange',
      isDark: false,
      background: '#F7F8FA',
      surface: '#FFFFFF',
      surfaceAlt: '#ECEEF2',
      accent: '#EA580C',
    },
  ],
  'corporate-bold': [
    {
      name: 'Executive Navy & Gold',
      isDark: false,
      background: '#FFFFFF',
      surface: '#F1F4F8',
      surfaceAlt: '#E2E8F0',
      accent: '#0F2B5B',
    },
    {
      name: 'Boardroom Steel & Crimson',
      isDark: false,
      background: '#F8F9FB',
      surface: '#EEF1F6',
      surfaceAlt: '#E2E6EE',
      accent: '#B91C1C',
    },
    {
      name: 'Global Summit & Emerald',
      isDark: false,
      background: '#FAFBFC',
      surface: '#EFF3F6',
      surfaceAlt: '#E3E9EE',
      accent: '#047857',
    },
    {
      name: 'Institutional Charcoal & Royal',
      isDark: false,
      background: '#F4F5F7',
      surface: '#FFFFFF',
      surfaceAlt: '#E6E9EF',
      accent: '#1E40AF',
    },
  ],
  'warm-organic': [
    {
      name: 'Linen & Olive Bark',
      isDark: false,
      background: '#F7F4EE',
      surface: '#EFEAE0',
      surfaceAlt: '#E5DED0',
      accent: '#3F6212',
    },
    {
      name: 'Travertine & Espresso',
      isDark: false,
      background: '#F6F3EE',
      surface: '#FFFFFF',
      surfaceAlt: '#EAE4DA',
      accent: '#78350F',
    },
    {
      name: 'Sandstone & Forest Sage',
      isDark: false,
      background: '#F5F4F0',
      surface: '#EAE8E0',
      surfaceAlt: '#DFDDD2',
      accent: '#2F5D50',
    },
    {
      name: 'Oatmeal & Rust Clay',
      isDark: false,
      background: '#F8F5F0',
      surface: '#EFEAE2',
      surfaceAlt: '#E6DFD3',
      accent: '#9A3412',
    },
  ],
  'dark-mode': [
    {
      name: 'Obsidian & Cobalt Signal',
      isDark: true,
      background: '#0C0E12',
      surface: '#151921',
      surfaceAlt: '#1E2430',
      accent: '#3B82F6',
    },
    {
      name: 'Graphite & Mint Volt',
      isDark: true,
      background: '#0E1111',
      surface: '#171C1C',
      surfaceAlt: '#212828',
      accent: '#10B981',
    },
    {
      name: 'Noir Studio & Amber',
      isDark: true,
      background: '#101012',
      surface: '#1A1A1F',
      surfaceAlt: '#25252C',
      accent: '#F59E0B',
    },
    {
      name: 'Deep Midnight & Coral',
      isDark: true,
      background: '#0B0F1A',
      surface: '#141B2D',
      surfaceAlt: '#1D263E',
      accent: '#F43F5E',
    },
  ],
};

function finalizeTokens(seed: RawPaletteSeed): PaletteTokens {
  const accentSoft = seed.isDark
    ? mixHex(seed.surface, seed.accent, 0.24)
    : mixHex(seed.background, seed.accent, 0.11);

  const border = seed.isDark
    ? mixHex(seed.surface, '#FFFFFF', 0.12)
    : mixHex(seed.background, '#111315', 0.11);

  const inkBg = computeReadableInk(seed.background);
  const inkSurface = computeReadableInk(seed.surface);
  const inkAccent = computeReadableInk(seed.accent);
  const inkAccentSoft = computeReadableInk(accentSoft);

  return {
    name: seed.name,
    isDark: seed.isDark,
    background: seed.background,
    surface: seed.surface,
    surfaceAlt: seed.surfaceAlt,
    accent: seed.accent,
    accentSoft,
    border,
    textOnBg: inkBg.primary,
    mutedOnBg: inkBg.muted,
    textOnSurface: inkSurface.primary,
    mutedOnSurface: inkSurface.muted,
    textOnAccent: inkAccent.primary,
    textOnAccentSoft: inkAccentSoft.primary,
  };
}

export function getAutoPaletteCount(aesthetic: AestheticStyle): number {
  return STYLE_PALETTES[aesthetic].length;
}

export function buildAutoPalette(aesthetic: AestheticStyle, index: number): PaletteTokens {
  const list = STYLE_PALETTES[aesthetic];
  const safeIdx = ((index % list.length) + list.length) % list.length;
  return finalizeTokens(list[safeIdx]);
}

/**
 * Derives a complete 60-30-10 palette from 1 to 3 user brand HEX codes
 * with automatic light/dark surface tints and WCAG contrast foregrounds.
 */
export function buildCustomBrandPalette(
  brandHexes: string[],
  aesthetic: AestheticStyle
): PaletteTokens {
  const validHexes = brandHexes
    .map((h) => h.trim())
    .filter((h) => /^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(h))
    .map((h) => normalizeHex(h));

  const primary = validHexes[0] || '#2563EB';
  const secondary = validHexes[1];
  const tertiary = validHexes[2];

  const primaryHsl = rgbToHsl(hexToRgb(primary));
  const isDark = aesthetic === 'dark-mode';

  let background: string;
  let surface: string;
  let surfaceAlt: string;
  let accent: string = primary;

  if (isDark) {
    // 60% deep dark neutral subtly harmonized with primary hue
    background = hslToHex({ h: primaryHsl.h, s: Math.min(18, primaryHsl.s * 0.25), l: 7 });
    surface = secondary
      ? mixHex(background, secondary, 0.14)
      : hslToHex({ h: primaryHsl.h, s: Math.min(16, primaryHsl.s * 0.22), l: 12 });
    surfaceAlt = tertiary
      ? mixHex(surface, tertiary, 0.18)
      : hslToHex({ h: primaryHsl.h, s: Math.min(18, primaryHsl.s * 0.24), l: 17 });
    // Ensure accent pops on dark surfaces
    if (primaryHsl.l < 38) {
      accent = hslToHex({ h: primaryHsl.h, s: Math.max(55, primaryHsl.s), l: 56 });
    }
  } else {
    // 60% clean light neutral tinted < 5% with brand harmony
    background = hslToHex({ h: primaryHsl.h, s: Math.min(14, primaryHsl.s * 0.18), l: 98 });
    surface = secondary
      ? mixHex('#FFFFFF', secondary, 0.08)
      : hslToHex({ h: primaryHsl.h, s: Math.min(16, primaryHsl.s * 0.22), l: 94 });
    surfaceAlt = tertiary
      ? mixHex('#FFFFFF', tertiary, 0.14)
      : hslToHex({ h: primaryHsl.h, s: Math.min(18, primaryHsl.s * 0.26), l: 89 });
    // Ensure accent has solid legibility if user entered near-white
    if (primaryHsl.l > 82) {
      accent = hslToHex({ h: primaryHsl.h, s: Math.max(45, primaryHsl.s), l: 42 });
    }
  }

  return finalizeTokens({
    name: `Custom Brand (${primary})`,
    isDark,
    background,
    surface,
    surfaceAlt,
    accent,
  });
}

export function resolvePalette(
  colorMode: ColorMode,
  aesthetic: AestheticStyle,
  paletteIndex: number,
  customBrandHex: string[]
): PaletteTokens {
  if (colorMode === 'custom') {
    return buildCustomBrandPalette(customBrandHex, aesthetic);
  }
  return buildAutoPalette(aesthetic, paletteIndex);
}
