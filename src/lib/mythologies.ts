/**
 * Alle Mythologien der Seite. Der Schlüssel ist zugleich der Ordner unter src/content/.
 *
 * Eine neue Mythologie braucht einen Eintrag hier, einen Ordner mit Figuren, Quellen und Epochen und eine
 * Startseite in src/pages/[mythology]/index.astro. Figurenliste, Stammbaum und Zeitstrahl entstehen von selbst.
 */

/**
 * Aussehen einer Gruppe.
 *
 * Farbe gibt es nur für drei Gruppen: Bei mehr als drei Farben, die im Graphen gleichzeitig sichtbar sind, lassen
 * sie sich bei Farbsehschwäche nicht mehr sicher unterscheiden. Alle anderen Gruppen sind neutral und unterscheiden
 * sich durch ihr Muster: kräftiger oder schraffierter Streifen, gestrichelter Rahmen. In der Fokusansicht steht die
 * Gruppe zusätzlich als Text auf der Karte. Die Farbwerte stehen als CSS-Variablen in src/styles/global.css.
 */
const LOOKS = {
  'color-1': '--cat-1',
  'color-2': '--cat-2',
  'color-3': '--cat-3',
  neutral: '--cat-neutral',
  strong: '--cat-strong',
  hatched: '--cat-neutral',
  dashed: '--cat-neutral',
} as const;

export interface Category {
  label: string;
  look: keyof typeof LOOKS;
}

export interface Mythology {
  /** Teil der Adresse, z. B. /griechisch/figuren/. */
  slug: string;
  /** Name in der Auswahl. */
  label: string;
  /** Gebeugt für Sätze wie „in der … Mythologie“. */
  inflected: string;
  description: string;
  /** Sprache der Originalnamen (BCP 47). */
  lang: string;
  /** Figur, bei der das Fenster des Stammbaums startet. */
  center: string;
  /** Gruppen der Figuren; die Schlüssel sind die Ordner unter figures/. */
  categories: Record<string, Category>;
  /**
   * Vorgefertigte Übersichten im Auswahlfeld „Ansicht“ des Stammbaums; „Alles zusammen“ kommt von selbst dazu.
   * Der Schlüssel steht in der URL (?bereich=heroen).
   */
  scopes: Record<string, { label: string; categories: string[] }>;
  /** Große Zierwörter hinter den Überschriften. */
  backdrop: { figures: string; timeline: string; lang: string };
  timeline: {
    intro: string;
    description: string;
    /** Zahlzeichen der Epochen; ohne Angabe 1, 2, 3 … */
    numerals?: string[];
  };
}

const defineMythologies = <Key extends string>(mythologies: Record<Key, Mythology>) => mythologies;

export const MYTHOLOGIES = defineMythologies({
  greek: {
    slug: 'griechisch',
    label: 'Griechisch',
    inflected: 'griechischen',
    description:
      'Götter, Titanen und Heldinnen der griechischen Mythologie – mit interaktivem Stammbaum und Quellenangaben.',
    lang: 'grc',
    center: 'zeus',
    categories: {
      primordial: { label: 'Urgottheiten', look: 'color-1' },
      titan: { label: 'Titanen', look: 'color-2' },
      olympian: { label: 'Olympier', look: 'color-3' },
      deity: { label: 'Weitere Gottheiten', look: 'neutral' },
      nymph: { label: 'Nymphen', look: 'neutral' },
      creature: { label: 'Riesen & Fabelwesen', look: 'hatched' },
      hero: { label: 'Halbgötter & Heroen', look: 'strong' },
      mortal: { label: 'Sterbliche', look: 'dashed' },
    },
    scopes: {
      goetter: {
        label: 'Götter & Fabelwesen',
        categories: ['primordial', 'titan', 'olympian', 'deity', 'nymph', 'creature'],
      },
      gottheiten: { label: 'Nur Götter', categories: ['olympian', 'deity'] },
      titanen: { label: 'Nur Titanen', categories: ['titan'] },
      heroen: { label: 'Heroen & Sterbliche', categories: ['hero', 'mortal'] },
    },
    backdrop: { figures: 'ΘΕΟΙ', timeline: 'ΧΡΟΝΟΣ', lang: 'el' },
    timeline: {
      intro:
        'Vom Chaos bis zu den ersten Olympischen Spielen. Antike Gelehrte haben ihren Mythen tatsächlich Jahreszahlen gegeben, und hier stehen sie.',
      description:
        'Die griechische Mythologie als Zeitstrahl: acht Epochen von der Entstehung der Welt bis zu den ersten Olympischen Spielen, mit antiken Jahreszahlen.',
      // Alpha ist 1, Beta 2. Die 6 schreibt man mit Sigma und Tau.
      numerals: ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'ΣΤ', 'Ζ', 'Η', 'Θ'],
    },
  },
});

export type MythologyKey = keyof typeof MYTHOLOGIES;

export const MYTHOLOGY_KEYS = Object.keys(MYTHOLOGIES) as [MythologyKey, ...MythologyKey[]];

/** Ein Pfad je Mythologie, für getStaticPaths der Seiten unter src/pages/[mythology]/. */
export const mythologyPaths = () =>
  MYTHOLOGY_KEYS.map((key) => ({ params: { mythology: MYTHOLOGIES[key].slug }, props: { mythology: key } }));

export function scopesOf({ scopes, categories }: Mythology): Mythology['scopes'] {
  return { ...scopes, alles: { label: 'Alles zusammen', categories: Object.keys(categories) } };
}

export const categoryColor = ({ look }: Category) => `var(${LOOKS[look]})`;

/** Farbfeld für Legenden und Überschriften, inklusive Muster der neutralen Gruppen. */
export const swatchClass = ({ look }: Category) => `legend-swatch legend-swatch--${look}`;
