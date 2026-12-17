import { CustomSvgVectorAsset } from '../types/layout';

export const MAX_EDITABLE_SVG_COLORS = 5;

const NAMED_CSS_COLORS: Record<string, string> = {
  aliceblue: '#F0F8FF',
  antiquewhite: '#FAEBD7',
  aqua: '#00FFFF',
  aquamarine: '#7FFFD4',
  azure: '#F0FFFF',
  beige: '#F5F5DC',
  bisque: '#FFE4C4',
  black: '#000000',
  blanchedalmond: '#FFEBCD',
  blue: '#0000FF',
  blueviolet: '#8A2BE2',
  brown: '#A52A2A',
  burlywood: '#DEB887',
  cadetblue: '#5F9EA0',
  chartreuse: '#7FFF00',
  chocolate: '#D2691E',
  coral: '#FF7F50',
  cornflowerblue: '#6495ED',
  cornsilk: '#FFF8DC',
  crimson: '#DC143C',
  cyan: '#00FFFF',
  darkblue: '#00008B',
  darkcyan: '#008B8B',
  darkgoldenrod: '#B8860B',
  darkgray: '#A9A9A9',
  darkgreen: '#006400',
  darkgrey: '#A9A9A9',
  darkkhaki: '#BDB76B',
  darkmagenta: '#8B008B',
  darkolivegreen: '#556B2F',
  darkorange: '#FF8C00',
  darkorchid: '#9932CC',
  darkred: '#8B0000',
  darksalmon: '#E9967A',
  darkseagreen: '#8FBC8F',
  darkslateblue: '#483D8B',
  darkslategray: '#2F4F4F',
  darkslategrey: '#2F4F4F',
  darkturquoise: '#00CED1',
  darkviolet: '#9400D3',
  deeppink: '#FF1493',
  deepskyblue: '#00BFFF',
  dimgray: '#696969',
  dimgrey: '#696969',
  dodgerblue: '#1E90FF',
  firebrick: '#B22222',
  floralwhite: '#FFFAF0',
  forestgreen: '#228B22',
  fuchsia: '#FF00FF',
  gainsboro: '#DCDCDC',
  ghostwhite: '#F8F8FF',
  gold: '#FFD700',
  goldenrod: '#DAA520',
  gray: '#808080',
  green: '#008000',
  greenyellow: '#ADFF2F',
  grey: '#808080',
  honeydew: '#F0FFF0',
  hotpink: '#FF69B4',
  indianred: '#CD5C5C',
  indigo: '#4B0082',
  ivory: '#FFFFF0',
  khaki: '#F0E68C',
  lavender: '#E6E6FA',
  lavenderblush: '#FFF0F5',
  lawngreen: '#7CFC00',
  lemonchiffon: '#FFFACD',
  lightblue: '#ADD8E6',
  lightcoral: '#F08080',
  lightcyan: '#E0FFFF',
  lightgoldenrodyellow: '#FAFAD2',
  lightgray: '#D3D3D3',
  lightgreen: '#90EE90',
  lightgrey: '#D3D3D3',
  lightpink: '#FFB6C1',
  lightsalmon: '#FFA07A',
  lightseagreen: '#20B2AA',
  lightskyblue: '#87CEFA',
  lightslategray: '#778899',
  lightslategrey: '#778899',
  lightsteelblue: '#B0C4DE',
  lightyellow: '#FFFFE0',
  lime: '#00FF00',
  limegreen: '#32CD32',
  linen: '#FAF0E6',
  magenta: '#FF00FF',
  maroon: '#800000',
  mediumaquamarine: '#66CDAA',
  mediumblue: '#0000CD',
  mediumorchid: '#BA55D3',
  mediumpurple: '#9370DB',
  mediumseagreen: '#3CB371',
  mediumslateblue: '#7B68EE',
  mediumspringgreen: '#00FA9A',
  mediumturquoise: '#48D1CC',
  mediumvioletred: '#C71585',
  midnightblue: '#191970',
  mintcream: '#F5FFFA',
  mistyrose: '#FFE4E1',
  moccasin: '#FFE4B5',
  navajowhite: '#FFDEAD',
  navy: '#000080',
  oldlace: '#FDF5E6',
  olive: '#808000',
  olivedrab: '#6B8E23',
  orange: '#FFA500',
  orangered: '#FF4500',
  orchid: '#DA70D6',
  palegoldenrod: '#EEE8AA',
  palegreen: '#98FB98',
  paleturquoise: '#AFEEEE',
  palevioletred: '#DB7093',
  papayawhip: '#FFEFD5',
  peachpuff: '#FFDAB9',
  peru: '#CD853F',
  pink: '#FFC0CB',
  plum: '#DDA0DD',
  powderblue: '#B0E0E6',
  purple: '#800080',
  rebeccapurple: '#663399',
  red: '#FF0000',
  rosybrown: '#BC8F8F',
  royalblue: '#4169E1',
  saddlebrown: '#8B4513',
  salmon: '#FA8072',
  sandybrown: '#F4A460',
  seagreen: '#2E8B57',
  seashell: '#FFF5EE',
  sienna: '#A0522D',
  silver: '#C0C0C0',
  skyblue: '#87CEEB',
  slateblue: '#6A5ACD',
  slategray: '#708090',
  slategrey: '#708090',
  snow: '#FFFAFA',
  springgreen: '#00FF7F',
  steelblue: '#4682B4',
  tan: '#D2B48C',
  teal: '#008080',
  thistle: '#D8BFD8',
  tomato: '#FF6347',
  turquoise: '#40E0D0',
  violet: '#EE82EE',
  wheat: '#F5DEB3',
  white: '#FFFFFF',
  whitesmoke: '#F5F5F5',
  yellow: '#FFFF00',
  yellowgreen: '#9ACD32',
};

