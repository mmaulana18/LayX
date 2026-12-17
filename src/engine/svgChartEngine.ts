import { ChartBarDatum, ChartKind, CustomSvgChartSpec, PaletteTokens } from '../types/layout';

/**
 * Strips any potentially unsafe executable markup from uploaded SVG files.
 */
export function sanitizeSvgMarkup(raw: string): string {
  if (!raw || typeof window === 'undefined') return '';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(raw, 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg) return '';

    // Remove unsafe elements
    doc.querySelectorAll('script, foreignObject, iframe, object, embed').forEach((n) => n.remove());
    // Strip inline event handlers and javascript: hrefs
    doc.querySelectorAll('*').forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on') || val.startsWith('javascript:')) {
          el.removeAttribute(attr.name);
        }
      }
    });

    // Ensure viewBox exists so scaling inside Modula containers is always crisp
    if (!svg.getAttribute('viewBox')) {
      const w = parseFloat(svg.getAttribute('width') || '640') || 640;
      const h = parseFloat(svg.getAttribute('height') || '360') || 360;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    }
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    return new XMLSerializer().serializeToString(svg);
  } catch {
    return '';
  }
}

function getAllNodesByPrefix(svg: Element, prefix: string): Element[] {
  const regex = new RegExp(`^${prefix}[-_\\s]?(\\d+)$`, 'i');
  const matches: { index: number; el: Element }[] = [];
  svg.querySelectorAll('[id]').forEach((el) => {
    const id = (el.getAttribute('id') || '').trim();
    const m = id.match(regex);
    if (m) {
      matches.push({ index: parseInt(m[1], 10), el });
    }
  });
  return matches.sort((a, b) => a.index - b.index).map((m) => m.el);
}

/**
 * Inspects an uploaded SVG file and detects whether it uses explicit Modula/Figma
 * layer IDs (`bar-1`, `ring-1`, `label-1`, `value-1`) or standard chart geometry
 * (aligned bar rects, progress circle rings, or polyline data curves).
 */
export function analyzeCustomSvgChart(
  rawInput: string,
  fileName?: string,
  syncPalette = true
): CustomSvgChartSpec | null {
  const cleanSvg = sanitizeSvgMarkup(rawInput);
  if (!cleanSvg || typeof window === 'undefined') return null;

  const doc = new DOMParser().parseFromString(cleanSvg, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) return null;

  // Layer 1: Explicit Figma / Modula Layer-ID Binding
  const boundBars = getAllNodesByPrefix(svg, 'bar');
  const boundRings = getAllNodesByPrefix(svg, 'ring');
  const boundValues = getAllNodesByPrefix(svg, 'value');
  const boundLabels = getAllNodesByPrefix(svg, 'label');
  if (boundBars.length > 0 || boundRings.length > 0) {
    return {
      rawSvg: cleanSvg,
      detectedMode: 'layer-bound',
      boundCount: Math.max(boundBars.length, boundRings.length, boundValues.length, boundLabels.length),
      syncPalette,
      fileName,
    };
  }

  // Layer 2A: Heuristic Bar Chart detection (>= 2 non-background rects)
  const vb = (svg.getAttribute('viewBox') || '0 0 640 360').split(/[\s,]+/).map(Number);
  const vbW = vb[2] || 640;
  const vbH = vb[3] || 360;
  const candidateRects = Array.from(svg.querySelectorAll('rect')).filter((r) => {
    const w = parseFloat(r.getAttribute('width') || '0');
    const h = parseFloat(r.getAttribute('height') || '0');
    // Skip full-bleed background frame rects and hairline dividers
    if (w > vbW * 0.85 && h > vbH * 0.85) return false;
    return w >= 8 && h >= 8;
  });
  if (candidateRects.length >= 2) {
    return {
      rawSvg: cleanSvg,
      detectedMode: 'auto-bars',
      boundCount: candidateRects.length,
      syncPalette,
      fileName,
    };
  }

  // Layer 2B: Heuristic Ring / Gauge detection
  const ringCircles = Array.from(svg.querySelectorAll('circle')).filter((c) => {
    const r = parseFloat(c.getAttribute('r') || '0');
    return r >= 16 && (c.getAttribute('stroke-dasharray') || c.getAttribute('fill') === 'none');
  });
  if (ringCircles.length > 0) {
    return {
      rawSvg: cleanSvg,
      detectedMode: 'auto-ring',
      boundCount: ringCircles.length,
      syncPalette,
      fileName,
    };
  }

  // Layer 2C: Heuristic Line / Polyline detection
  const polylines = svg.querySelectorAll('polyline');
  if (polylines.length > 0) {
    return {
      rawSvg: cleanSvg,
      detectedMode: 'auto-line',
      boundCount: polylines.length,
      syncPalette,
      fileName,
    };
  }

  return {
    rawSvg: cleanSvg,
    detectedMode: 'static',
    boundCount: 0,
    syncPalette,
    fileName,
  };
}

/**
 * Dynamically binds Modula live chart data + palette colors into a user's uploaded SVG chart.
 */
