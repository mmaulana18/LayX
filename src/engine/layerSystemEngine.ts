import { GeneratedSlide, LayoutElement } from '../types/layout';

/**
 * Determines whether a LayoutElement combines a visible background box AND text content
 * that can be cleanly detached into independent Background Box + Text Layer(s).
 */
export function canDetachBoxAndText(el: LayoutElement): boolean {
  if (el.boxMode === 'photo-frame' || el.boxMode === 'color-palette') return false;
  if (
    el.role === 'free-icon' ||
    el.role === 'custom-svg' ||
    el.role === 'chart-bars' ||
    el.role === 'chart-progress' ||
    el.role === 'comparison-table' ||
    el.role === 'connector-rail' ||
    el.role === 'media-placeholder' ||
    el.role === 'illustration-frame' ||
    el.role === 'device-mockup' ||
    el.role === 'arc-curve' ||
    el.role === 'staircase-kpi' ||
    el.role === 'gantt-track' ||
    el.role === 'funnel-stage' ||
    el.role === 'brand-swatches' ||
    el.role === 'brand-grid'
  ) {
    return false;
  }

  const hasVisibleBox =
    el.fillType !== 'none' ||
    Boolean(el.customBgHex) ||
    Boolean(el.gradient && el.gradient.stops && el.gradient.stops.length >= 2);
  if (!hasVisibleBox) return false;

  const c = el.content || {};
  const hasAnyText = Boolean(
    c.eyebrow ||
      c.title ||
      c.subtitle ||
      c.body ||
      c.metricValue ||
      c.metricLabel ||
      c.metricDelta ||
      c.author ||
      c.authorRole ||
      c.ctaPrimary ||
      c.ctaSecondary ||
      c.stepIndex ||
      c.stepDate ||
      (c.bullets && c.bullets.length > 0) ||
      (c.agendaItems && c.agendaItems.length > 0)
  );
  return hasAnyText;
}

function getInkToneForFill(fillType: LayoutElement['fillType']): LayoutElement['inkTone'] {
  if (fillType === 'accent') return 'accent';
  if (fillType === 'accentSoft') return 'accentSoft';
  return 'surface';
}

/**
 * Detaches a single composite card element into:
 * 1) Background Box Layer (exact x, y, w, h, fillType, customBgHex, gradient, cornerRadius, effects)
 * 2) Tightly bounded Text Layer(s) sitting above the box so clicking empty card area selects the box,
 *    clicking text selects the text, and inserting/ordering images between box and text works naturally!
 */
