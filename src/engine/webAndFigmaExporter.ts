import {
  GeneratedSlide,
  GeometricIconKind,
  LayoutElement,
  PaletteTokens,
  VisualDNA,
} from '../types/layout';
import { getSlideDimensions } from './canvasMetrics';
import {
  applyTextCase,
  getContrastColorsForHex,
  resolveElementDisplayContent,
} from './colorSpecimenEngine';
import { bindDataToCustomSvg, buildNativeChartSvg } from './svgChartEngine';
import { buildFreeIconSvg } from './freeElementCatalog';
import { prepareCustomSvgForEmbeddedFigma } from './customSvgVectorEngine';
import { getCroppedBoxRect, hasActiveCrop } from './assetCropEngine';
import { buildSvgGradientMarkup } from './gradientEngine';
import {
  getPaletteSwatchMeta,
  computePaletteSwatchRects,
  createDefaultPaletteBoxConfig,
} from './colorPaletteBoxEngine';
import {
  computeDeckPageNumbers,
  formatPageNumberValue,
} from './pageNumberEngine';
import { buildSvgFilterForEffects, hexToRgba } from './effectsEngine';

function escXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanLayerName(name: string): string {
  return escXml(name.replace(/[<>"'&]/g, '').trim() || 'Layer');
}

function wrapTextLines(
  text: string,
  maxWidthPx: number,
  fontSize: number,
  maxLines = 4
): string[] {
  if (!text) return [];
  const avgCharW = fontSize * 0.54;
  const maxChars = Math.max(8, Math.floor(maxWidthPx / avgCharW));
  const words = text.trim().split(/\s+/);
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

/**
 * Figma-native SVG text emitter:
 * Uses clean unquoted font-family names (Figma maps Google Fonts directly by family name)
 * and explicit absolute x/y per line (<tspan x="..." y="...">) so Figma imports multi-line
 * text as cleanly positioned editable text nodes without dy stacking bugs.
 */
function baseSvgTextBlock(opts: {
  id?: string;
  x: number;
  y: number;
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number | string;
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  fill: string;
  maxWidth: number;
  maxLines?: number;
  lineHeight?: number;
  anchor?: 'start' | 'middle' | 'end';
  letterSpacing?: number;
  uppercase?: boolean;
  opacity?: number;
}): string {
  const raw = opts.uppercase ? opts.text.toUpperCase() : opts.text;
  const lines = wrapTextLines(raw, opts.maxWidth, opts.fontSize, opts.maxLines ?? 3);
  if (lines.length === 0) return '';

  const lh = Math.round(opts.fontSize * (opts.lineHeight ?? 1.24));
  const baseY = Math.round(opts.y + opts.fontSize * 0.88);
  const anchorAttr = opts.anchor ? ` text-anchor="${opts.anchor}"` : '';
  const lsAttr = opts.letterSpacing ? ` letter-spacing="${opts.letterSpacing}"` : '';
  const idAttr = opts.id ? ` id="${cleanLayerName(opts.id)}"` : '';
  const fsAttr = opts.fontStyle === 'italic' ? ` font-style="italic"` : '';
  const tdAttr = opts.textDecoration === 'underline' ? ` text-decoration="underline"` : '';
  const opAttr =
    opts.opacity !== undefined && opts.opacity < 1 ? ` fill-opacity="${opts.opacity}"` : '';

  const tspans = lines
    .map(
      (line, idx) =>
        `<tspan x="${Math.round(opts.x)}" y="${baseY + idx * lh}">${escXml(line)}</tspan>`
    )
    .join('');

  return `<text${idAttr} font-family="${escXml(opts.fontFamily)}" font-size="${opts.fontSize}" font-weight="${opts.fontWeight ?? 400}"${fsAttr}${tdAttr} fill="${opts.fill}"${opAttr}${anchorAttr}${lsAttr}>${tspans}</text>`;
}

function resolveColors(
  fillType: LayoutElement['fillType'],
  p: PaletteTokens,
  inkTone?: LayoutElement['inkTone']
) {
  switch (fillType) {
    case 'accent':
      return { bg: p.accent, fg: p.textOnAccent, muted: p.textOnAccent, border: 'none' };
    case 'accentSoft':
      return {
        bg: p.accentSoft,
        fg: p.textOnAccentSoft,
        muted: p.mutedOnSurface,
        border: p.border,
      };
    case 'surface':
      return { bg: p.surface, fg: p.textOnSurface, muted: p.mutedOnSurface, border: p.border };
    case 'surfaceAlt':
      return {
        bg: p.surfaceAlt,
        fg: p.textOnSurface,
        muted: p.mutedOnSurface,
        border: p.border,
      };
    case 'media':
      return {
        bg: p.surfaceAlt,
        fg: p.textOnSurface,
        muted: p.mutedOnSurface,
        border: p.border,
      };
    default: {
      if (inkTone === 'accent') {
        return { bg: 'none', fg: p.textOnAccent, muted: p.textOnAccent, border: 'none' };
      }
      if (inkTone === 'accentSoft') {
        return { bg: 'none', fg: p.textOnAccentSoft, muted: p.mutedOnSurface, border: 'none' };
      }
      if (inkTone === 'surface') {
        return { bg: 'none', fg: p.textOnSurface, muted: p.mutedOnSurface, border: 'none' };
      }
      return { bg: 'none', fg: p.textOnBg, muted: p.mutedOnBg, border: 'none' };
    }
  }
}

function renderGeometricIconSvg(
  kind: GeometricIconKind | undefined,
  x: number,
  y: number,
  accent: string
): string {
  const cx = Math.round(x + 22);
  const cy = Math.round(y + 22);
  switch (kind) {
    case 'bars':
      return [
        `<rect x="${Math.round(x + 11)}" y="${Math.round(y + 24)}" width="5" height="10" rx="1.5" fill="${accent}" />`,
        `<rect x="${Math.round(x + 19.5)}" y="${Math.round(y + 17)}" width="5" height="17" rx="1.5" fill="${accent}" />`,
        `<rect x="${Math.round(x + 28)}" y="${Math.round(y + 11)}" width="5" height="23" rx="1.5" fill="${accent}" />`,
      ].join('');
    case 'compass':
      return [
        `<circle cx="${cx}" cy="${cy}" r="11" stroke="${accent}" stroke-width="2.2" />`,
        `<path d="M ${cx} ${cy - 7} L ${cx + 4} ${cy} L ${cx} ${cy + 7} L ${cx - 4} ${cy} Z" fill="${accent}" />`,
      ].join('');
    case 'layers':
      return [
        `<path d="M ${cx} ${cy - 9} L ${cx + 11} ${cy - 3} L ${cx} ${cy + 3} L ${cx - 11} ${cy - 3} Z" stroke="${accent}" stroke-width="2.2" />`,
        `<path d="M ${cx - 11} ${cy + 3} L ${cx} ${cy + 9} L ${cx + 11} ${cy + 3}" stroke="${accent}" stroke-width="2.2" />`,
      ].join('');
    case 'grid':
      return [
        `<rect x="${Math.round(x + 12)}" y="${Math.round(y + 12)}" width="8" height="8" rx="1.5" fill="${accent}" />`,
        `<rect x="${Math.round(x + 24)}" y="${Math.round(y + 12)}" width="8" height="8" rx="1.5" stroke="${accent}" stroke-width="2" />`,
        `<rect x="${Math.round(x + 12)}" y="${Math.round(y + 24)}" width="8" height="8" rx="1.5" stroke="${accent}" stroke-width="2" />`,
        `<rect x="${Math.round(x + 24)}" y="${Math.round(y + 24)}" width="8" height="8" rx="1.5" fill="${accent}" />`,
      ].join('');
    case 'spark-diamond':
      return `<path d="M ${cx} ${cy - 11} L ${cx + 4} ${cy - 4} L ${cx + 11} ${cy} L ${cx + 4} ${cy + 4} L ${cx} ${cy + 11} L ${cx - 4} ${cy + 4} L ${cx - 11} ${cy} L ${cx - 4} ${cy - 4} Z" fill="${accent}" />`;
    case 'rings':
    default:
      return [
        `<circle cx="${cx}" cy="${cy}" r="10" stroke="${accent}" stroke-width="2.2" />`,
        `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${accent}" />`,
      ].join('');
  }
}

function renderPhoneFrameSvg(
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  palette: PaletteTokens,
  fg: string,
  headingFont: string,
  label?: string
): string {
  const parts: string[] = [];
  parts.push(
    `<rect id="Device Bezel" x="${Math.round(dx)}" y="${Math.round(dy)}" width="${Math.round(dw)}" height="${Math.round(dh)}" rx="30" fill="${palette.background}" stroke="${fg}" stroke-width="5" />`
  );
  parts.push(
    `<rect id="Device Notch" x="${Math.round(dx + dw * 0.34)}" y="${Math.round(dy + 12)}" width="${Math.round(dw * 0.32)}" height="8" rx="4" fill="${palette.border}" />`
  );
  parts.push(
    `<rect id="Hero Widget" x="${Math.round(dx + 20)}" y="${Math.round(dy + 36)}" width="${Math.round(dw - 40)}" height="${Math.round(dh * 0.34)}" rx="12" fill="${palette.accentSoft}" />`
  );
  parts.push(
    `<rect id="Content Card" x="${Math.round(dx + 20)}" y="${Math.round(dy + 36 + dh * 0.4)}" width="${Math.round(dw - 40)}" height="${Math.round(dh * 0.18)}" rx="10" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.5" />`
  );
  parts.push(
    `<rect id="Primary Action" x="${Math.round(dx + 20)}" y="${Math.round(dy + 36 + dh * 0.64)}" width="${Math.round((dw - 40) * 0.68)}" height="${Math.round(dh * 0.13)}" rx="10" fill="${palette.accent}" />`
  );
  if (label) {
    parts.push(
      baseSvgTextBlock({
        id: 'Device Label',
        x: dx + 30,
        y: dy + 50,
        text: label,
        fontFamily: headingFont,
        fontSize: Math.max(15, Math.min(20, Math.round(dw * 0.068))),
        fontWeight: 600,
        fill: palette.textOnAccentSoft,
        maxWidth: dw - 60,
        maxLines: 2,
      })
    );
  }
  return parts.join('');
}

function renderElementSvg(rawEl: LayoutElement, slide: GeneratedSlide, orderIdx: number): string {
  if (rawEl.hidden) return '';
  const { palette, surfaceStyle } = slide.dna;
  const specimenActive = slide.specimenMode !== false;
  const el: LayoutElement = {
    ...rawEl,
    content: resolveElementDisplayContent(rawEl, palette, specimenActive),
  };
  const headingFont = el.headingFontOverride || slide.dna.headingFont;
  const bodyFont = el.bodyFontOverride || slide.dna.bodyFont;
  const cornerRadius =
    el.cornerRadiusOverride !== undefined ? el.cornerRadiusOverride : slide.dna.cornerRadius;
  const fScale = el.fontScale ?? 1;
  const weightMap =
    el.fontWeightOverride === 'bold'
      ? 700
      : el.fontWeightOverride === 'medium'
      ? 500
      : el.fontWeightOverride === 'normal'
      ? 400
      : undefined;

  const svgTextBlock = (opts: Parameters<typeof baseSvgTextBlock>[0]) => {
    const isHexTag = opts.text.trim().startsWith('#') && opts.text.trim().length <= 9;
    const formattedText = isHexTag
      ? opts.text.toUpperCase()
      : el.textTransform && el.textTransform !== 'none'
      ? applyTextCase(opts.text, el.textTransform)
      : opts.text;
    const scaledSize = Math.max(11, Math.round(opts.fontSize * fScale));
    return baseSvgTextBlock({
      ...opts,
      text: formattedText,
      uppercase: isHexTag ? true : el.textTransform ? false : opts.uppercase,
      fontFamily: isHexTag ? 'IBM Plex Mono' : opts.fontFamily,
      fontSize: scaledSize,
      fontWeight: weightMap ?? opts.fontWeight,
      fontStyle: el.fontStyleOverride ?? opts.fontStyle,
      textDecoration: el.textDecorationOverride ?? opts.textDecoration,
      letterSpacing:
        el.letterSpacingOverride !== undefined
          ? Number((el.letterSpacingOverride * scaledSize).toFixed(2))
          : opts.letterSpacing,
      lineHeight: el.lineHeightOverride ?? opts.lineHeight,
    });
  };
  const customResolved = el.customBgHex ? getContrastColorsForHex(el.customBgHex) : null;
  const resolved = resolveColors(el.fillType, palette, el.inkTone);
  const bg = customResolved ? customResolved.bg : resolved.bg;
  const fg = el.textColorOverride || (customResolved ? customResolved.text : resolved.fg);
  const muted = el.textColorOverride || (customResolved ? customResolved.muted : resolved.muted);
  const border = resolved.border;
  const r = Math.min(cornerRadius, Math.round(Math.min(el.w, el.h) / 4));
  const pad = el.w < 300 || el.h < 180 ? 22 : 34;
  const offX = el.textOffsetX || 0;
  const offY = el.textOffsetY || 0;
  const ix = el.x + pad + offX;
  const iy = el.y + pad + offY;
  const iw = Math.max(40, el.w - pad * 2);
  const ih = Math.max(40, el.h - pad * 2);
  const c = el.content;
  const layerLabel = `${String(orderIdx + 1).padStart(2, '0')} · ${el.layerName || el.hierarchyTag || el.role}`;
  const fxFilterId = `fx_${cleanLayerName(el.id).replace(/[^a-zA-Z0-9]/g, '')}_${orderIdx}`;
  const fxSvg = buildSvgFilterForEffects(fxFilterId, el.effects);

  const parts: string[] = [];
  if (fxSvg.defs) parts.push(fxSvg.defs);
  parts.push(`<g id="${cleanLayerName(layerLabel)}"${fxSvg.filterAttr}${fxSvg.opacityAttr}>`);

  // Container surface rect (Gradient or Solid) — skipped for color-palette so no ghost parent box renders behind swatches
  const customStroke = el.effects?.stroke?.enabled && el.effects.stroke.width > 0 ? el.effects.stroke : null;
  const dashAttr =
    customStroke?.style === 'dashed'
      ? ` stroke-dasharray="10 6"`
      : customStroke?.style === 'dotted'
      ? ` stroke-dasharray="3 5"`
      : '';
  const strokeAttr = customStroke
    ? ` stroke="${hexToRgba(customStroke.color, customStroke.opacity)}" stroke-width="${customStroke.width}"${dashAttr}`
    : surfaceStyle === 'outlined' && border !== 'none'
    ? ` stroke="${border}" stroke-width="1.5"`
    : '';
  if (el.boxMode !== 'color-palette') {
    if (el.gradient && el.gradient.stops && el.gradient.stops.length >= 2) {
      const gradId = `grad_${cleanLayerName(el.id).replace(/[^a-zA-Z0-9]/g, '')}_${orderIdx}`;
      parts.push(
        buildSvgGradientMarkup(el.gradient, gradId, el.x, el.y, el.w, el.h, r, strokeAttr)
      );
    } else if (bg !== 'none') {
      parts.push(
        `<rect id="Surface" x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" fill="${bg}"${strokeAttr} />`
      );
    } else if (customStroke) {
      parts.push(
        `<rect id="Stroke Frame" x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" fill="none"${strokeAttr} />`
      );
    }
  }

  // Free-Insert Vector Icon Sticker
  if (el.role === 'free-icon') {
    const iconColor = el.textColorOverride || (customResolved ? customResolved.text : palette.accent);
    const cropBox = getCroppedBoxRect(el.x, el.y, el.w, el.h, el.crop);
    const padIcon = bg !== 'none' ? Math.round(Math.min(cropBox.w, cropBox.h) * 0.16) : 4;
    const iconSvg = buildFreeIconSvg(c.freeIconId, iconColor).replace(
      /<svg\b/i,
      `<svg x="${Math.round(cropBox.x + padIcon)}" y="${Math.round(cropBox.y + padIcon)}" width="${Math.max(16, Math.round(cropBox.w - padIcon * 2))}" height="${Math.max(16, Math.round(cropBox.h - padIcon * 2))}"`
    );
    if (hasActiveCrop(el.crop)) {
      const clipId = `clip-icon-${cleanLayerName(el.id).replace(/[^a-zA-Z0-9_-]/g, '')}-${orderIdx}`;
      parts.push(
        `<defs><clipPath id="${clipId}"><rect x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" /></clipPath></defs>`
      );
      parts.push(`<g id="Vector Icon" clip-path="url(#${clipId})">${iconSvg}</g>`);
    } else {
      parts.push(`<g id="Vector Icon">${iconSvg}</g>`);
    }
    parts.push('</g>');
    return parts.join('');
  }

  // User-Uploaded Custom SVG Vector (recolored when <= 5 colors; original preserved when 6+)
  if (el.role === 'custom-svg' && c.customSvgVector) {
    const cropBox = getCroppedBoxRect(el.x, el.y, el.w, el.h, el.crop);
    const padVec = bg !== 'none' ? Math.round(Math.min(cropBox.w, cropBox.h) * 0.1) : 2;
    const uniquePrefix = `csv_${cleanLayerName(el.id).replace(/[^a-zA-Z0-9]/g, '')}_${orderIdx}`;
    const embeddedSvg = prepareCustomSvgForEmbeddedFigma(
      c.customSvgVector,
      cropBox.x + padVec,
      cropBox.y + padVec,
      Math.max(16, cropBox.w - padVec * 2),
      Math.max(16, cropBox.h - padVec * 2),
      uniquePrefix
    );
    if (hasActiveCrop(el.crop)) {
      const clipId = `clip-svg-${cleanLayerName(el.id).replace(/[^a-zA-Z0-9_-]/g, '')}-${orderIdx}`;
      parts.push(
        `<defs><clipPath id="${clipId}"><rect x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" /></clipPath></defs>`
      );
      parts.push(
        `<g id="${cleanLayerName(c.customSvgVector.name || 'Custom SVG Vector')}" clip-path="url(#${clipId})">${embeddedSvg}</g>`
      );
    } else {
      parts.push(`<g id="${cleanLayerName(c.customSvgVector.name || 'Custom SVG Vector')}">${embeddedSvg}</g>`);
    }
    parts.push('</g>');
    return parts.join('');
  }

  // Universal Photo Frame Mode (Editorial / Bento box converted to Photo Frame)
  if (el.boxMode === 'photo-frame') {
    const isPortraitCutout = c.mediaStyle === 'portrait-cutout';
    if (c.customImageDataUrl) {
      const clipId = `clip-photo-${cleanLayerName(el.id).replace(/[^a-zA-Z0-9_-]/g, '')}-${orderIdx}`;
      const cropBox = getCroppedBoxRect(el.x, el.y, el.w, el.h, el.crop);
      const preserve =
        isPortraitCutout && !el.photoFit
          ? 'xMidYMax meet'
          : el.photoFit === 'contain'
          ? 'xMidYMid meet'
          : 'xMidYMid slice';
      parts.push(
        `<defs><clipPath id="${clipId}"><rect x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" /></clipPath></defs>`
      );
      parts.push(
        `<image id="Photo Frame Image" x="${Math.round(cropBox.x)}" y="${Math.round(cropBox.y)}" width="${Math.round(cropBox.w)}" height="${Math.round(cropBox.h)}" href="${c.customImageDataUrl}" preserveAspectRatio="${preserve}" clip-path="url(#${clipId})" />`
      );
      parts.push('</g>');
      return parts.join('');
    }
    if (!isPortraitCutout) {
      if (bg === 'none') {
        parts.push(
          `<rect id="Photo Frame Surface" x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" fill="${palette.surfaceAlt}" />`
        );
      }
      parts.push(
        `<rect id="Photo Frame Guide" x="${Math.round(el.x + 14)}" y="${Math.round(el.y + 14)}" width="${Math.max(20, Math.round(el.w - 28))}" height="${Math.max(20, Math.round(el.h - 28))}" rx="${Math.max(4, r - 4)}" fill="none" stroke="${palette.border}" stroke-width="2" stroke-dasharray="8 8" />`
      );
      parts.push(
        svgTextBlock({
          id: 'Photo Frame Label',
          x: Math.round(el.x + el.w / 2),
          y: Math.round(el.y + el.h / 2 - 12),
          text: 'Drop Photo Here',
          fontFamily: headingFont,
          fontSize: 20,
          fontWeight: 600,
          fill: muted,
          maxWidth: Math.max(80, el.w - 48),
          maxLines: 1,
          anchor: 'middle',
        })
      );
      parts.push('</g>');
      return parts.join('');
    }
  }

  // Brand Guideline Color Palette Swatch Mode (Independent single swatch OR legacy multi-swatch)
  if (el.boxMode === 'color-palette') {
    const cfg = el.paletteBox || createDefaultPaletteBoxConfig(palette);
    const cleanIdBase = cleanLayerName(el.id).replace(/[^a-zA-Z0-9_-]/g, '');

    if ((cfg.colors?.length || 0) === 1) {
      const meta = getPaletteSwatchMeta(cfg.colors[0] || palette.accent);
      const labelPos = cfg.labelPosition || 'bottom-center';
      const isBelow = labelPos === 'below';
      const isSplitBar = labelPos === 'split-bar';
      const hasGrad = Boolean(el.gradient && el.gradient.stops && el.gradient.stops.length >= 2);
      const effectiveR = el.cornerRadiusOverride !== undefined ? el.cornerRadiusOverride : r;

      const labelBandH = isBelow
        ? Math.max(46, Math.min(104, Math.round(el.h * 0.3)))
        : 0;
      const shapeH = Math.max(28, el.h - labelBandH);
      const swRx = Math.min(effectiveR, Math.round(Math.min(el.w, shapeH) / 2));

      parts.push(`<g id="Color Swatch ${meta.hexNoHash}">`);
      if (hasGrad && el.gradient) {
        const gradId = `swgrad_${cleanIdBase}_${orderIdx}`;
        parts.push(
          buildSvgGradientMarkup(el.gradient, gradId, el.x, el.y, el.w, shapeH, swRx, '')
        );
      } else {
        parts.push(
          `<rect id="Swatch Fill" x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(shapeH)}" rx="${swRx}" fill="${meta.hex}" />`
        );
      }

      const entries: { label: string; value: string }[] = [];
      if (cfg.showHex !== false) entries.push({ label: 'HEX', value: meta.hexNoHash });
      if (cfg.showRgb) entries.push({ label: 'RGB', value: meta.rgb });
      if (cfg.showCmyk) entries.push({ label: 'CMYK', value: meta.cmyk });

      const hasText = Boolean(cfg.swatchName) || entries.length > 0;
      if (hasText) {
        const padX = Math.max(10, Math.min(20, Math.round(el.w * 0.08)));
        const maxLabelW = Math.max(36, el.w - padX * 2);
        const compact = el.w < 170 || shapeH < 130;

        if (isSplitBar) {
          const barH = Math.max(48, Math.min(92, Math.round(shapeH * 0.32)));
          const barY = el.y + shapeH - barH;
          const clipId = `clip-sw-${cleanIdBase}-${orderIdx}`;
          parts.push(
            `<defs><clipPath id="${clipId}"><rect x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(shapeH)}" rx="${swRx}" /></clipPath></defs>`
          );
          parts.push(
            `<g id="Swatch Label Bar" clip-path="url(#${clipId})">` +
              `<rect x="${Math.round(el.x)}" y="${Math.round(barY)}" width="${Math.round(el.w)}" height="${Math.round(barH)}" fill="#FFFFFF" fill-opacity="0.94" />`
          );
          let cursorY = barY + 10;
          if (cfg.swatchName) {
            parts.push(
              baseSvgTextBlock({
                id: 'Swatch Name',
                x: el.x + padX,
                y: cursorY,
                text: cfg.swatchName,
                fontFamily: headingFont,
                fontSize: compact ? 12 : 14,
                fontWeight: 700,
                fill: '#111827',
                maxWidth: maxLabelW,
                maxLines: 1,
                anchor: 'start',
              })
            );
            cursorY += compact ? 18 : 22;
          }
          if (entries.length > 0) {
            const inlineStr = entries.map((e) => `${e.label} ${e.value}`).join('  ·  ');
            parts.push(
              baseSvgTextBlock({
                id: 'Swatch Codes',
                x: el.x + padX,
                y: cursorY,
                text: inlineStr,
                fontFamily: 'IBM Plex Mono',
                fontSize: compact ? 10 : 12,
                fontWeight: 600,
                fill: '#4B5563',
                maxWidth: maxLabelW,
                maxLines: 2,
                anchor: 'start',
              })
            );
          }
          parts.push('</g>');
        } else if (isBelow) {
          let cursorY = el.y + shapeH + 10;
          if (cfg.swatchName) {
            parts.push(
              baseSvgTextBlock({
                id: 'Swatch Name',
                x: el.x + el.w / 2,
                y: cursorY,
                text: cfg.swatchName,
                fontFamily: headingFont,
                fontSize: compact ? 12 : 14,
                fontWeight: 700,
                fill: fg,
                maxWidth: maxLabelW,
                maxLines: 1,
                anchor: 'middle',
              })
            );
            cursorY += compact ? 18 : 22;
          }
          if (entries.length > 0) {
            const inlineStr = entries.map((e) => `${e.label} ${e.value}`).join(' · ');
            parts.push(
              baseSvgTextBlock({
                id: 'Swatch Codes',
                x: el.x + el.w / 2,
                y: cursorY,
                text: inlineStr,
                fontFamily: 'IBM Plex Mono',
                fontSize: compact ? 10 : 12,
                fontWeight: 600,
                fill: muted,
                maxWidth: maxLabelW,
                maxLines: 2,
                anchor: 'middle',
              })
            );
          }
        } else {
          const anchor =
            labelPos === 'bottom-center'
              ? 'middle'
              : labelPos === 'top-right'
              ? 'end'
              : 'start';
          const tx =
            anchor === 'middle'
              ? el.x + el.w / 2
              : anchor === 'end'
              ? el.x + el.w - padX
              : el.x + padX;
          const isShortRow = shapeH < 96 && el.w > shapeH * 2.2;

          if (isShortRow) {
            const inlineParts = [
              ...(cfg.swatchName ? [cfg.swatchName] : []),
              ...entries.map((e) => `${e.label} ${e.value}`),
            ];
            parts.push(
              baseSvgTextBlock({
                id: 'Swatch Row Codes',
                x: tx,
                y: el.y + Math.max(8, shapeH / 2 - 9),
                text: inlineParts.join('   ·   '),
                fontFamily: 'IBM Plex Mono',
                fontSize: Math.max(11, Math.min(15, Math.round(shapeH * 0.24))),
                fontWeight: 600,
                fill: meta.inkColor,
                maxWidth: maxLabelW,
                maxLines: 1,
                anchor,
              })
            );
          } else {
            const lblSize = compact ? 9 : 11;
            const valSize = compact ? 12 : 15;
            const stepH = compact ? 30 : 42;
            const nameH = cfg.swatchName ? (compact ? 22 : 28) : 0;
            const blockH = nameH + entries.length * stepH;
            const isTop = labelPos === 'top-left' || labelPos === 'top-right';
            let ly = isTop
              ? el.y + Math.max(12, padX)
              : Math.max(el.y + 12, el.y + shapeH - blockH - 14);

            if (cfg.swatchName) {
              parts.push(
                baseSvgTextBlock({
                  id: 'Swatch Name',
                  x: tx,
                  y: ly,
                  text: cfg.swatchName,
                  fontFamily: headingFont,
                  fontSize: compact ? 13 : 16,
                  fontWeight: 700,
                  fill: meta.inkColor,
                  maxWidth: maxLabelW,
                  maxLines: 1,
                  anchor,
                })
              );
              ly += nameH;
            }
            entries.forEach((entry, lIdx) => {
              parts.push(
                baseSvgTextBlock({
                  id: `Swatch ${entry.label} Label`,
                  x: tx,
                  y: ly,
                  text: entry.label,
                  fontFamily: bodyFont,
                  fontSize: lblSize,
                  fontWeight: 700,
                  fill: meta.mutedInkColor,
                  maxWidth: maxLabelW,
                  maxLines: 1,
                  anchor,
                  letterSpacing: 0.8,
                })
              );
              parts.push(
                baseSvgTextBlock({
                  id: `Swatch ${entry.label} Value ${lIdx}`,
                  x: tx,
                  y: ly + lblSize + 3,
                  text: entry.value,
                  fontFamily: 'IBM Plex Mono',
                  fontSize: valSize,
                  fontWeight: 700,
                  fill: meta.inkColor,
                  maxWidth: maxLabelW,
                  maxLines: 1,
                  anchor,
                })
              );
              ly += stepH;
            });
          }
        }
      }

      parts.push('</g>');
      parts.push('</g>');
      return parts.join('');
    }

    const rects = computePaletteSwatchRects(cfg, el.x, el.y, el.w, el.h);
    parts.push(`<g id="Color Palette Swatches">`);
    rects.forEach((sw, sIdx) => {
      const m = sw.meta;
      const ink = sw.isCircle ? fg : m.inkColor;
      const mutedInk = sw.isCircle ? muted : m.mutedInkColor;
      parts.push(`<g id="Swatch ${sIdx + 1} ${m.hex}">`);
      if (sw.isCircle) {
        parts.push(
          `<circle cx="${Math.round(sw.x + sw.w / 2)}" cy="${Math.round(sw.y + sw.h / 2)}" r="${Math.round(sw.w / 2)}" fill="${m.hex}" />`
        );
      } else {
        parts.push(
          `<rect x="${Math.round(sw.x)}" y="${Math.round(sw.y)}" width="${Math.round(sw.w)}" height="${Math.round(sw.h)}" rx="${Math.round(sw.rx)}" fill="${m.hex}" />`
        );
      }

      const isRowStrip = cfg.layout === 'rows' || (cfg.layout === 'hero-accent' && sIdx > 0);
      const anchor = sw.labelAlign === 'center' ? 'middle' : 'start';
      const tx = sw.labelAlign === 'center' ? sw.labelX + sw.labelW / 2 : sw.labelX;

      if (isRowStrip) {
        const inlineParts: string[] = [];
        if (cfg.showHex !== false) inlineParts.push(`HEX ${m.hexNoHash}`);
        if (cfg.showRgb) inlineParts.push(`RGB ${m.rgb}`);
        if (cfg.showCmyk) inlineParts.push(`CMYK ${m.cmyk}`);
        if (inlineParts.length > 0) {
          parts.push(
            baseSvgTextBlock({
              id: `Swatch Codes ${sIdx + 1}`,
              x: tx,
              y: sw.y + Math.max(8, sw.h / 2 - 10),
              text: inlineParts.join('   ·   '),
              fontFamily: 'IBM Plex Mono',
              fontSize: Math.max(12, Math.min(16, Math.round(sw.h * 0.24))),
              fontWeight: 600,
              fill: ink,
              maxWidth: sw.labelW,
              maxLines: 1,
              anchor,
            })
          );
        }
      } else {
        const lines: { label: string; value: string }[] = [];
        if (cfg.showHex !== false) lines.push({ label: 'HEX', value: m.hexNoHash });
        if (cfg.showRgb) lines.push({ label: 'RGB', value: m.rgb });
        if (cfg.showCmyk) lines.push({ label: 'CMYK', value: m.cmyk });
        const compact = sw.w < 170 || sw.labelH < 120;
        const valSize = compact ? 13 : 16;
        const lblSize = compact ? 10 : 12;
        const stepH = compact ? 34 : 48;
        const blockH = lines.length * stepH;
        let ly = sw.isCircle
          ? sw.labelY
          : Math.max(sw.y + 12, sw.y + sw.h - blockH - 18);

        lines.forEach((entry, lIdx) => {
          parts.push(
            baseSvgTextBlock({
              id: `Swatch ${sIdx + 1} ${entry.label} Label`,
              x: tx,
              y: ly,
              text: entry.label,
              fontFamily: bodyFont,
              fontSize: lblSize,
              fontWeight: 700,
              fill: mutedInk,
              maxWidth: sw.labelW,
              maxLines: 1,
              anchor,
              letterSpacing: 0.8,
            })
          );
          parts.push(
            baseSvgTextBlock({
              id: `Swatch ${sIdx + 1} ${entry.label} Value ${lIdx}`,
              x: tx,
              y: ly + lblSize + 4,
              text: entry.value,
              fontFamily: 'IBM Plex Mono',
              fontSize: valSize,
              fontWeight: 700,
              fill: ink,
              maxWidth: sw.labelW,
              maxLines: 1,
              anchor,
            })
          );
          ly += stepH;
        });
      }
      parts.push('</g>');
    });
    parts.push('</g>');
    parts.push('</g>');
    return parts.join('');
  }

  // Connector Rail
  if (el.role === 'connector-rail') {
    const nodes = c.railNodes || [0.12, 0.37, 0.63, 0.88];
    const active = c.railActiveIndex ?? nodes.length - 1;
    if (c.railOrientation === 'vertical') {
      const cx = Math.round(el.x + el.w / 2);
      parts.push(
        `<line id="Spine Line" x1="${cx}" y1="${Math.round(el.y + 12)}" x2="${cx}" y2="${Math.round(el.y + el.h - 12)}" stroke="${palette.border}" stroke-width="3" />`
      );
      nodes.forEach((n, idx) => {
        const ny = Math.round(el.y + n * el.h);
        parts.push(
          `<circle id="Node ${idx + 1}" cx="${cx}" cy="${ny}" r="${idx === active ? 10 : 7}" fill="${idx === active ? palette.accent : palette.surface}" stroke="${palette.accent}" stroke-width="3" />`
        );
      });
    } else {
      const cy = Math.round(el.y + el.h / 2);
      parts.push(
        `<line id="Spine Line" x1="${Math.round(el.x + 16)}" y1="${cy}" x2="${Math.round(el.x + el.w - 16)}" y2="${cy}" stroke="${palette.border}" stroke-width="3" />`
      );
      nodes.forEach((n, idx) => {
        const nx = Math.round(el.x + n * el.w);
        parts.push(
          `<circle id="Node ${idx + 1}" cx="${nx}" cy="${cy}" r="${idx === active ? 10 : 7}" fill="${idx === active ? palette.accent : palette.surface}" stroke="${palette.accent}" stroke-width="3" />`
        );
      });
    }
    parts.push('</g>');
    return parts.join('');
  }

  // Staircase Ascending KPIs
  if (el.role === 'staircase-kpi' && c.staircaseSteps && c.staircaseSteps.length > 0) {
    const steps = c.staircaseSteps;
    const gap = 20;
    const barW = (iw - gap * (steps.length - 1)) / steps.length;
    const maxBarH = ih - 24;
    steps.forEach((st, idx) => {
      const bh = Math.max(96, Math.round((st.heightPct / 100) * maxBarH));
      const bx = ix + idx * (barW + gap);
      const by = iy + ih - bh;
      const fill = st.highlighted ? palette.accent : palette.surfaceAlt;
      const txt = st.highlighted ? palette.textOnAccent : palette.textOnSurface;
      const strokeAttr = st.highlighted ? '' : ` stroke="${palette.border}" stroke-width="1.5"`;
      parts.push(`<g id="Staircase Step ${idx + 1}">`);
      parts.push(
        `<rect id="Step Bar" x="${Math.round(bx)}" y="${Math.round(by)}" width="${Math.round(barW)}" height="${bh}" rx="${Math.min(12, r)}" fill="${fill}"${strokeAttr} />`
      );
      parts.push(
        svgTextBlock({
          id: 'Step Value',
          x: bx + 20,
          y: by + 20,
          text: st.value,
          fontFamily: headingFont,
          fontSize: Math.min(44, Math.max(26, Math.round(barW * 0.165))),
          fontWeight: 700,
          fill: txt,
          maxWidth: barW - 36,
          maxLines: 1,
        })
      );
      parts.push(
        svgTextBlock({
          id: 'Step Label',
          x: bx + 20,
          y: by + bh - (st.sublabel ? 72 : 52),
          text: st.label,
          fontFamily: bodyFont,
          fontSize: 18,
          fontWeight: 600,
          fill: txt,
          maxWidth: barW - 36,
          maxLines: 2,
        })
      );
      if (st.sublabel) {
        parts.push(
          svgTextBlock({
            id: 'Step Sublabel',
            x: bx + 20,
            y: by + bh - 34,
            text: st.sublabel,
            fontFamily: bodyFont,
            fontSize: 14,
            fill: txt,
            opacity: 0.8,
            maxWidth: barW - 36,
            maxLines: 1,
          })
        );
      }
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Curved Growth Arc
  if (el.role === 'arc-curve' && c.arcMilestones && c.arcMilestones.length > 0) {
    const ms = c.arcMilestones;
    const x0 = ix + 24;
    const y0 = iy + ih - 56;
    const x1 = ix + iw - 32;
    const y1 = iy + 64;
    const qx = ix + iw * 0.52;
    const qy = iy + ih * 0.72;
    parts.push(
      `<path id="Growth Arc Curve" d="M ${Math.round(x0)} ${Math.round(y0)} Q ${Math.round(qx)} ${Math.round(qy)} ${Math.round(x1)} ${Math.round(y1)}" stroke="${palette.accent}" stroke-width="4" stroke-linecap="round" />`
    );
    ms.forEach((m, idx) => {
      const t = ms.length === 1 ? 0.5 : idx / (ms.length - 1);
      const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * qx + t * t * x1;
      const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * qy + t * t * y1;
      const isLast = idx === ms.length - 1;
      const lx = Math.min(ix + iw - 210, Math.max(ix, px - 24));
      const ly = Math.max(iy, py - 74);
      parts.push(`<g id="Arc Milestone ${idx + 1}">`);
      parts.push(
        `<circle id="Node" cx="${Math.round(px)}" cy="${Math.round(py)}" r="${isLast ? 13 : 9}" fill="${isLast ? palette.accent : palette.surface}" stroke="${palette.accent}" stroke-width="3.5" />`
      );
      parts.push(
        svgTextBlock({
          id: 'Milestone Title',
          x: lx,
          y: ly,
          text: `${m.index} · ${m.label}`,
          fontFamily: headingFont,
          fontSize: 19,
          fontWeight: 700,
          fill: fg,
          maxWidth: 220,
          maxLines: 1,
        })
      );
      if (m.detail) {
        parts.push(
          svgTextBlock({
            id: 'Milestone Detail',
            x: lx,
            y: ly + 26,
            text: m.detail,
            fontFamily: bodyFont,
            fontSize: 14,
            fill: muted,
            maxWidth: 220,
            maxLines: 2,
          })
        );
      }
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Device Mockup (phone, dual-phone, laptop)
  if (el.role === 'device-mockup') {
    if (c.deviceVariant === 'dual-phone') {
      const dw = Math.min(iw * 0.42, 240);
      const dh = Math.min(ih * 0.78, 460);
      const cx = el.x + el.w / 2;
      const cy = el.y + el.h / 2;
      parts.push(`<g id="Secondary Phone">`);
      parts.push(
        renderPhoneFrameSvg(cx - dw + 10, cy - dh / 2 + 22, dw, dh, palette, fg, headingFont)
      );
      parts.push('</g>');
      parts.push(`<g id="Primary Phone">`);
      parts.push(
        renderPhoneFrameSvg(
          cx - 12,
          cy - dh / 2 - 14,
          dw,
          dh,
          palette,
          fg,
          headingFont,
          c.mediaLabel
        )
      );
      parts.push('</g>');
    } else if (c.deviceVariant === 'laptop') {
      const dw = Math.min(iw * 0.86, 620);
      const dh = Math.min(ih * 0.66, 380);
      const dx = el.x + (el.w - dw) / 2;
      const dy = el.y + (el.h - dh) / 2 - 8;
      parts.push(
        `<rect id="Laptop Screen" x="${Math.round(dx)}" y="${Math.round(dy)}" width="${Math.round(dw)}" height="${Math.round(dh)}" rx="16" fill="${palette.background}" stroke="${fg}" stroke-width="5" />`
      );
      parts.push(
        `<rect id="Laptop Base" x="${Math.round(dx - 28)}" y="${Math.round(dy + dh + 6)}" width="${Math.round(dw + 56)}" height="14" rx="7" fill="${fg}" />`
      );
      parts.push(
        `<rect id="Screen Hero" x="${Math.round(dx + 24)}" y="${Math.round(dy + 30)}" width="${Math.round(dw - 48)}" height="${Math.round(dh * 0.44)}" rx="10" fill="${palette.accentSoft}" />`
      );
      parts.push(
        `<rect id="Screen Card L" x="${Math.round(dx + 24)}" y="${Math.round(dy + 30 + dh * 0.52)}" width="${Math.round((dw - 64) * 0.5)}" height="${Math.round(dh * 0.3)}" rx="8" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.5" />`
      );
      parts.push(
        `<rect id="Screen Card R" x="${Math.round(dx + 40 + (dw - 64) * 0.5)}" y="${Math.round(dy + 30 + dh * 0.52)}" width="${Math.round((dw - 64) * 0.5)}" height="${Math.round(dh * 0.3)}" rx="8" fill="${palette.accent}" />`
      );
      if (c.mediaLabel) {
        parts.push(
          svgTextBlock({
            id: 'Screen Label',
            x: dx + 38,
            y: dy + 46,
            text: c.mediaLabel,
            fontFamily: headingFont,
            fontSize: 20,
            fontWeight: 600,
            fill: palette.textOnAccentSoft,
            maxWidth: dw - 76,
            maxLines: 2,
          })
        );
      }
    } else {
      const dw = Math.min(iw * 0.54, 300);
      const dh = Math.min(ih * 0.84, 540);
      const dx = el.x + (el.w - dw) / 2;
      const dy = el.y + (el.h - dh) / 2;
      parts.push(renderPhoneFrameSvg(dx, dy, dw, dh, palette, fg, headingFont, c.mediaLabel));
    }
    parts.push('</g>');
    return parts.join('');
  }

  // Progress / Gauge Metric
  if (el.role === 'chart-progress') {
    const val = Math.min(100, Math.max(8, c.progressValue ?? 78));
    let y = iy;
    if (c.eyebrow) {
      parts.push(
        svgTextBlock({
          id: 'Eyebrow',
          x: ix,
          y,
          text: c.eyebrow,
          fontFamily: bodyFont,
          fontSize: 13,
          fontWeight: 700,
          fill: palette.accent,
          maxWidth: iw,
          maxLines: 1,
          letterSpacing: 1.4,
          uppercase: true,
        })
      );
      y += 28;
    }
    parts.push(
      svgTextBlock({
        id: 'Progress Value',
        x: ix,
        y,
        text: `${val}%`,
        fontFamily: headingFont,
        fontSize: 56,
        fontWeight: 800,
        fill: fg,
        maxWidth: iw,
        maxLines: 1,
      })
    );
    y += 72;
    if (c.progressLabel || c.title) {
      parts.push(
        svgTextBlock({
          id: 'Progress Label',
          x: ix,
          y,
          text: c.progressLabel || c.title || '',
          fontFamily: bodyFont,
          fontSize: 18,
          fontWeight: 500,
          fill: muted,
          maxWidth: iw,
          maxLines: 2,
        })
      );
    }
    const barY = el.y + el.h - pad - 18;
    parts.push(
      `<rect id="Progress Track" x="${Math.round(ix)}" y="${Math.round(barY)}" width="${Math.round(iw)}" height="14" rx="7" fill="${palette.surfaceAlt}" />`
    );
    parts.push(
      `<rect id="Progress Fill" x="${Math.round(ix)}" y="${Math.round(barY)}" width="${Math.round((iw * val) / 100)}" height="14" rx="7" fill="${palette.accent}" />`
    );
    parts.push('</g>');
    return parts.join('');
  }

  // Interactive Data Viz & Custom SVG Charts
  if (el.role === 'chart-bars' && ((c.bars && c.bars.length > 0) || c.customSvgChart?.rawSvg)) {
    const bars = c.bars || [];
    const chartKind = c.chartKind || 'bar';
    let cursorY = iy;
    if (c.title) {
      parts.push(
        svgTextBlock({
          id: 'Chart Title',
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

    const availH = Math.max(100, iy + ih - cursorY);

    if (chartKind === 'custom-svg' && c.customSvgChart?.rawSvg) {
      const boundSvg = bindDataToCustomSvg(c.customSvgChart, bars, palette, fg);
      const innerSvg = boundSvg
        .replace(/<\?xml[^>]*\?>/gi, '')
        .replace(/<svg\b/i, `<svg x="${Math.round(ix)}" y="${Math.round(cursorY)}" width="${Math.round(iw)}" height="${Math.round(availH)}"`);
      parts.push(`<g id="Custom SVG Chart">${innerSvg}</g>`);
      parts.push('</g>');
      return parts.join('');
    }

    if (chartKind !== 'custom-svg') {
      const nativeSvg = buildNativeChartSvg({
        kind: chartKind,
        bars,
        width: Math.round(iw),
        height: Math.round(availH),
        accent: palette.accent,
        accentSoft: palette.accentSoft,
        border: palette.border,
        textColor: fg,
        mutedColor: muted,
        fontFamily: bodyFont,
        isAccentFill: el.fillType === 'accent',
      }).replace(
        /<svg\b/i,
        `<svg x="${Math.round(ix)}" y="${Math.round(cursorY)}" width="${Math.round(iw)}" height="${Math.round(availH)}"`
      );
      parts.push(`<g id="Data Visualization">${nativeSvg}</g>`);
      parts.push('</g>');
      return parts.join('');
    }

    const barGap = 18;
    const barW = (iw - barGap * Math.max(0, bars.length - 1)) / Math.max(1, bars.length);
    const plotH = Math.max(80, iy + ih - cursorY - 38);
    bars.forEach((b, idx) => {
      const bh = Math.max(20, Math.round((Math.min(100, b.value) / 100) * plotH));
      const bx = ix + idx * (barW + barGap);
      const by = cursorY + plotH - bh;
      const isLast = idx === bars.length - 1;
      parts.push(`<g id="Bar ${idx + 1}">`);
      parts.push(
        `<rect id="Column" x="${Math.round(bx)}" y="${Math.round(by)}" width="${Math.round(barW)}" height="${bh}" rx="6" fill="${isLast ? palette.accent : palette.accentSoft}" />`
      );
      parts.push(
        svgTextBlock({
          id: 'Value',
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
          id: 'Label',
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
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Funnel Stages
  if (el.role === 'funnel-stage' && c.funnelStages && c.funnelStages.length > 0) {
    const rowH = Math.min(72, Math.floor((ih - 24) / c.funnelStages.length));
    c.funnelStages.forEach((st, idx) => {
      const rw = Math.round((st.pct / 100) * iw);
      const rx = ix + (iw - rw) / 2;
      const ry = iy + idx * (rowH + 12);
      const isFirst = idx === 0;
      parts.push(`<g id="Funnel Stage ${idx + 1}">`);
      parts.push(
        `<rect id="Stage Bar" x="${Math.round(rx)}" y="${Math.round(ry)}" width="${rw}" height="${rowH - 6}" rx="8" fill="${isFirst ? palette.accent : palette.accentSoft}" />`
      );
      parts.push(
        svgTextBlock({
          id: 'Stage Text',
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
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Agenda List
  if (el.role === 'list-agenda' && c.agendaItems && c.agendaItems.length > 0) {
    const rowH = Math.min(86, Math.floor(ih / c.agendaItems.length));
    c.agendaItems.forEach((item, idx) => {
      const ry = iy + idx * rowH;
      parts.push(`<g id="Chapter ${item.number}">`);
      if (idx > 0) {
        parts.push(
          `<line id="Divider" x1="${Math.round(ix)}" y1="${Math.round(ry - 8)}" x2="${Math.round(ix + iw)}" y2="${Math.round(ry - 8)}" stroke="${palette.border}" stroke-width="1.2" />`
        );
      }
      parts.push(
        svgTextBlock({
          id: 'Number',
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
          id: 'Title',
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
            id: 'Detail',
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
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Comparison Table (honors tableStyle: headerFill, striped, bordered)
  if (el.role === 'comparison-table' && c.tableHeaders && c.tableRows) {
    const cols = c.tableHeaders.length;
    const colW = iw / cols;
    const rowH = Math.min(68, Math.floor(ih / (c.tableRows.length + 1)));
    const tStyle = el.tableStyle || {
      headerVariant: 'tinted' as const,
      striped: true,
      bordered: true,
    };
    const hdrBg =
      tStyle.headerVariant === 'accent'
        ? palette.accent
        : tStyle.headerVariant === 'tinted'
        ? palette.accentSoft
        : 'none';
    const hdrFg =
      tStyle.headerVariant === 'accent'
        ? palette.textOnAccent
        : tStyle.headerVariant === 'tinted'
        ? palette.textOnAccentSoft
        : fg;
    if (hdrBg !== 'none') {
      parts.push(
        `<rect id="Table Header Surface" x="${Math.round(ix)}" y="${Math.round(iy)}" width="${Math.round(iw)}" height="${Math.round(rowH)}" rx="6" fill="${hdrBg}" />`
      );
    }
    c.tableHeaders.forEach((h, ci) => {
      parts.push(
        svgTextBlock({
          id: `Header ${ci + 1}`,
          x: ix + ci * colW + 12,
          y: iy + Math.max(8, Math.round(rowH / 2 - 11)),
          text: h,
          fontFamily: headingFont,
          fontSize: 18,
          fontWeight: 700,
          fill: tStyle.headerVariant === 'minimal' && ci === cols - 1 ? palette.accent : hdrFg,
          maxWidth: colW - 20,
          maxLines: 1,
        })
      );
    });
    c.tableRows.forEach((row, ri) => {
      const ry = iy + (ri + 1) * rowH;
      parts.push(`<g id="Row ${ri + 1}">`);
      if (tStyle.striped && ri % 2 === 1) {
        parts.push(
          `<rect id="Row Stripe" x="${Math.round(ix)}" y="${Math.round(ry)}" width="${Math.round(iw)}" height="${Math.round(rowH)}" fill="${palette.surfaceAlt}" fill-opacity="0.55" />`
        );
      }
      if (tStyle.bordered !== false) {
        parts.push(
          `<line id="Row Divider" x1="${Math.round(ix)}" y1="${Math.round(ry)}" x2="${Math.round(ix + iw)}" y2="${Math.round(ry)}" stroke="${palette.border}" stroke-width="1.2" />`
        );
      }
      parts.push(
        svgTextBlock({
          id: 'Criterion',
          x: ix + 12,
          y: ry + Math.max(10, Math.round(rowH / 2 - 10)),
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
            id: `Cell ${vi + 1}`,
            x: ix + (vi + 1) * colW + 12,
            y: ry + Math.max(10, Math.round(rowH / 2 - 10)),
            text: v,
            fontFamily: bodyFont,
            fontSize: 16,
            fill: muted,
            maxWidth: colW - 20,
            maxLines: 1,
          })
        );
      });
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Gantt Track
  if (el.role === 'gantt-track' && c.ganttRows) {
    const rowH = Math.min(74, Math.floor((ih - 36) / Math.max(1, c.ganttRows.length)));
    c.ganttRows.forEach((row, idx) => {
      const ry = iy + 24 + idx * rowH;
      parts.push(`<g id="Gantt Track ${idx + 1}">`);
      parts.push(
        svgTextBlock({
          id: 'Track Label',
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
        `<rect id="Track Background" x="${Math.round(trackX)}" y="${Math.round(ry + 12)}" width="${Math.round(trackW)}" height="24" rx="6" fill="${palette.surfaceAlt}" />`
      );
      parts.push(
        `<rect id="Duration Bar" x="${Math.round(bx)}" y="${Math.round(ry + 12)}" width="${Math.round(bw)}" height="24" rx="6" fill="${row.highlighted ? palette.accent : palette.accentSoft}" />`
      );
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Brand Swatches
  if (el.role === 'brand-swatches' && c.swatches) {
    const swW = (iw - (c.swatches.length - 1) * 16) / c.swatches.length;
    c.swatches.forEach((sw, idx) => {
      const sx = ix + idx * (swW + 16);
      parts.push(`<g id="Swatch ${sw.label}">`);
      parts.push(
        `<rect id="Color Chip" x="${Math.round(sx)}" y="${Math.round(iy)}" width="${Math.round(swW)}" height="${Math.round(ih * 0.62)}" rx="8" fill="${sw.hex}" stroke="${palette.border}" stroke-width="1" />`
      );
      parts.push(
        svgTextBlock({
          id: 'Hex Code',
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
      parts.push('</g>');
    });
    parts.push('</g>');
    return parts.join('');
  }

  // Brand Logo Block
  if (el.role === 'brand-logo') {
    parts.push(
      svgTextBlock({
        id: 'Brand Eyebrow',
        x: ix,
        y: iy,
        text: c.eyebrow || 'PRIMARY WORDMARK',
        fontFamily: bodyFont,
        fontSize: 13,
        fontWeight: 700,
        fill: el.fillType === 'accent' ? palette.textOnAccent : palette.accent,
        maxWidth: iw,
        maxLines: 1,
        letterSpacing: 1.5,
        uppercase: true,
      })
    );
    parts.push(
      svgTextBlock({
        id: 'Brand Wordmark',
        x: ix,
        y: iy + ih * 0.34,
        text: c.brandName || c.title || 'MODULA',
        fontFamily: headingFont,
        fontSize: Math.min(72, Math.max(42, Math.round(el.w * 0.085))),
        fontWeight: 800,
        fill: fg,
        maxWidth: iw,
        maxLines: 1,
      })
    );
    parts.push('</g>');
    return parts.join('');
  }

  // Brand Typography Specimen
  if (el.role === 'brand-type') {
    parts.push(
      svgTextBlock({
        id: 'Type Eyebrow',
        x: ix,
        y: iy,
        text: c.eyebrow || 'TYPOGRAPHY SPECIMEN',
        fontFamily: bodyFont,
        fontSize: 13,
        fontWeight: 700,
        fill: palette.accent,
        maxWidth: iw,
        maxLines: 1,
        letterSpacing: 1.4,
        uppercase: true,
      })
    );
    parts.push(
      svgTextBlock({
        id: 'Aa Specimen',
        x: ix,
        y: iy + 36,
        text: 'Aa Bb Cc',
        fontFamily: headingFont,
        fontSize: 64,
        fontWeight: 700,
        fill: fg,
        maxWidth: iw,
        maxLines: 1,
      })
    );
    parts.push(
      svgTextBlock({
        id: 'Font Pairing',
        x: ix,
        y: iy + 124,
        text: `Display: ${headingFont} · Body: ${bodyFont}`,
        fontFamily: bodyFont,
        fontSize: 17,
        fill: muted,
        maxWidth: iw,
        maxLines: 2,
      })
    );
    parts.push('</g>');
    return parts.join('');
  }

  // Brand Grid Specimen
  if (el.role === 'brand-grid') {
    parts.push(
      svgTextBlock({
        id: 'Grid Eyebrow',
        x: ix,
        y: iy,
        text: c.eyebrow || '12-COLUMN GRID SPEC',
        fontFamily: bodyFont,
        fontSize: 13,
        fontWeight: 700,
        fill: palette.accent,
        maxWidth: iw,
        maxLines: 1,
        letterSpacing: 1.4,
        uppercase: true,
      })
    );
    const colGap = 10;
    const colW = (iw - colGap * 11) / 12;
    for (let i = 0; i < 12; i++) {
      parts.push(
        `<rect id="Grid Col ${i + 1}" x="${Math.round(ix + i * (colW + colGap))}" y="${Math.round(iy + 36)}" width="${Math.round(colW)}" height="${Math.max(40, Math.round(ih - 52))}" rx="3" fill="${palette.accentSoft}" />`
      );
    }
    parts.push('</g>');
    return parts.join('');
  }

  // Standard Editorial / Metric / Media / Quote / Text cards
  let y = iy;

  if (el.role === 'icon-feature-card') {
    parts.push(`<g id="Icon Badge">`);
    parts.push(
      `<rect id="Icon Box" x="${Math.round(ix)}" y="${Math.round(y)}" width="44" height="44" rx="10" fill="${palette.accentSoft}" />`
    );
    parts.push(renderGeometricIconSvg(c.iconKind, ix, y, palette.accent));
    parts.push('</g>');
    y += 62;
  }

  if (el.role === 'media-placeholder' || el.role === 'illustration-frame') {
    if (c.customImageDataUrl) {
      const isPortraitCutout = c.mediaStyle === 'portrait-cutout';
      const cropBox = getCroppedBoxRect(el.x, el.y, el.w, el.h, el.crop);
      const clipId = `clip-media-${cleanLayerName(el.id).replace(/[^a-zA-Z0-9_-]/g, '')}-${orderIdx}`;
      const preserve =
        isPortraitCutout && !el.photoFit
          ? 'xMidYMax meet'
          : el.photoFit === 'contain'
          ? 'xMidYMid meet'
          : 'xMidYMid slice';
      parts.push(
        `<defs><clipPath id="${clipId}"><rect x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" /></clipPath></defs>`
      );
      parts.push(
        `<image id="Uploaded Visual" x="${Math.round(cropBox.x)}" y="${Math.round(cropBox.y)}" width="${Math.round(cropBox.w)}" height="${Math.round(cropBox.h)}" href="${c.customImageDataUrl}" preserveAspectRatio="${preserve}" clip-path="url(#${clipId})" />`
      );
      parts.push('</g>');
      return parts.join('');
    }
    if (c.mediaStyle === 'portrait-cutout') {
      const cx = Math.round(el.x + el.w * 0.51);
      const bottomY = Math.round(el.y + el.h);
      parts.push(`<g id="Portrait Cutout Guide">`);
      parts.push(
        `<ellipse id="Subject Aura" cx="${cx}" cy="${Math.round(el.y + el.h * 0.43)}" rx="${Math.round(el.w * 0.32)}" ry="${Math.round(el.h * 0.32)}" fill="${palette.surfaceAlt}" fill-opacity="0.48" />`
      );
      parts.push(
        `<path id="Shoulders Silhouette" d="M ${Math.round(el.x + el.w * 0.11)} ${bottomY} C ${Math.round(el.x + el.w * 0.13)} ${Math.round(el.y + el.h * 0.82)} ${Math.round(el.x + el.w * 0.23)} ${Math.round(el.y + el.h * 0.72)} ${Math.round(el.x + el.w * 0.37)} ${Math.round(el.y + el.h * 0.7)} L ${Math.round(el.x + el.w * 0.65)} ${Math.round(el.y + el.h * 0.7)} C ${Math.round(el.x + el.w * 0.79)} ${Math.round(el.y + el.h * 0.72)} ${Math.round(el.x + el.w * 0.89)} ${Math.round(el.y + el.h * 0.82)} ${Math.round(el.x + el.w * 0.91)} ${bottomY} Z" fill="${palette.accent}" fill-opacity="0.16" stroke="${palette.accent}" stroke-opacity="0.45" stroke-width="2.5" stroke-dasharray="10 10" />`
      );
      parts.push(
        `<ellipse id="Head Silhouette" cx="${cx}" cy="${Math.round(el.y + el.h * 0.4)}" rx="${Math.round(el.w * 0.18)}" ry="${Math.round(el.h * 0.23)}" fill="${palette.accent}" fill-opacity="0.14" stroke="${palette.accent}" stroke-opacity="0.45" stroke-width="2.5" stroke-dasharray="10 10" />`
      );
      parts.push('</g>');
      parts.push('</g>');
      return parts.join('');
    }
    if (c.primitives && c.primitives.length > 0) {
      const cropBox = getCroppedBoxRect(el.x, el.y, el.w, el.h, el.crop);
      const useClip = hasActiveCrop(el.crop);
      const clipId = `clip-ill-${cleanLayerName(el.id).replace(/[^a-zA-Z0-9_-]/g, '')}-${orderIdx}`;
      if (useClip) {
        parts.push(
          `<defs><clipPath id="${clipId}"><rect x="${Math.round(el.x)}" y="${Math.round(el.y)}" width="${Math.round(el.w)}" height="${Math.round(el.h)}" rx="${r}" /></clipPath></defs>`
        );
      }
      parts.push(`<g id="Vector Composition"${useClip ? ` clip-path="url(#${clipId})"` : ''}>`);
      c.primitives.forEach((prim, idx) => {
        const px = Math.round(cropBox.x + prim.nx * cropBox.w);
        const py = Math.round(cropBox.y + prim.ny * cropBox.h);
        const pw = Math.round(prim.nw * cropBox.w);
        const ph = Math.round(prim.nh * cropBox.h);
        const color =
          prim.colorRole === 'accent'
            ? palette.accent
            : prim.colorRole === 'accentSoft'
            ? palette.accentSoft
            : prim.colorRole === 'text'
            ? fg
            : prim.colorRole === 'border'
            ? palette.border
            : palette.surface;
        if (prim.kind === 'circle') {
          const rad = Math.round(Math.min(pw, ph) / 2);
          parts.push(
            `<circle id="Shape ${idx + 1}" cx="${Math.round(px + pw / 2)}" cy="${Math.round(py + ph / 2)}" r="${rad}" fill="${color}" fill-opacity="${prim.opacity}" />`
          );
        } else if (prim.kind === 'line') {
          parts.push(
            `<line id="Line ${idx + 1}" x1="${px}" y1="${py}" x2="${px + pw}" y2="${py + ph}" stroke="${color}" stroke-opacity="${prim.opacity}" stroke-width="2" />`
          );
        } else {
          parts.push(
            `<rect id="Rect ${idx + 1}" x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${prim.kind === 'pill' ? Math.round(ph / 2) : 8}" fill="${color}" fill-opacity="${prim.opacity}" />`
          );
        }
      });
      parts.push('</g>');
    } else {
      parts.push(
        `<line id="Guide Diagonal" x1="${Math.round(el.x + 24)}" y1="${Math.round(el.y + 24)}" x2="${Math.round(el.x + el.w - 24)}" y2="${Math.round(el.y + el.h - 24)}" stroke="${palette.border}" stroke-width="1.5" stroke-dasharray="6 6" />`
      );
      parts.push(
        `<circle id="Focal Accent" cx="${Math.round(el.x + el.w * 0.66)}" cy="${Math.round(el.y + el.h * 0.42)}" r="${Math.round(Math.min(el.w, el.h) * 0.16)}" fill="${palette.accent}" fill-opacity="0.88" />`
      );
    }
    if (c.mediaLabel) {
      parts.push(
        svgTextBlock({
          id: 'Media Caption',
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
        id: 'Eyebrow',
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
    const mSize =
      el.role === 'divider-numeral' ? 112 : el.role === 'big-stat-mosaic' ? 76 : 64;
    parts.push(
      svgTextBlock({
        id: 'Metric Value',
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
        id: 'Metric Label',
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
    if (c.displayBand === 'ribbon' || c.displayBand === 'lead' || c.displayBand === 'minimal-tag') {
      const bandSize =
        c.displayBand === 'ribbon' ? 112 : c.displayBand === 'lead' ? 96 : 30;
      const bandWeight =
        c.displayBand === 'ribbon' ? 800 : 400;
      const bandX = c.displayBand === 'ribbon' ? el.x + 32 : el.x;
      const bandY =
        c.displayBand === 'ribbon'
          ? el.y + Math.round((el.h - bandSize) / 2)
          : c.displayBand === 'lead'
          ? el.y + Math.max(0, el.h - bandSize - 6)
          : el.y + Math.round((el.h - bandSize) / 2);
      parts.push(
        svgTextBlock({
          id: c.displayBand === 'ribbon' ? 'Ribbon Headline' : c.displayBand === 'lead' ? 'Lead Headline' : 'Editorial Tag',
          x: bandX,
          y: bandY,
          text: c.title,
          fontFamily: c.displayBand === 'minimal-tag' ? bodyFont : headingFont,
          fontSize: bandSize,
          fontWeight: bandWeight,
          fill: fg,
          maxWidth: c.displayBand === 'ribbon' ? Math.max(240, el.w - 64) : el.w,
          maxLines: 1,
          lineHeight: 1.04,
        })
      );
      parts.push('</g>');
      return parts.join('');
    }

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
        id: 'Heading',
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
        id: 'Subtitle',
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
        id: 'Body Copy',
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
    c.bullets.slice(0, 5).forEach((b, bIdx) => {
      if (y > el.y + el.h - 28) return;
      parts.push(
        svgTextBlock({
          id: `Bullet ${bIdx + 1}`,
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
        id: 'Attribution',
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
    parts.push(`<g id="Primary CTA">`);
    parts.push(
      `<rect id="CTA Button" x="${Math.round(ix)}" y="${Math.round(btnY)}" width="${Math.round(btnW)}" height="48" rx="${Math.min(10, r)}" fill="${btnBg}" />`
    );
    parts.push(
      svgTextBlock({
        id: 'CTA Label',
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
    parts.push('</g>');
  }

  parts.push('</g>');
  return parts.join('');
}

function renderPageNumberSvg(
  slide: GeneratedSlide,
  slideW: number,
  slideH: number,
  pageNumberText?: string | null
): string {
  if (!pageNumberText) return '';
  const pos = slide.pageNumber?.position || 'bottom-right';
  const marginX = 56;
  const marginY = 44;
  const isTop = pos.startsWith('top-');
  const isLeft = pos.endsWith('-left');
  const isCenter = pos.endsWith('-center');
  const x = isLeft ? marginX : isCenter ? Math.round(slideW / 2) : slideW - marginX;
  const y = isTop ? marginY : slideH - marginY;
  const anchor = isLeft ? 'start' : isCenter ? 'middle' : 'end';
  return `<text id="Page Number" x="${x}" y="${y}" text-anchor="${anchor}" font-family="'IBM Plex Mono', monospace" font-size="18" font-weight="600" fill="${slide.dna.palette.mutedOnBg}" opacity="0.82">${escXml(pageNumberText)}</text>`;
}

function renderSlideGroupInner(
  slide: GeneratedSlide,
  slideIndex: number,
  pageNumberText?: string | null
): string {
  const { width: slideW, height: slideH } = getSlideDimensions(slide.dimensions);
  const bg = slide.dna.palette.background;
  const children = [...slide.elements]
    .sort((a, b) => (a.zIndex ?? (a.freeform ? 8 : 1)) - (b.zIndex ?? (b.freeform ? 8 : 1)))
    .map((el, idx) => renderElementSvg(el, slide, idx))
    .join('');
  const resolvedPageNum =
    pageNumberText !== undefined
      ? pageNumberText
      : slide.pageNumber?.enabled
      ? `${slide.pageNumber.prefix || ''}${formatPageNumberValue(
          slide.pageNumber.restartAt ?? slideIndex + 1,
          slide.pageNumber.format
        )}`
      : null;
  const pageNumXml = renderPageNumberSvg(slide, slideW, slideH, resolvedPageNum);
  const frameName = `Slide ${String(slideIndex + 1).padStart(2, '0')} - ${slide.name}`;
  const bgMarkup =
    slide.dna.backgroundGradient &&
    slide.dna.backgroundGradient.stops &&
    slide.dna.backgroundGradient.stops.length >= 2
      ? buildSvgGradientMarkup(
          slide.dna.backgroundGradient,
          `slide_bg_grad_${slideIndex}`,
          0,
          0,
          slideW,
          slideH,
          0,
          ''
        )
      : `<rect id="Canvas Background" width="${slideW}" height="${slideH}" fill="${bg}" />`;
  return `<g id="${cleanLayerName(frameName)}">
    ${bgMarkup}
    ${children}
    ${pageNumXml}
  </g>`;
}

/**
 * Generates a single Figma-native editable SVG frame matching the slide's exact dimensions & direction.
 * Copying & pasting (Cmd/Ctrl+V) directly into Figma or Figma Slides produces editable vector & text layers.
 */
export function renderSlideToFigmaSvg(
  slide: GeneratedSlide,
  slideIndex = 0,
  pageNumberText?: string | null
): string {
  const { width: slideW, height: slideH } = getSlideDimensions(slide.dimensions);
  const dirAttr = slide.direction === 'rtl' ? ' direction="rtl"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${slideW}" height="${slideH}" viewBox="0 0 ${slideW} ${slideH}"${dirAttr} fill="none">
  ${renderSlideGroupInner(slide, slideIndex, pageNumberText)}
</svg>`;
}

/**
 * Generates a Multi-Slide Figma Artboard Sheet SVG containing every slide in the deck
 * spaced cleanly on a 2-column canvas (120px gutter) so one paste into Figma drops every editable slide.
 */
export function renderDeckToFigmaSvg(slides: GeneratedSlide[]): string {
  const deckPageNumbers = computeDeckPageNumbers(slides);
  if (slides.length <= 1) {
    const first = slides[0];
    return renderSlideToFigmaSvg(first, 0, first ? deckPageNumbers[first.id] : null);
  }
  const cols = slides.length <= 3 ? slides.length : 2;
  const rows = Math.ceil(slides.length / cols);
  const gap = 120;
  const maxW = Math.max(...slides.map((s) => getSlideDimensions(s.dimensions).width));
  const maxH = Math.max(...slides.map((s) => getSlideDimensions(s.dimensions).height));
  const totalW = cols * maxW + (cols - 1) * gap;
  const totalH = rows * maxH + (rows - 1) * gap;

  const frames = slides
    .map((slide, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const tx = col * (maxW + gap);
      const ty = row * (maxH + gap);
      return `<g transform="translate(${tx}, ${ty})">${renderSlideGroupInner(slide, idx, deckPageNumbers[slide.id])}</g>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" fill="none">
  ${frames}
</svg>`;
}

/**
 * Bulletproof clipboard writer with execCommand fallback so Copy SVG works reliably inside iframes.
 */
async function copyTextReliably(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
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

export function exportDeckToFigmaSvg(slides: GeneratedSlide[]): void {
  const svg = renderDeckToFigmaSvg(slides);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerFileDownload(blob, `modula-figma-deck-${slides.length}-slides.svg`);
}

export async function copySlideSvgToClipboard(
  slide: GeneratedSlide,
  index = 0
): Promise<boolean> {
  return copyTextReliably(renderSlideToFigmaSvg(slide, index));
}

export async function copyDeckSvgToClipboard(slides: GeneratedSlide[]): Promise<boolean> {
  return copyTextReliably(renderDeckToFigmaSvg(slides));
}

/**
 * Exports a crisp 1920x1080 PNG image of the current slide (for Notion, LinkedIn, Slack, Keynote).
 */
export async function exportSlideToPng(slide: GeneratedSlide, index = 0): Promise<boolean> {
  const { width: slideW, height: slideH } = getSlideDimensions(slide.dimensions);
  const svg = renderSlideToFigmaSvg(slide, index);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = slideW;
        canvas.height = slideH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(false);
          return;
        }
        ctx.fillStyle = slide.dna.palette.background;
        ctx.fillRect(0, 0, slideW, slideH);
        ctx.drawImage(img, 0, 0, slideW, slideH);
        URL.revokeObjectURL(url);

        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            resolve(false);
            return;
          }
          const slug =
            slide.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'slide';
          triggerFileDownload(
            pngBlob,
            `modula-slide-${String(index + 1).padStart(2, '0')}-${slug}.png`
          );
          resolve(true);
        }, 'image/png');
      } catch {
        URL.revokeObjectURL(url);
        resolve(false);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    img.src = url;
  });
}

/**
 * Exports portable Modula Deck JSON (`modula_deck_v1` compatible) for backup, sharing, or AI editing.
 */
export function exportDeckToJson(
  slides: GeneratedSlide[],
  deckDNA: VisualDNA,
  title = 'Modula Presentation'
): void {
  const payload = {
    schema: 'modula_deck_v1',
    deckTitle: title,
    style: deckDNA.aesthetic,
    headingFont: deckDNA.headingFont,
    bodyFont: deckDNA.bodyFont,
    palette: deckDNA.palette,
    slides: slides.map((s) => ({
      id: s.id,
      name: s.name,
      archetype: s.archetype,
      structure: s.structure,
      variantLabel: s.variantLabel,
      elements: s.elements.map((el) => ({
        role: el.role,
        tier: el.tier,
        fillType: el.fillType,
        rect: { x: el.x, y: el.y, w: el.w, h: el.h },
        content: el.content,
      })),
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'modula-deck';
  triggerFileDownload(blob, `${slug}.modula.json`);
}

/**
 * Triggers a clean 16:9 Vector Print-to-PDF dialog using a hidden iframe (no popup blockers).
 */
export function exportSlidesToPdfPrint(
  slides: GeneratedSlide[],
  deckTitle = 'Modula Presentation'
): void {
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
    .join('\n');

  const deckPageNumbers = computeDeckPageNumbers(slides);
  const pages = slides
    .map(
      (slide, idx) =>
        `<div class="page">${renderSlideToFigmaSvg(slide, idx, deckPageNumbers[slide.id])}</div>`
    )
    .join('\n');

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  const firstDims = getSlideDimensions(slides[0]?.dimensions);
  const pageWIn = Number((firstDims.width / 144).toFixed(3));
  const pageHIn = Number((firstDims.height / 144).toFixed(3));

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escXml(deckTitle)}</title>
  ${googleFontLinks}
  <style>
    @page { size: ${pageWIn}in ${pageHIn}in; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #ffffff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page { width: ${pageWIn}in; height: ${pageHIn}in; page-break-after: always; overflow: hidden; }
    .page:last-child { page-break-after: auto; }
    .page svg { width: 100%; height: 100%; display: block; }
  </style>
</head>
<body>${pages}</body>
</html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 2000);
  }, 450);
}

/**
 * Exports the entire deck as a self-contained offline 16:9 Local Website Presentation (.html).
 * Opens directly in Chrome, Safari, Arc, or Edge with keyboard navigation, fullscreen, and print-to-PDF.
 */
export function exportSlidesToHtmlDeck(
  slides: GeneratedSlide[],
  deckTitle = 'Modula Presentation'
): void {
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

  const deckPageNumbers = computeDeckPageNumbers(slides);
  const slideSections = slides
    .map(
      (slide, idx) => `
    <section class="slide${idx === 0 ? ' active' : ''}" data-index="${idx}">
      ${renderSlideToFigmaSvg(slide, idx, deckPageNumbers[slide.id])}
    </section>`
    )
    .join('\n');

  const firstDims = getSlideDimensions(slides[0]?.dimensions);
  const ratioW = firstDims.width;
  const ratioH = firstDims.height;
  const printWIn = Number((ratioW / 144).toFixed(3));
  const printHIn = Number((ratioH / 144).toFixed(3));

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
    .slide { display: none; width: min(100vw, calc(100vh * ${ratioW} / ${ratioH})); height: min(100vh, calc(100vw * ${ratioH} / ${ratioW})); box-shadow: 0 24px 64px rgba(0,0,0,0.45); }
    .slide.active { display: block; animation: fadeIn 180ms ease-out; }
    .slide svg { width: 100%; height: 100%; display: block; }
    @keyframes fadeIn { from { opacity: 0.4; transform: scale(0.995); } to { opacity: 1; transform: scale(1); } }
    #hud { position: fixed; bottom: 18px; right: 22px; display: flex; align-items: center; gap: 10px; background: rgba(17,19,21,0.78); backdrop-filter: blur(8px); border: 1px solid rgba(255,255,255,0.12); padding: 6px 12px; border-radius: 6px; font-size: 12px; font-variant-numeric: tabular-nums; opacity: 0.72; transition: opacity 150ms; }
    #hud:hover { opacity: 1; }
    #hud button { background: transparent; border: none; color: #f4f5f7; cursor: pointer; font-size: 12px; padding: 2px 6px; border-radius: 4px; }
    #hud button:hover { background: rgba(255,255,255,0.14); }
    @media print {
      @page { size: ${printWIn}in ${printHIn}in; margin: 0; }
      html, body { background: #fff; overflow: visible; height: auto; }
      #stage { display: block; height: auto; }
      #hud { display: none !important; }
      .slide { display: block !important; width: ${printWIn}in; height: ${printHIn}in; page-break-after: always; box-shadow: none; }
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