export function bindDataToCustomSvg(
  spec: CustomSvgChartSpec,
  data: ChartBarDatum[],
  palette: PaletteTokens,
  textColor: string
): string {
  if (!spec.rawSvg || typeof window === 'undefined') return spec.rawSvg;

  try {
    const doc = new DOMParser().parseFromString(spec.rawSvg, 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg) return spec.rawSvg;

    const vb = (svg.getAttribute('viewBox') || '0 0 640 360').split(/[\s,]+/).map(Number);
    const vbW = vb[2] || 640;
    const vbH = vb[3] || 360;
    const maxVal = Math.max(1, ...data.map((d) => Math.max(0, d.value)));

    // Helper: adapt a bar rect height from its bottom baseline (or width if horizontal)
    const updateBarRect = (el: Element, datum: ChartBarDatum, idx: number, maxBarSpan: number, isHorizontal: boolean) => {
      const ratio = Math.max(0.08, Math.min(1, datum.value / maxVal));
      if (el.tagName.toLowerCase() === 'rect') {
        const x = parseFloat(el.getAttribute('x') || '0');
        const y = parseFloat(el.getAttribute('y') || '0');
        const w = parseFloat(el.getAttribute('width') || '40');
        const h = parseFloat(el.getAttribute('height') || '100');
        if (isHorizontal) {
          const nextW = Math.max(12, Math.round(maxBarSpan * ratio));
          el.setAttribute('width', String(nextW));
        } else {
          const bottomY = y + h;
          const nextH = Math.max(12, Math.round(maxBarSpan * ratio));
          el.setAttribute('y', String(Math.round(bottomY - nextH)));
          el.setAttribute('height', String(nextH));
        }
      }
      if (spec.syncPalette) {
        const fill = idx === data.length - 1 || datum.value === maxVal ? palette.accent : palette.accentSoft;
        el.setAttribute('fill', fill);
      }
    };

    if (spec.detectedMode === 'layer-bound') {
      const bars = getAllNodesByPrefix(svg, 'bar');
      const rings = getAllNodesByPrefix(svg, 'ring');
      const values = getAllNodesByPrefix(svg, 'value');
      const labels = getAllNodesByPrefix(svg, 'label');

      if (bars.length > 0) {
        // Compute common maximum bar span from original SVG geometry
        const heights = bars.map((b) => parseFloat(b.getAttribute('height') || '0'));
        const widths = bars.map((b) => parseFloat(b.getAttribute('width') || '0'));
        const isHorizontal =
          Math.max(...widths) > Math.max(...heights) * 1.45 &&
          new Set(bars.map((b) => Math.round(parseFloat(b.getAttribute('x') || '0')))).size <= 2;
        const maxSpan = Math.max(40, ...(isHorizontal ? widths : heights));

        bars.forEach((barEl, idx) => {
          const datum = data[idx];
          if (!datum) {
            barEl.setAttribute('opacity', '0.18');
            return;
          }
          barEl.removeAttribute('opacity');
          updateBarRect(barEl, datum, idx, maxSpan, isHorizontal);
        });
      }

      if (rings.length > 0) {
        rings.forEach((ringEl, idx) => {
          const datum = data[idx] || data[0];
          if (!datum) return;
          const r = parseFloat(ringEl.getAttribute('r') || '48');
          const circ = 2 * Math.PI * r;
          const pct = Math.max(0.05, Math.min(1, datum.value / 100));
          ringEl.setAttribute('stroke-dasharray', `${(circ * pct).toFixed(1)} ${circ.toFixed(1)}`);
          if (spec.syncPalette) {
            ringEl.setAttribute('stroke', idx === 0 ? palette.accent : palette.accentSoft);
          }
        });
      }

      labels.forEach((lblEl, idx) => {
        if (data[idx]) lblEl.textContent = data[idx].label;
        if (spec.syncPalette) lblEl.setAttribute('fill', textColor);
      });

      values.forEach((valEl, idx) => {
        if (data[idx]) valEl.textContent = data[idx].displayValue || String(data[idx].value);
        if (spec.syncPalette) valEl.setAttribute('fill', textColor);
      });
    } else if (spec.detectedMode === 'auto-bars') {
      const rects = Array.from(svg.querySelectorAll('rect')).filter((r) => {
        const w = parseFloat(r.getAttribute('width') || '0');
        const h = parseFloat(r.getAttribute('height') || '0');
        if (w > vbW * 0.85 && h > vbH * 0.85) return false;
        return w >= 8 && h >= 8;
      });
      // Sort left-to-right (or top-to-bottom if horizontal)
      const widths = rects.map((r) => parseFloat(r.getAttribute('width') || '0'));
      const heights = rects.map((r) => parseFloat(r.getAttribute('height') || '0'));
      const isHorizontal = Math.max(...widths) > Math.max(...heights) * 1.45;
      rects.sort((a, b) =>
        isHorizontal
          ? parseFloat(a.getAttribute('y') || '0') - parseFloat(b.getAttribute('y') || '0')
          : parseFloat(a.getAttribute('x') || '0') - parseFloat(b.getAttribute('x') || '0')
      );
      const maxSpan = Math.max(40, ...(isHorizontal ? widths : heights));

      rects.forEach((rectEl, idx) => {
        const datum = data[idx];
        if (!datum) return;
        updateBarRect(rectEl, datum, idx, maxSpan, isHorizontal);
      });
    } else if (spec.detectedMode === 'auto-ring') {
      const rings = Array.from(svg.querySelectorAll('circle')).filter((c) => {
        const r = parseFloat(c.getAttribute('r') || '0');
        return r >= 16 && (c.getAttribute('stroke-dasharray') || c.getAttribute('fill') === 'none');
      });
      rings.forEach((ringEl, idx) => {
        const datum = data[idx] || data[0];
        if (!datum) return;
        const r = parseFloat(ringEl.getAttribute('r') || '48');
        const circ = 2 * Math.PI * r;
        const pct = Math.max(0.05, Math.min(1, datum.value / 100));
        ringEl.setAttribute('stroke-dasharray', `${(circ * pct).toFixed(1)} ${circ.toFixed(1)}`);
        if (spec.syncPalette) ringEl.setAttribute('stroke', palette.accent);
      });
    } else if (spec.detectedMode === 'auto-line') {
      const polyline = svg.querySelector('polyline');
      if (polyline && data.length >= 2) {
        const padX = vbW * 0.1;
        const padTop = vbH * 0.16;
        const usableW = vbW - padX * 2;
        const usableH = vbH * 0.68;
        const pts = data
          .map((d, idx) => {
            const x = padX + (idx / Math.max(1, data.length - 1)) * usableW;
            const y = padTop + usableH - (Math.max(0, d.value) / maxVal) * usableH;
            return `${Math.round(x)},${Math.round(y)}`;
          })
          .join(' ');
        polyline.setAttribute('points', pts);
        if (spec.syncPalette) polyline.setAttribute('stroke', palette.accent);
      }
    }

    // Optional general palette sync for text & decorative strokes
    if (spec.syncPalette) {
      svg.querySelectorAll('text').forEach((t) => t.setAttribute('fill', textColor));
      svg.querySelectorAll('line').forEach((l) => l.setAttribute('stroke', palette.border));
      if (spec.detectedMode === 'static') {
        svg.querySelectorAll('path, rect, circle, polygon').forEach((shape, idx) => {
          const curFill = shape.getAttribute('fill');
          if (curFill && curFill !== 'none' && curFill !== 'transparent') {
            shape.setAttribute('fill', idx % 2 === 0 ? palette.accent : palette.accentSoft);
          }
          const curStroke = shape.getAttribute('stroke');
          if (curStroke && curStroke !== 'none') {
            shape.setAttribute('stroke', palette.accent);
          }
        });
      }
    }

    return new XMLSerializer().serializeToString(svg);
  } catch {
    return spec.rawSvg;
  }
}