const PAINT_ATTRS = ['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color'] as const;
const COLOR_STYLE_PROPS = new Set(['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color']);
const DRAWABLE_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text']);
const FORBIDDEN_TAGS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'audio',
  'video',
  'link',
  'meta',
  'base',
]);

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function hslToHex(hDeg: number, sPct: number, lPct: number): string {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  const s = Math.max(0, Math.min(100, sPct)) / 100;
  const l = Math.max(0, Math.min(100, lPct)) / 100;
  if (s === 0) {
    const v = Math.round(l * 255);
    return rgbToHex(v, v, v);
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return rgbToHex(hue2rgb(h + 1 / 3) * 255, hue2rgb(h) * 255, hue2rgb(h - 1 / 3) * 255);
}

/**
 * Normalizes any standard CSS/SVG color token into canonical uppercase `#RRGGBB`.
 * Returns null for `none`, `transparent`, `currentColor`, `url(...)`, `var(...)`, or zero-alpha colors.
 */
export function normalizeSvgColor(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/!important/gi, '').trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  if (
    lower === 'none' ||
    lower === 'transparent' ||
    lower === 'inherit' ||
    lower === 'initial' ||
    lower === 'unset' ||
    lower === 'currentcolor' ||
    lower.startsWith('url(') ||
    lower.startsWith('var(')
  ) {
    return null;
  }

  if (NAMED_CSS_COLORS[lower]) {
    return NAMED_CSS_COLORS[lower];
  }

  // #RGB or #RGBA
  const hex3 = /^#([0-9a-f]{3})([0-9a-f])?$/i.exec(cleaned);
  if (hex3) {
    if (hex3[2] && hex3[2].toLowerCase() === '0') return null;
    const [r, g, b] = hex3[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  // #RRGGBB or #RRGGBBAA
  const hex6 = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(cleaned);
  if (hex6) {
    if (hex6[2] && hex6[2].toLowerCase() === '00') return null;
    return `#${hex6[1]}`.toUpperCase();
  }

  // rgb(...) / rgba(...)
  const rgbMatch = /^rgba?\(\s*([^)]+)\s*\)$/i.exec(cleaned);
  if (rgbMatch) {
    const parts = rgbMatch[1]
      .replace(/\//g, ' ')
      .split(/[\s,]+/)
      .filter(Boolean);
    if (parts.length >= 3) {
      const parseChannel = (token: string) =>
        token.endsWith('%') ? (parseFloat(token) / 100) * 255 : parseFloat(token);
      const r = parseChannel(parts[0]);
      const g = parseChannel(parts[1]);
      const b = parseChannel(parts[2]);
      if (parts.length >= 4) {
        const aRaw = parts[3];
        const a = aRaw.endsWith('%') ? parseFloat(aRaw) / 100 : parseFloat(aRaw);
        if (!Number.isNaN(a) && a <= 0.001) return null;
      }
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return rgbToHex(r, g, b);
      }
    }
  }

  // hsl(...) / hsla(...)
  const hslMatch = /^hsla?\(\s*([^)]+)\s*\)$/i.exec(cleaned);
  if (hslMatch) {
    const parts = hslMatch[1]
      .replace(/\//g, ' ')
      .split(/[\s,]+/)
      .filter(Boolean);
    if (parts.length >= 3) {
      const h = parseFloat(parts[0]);
      const s = parseFloat(parts[1]);
      const l = parseFloat(parts[2]);
      if (parts.length >= 4) {
        const aRaw = parts[3];
        const a = aRaw.endsWith('%') ? parseFloat(aRaw) / 100 : parseFloat(aRaw);
        if (!Number.isNaN(a) && a <= 0.001) return null;
      }
      if (!Number.isNaN(h) && !Number.isNaN(s) && !Number.isNaN(l)) {
        return hslToHex(h, s, l);
      }
    }
  }

  return null;
}

function parseInlineStyle(styleStr: string): Array<{ prop: string; value: string }> {
  return styleStr
    .split(';')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const colon = chunk.indexOf(':');
      if (colon === -1) return null;
      return {
        prop: chunk.slice(0, colon).trim().toLowerCase(),
        value: chunk.slice(colon + 1).trim(),
      };
    })
    .filter((entry): entry is { prop: string; value: string } => entry !== null);
}

