import { TypeScaleRatio } from '../types/layout';

export interface FontPairing {
  id: string;
  label: string;
  heading: string;
  body: string;
  vibe: string;
}

export const CURATED_FONT_PAIRINGS: FontPairing[] = [
  {
    id: 'space-inter',
    label: 'Space Grotesk + Inter',
    heading: 'Space Grotesk',
    body: 'Inter',
    vibe: 'Modern Tech',
  },
  {
    id: 'playfair-jakarta',
    label: 'Playfair Display + Plus Jakarta Sans',
    heading: 'Playfair Display',
    body: 'Plus Jakarta Sans',
    vibe: 'Editorial Luxury',
  },
  {
    id: 'syne-dmsans',
    label: 'Syne + DM Sans',
    heading: 'Syne',
    body: 'DM Sans',
    vibe: 'Avant-Garde Studio',
  },
  {
    id: 'ibm-plex',
    label: 'IBM Plex Sans + IBM Plex Mono',
    heading: 'IBM Plex Sans',
    body: 'IBM Plex Mono',
    vibe: 'Data & Engineering',
  },
  {
    id: 'bricolage-manrope',
    label: 'Bricolage Grotesque + Manrope',
    heading: 'Bricolage Grotesque',
    body: 'Manrope',
    vibe: 'Contemporary Brand',
  },
  {
    id: 'fraunces-public',
    label: 'Fraunces + Public Sans',
    heading: 'Fraunces',
    body: 'Public Sans',
    vibe: 'Warm Editorial',
  },
  {
    id: 'archivo-dmsans',
    label: 'Archivo + DM Sans',
    heading: 'Archivo',
    body: 'DM Sans',
    vibe: 'Corporate Bold',
  },
  {
    id: 'outfit-jakarta',
    label: 'Outfit + Plus Jakarta Sans',
    heading: 'Outfit',
    body: 'Plus Jakarta Sans',
    vibe: 'Geometric Product',
  },
  {
    id: 'cormorant-manrope',
    label: 'Cormorant Garamond + Manrope',
    heading: 'Cormorant Garamond',
    body: 'Manrope',
    vibe: 'Gallery Monograph',
  },
  {
    id: 'oswald-work',
    label: 'Oswald + Work Sans',
    heading: 'Oswald',
    body: 'Work Sans',
    vibe: 'Condensed Impact',
  },
  {
    id: 'sora-dmsans',
    label: 'Sora + DM Sans',
    heading: 'Sora',
    body: 'DM Sans',
    vibe: 'Clean SaaS',
  },
  {
    id: 'baskerville-source',
    label: 'Libre Baskerville + Source Sans 3',
    heading: 'Libre Baskerville',
    body: 'Source Sans 3',
    vibe: 'Classic Publication',
  },
];

/** Canva-compatible Google Fonts catalog for custom Heading / Body picker */
export const GOOGLE_FONTS_CATALOG: { family: string; category: 'Sans' | 'Serif' | 'Display' | 'Mono' }[] = [
  { family: 'Space Grotesk', category: 'Sans' },
  { family: 'Inter', category: 'Sans' },
  { family: 'Plus Jakarta Sans', category: 'Sans' },
  { family: 'DM Sans', category: 'Sans' },
  { family: 'Manrope', category: 'Sans' },
  { family: 'Outfit', category: 'Sans' },
  { family: 'Bricolage Grotesque', category: 'Display' },
  { family: 'Syne', category: 'Display' },
  { family: 'Archivo', category: 'Sans' },
  { family: 'Public Sans', category: 'Sans' },
  { family: 'Work Sans', category: 'Sans' },
  { family: 'Sora', category: 'Sans' },
  { family: 'IBM Plex Sans', category: 'Sans' },
  { family: 'Source Sans 3', category: 'Sans' },
  { family: 'Montserrat', category: 'Sans' },
  { family: 'Poppins', category: 'Sans' },
  { family: 'Raleway', category: 'Sans' },
  { family: 'Urbanist', category: 'Sans' },
  { family: 'Rubik', category: 'Sans' },
  { family: 'Barlow', category: 'Sans' },
  { family: 'Barlow Condensed', category: 'Display' },
  { family: 'Oswald', category: 'Display' },
  { family: 'Anton', category: 'Display' },
  { family: 'Bebas Neue', category: 'Display' },
  { family: 'Playfair Display', category: 'Serif' },
  { family: 'Fraunces', category: 'Serif' },
  { family: 'Cormorant Garamond', category: 'Serif' },
  { family: 'Libre Baskerville', category: 'Serif' },
  { family: 'Lora', category: 'Serif' },
  { family: 'Merriweather', category: 'Serif' },
  { family: 'Bodoni Moda', category: 'Serif' },
  { family: 'Source Serif 4', category: 'Serif' },
  { family: 'DM Serif Display', category: 'Serif' },
  { family: 'IBM Plex Mono', category: 'Mono' },
  { family: 'JetBrains Mono', category: 'Mono' },
  { family: 'Space Mono', category: 'Mono' },
];

