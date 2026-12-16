import {
  ElementContent,
  ElementFillType,
  LayoutElement,
  PaletteTokens,
  TextCaseMode,
} from '../types/layout';

export interface ColorSpecimenInfo {
  hex: string; // Always uppercase #RRGGBB
  name: string;
  description: string;
  family: string;
  isTransparent: boolean;
}

interface AnchorSwatch {
  hex: string;
  name: string;
  description: string;
  family: string;
}

/**
 * Curated editorial & architectural color anchors (~72 signature swatches).
 * Any color close to an anchor inherits its publication-grade name & description;
 * all other colors in the 16.7M RGB space fall back cleanly to our HSL naming engine.
 */
const EDITORIAL_ANCHORS: AnchorSwatch[] = [
  // Pure & Paper Neutrals
  { hex: '#FFFFFF', name: 'Pure Chalk White', family: 'Neutral', description: 'Crisp high-key paper tone maximizing typographic legibility and open negative space.' },
  { hex: '#FAFAFA', name: 'Studio Alabaster', family: 'Neutral', description: 'Clean gallery white engineered to reduce glare while keeping contrast razor-sharp.' },
  { hex: '#F7F7F5', name: 'Warm Alabaster', family: 'Neutral', description: 'Subtle paper-tinted neutral that softens digital layouts with tactile editorial warmth.' },
  { hex: '#F5F5F2', name: 'Editorial Linen', family: 'Neutral', description: 'Soft warm off-white inspired by uncoated print stock for calm, structured reading.' },
  { hex: '#F4F4F0', name: 'Bone Ivory', family: 'Neutral', description: 'Low-glare ivory surface balancing crisp dark ink with refined architectural poise.' },
  { hex: '#EFECE6', name: 'Sandstone Paper', family: 'Warm Neutral', description: 'Earthy warm parchment tone bringing grounded elegance to modular content blocks.' },
  { hex: '#EAECEF', name: 'Cool Mist Gray', family: 'Cool Neutral', description: 'Technical cool gray surface separating analytical modules with quiet precision.' },
  { hex: '#E5E7EB', name: 'Architectural Fog', family: 'Cool Neutral', description: 'Measured mid-light gray used to define subtle hierarchy without visual heaviness.' },
  { hex: '#D6D3CD', name: 'Limestone Putty', family: 'Warm Neutral', description: 'Muted stone neutral offering understated depth beside bold editorial headlines.' },
  { hex: '#9CA3AF', name: 'Pewter Silver', family: 'Cool Neutral', description: 'Balanced medium gray carrying secondary metadata with restrained neutrality.' },
  { hex: '#6B7280', name: 'Graphite Slate', family: 'Cool Neutral', description: 'Composed slate neutral lending technical credibility and calm visual weight.' },
  { hex: '#374151', name: 'Charcoal Iron', family: 'Cool Neutral', description: 'Deep industrial charcoal grounding primary interfaces with steady contrast.' },
  { hex: '#1F2937', name: 'Midnight Slate', family: 'Dark Neutral', description: 'Rich cool-dark charcoal built for authoritative dark surfaces and crisp light type.' },
  { hex: '#18181B', name: 'Carbon Ink', family: 'Dark Neutral', description: 'Ultra-refined studio black softening stark monochrome into modern editorial depth.' },
  { hex: '#111315', name: 'Obsidian Ink', family: 'Dark Neutral', description: 'Deep architectural black anchoring high-contrast Swiss grids and hero statements.' },
  { hex: '#09090B', name: 'Void Black', family: 'Dark Neutral', description: 'Near-absolute matte black creating dramatic cinema presence for bold focal elements.' },
  { hex: '#000000', name: 'Absolute Black', family: 'Dark Neutral', description: 'Pure brutalist black delivering maximum typographic impact and stark geometric clarity.' },

  // Blues & Indigos
  { hex: '#EFF6FF', name: 'Ice Blueprint', family: 'Blue', description: 'Airy pale blue tint evoking calm clarity and clean technical structure.' },
  { hex: '#DBEAFE', name: 'Glacier Tint', family: 'Blue', description: 'Soft frosted blue surface highlighting supporting insights with gentle focus.' },
  { hex: '#93C5FD', name: 'Sky Cerulean', family: 'Blue', description: 'Open sky blue communicating approachability, flow, and forward momentum.' },
  { hex: '#3B82F6', name: 'Azure Signal', family: 'Blue', description: 'Vibrant modern blue guiding visual attention with crisp digital confidence.' },
  { hex: '#2563EB', name: 'Swiss Cobalt', family: 'Blue', description: 'High-clarity cobalt blue signaling precision, innovation, and executive trust.' },
  { hex: '#1D4ED8', name: 'Electric Klein', family: 'Blue', description: 'Saturated gallery cobalt commanding instant focus across structured editorial grids.' },
  { hex: '#1E40AF', name: 'Royal Sapphire', family: 'Blue', description: 'Deep institutional blue radiating strategic authority and enduring reliability.' },
  { hex: '#1E3A8A', name: 'Prussian Navy', family: 'Blue', description: 'Formal dark navy grounding corporate narratives with composed gravitas.' },
  { hex: '#0F172A', name: 'Abyssal Navy', family: 'Blue', description: 'Ink-dark marine slate uniting night-mode sophistication with high readability.' },
  { hex: '#4F46E5', name: 'Electric Indigo', family: 'Indigo', description: 'Energetic indigo bridging analytical rigor with contemporary product craft.' },
  { hex: '#4338CA', name: 'Deep Indigo', family: 'Indigo', description: 'Rich twilight indigo conveying depth, intelligence, and bold creative intent.' },
  { hex: '#EEF2FF', name: 'Periwinkle Mist', family: 'Indigo', description: 'Delicate cool lavender-blue tint softening technical modules and callouts.' },

  // Violets & Purples
  { hex: '#F5F3FF', name: 'Lilac Whisper', family: 'Violet', description: 'Barely-there violet wash adding subtle imaginative lift to clean layouts.' },
  { hex: '#DDD6FE', name: 'Soft Lavender', family: 'Violet', description: 'Gentle pastel violet balancing creative expression with calm readability.' },
  { hex: '#8B5CF6', name: 'Amethyst Pulse', family: 'Violet', description: 'Expressive modern violet projecting originality, vision, and design craft.' },
  { hex: '#7C3AED', name: 'Studio Violet', family: 'Violet', description: 'Confident saturated violet engineered to spotlight inventive ideas and focal stats.' },
  { hex: '#6D28D9', name: 'Royal Plum', family: 'Violet', description: 'Deep regal purple signaling distinction, luxury, and bold editorial voice.' },
  { hex: '#4C1D95', name: 'Nocturne Aubergine', family: 'Violet', description: 'Velvety dark plum lending dramatic poise and rich depth to hero blocks.' },

  // Teals & Cyans
  { hex: '#ECFEFF', name: 'Arctic Mist', family: 'Cyan', description: 'Cool crystalline cyan wash projecting freshness and clinical precision.' },
  { hex: '#06B6D4', name: 'Cyan Pulse', family: 'Cyan', description: 'Luminous bright cyan accelerating visual flow across data-driven slides.' },
  { hex: '#0891B2', name: 'Aegean Cyan', family: 'Cyan', description: 'Crisp oceanic cyan conveying analytical clarity and modern momentum.' },
  { hex: '#F0FDFA', name: 'Seafoam Wash', family: 'Teal', description: 'Breathable pale teal tint bringing calm equilibrium to dense information.' },
  { hex: '#14B8A6', name: 'Lagoon Teal', family: 'Teal', description: 'Balanced blue-green harmonizing technical trust with organic vitality.' },
  { hex: '#0D9488', name: 'Studio Teal', family: 'Teal', description: 'Grounded architectural teal signaling clarity, stability, and thoughtful craft.' },
  { hex: '#0F766E', name: 'Deep Verdigris', family: 'Teal', description: 'Patina-inspired dark teal pairing museum elegance with strong contrast.' },
  { hex: '#115E59', name: 'Pine Lagoon', family: 'Teal', description: 'Rich deep teal anchoring editorial compositions with quiet sophistication.' },

  // Greens & Olives
  { hex: '#ECFDF5', name: 'Mint Dew', family: 'Green', description: 'Fresh pale green wash suggesting growth, renewal, and effortless clarity.' },
  { hex: '#D1FAE5', name: 'Sage Mist', family: 'Green', description: 'Soft botanical tint calming complex narratives with natural balance.' },
  { hex: '#10B981', name: 'Emerald Signal', family: 'Green', description: 'Crisp emerald green highlighting positive momentum, performance, and vitality.' },
  { hex: '#059669', name: 'Botanical Emerald', family: 'Green', description: 'Assured deep emerald communicating sustainable growth and measurable success.' },
  { hex: '#166534', name: 'Forest Canopy', family: 'Green', description: 'Classic British forest green evoking heritage, permanence, and grounded trust.' },
  { hex: '#14532D', name: 'Deep Pine', family: 'Green', description: 'Dark evergreen shade providing rich organic contrast for light typography.' },
  { hex: '#65A30D', name: 'Chartreuse Moss', family: 'Olive', description: 'Zesty botanical green injecting avant-garde energy into Swiss grid modules.' },
  { hex: '#4D7C0F', name: 'Olive Grove', family: 'Olive', description: 'Earthy olive green bridging natural warmth with contemporary editorial style.' },

  // Yellows, Ochres & Ambers
  { hex: '#FEFCE8', name: 'Butter Cream', family: 'Yellow', description: 'Sunlit pale cream surface radiating optimism without harsh visual glare.' },
  { hex: '#FEF3C7', name: 'Warm Champagne', family: 'Amber', description: 'Soft golden tint bringing welcoming hospitality to callout modules.' },
  { hex: '#FACC15', name: 'Bauhaus Yellow', family: 'Yellow', description: 'Iconic modernist primary yellow commanding immediate energetic attention.' },
  { hex: '#EAB308', name: 'Saffron Gold', family: 'Amber', description: 'Warm editorial ochre highlighting key takeaways with confident brilliance.' },
  { hex: '#D97706', name: 'Burnished Amber', family: 'Amber', description: 'Rich golden amber balancing warmth, craftsmanship, and high-visibility emphasis.' },
  { hex: '#B45309', name: 'Spiced Ochre', family: 'Amber', description: 'Earthy roasted ochre conveying tactile heritage and warm narrative depth.' },

  // Oranges & Terracottas
  { hex: '#FFF7ED', name: 'Apricot Silk', family: 'Orange', description: 'Delicate warm peach wash softening geometric frames with human warmth.' },
  { hex: '#FFEDD5', name: 'Sunlit Sand', family: 'Orange', description: 'Gentle desert-sand tint adding subtle organic glow to secondary cards.' },
  { hex: '#F97316', name: 'Signal Orange', family: 'Orange', description: 'Bold Braun-inspired orange signaling action, energy, and focal precision.' },
  { hex: '#EA580C', name: 'Vermilion Flame', family: 'Orange', description: 'High-impact architectural orange sparking momentum and decisive hierarchy.' },
  { hex: '#C2410C', name: 'Terracotta Clay', family: 'Orange', description: 'Sun-baked mineral terracotta uniting organic craft with editorial boldness.' },
  { hex: '#9A3412', name: 'Burnt Sienna', family: 'Brown', description: 'Deep kiln-fired earth tone anchoring warm palettes with sculptural richness.' },

  // Reds, Corals & Burgundies
  { hex: '#FEF2F2', name: 'Blush Porcelain', family: 'Red', description: 'Whisper-light rose tint adding subtle warmth and gentle emphasis.' },
  { hex: '#F43F5E', name: 'Coral Rose', family: 'Rose', description: 'Lively modern coral-red infusing headlines and accents with expressive pulse.' },
  { hex: '#EF4444', name: 'Swiss Vermilion', family: 'Red', description: 'Classic International Style red commanding unmistakable typographic urgency.' },
  { hex: '#DC2626', name: 'Crimson Signal', family: 'Red', description: 'Authoritative deep red focusing attention on pivotal insights and key metrics.' },
  { hex: '#B91C1C', name: 'Carmine Red', family: 'Red', description: 'Rich editorial crimson carrying bold conviction and timeless graphic strength.' },
  { hex: '#881337', name: 'Oxblood Wine', family: 'Burgundy', description: 'Sumptuous dark burgundy lending high-fashion drama and refined gravity.' },

  // Magentas & Pinks
  { hex: '#FDF2F8', name: 'Petal Tint', family: 'Pink', description: 'Soft rose-petal surface lending graceful warmth to light editorial compositions.' },
  { hex: '#EC4899', name: 'Editorial Magenta', family: 'Pink', description: 'Vibrant studio magenta expressing playful audacity and contemporary culture.' },
  { hex: '#BE185D', name: 'Mulberry Berry', family: 'Pink', description: 'Deep jewel-toned magenta uniting expressive flair with poised contrast.' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [245, 245, 242];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  return [h, Math.round(s * 100), Math.round(l * 100)];
}

export function normalizeUpperHex(hex: string): string {
  const raw = (hex || '#FFFFFF').replace('#', '').trim().toUpperCase();
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  if (/^[0-9A-F]{6}$/.test(raw)) return `#${raw}`;
  return '#F5F5F2';
}

interface HueFamilyRule {
  maxHue: number;
  name: string;
  vividDesc: string;
  mutedDesc: string;
  lightDesc: string;
  darkDesc: string;
}

const HUE_FAMILIES: HueFamilyRule[] = [
  {
    maxHue: 14,
    name: 'Vermilion Red',
    vividDesc: 'High-energy red commanding instant visual focus and decisive editorial emphasis.',
    mutedDesc: 'Restrained clay-red tone adding grounded warmth without overwhelming typography.',
    lightDesc: 'Delicate blush tint bringing subtle human warmth to open modular surfaces.',
    darkDesc: 'Deep oxblood-red shade carrying dramatic poise and timeless graphic authority.',
  },
  {
    maxHue: 36,
    name: 'Terracotta Orange',
    vividDesc: 'Bold architectural orange sparking momentum, clarity, and focal energy.',
    mutedDesc: 'Earthy kiln-fired terracotta conveying organic craft and tactile warmth.',
    lightDesc: 'Sunlit apricot wash softening crisp geometry with welcoming brightness.',
    darkDesc: 'Rich burnt-sienna shade grounding warm compositions with sculptural depth.',
  },
  {
    maxHue: 54,
    name: 'Ochre Gold',
    vividDesc: 'Luminous golden amber illuminating key statements with confident brilliance.',
    mutedDesc: 'Refined warm sand tone evoking heritage paper and understated luxury.',
    lightDesc: 'Pale champagne wash imparting gentle warmth and low-glare readability.',
    darkDesc: 'Deep bronze-ochre shade anchoring editorial layouts with warm gravitas.',
  },
  {
    maxHue: 78,
    name: 'Olive Chartreuse',
    vividDesc: 'Energetic modernist lime injecting avant-garde freshness into structured grids.',
    mutedDesc: 'Botanical olive tone harmonizing natural calm with contemporary precision.',
    lightDesc: 'Soft parchment-yellow tint brightening neutral modules with airy poise.',
    darkDesc: 'Deep moss-olive shade delivering earthy contrast and quiet sophistication.',
  },
  {
    maxHue: 152,
    name: 'Botanical Green',
    vividDesc: 'Crisp emerald green signaling vitality, measurable growth, and clear momentum.',
    mutedDesc: 'Balanced sage green promoting calm comprehension across data-rich layouts.',
    lightDesc: 'Fresh mist-green wash bringing breathable balance to dense content blocks.',
    darkDesc: 'Classic evergreen forest shade projecting permanence, depth, and trust.',
  },
  {
    maxHue: 186,
    name: 'Lagoon Teal',
    vividDesc: 'Focused architectural teal unifying analytical precision with organic poise.',
    mutedDesc: 'Patina-toned verdigris offering composed clarity and refined visual balance.',
    lightDesc: 'Airy seafoam tint cooling structured layouts with effortless legibility.',
    darkDesc: 'Deep pine-teal shade providing stately dark contrast for crisp light type.',
  },
  {
    maxHue: 212,
    name: 'Cerulean Cyan',
    vividDesc: 'Bright crystalline cyan accelerating visual flow and modern technical clarity.',
    mutedDesc: 'Measured steel-cyan tone balancing analytical calm with clean hierarchy.',
    lightDesc: 'Frosted arctic wash evoking spaciousness and crisp digital lightness.',
    darkDesc: 'Deep marine-cyan shade delivering composed depth and sharp contrast.',
  },
  {
    maxHue: 245,
    name: 'Cobalt Blue',
    vividDesc: 'High-clarity cobalt blue signaling precision, strategy, and executive trust.',
    mutedDesc: 'Composed slate-blue tone grounding technical content with quiet reliability.',
    lightDesc: 'Clean blueprint tint framing supporting notes with calm open clarity.',
    darkDesc: 'Formal midnight-navy shade uniting institutional authority with strong contrast.',
  },
  {
    maxHue: 282,
    name: 'Studio Violet',
    vividDesc: 'Expressive studio violet spotlighting originality, vision, and modern craft.',
    mutedDesc: 'Dusty heather-violet tone balancing imaginative character with calm restraint.',
    lightDesc: 'Whisper-light lavender wash adding subtle creative lift to clean modules.',
    darkDesc: 'Velvety dark plum shade conferring editorial distinction and rich depth.',
  },
  {
    maxHue: 332,
    name: 'Editorial Magenta',
    vividDesc: 'Audacious studio magenta capturing attention with bold contemporary culture.',
    mutedDesc: 'Refined dusty rose tone softening strict geometric grids with poised warmth.',
    lightDesc: 'Soft petal-pink tint imparting graceful lightness to supporting containers.',
    darkDesc: 'Deep mulberry shade blending expressive personality with high-contrast weight.',
  },
  {
    maxHue: 360,
    name: 'Crimson Red',
    vividDesc: 'Authoritative crimson red directing immediate focus to pivotal insights.',
    mutedDesc: 'Muted rosewood red offering warm editorial character with restrained intensity.',
    lightDesc: 'Gentle porcelain-rose wash providing warm subtle separation between blocks.',
    darkDesc: 'Sumptuous wine-red shade evoking high-craft editorial drama and gravity.',
  },
];

const ANCHOR_RGB_CACHE = EDITORIAL_ANCHORS.map((a) => ({
  anchor: a,
  rgb: hexToRgb(a.hex),
}));

/**
 * Generates an editorial name & general description for ANY 6-digit HEX color.
 */
export function describeHexColor(rawHex: string, isTransparent = false): ColorSpecimenInfo {
  const hex = normalizeUpperHex(rawHex);
  const [r, g, b] = hexToRgb(hex);

  // Layer 1: Check perceptual proximity to our curated editorial swatch dictionary
  let bestDist = Infinity;
  let bestAnchor: AnchorSwatch | null = null;
  for (const item of ANCHOR_RGB_CACHE) {
    const dr = r - item.rgb[0];
    const dg = g - item.rgb[1];
    const db = b - item.rgb[2];
    // Weighted perceptual RGB distance
    const dist = Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
    if (dist < bestDist) {
      bestDist = dist;
      bestAnchor = item.anchor;
    }
  }

  if (bestAnchor && bestDist <= 14) {
    return {
      hex,
      name: bestAnchor.name,
      description: bestAnchor.description,
      family: bestAnchor.family,
      isTransparent,
    };
  }

  // Layer 2: Algorithmic HSL color naming & general description for any custom HEX
  const [h, s, l] = rgbToHsl(r, g, b);

  // Neutral / low-saturation family
  if (s <= 12) {
    const warmth = r > b + 4 ? 'Warm' : b > r + 4 ? 'Cool' : 'Neutral';
    if (l >= 94) {
      return {
        hex,
        name: `${warmth} Alabaster`,
        family: 'Neutral',
        description:
          'High-key neutral paper tone maximizing typographic clarity and calm breathing room.',
        isTransparent,
      };
    }
    if (l >= 82) {
      return {
        hex,
        name: `${warmth} Mist Gray`,
        family: 'Neutral',
        description:
          'Soft architectural neutral separating content cards with subtle, effortless structure.',
        isTransparent,
      };
    }
    if (l >= 60) {
      return {
        hex,
        name: `${warmth} Stone Gray`,
        family: 'Neutral',
        description:
          'Balanced mid-tone neutral grounding layouts with understated industrial composure.',
        isTransparent,
      };
    }
    if (l >= 34) {
      return {
        hex,
        name: `${warmth} Graphite`,
        family: 'Neutral',
        description:
          'Composed dark-gray surface projecting technical precision and quiet stability.',
        isTransparent,
      };
    }
    if (l >= 14) {
      return {
        hex,
        name: `${warmth} Charcoal`,
        family: 'Dark Neutral',
        description:
          'Deep architectural charcoal engineered for high-contrast typography and modern focus.',
        isTransparent,
      };
    }
    return {
      hex,
      name: 'Obsidian Ink',
      family: 'Dark Neutral',
      description:
        'Near-absolute matte black creating stark editorial contrast and commanding presence.',
      isTransparent,
    };
  }

  const rule = HUE_FAMILIES.find((f) => h <= f.maxHue) || HUE_FAMILIES[0];

  let prefix = '';
  let description = rule.vividDesc;
  if (l >= 86) {
    prefix = 'Pale';
    description = rule.lightDesc;
  } else if (l >= 70) {
    prefix = s >= 55 ? 'Soft' : 'Mist';
    description = rule.lightDesc;
  } else if (l <= 24) {
    prefix = 'Deep';
    description = rule.darkDesc;
  } else if (l <= 38) {
    prefix = s >= 50 ? 'Rich' : 'Dark';
    description = rule.darkDesc;
  } else if (s <= 36) {
    prefix = 'Muted';
    description = rule.mutedDesc;
  } else if (s >= 76) {
    prefix = 'Vivid';
    description = rule.vividDesc;
  } else {
    prefix = 'Editorial';
    description = rule.vividDesc;
  }

  // Avoid redundant adjectives like "Editorial Editorial Magenta"
  const baseName = rule.name.startsWith(prefix) ? rule.name : `${prefix} ${rule.name}`;

  return {
    hex,
    name: baseName,
    description,
    family: rule.name,
    isTransparent,
  };
}

/**
 * Resolves the actual visible surface HEX color of any LayoutElement.
 */
export function resolveElementSurfaceHex(
  fillType: ElementFillType,
  palette: PaletteTokens
): { hex: string; isTransparent: boolean } {
  switch (fillType) {
    case 'accent':
      return { hex: normalizeUpperHex(palette.accent), isTransparent: false };
    case 'accentSoft':
      return { hex: normalizeUpperHex(palette.accentSoft), isTransparent: false };
    case 'surface':
      return { hex: normalizeUpperHex(palette.surface), isTransparent: false };
    case 'surfaceAlt':
    case 'media':
      return { hex: normalizeUpperHex(palette.surfaceAlt), isTransparent: false };
    case 'none':
    default:
      return { hex: normalizeUpperHex(palette.background), isTransparent: true };
  }
}

/**
 * Applies text case formatting cleanly across Canvas, Figma SVG, PPTX, HTML, PDF, and PNG.
 */
export function applyTextCase(
  text: string | undefined,
  mode?: TextCaseMode
): string {
  if (!text) return '';
  switch (mode) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'capitalize':
      return text
        .toLowerCase()
        .replace(/(^|[\s\-/])([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
    case 'none':
    default:
      return text;
  }
}

/**
 * Resolves the live display content for an element.
 * When `specimenMode` is true, any field NOT manually edited by the user
 * dynamically reflects the box's live surface color:
 * - Phase / Eyebrow / Step Date -> UPPERCASE #HEX
 * - Title -> Color Name
 * - Body / Subtitle -> General Color Description
 */
export function resolveElementDisplayContent(
  el: LayoutElement,
  palette: PaletteTokens,
  specimenMode: boolean
): ElementContent {
  if (!specimenMode) return el.content;

  // Skip pure decorative / brand-sheet roles that already carry color swatches or pure connectors
  if (
    el.role === 'connector-rail' ||
    el.role === 'brand-swatches' ||
    el.role === 'brand-logo' ||
    el.role === 'brand-type' ||
    el.role === 'brand-grid'
  ) {
    return el.content;
  }

  const { hex, isTransparent } = resolveElementSurfaceHex(el.fillType, palette);
  const info = describeHexColor(hex, isTransparent);
  const edited = new Set(el.editedFields || []);
  const next: ElementContent = { ...el.content };

  // 1. Phase / Eyebrow slot -> UPPERCASE #HEX
  if (!edited.has('eyebrow')) {
    next.eyebrow = info.hex;
  }
  if (next.stepDate !== undefined && !edited.has('stepDate')) {
    next.stepDate = info.hex;
  }
  if (next.authorRole !== undefined && !edited.has('authorRole')) {
    next.authorRole = info.hex;
  }

  // 2. Role-aware Title & Description mapping
  if (
    el.role === 'metric-kpi' ||
    el.role === 'micro-stat' ||
    el.role === 'big-stat-mosaic'
  ) {
    // Keep KPI numeric focal geometry intact, set label/title to color name & delta to HEX
    if (!edited.has('metricLabel')) next.metricLabel = info.name;
    if (next.metricDelta !== undefined && !edited.has('metricDelta')) next.metricDelta = info.hex;
    if (next.title !== undefined && !edited.has('title')) next.title = info.name;
    if (next.body !== undefined && !edited.has('body')) next.body = info.description;
    return next;
  }

  if (el.role === 'quote-block') {
    if (!edited.has('title')) next.title = info.description;
    if (!edited.has('author')) next.author = info.name;
    return next;
  }

  if (el.role === 'media-placeholder' || el.role === 'illustration-frame' || el.role === 'device-mockup') {
    if (!edited.has('mediaLabel')) next.mediaLabel = `${info.name} · ${info.hex}`;
    if (next.title !== undefined && !edited.has('title')) next.title = info.name;
    if (next.body !== undefined && !edited.has('body')) next.body = info.description;
    return next;
  }

  if (el.role === 'divider-numeral') {
    // Preserve chapter numeral in metricValue, name & description in title/subtitle
    if (!edited.has('title')) next.title = info.name;
    if (next.subtitle !== undefined && !edited.has('subtitle')) next.subtitle = info.description;
    if (next.body !== undefined && !edited.has('body')) next.body = info.description;
    return next;
  }

  // Default for header, hero-text, text-card, icon-feature-card, timeline-step, comparison-col, cta-block, charts, etc.
  if (!edited.has('title')) {
    next.title = info.name;
  }
  if (next.subtitle !== undefined && !edited.has('subtitle')) {
    next.subtitle = info.description;
  }
  if (next.body !== undefined && !edited.has('body')) {
    next.body = info.description;
  } else if (
    next.subtitle === undefined &&
    next.body === undefined &&
    (el.role === 'text-card' || el.role === 'icon-feature-card' || el.role === 'timeline-step')
  ) {
    next.body = info.description;
  }

  return next;
}