function parseNumericLen(val: string | null): number | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (trimmed.endsWith('%')) return null;
  const num = parseFloat(trimmed);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function sanitizeSvgTree(svgEl: SVGSVGElement): void {
  const all = Array.from(svgEl.querySelectorAll('*'));
  for (const node of all) {
    const tag = node.tagName.toLowerCase();
    if (FORBIDDEN_TAGS.has(tag)) {
      node.remove();
      continue;
    }
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim();
      if (name.startsWith('on')) {
        node.removeAttribute(attr.name);
        continue;
      }
      if (
        (name === 'href' || name === 'xlink:href') &&
        /^\s*(javascript|vbscript|data:text\/html)/i.test(val)
      ) {
        node.removeAttribute(attr.name);
      }
    }
  }
  for (const attr of Array.from(svgEl.attributes)) {
    if (attr.name.toLowerCase().startsWith('on')) {
      svgEl.removeAttribute(attr.name);
    }
  }
}

function processCssBlock(
  cssText: string,
  onColor: (hex: string) => void,
  colorMap?: Record<string, string>
): string {
  return cssText.replace(
    /(\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*:\s*)([^;{}]+)(?=[;}]|$)/gi,
    (full, prefix: string, rawVal: string) => {
      const hasImportant = /!important/i.test(rawVal);
      const norm = normalizeSvgColor(rawVal);
      if (!norm) return full;
      onColor(norm);
      if (colorMap && colorMap[norm]) {
        return `${prefix}${colorMap[norm]}${hasImportant ? ' !important' : ''}`;
      }
      return full;
    }
  );
}

