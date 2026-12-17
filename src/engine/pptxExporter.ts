import PptxGenJS from 'pptxgenjs';
import {
  ElementFillType,
  GeneratedSlide,
  LayoutElement,
  PaletteTokens,
} from '../types/layout';
import { getSlideDimensions } from './canvasMetrics';
import { computeAdaptiveFontSize, getModularTypeScale } from './typographyEngine';
import { contrastRatio } from './colorEngine';
import {
  applyTextCase,
  getContrastColorsForHex,
  resolveElementDisplayContent,
} from './colorSpecimenEngine';
import { buildFreeIconSvg } from './freeElementCatalog';
import {
  prepareCustomSvgForEmbeddedFigma,
  renderCustomSvgToBase64DataUrl,
} from './customSvgVectorEngine';
import {
  getCroppedBoxRect,
  hasActiveCrop,
  renderCroppedImageDataUrlForExport,
} from './assetCropEngine';
import { renderGradientToBase64SvgDataUrl } from './gradientEngine';
import {
  getPaletteSwatchMeta,
  computePaletteSwatchRects,
  createDefaultPaletteBoxConfig,
} from './colorPaletteBoxEngine';
import { computeDeckPageNumbers } from './pageNumberEngine';
import { bindDataToCustomSvg, buildNativeChartSvg } from './svgChartEngine';

