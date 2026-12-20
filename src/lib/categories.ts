/**
 * Kategorien der Figuren.
 *
 * Farbe ist nur für drei Gruppen vergeben: Bei mehr als drei Farben, die im Graphen
 * gleichzeitig sichtbar sind, lassen sie sich bei Farbsehschwäche nicht mehr sicher
 * unterscheiden. Alle anderen Gruppen sind neutral; jeder Knoten zeigt seine Kategorie
 * zusätzlich als Text, Sterbliche haben außerdem einen gestrichelten Rahmen.
 * Die Farbwerte selbst stehen als CSS-Variablen in src/styles/global.css.
 */
export const CATEGORIES = {
  primordial: { label: 'Urgottheiten', colorVar: '--cat-1' },
  titan: { label: 'Titanen', colorVar: '--cat-2' },
  olympian: { label: 'Olympier', colorVar: '--cat-3' },
  deity: { label: 'Weitere Gottheiten', colorVar: '--cat-neutral' },
  nymph: { label: 'Nymphen', colorVar: '--cat-neutral' },
  mortal: { label: 'Sterbliche', colorVar: '--cat-neutral' },
} as const;

export type CategoryKey = keyof typeof CATEGORIES;

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as [CategoryKey, ...CategoryKey[]];

export const categoryColor = (key: CategoryKey) => `var(${CATEGORIES[key].colorVar})`;
