/**
 * Curated Free-Insert Vector Icon Catalog (Shared across SlideCanvas, Figma SVG, PNG, PDF, HTML & PPTX).
 * Every icon uses a normalized 24×24 viewBox with crisp geometric editorial paths.
 */

export interface FreeIconSpec {
  id: string;
  label: string;
  svgInner: string;
}

export const FREE_ICON_CATALOG: FreeIconSpec[] = [
  {
    id: 'sparkle',
    label: 'Sparkle',
    svgInner:
      '<path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" fill="currentColor" />',
  },
  {
    id: 'star',
    label: 'Star',
    svgInner:
      '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
  },
  {
    id: 'arrow-up-right',
    label: 'Arrow',
    svgInner:
      '<line x1="6" y1="18" x2="18" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /><polyline points="9 6 18 6 18 15" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
  },
  {
    id: 'check-circle',
    label: 'Verified',
    svgInner:
      '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.8" fill="none" /><polyline points="8.5 12.2 10.9 14.6 15.8 9.6" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
  },
  {
    id: 'target',
    label: 'Target',
    svgInner:
      '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.8" fill="none" /><circle cx="12" cy="12" r="5.5" stroke="currentColor" stroke-width="1.8" fill="none" /><circle cx="12" cy="12" r="2" fill="currentColor" />',
  },
  {
    id: 'zap',
    label: 'Bolt',
    svgInner:
      '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
  },
  {
    id: 'globe',
    label: 'Globe',
    svgInner:
      '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.8" fill="none" /><ellipse cx="12" cy="12" rx="4.2" ry="9.5" stroke="currentColor" stroke-width="1.6" fill="none" /><line x1="2.5" y1="12" x2="21.5" y2="12" stroke="currentColor" stroke-width="1.6" />',
  },
  {
    id: 'layers',
    label: 'Layers',
    svgInner:
      '<polygon points="12 3 21 8 12 13 3 8 12 3" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" /><polyline points="3 12.5 12 17.5 21 12.5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" /><polyline points="3 17 12 22 21 17" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
  },
  {
    id: 'shield',
    label: 'Shield',
    svgInner:
      '<path d="M12 2.5L20 5.8V11.8C20 16.9 16.6 20.6 12 22C7.4 20.6 4 16.9 4 11.8V5.8L12 2.5Z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" />',
  },
  {
    id: 'trending',
    label: 'Growth',
    svgInner:
      '<polyline points="21 7 13.5 14.5 9.5 10.5 3 17" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /><polyline points="15 7 21 7 21 13" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
  },
  {
    id: 'compass',
    label: 'Compass',
    svgInner:
      '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.8" fill="none" /><polygon points="15.8 8.2 13.5 13.5 8.2 15.8 10.5 10.5 15.8 8.2" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" />',
  },
  {
    id: 'diamond',
    label: 'Diamond',
    svgInner:
      '<polygon points="12 2.5 21 12 12 21.5 3 12 12 2.5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" /><polygon points="12 7.5 16.5 12 12 16.5 7.5 12 12 7.5" fill="currentColor" fill-opacity="0.25" />',
  },
  {
    id: 'heart',
    label: 'Heart',
    svgInner:
      '<path d="M12 20.5C12 20.5 3.5 15.2 3.5 9.2C3.5 6.3 5.7 4.2 8.4 4.2C10.1 4.2 11.3 5.1 12 6.3C12.7 5.1 13.9 4.2 15.6 4.2C18.3 4.2 20.5 6.3 20.5 9.2C20.5 15.2 12 20.5 12 20.5Z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" />',
  },
  {
    id: 'play',
    label: 'Play',
    svgInner:
      '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.8" fill="none" /><polygon points="10 8.5 16.5 12 10 15.5 10 8.5" fill="currentColor" />',
  },
  {
    id: 'award',
    label: 'Award',
    svgInner:
      '<circle cx="12" cy="9" r="6" stroke="currentColor" stroke-width="1.8" fill="none" /><polyline points="8.5 14 7 21.5 12 19 17 21.5 15.5 14" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
  },
  {
    id: 'quote',
    label: 'Quote',
    svgInner:
      '<path d="M5 11H10V17H4V12C4 8.2 6.4 5.8 9.8 5L10.3 6.8C8 7.4 6.6 8.8 6.4 11H5ZM14.5 11H19.5V17H13.5V12C13.5 8.2 15.9 5.8 19.3 5L19.8 6.8C17.5 7.4 16.1 8.8 15.9 11H14.5Z" fill="currentColor" />',
  },
];

export function getFreeIconSpec(id?: string): FreeIconSpec {
  return FREE_ICON_CATALOG.find((ic) => ic.id === id) || FREE_ICON_CATALOG[0];
}

export function buildFreeIconSvg(iconId: string | undefined, color: string): string {
  const spec = getFreeIconSpec(iconId);
  const colored = spec.svgInner.replace(/currentColor/g, color);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100%" height="100%" fill="none">${colored}</svg>`;
}
