import { GradientFillConfig } from '../types/layout';

export const GRADIENT_PRESETS: { id: string; label: string; config: GradientFillConfig }[] = [
  {
    id: 'ocean-linear',
    label: 'Ocean Linear',
    config: {
      kind: 'linear',
      angle: 135,
      stops: [
        { color: '#042E7B', pos: 0 },
        { color: '#1883FF', pos: 55 },
        { color: '#99CAFF', pos: 100 },
      ],
    },
  },
  {
    id: 'sunset-linear',
    label: 'Warm Sunset',
    config: {
      kind: 'linear',
      angle: 120,
      stops: [
        { color: '#FF6B6B', pos: 0 },
        { color: '#F59E0B', pos: 100 },
      ],
    },
  },
  {
    id: 'aurora-radial',
    label: 'Aurora Radial',
    config: {
      kind: 'radial',
      angle: 0,
      stops: [
        { color: '#6366F1', pos: 0 },
        { color: '#1E1B4B', pos: 100 },
      ],
    },
  },
  {
    id: 'pastel-mesh',
    label: 'Studio Mesh',
    config: {
      kind: 'mesh',
      angle: 45,
      stops: [
        { color: '#E0E7FF', pos: 0 },
        { color: '#93C5FD', pos: 33 },
        { color: '#F9A8D4', pos: 66 },
        { color: '#FDE68A', pos: 100 },
      ],
    },
  },
  {
    id: 'obsidian-mesh',
    label: 'Noir Mesh',
    config: {
      kind: 'mesh',
      angle: 135,
      stops: [
        { color: '#0F172A', pos: 0 },
        { color: '#1D4ED8', pos: 35 },
        { color: '#7C3AED', pos: 70 },
        { color: '#0EA5E9', pos: 100 },
      ],
    },
  },
];

export function createDefaultGradient(accentHex: string): GradientFillConfig {
  return {
    kind: 'linear',
    angle: 135,
    stops: [
      { color: accentHex || '#2563EB', pos: 0 },
      { color: '#7C3AED', pos: 100 },
    ],
  };
}

/**
 * Builds a crisp CSS `backgroundImage` string for Linear, Radial, or multi-focal Mesh gradients.
 */
export function buildCssGradient(config?: GradientFillConfig | null): string | undefined {
  if (!config || !config.stops || config.stops.length < 2) return undefined;
  const stops = config.stops;

  if (config.kind === 'linear') {
    const stopStr = stops.map((s) => `${s.color} ${Math.round(s.pos)}%`).join(', ');
    return `linear-gradient(${Math.round(config.angle)}deg, ${stopStr})`;
  }

  if (config.kind === 'radial') {
    const stopStr = stops.map((s) => `${s.color} ${Math.round(s.pos)}%`).join(', ');
    return `radial-gradient(circle at 35% 30%, ${stopStr})`;
  }

  // Mesh gradient: layered soft focal radial blobs over base stop[0]
  const c0 = stops[0]?.color || '#0F172A';
  const c1 = stops[1]?.color || '#2563EB';
  const c2 = stops[2]?.color || c1;
  const c3 = stops[3]?.color || c0;
  return [
    `radial-gradient(at 18% 22%, ${c1} 0px, transparent 58%)`,
    `radial-gradient(at 84% 18%, ${c2} 0px, transparent 56%)`,
    `radial-gradient(at 76% 84%, ${c3} 0px, transparent 58%)`,
    `radial-gradient(at 22% 82%, ${c0} 0px, transparent 62%)`,
    `linear-gradient(135deg, ${c0} 0%, ${c1} 100%)`,
  ].join(', ');
}

/**
 * Builds native SVG `<defs>` + `<rect>` / mesh layer markup for Figma SVG, PNG, PDF, and HTML exports.
 */