function isInsideNonRenderedContainer(el: Element): boolean {
  let cur: Element | null = el.parentElement;
  while (cur) {
    const tag = cur.tagName.toLowerCase();
    if (tag === 'defs' || tag === 'clippath' || tag === 'mask' || tag === 'symbol') {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

/**
 * Parses, sanitizes, and analyzes a user-uploaded SVG file.
 * - Counts all unique visible colors across attributes, inline styles, and `<style>` blocks.
 * - Sets `colorEditable = true` if unique colors <= 5; locks color editing (`colorEditable = false`) if 6+.
 * - Normalizes monochrome / currentColor SVGs to explicit `#000000` so they are 1-color editable.
 */
export function parseUploadedSvgVector(
  rawSvgText: string,
  fileName: string
): CustomSvgVectorAsset | null {
  if (!rawSvgText || typeof rawSvgText !== 'string') return null;
  if (typeof DOMParser === 'undefined') return null;

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvgText, 'image/svg+xml');
  const parserError = doc.querySelector('parsererror');
  const svgEl = doc.documentElement as unknown as SVGSVGElement;
  if (parserError || !svgEl || svgEl.tagName.toLowerCase() !== 'svg') {
    return null;
  }

  sanitizeSvgTree(svgEl);

  // Ensure xmlns and valid viewBox + aspect ratio
  if (!svgEl.getAttribute('xmlns')) {
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }

  let vbW = 100;
  let vbH = 100;
  const vbAttr = svgEl.getAttribute('viewBox');
  if (vbAttr) {
    const nums = vbAttr
      .trim()
      .split(/[\s,]+/)
      .map((n) => parseFloat(n));
    if (nums.length === 4 && nums[2] > 0 && nums[3] > 0) {
      vbW = nums[2];
      vbH = nums[3];
    }
  } else {
    const wNum = parseNumericLen(svgEl.getAttribute('width'));
    const hNum = parseNumericLen(svgEl.getAttribute('height'));
    if (wNum && hNum) {
      vbW = wNum;
      vbH = hNum;
    }
    svgEl.setAttribute('viewBox', `0 0 ${vbW} ${vbH}`);
  }

  // Normalize root sizing so SVG scales cleanly inside any container & export
  svgEl.removeAttribute('width');
  svgEl.removeAttribute('height');
  svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  const aspectRatio = Math.max(0.25, Math.min(4, vbW / Math.max(1, vbH)));

  // Pass 1: Normalize currentColor -> explicit #000000 if no root color is defined
  const rootColor = normalizeSvgColor(svgEl.getAttribute('color')) || '#000000';
  const allElements: Element[] = [svgEl, ...Array.from(svgEl.querySelectorAll('*'))];
  for (const el of allElements) {
    for (const attr of PAINT_ATTRS) {
      const val = el.getAttribute(attr);
      if (val && val.trim().toLowerCase() === 'currentcolor') {
        el.setAttribute(attr, rootColor);
      }
    }
    const styleAttr = el.getAttribute('style');
    if (styleAttr && /currentcolor/i.test(styleAttr)) {
      el.setAttribute('style', styleAttr.replace(/currentcolor/gi, rootColor));
    }
  }

  // Pass 2: Extract unique visible colors with frequency weighting
  const colorFreq = new Map<string, number>();
  const registerColor = (hex: string) => {
    colorFreq.set(hex, (colorFreq.get(hex) || 0) + 1);
  };

  for (const el of allElements) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'style' && el.textContent) {
      processCssBlock(el.textContent, registerColor);
      continue;
    }
    if (isInsideNonRenderedContainer(el) && tag !== 'stop') continue;

    for (const attr of PAINT_ATTRS) {
      const val = el.getAttribute(attr);
      const norm = normalizeSvgColor(val);
      if (norm) registerColor(norm);
    }

    const styleAttr = el.getAttribute('style');
    if (styleAttr) {
      for (const decl of parseInlineStyle(styleAttr)) {
        if (COLOR_STYLE_PROPS.has(decl.prop)) {
          const norm = normalizeSvgColor(decl.value);
          if (norm) registerColor(norm);
        }
      }
    }
  }

  // Pass 3: If an SVG has 0 explicit colors (e.g. bare monochrome <path d="..."/> with default SVG black fill),
  // stamp explicit fill="#000000" on root so it becomes cleanly 1-color editable.
  if (colorFreq.size === 0) {
    const hasDrawable = allElements.some(
      (el) => DRAWABLE_TAGS.has(el.tagName.toLowerCase()) && !isInsideNonRenderedContainer(el)
    );
    if (hasDrawable) {
      svgEl.setAttribute('fill', '#000000');
      registerColor('#000000');
    }
  }

  // Sort detected colors by frequency descending so the dominant brand colors appear first
  const sortedColors = Array.from(colorFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);

  const totalColorCount = sortedColors.length;
  const colorEditable = totalColorCount > 0 && totalColorCount <= MAX_EDITABLE_SVG_COLORS;
  const detectedColors = colorEditable ? sortedColors : sortedColors.slice(0, 6);
  const colorMap: Record<string, string> = {};
  if (colorEditable) {
    for (const hex of detectedColors) {
      colorMap[hex] = hex;
    }
  }

  const serializer = new XMLSerializer();
  const sanitizedMarkup = serializer.serializeToString(svgEl);

  return {
    name: fileName.replace(/\.svg$/i, '') || 'Custom Vector',
    svgMarkup: sanitizedMarkup,
    aspectRatio,
    detectedColors,
    totalColorCount,
    colorEditable,
    colorMap,
  };
}

/**
 * Applies `asset.colorMap` to `asset.svgMarkup` when the vector is color-editable (<= 5 colors).
 * Returns the original sanitized SVG unchanged if locked (6+ colors) or no colors were modified.
 */
