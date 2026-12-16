import {
  GeneratedSlide,
  LayoutElement,
  PaletteTokens,
} from '../types/layout';
import { CANVAS_H, CANVAS_W } from './mathUtils';

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapTextLines(text: string, maxWidthPx: number, fontSize: number, maxLines = 4): string[] {
  if (!text) return [];
  const avgCharW = fontSize * 0.54;
  const maxChars = Math.max(8, Math.floor(maxWidthPx / avgCharW));
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = next;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function svgTextBlock(opts: {
  x: number;
  y: number;
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number | string;
  fill: string;
  maxWidth: number;
  maxLines?: number;
  lineHeight?: number;
  anchor?: 'start' | 'middle' | 'end';
  letterSpacing?: number;
  uppercase?: boolean;
}): string {
  const raw = opts.uppercase ? opts.text.toUpperCase() : opts.text;
  const lines = wrapTextLines(raw, opts.maxWidth, opts.fontSize, opts.maxLines ?? 3);
  if (lines.length === 0) return '';
  const lh = Math.round(opts.fontSize * (opts.lineHeight ?? 1.24));
  const anchorAttr = opts.anchor ? ` text-anchor="${opts.anchor}"` : '';
  const lsAttr = opts.letterSpacing ? ` letter-spacing="${opts.letterSpacing}"` : '';
  const tspans = lines
    .map(
      (line, idx) =>
        `<tspan x="${Math.round(opts.x)}" dy="${idx === 0 ? 0 : lh}">${escXml(line)}</tspan>`
    )
    .join('');

  return `<text x="${Math.round(opts.x)}" y="${Math.round(opts.y + opts.fontSize * 0.85)}" font-family="'${escXml(opts.fontFamily)}', sans-serif" font-size="${opts.fontSize}" font-weight="${opts.fontWeight ?? 400}" fill="${opts.fill}"${anchorAttr}${lsAttr}>${tspans}</text>`;
}

function resolveColors(fillType: LayoutElement['fillType'], p: PaletteTokens) {
  switch (fillType) {
    case 'accent':
      return { bg: p.accent, fg: p.textOnAccent, muted: p.textOnAccent, border: 'none' };
    case 'accentSoft':
      return { bg: p.accentSoft, fg: p.textOnAccentSoft, muted: p.mutedOnSurface, border: p.border };
    case 'surface':
      return { bg: p.surface, fg: p.textOnSurface, muted: p.mutedOnSurface, border: p.border };
    case 'surfaceAlt':
      return { bg: p.surfaceAlt, fg: p.textOnSurface, muted: p.mutedOnSurface, border: p.border };
    case 'media':
      return { bg: p.surfaceAlt, fg: p.textOnSurface, muted: p.mutedOnSurface, border: p.border };
    default:
      return { bg: 'none', fg: p.textOnBg, muted: p.mutedOnBg, border: 'none' };
  }
}

function renderElementSvg(el: LayoutElement, slide: GeneratedSlide): string {
  const { palette, cornerRadius, surfaceStyle, headingFont, bodyFont } = slide.dna;
  const { bg, fg, muted, border } = resolveColors(el.fillType, palette);
  const r = Math.min(cornerRadius, Math.round(Math.min(el.w, el.h) / 4));
  const pad = el.w < 300 || el.h < 180 ? 22 : 34;
  const ix = el.x + pad;
  const iy = el.y + pad;
  const iw = Math.max(40, el.w - pad * 2);
  const ih = Math.max(40, el.h - pad * 2);
  const c = el.content;

  const parts: string[] = [];
  parts.push(`<g id="${escXml(el.id)}" data-role="${escXml(el.role)}">`);

  // Container rect
  if (bg !== 'none') {
    const strokeAttr =
      surfaceStyle === 'outlined' && border !== 'none'
        ? ` stroke="${border}" stroke-width="1.5"`
        : '';
    parts.push(
      `<rect x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" fill="${bg}"${strokeAttr} />`
    );
  }

  // Specialized vector roles
  if (el.role === 'connector-rail') {
    const nodes = c.railNodes || [0.12, 0.37, 0.63, 0.88];
    const active = c.railActiveIndex ?? nodes.length - 1;
    if (c.railOrientation === 'vertical') {
      const cx = Math.round(el.x + el.w / 2);
      parts.push(
        `<line x1="${cx}" y1="${Math.round(el.y + 12)}" x2="${cx}" y2="${Math.round(el.y + el.h - 12)}" stroke="${palette.border}" stroke-width="3" />`
      );
      nodes.forEach((n, idx) => {
        const ny = Math.round(el.y + n * el.h);
        parts.push(
          `<circle cx="${cx}" cy="${ny}" r="${idx === active ? 10 : 7}" fill="${idx === active ? palette.accent : palette.surface}" stroke="${palette.accent}" stroke-width="3" />`
        );
      });
    } else {
      const cy = Math.round(el.y + el.h / 2);
      parts.push(
        `<line x1="${Math.round(el.x + 16)}" y1="${cy}" x2="${Math.round(el.x + el.w - 16)}" y2="${cy}" stroke="${palette.border}" stroke-width="3" />`
      );
      nodes.forEach((n, idx) => {
        const nx = Math.round(el.x + n * el.w);
        parts.push(
          `<circle cx="${nx}" cy="${cy}" r="${idx === active ? 10 : 7}" fill="${idx === active ? palette.accent : palette.surface}" stroke="${palette.accent}" stroke-width="3" />`
        );
      });
    }
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'staircase-kpi' && c.staircaseSteps && c.staircaseSteps.length > 0) {
    const steps = c.staircaseSteps;
    const gap = 20;
    const barW = (iw - gap * (steps.length - 1)) / steps.length;
    const maxBarH = ih - 32;
    steps.forEach((st, idx) => {
      const bh = Math.max(96, Math.round((st.heightPct / 100) * maxBarH));
      const bx = ix + idx * (barW + gap);
      const by = iy + ih - bh;
      const fill = st.highlighted ? palette.accent : palette.surfaceAlt;
      const txt = st.highlighted ? palette.textOnAccent : palette.textOnSurface;
      parts.push(
        `<rect x="${Math.round(bx)}" y="${Math.round(by)}" width="${Math.round(barW)}" height="${bh}" rx="${Math.min(12, r)}" fill="${fill}" stroke="${st.highlighted ? 'none' : palette.border}" stroke-width="1.5" />`
      );
      parts.push(
        svgTextBlock({
          x: bx + 20,
          y: by + 20,
          text: st.value,
          fontFamily: headingFont,
          fontSize: Math.min(44, Math.max(28, Math.round(barW * 0.17))),
          fontWeight: 700,
          fill: txt,
          maxWidth: barW - 36,
          maxLines: 1,
        })
      );
      parts.push(
        svgTextBlock({
          x: bx + 20,
          y: by + bh - 56,
          text: st.label,
          fontFamily: bodyFont,
          fontSize: 18,
          fontWeight: 600,
          fill: txt,
          maxWidth: barW - 36,
          maxLines: 2,
        })
      );
    });
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'arc-curve' && c.arcMilestones && c.arcMilestones.length > 0) {
    const ms = c.arcMilestones;
    const x0 = ix + 24;
    const y0 = iy + ih - 56;
    const x1 = ix + iw - 32;
    const y1 = iy + 64;
    const qx = ix + iw * 0.52;
    const qy = iy + ih * 0.72;
    parts.push(
      `<path d="M ${Math.round(x0)} ${Math.round(y0)} Q ${Math.round(qx)} ${Math.round(qy)} ${Math.round(x1)} ${Math.round(y1)}" fill="none" stroke="${palette.accent}" stroke-width="4" stroke-linecap="round" />`
    );
    ms.forEach((m, idx) => {
      const t = ms.length === 1 ? 0.5 : idx / (ms.length - 1);
      const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * qx + t * t * x1;
      const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * qy + t * t * y1;
      const isLast = idx === ms.length - 1;
      parts.push(
        `<circle cx="${Math.round(px)}" cy="${Math.round(py)}" r="${isLast ? 13 : 9}" fill="${isLast ? palette.accent : palette.surface}" stroke="${palette.accent}" stroke-width="3.5" />`
      );
      parts.push(
        svgTextBlock({
          x: Math.min(ix + iw - 190, Math.max(ix, px - 20)),
          y: Math.max(iy, py - 68),
          text: `${m.index} · ${m.label}`,
          fontFamily: headingFont,
          fontSize: 20,
          fontWeight: 700,
          fill: fg,
          maxWidth: 210,
          maxLines: 2,
        })
      );
    });
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'device-mockup') {
    const isLaptop = c.deviceVariant === 'laptop';
    const dw = isLaptop ? Math.min(iw * 0.86, 620) : Math.min(iw * 0.54, 300);
    const dh = isLaptop ? Math.min(ih * 0.68, 390) : Math.min(ih * 0.84, 540);
    const dx = el.x + (el.w - dw) / 2;
    const dy = el.y + (el.h - dh) / 2;
    parts.push(
      `<rect x="${Math.round(dx)}" y="${Math.round(dy)}" width="${Math.round(dw)}" height="${Math.round(dh)}" rx="${isLaptop ? 16 : 32}" fill="${palette.background}" stroke="${fg}" stroke-width="6" />`
    );
    parts.push(
      `<rect x="${Math.round(dx + 22)}" y="${Math.round(dy + 34)}" width="${Math.round(dw - 44)}" height="${Math.round(dh * 0.34)}" rx="10" fill="${palette.accentSoft}" />`
    );
    parts.push(
      `<rect x="${Math.round(dx + 22)}" y="${Math.round(dy + 34 + dh * 0.4)}" width="${Math.round(dw - 44)}" height="${Math.round(dh * 0.16)}" rx="8" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.5" />`
    );
    parts.push(
      `<rect x="${Math.round(dx + 22)}" y="${Math.round(dy + 34 + dh * 0.62)}" width="${Math.round((dw - 44) * 0.68)}" height="${Math.round(dh * 0.14)}" rx="8" fill="${palette.accent}" />`
    );
    if (c.mediaLabel) {
      parts.push(
        svgTextBlock({
          x: dx + 28,
          y: dy + 48,
          text: c.mediaLabel,
          fontFamily: headingFont,
          fontSize: 18,
          fontWeight: 600,
          fill: palette.textOnAccentSoft,
          maxWidth: dw - 56,
          maxLines: 2,
        })
      );
    }
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'chart-bars' && c.bars && c.bars.length > 0) {
    let cursorY = iy;
    if (c.title) {
      parts.push(
        svgTextBlock({
          x: ix,
          y: cursorY,
          text: c.title,
          fontFamily: headingFont,
          fontSize: 24,
          fontWeight: 700,
          fill: fg,
          maxWidth: iw,
          maxLines: 1,
        })
      );
      cursorY += 44;
    }
    const barGap = 18;
    const barW = (iw - barGap * (c.bars.length - 1)) / c.bars.length;
    const plotH = Math.max(80, iy + ih - cursorY - 38);
    c.bars.forEach((b, idx) => {
      const bh = Math.max(20, Math.round((Math.min(100, b.value) / 100) * plotH));
      const bx = ix + idx * (barW + barGap);
      const by = cursorY + plotH - bh;
      const isLast = idx === c.bars!.length - 1;
      parts.push(
        `<rect x="${Math.round(bx)}" y="${Math.round(by)}" width="${Math.round(barW)}" height="${bh}" rx="6" fill="${isLast ? palette.accent : palette.accentSoft}" />`
      );
      parts.push(
        svgTextBlock({
          x: bx + barW / 2,
          y: by - 26,
          text: b.displayValue,
          fontFamily: headingFont,
          fontSize: 16,
          fontWeight: 700,
          fill: fg,
          maxWidth: barW,
          maxLines: 1,
          anchor: 'middle',
        })
      );
      parts.push(
        svgTextBlock({
          x: bx + barW / 2,
          y: cursorY + plotH + 10,
          text: b.label,
          fontFamily: bodyFont,
          fontSize: 14,
          fontWeight: 500,
          fill: muted,
          maxWidth: barW,
          maxLines: 1,
          anchor: 'middle',
        })
      );
    });
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'funnel-stage' && c.funnelStages && c.funnelStages.length > 0) {
    const rowH = Math.min(72, Math.floor((ih - 24) / c.funnelStages.length));
    c.funnelStages.forEach((st, idx) => {
      const rw = Math.round((st.pct / 100) * iw);
      const rx = ix + (iw - rw) / 2;
      const ry = iy + idx * (rowH + 12);
      const isFirst = idx === 0;
      parts.push(
        `<rect x="${Math.round(rx)}" y="${Math.round(ry)}" width="${rw}" height="${rowH - 6}" rx="8" fill="${isFirst ? palette.accent : palette.accentSoft}" />`
      );
      parts.push(
        svgTextBlock({
          x: rx + 20,
          y: ry + Math.round((rowH - 28) / 2),
          text: `${st.stage} — ${st.value}`,
          fontFamily: headingFont,
          fontSize: 18,
          fontWeight: 700,
          fill: isFirst ? palette.textOnAccent : palette.textOnAccentSoft,
          maxWidth: rw - 40,
          maxLines: 1,
        })
      );
    });
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'list-agenda' && c.agendaItems && c.agendaItems.length > 0) {
    const rowH = Math.min(86, Math.floor(ih / c.agendaItems.length));
    c.agendaItems.forEach((item, idx) => {
      const ry = iy + idx * rowH;
      if (idx > 0) {
        parts.push(
          `<line x1="${Math.round(ix)}" y1="${Math.round(ry - 8)}" x2="${Math.round(ix + iw)}" y2="${Math.round(ry - 8)}" stroke="${palette.border}" stroke-width="1.2" />`
        );
      }
      parts.push(
        svgTextBlock({
          x: ix,
          y: ry + 4,
          text: item.number,
          fontFamily: headingFont,
          fontSize: 22,
          fontWeight: 700,
          fill: palette.accent,
          maxWidth: 60,
          maxLines: 1,
        })
      );
      parts.push(
        svgTextBlock({
          x: ix + 64,
          y: ry + 4,
          text: item.title,
          fontFamily: headingFont,
          fontSize: 22,
          fontWeight: 700,
          fill: fg,
          maxWidth: iw - 70,
          maxLines: 1,
        })
      );
      if (item.detail) {
        parts.push(
          svgTextBlock({
            x: ix + 64,
            y: ry + 34,
            text: item.detail,
            fontFamily: bodyFont,
            fontSize: 15,
            fill: muted,
            maxWidth: iw - 70,
            maxLines: 1,
          })
        );
      }
    });
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'comparison-table' && c.tableHeaders && c.tableRows) {
    const cols = c.tableHeaders.length;
    const colW = iw / cols;
    const rowH = Math.min(68, Math.floor(ih / (c.tableRows.length + 1)));
    c.tableHeaders.forEach((h, ci) => {
      parts.push(
        svgTextBlock({
          x: ix + ci * colW + 12,
          y: iy + 10,
          text: h,
          fontFamily: headingFont,
          fontSize: 18,
          fontWeight: 700,
          fill: ci === cols - 1 ? palette.accent : fg,
          maxWidth: colW - 20,
          maxLines: 1,
        })
      );
    });
    c.tableRows.forEach((row, ri) => {
      const ry = iy + (ri + 1) * rowH;
      parts.push(
        `<line x1="${Math.round(ix)}" y1="${Math.round(ry)}" x2="${Math.round(ix + iw)}" y2="${Math.round(ry)}" stroke="${palette.border}" stroke-width="1.2" />`
      );
      parts.push(
        svgTextBlock({
          x: ix + 12,
          y: ry + 16,
          text: row.criterion,
          fontFamily: bodyFont,
          fontSize: 16,
          fontWeight: 600,
          fill: fg,
          maxWidth: colW - 20,
          maxLines: 1,
        })
      );
      row.values.forEach((v, vi) => {
        parts.push(
          svgTextBlock({
            x: ix + (vi + 1) * colW + 12,
            y: ry + 16,
            text: v,
            fontFamily: bodyFont,
            fontSize: 16,
            fill: muted,
            maxWidth: colW - 20,
            maxLines: 1,
          })
        );
      });
    });
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'gantt-track' && c.ganttRows) {
    const rowH = Math.min(74, Math.floor((ih - 36) / Math.max(1, c.ganttRows.length)));
    c.ganttRows.forEach((row, idx) => {
      const ry = iy + 24 + idx * rowH;
      parts.push(
        svgTextBlock({
          x: ix,
          y: ry + 10,
          text: `${row.phase} · ${row.title}`,
          fontFamily: bodyFont,
          fontSize: 16,
          fontWeight: 600,
          fill: fg,
          maxWidth: iw * 0.3,
          maxLines: 1,
        })
      );
      const trackX = ix + iw * 0.34;
      const trackW = iw * 0.66;
      const bx = trackX + (row.startPct / 100) * trackW;
      const bw = Math.max(48, (row.spanPct / 100) * trackW);
      parts.push(
        `<rect x="${Math.round(trackX)}" y="${Math.round(ry + 12)}" width="${Math.round(trackW)}" height="24" rx="6" fill="${palette.surfaceAlt}" />`
      );
      parts.push(
        `<rect x="${Math.round(bx)}" y="${Math.round(ry + 12)}" width="${Math.round(bw)}" height="24" rx="6" fill="${row.highlighted ? palette.accent : palette.accentSoft}" />`
      );
    });
    parts.push('</g>');
    return parts.join('');
  }

  if (el.role === 'brand-swatches' && c.swatches) {
    const swW = (iw - (c.swatches.length - 1) * 16) / c.swatches.length;
    c.swatches.forEach((sw, idx) => {
      const sx = ix + idx * (swW + 16);
      parts.push(
        `<rect x="${Math.round(sx)}" y="${Math.round(iy)}" width="${Math.round(swW)}" height="${Math.round(ih * 0.62)}" rx="8" fill="${sw.hex}" stroke="${palette.border}" stroke-width="1" />`
      );
      parts.push(
        svgTextBlock({
          x: sx,
          y: iy + ih * 0.68,
          text: `${sw.label} · ${sw.hex}`,
          fontFamily: headingFont,
          fontSize: 15,
          fontWeight: 600,
          fill: fg,
          maxWidth: swW,
          maxLines: 1,
        })
      );
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Standard Editorial / Metric / Media / Quote / Text cards
  let y = iy;

  if (el.role === 'icon-feature-card') {
    parts.push(
      `<rect x="${Math.round(ix)}" y="${Math.round(y)}" width="44" height="44" rx="10" fill="${palette.accentSoft}" />`
    );
    parts.push(
      `<circle cx="${Math.round(ix + 22)}" cy="${Math.round(y + 22)}" r="9" fill="none" stroke="${palette.accent}" stroke-width="2.5" />`
    );
    y += 62;
  }

  if (el.role === 'media-placeholder' || el.role === 'illustration-frame') {
    parts.push(
      `<line x1="${Math.round(el.x + 24)}" y1="${Math.round(el.y + 24)}" x2="${Math.round(el.x + el.w - 24)}" y2="${Math.round(el.y + el.h - 24)}" stroke="${palette.border}" stroke-width="1.5" stroke-dasharray="6 6" />`
    );
    parts.push(
      `<circle cx="${Math.round(el.x + el.w * 0.66)}" cy="${Math.round(el.y + el.h * 0.42)}" r="${Math.round(Math.min(el.w, el.h) * 0.16)}" fill="${palette.accent}" opacity="0.88" />`
    );
    if (c.mediaLabel) {
      parts.push(
        svgTextBlock({
          x: ix,
          y: el.y + el.h - 52,
          text: c.mediaLabel,
          fontFamily: headingFont,
          fontSize: 18,
          fontWeight: 600,
          fill: fg,
          maxWidth: iw,
          maxLines: 1,
        })
      );
    }
    parts.push('</g>');
    return parts.join('');
  }

  if (c.eyebrow || c.stepDate) {
    parts.push(
      svgTextBlock({
        x: ix,
        y,
        text: c.stepDate ? `${c.stepIndex || ''} · ${c.stepDate}` : c.eyebrow || '',
        fontFamily: bodyFont,
        fontSize: 14,
        fontWeight: 700,
        fill: el.fillType === 'accent' ? palette.textOnAccent : palette.accent,
        maxWidth: iw,
        maxLines: 1,
        letterSpacing: 1.4,
        uppercase: true,
      })
    );
    y += 30;
  }

  if (c.metricValue) {
    const mSize = el.role === 'divider-numeral' ? 112 : el.role === 'big-stat-mosaic' ? 76 : 64;
    parts.push(
      svgTextBlock({
        x: ix,
        y,
        text: c.metricValue,
        fontFamily: headingFont,
        fontSize: mSize,
        fontWeight: 800,
        fill: fg,
        maxWidth: iw,
        maxLines: 1,
      })
    );
    y += Math.round(mSize * 1.15);
  }

  if (c.metricLabel) {
    parts.push(
      svgTextBlock({
        x: ix,
        y,
        text: c.metricLabel,
        fontFamily: bodyFont,
        fontSize: 20,
        fontWeight: 600,
        fill: muted,
        maxWidth: iw,
        maxLines: 2,
      })
    );
    y += 34;
  }

  if (c.title) {
    const isHero = el.role === 'hero-text' || el.tier === 'hero' || el.role === 'quote-block';
    const tSize =
      el.role === 'quote-block'
        ? 38
        : isHero
        ? Math.min(58, Math.max(36, Math.round(el.w * 0.048)))
        : el.role === 'header'
        ? 38
        : 24;
    const lines = wrapTextLines(c.title, iw, tSize, isHero ? 3 : 2);
    parts.push(
      svgTextBlock({
        x: ix,
        y,
        text: c.title,
        fontFamily: headingFont,
        fontSize: tSize,
        fontWeight: 700,
        fill: fg,
        maxWidth: iw,
        maxLines: isHero ? 3 : 2,
        lineHeight: 1.14,
      })
    );
    y += Math.round(lines.length * tSize * 1.18) + 14;
  }

  if (c.subtitle) {
    const sSize = el.tier === 'hero' ? 22 : 18;
    const lines = wrapTextLines(c.subtitle, iw, sSize, 3);
    parts.push(
      svgTextBlock({
        x: ix,
        y,
        text: c.subtitle,
        fontFamily: bodyFont,
        fontSize: sSize,
        fill: muted,
        maxWidth: iw,
        maxLines: 3,
      })
    );
    y += Math.round(lines.length * sSize * 1.32) + 12;
  }

  if (c.body && y < el.y + el.h - 32) {
    parts.push(
      svgTextBlock({
        x: ix,
        y,
        text: c.body,
        fontFamily: bodyFont,
        fontSize: 17,
        fill: muted,
        maxWidth: iw,
        maxLines: 4,
      })
    );
    y += 72;
  }

  if (c.bullets && c.bullets.length > 0) {
    c.bullets.slice(0, 5).forEach((b) => {
      if (y > el.y + el.h - 28) return;
      parts.push(
        svgTextBlock({
          x: ix,
          y,
          text: `•  ${b}`,
          fontFamily: bodyFont,
          fontSize: 17,
          fill: fg,
          maxWidth: iw,
          maxLines: 2,
        })
      );
      y += 32;
    });
  }

  if (c.author) {
    parts.push(
      svgTextBlock({
        x: ix,
        y: el.y + el.h - 56,
        text: `${c.author}${c.authorRole ? ` · ${c.authorRole}` : ''}`,
        fontFamily: bodyFont,
        fontSize: 16,
        fontWeight: 600,
        fill: muted,
        maxWidth: iw,
        maxLines: 1,
      })
    );
  }

  if (c.ctaPrimary) {
    const btnY = Math.min(el.y + el.h - 74, Math.max(y + 8, iy + 120));
    const btnW = Math.min(iw, Math.max(200, c.ctaPrimary.length * 12 + 48));
    const btnBg = el.fillType === 'accent' ? palette.textOnAccent : palette.accent;
    const btnFg = el.fillType === 'accent' ? palette.accent : palette.textOnAccent;
    parts.push(
      `<rect x="${Math.round(ix)}" y="${Math.round(btnY)}" width="${Math.round(btnW)}" height="48" rx="${Math.min(10, r)}" fill="${btnBg}" />`
    );
    parts.push(
      svgTextBlock({
        x: ix + 24,
        y: btnY + 13,
        text: c.ctaPrimary,
        fontFamily: headingFont,
        fontSize: 17,
        fontWeight: 700,
        fill: btnFg,
        maxWidth: btnW - 40,
        maxLines: 1,
      })
    );
  }

  parts.push('</g>');
  return parts.join('');
}

/**
 * Generates a clean 1920x1080 Figma-ready editable SVG frame.
 * Pasting or dragging this SVG into Figma / Figma Slides produces native editable vector & text layers.
 */
export function renderSlideToFigmaSvg(slide: GeneratedSlide, slideIndex = 0): string {
  const bg = slide.dna.palette.background;
  const children = slide.elements.map((el) => renderElementSvg(el, slide)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_W}" height="${CANVAS_H}" viewBox="0 0 ${CANVAS_W} ${CANVAS_H}" fill="none">
  <g id="modula-slide-${String(slideIndex + 1).padStart(2, '0')}">
    <rect width="${CANVAS_W}" height="${CANVAS_H}" fill="${bg}" />
    ${children}
  </g>
</svg>`;
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSlideToFigmaSvg(slide: GeneratedSlide, index = 0): void {
  const svg = renderSlideToFigmaSvg(slide, index);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const slug = slide.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'slide';
  triggerFileDownload(blob, `modula-figma-${String(index + 1).padStart(2, '0')}-${slug}.svg`);
}

export async function copySlideSvgToClipboard(slide: GeneratedSlide, index = 0): Promise<boolean> {
  const svg = renderSlideToFigmaSvg(slide, index);
  try {
    await navigator.clipboard.writeText(svg);
    return true;
  } catch {
    return false;
  }
}

/**
 * Exports the entire deck as a self-contained offline 16:9 Local Website Presentation (.html).
 * Opens directly in Chrome, Safari, Arc, or Edge with keyboard navigation, fullscreen, grid overview, and print-to-PDF.
 */
export function exportSlidesToHtmlDeck(slides: GeneratedSlide[], deckTitle = 'Modula Presentation'): void {
  const fontSet = new Set<string>();
  slides.forEach((s) => {
    fontSet.add(s.dna.headingFont);
    fontSet.add(s.dna.bodyFont);
  });

  const googleFontLinks = Array.from(fontSet)
    .map(
      (f) =>
        `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}:wght@400;500;600;700;800&display=swap" />`
    )
    .join('\n  ');

  const slideSections = slides
    .map(
      (slide, idx) => `
    <section class="slide${idx === 0 ? ' active' : ''}" data-index="${idx}">
      ${renderSlideToFigmaSvg(slide, idx)}
    </section>`
    )
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escXml(deckTitle)} — Modula Web Deck</title>
  ${googleFontLinks}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #0c0d10; color: #f4f5f7; font-family: system-ui, -apple-system, sans-serif; overflow: hidden; }
    #stage { position: relative; width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; }
    .slide { display: none; width: min(100vw, calc(100vh * 16 / 9)); height: min(100vh, calc(100vw * 9 / 16)); box-shadow: 0 24px 64px rgba(0,0,0,0.45); }
    .slide.active { display: block; animation: fadeIn 180ms ease-out; }
    .slide svg { width: 100%; height: 100%; display: block; }
    @keyframes fadeIn { from { opacity: 0.4; transform: scale(0.995); } to { opacity: 1; transform: scale(1); } }
    #hud { position: fixed; bottom: 18px; right: 22px; display: flex; align-items: center; gap: 10px; background: rgba(17,19,21,0.78); backdrop-filter: blur(8px); border: 1px solid rgba(255,255,255,0.12); padding: 6px 12px; border-radius: 6px; font-size: 12px; font-variant-numeric: tabular-nums; opacity: 0.72; transition: opacity 150ms; }
    #hud:hover { opacity: 1; }
    #hud button { background: transparent; border: none; color: #f4f5f7; cursor: pointer; font-size: 12px; padding: 2px 6px; border-radius: 4px; }
    #hud button:hover { background: rgba(255,255,255,0.14); }
    @media print {
      html, body { background: #fff; overflow: visible; height: auto; }
      #stage { display: block; height: auto; }
      #hud { display: none !important; }
      .slide { display: block !important; width: 100vw; height: 56.25vw; page-break-after: always; box-shadow: none; }
    }
  </style>
</head>
<body>
  <main id="stage">${slideSections}
  </main>
  <div id="hud">
    <button id="prev" title="Previous (Left Arrow)">Prev</button>
    <span id="counter">01 / ${String(slides.length).padStart(2, '0')}</span>
    <button id="next" title="Next (Right Arrow / Space)">Next</button>
    <button id="fs" title="Fullscreen (F)">Fullscreen</button>
  </div>
  <script>
    const slides = Array.from(document.querySelectorAll('.slide'));
    const counter = document.getElementById('counter');
    let idx = 0;
    const pad = (n) => String(n).padStart(2, '0');
    function show(next) {
      idx = Math.max(0, Math.min(slides.length - 1, next));
      slides.forEach((s, i) => s.classList.toggle('active', i === idx));
      counter.textContent = pad(idx + 1) + ' / ' + pad(slides.length);
    }
    document.getElementById('prev').onclick = () => show(idx - 1);
    document.getElementById('next').onclick = () => show(idx + 1);
    document.getElementById('fs').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    };
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); show(idx + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); show(idx - 1); }
      if (e.key === 'Home') show(0);
      if (e.key === 'End') show(slides.length - 1);
      if (e.key.toLowerCase() === 'f') document.getElementById('fs').click();
    });
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const slug = deckTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'modula-deck';
  triggerFileDownload(blob, `${slug}-presentation.html`);
}