export function detachElementIntoSeparateLayers(
  el: LayoutElement,
  baseZ = 1
): LayoutElement[] {
  if (!canDetachBoxAndText(el)) {
    return [el];
  }

  const padX = Math.max(20, Math.min(36, Math.round(el.w * 0.065)));
  const padY = Math.max(18, Math.min(34, Math.round(el.h * 0.065)));
  const innerX = Math.round(el.x + padX);
  const innerW = Math.max(80, Math.round(el.w - padX * 2));
  const inkTone = el.inkTone || getInkToneForFill(el.fillType);

  // 1. Background Box Shape Layer (pure box, zero text)
  const bgLayer: LayoutElement = {
    ...el,
    id: `${el.id}__box`,
    role: 'text-card',
    hierarchyTag: `${el.hierarchyTag} · Box`,
    layerName: el.layerName ? `${el.layerName} (Box)` : `${el.hierarchyTag} Box`,
    zIndex: el.zIndex !== undefined ? el.zIndex : baseZ,
    content: {},
  };

  const result: LayoutElement[] = [bgLayer];
  const c = el.content;

  // Special clean split for Stat / KPI cards: optional top-right delta/badge + bottom stat text block
  if (el.role === 'metric-kpi' || el.role === 'micro-stat' || el.role === 'big-stat-mosaic') {
    if (c.metricDelta || c.eyebrow) {
      const badgeW = Math.min(innerW, Math.max(120, Math.round(innerW * 0.65)));
      result.push({
        id: `${el.id}__badge`,
        x: Math.round(el.x + el.w - padX - badgeW),
        y: Math.round(el.y + padY),
        w: badgeW,
        h: Math.max(36, Math.min(54, Math.round(el.h * 0.14))),
        tier: 'micro',
        role: 'header',
        hierarchyTag: 'Badge',
        layerName: c.metricDelta || c.eyebrow || 'Badge Text',
        fillType: 'none',
        inkTone,
        textColorOverride: el.textColorOverride,
        weightScore: 0.4,
        align: 'right',
        freeform: true,
        zIndex: (bgLayer.zIndex ?? baseZ) + 1,
        fontScale: 0.82,
        headingFontOverride: el.headingFontOverride,
        bodyFontOverride: el.bodyFontOverride,
        content: {
          eyebrow: c.metricDelta || c.eyebrow,
        },
      });
    }

    const statH = Math.max(100, Math.min(Math.round(el.h * 0.56), 230));
    const statY = Math.max(
      Math.round(el.y + padY + (c.metricDelta || c.eyebrow ? 44 : 0)),
      Math.round(el.y + el.h - padY - statH)
    );
    result.push({
      id: `${el.id}__text`,
      x: innerX,
      y: statY,
      w: innerW,
      h: Math.max(88, Math.round(el.y + el.h - padY - statY)),
      tier: el.tier,
      role: el.role,
      hierarchyTag: 'Stat Text',
      layerName: c.metricValue ? `${c.metricValue} ${c.metricLabel || ''}`.trim() : 'Stat Text',
      fillType: 'none',
      inkTone,
      textColorOverride: el.textColorOverride,
      weightScore: el.weightScore,
      align: el.align,
      vAlign: 'bottom',
      freeform: true,
      zIndex: (bgLayer.zIndex ?? baseZ) + 2,
      fontScale: el.fontScale,
      headingFontOverride: el.headingFontOverride,
      bodyFontOverride: el.bodyFontOverride,
      textTransform: el.textTransform,
      fontWeightOverride: el.fontWeightOverride,
      fontStyleOverride: el.fontStyleOverride,
      textDecorationOverride: el.textDecorationOverride,
      letterSpacingOverride: el.letterSpacingOverride,
      lineHeightOverride: el.lineHeightOverride,
      content: {
        metricValue: c.metricValue,
        metricLabel: c.metricLabel,
        title: c.title,
        subtitle: c.subtitle,
        body: c.body,
      },
    });
    return result;
  }

  // Hero / Large Text Cards: split top headline/eyebrow + lower body/CTA when tall enough so background stays clickable!
  const isHeroLike = (el.role === 'hero-text' || el.role === 'text-card' || el.role === 'cta-block') && el.h >= 340;
  const hasTopBlock = Boolean(c.eyebrow || c.title || c.subtitle);
  const hasBottomBlock = Boolean(c.body || c.author || c.ctaPrimary || (c.bullets && c.bullets.length > 0));

  if (isHeroLike && hasTopBlock && hasBottomBlock) {
    const usableH = Math.max(120, el.h - padY * 2);
    const topH = Math.round(usableH * 0.48);
    const botH = Math.max(84, Math.round(usableH * 0.36));
    const botY = Math.round(el.y + el.h - padY - botH);

    result.push({
      id: `${el.id}__headline`,
      x: innerX,
      y: Math.round(el.y + padY),
      w: innerW,
      h: topH,
      tier: el.tier,
      role: el.role,
      hierarchyTag: 'Headline',
      layerName: (c.title || c.eyebrow || 'Headline').slice(0, 34),
      fillType: 'none',
      inkTone,
      textColorOverride: el.textColorOverride,
      weightScore: el.weightScore,
      align: el.align,
      vAlign: 'top',
      freeform: true,
      zIndex: (bgLayer.zIndex ?? baseZ) + 1,
      fontScale: el.fontScale,
      headingFontOverride: el.headingFontOverride,
      bodyFontOverride: el.bodyFontOverride,
      textTransform: el.textTransform,
      fontWeightOverride: el.fontWeightOverride,
      fontStyleOverride: el.fontStyleOverride,
      textDecorationOverride: el.textDecorationOverride,
      letterSpacingOverride: el.letterSpacingOverride,
      lineHeightOverride: el.lineHeightOverride,
      content: {
        eyebrow: c.eyebrow,
        title: c.title,
        subtitle: c.subtitle,
      },
    });

    result.push({
      id: `${el.id}__body`,
      x: innerX,
      y: Math.max(Math.round(el.y + padY + topH + 10), botY),
      w: innerW,
      h: Math.max(72, Math.round(el.y + el.h - padY - Math.max(el.y + padY + topH + 10, botY))),
      tier: 'secondary',
      role: c.ctaPrimary ? 'cta-block' : 'text-card',
      hierarchyTag: 'Body Copy',
      layerName: (c.body || c.ctaPrimary || 'Body Text').slice(0, 34),
      fillType: 'none',
      inkTone,
      textColorOverride: el.textColorOverride,
      weightScore: 0.7,
      align: el.align,
      vAlign: 'bottom',
      freeform: true,
      zIndex: (bgLayer.zIndex ?? baseZ) + 2,
      fontScale: el.fontScale,
      headingFontOverride: el.headingFontOverride,
      bodyFontOverride: el.bodyFontOverride,
      content: {
        body: c.body,
        bullets: c.bullets,
        author: c.author,
        authorRole: c.authorRole,
        ctaPrimary: c.ctaPrimary,
        ctaSecondary: c.ctaSecondary,
      },
    });
    return result;
  }

  // Standard inset text layer (leaves a clickable margin of the Box Layer around the text!)
  const insetY = Math.max(16, Math.min(32, Math.round(el.h * 0.08)));
  const textH = Math.max(56, Math.round(el.h - insetY * 2));
  result.push({
    ...el,
    id: `${el.id}__text`,
    x: innerX,
    y: Math.round(el.y + insetY),
    w: innerW,
    h: textH,
    fillType: 'none',
    customBgHex: undefined,
    gradient: undefined,
    effects: undefined,
    inkTone,
    freeform: true,
    zIndex: (bgLayer.zIndex ?? baseZ) + 1,
    hierarchyTag: `${el.hierarchyTag} · Text`,
    layerName: (c.title || c.eyebrow || c.body || c.stepIndex || `${el.hierarchyTag} Text`).slice(0, 34),
  });

  return result;
}

