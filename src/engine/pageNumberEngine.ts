import { GeneratedSlide, PageNumberFormat, SlidePageNumberConfig } from '../types/layout';

export const DEFAULT_PAGE_NUMBER_CONFIG: SlidePageNumberConfig = {
  enabled: false,
  format: 'arabic',
  position: 'bottom-right',
  prefix: '',
  showTotal: false,
};

export function toRomanNumeral(num: number, uppercase = false): string {
  const n = Math.max(1, Math.min(3999, Math.floor(num)));
  const pairs: [number, string][] = [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of pairs) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return uppercase ? out.toUpperCase() : out;
}

export function formatPageNumberValue(num: number, format: PageNumberFormat): string {
  switch (format) {
    case 'roman-lower':
      return toRomanNumeral(num, false);
    case 'roman-upper':
      return toRomanNumeral(num, true);
    case 'arabic-padded':
      return String(Math.max(1, num)).padStart(2, '0');
    case 'arabic':
    default:
      return String(Math.max(1, num));
  }
}

/**
 * Resolves the exact displayed page number label for every slide in a deck.
 * - Slides with `pageNumber.enabled !== true` are skipped cleanly (e.g. Cover slides).
 * - Slides with `restartAt` reset the running sequence (e.g. Intro slides = i, ii; Main content = 1, 2, 3).
 * - Automatically counts section totals when `showTotal` is enabled.
 */
export function computeDeckPageNumbers(slides: GeneratedSlide[]): Record<string, string | null> {
  // First pass: assign section IDs and sequence numbers
  const entries: {
    slideId: string;
    sectionId: number;
    seq: number;
    cfg: SlidePageNumberConfig;
  }[] = [];

  let currentSection = 0;
  let running = 0;
  let lastFormat: PageNumberFormat | null = null;

  for (const slide of slides) {
    const cfg = slide.pageNumber;
    if (!cfg || !cfg.enabled) {
      continue;
    }
    if (cfg.restartAt !== undefined && Number.isFinite(cfg.restartAt)) {
      currentSection += 1;
      running = Math.max(1, Math.round(cfg.restartAt));
    } else if (lastFormat !== null && lastFormat !== cfg.format) {
      // Automatically start a fresh count when transitioning between Roman & Arabic sections
      currentSection += 1;
      running = 1;
    } else {
      running += 1;
    }
    lastFormat = cfg.format;
    entries.push({ slideId: slide.id, sectionId: currentSection, seq: running, cfg });
  }

  // Count total per section
  const sectionTotals = new Map<number, number>();
  for (const e of entries) {
    sectionTotals.set(e.sectionId, Math.max(sectionTotals.get(e.sectionId) || 0, e.seq));
  }

  const map: Record<string, string | null> = {};
  for (const s of slides) {
    map[s.id] = null;
  }
  for (const e of entries) {
    const formatted = formatPageNumberValue(e.seq, e.cfg.format);
    const total = sectionTotals.get(e.sectionId) || e.seq;
    const totalFormatted = formatPageNumberValue(total, e.cfg.format);
    const prefix = e.cfg.prefix ? `${e.cfg.prefix}` : '';
    map[e.slideId] = e.cfg.showTotal
      ? `${prefix}${formatted} / ${totalFormatted}`
      : `${prefix}${formatted}`;
  }

  return map;
}