export function buildSvgGradientMarkup(
  config: GradientFillConfig,
  uniqueId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  rx: number,
  strokeAttr = ''
): string {
  const rxR = Math.round(rx);
  const xi = Math.round(x);
  const yi = Math.round(y);
  const wi = Math.round(w);
  const hi = Math.round(h);

  if (config.kind === 'linear') {
    const rad = ((config.angle - 90) * Math.PI) / 180;
    const x1 = (50 - Math.cos(rad) * 50).toFixed(1);
    const y1 = (50 - Math.sin(rad) * 50).toFixed(1);
    const x2 = (50 + Math.cos(rad) * 50).toFixed(1);
    const y2 = (50 + Math.sin(rad) * 50).toFixed(1);
    const stopsXml = config.stops
      .map((s) => `<stop offset="${Math.round(s.pos)}%" stop-color="${s.color}" />`)
      .join('');
    return `<defs><linearGradient id="${uniqueId}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stopsXml}</linearGradient></defs><rect id="Gradient Surface" x="${xi}" y="${yi}" width="${wi}" height="${hi}" rx="${rxR}" fill="url(#${uniqueId})"${strokeAttr} />`;
  }

  if (config.kind === 'radial') {
    const stopsXml = config.stops
      .map((s) => `<stop offset="${Math.round(s.pos)}%" stop-color="${s.color}" />`)
      .join('');
    return `<defs><radialGradient id="${uniqueId}" cx="35%" cy="30%" r="78%">${stopsXml}</radialGradient></defs><rect id="Gradient Surface" x="${xi}" y="${yi}" width="${wi}" height="${hi}" rx="${rxR}" fill="url(#${uniqueId})"${strokeAttr} />`;
  }

  // Mesh gradient: clipped group with base linear + 3 soft radial blobs
  const c0 = config.stops[0]?.color || '#0F172A';
  const c1 = config.stops[1]?.color || '#2563EB';
  const c2 = config.stops[2]?.color || c1;
  const c3 = config.stops[3]?.color || c0;
  const clipId = `${uniqueId}_clip`;
  return [
    `<defs>`,
    `<clipPath id="${clipId}"><rect x="${xi}" y="${yi}" width="${wi}" height="${hi}" rx="${rxR}" /></clipPath>`,
    `<linearGradient id="${uniqueId}_base" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${c0}" /><stop offset="100%" stop-color="${c1}" /></linearGradient>`,
    `<radialGradient id="${uniqueId}_b1" cx="18%" cy="22%" r="60%"><stop offset="0%" stop-color="${c1}" stop-opacity="0.95" /><stop offset="100%" stop-color="${c1}" stop-opacity="0" /></radialGradient>`,
    `<radialGradient id="${uniqueId}_b2" cx="84%" cy="18%" r="58%"><stop offset="0%" stop-color="${c2}" stop-opacity="0.95" /><stop offset="100%" stop-color="${c2}" stop-opacity="0" /></radialGradient>`,
    `<radialGradient id="${uniqueId}_b3" cx="76%" cy="84%" r="60%"><stop offset="0%" stop-color="${c3}" stop-opacity="0.9" /><stop offset="100%" stop-color="${c3}" stop-opacity="0" /></radialGradient>`,
    `</defs>`,
    `<g id="Mesh Gradient Surface" clip-path="url(#${clipId})">`,
    `<rect x="${xi}" y="${yi}" width="${wi}" height="${hi}" fill="url(#${uniqueId}_base)" />`,
    `<rect x="${xi}" y="${yi}" width="${wi}" height="${hi}" fill="url(#${uniqueId}_b1)" />`,
    `<rect x="${xi}" y="${yi}" width="${wi}" height="${hi}" fill="url(#${uniqueId}_b2)" />`,
    `<rect x="${xi}" y="${yi}" width="${wi}" height="${hi}" fill="url(#${uniqueId}_b3)" />`,
    `</g>`,
    strokeAttr ? `<rect x="${xi}" y="${yi}" width="${wi}" height="${hi}" rx="${rxR}" fill="none"${strokeAttr} />` : '',
  ].join('');
}

/**
 * Renders any Linear, Radial, or Mesh gradient to a high-res base64 SVG data URL for PPTX export.
 */
export function renderGradientToBase64SvgDataUrl(
  config: GradientFillConfig,
  w: number,
  h: number,
  rx: number,
  uniqueId: string
): string {
  const wi = Math.max(32, Math.round(w));
  const hi = Math.max(32, Math.round(h));
  const inner = buildSvgGradientMarkup(config, uniqueId, 0, 0, wi, hi, rx);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wi}" height="${hi}" viewBox="0 0 ${wi} ${hi}">${inner}</svg>`;
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
}
