/**
 * Kategorien der Figuren.
 *
 * Farbe ist nur für drei Gruppen vergeben: Bei mehr als drei Farben, die im Graphen
 * gleichzeitig sichtbar sind, lassen sie sich bei Farbsehschwäche nicht mehr sicher
 * unterscheiden. Alle anderen Gruppen sind neutral und unterscheiden sich durch ihr Muster:
 * Heroen haben einen kräftigen Streifen, Fabelwesen einen schraffierten, Sterbliche einen
 * gestrichelten Rahmen. In der Fokusansicht steht die Kategorie zusätzlich als Text auf der Karte.
 * Die Farbwerte selbst stehen als CSS-Variablen in src/styles/global.css.
 */
export const CATEGORIES = {
  primordial: { label: 'Urgottheiten', colorVar: '--cat-1' },
  titan: { label: 'Titanen', colorVar: '--cat-2' },
  olympian: { label: 'Olympier', colorVar: '--cat-3' },
  deity: { label: 'Weitere Gottheiten', colorVar: '--cat-neutral' },
  nymph: { label: 'Nymphen', colorVar: '--cat-neutral' },
  creature: { label: 'Riesen & Fabelwesen', colorVar: '--cat-neutral' },
  hero: { label: 'Halbgötter & Heroen', colorVar: '--cat-strong' },
  mortal: { label: 'Sterbliche', colorVar: '--cat-neutral' },
} as const;

export type CategoryKey = keyof typeof CATEGORIES;

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as [CategoryKey, ...CategoryKey[]];

/**
 * Vorgefertigte Übersichten im Auswahlfeld „Ansicht“. Alle Figuren auf einmal sind unlesbar, deshalb
 * zeigen sie jeweils nur einige Gruppen; über die Legende lässt sich die Auswahl weiter anpassen.
 * Der Schlüssel steht in der URL (?bereich=heroen).
 */
export const SCOPES = {
  goetter: {
    label: 'Götter & Fabelwesen',
    categories: ['primordial', 'titan', 'olympian', 'deity', 'nymph', 'creature'],
  },
  gottheiten: { label: 'Nur Götter', categories: ['olympian', 'deity'] },
  titanen: { label: 'Nur Titanen', categories: ['titan'] },
  heroen: { label: 'Heroen & Sterbliche', categories: ['hero', 'mortal'] },
  alles: { label: 'Alles zusammen', categories: CATEGORY_KEYS },
} as const satisfies Record<string, { label: string; categories: readonly CategoryKey[] }>;

export type ScopeKey = keyof typeof SCOPES;

export const categoryColor = (key: CategoryKey) => `var(${CATEGORIES[key].colorVar})`;

/** Farbfeld für Legenden und Überschriften, inklusive Muster der neutralen Kategorien. */
export const swatchClass = (key: CategoryKey) => `legend-swatch legend-swatch--${key}`;