const loadedFonts = new Set<string>(['Plus Jakarta Sans', 'DM Sans', 'IBM Plex Mono']);

/**
 * Dynamically injects a Google Fonts stylesheet into <head> for crisp
 * live canvas rendering matching Canva's native Google Font library.
 */
export function loadGoogleFont(family: string): void {
  if (typeof document === 'undefined' || !family || loadedFonts.has(family)) {
    return;
  }
  loadedFonts.add(family);
  const encoded = encodeURIComponent(family).replace(/%20/g, '+');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700&display=swap`;
  link.dataset.modulaFont = family;
  document.head.appendChild(link);
}

export interface ModularTypeScale {
  display: number;
  h1: number;
  h2: number;
  h3: number;
  body: number;
  caption: number;
  eyebrow: number;
}

/**
 * Computes a mathematically consistent modular type scale in 1920x1080 px space.
 */
export function getModularTypeScale(ratio: TypeScaleRatio): ModularTypeScale {
  const base = 24; // Crisp 24px body in 1920x1080 (= 12pt in PPTX)
  return {
    eyebrow: Math.round(base / Math.pow(ratio, 0.85)), // ~18-20px
    caption: Math.round(base / Math.pow(ratio, 0.65)), // ~20-21px
    body: base,
    h3: Math.round(base * ratio), // 30-32px
    h2: Math.round(base * Math.pow(ratio, 2)), // 38-43px
    h1: Math.round(base * Math.pow(ratio, 3.2)), // 52-64px
    display: Math.round(base * Math.pow(ratio, 4.1)), // 64-86px
  };
}

/**
 * Box-adaptive typography sizing: clamps font size dynamically based on
 * container width, height, and character length so text never overflows.
 */
export function computeAdaptiveFontSize(params: {
  boxW: number;
  boxH: number;
  text: string;
  preferredPx: number;
  minPx: number;
  maxPx: number;
  maxLines?: number;
  charWidthFactor?: number;
}): number {
  const {
    boxW,
    boxH,
    text,
    preferredPx,
    minPx,
    maxPx,
    maxLines = 3,
    charWidthFactor = 0.56,
  } = params;

  const padX = Math.min(48, Math.max(20, boxW * 0.1));
  const padY = Math.min(40, Math.max(16, boxH * 0.12));
  const availW = Math.max(60, boxW - padX * 2);
  const availH = Math.max(32, boxH - padY * 2);

  const length = Math.max(4, text.length);
  // Estimate size that fits within available lines and width
  const widthConstrained = (availW * maxLines) / (length * charWidthFactor);
  // Estimate size that fits vertically within available box height
  const heightConstrained = availH / (maxLines * 1.22);

  const fitted = Math.min(preferredPx, widthConstrained, heightConstrained);
  return Math.round(Math.max(minPx, Math.min(maxPx, fitted)));
}
