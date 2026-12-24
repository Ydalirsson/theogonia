/**
 * Zeichen, die hinter dem Namen einer Figur stehen (Feld `icon` in den Markdown-Dateien).
 *
 * Wo es ein astronomisches Zeichen gibt, wird es verwendet: Planeten, Sonne, Mond und die ersten
 * Asteroiden heißen nach den römischen Gegenstücken der Götter. Olympier ohne eigenen Himmelskörper
 * bekommen stattdessen ein Attribut aus der antiken Kunst.
 *
 * Eigene Zeichnungen im Raster 24 × 24, Linien in der Textfarbe (siehe .figure-symbol in global.css).
 */
const ASTRO = 'Astronomisches Zeichen:';
const ATTRIBUTE = 'Attribut:';

export const SYMBOLS = {
  // Astronomische Zeichen
  sonne: { label: `${ASTRO} Sonne`, body: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1" />' },
  mond: { label: `${ASTRO} Mond`, body: '<path d="M16 3.2a9.2 9.2 0 1 0 0 17.6 10.6 10.6 0 0 1 0-17.6z"/>' },
  merkur: {
    label: `${ASTRO} Merkur`,
    body: '<path d="M7.5 2a4.5 4.5 0 0 0 9 0"/><circle cx="12" cy="11" r="4.5"/><path d="M12 15.5V22M8.5 19h7"/>',
  },
  venus: { label: `${ASTRO} Venus`, body: '<circle cx="12" cy="8" r="5.5"/><path d="M12 13.5V22M8 18h8"/>' },
  erde: { label: `${ASTRO} Erde`, body: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>' },
  mars: { label: `${ASTRO} Mars`, body: '<circle cx="10" cy="14" r="6"/><path d="M14.3 9.7 21 3M15 3h6v6"/>' },
  jupiter: {
    label: `${ASTRO} Jupiter`,
    body: '<path d="M4.5 6.5C5 4.2 6.9 3 8.8 3c2.7 0 4.2 2 4.2 4.5 0 4-3.5 7-8.5 8.5H20.5M16.5 4v18"/>',
  },
  saturn: {
    label: `${ASTRO} Saturn`,
    body: '<path d="M8 2v15M4.5 5.5h7.5M8 11.5c1-1.8 2.7-2.8 4.5-2.8 2.5 0 4 1.7 4 4 0 3-2.7 4.3-2.7 6.6 0 1.7 1.5 2.4 3.2 1.5"/>',
  },
  uranus: {
    label: `${ASTRO} Uranus`,
    body: '<path d="M6 2.5v11M18 2.5v11M6 8h12M12 2.5V16"/><circle cx="12" cy="18.7" r="2.7"/>',
  },
  neptun: {
    label: `${ASTRO} Neptun`,
    body: '<path d="M5 3.5V8a7 7 0 0 0 14 0V3.5M12 2.5V22M8 18.5h8M3 5.5l2-2.5 2 2.5M10 5l2-2.5L14 5M17 5.5 19 3l2 2.5"/>',
  },
  pluto: { label: `${ASTRO} Pluto`, body: '<path d="M8 21V3h5.5a4.5 4.5 0 0 1 0 9H8M8 21h9"/>' },
  ceres: {
    label: `${ASTRO} Ceres`,
    body: '<path d="M7.5 4.3a6 6 0 1 1 0 8.4M12 14.5V22M8 18.5h8"/>',
  },
  pallas: { label: `${ASTRO} Pallas`, body: '<path d="m12 2 5 5.8-5 5.8-5-5.8zM12 13.6V22M8 18h8"/>' },
  juno: {
    label: `${ASTRO} Juno`,
    body: '<path d="M12 2v20M7 7.5h10M8.5 4l7 7M15.5 4l-7 7M8 18h8"/>',
  },
  vesta: {
    label: `${ASTRO} Vesta`,
    body: '<path d="M3 12h4.5L12 21l4.5-9H21M12 2c3.5 3.5 3.5 6 0 9-3.5-3-3.5-5.5 0-9z"/>',
  },
  // Attribute
  leier: {
    label: `${ATTRIBUTE} Leier`,
    body: '<path d="M7 3C3.5 6 3.5 17 12 17S20.5 6 17 3M6 7h12M10 7v9.5M14 7v9.5M12 17v4M8 21h8"/>',
  },
  bogen: {
    label: `${ATTRIBUTE} Pfeil und Bogen`,
    body: '<path d="M8 2c8 4 8 16 0 20zM2 12h20M18 8l4 4-4 4"/>',
  },
  traube: {
    label: `${ATTRIBUTE} Weintraube`,
    body: '<path d="M12 6V2M12 4c1.5-1.5 3.5-2 6-1.5"/><g fill="currentColor" stroke="none"><circle cx="7.5" cy="9" r="2.4"/><circle cx="12.5" cy="9" r="2.4"/><circle cx="17.5" cy="9" r="2.4"/><circle cx="10" cy="13.7" r="2.4"/><circle cx="15" cy="13.7" r="2.4"/><circle cx="12.5" cy="18.4" r="2.4"/></g>',
  },
  hammer: { label: `${ATTRIBUTE} Schmiedehammer`, body: '<path d="M4 4h12l4 3.5V10H4zM11 10v12"/>' },
  granatapfel: {
    label: `${ATTRIBUTE} Granatapfel`,
    body: '<circle cx="12" cy="14.5" r="7"/><path d="M9.5 7.7 8 3l4 2 4-2-1.5 4.7"/><g fill="currentColor" stroke="none"><circle cx="9.3" cy="13" r="1.3"/><circle cx="14.7" cy="13" r="1.3"/><circle cx="12" cy="17" r="1.3"/></g>',
  },
  speer: { label: `${ATTRIBUTE} Speer`, body: '<path d="M3 21 15.5 8.5M14 10l1-6 6-1-1 6z"/>' },
  mjoelnir: {
    label: `${ATTRIBUTE} Thors Hammer`,
    body: '<path d="M10 3h4v9h7l-2 7h-5l-2 2.5L10 19H5l-2-7h7z"/>',
  },
  horn: { label: `${ATTRIBUTE} Horn`, body: '<path d="M3 5c1 9 7 15 18 15v-6C13 14 8 11 7 4zM16 13.2v6.4M7.5 7.5l-3.7 1.8"/>' },
  apfel: {
    label: `${ATTRIBUTE} Apfel`,
    body: '<path d="M12 8c-2-1.5-8-1.5-8 4.5S8.5 22 12 20c3.5 2 8-3.5 8-9.500S14 6.5 12 8zM12 8c0-2.5 1-4.5 3.5-5.5"/>',
  },
  mistel: {
    label: `${ATTRIBUTE} Mistelzweig`,
    body: '<path d="M12 21v-9M12 12C5 13 3 8 3 4c6 0 9 3 9 8zM12 12c7 1 9-4 9-8-6 0-9 3-9 8z"/><g fill="currentColor" stroke="none"><circle cx="9.5" cy="16.5" r="1.7"/><circle cx="14.5" cy="16.5" r="1.7"/></g>',
  },
  schiff: { label: `${ATTRIBUTE} Schiff`, body: '<path d="M2 11c1 6 4 8 10 8s9-2 10-8M12 19V3M12 4h6v7h-6"/>' },
  ski: { label: `${ATTRIBUTE} Ski`, body: '<path d="M6 22V6c0-2 1-4 3-4M12 22V6c0-2 1-4 3-4M19 8v14M17 19h4"/>' },
  aeskulapstab: {
    label: `${ATTRIBUTE} Äskulapstab`,
    body: '<path d="M12 2v20M7.5 6.5C7.5 3 16 3.5 16 7S8 10.5 8 13.5s7 2 7 4.5-3 2.5-5.5 2"/>',
  },
} as const satisfies Record<string, { label: string; body: string }>;

export type SymbolKey = keyof typeof SYMBOLS;

export const SYMBOL_KEYS = Object.keys(SYMBOLS) as [SymbolKey, ...SymbolKey[]];