/**
 * Separates all composite Card+Text elements on a slide into independent Box and Text layers,
 * placing all Box layers below their corresponding Text layers so images/stickers can sit
 * naturally between any Box and any Text layer.
 */
export function explodeSlideIntoSeparateLayers(slide: GeneratedSlide): GeneratedSlide {
  if (slide.layersSeparated) return slide;

  const boxLayers: LayoutElement[] = [];
  const otherLayers: LayoutElement[] = [];
  let zCursor = 1;

  for (const el of slide.elements) {
    if (canDetachBoxAndText(el)) {
      const split = detachElementIntoSeparateLayers(el, zCursor);
      const [box, ...texts] = split;
      boxLayers.push({ ...box, zIndex: zCursor++ });
      for (const t of texts) {
        otherLayers.push({ ...t });
      }
    } else {
      otherLayers.push({ ...el });
    }
  }

  const ordered = [
    ...boxLayers.map((el, idx) => ({ ...el, zIndex: idx + 1 })),
    ...otherLayers.map((el, idx) => ({ ...el, zIndex: boxLayers.length + idx + 1 })),
  ];

  return {
    ...slide,
    layersSeparated: true,
    elements: ordered,
  };
}

/**
 * Derives a concise, human-friendly layer label for the Layers Panel.
 */
export function getElementLayerLabel(el: LayoutElement): string {
  if (el.layerName && el.layerName.trim()) return el.layerName.trim();
  if (el.boxMode === 'color-palette') {
    const hex = el.paletteBox?.colors?.[0] || el.customBgHex || '';
    return el.paletteBox?.swatchName || (hex ? `Swatch ${hex}` : 'Color Swatch');
  }
  if (el.boxMode === 'photo-frame') return 'Photo Frame';
  if (el.role === 'free-icon') return `Icon · ${el.content.freeIconId || 'Vector'}`;
  if (el.role === 'custom-svg') return el.content.customSvgVector?.name || 'Custom SVG';
  if (el.role === 'chart-bars') return el.content.title || `Chart · ${el.content.chartKind || 'Bar'}`;
  if (el.role === 'comparison-table') return el.content.title || 'Data Table';
  const textSample =
    el.content.title ||
    el.content.metricValue ||
    el.content.eyebrow ||
    el.content.body ||
    el.content.subtitle;
  if (textSample) {
    return textSample.length > 26 ? `${textSample.slice(0, 26)}…` : textSample;
  }
  return el.hierarchyTag || 'Shape Box';
}