/**
 * Generates a Figma-ready starter SVG chart file with explicit Modula layer IDs
 * (`bar-1..4`, `label-1..4`, `value-1..4`) so users can test or customize in Figma.
 */
export function createSampleFigmaChartSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340" width="640" height="340" fill="none">
  <g id="Grid Lines">
    <line x1="40" y1="276" x2="600" y2="276" stroke="#E4E4E7" stroke-width="2" />
    <line x1="40" y1="196" x2="600" y2="196" stroke="#E4E4E7" stroke-width="1" stroke-dasharray="6 6" />
    <line x1="40" y1="116" x2="600" y2="116" stroke="#E4E4E7" stroke-width="1" stroke-dasharray="6 6" />
  </g>
  <g id="Modula Data Bars">
    <rect id="bar-1" x="72" y="166" width="92" height="110" rx="10" fill="#DBEAFE" />
    <rect id="bar-2" x="206" y="132" width="92" height="144" rx="10" fill="#DBEAFE" />
    <rect id="bar-3" x="340" y="96" width="92" height="180" rx="10" fill="#DBEAFE" />
    <rect id="bar-4" x="474" y="56" width="92" height="220" rx="10" fill="#2563EB" />
  </g>
  <g id="Modula Values">
    <text id="value-1" x="118" y="42" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="18" font-weight="600" fill="#111315">42%</text>
    <text id="value-2" x="252" y="42" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="18" font-weight="600" fill="#111315">61%</text>
    <text id="value-3" x="386" y="42" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="18" font-weight="600" fill="#111315">78%</text>
    <text id="value-4" x="520" y="42" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="18" font-weight="600" fill="#111315">94%</text>
  </g>
  <g id="Modula Labels">
    <text id="label-1" x="118" y="308" text-anchor="middle" font-family="Inter, sans-serif" font-size="17" font-weight="500" fill="#525866">Q1</text>
    <text id="label-2" x="252" y="308" text-anchor="middle" font-family="Inter, sans-serif" font-size="17" font-weight="500" fill="#525866">Q2</text>
    <text id="label-3" x="386" y="308" text-anchor="middle" font-family="Inter, sans-serif" font-size="17" font-weight="500" fill="#525866">Q3</text>
    <text id="label-4" x="520" y="308" text-anchor="middle" font-family="Inter, sans-serif" font-size="17" font-weight="500" fill="#525866">Q4</text>
  </g>
