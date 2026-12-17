import { loadGoogleFont } from './typographyEngine';

export type GoogleFontCategory =
  | 'all'
  | 'sans'
  | 'serif'
  | 'display'
  | 'mono'
  | 'arabic-rtl';

export interface GoogleFontEntry {
  family: string;
  category: Exclude<GoogleFontCategory, 'all'>;
}

/**
 * Curated index of 160+ high-craft Google Fonts across Sans, Serif, Display, Mono,
 * and Arabic/RTL families — plus dynamic CSS2 loading for ANY of Google Fonts' 1,700+ families
 * when the user types a custom Google Font name.
 */
export const GOOGLE_FONTS_CATALOG: GoogleFontEntry[] = [
  // Sans-Serif (Editorial, Swiss, Geometric, Humanist)
  ...[
    'Inter', 'DM Sans', 'Plus Jakarta Sans', 'Space Grotesk', 'Manrope', 'Work Sans',
    'IBM Plex Sans', 'Outfit', 'Sora', 'Public Sans', 'Archivo', 'Urbanist',
    'Figtree', 'Onest', 'Geist', 'Instrument Sans', 'Bricolage Grotesque', 'Albert Sans',
    'Be Vietnam Pro', 'Cabin', 'Karla', 'Lato', 'Lexend', 'Montserrat', 'Mulish',
    'Nunito', 'Nunito Sans', 'Open Sans', 'Poppins', 'Quicksand', 'Raleway', 'Red Hat Display',
    'Roboto', 'Rubik', 'Source Sans 3', 'Barlow', 'Barlow Condensed', 'Chivo', 'Commissioner',
    'Epilogue', 'Exo 2', 'Fira Sans', 'Golos Text', 'Hanken Grotesk', 'Heebo', 'Hind',
    'Jost', 'Kanit', 'Kumbh Sans', 'League Spartan', 'Libre Franklin', 'Maven Pro',
    'Noto Sans', 'Overpass', 'Oxanium', 'Pathway Extreme', 'Radio Canada', 'Readex Pro',
    'Schibsted Grotesk', 'Sen', 'Signika', 'Spline Sans', 'Titillium Web', 'Wix Madefor Display',
  ].map((family): GoogleFontEntry => ({ family, category: 'sans' })),

  // Serif (Editorial Magazine, Luxury Monograph, Classic Print)
  ...[
    'Playfair Display', 'Fraunces', 'Cormorant Garamond', 'Libre Baskerville', 'Newsreader',
    'Instrument Serif', 'Bodoni Moda', 'DM Serif Display', 'DM Serif Text', 'Lora',
    'Merriweather', 'Source Serif 4', 'EB Garamond', 'Crimson Pro', 'Spectral', 'Bitter',
    'Cardo', 'Cinzel', 'Domine', 'Frank Ruhl Libre', 'Gelasio', 'IBM Plex Serif',
    'Literata', 'Marcellus', 'Noto Serif', 'Old Standard TT', 'Petrona', 'Piazzolla',
    'Prata', 'PT Serif', 'Quattrocento', 'Rozha One', 'STIX Two Text', 'Tinos',
    'Unna', 'Vollkorn', 'Yeseva One', 'Young Serif', 'Abhaya Libre', 'Alegreya',
  ].map((family): GoogleFontEntry => ({ family, category: 'serif' })),

  // Display & Expressive Headlines
  ...[
    'Syne', 'Oswald', 'Bebas Neue', 'Anton', 'Unbounded', 'Big Shoulders Display',
    'Clash Display', 'Righteous', 'Abril Fatface', 'Alfa Slab One', 'Archivo Black',
    'Bungee', 'Chakra Petch', 'Comfortaa', 'Dela Gothic One', 'Fjalla One',
    'Fredoka', 'Gilda Display', 'Gloock', 'Italiana', 'Josefin Sans', 'Major Mono Display',
    'Michroma', 'Orbitron', 'Philosopher', 'Poiret One', 'Rowdies', 'Russo One',
    'Secular One', 'Silkscreen', 'Six Caps', 'Staatliches', 'Syncopate', 'Teko',
    'Tenor Sans', 'Vidaloka',
  ].map((family): GoogleFontEntry => ({ family, category: 'display' })),

  // Monospace (Technical, Swiss Data, Code)
  ...[
    'IBM Plex Mono', 'JetBrains Mono', 'Space Mono', 'Fira Code', 'Source Code Pro',
    'Roboto Mono', 'Inconsolata', 'DM Mono', 'Geist Mono', 'Azeret Mono',
    'Courier Prime', 'Cutive Mono', 'Martian Mono', 'Overpass Mono', 'Red Hat Mono',
    'Share Tech Mono', 'Spline Sans Mono', 'Syne Mono', 'Ubuntu Mono', 'Victor Mono',
  ].map((family): GoogleFontEntry => ({ family, category: 'mono' })),

  // Arabic, Hebrew & RTL-Optimized Google Fonts
  ...[
    'IBM Plex Sans Arabic', 'Cairo', 'Tajawal', 'Amiri', 'Noto Kufi Arabic',
    'Noto Naskh Arabic', 'Almarai', 'Changa', 'El Messiri', 'Harmattan',
    'Lalezar', 'Lateef', 'Mada', 'Markazi Text', 'Mirza', 'Rakkas',
    'Reem Kufi', 'Scheherazade New', 'Vazirmatn', 'Assistant', 'David Libre',
    'Miriam Libre', 'Noto Sans Hebrew', 'Secular One', 'Suez One',
  ].map((family): GoogleFontEntry => ({ family, category: 'arabic-rtl' })),
];

/**
 * Loads ANY font family from Google Fonts dynamically (works for all 1,700+ Google Fonts).
 */
export function loadAnyGoogleFont(familyName: string): string {
  const clean = familyName.trim();
  if (!clean) return 'Inter';
  loadGoogleFont(clean);
  return clean;
}