const cleanHex = (hex: string) => hex.replace(/^#/, '').toUpperCase();

function resolveFillAndText(
  fillType: ElementFillType,
  palette: PaletteTokens,
  inkTone?: LayoutElement['inkTone']
) {
  switch (fillType) {
    case 'accent':
      return {
        bg: palette.accent,
        text: palette.textOnAccent,
        muted: palette.textOnAccent,
        accent: palette.textOnAccent,
      };
    case 'accentSoft':
      return {
        bg: palette.accentSoft,
        text: palette.textOnAccentSoft,
        muted: palette.textOnAccentSoft,
        accent: palette.accent,
      };
    case 'surface':
      return {
        bg: palette.surface,
        text: palette.textOnSurface,
        muted: palette.mutedOnSurface,
        accent: palette.accent,
      };
    case 'surfaceAlt':
    case 'media':
      return {
        bg: palette.surfaceAlt,
        text: palette.textOnSurface,
        muted: palette.mutedOnSurface,
        accent: palette.accent,
      };
    case 'none':
    default: {
      if (inkTone === 'accent') {
        return {
          bg: null,
          text: palette.textOnAccent,
          muted: palette.textOnAccent,
          accent: palette.textOnAccent,
        };
      }
      if (inkTone === 'accentSoft') {
        return {
          bg: null,
          text: palette.textOnAccentSoft,
          muted: palette.mutedOnSurface,
          accent: palette.accent,
        };
      }
      if (inkTone === 'surface') {
        return {
          bg: null,
          text: palette.textOnSurface,
          muted: palette.mutedOnSurface,
          accent: palette.accent,
        };
      }
      return {
        bg: null,
        text: palette.textOnBg,
        muted: palette.mutedOnBg,
        accent: palette.accent,
      };
    }
  }
}

function computeRectRadiusFraction(cornerRadiusPx: number, wPx: number, hPx: number): number {
  if (cornerRadiusPx <= 0) return 0;
  const minDim = Math.max(1, Math.min(wPx, hPx));
  return Number(Math.min(0.42, cornerRadiusPx / minDim).toFixed(3));
}

function addNativeContainerShape(
  pptx: PptxGenJS,
  pptxSlide: PptxGenJS.Slide,
  el: LayoutElement,
  slide: GeneratedSlide,
  bgHex: string,
  toX: (px: number) => number,
  toY: (px: number) => number
) {
  const { dna } = slide;
  const { palette } = dna;
  const elRadius =
    el.cornerRadiusOverride !== undefined ? el.cornerRadiusOverride : dna.cornerRadius;
  const useRounded = elRadius > 0;
  const shapeType = useRounded ? pptx.ShapeType.roundRect : pptx.ShapeType.rect;

  const opacityPct = el.effects?.opacity ?? 100;
  const fillTransparency = opacityPct < 100 ? Math.max(0, Math.min(95, Math.round(100 - opacityPct))) : undefined;

  const opts: PptxGenJS.ShapeProps = {
    x: toX(el.x),
    y: toY(el.y),
    w: toX(el.w),
    h: toY(el.h),
    fill: { color: cleanHex(bgHex), ...(fillTransparency ? { transparency: fillTransparency } : {}) },
  };

  if (useRounded) {
    opts.rectRadius = computeRectRadiusFraction(elRadius, el.w, el.h);
  }

  if (el.effects?.stroke?.enabled && el.effects.stroke.width > 0) {
    opts.line = {
      color: cleanHex(el.effects.stroke.color),
      pt: Math.max(0.5, Number((el.effects.stroke.width * 0.75).toFixed(2))),
      dashType:
        el.effects.stroke.style === 'dashed'
          ? 'dash'
          : el.effects.stroke.style === 'dotted'
          ? 'sysDot'
          : 'solid',
    };
  } else if (dna.surfaceStyle === 'outlined' || dna.surfaceStyle === 'elevated' || el.fillType === 'media') {
    opts.line = {
      color: cleanHex(palette.border),
      pt: dna.surfaceStyle === 'outlined' ? 1.25 : 0.75,
    };
  }

  if (el.effects?.dropShadow?.enabled) {
    const ds = el.effects.dropShadow;
    const dist = Math.round(Math.hypot(ds.x, ds.y) * 0.5);
    const angleDeg = Math.round(((Math.atan2(ds.y, ds.x) * 180) / Math.PI + 360) % 360);
    opts.shadow = {
      type: 'outer',
      blur: Math.max(0, Math.round(ds.blur * 0.5)),
      offset: dist,
      angle: angleDeg,
      color: cleanHex(ds.color),
      opacity: Math.max(0.05, Math.min(1, ds.opacity / 100)),
    };
  } else if (dna.surfaceStyle === 'elevated') {
    opts.shadow = {
      type: 'outer',
      blur: 8,
      offset: 3,
      angle: 90,
      color: '000000',
      opacity: palette.isDark ? 0.35 : 0.1,
    };
  }

  pptxSlide.addShape(shapeType, opts);
}

/**
 * Exports a single slide or full deck to a Canva-ready `.pptx` file.
 * Every container, bento card, chart bar, geometric primitive, image frame,
 * and text block is emitted as an independent native editable shape / text box.
 */
export async function exportSlidesToPptx(
  slides: GeneratedSlide[],
  fileName = 'modula-layout-deck.pptx'
): Promise<void> {
  const pptx = new PptxGenJS();
  const baseDims = getSlideDimensions(slides[0]?.dimensions);
  const deckWIn = Number((baseDims.width / 144).toFixed(3));
  const deckHIn = Number((baseDims.height / 144).toFixed(3));
  pptx.defineLayout({ name: 'MODULA_CUSTOM', width: deckWIn, height: deckHIn });
  pptx.layout = 'MODULA_CUSTOM';
  pptx.title = fileName.replace(/\.pptx$/i, '');
  pptx.author = 'Modula Layout Studio';
  const deckPageNumbers = computeDeckPageNumbers(slides);

  for (const slide of slides) {
    const rawSlide = pptx.addSlide();
    const { dna: slideDna, elements } = slide;
    const { palette } = slideDna;
    const slideDims = getSlideDimensions(slide.dimensions);
    const toX = (px: number) => Number(((px / slideDims.width) * deckWIn).toFixed(4));
    const toY = (px: number) => Number(((px / slideDims.height) * deckHIn).toFixed(4));
    const isRtl = slide.direction === 'rtl';
    const typeScale = getModularTypeScale(slideDna.typeScale);
    const specimenActive = slide.specimenMode !== false;

    // 60% dominant slide background (Solid or Gradient)
    rawSlide.background = { color: cleanHex(palette.background) };
    if (
      slideDna.backgroundGradient &&
      slideDna.backgroundGradient.stops &&
      slideDna.backgroundGradient.stops.length >= 2
    ) {
      const gradBgData = renderGradientToBase64SvgDataUrl(
        slideDna.backgroundGradient,
        slideDims.width,
        slideDims.height,
        0,
        `bg_grad_${slide.id}`
      );
      rawSlide.addImage({
        data: gradBgData,
        x: 0,
        y: 0,
        w: deckWIn,
        h: deckHIn,
      });
    }

    const sortedElements = [...elements].sort(
      (a, b) => (a.zIndex ?? (a.freeform ? 8 : 1)) - (b.zIndex ?? (b.freeform ? 8 : 1))
    );

    for (const rawEl of sortedElements) {
      if (rawEl.hidden) continue;
      const el: LayoutElement = {
        ...rawEl,
        content: resolveElementDisplayContent(rawEl, palette, specimenActive),
      };
      const fScale = el.fontScale ?? 1;
      const toPt = (px: number) => Math.max(8, Math.round(px * fScale * 0.5));
      const dna = {
        ...slideDna,
        headingFont: el.headingFontOverride || slideDna.headingFont,
        bodyFont: el.bodyFontOverride || slideDna.bodyFont,
      };
      const customCol = el.customBgHex ? getContrastColorsForHex(el.customBgHex) : null;
      const baseColors = customCol
        ? { bg: customCol.bg, text: customCol.text, muted: customCol.muted, accent: customCol.accent }
        : resolveFillAndText(el.fillType, palette, el.inkTone);
      const colors = {
        ...baseColors,
        text: el.textColorOverride || baseColors.text,
        muted: el.textColorOverride || baseColors.muted,
      };

      // Per-element wrapped addText applying case, weight, italic, underline, tracking, leading, vAlign & RTL
      const pptxSlide = {
        addShape: rawSlide.addShape.bind(rawSlide),
        addImage: rawSlide.addImage.bind(rawSlide),
        addText: (text: string | PptxGenJS.TextProps[], opts?: PptxGenJS.TextPropsOptions) => {
          const transformStr = (s: string) => {
            const trimmed = s.trim();
            if (trimmed.startsWith('#') && trimmed.length <= 9) return s.toUpperCase();
            return el.textTransform && el.textTransform !== 'none'
              ? applyTextCase(s, el.textTransform)
              : s;
          };
          const nextText =
            typeof text === 'string'
              ? transformStr(text)
              : text.map((run) => ({
                  ...run,
                  text: run.text ? transformStr(run.text) : run.text,
                }));
          const isHexStr =
            typeof text === 'string' && text.trim().startsWith('#') && text.trim().length <= 9;
          const nextOpts: PptxGenJS.TextPropsOptions = {
            ...opts,
            rtlMode: isRtl || undefined,
            valign:
              el.vAlign === 'top'
                ? 'top'
                : el.vAlign === 'center'
                ? 'middle'
                : el.vAlign === 'bottom'
                ? 'bottom'
                : opts?.valign,
            fontFace: isHexStr ? 'IBM Plex Mono' : opts?.fontFace,
            bold:
              el.fontWeightOverride === 'bold'
                ? true
                : el.fontWeightOverride === 'normal'
                ? false
                : opts?.bold,
            italic: el.fontStyleOverride === 'italic' ? true : opts?.italic,
            underline:
              el.textDecorationOverride === 'underline'
                ? { style: 'sng' }
                : opts?.underline,
            charSpacing:
              el.letterSpacingOverride !== undefined
                ? Math.round(el.letterSpacingOverride * 12)
                : opts?.charSpacing,
            lineSpacingMultiple: el.lineHeightOverride ?? opts?.lineSpacingMultiple,
          };
          return rawSlide.addText(nextText, nextOpts);
        },
      } as PptxGenJS.Slide;

      const padX = Math.round(Math.min(52, Math.max(24, el.w * 0.065)));
      const padY = Math.round(Math.min(44, Math.max(20, el.h * 0.08)));
      const offX = el.textOffsetX || 0;
      const offY = el.textOffsetY || 0;
      const hasFill = Boolean(el.customBgHex || el.fillType !== 'none');
      const innerX = (!hasFill ? el.x : el.x + padX) + offX;
      const innerY = (!hasFill ? el.y : el.y + padY) + offY;
      const innerW = !hasFill ? el.w : Math.max(40, el.w - padX * 2);
      const innerH = !hasFill ? el.h : Math.max(40, el.h - padY * 2);
      const textAlign = el.align || (isRtl ? 'right' : 'left');

      // 1. Native background container shape (Gradient SVG image or solid editable shape) — skipped for color-palette
      if (el.boxMode !== 'color-palette') {
        if (el.gradient && el.gradient.stops && el.gradient.stops.length >= 2) {
          const elRadius =
            el.cornerRadiusOverride !== undefined ? el.cornerRadiusOverride : slideDna.cornerRadius;
          const gradDataUrl = renderGradientToBase64SvgDataUrl(
            el.gradient,
            el.w,
            el.h,
            Math.min(elRadius, Math.round(Math.min(el.w, el.h) / 4)),
            `pptx_grad_${el.id.replace(/[^a-zA-Z0-9]/g, '')}`
          );
          rawSlide.addImage({
            data: gradDataUrl,
            x: toX(el.x),
            y: toY(el.y),
            w: toX(el.w),
            h: toY(el.h),
          });
        } else if (colors.bg) {
          addNativeContainerShape(pptx, rawSlide, el, slide, colors.bg, toX, toY);
        }
      }

      // 1A. Free-Insert Vector Icon Sticker
      if (el.role === 'free-icon') {
        const iconColor = el.textColorOverride || (customCol ? customCol.text : palette.accent);
        if (hasActiveCrop(el.crop)) {
          const cropBox = getCroppedBoxRect(0, 0, el.w, el.h, el.crop);
          const padIc = colors.bg ? Math.round(Math.min(cropBox.w, cropBox.h) * 0.16) : 4;
          const inner = buildFreeIconSvg(el.content.freeIconId, iconColor).replace(
            /<svg\b/i,
            `<svg x="${Math.round(cropBox.x + padIc)}" y="${Math.round(cropBox.y + padIc)}" width="${Math.max(16, Math.round(cropBox.w - padIc * 2))}" height="${Math.max(16, Math.round(cropBox.h - padIc * 2))}"`
          );
          const croppedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(el.w)}" height="${Math.round(el.h)}" viewBox="0 0 ${Math.round(el.w)} ${Math.round(el.h)}">${inner}</svg>`;
          pptxSlide.addImage({
            data: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(croppedSvg)))}`,
            x: toX(el.x),
            y: toY(el.y),
            w: toX(el.w),
            h: toY(el.h),
          });
        } else {
          const svgData = `data:image/svg+xml;base64,${btoa(
            unescape(encodeURIComponent(buildFreeIconSvg(el.content.freeIconId, iconColor)))
          )}`;
          const padIc = colors.bg ? Math.round(Math.min(el.w, el.h) * 0.16) : 4;
          pptxSlide.addImage({
            data: svgData,
            x: toX(el.x + padIc),
            y: toY(el.y + padIc),
            w: toX(Math.max(16, el.w - padIc * 2)),
            h: toY(Math.max(16, el.h - padIc * 2)),
          });
        }
        continue;
      }

      // 1A-2. User-Uploaded Custom SVG Vector
      if (el.role === 'custom-svg' && el.content.customSvgVector) {
        if (hasActiveCrop(el.crop)) {
          const cropBox = getCroppedBoxRect(0, 0, el.w, el.h, el.crop);
          const padVec = colors.bg ? Math.round(Math.min(cropBox.w, cropBox.h) * 0.1) : 2;
          const inner = prepareCustomSvgForEmbeddedFigma(
            el.content.customSvgVector,
            cropBox.x + padVec,
            cropBox.y + padVec,
            Math.max(16, cropBox.w - padVec * 2),
            Math.max(16, cropBox.h - padVec * 2),
            `pptx_svg_${el.id.replace(/[^a-zA-Z0-9]/g, '')}`
          );
          const croppedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(el.w)}" height="${Math.round(el.h)}" viewBox="0 0 ${Math.round(el.w)} ${Math.round(el.h)}">${inner}</svg>`;
          pptxSlide.addImage({
            data: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(croppedSvg)))}`,
            x: toX(el.x),
            y: toY(el.y),
            w: toX(el.w),
            h: toY(el.h),
          });
        } else {
          const svgData = renderCustomSvgToBase64DataUrl(el.content.customSvgVector);
          const padVec = colors.bg ? Math.round(Math.min(el.w, el.h) * 0.1) : 2;
          pptxSlide.addImage({
            data: svgData,
            x: toX(el.x + padVec),
            y: toY(el.y + padVec),
            w: toX(Math.max(16, el.w - padVec * 2)),
            h: toY(Math.max(16, el.h - padVec * 2)),
            sizing: {
              type: 'contain',
              w: toX(Math.max(16, el.w - padVec * 2)),
              h: toY(Math.max(16, el.h - padVec * 2)),
            },
          });
        }
        continue;
      }

      // 1B. Universal Photo Frame Mode (Editorial / Bento box switched to Photo Frame)
      if (el.boxMode === 'photo-frame') {
        const isPortraitCutout = el.content.mediaStyle === 'portrait-cutout';
        if (el.content.customImageDataUrl && el.content.customImageDataUrl.startsWith('data:image/')) {
          const fitMode: 'cover' | 'contain' =
            el.photoFit === 'contain' || (isPortraitCutout && !el.photoFit)
              ? 'contain'
              : 'cover';
          if (hasActiveCrop(el.crop) && el.crop) {
            const croppedPng = await renderCroppedImageDataUrlForExport(
              el.content.customImageDataUrl,
              el.crop,
              el.w,
              el.h,
              fitMode,
              isPortraitCutout && !el.photoFit
            );
            pptxSlide.addImage({
              data: croppedPng,
              x: toX(el.x),
              y: toY(el.y),
              w: toX(el.w),
              h: toY(el.h),
            });
          } else {
            pptxSlide.addImage({
              data: el.content.customImageDataUrl,
              x: toX(el.x),
              y: toY(el.y),
              w: toX(el.w),
              h: toY(el.h),
              sizing: {
                type: fitMode,
                w: toX(el.w),
                h: toY(el.h),
              },
            });
          }
          continue;
        }
        if (!isPortraitCutout) {
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(el.x + 14),
            y: toY(el.y + 14),
            w: toX(Math.max(40, el.w - 28)),
            h: toY(Math.max(40, el.h - 28)),
            rectRadius: 0.04,
            fill: { color: cleanHex(palette.surfaceAlt) },
            line: { color: cleanHex(palette.border), dashType: 'dash', pt: 1.2 },
          });
          pptxSlide.addText('Drop Photo Here', {
            x: toX(el.x + 20),
            y: toY(el.y + el.h / 2 - 20),
            w: toX(Math.max(40, el.w - 40)),
            h: toY(40),
            fontFace: dna.headingFont,
            fontSize: toPt(20),
            bold: true,
            color: cleanHex(palette.mutedOnSurface),
            align: 'center',
            valign: 'middle',
            margin: 0,
          });
          continue;
        }
      }

      // 1C. Brand Guideline Color Palette Swatch Mode (Single customizable swatch OR legacy multi-swatch)
      if (el.boxMode === 'color-palette') {
        const cfg = el.paletteBox || createDefaultPaletteBoxConfig(palette);

        if ((cfg.colors?.length || 0) === 1) {
          const meta = getPaletteSwatchMeta(cfg.colors[0] || palette.accent);
          const labelPos = cfg.labelPosition || 'bottom-center';
          const isBelow = labelPos === 'below';
          const isSplitBar = labelPos === 'split-bar';
          const hasGrad = Boolean(el.gradient && el.gradient.stops && el.gradient.stops.length >= 2);
          const effectiveR =
            el.cornerRadiusOverride !== undefined ? el.cornerRadiusOverride : slideDna.cornerRadius;

          const labelBandH = isBelow
            ? Math.max(46, Math.min(104, Math.round(el.h * 0.3)))
            : 0;
          const shapeH = Math.max(28, el.h - labelBandH);
          const swRx = Math.min(effectiveR, Math.round(Math.min(el.w, shapeH) / 2));

          if (hasGrad && el.gradient) {
            const gradDataUrl = renderGradientToBase64SvgDataUrl(
              el.gradient,
              el.w,
              shapeH,
              swRx,
              `pptx_swgrad_${el.id.replace(/[^a-zA-Z0-9]/g, '')}`
            );
            rawSlide.addImage({
              data: gradDataUrl,
              x: toX(el.x),
              y: toY(el.y),
              w: toX(el.w),
              h: toY(shapeH),
            });
          } else if (effectiveR >= 400 && Math.abs(el.w - shapeH) < 16) {
            rawSlide.addShape(pptx.ShapeType.ellipse, {
              x: toX(el.x),
              y: toY(el.y),
              w: toX(el.w),
              h: toY(shapeH),
              fill: { color: cleanHex(meta.hex) },
              line: { type: 'none' },
            });
          } else {
            const rectRadius =
              swRx > 0 ? Math.min(0.5, swRx / Math.max(1, Math.min(el.w, shapeH))) : 0;
            rawSlide.addShape(
              rectRadius > 0 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect,
              {
                x: toX(el.x),
                y: toY(el.y),
                w: toX(el.w),
                h: toY(shapeH),
                ...(rectRadius > 0 ? { rectRadius } : {}),
                fill: { color: cleanHex(meta.hex) },
                line: { type: 'none' },
              }
            );
          }

          const entries: [string, string][] = [];
          if (cfg.showHex !== false) entries.push(['HEX', meta.hexNoHash]);
          if (cfg.showRgb) entries.push(['RGB', meta.rgb]);
          if (cfg.showCmyk) entries.push(['CMYK', meta.cmyk]);

          if (cfg.swatchName || entries.length > 0) {
            const padX = Math.max(10, Math.min(18, Math.round(el.w * 0.07)));
            const compact = el.w < 170 || shapeH < 130;

            if (isSplitBar) {
              const barH = Math.max(46, Math.min(88, Math.round(shapeH * 0.32)));
              const barY = el.y + shapeH - barH;
              rawSlide.addShape(pptx.ShapeType.rect, {
                x: toX(el.x),
                y: toY(barY),
                w: toX(el.w),
                h: toY(barH),
                fill: { color: 'FFFFFF', transparency: 6 },
                line: { type: 'none' },
              });
              const runs: PptxGenJS.TextProps[] = [];
              if (cfg.swatchName) {
                runs.push({
                  text: entries.length > 0 ? `${cfg.swatchName}\n` : cfg.swatchName,
                  options: {
                    fontFace: dna.headingFont,
                    fontSize: compact ? 8.5 : 10,
                    bold: true,
                    color: '111827',
                  },
                });
              }
              if (entries.length > 0) {
                runs.push({
                  text: entries.map(([l, v]) => `${l} ${v}`).join(' · '),
                  options: {
                    fontFace: 'IBM Plex Mono',
                    fontSize: compact ? 7.5 : 8.5,
                    bold: true,
                    color: '4B5563',
                  },
                });
              }
              rawSlide.addText(runs, {
                x: toX(el.x + padX),
                y: toY(barY + 4),
                w: toX(Math.max(30, el.w - padX * 2)),
                h: toY(Math.max(24, barH - 8)),
                align: 'left',
                valign: 'middle',
                margin: 0,
              });
            } else if (isBelow) {
              const runs: PptxGenJS.TextProps[] = [];
              if (cfg.swatchName) {
                runs.push({
                  text: entries.length > 0 ? `${cfg.swatchName}\n` : cfg.swatchName,
                  options: {
                    fontFace: dna.headingFont,
                    fontSize: compact ? 8.5 : 10,
                    bold: true,
                    color: cleanHex(colors.text),
                  },
                });
              }
              if (entries.length > 0) {
                runs.push({
                  text: entries.map(([l, v]) => `${l} ${v}`).join(' · '),
                  options: {
                    fontFace: 'IBM Plex Mono',
                    fontSize: compact ? 7.5 : 8.5,
                    bold: true,
                    color: cleanHex(colors.muted),
                  },
                });
              }
              rawSlide.addText(runs, {
                x: toX(el.x + 4),
                y: toY(el.y + shapeH + 6),
                w: toX(Math.max(30, el.w - 8)),
                h: toY(Math.max(28, labelBandH - 6)),
                align: 'center',
                valign: 'top',
                margin: 0,
              });
            } else {
              const align =
                labelPos === 'bottom-center'
                  ? 'center'
                  : labelPos === 'top-right'
                  ? 'right'
                  : 'left';
              const valign =
                labelPos === 'top-left' || labelPos === 'top-right' ? 'top' : 'bottom';
              const isShortRow = shapeH < 96 && el.w > shapeH * 2.2;

              if (isShortRow) {
                const inlineParts = [
                  ...(cfg.swatchName ? [cfg.swatchName] : []),
                  ...entries.map(([l, v]) => `${l} ${v}`),
                ];
                rawSlide.addText(inlineParts.join('   ·   '), {
                  x: toX(el.x + padX),
                  y: toY(el.y),
                  w: toX(Math.max(30, el.w - padX * 2)),
                  h: toY(shapeH),
                  fontFace: 'IBM Plex Mono',
                  fontSize: Math.max(8, Math.round(Math.min(13, shapeH * 0.18))),
                  bold: true,
                  color: cleanHex(meta.inkColor),
                  align,
                  valign: 'middle',
                  margin: 0,
                });
              } else {
                const textRuns: PptxGenJS.TextProps[] = [];
                const lblPt = compact ? 6.5 : 8;
                const valPt = compact ? 8.5 : 10.5;
                if (cfg.swatchName) {
                  textRuns.push({
                    text: entries.length > 0 ? `${cfg.swatchName}\n` : cfg.swatchName,
                    options: {
                      fontFace: dna.headingFont,
                      fontSize: compact ? 9.5 : 11.5,
                      bold: true,
                      color: cleanHex(meta.inkColor),
                    },
                  });
                }
                entries.forEach(([l, v], idx) => {
                  textRuns.push({
                    text: `${l}\n`,
                    options: {
                      fontFace: dna.bodyFont,
                      fontSize: lblPt,
                      bold: true,
                      color: cleanHex(meta.mutedInkColor),
                    },
                  });
                  textRuns.push({
                    text: idx === entries.length - 1 ? v : `${v}\n`,
                    options: {
                      fontFace: 'IBM Plex Mono',
                      fontSize: valPt,
                      bold: true,
                      color: cleanHex(meta.inkColor),
                    },
                  });
                });
                rawSlide.addText(textRuns, {
                  x: toX(el.x + padX),
                  y: toY(el.y + 12),
                  w: toX(Math.max(30, el.w - padX * 2)),
                  h: toY(Math.max(36, shapeH - 24)),
                  align,
                  valign,
                  margin: 0,
                });
              }
            }
          }
          continue;
        }

        const rects = computePaletteSwatchRects(cfg, el.x, el.y, el.w, el.h);
        rects.forEach((sw, sIdx) => {
          const m = sw.meta;
          const ink = sw.isCircle ? colors.text : m.inkColor;
          const mutedInk = sw.isCircle ? colors.muted : m.mutedInkColor;
          if (sw.isCircle) {
            rawSlide.addShape(pptx.ShapeType.ellipse, {
              x: toX(sw.x),
              y: toY(sw.y),
              w: toX(sw.w),
              h: toY(sw.h),
              fill: { color: cleanHex(m.hex) },
              line: { type: 'none' },
            });
          } else {
            const rectRadius =
              sw.rx > 0 ? Math.min(0.5, sw.rx / Math.max(1, Math.min(sw.w, sw.h))) : 0;
            rawSlide.addShape(
              rectRadius > 0 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect,
              {
                x: toX(sw.x),
                y: toY(sw.y),
                w: toX(sw.w),
                h: toY(sw.h),
                ...(rectRadius > 0 ? { rectRadius } : {}),
                fill: { color: cleanHex(m.hex) },
                line: { type: 'none' },
              }
            );
          }

          const isRowStrip = cfg.layout === 'rows' || (cfg.layout === 'hero-accent' && sIdx > 0);
          if (isRowStrip) {
            const inlineParts: string[] = [];
            if (cfg.showHex !== false) inlineParts.push(`HEX ${m.hexNoHash}`);
            if (cfg.showRgb) inlineParts.push(`RGB ${m.rgb}`);
            if (cfg.showCmyk) inlineParts.push(`CMYK ${m.cmyk}`);
            if (inlineParts.length > 0) {
              rawSlide.addText(inlineParts.join('   ·   '), {
                x: toX(sw.labelX),
                y: toY(sw.y),
                w: toX(sw.labelW),
                h: toY(sw.h),
                fontFace: 'IBM Plex Mono',
                fontSize: Math.max(8, Math.round(Math.min(14, sw.h * 0.18))),
                bold: true,
                color: cleanHex(ink),
                align: sw.labelAlign,
                valign: 'middle',
                margin: 0,
              });
            }
          } else {
            const textRuns: PptxGenJS.TextProps[] = [];
            const compact = sw.w < 170 || sw.labelH < 120;
            const lblPt = compact ? 7 : 8.5;
            const valPt = compact ? 9 : 11;
            const appendEntry = (label: string, value: string, isLast: boolean) => {
              textRuns.push({
                text: `${label}\n`,
                options: { fontFace: dna.bodyFont, fontSize: lblPt, bold: true, color: cleanHex(mutedInk) },
              });
              textRuns.push({
                text: isLast ? value : `${value}\n`,
                options: { fontFace: 'IBM Plex Mono', fontSize: valPt, bold: true, color: cleanHex(ink) },
              });
            };
            const entries: [string, string][] = [];
            if (cfg.showHex !== false) entries.push(['HEX', m.hexNoHash]);
            if (cfg.showRgb) entries.push(['RGB', m.rgb]);
            if (cfg.showCmyk) entries.push(['CMYK', m.cmyk]);
            entries.forEach(([l, v], idx) => appendEntry(l, v, idx === entries.length - 1));
            if (textRuns.length > 0) {
              rawSlide.addText(textRuns, {
                x: toX(sw.labelX),
                y: toY(sw.labelY),
                w: toX(sw.labelW),
                h: toY(Math.max(40, sw.labelH)),
                align: sw.labelAlign,
                valign: sw.isCircle ? 'top' : 'bottom',
                margin: 0,
              });
            }
          }
        });
        continue;
      }

      // 2. Role-specific native editable shapes & text boxes
      if (el.role === 'header') {
        let cursorY = innerY;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(30),
            fontFace: dna.bodyFont,
            fontSize: toPt(Math.max(15, Math.min(20, typeScale.eyebrow))),
            bold: true,
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            align: textAlign,
            margin: 0,
          });
          cursorY += 34;
        }
        if (el.content.displayBand === 'minimal-tag' && el.content.title) {
          pptxSlide.addText(el.content.title, {
            x: toX(el.x),
            y: toY(el.y),
            w: toX(el.w),
            h: toY(el.h),
            fontFace: dna.bodyFont,
            fontSize: toPt(30 * (el.fontScale ?? 1)),
            bold: el.fontWeightOverride === 'bold',
            italic: el.fontStyleOverride === 'italic',
            color: cleanHex(colors.text),
            align: textAlign,
            valign: 'middle',
            margin: 0,
          });
          continue;
        }

        if (el.content.title) {
          const titlePx = computeAdaptiveFontSize({
            boxW: el.w,
            boxH: el.h * (el.content.subtitle ? 0.52 : 0.72),
            text: el.content.title,
            preferredPx: typeScale.h1,
            minPx: 32,
            maxPx: 64,
            maxLines: el.w < 600 ? 3 : 2,
          });
          pptxSlide.addText(el.content.title, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(Math.max(60, innerH - (el.content.subtitle ? 120 : 34))),
            fontFace: dna.headingFont,
            fontSize: toPt(titlePx),
            bold: true,
            color: cleanHex(colors.text),
            align: textAlign,
            valign: 'top',
            margin: 0,
          });
        }
        if (el.content.subtitle) {
          pptxSlide.addText(el.content.subtitle, {
            x: toX(innerX),
            y: toY(innerY + innerH - 96),
            w: toX(innerW),
            h: toY(96),
            fontFace: dna.bodyFont,
            fontSize: toPt(Math.min(24, Math.max(18, typeScale.body))),
            color: cleanHex(colors.muted),
            align: textAlign,
            valign: 'bottom',
            margin: 0,
          });
        }
        continue;
      }

      if (el.role === 'hero-text' || el.role === 'cta-block') {
        if ((el.content.displayBand === 'lead' || el.content.displayBand === 'ribbon') && el.content.title) {
          const isRibbon = el.content.displayBand === 'ribbon';
          pptxSlide.addText(el.content.title, {
            x: toX(isRibbon ? el.x + 32 : el.x),
            y: toY(el.y),
            w: toX(isRibbon ? Math.max(200, el.w - 64) : el.w),
            h: toY(el.h),
            fontFace: dna.headingFont,
            fontSize: toPt((isRibbon ? 112 : 96) * (el.fontScale ?? 1)),
            bold: isRibbon,
            color: cleanHex(colors.text),
            align: textAlign,
            valign: isRibbon ? 'middle' : 'bottom',
            margin: 0,
          });
          continue;
        }

        let cursorY = innerY;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(32),
            fontFace: dna.bodyFont,
            fontSize: toPt(18),
            bold: true,
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            align: textAlign,
            margin: 0,
          });
          cursorY += 40;
        }
        const titlePx = computeAdaptiveFontSize({
          boxW: el.w,
          boxH: el.h * 0.48,
          text: el.content.title || 'Headline',
          preferredPx: el.h > 550 ? typeScale.display : typeScale.h1,
          minPx: 36,
          maxPx: 84,
          maxLines: 3,
        });
        const titleH = Math.min(innerH * 0.5, titlePx * 3.4);
        if (el.content.title) {
          pptxSlide.addText(el.content.title, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(titleH),
            fontFace: dna.headingFont,
            fontSize: toPt(titlePx),
            bold: true,
            color: cleanHex(colors.text),
            align: textAlign,
            valign: 'top',
            margin: 0,
          });
          cursorY += titleH + 16;
        }
        if (el.content.subtitle) {
          pptxSlide.addText(el.content.subtitle, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(Math.max(70, innerH * 0.24)),
            fontFace: dna.bodyFont,
            fontSize: toPt(Math.max(19, Math.min(26, titlePx * 0.36))),
            color: cleanHex(colors.muted),
            align: textAlign,
            valign: 'top',
            margin: 0,
          });
        }
        // Native editable CTA buttons
        if (el.content.ctaPrimary) {
          const btnW = 280;
          const btnH = 64;
          const btnY = innerY + innerH - btnH;
          const btnX =
            textAlign === 'center'
              ? innerX + (innerW - (el.content.ctaSecondary ? btnW * 2 + 24 : btnW)) / 2
              : innerX;
          const btnBg = el.fillType === 'accent' ? palette.textOnAccent : palette.accent;
          const btnFg = el.fillType === 'accent' ? palette.accent : palette.textOnAccent;

          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(btnX),
            y: toY(btnY),
            w: toX(btnW),
            h: toY(btnH),
            rectRadius: 0.16,
            fill: { color: cleanHex(btnBg) },
          });
          pptxSlide.addText(el.content.ctaPrimary, {
            x: toX(btnX),
            y: toY(btnY),
            w: toX(btnW),
            h: toY(btnH),
            fontFace: dna.bodyFont,
            fontSize: toPt(21),
            bold: true,
            color: cleanHex(btnFg),
            align: 'center',
            valign: 'middle',
            margin: 0,
          });

          if (el.content.ctaSecondary) {
            const btn2X = btnX + btnW + 24;
            pptxSlide.addShape(pptx.ShapeType.roundRect, {
              x: toX(btn2X),
              y: toY(btnY),
              w: toX(btnW),
              h: toY(btnH),
              rectRadius: 0.16,
              fill: { color: cleanHex(colors.bg || palette.background) },
              line: {
                color: cleanHex(el.fillType === 'accent' ? palette.textOnAccent : palette.border),
                pt: 1.5,
              },
            });
            pptxSlide.addText(el.content.ctaSecondary, {
              x: toX(btn2X),
              y: toY(btnY),
              w: toX(btnW),
              h: toY(btnH),
              fontFace: dna.bodyFont,
              fontSize: toPt(20),
              color: cleanHex(colors.text),
              align: 'center',
              valign: 'middle',
              margin: 0,
            });
          }
        } else if (el.content.author) {
          pptxSlide.addText(el.content.author, {
            x: toX(innerX),
            y: toY(innerY + innerH - 44),
            w: toX(innerW),
            h: toY(44),
            fontFace: dna.bodyFont,
            fontSize: toPt(19),
            color: cleanHex(colors.muted),
            align: textAlign,
            valign: 'bottom',
            margin: 0,
          });
        }
        continue;
      }

      if (el.role === 'metric-kpi' || el.role === 'micro-stat') {
        if (el.content.eyebrow || el.content.metricDelta) {
          pptxSlide.addText(el.content.eyebrow || el.content.metricDelta || '', {
            x: toX(innerX),
            y: toY(innerY),
            w: toX(innerW),
            h: toY(30),
            fontFace: dna.bodyFont,
            fontSize: toPt(16),
            bold: true,
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            margin: 0,
          });
        }
        const valPx = computeAdaptiveFontSize({
          boxW: el.w,
          boxH: el.h * 0.52,
          text: el.content.metricValue || '99%',
          preferredPx: el.role === 'micro-stat' ? 56 : 86,
          minPx: 36,
          maxPx: 108,
          maxLines: 1,
          charWidthFactor: 0.62,
        });
        pptxSlide.addText(el.content.metricValue || '', {
          x: toX(innerX),
          y: toY(innerY + innerH - valPx * 1.4 - 38),
          w: toX(innerW),
          h: toY(valPx * 1.3),
          fontFace: dna.headingFont,
          fontSize: toPt(valPx),
          bold: true,
          color: cleanHex(colors.text),
          valign: 'bottom',
          margin: 0,
        });
        pptxSlide.addText(el.content.metricLabel || '', {
          x: toX(innerX),
          y: toY(innerY + innerH - 38),
          w: toX(innerW),
          h: toY(38),
          fontFace: dna.bodyFont,
          fontSize: toPt(20),
          color: cleanHex(colors.muted),
          valign: 'bottom',
          margin: 0,
        });
        continue;
      }

      if (el.role === 'chart-bars') {
        const bars = el.content.bars || [];
        let cursorY = innerY;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(16),
            bold: true,
            color: cleanHex(colors.accent),
            margin: 0,
          });
          cursorY += 30;
        }
        if (el.content.title) {
          pptxSlide.addText(el.content.title, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(52),
            fontFace: dna.headingFont,
            fontSize: toPt(32),
            bold: true,
            color: cleanHex(colors.text),
            margin: 0,
          });
          cursorY += 68;
        }
        const availH = Math.max(80, innerY + innerH - cursorY);
        const chartKind = el.content.chartKind || 'bar';

        if (chartKind === 'custom-svg' && el.content.customSvgChart?.rawSvg) {
          const boundSvg = bindDataToCustomSvg(
            el.content.customSvgChart,
            bars,
            palette,
            colors.text
          );
          rawSlide.addImage({
            data: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(boundSvg)))}`,
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(availH),
          });
          continue;
        }

        if (chartKind !== 'bar' && chartKind !== 'horizontal-bar' && chartKind !== 'custom-svg') {
          const chartSvg = buildNativeChartSvg({
            kind: chartKind,
            bars,
            width: Math.max(120, Math.round(innerW)),
            height: Math.max(80, Math.round(availH)),
            accent: palette.accent,
            accentSoft: palette.accentSoft,
            border: palette.border,
            textColor: colors.text,
            mutedColor: colors.muted,
            fontFamily: dna.bodyFont,
            isAccentFill: el.fillType === 'accent',
          });
          rawSlide.addImage({
            data: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(chartSvg)))}`,
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(availH),
          });
          continue;
        }

        const rowH = Math.min(72, availH / Math.max(1, bars.length));
        bars.forEach((bar, idx) => {
          const yRow = cursorY + idx * rowH;
          pptxSlide.addText(bar.label, {
            x: toX(innerX),
            y: toY(yRow),
            w: toX(innerW * 0.65),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(18),
            color: cleanHex(colors.text),
            margin: 0,
          });
          pptxSlide.addText(bar.displayValue, {
            x: toX(innerX + innerW * 0.65),
            y: toY(yRow),
            w: toX(innerW * 0.35),
            h: toY(26),
            fontFace: dna.headingFont,
            fontSize: toPt(19),
            bold: true,
            align: 'right',
            color: cleanHex(idx === 0 ? colors.accent : colors.text),
            margin: 0,
          });
          // Track background bar
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(innerX),
            y: toY(yRow + 30),
            w: toX(innerW),
            h: toY(16),
            rectRadius: 0.35,
            fill: { color: cleanHex(palette.border) },
          });
          // Value fill bar (editable vector shape)
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(innerX),
            y: toY(yRow + 30),
            w: toX(Math.max(24, (innerW * Math.min(100, bar.value)) / 100)),
            h: toY(16),
            rectRadius: 0.35,
            fill: { color: cleanHex(idx === 0 ? colors.accent : colors.muted) },
          });
        });
        continue;
      }

      if (el.role === 'chart-progress') {
        const pct = el.content.progressValue ?? 85;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(innerY),
            w: toX(innerW),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(16),
            bold: true,
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            margin: 0,
          });
        }
        pptxSlide.addText(`${pct}%`, {
          x: toX(innerX),
          y: toY(innerY + innerH - 134),
          w: toX(innerW),
          h: toY(72),
          fontFace: dna.headingFont,
          fontSize: toPt(62),
          bold: true,
          color: cleanHex(colors.text),
          margin: 0,
        });
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: toX(innerX),
          y: toY(innerY + innerH - 54),
          w: toX(innerW),
          h: toY(14),
          rectRadius: 0.4,
          fill: { color: cleanHex(palette.border) },
        });
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: toX(innerX),
          y: toY(innerY + innerH - 54),
          w: toX((innerW * pct) / 100),
          h: toY(14),
          rectRadius: 0.4,
          fill: { color: cleanHex(el.fillType === 'accent' ? palette.textOnAccent : palette.accent) },
        });
        pptxSlide.addText(el.content.progressLabel || '', {
          x: toX(innerX),
          y: toY(innerY + innerH - 32),
          w: toX(innerW),
          h: toY(30),
          fontFace: dna.bodyFont,
          fontSize: toPt(18),
          color: cleanHex(colors.muted),
          margin: 0,
        });
        continue;
      }

      if (el.role === 'staircase-kpi') {
        const steps = el.content.staircaseSteps || [];
        let cursorY = innerY;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            color: cleanHex(colors.accent),
            margin: 0,
          });
          cursorY += 36;
        }
        const availH = Math.max(120, innerY + innerH - cursorY);
        const gap = 20;
        const colW = (innerW - gap * Math.max(0, steps.length - 1)) / Math.max(1, steps.length);
        steps.forEach((st, idx) => {
          const isHl = Boolean(st.highlighted || idx === steps.length - 1);
          const barH = Math.max(88, (availH * Math.max(30, Math.min(100, st.heightPct))) / 100);
          const bx = innerX + idx * (colW + gap);
          const by = innerY + innerH - barH;
          const barBg = isHl ? palette.accent : idx % 2 === 0 ? palette.surface : palette.accentSoft;
          const barInk = isHl
            ? palette.textOnAccent
            : idx % 2 === 0
            ? palette.textOnSurface
            : palette.textOnAccentSoft;

          pptxSlide.addShape(
            dna.cornerRadius > 0 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect,
            {
              x: toX(bx),
              y: toY(by),
              w: toX(colW),
              h: toY(barH),
              rectRadius: computeRectRadiusFraction(dna.cornerRadius, colW, barH),
              fill: { color: cleanHex(barBg) },
              line: isHl ? undefined : { color: cleanHex(palette.border), pt: 0.75 },
            }
          );
          pptxSlide.addText(st.value, {
            x: toX(bx + 18),
            y: toY(by + 16),
            w: toX(Math.max(40, colW - 36)),
            h: toY(54),
            fontFace: dna.headingFont,
            fontSize: toPt(44),
            bold: true,
            color: cleanHex(barInk),
            margin: 0,
          });
          pptxSlide.addText(`${st.label}${st.sublabel ? `\n${st.sublabel}` : ''}`, {
            x: toX(bx + 18),
            y: toY(by + barH - 68),
            w: toX(Math.max(40, colW - 36)),
            h: toY(56),
            fontFace: dna.bodyFont,
            fontSize: toPt(17),
            color: cleanHex(barInk),
            valign: 'bottom',
            margin: 0,
          });
        });
        continue;
      }

      if (el.role === 'arc-curve') {
        const milestones = el.content.arcMilestones || [];
        const count = Math.max(2, milestones.length);
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(innerY),
            w: toX(innerW),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            color: cleanHex(colors.accent),
            margin: 0,
          });
        }
        const curveTop = innerY + 46;
        const curveH = Math.max(120, innerH * 0.42);
        const startX = innerX + 36;
        const endX = innerX + innerW - 36;
        const startY = curveTop + curveH - 18;
        const endY = curveTop + 18;
        const ctrlX = innerX + innerW * 0.48;
        const ctrlY = curveTop + curveH * 0.86;
        const pointAt = (t: number) => {
          const omt = 1 - t;
          return {
            x: omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX,
            y: omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY,
          };
        };
        const pts = milestones.map((_, idx) => pointAt(idx / (count - 1)));
        for (let i = 0; i < pts.length - 1; i++) {
          const p1 = pts[i];
          const p2 = pts[i + 1];
          pptxSlide.addShape(pptx.ShapeType.line, {
            x: toX(p1.x),
            y: toY(Math.min(p1.y, p2.y)),
            w: toX(Math.max(1, p2.x - p1.x)),
            h: toY(Math.max(1, Math.abs(p2.y - p1.y))),
            flipV: p2.y < p1.y,
            line: { color: cleanHex(palette.accent), pt: 2.5 },
          });
        }
        pts.forEach((pt, idx) => {
          const isLast = idx === pts.length - 1;
          const d = isLast ? 22 : 16;
          pptxSlide.addShape(pptx.ShapeType.ellipse, {
            x: toX(pt.x - d / 2),
            y: toY(pt.y - d / 2),
            w: toX(d),
            h: toY(d),
            fill: { color: cleanHex(isLast ? palette.accent : palette.background) },
            line: { color: cleanHex(palette.accent), pt: 2 },
          });
        });

        const labelY = curveTop + curveH + 20;
        const colW = innerW / count;
        milestones.forEach((ms, idx) => {
          pptxSlide.addText(
            [
              { text: `${ms.index}\n`, options: { bold: true, fontSize: toPt(15), color: cleanHex(palette.accent), fontFace: dna.bodyFont } },
              { text: `${ms.label}\n`, options: { bold: true, fontSize: toPt(20), color: cleanHex(colors.text), fontFace: dna.headingFont } },
              { text: ms.detail, options: { fontSize: toPt(16), color: cleanHex(colors.muted), fontFace: dna.bodyFont } },
            ],
            {
              x: toX(innerX + idx * colW),
              y: toY(labelY),
              w: toX(colW - 14),
              h: toY(Math.max(80, innerY + innerH - labelY)),
              valign: 'top',
              margin: 0,
            }
          );
        });
        continue;
      }

      if (el.role === 'device-mockup') {
        const variant = el.content.deviceVariant || 'phone';
        const frameW = variant === 'laptop' ? el.w * 0.74 : Math.min(el.w * 0.44, el.h * 0.46);
        const frameH = variant === 'laptop' ? Math.min(el.h * 0.56, frameW * 0.62) : frameW * 1.75;
        const fx = el.x + (el.w - frameW) / 2;
        const fy = el.y + (el.h - frameH) / 2;
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: toX(fx),
          y: toY(fy),
          w: toX(frameW),
          h: toY(frameH),
          rectRadius: 0.1,
          fill: { color: cleanHex(palette.surface) },
          line: { color: cleanHex(palette.textOnSurface), pt: 2 },
        });
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: toX(fx + 18),
          y: toY(fy + 32),
          w: toX(Math.max(40, frameW - 36)),
          h: toY(Math.max(40, frameH * 0.36)),
          rectRadius: 0.08,
          fill: { color: cleanHex(palette.accent) },
        });
        pptxSlide.addText(el.content.subtitle || 'Editable Device Mockup', {
          x: toX(innerX),
          y: toY(innerY + innerH - 36),
          w: toX(innerW),
          h: toY(32),
          fontFace: dna.headingFont,
          fontSize: toPt(18),
          bold: true,
          color: cleanHex(colors.text),
          margin: 0,
        });
        continue;
      }

      if (el.role === 'icon-feature-card') {
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: toX(innerX),
          y: toY(innerY),
          w: toX(48),
          h: toY(48),
          rectRadius: 0.2,
          fill: { color: cleanHex(el.fillType === 'accent' ? palette.textOnAccent : palette.accentSoft) },
        });
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX + 60),
            y: toY(innerY + 10),
            w: toX(Math.max(40, innerW - 60)),
            h: toY(28),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            align: 'right',
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            margin: 0,
          });
        }
        pptxSlide.addText(el.content.title || '', {
          x: toX(innerX),
          y: toY(innerY + innerH - (el.content.body ? 124 : 56)),
          w: toX(innerW),
          h: toY(52),
          fontFace: dna.headingFont,
          fontSize: toPt(26),
          bold: true,
          color: cleanHex(colors.text),
          valign: 'bottom',
          margin: 0,
        });
        if (el.content.body) {
          pptxSlide.addText(el.content.body, {
            x: toX(innerX),
            y: toY(innerY + innerH - 68),
            w: toX(innerW),
            h: toY(68),
            fontFace: dna.bodyFont,
            fontSize: toPt(18),
            color: cleanHex(colors.muted),
            valign: 'bottom',
            margin: 0,
          });
        }
        continue;
      }

      if (el.role === 'big-stat-mosaic') {
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(innerY),
            w: toX(innerW),
            h: toY(28),
            fontFace: dna.bodyFont,
            fontSize: toPt(16),
            bold: true,
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            margin: 0,
          });
        }
        const giantPx = computeAdaptiveFontSize({
          boxW: el.w,
          boxH: el.h * 0.56,
          text: el.content.metricValue || '84%',
          preferredPx: 140,
          minPx: 54,
          maxPx: 168,
          maxLines: 1,
          charWidthFactor: 0.62,
        });
        pptxSlide.addText(el.content.metricValue || '84%', {
          x: toX(innerX),
          y: toY(innerY + innerH * 0.22),
          w: toX(innerW),
          h: toY(innerH * 0.55),
          fontFace: dna.headingFont,
          fontSize: toPt(giantPx),
          bold: true,
          color: cleanHex(colors.text),
          valign: 'middle',
          margin: 0,
        });
        if (el.content.metricLabel) {
          pptxSlide.addText(el.content.metricLabel, {
            x: toX(innerX),
            y: toY(innerY + innerH - 44),
            w: toX(innerW),
            h: toY(42),
            fontFace: dna.bodyFont,
            fontSize: toPt(20),
            color: cleanHex(colors.muted),
            valign: 'bottom',
            margin: 0,
          });
        }
        continue;
      }

      if (el.role === 'media-placeholder') {
        if (el.content.customImageDataUrl && el.content.customImageDataUrl.startsWith('data:image/')) {
          const isPortraitCutout = el.content.mediaStyle === 'portrait-cutout';
          const fitMode: 'cover' | 'contain' =
            el.photoFit === 'contain' || (isPortraitCutout && !el.photoFit)
              ? 'contain'
              : 'cover';
          if (hasActiveCrop(el.crop) && el.crop) {
            const croppedPng = await renderCroppedImageDataUrlForExport(
              el.content.customImageDataUrl,
              el.crop,
              el.w,
              el.h,
              fitMode,
              isPortraitCutout && !el.photoFit
            );
            pptxSlide.addImage({
              data: croppedPng,
              x: toX(el.x),
              y: toY(el.y),
              w: toX(el.w),
              h: toY(el.h),
            });
          } else {
            pptxSlide.addImage({
              data: el.content.customImageDataUrl,
              x: toX(el.x),
              y: toY(el.y),
              w: toX(el.w),
              h: toY(el.h),
              sizing: {
                type: fitMode,
                w: toX(el.w),
                h: toY(el.h),
              },
            });
          }
          continue;
        }
        if (el.content.mediaStyle === 'portrait-cutout') {
          pptxSlide.addShape(pptx.ShapeType.ellipse, {
            x: toX(el.x + el.w * 0.32),
            y: toY(el.y + el.h * 0.18),
            w: toX(el.w * 0.36),
            h: toY(el.h * 0.44),
            fill: { color: cleanHex(palette.accent), transparency: 85 },
            line: { color: cleanHex(palette.accent), dashType: 'dash', pt: 1.2 },
          });
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(el.x + el.w * 0.14),
            y: toY(el.y + el.h * 0.68),
            w: toX(el.w * 0.72),
            h: toY(el.h * 0.32),
            rectRadius: 0.4,
            fill: { color: cleanHex(palette.accent), transparency: 85 },
            line: { color: cleanHex(palette.accent), dashType: 'dash', pt: 1.2 },
          });
          pptxSlide.addText(el.content.mediaLabel || 'Drop Portrait Cutout PNG', {
            x: toX(el.x + el.w * 0.16),
            y: toY(el.y + el.h * 0.78),
            w: toX(el.w * 0.68),
            h: toY(44),
            fontFace: dna.bodyFont,
            fontSize: toPt(18),
            color: cleanHex(palette.mutedOnSurface),
            align: 'center',
            valign: 'middle',
            margin: 0,
          });
          continue;
        }
        // Native editable dashed inner frame + accent motif + label for Canva drag-and-drop replacement
        const framePad = 24;
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: toX(el.x + framePad),
          y: toY(el.y + framePad + 32),
          w: toX(el.w - framePad * 2),
          h: toY(el.h - framePad * 2 - 72),
          rectRadius: 0.04,
          fill: { color: cleanHex(palette.surface) },
          line: { color: cleanHex(palette.border), dashType: 'dash', pt: 1.2 },
        });
        pptxSlide.addText(el.content.eyebrow || 'IMAGE PLACEHOLDER', {
          x: toX(el.x + framePad),
          y: toY(el.y + 18),
          w: toX(el.w - framePad * 2),
          h: toY(28),
          fontFace: dna.bodyFont,
          fontSize: toPt(15),
          bold: true,
          color: cleanHex(palette.accent),
          margin: 0,
        });
        pptxSlide.addText(
          `${el.content.mediaLabel || 'Visual Zone'}\n(${el.content.mediaRatio || '16:9'} · Replace in Canva)`,
          {
            x: toX(el.x + framePad),
            y: toY(el.y + el.h * 0.42),
            w: toX(el.w - framePad * 2),
            h: toY(84),
            fontFace: dna.bodyFont,
            fontSize: toPt(20),
            color: cleanHex(palette.mutedOnSurface),
            align: 'center',
            valign: 'middle',
            margin: 0,
          }
        );
        continue;
      }

      if (el.role === 'illustration-frame') {
        const prims = el.content.primitives || [];
        for (const p of prims) {
          const fillHex =
            p.colorRole === 'accent'
              ? palette.accent
              : p.colorRole === 'accentSoft'
              ? palette.accentSoft
              : p.colorRole === 'surfaceAlt'
              ? palette.surface
              : p.colorRole === 'border'
              ? palette.border
              : colors.text;
          const shapeKind =
            p.kind === 'circle'
              ? pptx.ShapeType.ellipse
              : p.kind === 'pill'
              ? pptx.ShapeType.roundRect
              : pptx.ShapeType.rect;
          pptxSlide.addShape(shapeKind, {
            x: toX(el.x + p.nx * el.w),
            y: toY(el.y + p.ny * el.h),
            w: toX(p.nw * el.w),
            h: toY(p.nh * el.h),
            fill: {
              color: cleanHex(fillHex),
              transparency: Math.round((1 - p.opacity) * 100),
            },
          });
        }
        continue;
      }

      if (el.role === 'connector-rail') {
        const orientation = el.content.railOrientation || 'horizontal';
        const nodes = el.content.railNodes || [0.1, 0.5, 0.9];
        const activeIdx = el.content.railActiveIndex ?? nodes.length - 1;
        const firstPos = nodes[0] ?? 0.1;
        const lastPos = nodes[nodes.length - 1] ?? 0.9;

        if (orientation === 'horizontal') {
          const lineY = el.y + el.h / 2;
          pptxSlide.addShape(pptx.ShapeType.line, {
            x: toX(el.x + firstPos * el.w),
            y: toY(lineY),
            w: toX((lastPos - firstPos) * el.w),
            h: 0,
            line: { color: cleanHex(palette.accent), pt: 2.2 },
          });
          nodes.forEach((pos, idx) => {
            const isAct = idx === activeIdx;
            const d = isAct ? 22 : 18;
            pptxSlide.addShape(pptx.ShapeType.ellipse, {
              x: toX(el.x + pos * el.w - d / 2),
              y: toY(lineY - d / 2),
              w: toX(d),
              h: toY(d),
              fill: { color: cleanHex(isAct ? palette.accent : palette.background) },
              line: { color: cleanHex(palette.accent), pt: 2 },
            });
          });
        } else {
          const lineX = el.x + el.w / 2;
          pptxSlide.addShape(pptx.ShapeType.line, {
            x: toX(lineX),
            y: toY(el.y + firstPos * el.h),
            w: 0,
            h: toY((lastPos - firstPos) * el.h),
            line: { color: cleanHex(palette.accent), pt: 2.2 },
          });
          nodes.forEach((pos, idx) => {
            const isAct = idx === activeIdx;
            const d = isAct ? 22 : 18;
            pptxSlide.addShape(pptx.ShapeType.ellipse, {
              x: toX(lineX - d / 2),
              y: toY(el.y + pos * el.h - d / 2),
              w: toX(d),
              h: toY(d),
              fill: { color: cleanHex(isAct ? palette.accent : palette.background) },
              line: { color: cleanHex(palette.accent), pt: 2 },
            });
          });
        }
        continue;
      }

      if (el.role === 'gantt-track') {
        const cols = el.content.ganttColumns || ['Q1', 'Q2', 'Q3', 'Q4'];
        const rows = el.content.ganttRows || [];
        const labelW = innerW * 0.34;
        const trackX = innerX + labelW + 24;
        const trackW = innerW - labelW - 24;

        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(innerY),
            w: toX(labelW),
            h: toY(28),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            color: cleanHex(colors.accent),
            margin: 0,
          });
        }
        const colW = trackW / cols.length;
        cols.forEach((c, ci) => {
          pptxSlide.addText(c, {
            x: toX(trackX + ci * colW),
            y: toY(innerY),
            w: toX(colW),
            h: toY(28),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            color: cleanHex(colors.muted),
            margin: 0,
          });
        });

        const startY = innerY + 48;
        const rowH = Math.min(110, (innerH - 52) / Math.max(1, rows.length));
        rows.forEach((row, rIdx) => {
          const ry = startY + rIdx * rowH;
          pptxSlide.addText(`${row.phase}   ${row.title}`, {
            x: toX(innerX),
            y: toY(ry + 8),
            w: toX(labelW),
            h: toY(40),
            fontFace: dna.headingFont,
            fontSize: toPt(20),
            bold: true,
            color: cleanHex(colors.text),
            valign: 'middle',
            margin: 0,
          });
          // Track slot background
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(trackX),
            y: toY(ry + 8),
            w: toX(trackW),
            h: toY(40),
            rectRadius: 0.16,
            fill: { color: cleanHex(palette.surfaceAlt) },
          });
          // Native editable phase duration bar
          const barX = trackX + (trackW * row.startPct) / 100;
          const barW = Math.max(48, (trackW * row.spanPct) / 100);
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(barX),
            y: toY(ry + 12),
            w: toX(barW),
            h: toY(32),
            rectRadius: 0.16,
            fill: { color: cleanHex(row.highlighted ? palette.accent : palette.accentSoft) },
          });
          pptxSlide.addText(row.tag, {
            x: toX(barX + 10),
            y: toY(ry + 12),
            w: toX(Math.max(24, barW - 20)),
            h: toY(32),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            color: cleanHex(row.highlighted ? palette.textOnAccent : palette.textOnAccentSoft),
            valign: 'middle',
            margin: 0,
          });
        });
        continue;
      }

      if (el.role === 'funnel-stage') {
        const stages = el.content.funnelStages || [];
        let cursorY = innerY;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            color: cleanHex(colors.accent),
            margin: 0,
          });
          cursorY += 30;
        }
        if (el.content.title) {
          pptxSlide.addText(el.content.title, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(46),
            fontFace: dna.headingFont,
            fontSize: toPt(32),
            bold: true,
            color: cleanHex(colors.text),
            margin: 0,
          });
          cursorY += 58;
        }
        const rowH = Math.min(104, (innerY + innerH - cursorY) / Math.max(1, stages.length));
        stages.forEach((st, idx) => {
          const ry = cursorY + idx * rowH;
          const isAccent = idx === 0 || idx === stages.length - 1;
          pptxSlide.addText(`${st.stage}  ·  ${st.note}`, {
            x: toX(innerX),
            y: toY(ry),
            w: toX(innerW),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(17),
            color: cleanHex(colors.text),
            margin: 0,
          });
          const barW = Math.max(120, (innerW * st.pct) / 100);
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(innerX),
            y: toY(ry + 28),
            w: toX(barW),
            h: toY(36),
            rectRadius: 0.16,
            fill: { color: cleanHex(isAccent ? palette.accent : palette.accentSoft) },
          });
          pptxSlide.addText(st.value, {
            x: toX(innerX + 12),
            y: toY(ry + 28),
            w: toX(barW - 24),
            h: toY(36),
            fontFace: dna.headingFont,
            fontSize: toPt(18),
            bold: true,
            color: cleanHex(isAccent ? palette.textOnAccent : palette.textOnAccentSoft),
            valign: 'middle',
            margin: 0,
          });
        });
        continue;
      }

      if (el.role === 'comparison-table') {
        const headers = el.content.tableHeaders || ['Criteria', 'Option A', 'Option B'];
        const rows = el.content.tableRows || [];
        let cursorY = innerY;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(26),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            color: cleanHex(colors.accent),
            margin: 0,
          });
          cursorY += 34;
        }
        const colW = innerW / headers.length;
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
            : null;
        const hdrFg =
          tStyle.headerVariant === 'accent'
            ? palette.textOnAccent
            : tStyle.headerVariant === 'tinted'
            ? palette.textOnAccentSoft
            : colors.text;
        if (hdrBg) {
          rawSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(42),
            rectRadius: 0.08,
            fill: { color: cleanHex(hdrBg) },
            line: { type: 'none' },
          });
        }
        headers.forEach((h, i) => {
          pptxSlide.addText(h, {
            x: toX(innerX + i * colW + 8),
            y: toY(cursorY + 2),
            w: toX(colW - 16),
            h: toY(38),
            fontFace: dna.headingFont,
            fontSize: toPt(20),
            bold: true,
            color: cleanHex(
              tStyle.headerVariant === 'minimal' && i === headers.length - 1 ? colors.accent : hdrFg
            ),
            valign: 'middle',
            margin: 0,
          });
        });
        cursorY += 46;
        const rowH = Math.min(92, (innerY + innerH - cursorY) / Math.max(1, rows.length));
        rows.forEach((r, rIdx) => {
          const ry = cursorY + rIdx * rowH;
          if (tStyle.striped && rIdx % 2 === 1) {
            rawSlide.addShape(pptx.ShapeType.rect, {
              x: toX(innerX),
              y: toY(ry),
              w: toX(innerW),
              h: toY(rowH),
              fill: { color: cleanHex(palette.surfaceAlt), transparency: 45 },
              line: { type: 'none' },
            });
          }
          if (tStyle.bordered !== false) {
            pptxSlide.addShape(pptx.ShapeType.line, {
              x: toX(innerX),
              y: toY(ry),
              w: toX(innerW),
              h: 0,
              line: { color: cleanHex(palette.border), pt: 0.75 },
            });
          }
          pptxSlide.addText(r.criterion, {
            x: toX(innerX + 8),
            y: toY(ry + 10),
            w: toX(colW - 16),
            h: toY(rowH - 16),
            fontFace: dna.headingFont,
            fontSize: toPt(19),
            bold: true,
            color: cleanHex(colors.text),
            valign: 'middle',
            margin: 0,
          });
          r.values.slice(0, headers.length - 1).forEach((val, vIdx) => {
            pptxSlide.addText(val, {
              x: toX(innerX + (vIdx + 1) * colW),
              y: toY(ry + 10),
              w: toX(colW - 12),
              h: toY(rowH - 16),
              fontFace: dna.bodyFont,
              fontSize: toPt(18),
              bold: vIdx === headers.length - 2,
              color: cleanHex(vIdx === headers.length - 2 ? colors.text : colors.muted),
              valign: 'middle',
              margin: 0,
            });
          });
        });
        continue;
      }

      if (el.role === 'list-agenda') {
        const items = el.content.agendaItems || [];
        let cursorY = innerY;
        if (el.content.title) {
          pptxSlide.addText(el.content.title, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(56),
            fontFace: dna.headingFont,
            fontSize: toPt(36),
            bold: true,
            color: cleanHex(colors.text),
            margin: 0,
          });
          cursorY += 72;
        }
        const rowH = Math.min(115, (innerY + innerH - cursorY) / Math.max(1, items.length));
        items.forEach((item, idx) => {
          const ry = cursorY + idx * rowH;
          pptxSlide.addText(item.number, {
            x: toX(innerX),
            y: toY(ry),
            w: toX(64),
            h: toY(40),
            fontFace: dna.headingFont,
            fontSize: toPt(26),
            bold: true,
            color: cleanHex(colors.accent),
            margin: 0,
          });
          pptxSlide.addText(
            [
              { text: `${item.title}\n`, options: { bold: true, fontSize: toPt(22), color: cleanHex(colors.text), fontFace: dna.headingFont } },
              { text: item.detail, options: { fontSize: toPt(17), color: cleanHex(colors.muted), fontFace: dna.bodyFont } },
            ],
            {
              x: toX(innerX + 74),
              y: toY(ry),
              w: toX(innerW - 74),
              h: toY(rowH - 8),
              valign: 'top',
              margin: 0,
            }
          );
        });
        continue;
      }

      if (el.role === 'comparison-col') {
        let cursorY = innerY;
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(28),
            fontFace: dna.bodyFont,
            fontSize: toPt(16),
            bold: true,
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            margin: 0,
          });
          cursorY += 34;
        }
        if (el.content.title) {
          pptxSlide.addText(el.content.title, {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(64),
            fontFace: dna.headingFont,
            fontSize: toPt(34),
            bold: true,
            color: cleanHex(colors.text),
            margin: 0,
          });
          cursorY += 80;
        }
        const bullets = el.content.bullets || [];
        pptxSlide.addText(
          bullets.map((b, i) => ({
            text: `0${i + 1}   ${b}`,
            options: { breakLine: i < bullets.length - 1, paraSpaceAfter: 14 },
          })),
          {
            x: toX(innerX),
            y: toY(cursorY),
            w: toX(innerW),
            h: toY(Math.max(80, innerY + innerH - cursorY)),
            fontFace: dna.bodyFont,
            fontSize: toPt(20),
            color: cleanHex(colors.text),
            valign: 'top',
            margin: 0,
          }
        );
        continue;
      }

      if (el.role === 'timeline-step') {
        pptxSlide.addText(el.content.stepIndex || '01', {
          x: toX(innerX),
          y: toY(innerY),
          w: toX(innerW * 0.4),
          h: toY(48),
          fontFace: dna.headingFont,
          fontSize: toPt(38),
          bold: true,
          color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
          margin: 0,
        });
        if (el.content.stepDate) {
          pptxSlide.addText(el.content.stepDate, {
            x: toX(innerX + innerW * 0.4),
            y: toY(innerY + 8),
            w: toX(innerW * 0.6),
            h: toY(28),
            fontFace: dna.bodyFont,
            fontSize: toPt(15),
            bold: true,
            align: 'right',
            color: cleanHex(colors.muted),
            margin: 0,
          });
        }
        pptxSlide.addText(el.content.title || '', {
          x: toX(innerX),
          y: toY(innerY + innerH - (el.content.body ? 136 : 64)),
          w: toX(innerW),
          h: toY(54),
          fontFace: dna.headingFont,
          fontSize: toPt(28),
          bold: true,
          color: cleanHex(colors.text),
          valign: 'bottom',
          margin: 0,
        });
        if (el.content.body) {
          pptxSlide.addText(el.content.body, {
            x: toX(innerX),
            y: toY(innerY + innerH - 76),
            w: toX(innerW),
            h: toY(76),
            fontFace: dna.bodyFont,
            fontSize: toPt(18),
            color: cleanHex(colors.muted),
            valign: 'bottom',
            margin: 0,
          });
        }
        continue;
      }

      if (el.role === 'quote-block') {
        if (el.content.eyebrow) {
          pptxSlide.addText(el.content.eyebrow, {
            x: toX(innerX),
            y: toY(innerY),
            w: toX(innerW),
            h: toY(28),
            fontFace: dna.bodyFont,
            fontSize: toPt(17),
            bold: true,
            color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
            margin: 0,
          });
        }
        const quotePx = computeAdaptiveFontSize({
          boxW: el.w,
          boxH: el.h * 0.56,
          text: el.content.title || '',
          preferredPx: typeScale.h1,
          minPx: 30,
          maxPx: 60,
          maxLines: 5,
        });
        pptxSlide.addText(el.content.title || '', {
          x: toX(innerX),
          y: toY(innerY + 56),
          w: toX(innerW),
          h: toY(Math.max(120, innerH - 140)),
          fontFace: dna.headingFont,
          fontSize: toPt(quotePx),
          bold: true,
          color: cleanHex(colors.text),
          valign: 'middle',
          margin: 0,
        });
        pptxSlide.addText(
          `${el.content.author || ''}${el.content.authorRole ? ` — ${el.content.authorRole}` : ''}`,
          {
            x: toX(innerX),
            y: toY(innerY + innerH - 48),
            w: toX(innerW),
            h: toY(44),
            fontFace: dna.bodyFont,
            fontSize: toPt(20),
            color: cleanHex(colors.muted),
            valign: 'bottom',
            margin: 0,
          }
        );
        continue;
      }

      if (el.role === 'divider-numeral') {
        pptxSlide.addText(el.content.stepIndex || '01', {
          x: toX(innerX),
          y: toY(innerY + innerH * 0.25),
          w: toX(innerW),
          h: toY(innerH * 0.65),
          fontFace: dna.headingFont,
          fontSize: toPt(Math.min(180, el.h * 0.45)),
          bold: true,
          color: cleanHex(colors.text),
          valign: 'bottom',
          margin: 0,
        });
        continue;
      }

      if (el.role === 'brand-logo') {
        pptxSlide.addText(el.content.eyebrow || 'LOGO CLEAR SPACE', {
          x: toX(innerX),
          y: toY(innerY),
          w: toX(innerW),
          h: toY(28),
          fontFace: dna.bodyFont,
          fontSize: toPt(16),
          bold: true,
          color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
          margin: 0,
        });
        pptxSlide.addShape(pptx.ShapeType.rect, {
          x: toX(innerX + innerW * 0.14),
          y: toY(innerY + innerH * 0.28),
          w: toX(innerW * 0.72),
          h: toY(innerH * 0.42),
          line: {
            color: cleanHex(el.fillType === 'accent' ? palette.textOnAccent : palette.accent),
            dashType: 'dash',
            pt: 1.5,
          },
        });
        pptxSlide.addText(el.content.brandName || 'MODULA', {
          x: toX(innerX + innerW * 0.14),
          y: toY(innerY + innerH * 0.28),
          w: toX(innerW * 0.72),
          h: toY(innerH * 0.42),
          fontFace: dna.headingFont,
          fontSize: toPt(56),
          bold: true,
          align: 'center',
          valign: 'middle',
          color: cleanHex(colors.text),
          margin: 0,
        });
        continue;
      }

      if (el.role === 'brand-swatches') {
        const swatches = el.content.swatches || [];
        pptxSlide.addText(el.content.eyebrow || 'COLOR PALETTE', {
          x: toX(innerX),
          y: toY(innerY),
          w: toX(innerW),
          h: toY(28),
          fontFace: dna.bodyFont,
          fontSize: toPt(16),
          bold: true,
          color: cleanHex(colors.accent),
          margin: 0,
        });
        const gap = 16;
        const swW = (innerW - gap * Math.max(0, swatches.length - 1)) / Math.max(1, swatches.length);
        const swY = innerY + 44;
        const swH = Math.max(80, innerH - 48);
        swatches.forEach((sw, i) => {
          const sx = innerX + i * (swW + gap);
          const ink =
            contrastRatio(sw.hex, '#FFFFFF') >= contrastRatio(sw.hex, '#111315')
              ? 'FFFFFF'
              : '111315';
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toX(sx),
            y: toY(swY),
            w: toX(swW),
            h: toY(swH),
            rectRadius: 0.08,
            fill: { color: cleanHex(sw.hex) },
            line: { color: cleanHex(palette.border), pt: 0.75 },
          });
          pptxSlide.addText(`${sw.label}\n${sw.hex}\n${sw.role}`, {
            x: toX(sx + 12),
            y: toY(swY + 12),
            w: toX(Math.max(30, swW - 24)),
            h: toY(Math.max(40, swH - 24)),
            fontFace: dna.bodyFont,
            fontSize: toPt(16),
            color: ink,
            valign: 'bottom',
            margin: 0,
          });
        });
        continue;
      }

      if (el.role === 'brand-type' || el.role === 'brand-grid') {
        pptxSlide.addText(el.content.eyebrow || '', {
          x: toX(innerX),
          y: toY(innerY),
          w: toX(innerW),
          h: toY(28),
          fontFace: dna.bodyFont,
          fontSize: toPt(16),
          bold: true,
          color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
          margin: 0,
        });
        if (el.role === 'brand-type') {
          pptxSlide.addText('Aa', {
            x: toX(innerX),
            y: toY(innerY + 42),
            w: toX(innerW * 0.35),
            h: toY(110),
            fontFace: dna.headingFont,
            fontSize: toPt(86),
            bold: true,
            color: cleanHex(colors.text),
            margin: 0,
          });
          pptxSlide.addText(`${el.content.title || ''}\n${el.content.subtitle || ''}`, {
            x: toX(innerX + innerW * 0.36),
            y: toY(innerY + 52),
            w: toX(innerW * 0.64),
            h: toY(100),
            fontFace: dna.bodyFont,
            fontSize: toPt(20),
            color: cleanHex(colors.text),
            margin: 0,
          });
        } else {
          // 12 editable grid column strips
          const colGap = 6;
          const colW = (innerW - colGap * 11) / 12;
          for (let c = 0; c < 12; c++) {
            pptxSlide.addShape(pptx.ShapeType.rect, {
              x: toX(innerX + c * (colW + colGap)),
              y: toY(innerY + 42),
              w: toX(colW),
              h: toY(Math.max(40, innerH - 120)),
              fill: {
                color: cleanHex(el.fillType === 'accent' ? palette.textOnAccent : palette.accentSoft),
                transparency: el.fillType === 'accent' ? 75 : 0,
              },
            });
          }
          pptxSlide.addText(`${el.content.title || ''} · ${el.content.subtitle || ''}`, {
            x: toX(innerX),
            y: toY(innerY + innerH - 54),
            w: toX(innerW),
            h: toY(50),
            fontFace: dna.headingFont,
            fontSize: toPt(20),
            bold: true,
            color: cleanHex(colors.text),
            valign: 'bottom',
            margin: 0,
          });
        }
        continue;
      }

      // Default Text Card
      let cursorY = innerY;
      if (el.content.eyebrow) {
        pptxSlide.addText(el.content.eyebrow, {
          x: toX(innerX),
          y: toY(cursorY),
          w: toX(innerW),
          h: toY(28),
          fontFace: dna.bodyFont,
          fontSize: toPt(16),
          bold: true,
          color: cleanHex(el.fillType === 'accent' ? colors.text : colors.accent),
          margin: 0,
        });
        cursorY += 34;
      }
      if (el.content.title) {
        const tPx = computeAdaptiveFontSize({
          boxW: el.w,
          boxH: el.h * 0.35,
          text: el.content.title,
          preferredPx: typeScale.h2,
          minPx: 24,
          maxPx: 40,
          maxLines: 2,
        });
        pptxSlide.addText(el.content.title, {
          x: toX(innerX),
          y: toY(cursorY),
          w: toX(innerW),
          h: toY(Math.min(110, tPx * 2.5)),
          fontFace: dna.headingFont,
          fontSize: toPt(tPx),
          bold: true,
          color: cleanHex(colors.text),
          valign: 'top',
          margin: 0,
        });
      }
      if (el.content.body) {
        pptxSlide.addText(el.content.body, {
          x: toX(innerX),
          y: toY(innerY + innerH - Math.min(130, innerH * 0.45)),
          w: toX(innerW),
          h: toY(Math.min(130, innerH * 0.45)),
          fontFace: dna.bodyFont,
          fontSize: toPt(el.h < 260 ? 18 : 21),
          color: cleanHex(colors.muted),
          valign: 'bottom',
          margin: 0,
        });
      }
    }

    // Flexible Slide Page Number overlay (when enabled for this slide)
    const pageNumText = deckPageNumbers[slide.id];
    if (pageNumText) {
      const pos = slide.pageNumber?.position || 'bottom-right';
      const isTop = pos.startsWith('top-');
      const isLeft = pos.endsWith('-left');
      const isCenter = pos.endsWith('-center');
      const boxW = 240;
      const boxH = 36;
      const marginX = 48;
      const marginY = 24;
      const px = isLeft
        ? marginX
        : isCenter
        ? Math.round((slideDims.width - boxW) / 2)
        : slideDims.width - marginX - boxW;
      const py = isTop ? marginY : slideDims.height - marginY - boxH;
      rawSlide.addText(pageNumText, {
        x: toX(px),
        y: toY(py),
        w: toX(boxW),
        h: toY(boxH),
        fontFace: 'IBM Plex Mono',
        fontSize: 10,
        bold: true,
        color: cleanHex(palette.mutedOnBg),
        align: isLeft ? 'left' : isCenter ? 'center' : 'right',
        valign: 'middle',
        margin: 0,
      });
    }
  }

  await pptx.writeFile({ fileName });
}