</svg>`;
}

export function downloadSampleFigmaChartSvg(): void {
  const svg = createSampleFigmaChartSvg();
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modula-custom-chart-template.svg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface GenericChartPreset {
  kind: Exclude<ChartKind, 'custom-svg'>;
  label: string;
  shortDesc: string;
  sampleBars: ChartBarDatum[];
}

export const GENERIC_CHART_CATALOG: GenericChartPreset[] = [
  {
    kind: 'bar',
    label: 'Vertical Bar',
    shortDesc: 'Compare discrete values',
    sampleBars: [
      { label: 'Q1', value: 44, displayValue: '44%' },
      { label: 'Q2', value: 62, displayValue: '62%' },
      { label: 'Q3', value: 78, displayValue: '78%' },
      { label: 'Q4', value: 94, displayValue: '94%' },
    ],
  },
  {
    kind: 'horizontal-bar',
    label: 'Horizontal Bar',
    shortDesc: 'Rank categories cleanly',
    sampleBars: [
      { label: 'Enterprise', value: 88, displayValue: '$8.8M' },
      { label: 'Mid-Market', value: 64, displayValue: '$6.4M' },
      { label: 'SMB', value: 49, displayValue: '$4.9M' },
      { label: 'Self-Serve', value: 32, displayValue: '$3.2M' },
    ],
  },
  {
    kind: 'grouped-bar',
    label: 'Grouped Bar',
    shortDesc: 'Plan vs actual clusters',
    sampleBars: [
      { label: 'Q1', value: 52, displayValue: '52' },
      { label: 'Q2', value: 68, displayValue: '68' },
      { label: 'Q3', value: 81, displayValue: '81' },
      { label: 'Q4', value: 96, displayValue: '96' },
    ],
  },
  {
    kind: 'stacked-bar',
    label: 'Stacked Bar',
    shortDesc: 'Part-to-whole composition',
    sampleBars: [
      { label: '2023', value: 58, displayValue: '58%' },
      { label: '2024', value: 74, displayValue: '74%' },
      { label: '2025', value: 86, displayValue: '86%' },
      { label: '2026', value: 95, displayValue: '95%' },
    ],
  },
  {
    kind: 'line',
    label: 'Line Chart',
    shortDesc: 'Track trends over time',
    sampleBars: [
      { label: 'Jan', value: 30, displayValue: '30k' },
      { label: 'Mar', value: 48, displayValue: '48k' },
      { label: 'Jun', value: 67, displayValue: '67k' },
      { label: 'Sep', value: 82, displayValue: '82k' },
      { label: 'Dec', value: 98, displayValue: '98k' },
    ],
  },
  {
    kind: 'area',
    label: 'Area Chart',
    shortDesc: 'Cumulative volume growth',
    sampleBars: [
      { label: 'W1', value: 26, displayValue: '26%' },
      { label: 'W2', value: 45, displayValue: '45%' },
      { label: 'W3', value: 69, displayValue: '69%' },
      { label: 'W4', value: 91, displayValue: '91%' },
    ],
  },
  {
    kind: 'donut',
    label: 'Donut Chart',
    shortDesc: 'Share with center KPI',
    sampleBars: [
      { label: 'Core', value: 46, displayValue: '46%' },
      { label: 'Growth', value: 28, displayValue: '28%' },
      { label: 'Services', value: 16, displayValue: '16%' },
      { label: 'Other', value: 10, displayValue: '10%' },
    ],
  },
  {
    kind: 'pie',
    label: 'Pie Chart',
    shortDesc: 'Classic proportional split',
    sampleBars: [
      { label: 'North Am.', value: 42, displayValue: '42%' },
      { label: 'Europe', value: 31, displayValue: '31%' },
      { label: 'APAC', value: 19, displayValue: '19%' },
      { label: 'LATAM', value: 8, displayValue: '8%' },
    ],
  },
  {
    kind: 'scatter',
    label: 'Scatter Plot',
    shortDesc: 'Correlation & clusters',
    sampleBars: [
      { label: 'A', value: 28, displayValue: '28' },
      { label: 'B', value: 52, displayValue: '52' },
      { label: 'C', value: 44, displayValue: '44' },
      { label: 'D', value: 76, displayValue: '76' },
      { label: 'E', value: 91, displayValue: '91' },
    ],
  },
  {
    kind: 'radar',
    label: 'Radar / Spider',
    shortDesc: 'Multi-axis capability',
    sampleBars: [
      { label: 'Speed', value: 92, displayValue: '92' },
      { label: 'Design', value: 88, displayValue: '88' },
      { label: 'Scale', value: 76, displayValue: '76' },
      { label: 'Security', value: 84, displayValue: '84' },
      { label: 'Support', value: 90, displayValue: '90' },
    ],
  },
  {
    kind: 'funnel',
    label: 'Conversion Funnel',
    shortDesc: 'Pipeline drop-off stages',
    sampleBars: [
      { label: 'Visitors', value: 100, displayValue: '100k' },
      { label: 'Signups', value: 64, displayValue: '64k' },
      { label: 'Activated', value: 41, displayValue: '41k' },
      { label: 'Paid', value: 22, displayValue: '22k' },
    ],
  },
  {
    kind: 'waterfall',
    label: 'Waterfall Bridge',
    shortDesc: 'Step-by-step variance',
    sampleBars: [
      { label: 'Start', value: 50, displayValue: '$50M' },
      { label: 'New', value: 24, displayValue: '+$24M' },
      { label: 'Expand', value: 18, displayValue: '+$18M' },
      { label: 'Churn', value: 12, displayValue: '-$12M' },
      { label: 'End', value: 80, displayValue: '$80M' },
    ],
  },
  {
    kind: 'radial-gauge',
    label: 'KPI Gauge',
    shortDesc: 'Goal completion arc',
    sampleBars: [
      { label: 'Target Attainment', value: 84, displayValue: '84%' },
    ],
  },
];

/**
 * Pure vector SVG markup renderer for all native interactive chart kinds
 * (shared between SlideCanvas and Figma/PNG/PDF/HTML exporters for 1:1 fidelity).
 */
export function buildNativeChartSvg(opts: {
  kind: Exclude<ChartKind, 'bar' | 'custom-svg'>;
  bars: ChartBarDatum[];
  width: number;
  height: number;
  accent: string;
  accentSoft: string;
  border: string;
  textColor: string;
  mutedColor: string;
  fontFamily: string;
  isAccentFill?: boolean;
}): string {
  const { kind, bars, width, height, accent, accentSoft, border, textColor, mutedColor, fontFamily, isAccentFill } = opts;
  const safeBars = bars.length > 0 ? bars : [
    { label: 'Q1', value: 42, displayValue: '42%' },
    { label: 'Q2', value: 64, displayValue: '64%' },
    { label: 'Q3', value: 81, displayValue: '81%' },
    { label: 'Q4', value: 94, displayValue: '94%' },
  ];
  const w = Math.max(220, Math.round(width));
  const h = Math.max(120, Math.round(height));
  const maxVal = Math.max(1, ...safeBars.map((b) => Math.max(0, b.value)));
  const primaryBar = isAccentFill ? textColor : accent;
  const secondaryBar = isAccentFill ? 'rgba(255,255,255,0.38)' : accentSoft;

  const esc = (s: string) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (kind === 'horizontal-bar') {
    const rowH = Math.min(54, Math.floor((h - 16) / safeBars.length));
    const labelW = Math.min(130, Math.round(w * 0.24));
    const valueW = 72;
    const trackW = Math.max(80, w - labelW - valueW - 16);
    const rows = safeBars
      .map((b, i) => {
        const y = 8 + i * rowH;
        const barH = Math.max(14, Math.round(rowH * 0.46));
        const barY = y + Math.round((rowH - barH) / 2);
        const bw = Math.max(10, Math.round((Math.max(0, b.value) / maxVal) * trackW));
        const fill = i === safeBars.length - 1 ? primaryBar : secondaryBar;
        return [
          `<text x="0" y="${barY + barH - 3}" font-family="${esc(fontFamily)}" font-size="16" font-weight="500" fill="${mutedColor}">${esc(b.label)}</text>`,
          `<rect x="${labelW}" y="${barY}" width="${trackW}" height="${barH}" rx="6" fill="${border}" fill-opacity="0.35" />`,
          `<rect x="${labelW}" y="${barY}" width="${bw}" height="${barH}" rx="6" fill="${fill}" />`,
          `<text x="${labelW + trackW + 14}" y="${barY + barH - 3}" font-family="IBM Plex Mono, monospace" font-size="15" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${rows}</svg>`;
  }

  if (kind === 'grouped-bar' || kind === 'stacked-bar') {
    const padL = 20;
    const padR = 20;
    const padT = 30;
    const padB = 34;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(60, h - padT - padB);
    const slotW = plotW / safeBars.length;
    const gridLines = [0, 0.5, 1]
      .map((t) => {
        const gy = Math.round(padT + plotH * t);
        return `<line x1="${padL}" y1="${gy}" x2="${padL + plotW}" y2="${gy}" stroke="${border}" stroke-width="1.5" stroke-dasharray="${t === 1 ? '' : '6 6'}" opacity="0.55" />`;
      })
      .join('');

    const cols = safeBars
      .map((b, i) => {
        const cx = padL + i * slotW + slotW / 2;
        const valFrac = Math.max(0.08, Math.max(0, b.value) / maxVal);
        const bh = Math.round(valFrac * plotH);
        const baseline = Math.round(bh * (0.62 + ((i * 13) % 24) / 100));
        if (kind === 'grouped-bar') {
          const singleW = Math.max(12, Math.min(34, Math.round(slotW * 0.28)));
          const gap = 6;
          return [
            `<rect x="${Math.round(cx - singleW - gap / 2)}" y="${padT + plotH - baseline}" width="${singleW}" height="${baseline}" rx="5" fill="${secondaryBar}" />`,
            `<rect x="${Math.round(cx + gap / 2)}" y="${padT + plotH - bh}" width="${singleW}" height="${bh}" rx="5" fill="${primaryBar}" />`,
            `<text x="${Math.round(cx + gap / 2 + singleW / 2)}" y="${padT + plotH - bh - 10}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
            `<text x="${Math.round(cx)}" y="${padT + plotH + 24}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="14" fill="${mutedColor}">${esc(b.label)}</text>`,
          ].join('');
        }
        // Stacked bar (3 clean tonal segments)
        const barW = Math.max(20, Math.min(54, Math.round(slotW * 0.48)));
        const seg1 = Math.round(bh * 0.48);
        const seg2 = Math.round(bh * 0.30);
        const seg3 = Math.max(4, bh - seg1 - seg2);
        const bx = Math.round(cx - barW / 2);
        return [
          `<rect x="${bx}" y="${padT + plotH - seg1}" width="${barW}" height="${seg1}" rx="4" fill="${primaryBar}" />`,
          `<rect x="${bx}" y="${padT + plotH - seg1 - seg2 - 2}" width="${barW}" height="${seg2}" rx="4" fill="${primaryBar}" fill-opacity="0.58" />`,
          `<rect x="${bx}" y="${padT + plotH - bh - 4}" width="${barW}" height="${seg3}" rx="4" fill="${secondaryBar}" />`,
          `<text x="${Math.round(cx)}" y="${padT + plotH - bh - 12}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
          `<text x="${Math.round(cx)}" y="${padT + plotH + 24}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="14" fill="${mutedColor}">${esc(b.label)}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${gridLines}${cols}</svg>`;
  }

  if (kind === 'line' || kind === 'area') {
    const padL = 24;
    const padR = 24;
    const padT = 36;
    const padB = 34;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(60, h - padT - padB);
    const pts = safeBars.map((b, i) => {
      const x = padL + (i / Math.max(1, safeBars.length - 1)) * plotW;
      const y = padT + plotH - (Math.max(0, b.value) / maxVal) * plotH;
      return { x: Math.round(x), y: Math.round(y), b };
    });
    const polyPts = pts.map((p) => `${p.x},${p.y}`).join(' ');
    const areaPath = `M ${pts[0].x} ${padT + plotH} L ${pts.map((p) => `${p.x} ${p.y}`).join(' L ')} L ${pts[pts.length - 1].x} ${padT + plotH} Z`;
    const gridLines = [0, 0.5, 1]
      .map((t) => {
        const gy = Math.round(padT + plotH * t);
        return `<line x1="${padL}" y1="${gy}" x2="${padL + plotW}" y2="${gy}" stroke="${border}" stroke-width="1.5" stroke-dasharray="${t === 1 ? '' : '6 6'}" opacity="0.65" />`;
      })
      .join('');
    const dots = pts
      .map(
        (p) =>
          `<circle cx="${p.x}" cy="${p.y}" r="6" fill="${primaryBar}" stroke="${isAccentFill ? accent : '#FFFFFF'}" stroke-width="2.5" />` +
          `<text x="${p.x}" y="${p.y - 14}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="600" fill="${textColor}">${esc(p.b.displayValue || String(p.b.value))}</text>` +
          `<text x="${p.x}" y="${padT + plotH + 24}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="14" fill="${mutedColor}">${esc(p.b.label)}</text>`
      )
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${gridLines}${
      kind === 'area' ? `<path d="${areaPath}" fill="${primaryBar}" fill-opacity="0.16" />` : ''
    }<polyline points="${polyPts}" fill="none" stroke="${primaryBar}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />${dots}</svg>`;
  }

  if (kind === 'donut' || kind === 'pie') {
    const total = Math.max(1, safeBars.reduce((acc, b) => acc + Math.max(0, b.value), 0));
    const size = Math.min(h - 16, Math.round(w * 0.48));
    const r = Math.max(32, Math.round(size * (kind === 'pie' ? 0.42 : 0.36)));
    const cx = Math.round(size * 0.52);
    const cy = Math.round(h * 0.5);
    const opacities = [1, 0.74, 0.5, 0.32, 0.2, 0.14];

    let slicesXml = '';
    if (kind === 'donut') {
      const strokeW = Math.max(16, Math.round(r * 0.42));
      const circ = 2 * Math.PI * r;
      let offset = 0;
      slicesXml = safeBars
        .map((b, i) => {
          const frac = Math.max(0.02, Math.max(0, b.value) / total);
          const segLen = Math.max(2, circ * frac - 3);
          const slice = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${primaryBar}" stroke-opacity="${opacities[i % opacities.length]}" stroke-width="${strokeW}" stroke-dasharray="${segLen.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 ${cx} ${cy})" />`;
          offset += circ * frac;
          return slice;
        })
        .join('');
    } else {
      let startAngle = -Math.PI / 2;
      slicesXml = safeBars
        .map((b, i) => {
          const frac = Math.max(0.02, Math.max(0, b.value) / total);
          const sweep = frac * Math.PI * 2;
          const endAngle = startAngle + sweep;
          const x1 = cx + r * Math.cos(startAngle);
          const y1 = cy + r * Math.sin(startAngle);
          const x2 = cx + r * Math.cos(endAngle);
          const y2 = cy + r * Math.sin(endAngle);
          const largeArc = sweep > Math.PI ? 1 : 0;
          const path = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
          startAngle = endAngle;
          return `<path d="${path}" fill="${primaryBar}" fill-opacity="${opacities[i % opacities.length]}" stroke="${isAccentFill ? accent : '#FFFFFF'}" stroke-width="2" />`;
        })
        .join('');
    }

    const legendX = Math.round(size + 28);
    const rowStep = Math.min(40, Math.floor((h - 24) / safeBars.length));
    const startY = Math.round((h - rowStep * safeBars.length) / 2 + rowStep * 0.65);
    const legend = safeBars
      .map((b, i) => {
        const ly = startY + i * rowStep;
        return [
          `<rect x="${legendX}" y="${ly - 11}" width="12" height="12" rx="3" fill="${primaryBar}" fill-opacity="${opacities[i % opacities.length]}" />`,
          `<text x="${legendX + 22}" y="${ly}" font-family="${esc(fontFamily)}" font-size="16" font-weight="500" fill="${textColor}">${esc(b.label)}</text>`,
          `<text x="${w - 8}" y="${ly}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="15" font-weight="600" fill="${mutedColor}">${esc(b.displayValue || `${Math.round((b.value / total) * 100)}%`)}</text>`,
        ].join('');
      })
      .join('');

    const topDatum = safeBars[safeBars.length - 1];
    const centerText =
      kind === 'donut'
        ? `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${Math.round(r * 0.42)}" font-weight="700" fill="${textColor}">${esc(topDatum.displayValue || String(topDatum.value))}</text>`
        : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${slicesXml}${centerText}${legend}</svg>`;
  }

  if (kind === 'scatter') {
    const padL = 28;
    const padR = 24;
    const padT = 26;
    const padB = 34;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(60, h - padT - padB);
    const grid = [0, 0.5, 1]
      .map((t) => {
        const gy = Math.round(padT + plotH * t);
        const gx = Math.round(padL + plotW * t);
        return (
          `<line x1="${padL}" y1="${gy}" x2="${padL + plotW}" y2="${gy}" stroke="${border}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.55" />` +
          `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${padT + plotH}" stroke="${border}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.35" />`
        );
      })
      .join('');
    const bubbles = safeBars
      .map((b, i) => {
        const xFrac = (i + 0.5) / safeBars.length;
        const yFrac = Math.max(0.08, Math.max(0, b.value) / maxVal);
        const cx = Math.round(padL + xFrac * plotW);
        const cy = Math.round(padT + plotH - yFrac * plotH);
        const rad = Math.round(10 + yFrac * 14);
        return [
          `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${primaryBar}" fill-opacity="0.28" stroke="${primaryBar}" stroke-width="2.5" />`,
          `<circle cx="${cx}" cy="${cy}" r="4" fill="${primaryBar}" />`,
          `<text x="${cx}" y="${cy - rad - 6}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
          `<text x="${cx}" y="${padT + plotH + 22}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="13" fill="${mutedColor}">${esc(b.label)}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${grid}${bubbles}</svg>`;
  }

  if (kind === 'radar') {
    const count = Math.max(3, safeBars.length);
    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.52);
    const maxR = Math.max(36, Math.round(Math.min(w, h) * 0.34));
    const rings = [0.33, 0.66, 1]
      .map((ringFrac) => {
        const pts = Array.from({ length: count }, (_, i) => {
          const ang = -Math.PI / 2 + (i * Math.PI * 2) / count;
          return `${(cx + maxR * ringFrac * Math.cos(ang)).toFixed(1)},${(cy + maxR * ringFrac * Math.sin(ang)).toFixed(1)}`;
        }).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="${border}" stroke-width="1.3" opacity="0.65" />`;
      })
      .join('');
    const spokes = Array.from({ length: count }, (_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / count;
      const ex = cx + maxR * Math.cos(ang);
      const ey = cy + maxR * Math.sin(ang);
      const lx = cx + (maxR + 22) * Math.cos(ang);
      const ly = cy + (maxR + 18) * Math.sin(ang);
      const anchor = Math.cos(ang) > 0.25 ? 'start' : Math.cos(ang) < -0.25 ? 'end' : 'middle';
      return (
        `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${border}" stroke-width="1.2" opacity="0.55" />` +
        `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}" font-family="${esc(fontFamily)}" font-size="13" font-weight="600" fill="${mutedColor}">${esc(safeBars[i]?.label || '')}</text>`
      );
    }).join('');
    const dataPts = Array.from({ length: count }, (_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / count;
      const frac = Math.max(0.15, Math.max(0, safeBars[i]?.value || 0) / maxVal);
      return {
        x: cx + maxR * frac * Math.cos(ang),
        y: cy + maxR * frac * Math.sin(ang),
      };
    });
    const poly = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = dataPts
      .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${primaryBar}" />`)
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${rings}${spokes}<polygon points="${poly}" fill="${primaryBar}" fill-opacity="0.22" stroke="${primaryBar}" stroke-width="3" />${dots}</svg>`;
  }

  if (kind === 'waterfall') {
    const padL = 20;
    const padR = 20;
    const padT = 30;
    const padB = 34;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(60, h - padT - padB);
    const slotW = plotW / safeBars.length;
    const barW = Math.max(20, Math.min(54, Math.round(slotW * 0.52)));
    let running = 0;
    const totalPeak = Math.max(
      maxVal,
      safeBars.reduce((acc, b, i) => (i === safeBars.length - 1 ? Math.max(acc, b.value) : acc + b.value * 0.65), 1)
    );
    const items = safeBars
      .map((b, i) => {
        const isFirst = i === 0;
        const isLast = i === safeBars.length - 1;
        const isNeg = String(b.displayValue || '').trim().startsWith('-');
        const val = Math.max(0, b.value);
        const startYVal = isFirst || isLast ? 0 : isNeg ? Math.max(0, running - val) : running;
        const endYVal = isFirst || isLast ? val : isNeg ? running : running + val;
        if (!isLast) running = isNeg ? Math.max(0, running - val) : running + val;
        const yTop = Math.round(padT + plotH - (Math.min(totalPeak, endYVal) / totalPeak) * plotH);
        const yBot = Math.round(padT + plotH - (Math.min(totalPeak, startYVal) / totalPeak) * plotH);
        const bh = Math.max(10, yBot - yTop);
        const cx = Math.round(padL + i * slotW + slotW / 2);
        const fill = isFirst || isLast ? primaryBar : isNeg ? '#EF4444' : secondaryBar;
        return [
          `<rect x="${Math.round(cx - barW / 2)}" y="${yTop}" width="${barW}" height="${bh}" rx="6" fill="${fill}" />`,
          `<text x="${cx}" y="${yTop - 10}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
          `<text x="${cx}" y="${padT + plotH + 24}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="13" fill="${mutedColor}">${esc(b.label)}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%"><line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="${border}" stroke-width="1.5" />${items}</svg>`;
  }

  if (kind === 'radial-gauge') {
    const primary = safeBars[0] || { label: 'Completion', value: 84, displayValue: '84%' };
    const pct = Math.max(0, Math.min(100, primary.value));
    const r = Math.max(38, Math.round(Math.min(w * 0.34, h * 0.56)));
    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.68);
    const strokeW = Math.max(14, Math.round(r * 0.24));
    const semiCirc = Math.PI * r;
    const fillLen = (pct / 100) * semiCirc;
    const arcPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">`,
      `<path d="${arcPath}" fill="none" stroke="${border}" stroke-opacity="0.45" stroke-width="${strokeW}" stroke-linecap="round" />`,
      `<path d="${arcPath}" fill="none" stroke="${primaryBar}" stroke-width="${strokeW}" stroke-linecap="round" stroke-dasharray="${fillLen.toFixed(1)} ${semiCirc.toFixed(1)}" />`,
      `<text x="${cx}" y="${cy - 12}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${Math.round(r * 0.44)}" font-weight="700" fill="${textColor}">${esc(primary.displayValue || `${pct}%`)}</text>`,
      `<text x="${cx}" y="${cy + 24}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="16" font-weight="500" fill="${mutedColor}">${esc(primary.label)}</text>`,
      `</svg>`,
    ].join('');
  }

  // Funnel chart
  const rowH = Math.min(54, Math.floor((h - 12) / safeBars.length));
  const funnelRows = safeBars
    .map((b, i) => {
      const y = 6 + i * rowH;
      const barH = Math.max(22, rowH - 10);
      const frac = Math.max(0.24, Math.max(0, b.value) / maxVal);
      const bw = Math.round((w - 24) * frac);
      const bx = Math.round((w - bw) / 2);
      const opacity = Math.max(0.32, 1 - i * 0.16);
      return [
        `<rect x="${bx}" y="${y}" width="${bw}" height="${barH}" rx="8" fill="${primaryBar}" fill-opacity="${opacity.toFixed(2)}" />`,
        `<text x="${bx + 16}" y="${y + Math.round(barH * 0.64)}" font-family="${esc(fontFamily)}" font-size="15" font-weight="600" fill="${isAccentFill ? accent : '#FFFFFF'}">${esc(b.label)}</text>`,
        `<text x="${bx + bw - 16}" y="${y + Math.round(barH * 0.64)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="15" font-weight="700" fill="${isAccentFill ? accent : '#FFFFFF'}">${esc(b.displayValue || String(b.value))}</text>`,
      ].join('');
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${funnelRows}</svg>`;
}
