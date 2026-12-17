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

  if (kind === 'donut') {
    const total = Math.max(1, safeBars.reduce((acc, b) => acc + Math.max(0, b.value), 0));
    const size = Math.min(h - 16, Math.round(w * 0.48));
    const r = Math.max(32, Math.round(size * 0.36));
    const strokeW = Math.max(16, Math.round(r * 0.42));
    const cx = Math.round(size * 0.52);
    const cy = Math.round(h * 0.5);
    const circ = 2 * Math.PI * r;
    const opacities = [1, 0.72, 0.48, 0.3, 0.2, 0.14];
    let offset = 0;

    const slices = safeBars
      .map((b, i) => {
        const frac = Math.max(0.02, Math.max(0, b.value) / total);
        const segLen = Math.max(2, circ * frac - 3);
        const slice = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${primaryBar}" stroke-opacity="${opacities[i % opacities.length]}" stroke-width="${strokeW}" stroke-dasharray="${segLen.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 ${cx} ${cy})" />`;
        offset += circ * frac;
        return slice;
      })
      .join('');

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
    const centerText = `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${Math.round(r * 0.42)}" font-weight="700" fill="${textColor}">${esc(topDatum.displayValue || String(topDatum.value))}</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${slices}${centerText}${legend}</svg>`;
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
