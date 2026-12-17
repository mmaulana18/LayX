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
  kind: Exclude<ChartKind, 'custom-svg'>;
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
  const w = Math.max(140, Math.round(width));
  const h = Math.max(96, Math.round(height));
  const minDim = Math.min(w, h);
  const compact = w < 340 || h < 200;
  const fsLabel = Math.max(10, Math.min(15, Math.round(minDim * 0.052)));
  const fsVal = Math.max(10, Math.min(15, Math.round(minDim * 0.054)));
  const maxVal = Math.max(1, ...safeBars.map((b) => Math.max(0, b.value)));
  const primaryBar = isAccentFill ? textColor : accent;
  const secondaryBar = isAccentFill ? 'rgba(255,255,255,0.38)' : accentSoft;

  const esc = (s: string) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const trimLbl = (s: string, maxChars: number) =>
    s.length > maxChars ? `${s.slice(0, Math.max(3, maxChars - 1))}…` : s;

  if (kind === 'bar') {
    const padL = Math.max(10, Math.round(w * 0.03));
    const padR = padL;
    const padT = Math.max(22, fsVal + 12);
    const padB = Math.max(24, fsLabel + 12);
    const plotW = Math.max(60, w - padL - padR);
    const plotH = Math.max(44, h - padT - padB);
    const slotW = plotW / safeBars.length;
    const barW = Math.max(14, Math.min(68, Math.round(slotW * 0.56)));
    const maxChars = Math.max(4, Math.floor(slotW / (fsLabel * 0.62)));
    const gridLines = [0, 0.5, 1]
      .map((t) => {
        const gy = Math.round(padT + plotH * t);
        return `<line x1="${padL}" y1="${gy}" x2="${padL + plotW}" y2="${gy}" stroke="${border}" stroke-width="1.2" stroke-dasharray="${t === 1 ? '' : '5 5'}" opacity="0.55" />`;
      })
      .join('');
    const cols = safeBars
      .map((b, i) => {
        const cx = Math.round(padL + i * slotW + slotW / 2);
        const bh = Math.max(8, Math.round((Math.max(0, b.value) / maxVal) * plotH));
        const by = padT + plotH - bh;
        const fill = i === safeBars.length - 1 ? primaryBar : secondaryBar;
        return [
          `<rect x="${Math.round(cx - barW / 2)}" y="${by}" width="${barW}" height="${bh}" rx="${Math.min(8, Math.round(barW * 0.18))}" fill="${fill}" />`,
          `<text x="${cx}" y="${Math.max(fsVal, by - 7)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
          `<text x="${cx}" y="${padT + plotH + fsLabel + 6}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="${fsLabel}" fill="${mutedColor}">${esc(trimLbl(b.label, maxChars))}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${gridLines}${cols}</svg>`;
  }

  if (kind === 'horizontal-bar') {
    const rowH = Math.max(24, Math.min(54, Math.floor((h - 8) / safeBars.length)));
    const labelW = Math.max(54, Math.min(130, Math.round(w * (compact ? 0.3 : 0.24))));
    const valueW = Math.max(44, Math.min(72, Math.round(w * 0.18)));
    const trackW = Math.max(48, w - labelW - valueW - 12);
    const maxChars = Math.max(5, Math.floor((labelW - 6) / (fsLabel * 0.58)));
    const totalRowsH = rowH * safeBars.length;
    const startY = Math.max(4, Math.round((h - totalRowsH) / 2));
    const rows = safeBars
      .map((b, i) => {
        const y = startY + i * rowH;
        const barH = Math.max(10, Math.round(rowH * 0.46));
        const barY = y + Math.round((rowH - barH) / 2);
        const bw = Math.max(8, Math.round((Math.max(0, b.value) / maxVal) * trackW));
        const fill = i === safeBars.length - 1 ? primaryBar : secondaryBar;
        return [
          `<text x="0" y="${barY + Math.round(barH * 0.82)}" font-family="${esc(fontFamily)}" font-size="${fsLabel}" font-weight="500" fill="${mutedColor}">${esc(trimLbl(b.label, maxChars))}</text>`,
          `<rect x="${labelW}" y="${barY}" width="${trackW}" height="${barH}" rx="${Math.min(6, Math.round(barH / 2))}" fill="${border}" fill-opacity="0.35" />`,
          `<rect x="${labelW}" y="${barY}" width="${bw}" height="${barH}" rx="${Math.min(6, Math.round(barH / 2))}" fill="${fill}" />`,
          `<text x="${w - 2}" y="${barY + Math.round(barH * 0.82)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${rows}</svg>`;
  }

  if (kind === 'grouped-bar' || kind === 'stacked-bar') {
    const padL = Math.max(10, Math.round(w * 0.03));
    const padR = padL;
    const padT = Math.max(22, fsVal + 12);
    const padB = Math.max(24, fsLabel + 12);
    const plotW = Math.max(60, w - padL - padR);
    const plotH = Math.max(44, h - padT - padB);
    const slotW = plotW / safeBars.length;
    const maxChars = Math.max(4, Math.floor(slotW / (fsLabel * 0.62)));
    const gridLines = [0, 0.5, 1]
      .map((t) => {
        const gy = Math.round(padT + plotH * t);
        return `<line x1="${padL}" y1="${gy}" x2="${padL + plotW}" y2="${gy}" stroke="${border}" stroke-width="1.2" stroke-dasharray="${t === 1 ? '' : '5 5'}" opacity="0.55" />`;
      })
      .join('');

    const cols = safeBars
      .map((b, i) => {
        const cx = padL + i * slotW + slotW / 2;
        const valFrac = Math.max(0.08, Math.max(0, b.value) / maxVal);
        const bh = Math.round(valFrac * plotH);
        const baseline = Math.round(bh * (0.62 + ((i * 13) % 24) / 100));
        if (kind === 'grouped-bar') {
          const singleW = Math.max(8, Math.min(34, Math.round(slotW * 0.28)));
          const gap = Math.max(3, Math.min(6, Math.round(slotW * 0.06)));
          return [
            `<rect x="${Math.round(cx - singleW - gap / 2)}" y="${padT + plotH - baseline}" width="${singleW}" height="${baseline}" rx="4" fill="${secondaryBar}" />`,
            `<rect x="${Math.round(cx + gap / 2)}" y="${padT + plotH - bh}" width="${singleW}" height="${bh}" rx="4" fill="${primaryBar}" />`,
            `<text x="${Math.round(cx + gap / 2 + singleW / 2)}" y="${Math.max(fsVal, padT + plotH - bh - 7)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
            `<text x="${Math.round(cx)}" y="${padT + plotH + fsLabel + 6}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="${fsLabel}" fill="${mutedColor}">${esc(trimLbl(b.label, maxChars))}</text>`,
          ].join('');
        }
        const barW = Math.max(14, Math.min(54, Math.round(slotW * 0.48)));
        const seg1 = Math.round(bh * 0.48);
        const seg2 = Math.round(bh * 0.30);
        const seg3 = Math.max(4, bh - seg1 - seg2);
        const bx = Math.round(cx - barW / 2);
        return [
          `<rect x="${bx}" y="${padT + plotH - seg1}" width="${barW}" height="${seg1}" rx="4" fill="${primaryBar}" />`,
          `<rect x="${bx}" y="${padT + plotH - seg1 - seg2 - 2}" width="${barW}" height="${seg2}" rx="4" fill="${primaryBar}" fill-opacity="0.58" />`,
          `<rect x="${bx}" y="${padT + plotH - bh - 4}" width="${barW}" height="${seg3}" rx="4" fill="${secondaryBar}" />`,
          `<text x="${Math.round(cx)}" y="${Math.max(fsVal, padT + plotH - bh - 9)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
          `<text x="${Math.round(cx)}" y="${padT + plotH + fsLabel + 6}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="${fsLabel}" fill="${mutedColor}">${esc(trimLbl(b.label, maxChars))}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${gridLines}${cols}</svg>`;
  }

  if (kind === 'line' || kind === 'area') {
    const padL = Math.max(18, Math.round(w * 0.05));
    const padR = padL;
    const padT = Math.max(24, fsVal + 14);
    const padB = Math.max(24, fsLabel + 12);
    const plotW = Math.max(60, w - padL - padR);
    const plotH = Math.max(44, h - padT - padB);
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
        return `<line x1="${padL}" y1="${gy}" x2="${padL + plotW}" y2="${gy}" stroke="${border}" stroke-width="1.2" stroke-dasharray="${t === 1 ? '' : '5 5'}" opacity="0.6" />`;
      })
      .join('');
    const dotR = compact ? 4 : 5.5;
    const dots = pts
      .map(
        (p) =>
          `<circle cx="${p.x}" cy="${p.y}" r="${dotR}" fill="${primaryBar}" stroke="${isAccentFill ? accent : '#FFFFFF'}" stroke-width="2" />` +
          `<text x="${p.x}" y="${Math.max(fsVal, p.y - dotR - 6)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${textColor}">${esc(p.b.displayValue || String(p.b.value))}</text>` +
          `<text x="${p.x}" y="${padT + plotH + fsLabel + 6}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="${fsLabel}" fill="${mutedColor}">${esc(trimLbl(p.b.label, 8))}</text>`
      )
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${gridLines}${
      kind === 'area' ? `<path d="${areaPath}" fill="${primaryBar}" fill-opacity="0.16" />` : ''
    }<polyline points="${polyPts}" fill="none" stroke="${primaryBar}" stroke-width="${compact ? 3 : 4}" stroke-linecap="round" stroke-linejoin="round" />${dots}</svg>`;
  }

  if (kind === 'donut' || kind === 'pie') {
    const total = Math.max(1, safeBars.reduce((acc, b) => acc + Math.max(0, b.value), 0));
    const stackedVertical = h > w * 0.92 || w < 360;
    const opacities = [1, 0.74, 0.5, 0.32, 0.2, 0.14];

    const chartAreaH = stackedVertical ? Math.round(h * 0.58) : h;
    const chartAreaW = stackedVertical ? w : Math.round(w * 0.48);
    const size = Math.max(72, Math.min(chartAreaW - 12, chartAreaH - 12));
    const r = Math.max(24, Math.round(size * (kind === 'pie' ? 0.43 : 0.36)));
    const cx = stackedVertical ? Math.round(w * 0.5) : Math.round(size * 0.52);
    const cy = stackedVertical ? Math.round(chartAreaH * 0.5) : Math.round(h * 0.5);

    let slicesXml = '';
    if (kind === 'donut') {
      const strokeW = Math.max(11, Math.round(r * 0.4));
      const circ = 2 * Math.PI * r;
      let offset = 0;
      slicesXml = safeBars
        .map((b, i) => {
          const frac = Math.max(0.02, Math.max(0, b.value) / total);
          const segLen = Math.max(2, circ * frac - 2.5);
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

    let legend = '';
    if (stackedVertical) {
      const legY = chartAreaH + 8;
      const legH = Math.max(36, h - legY - 4);
      const cols = safeBars.length > 2 ? 2 : safeBars.length;
      const rows = Math.ceil(safeBars.length / cols);
      const cellW = w / cols;
      const rowStep = Math.max(18, Math.min(28, Math.floor(legH / Math.max(1, rows))));
      legend = safeBars
        .map((b, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const lx = Math.round(col * cellW + 6);
          const ly = legY + row * rowStep + fsLabel;
          return [
            `<rect x="${lx}" y="${ly - 9}" width="9" height="9" rx="2" fill="${primaryBar}" fill-opacity="${opacities[i % opacities.length]}" />`,
            `<text x="${lx + 14}" y="${ly}" font-family="${esc(fontFamily)}" font-size="${Math.max(10, fsLabel - 1)}" font-weight="500" fill="${textColor}">${esc(trimLbl(b.label, 9))}</text>`,
            `<text x="${Math.round((col + 1) * cellW - 8)}" y="${ly}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${Math.max(10, fsVal - 1)}" font-weight="600" fill="${mutedColor}">${esc(b.displayValue || `${Math.round((b.value / total) * 100)}%`)}</text>`,
          ].join('');
        })
        .join('');
    } else {
      const legendX = Math.round(size + 22);
      const rowStep = Math.max(20, Math.min(38, Math.floor((h - 16) / safeBars.length)));
      const startY = Math.round((h - rowStep * safeBars.length) / 2 + rowStep * 0.65);
      legend = safeBars
        .map((b, i) => {
          const ly = startY + i * rowStep;
          return [
            `<rect x="${legendX}" y="${ly - 10}" width="11" height="11" rx="3" fill="${primaryBar}" fill-opacity="${opacities[i % opacities.length]}" />`,
            `<text x="${legendX + 19}" y="${ly}" font-family="${esc(fontFamily)}" font-size="${fsLabel}" font-weight="500" fill="${textColor}">${esc(trimLbl(b.label, 12))}</text>`,
            `<text x="${w - 4}" y="${ly}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${mutedColor}">${esc(b.displayValue || `${Math.round((b.value / total) * 100)}%`)}</text>`,
          ].join('');
        })
        .join('');
    }

    const topDatum = safeBars[0] || safeBars[safeBars.length - 1];
    const centerText =
      kind === 'donut'
        ? `<text x="${cx}" y="${cy + Math.round(r * 0.14)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${Math.max(12, Math.round(r * 0.42))}" font-weight="700" fill="${textColor}">${esc(topDatum.displayValue || String(topDatum.value))}</text>`
        : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${slicesXml}${centerText}${legend}</svg>`;
  }

  if (kind === 'scatter') {
    const padL = Math.max(18, Math.round(w * 0.05));
    const padR = padL;
    const padT = Math.max(22, fsVal + 12);
    const padB = Math.max(24, fsLabel + 12);
    const plotW = Math.max(60, w - padL - padR);
    const plotH = Math.max(44, h - padT - padB);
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
        const rad = Math.max(6, Math.round((compact ? 6 : 10) + yFrac * (compact ? 8 : 14)));
        return [
          `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${primaryBar}" fill-opacity="0.28" stroke="${primaryBar}" stroke-width="2" />`,
          `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${primaryBar}" />`,
          `<text x="${cx}" y="${Math.max(fsVal, cy - rad - 5)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
          `<text x="${cx}" y="${padT + plotH + fsLabel + 6}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="${fsLabel}" fill="${mutedColor}">${esc(trimLbl(b.label, 8))}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${grid}${bubbles}</svg>`;
  }

  if (kind === 'radar') {
    const count = Math.max(3, safeBars.length);
    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.52);
    const maxR = Math.max(26, Math.round(Math.min(w, h) * 0.33));
    const rings = [0.33, 0.66, 1]
      .map((ringFrac) => {
        const pts = Array.from({ length: count }, (_, i) => {
          const ang = -Math.PI / 2 + (i * Math.PI * 2) / count;
          return `${(cx + maxR * ringFrac * Math.cos(ang)).toFixed(1)},${(cy + maxR * ringFrac * Math.sin(ang)).toFixed(1)}`;
        }).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="${border}" stroke-width="1.2" opacity="0.65" />`;
      })
      .join('');
    const spokes = Array.from({ length: count }, (_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / count;
      const ex = cx + maxR * Math.cos(ang);
      const ey = cy + maxR * Math.sin(ang);
      const lx = cx + (maxR + (compact ? 14 : 20)) * Math.cos(ang);
      const ly = cy + (maxR + (compact ? 12 : 16)) * Math.sin(ang);
      const anchor = Math.cos(ang) > 0.25 ? 'start' : Math.cos(ang) < -0.25 ? 'end' : 'middle';
      return (
        `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${border}" stroke-width="1.1" opacity="0.55" />` +
        `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}" font-family="${esc(fontFamily)}" font-size="${Math.max(10, fsLabel - 1)}" font-weight="600" fill="${mutedColor}">${esc(trimLbl(safeBars[i]?.label || '', 9))}</text>`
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
      .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${primaryBar}" />`)
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${rings}${spokes}<polygon points="${poly}" fill="${primaryBar}" fill-opacity="0.22" stroke="${primaryBar}" stroke-width="2.5" />${dots}</svg>`;
  }

  if (kind === 'waterfall') {
    const padL = Math.max(10, Math.round(w * 0.03));
    const padR = padL;
    const padT = Math.max(22, fsVal + 12);
    const padB = Math.max(24, fsLabel + 12);
    const plotW = Math.max(60, w - padL - padR);
    const plotH = Math.max(44, h - padT - padB);
    const slotW = plotW / safeBars.length;
    const barW = Math.max(14, Math.min(54, Math.round(slotW * 0.52)));
    const maxChars = Math.max(4, Math.floor(slotW / (fsLabel * 0.62)));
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
        const bh = Math.max(8, yBot - yTop);
        const cx = Math.round(padL + i * slotW + slotW / 2);
        const fill = isFirst || isLast ? primaryBar : isNeg ? '#EF4444' : secondaryBar;
        return [
          `<rect x="${Math.round(cx - barW / 2)}" y="${yTop}" width="${barW}" height="${bh}" rx="5" fill="${fill}" />`,
          `<text x="${cx}" y="${Math.max(fsVal, yTop - 7)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="600" fill="${textColor}">${esc(b.displayValue || String(b.value))}</text>`,
          `<text x="${cx}" y="${padT + plotH + fsLabel + 6}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="${fsLabel}" fill="${mutedColor}">${esc(trimLbl(b.label, maxChars))}</text>`,
        ].join('');
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="${border}" stroke-width="1.2" />${items}</svg>`;
  }

  if (kind === 'radial-gauge') {
    const primary = safeBars[0] || { label: 'Completion', value: 84, displayValue: '84%' };
    const pct = Math.max(0, Math.min(100, primary.value));
    const r = Math.max(28, Math.round(Math.min(w * 0.36, h * 0.56)));
    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.68);
    const strokeW = Math.max(10, Math.round(r * 0.24));
    const semiCirc = Math.PI * r;
    const fillLen = (pct / 100) * semiCirc;
    const arcPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">`,
      `<path d="${arcPath}" fill="none" stroke="${border}" stroke-opacity="0.45" stroke-width="${strokeW}" stroke-linecap="round" />`,
      `<path d="${arcPath}" fill="none" stroke="${primaryBar}" stroke-width="${strokeW}" stroke-linecap="round" stroke-dasharray="${fillLen.toFixed(1)} ${semiCirc.toFixed(1)}" />`,
      `<text x="${cx}" y="${cy - 8}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${Math.max(16, Math.round(r * 0.44))}" font-weight="700" fill="${textColor}">${esc(primary.displayValue || `${pct}%`)}</text>`,
      `<text x="${cx}" y="${Math.min(h - 6, cy + fsLabel + 8)}" text-anchor="middle" font-family="${esc(fontFamily)}" font-size="${fsLabel}" font-weight="500" fill="${mutedColor}">${esc(trimLbl(primary.label, 20))}</text>`,
      `</svg>`,
    ].join('');
  }

  // Funnel chart
  const rowH = Math.max(24, Math.min(54, Math.floor((h - 8) / safeBars.length)));
  const totalFunnelH = rowH * safeBars.length;
  const startY = Math.max(4, Math.round((h - totalFunnelH) / 2));
  const funnelRows = safeBars
    .map((b, i) => {
      const y = startY + i * rowH;
      const barH = Math.max(18, rowH - 8);
      const frac = Math.max(0.28, Math.max(0, b.value) / maxVal);
      const bw = Math.round((w - 16) * frac);
      const bx = Math.round((w - bw) / 2);
      const opacity = Math.max(0.32, 1 - i * 0.16);
      return [
        `<rect x="${bx}" y="${y}" width="${bw}" height="${barH}" rx="7" fill="${primaryBar}" fill-opacity="${opacity.toFixed(2)}" />`,
        `<text x="${bx + 12}" y="${y + Math.round(barH * 0.66)}" font-family="${esc(fontFamily)}" font-size="${fsLabel}" font-weight="600" fill="${isAccentFill ? accent : '#FFFFFF'}">${esc(trimLbl(b.label, 12))}</text>`,
        `<text x="${bx + bw - 12}" y="${y + Math.round(barH * 0.66)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fsVal}" font-weight="700" fill="${isAccentFill ? accent : '#FFFFFF'}">${esc(b.displayValue || String(b.value))}</text>`,
      ].join('');
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${funnelRows}</svg>`;
}