export function renderCustomSvgVectorMarkup(asset: CustomSvgVectorAsset): string {
  if (!asset || !asset.svgMarkup) return '';
  if (!asset.colorEditable || !asset.colorMap) return asset.svgMarkup;

  const hasChanges = Object.entries(asset.colorMap).some(
    ([orig, next]) => orig.toUpperCase() !== (next || '').toUpperCase()
  );
  if (!hasChanges) return asset.svgMarkup;
  if (typeof DOMParser === 'undefined') return asset.svgMarkup;

  const normalizedMap: Record<string, string> = {};
  for (const [orig, next] of Object.entries(asset.colorMap)) {
    const k = normalizeSvgColor(orig);
    const v = normalizeSvgColor(next);
    if (k && v) normalizedMap[k] = v;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(asset.svgMarkup, 'image/svg+xml');
  const svgEl = doc.documentElement;
  if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg') return asset.svgMarkup;

  const allElements: Element[] = [svgEl, ...Array.from(svgEl.querySelectorAll('*'))];
  for (const el of allElements) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'style' && el.textContent) {
      el.textContent = processCssBlock(el.textContent, () => {}, normalizedMap);
      continue;
    }

    for (const attr of PAINT_ATTRS) {
      const val = el.getAttribute(attr);
      const norm = normalizeSvgColor(val);
      if (norm && normalizedMap[norm]) {
        el.setAttribute(attr, normalizedMap[norm]);
      }
    }

    const styleAttr = el.getAttribute('style');
    if (styleAttr) {
      const decls = parseInlineStyle(styleAttr);
      let mutated = false;
      const rebuilt = decls.map((d) => {
        if (COLOR_STYLE_PROPS.has(d.prop)) {
          const hasImportant = /!important/i.test(d.value);
          const norm = normalizeSvgColor(d.value);
          if (norm && normalizedMap[norm]) {
            mutated = true;
            return `${d.prop}:${normalizedMap[norm]}${hasImportant ? ' !important' : ''}`;
          }
        }
        return `${d.prop}:${d.value}`;
      });
      if (mutated) {
        el.setAttribute('style', rebuilt.join(';'));
      }
    }
  }

  return new XMLSerializer().serializeToString(svgEl);
}

/**
 * Safe data URI for rendering custom SVGs inside `<img>` tags on the canvas (zero inline script execution risk).
 */
export function renderCustomSvgToDataUri(asset: CustomSvgVectorAsset): string {
  const markup = renderCustomSvgVectorMarkup(asset);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

/**
 * Base64 SVG data URL for PPTX export (`pptxSlide.addImage`).
 */
export function renderCustomSvgToBase64DataUrl(asset: CustomSvgVectorAsset): string {
  const markup = renderCustomSvgVectorMarkup(asset);
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(markup)))}`;
}

/**
 * Embeds the recolored vector as a nested editable `<svg x=... y=... width=... height=...>` inside Figma/Web SVG exports,
 * prefixing internal element `id="..."` / `url(#...)` references so multiple uploaded SVGs never collide.
 */
export function prepareCustomSvgForEmbeddedFigma(
  asset: CustomSvgVectorAsset,
  x: number,
  y: number,
  w: number,
  h: number,
  uniquePrefix: string
): string {
  let markup = renderCustomSvgVectorMarkup(asset)
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .trim();

  // Prefix internal IDs (gradients, clipPaths, masks) so multiple custom SVGs on one slide never clash
  const idSet = new Set<string>();
  const idRegex = /\bid="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = idRegex.exec(markup)) !== null) {
    idSet.add(match[1]);
  }
  if (idSet.size > 0) {
    for (const oldId of idSet) {
      const escaped = oldId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const nextId = `${uniquePrefix}_${oldId}`;
      markup = markup
        .replace(new RegExp(`\\bid="${escaped}"`, 'g'), `id="${nextId}"`)
        .replace(new RegExp(`url\\(#${escaped}\\)`, 'g'), `url(#${nextId})`)
        .replace(new RegExp(`(xlink:href|href)="#${escaped}"`, 'g'), `$1="#${nextId}"`);
    }
  }

  return markup.replace(
    /<svg\b([^>]*)>/i,
    (_m, attrs: string) => {
      const stripped = attrs
        .replace(/\s+(x|y|width|height)="[^"]*"/gi, '')
        .replace(/\s+xmlns="[^"]*"/gi, '');
      return `<svg x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.max(16, Math.round(w))}" height="${Math.max(16, Math.round(h))}"${stripped}>`;
    }
  );
}
