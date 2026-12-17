import { AestheticStyle, ColorMode, PaletteTokens, SurfaceStyle } from '../types/layout';

export interface WorldStyleRecipe {
  id: AestheticStyle;
  label: string;
  shortLabel: string;
  surfaceStyle: SurfaceStyle;
  cornerRadius: number;
  headingFont: string;
  bodyFont: string;
}

export const WORLD_STYLE_PRESETS: WorldStyleRecipe[] = [
  {
    id: 'minimal-editorial',
    label: 'Minimal Editorial',
    shortLabel: 'Minimal',
    surfaceStyle: 'outlined',
    cornerRadius: 12,
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
  },
  {
    id: 'modern-tech',
    label: 'Clean Tech Bento',
    shortLabel: 'Tech Bento',
    surfaceStyle: 'elevated',
    cornerRadius: 16,
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
  },
  {
    id: 'swiss-brutalist',
    label: 'Swiss Brutalist',
    shortLabel: 'Swiss Bold',
    surfaceStyle: 'outlined',
    cornerRadius: 0,
    headingFont: 'Syne',
    bodyFont: 'IBM Plex Sans',
  },
  {
    id: 'color-block-mosaic',
    label: 'Color-Block Mosaic',
    shortLabel: 'Color Block',
    surfaceStyle: 'flat',
    cornerRadius: 8,
    headingFont: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
  },
  {
    id: 'editorial-magazine',
    label: 'Editorial Magazine',
    shortLabel: 'Magazine',
    surfaceStyle: 'flat',
    cornerRadius: 4,
    headingFont: 'Fraunces',
    bodyFont: 'Plus Jakarta Sans',
  },
  {
    id: 'corporate-bold',
    label: 'Corporate Narrative',
    shortLabel: 'Corporate',
    surfaceStyle: 'outlined',
    cornerRadius: 12,
    headingFont: 'Manrope',
    bodyFont: 'DM Sans',
  },
  {
    id: 'warm-organic',
    label: 'Warm Organic',
    shortLabel: 'Organic',
    surfaceStyle: 'flat',
    cornerRadius: 16,
    headingFont: 'Playfair Display',
    bodyFont: 'DM Sans',
  },
  {
    id: 'dark-mode',
    label: 'Dark Studio',
    shortLabel: 'Dark Mode',
    surfaceStyle: 'outlined',
    cornerRadius: 16,
    headingFont: 'Bricolage Grotesque',
    bodyFont: 'Plus Jakarta Sans',
  },
];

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
  'swiss-brutalist': [
    {
      name: 'Acid Lime & Carbon Ink',
      isDark: false,
      background: '#F4F6F0',
      surface: '#FFFFFF',
      surfaceAlt: '#E6F59C',
      accent: '#A3E635',
    },
    {
      name: 'Signal Yellow & Pitch Black',
      isDark: false,
      background: '#F8F8F5',
      surface: '#FFFFFF',
      surfaceAlt: '#ECECE4',
      accent: '#111111',
    },
    {
      name: 'International Vermilion & Chalk',
      isDark: false,
      background: '#F5F4F0',
      surface: '#FFFFFF',
      surfaceAlt: '#E8E6DF',
      accent: '#E11D48',
    },
    {
      name: 'Neo Volt & Deep Obsidian',
      isDark: true,
      background: '#0B0D0C',
      surface: '#141816',
      surfaceAlt: '#1F2522',
      accent: '#BEF264',
    },
  ],
  'color-block-mosaic': [
    {
      name: 'Forest Emerald & Acid Volt',
      isDark: true,
      background: '#092B24',
      surface: '#113E34',
      surfaceAlt: '#195447',
      accent: '#A3E635',
    },
    {
      name: 'Deep Cobalt & Signal Tangerine',
      isDark: true,
      background: '#0D1B3E',
      surface: '#162857',
      surfaceAlt: '#1F3772',
      accent: '#FB923C',
    },
    {
      name: 'Botanical Moss & Bright Lime',
      isDark: false,
      background: '#F3F7F2',
      surface: '#E4EFE2',
      surfaceAlt: '#D2E4D0',
      accent: '#15803D',
    },
    {
      name: 'Studio Plum & Electric Mint',
      isDark: true,
      background: '#1E1130',
      surface: '#2C1946',
      surfaceAlt: '#3B235C',
      accent: '#34D399',
    },
  ],
  'editorial-magazine': [
    {
      name: 'Alabaster & Botanical Green',
      isDark: false,
      background: '#FFFFFF',
      surface: '#F4F7F4',
      surfaceAlt: '#E7EFE8',
      accent: '#16A34A',
    },
    {
      name: 'Editorial Ivory & Deep Burgundy',
      isDark: false,
      background: '#FAF8F5',
      surface: '#F2EEE7',
      surfaceAlt: '#E6DFD4',
      accent: '#881337',
    },
    {
      name: 'Monograph White & Ink Slate',
      isDark: false,
      background: '#FCFCFB',
      surface: '#F3F4F6',
      surfaceAlt: '#E5E7EB',
      accent: '#0F172A',
    },
    {
      name: 'Soft Parchment & Maritime Blue',
      isDark: false,
      background: '#F9F8F4',
      surface: '#F0EFE9',
      surfaceAlt: '#E3E1D8',
      accent: '#1E3A8A',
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

const PROCEDURAL_PALETTE_POOL = 2048;

const AESTHETIC_HUE_OFFSET: Record<AestheticStyle, number> = {
  'minimal-editorial': 18,
  'modern-tech': 198,
  'swiss-brutalist': 4,
  'color-block-mosaic': 42,
  'editorial-magazine': 312,
  'corporate-bold': 224,
  'warm-organic': 32,
  'dark-mode': 258,
};

type HarmonyScheme =
  | 'tinted-editorial'
  | 'analogous-rich'
  | 'split-complementary'
  | 'complementary-bold'
  | 'triadic-gallery'
  | 'monochrome-depth';

const HARMONY_SCHEMES: { id: HarmonyScheme; label: string }[] = [
  { id: 'tinted-editorial', label: 'Editorial' },
  { id: 'analogous-rich', label: 'Analogous' },
  { id: 'split-complementary', label: 'Split' },
  { id: 'complementary-bold', label: 'Contrast' },
  { id: 'triadic-gallery', label: 'Triad' },
  { id: 'monochrome-depth', label: 'Monograph' },
];

const HUE_FAMILY_LABELS: { maxHue: number; label: string }[] = [
  { maxHue: 14, label: 'Vermilion' },
  { maxHue: 32, label: 'Terracotta' },
  { maxHue: 48, label: 'Amber' },
  { maxHue: 66, label: 'Ochre' },
  { maxHue: 92, label: 'Olive' },
  { maxHue: 138, label: 'Sage' },
  { maxHue: 164, label: 'Emerald' },
  { maxHue: 190, label: 'Teal' },
  { maxHue: 212, label: 'Cerulean' },
  { maxHue: 242, label: 'Cobalt' },
  { maxHue: 266, label: 'Indigo' },
  { maxHue: 294, label: 'Violet' },
  { maxHue: 326, label: 'Plum' },
  { maxHue: 348, label: 'Rose' },
  { maxHue: 360, label: 'Crimson' },
];

function hueFamilyLabel(hue: number): string {
  const h = ((hue % 360) + 360) % 360;
  return (HUE_FAMILY_LABELS.find((item) => h <= item.maxHue) || HUE_FAMILY_LABELS[0]).label;
}

/** Deterministic 0..1 pseudo-random hash for smooth, repeatable variation */
function hash01(seed: number, salt: number): number {
  let x = (seed * 374761393 + salt * 668265263) | 0;
  x = (x ^ (x >>> 13)) * 1274126177;
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

/**
 * Generates a rich, editorial, WCAG-verified 60-30-10 palette using
 * Golden Angle hue distribution (137.508 deg) + 6 color-theory harmony schemes,
 * calibrated to the active AestheticStyle so every shuffle feels genuinely new.
 */
function buildProceduralHarmonyPalette(
  aesthetic: AestheticStyle,
  step: number
): PaletteTokens {
  const GOLDEN_ANGLE = 137.50776405;
  const r1 = hash01(step, 11);
  const r2 = hash01(step, 29);
  const r3 = hash01(step, 53);

  // Golden Angle guarantees consecutive shuffles jump across the color wheel
  let baseHue = (step * GOLDEN_ANGLE + AESTHETIC_HUE_OFFSET[aesthetic] + r1 * 18) % 360;

  // Bias Warm Organic slightly toward organic earth/botanical/mineral zones while still covering full spectrum
  if (aesthetic === 'warm-organic' && r2 < 0.65) {
    const organicZones = [18, 34, 48, 86, 142, 168, 348];
    const zone = organicZones[step % organicZones.length];
    baseHue = (zone + (r1 - 0.5) * 24 + 360) % 360;
  }

  const scheme = HARMONY_SCHEMES[step % HARMONY_SCHEMES.length];

  // Derive secondary & accent hues from color-theory harmony rules
  let surfaceHue = baseHue;
  let altHue = baseHue;
  let accentHue = baseHue;

  switch (scheme.id) {
    case 'analogous-rich':
      surfaceHue = baseHue;
      altHue = (baseHue + (r2 > 0.5 ? 28 : 332)) % 360;
      accentHue = (baseHue + (r2 > 0.5 ? 36 : 324)) % 360;
      break;
    case 'split-complementary':
      surfaceHue = baseHue;
      altHue = (baseHue + 150) % 360;
      accentHue = (baseHue + 210) % 360;
      break;
    case 'complementary-bold':
      surfaceHue = baseHue;
      altHue = (baseHue + 12) % 360;
      accentHue = (baseHue + 180) % 360;
      break;
    case 'triadic-gallery':
      surfaceHue = baseHue;
      altHue = (baseHue + 118) % 360;
      accentHue = (baseHue + 242) % 360;
      break;
    case 'monochrome-depth':
      surfaceHue = baseHue;
      altHue = (baseHue + 6) % 360;
      accentHue = (baseHue + 356) % 360;
      break;
    case 'tinted-editorial':
    default:
      surfaceHue = baseHue;
      altHue = (baseHue + 22) % 360;
      accentHue = (baseHue + (r3 > 0.5 ? 165 : 25)) % 360;
      break;
  }

  // Decide dark vs light mood calibrated to aesthetic style
  const isDark =
    aesthetic === 'dark-mode'
      ? true
      : aesthetic === 'color-block-mosaic'
      ? step % 3 !== 2
      : aesthetic === 'swiss-brutalist' || aesthetic === 'editorial-magazine'
      ? step % 5 === 4
      : aesthetic === 'corporate-bold' || aesthetic === 'modern-tech'
      ? step % 6 === 5
      : false;

  let background: string;
  let surface: string;
  let surfaceAlt: string;
  let accent: string;

  if (aesthetic === 'color-block-mosaic') {
    if (isDark) {
      // Rich deep architectural blocks (plum, forest, obsidian cobalt, espresso, deep petrol)
      background = hslToHex({ h: surfaceHue, s: 26 + r1 * 24, l: 10 + r2 * 6 });
      surface = hslToHex({ h: surfaceHue, s: 28 + r2 * 24, l: 17 + r3 * 7 });
      surfaceAlt = hslToHex({ h: altHue, s: 32 + r1 * 26, l: 23 + r2 * 7 });
      accent = hslToHex({ h: accentHue, s: 68 + r3 * 20, l: 54 + r1 * 12 });
    } else {
      // Saturated gallery color-block paper (warm peach, sage block, celadon, periwinkle, butter sand)
      background = hslToHex({ h: surfaceHue, s: 24 + r1 * 22, l: 91 + r2 * 4 });
      surface = hslToHex({ h: surfaceHue, s: 28 + r2 * 24, l: 84 + r3 * 5 });
      surfaceAlt = hslToHex({ h: altHue, s: 32 + r3 * 22, l: 77 + r1 * 6 });
      accent = hslToHex({ h: accentHue, s: 62 + r2 * 24, l: 38 + r3 * 12 });
    }
  } else if (isDark) {
    // Refined dark studio / deep editorial ink
    const bgSat = aesthetic === 'swiss-brutalist' ? 6 + r1 * 10 : 16 + r1 * 22;
    background = hslToHex({ h: surfaceHue, s: bgSat, l: 6 + r2 * 4 });
    surface = hslToHex({ h: surfaceHue, s: bgSat + 4, l: 11 + r3 * 4 });
    surfaceAlt = hslToHex({ h: altHue, s: Math.min(36, bgSat + 10), l: 16 + r1 * 5 });
    accent = hslToHex({
      h: accentHue,
      s: 60 + r2 * 26,
      l: 54 + r3 * 13,
    });
  } else {
    // Rich Light & Tinted Editorial Spectrum
    const tintedPaperMode = step % 3 === 1 || aesthetic === 'warm-organic' || aesthetic === 'editorial-magazine';
    const bgSat =
      aesthetic === 'swiss-brutalist'
        ? 4 + r1 * 8
        : tintedPaperMode
        ? 14 + r1 * 20
        : 6 + r1 * 12;
    const bgLight = tintedPaperMode ? 94 + r2 * 3.5 : 97.5 + r2 * 2;
    const surfSat = tintedPaperMode ? 18 + r2 * 22 : 10 + r2 * 14;
    const surfLight = tintedPaperMode ? 88.5 + r3 * 4 : 93 + r3 * 3;
    const altSat = tintedPaperMode ? 24 + r3 * 22 : 16 + r3 * 16;
    const altLight = tintedPaperMode ? 82.5 + r1 * 4.5 : 87.5 + r1 * 3.5;

    const accentSat =
      aesthetic === 'warm-organic'
        ? 44 + r1 * 26
        : aesthetic === 'editorial-magazine'
        ? 48 + r2 * 26
        : aesthetic === 'swiss-brutalist'
        ? 72 + r2 * 20
        : 58 + r1 * 26;
    // Keep yellow/lime hues darker so white/dark contrast stays crisp and never neon-washed
    const isYellowZone = accentHue >= 45 && accentHue <= 85;
    const accentLight = isYellowZone ? 34 + r3 * 9 : 34 + r3 * 16;

    background = hslToHex({ h: surfaceHue, s: bgSat, l: bgLight });
    surface = hslToHex({ h: surfaceHue, s: surfSat, l: surfLight });
    surfaceAlt = hslToHex({ h: altHue, s: altSat, l: altLight });
    accent = hslToHex({ h: accentHue, s: accentSat, l: accentLight });
  }

  const moodTag = isDark ? 'Nocturne' : scheme.label;
  return finalizeTokens({
    name: `${hueFamilyLabel(accentHue)} · ${moodTag}`,
    isDark,
    background,
    surface,
    surfaceAlt,
    accent,
  });
}

export function getAutoPaletteCount(aesthetic: AestheticStyle): number {
  return STYLE_PALETTES[aesthetic].length + PROCEDURAL_PALETTE_POOL;
}

/**
 * Hybrid Auto Palette Resolver:
 * - Index 0 is always the curated signature default for the aesthetic.
 * - Remaining curated palettes are interleaved on even indices (2, 4, 6...)
 *   while odd indices and all indices beyond curated use the 2,048-palette
 *   Golden-Angle Procedural Harmony Engine so the very first Shuffle click
 *   delivers rich, non-repeating color variety.
 */
export function buildAutoPalette(aesthetic: AestheticStyle, index: number): PaletteTokens {
  const curated = STYLE_PALETTES[aesthetic];
  const total = getAutoPaletteCount(aesthetic);
  const safeIdx = ((index % total) + total) % total;

  if (safeIdx === 0) {
    return finalizeTokens(curated[0]);
  }

  // Interleave remaining curated signatures on even slots (2, 4, 6...)
  if (safeIdx % 2 === 0 && safeIdx / 2 < curated.length) {
    return finalizeTokens(curated[safeIdx / 2]);
  }

  return buildProceduralHarmonyPalette(aesthetic, safeIdx);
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
  const isDark = aesthetic === 'dark-mode' || aesthetic === 'color-block-mosaic';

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

/**
 * Applies a user-chosen HEX directly to the 60% main canvas background
 * while recalculating WCAG-verified primary/muted foreground ink on that background.
 */
export function applyCustomBackgroundToPalette(
  base: PaletteTokens,
  customBgHex?: string
): PaletteTokens {
  if (!customBgHex || !/^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(customBgHex.trim())) {
    return base;
  }
  const bg = normalizeHex(customBgHex.trim());
  const bgText = computeReadableInk(bg);
  const bgHsl = rgbToHsl(hexToRgb(bg));
  return {
    ...base,
    background: bg,
    isDark: bgHsl.l < 46,
    textOnBg: bgText.primary,
    mutedOnBg: bgText.muted,
  };
}

export function resolvePalette(
  colorMode: ColorMode,
  aesthetic: AestheticStyle,
  paletteIndex: number,
  customBrandHex: string[],
  customBackgroundHex?: string
): PaletteTokens {
  const base =
    colorMode === 'custom'
      ? buildCustomBrandPalette(customBrandHex, aesthetic)
      : buildAutoPalette(aesthetic, paletteIndex);
  return customBackgroundHex ? applyCustomBackgroundToPalette(base, customBackgroundHex) : base;
}
