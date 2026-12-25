/**
 * Alle Mythologien der Seite. Der Schlüssel ist zugleich der Ordner unter src/content/.
 *
 * Eine neue Mythologie braucht einen Eintrag hier, einen Ordner mit Figuren, Quellen und Epochen und eine
 * Startseite samt Erkennungszeichen in src/components/homes.ts. Figurenliste, Stammbaum und Zeitstrahl entstehen von selbst.
 */
import { greekCapitals, runes } from './scripts';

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
  /** Ort, an den die Figuren dieser Gruppe gehören, wenn in der Datei kein anderer steht. */
  place?: string;
}

/**
 * Orte, auf die sich die Figuren verteilen, etwa die neun Welten. Hat eine Mythologie Orte, beginnt ihr Stammbaum mit
 * einer Karte, und jeder Ort bekommt einen eigenen Stammbaum unter /stammbaum/<ort>/.
 */
export interface Places {
  /** Bezeichnung in der Einzahl, z. B. `Welt`. */
  label: string;
  /** Name der Karte, z. B. `Yggdrasil`. */
  map: string;
  /** Der Schlüssel steht in der Adresse und in den Figurendateien (`place: asgard`). */
  entries: Record<string, Place>;
}

export interface Place {
  label: string;
  /** Wessen Welt das ist, z. B. `Welt der Asen`. */
  tagline: string;
  text: string;
  /** Figur, bei der das Fenster startet; ohne Angabe die mit den meisten Verbindungen. */
  center?: string;
}

export interface Mythology {
  /** Teil der Adresse, z. B. /griechisch/figuren/. */
  slug: string;
  /** Name in der Auswahl. */
  label: string;
  /** Gebeugt für Sätze wie „in der … Mythologie“. */
  inflected: string;
  description: string;
  /** Leitsatz auf der Startseite und in der Auswahl. */
  motto: string;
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
  places?: Places;
  /** Farbe der Browserleiste auf dem Handy; die übrigen Farben stehen in src/styles/global.css. */
  themeColor: string;
  /** Große Zierwörter hinter den Überschriften und „Ende“ in der Fußzeile, in alter Schrift. */
  backdrop: { figures: string; timeline: string; end: string; lang: string };
  /** Originalname in alter Schrift, für die Zierbuchstaben auf der Figurenseite. */
  transcribe: (original: string) => string[];
  /** Woher die Angaben stammen, für „mit Belegstellen aus … Quellen“. */
  sourceEra: string;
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
    motto: 'In Stein gemeißelt ist hier nichts',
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
    themeColor: '#0b4a96',
    // Götter, Zeit, Ende: Mit „telos“ schlossen griechische Schreiber ihre Handschriften ab.
    backdrop: { figures: 'ΘΕΟΙ', timeline: 'ΧΡΟΝΟΣ', end: 'ΤΕΛΟΣ', lang: 'el' },
    transcribe: greekCapitals,
    sourceEra: 'antiken',
    timeline: {
      intro:
        'Vom Chaos bis zu den ersten Olympischen Spielen. Antike Gelehrte haben ihren Mythen tatsächlich Jahreszahlen gegeben, und hier stehen sie.',
      description:
        'Die griechische Mythologie als Zeitstrahl: acht Epochen von der Entstehung der Welt bis zu den ersten Olympischen Spielen, mit antiken Jahreszahlen.',
      // Alpha ist 1, Beta 2. Die 6 schreibt man mit Sigma und Tau.
      numerals: ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'ΣΤ', 'Ζ', 'Η', 'Θ'],
    },
  },
  norse: {
    slug: 'nordisch',
    label: 'Nordisch',
    inflected: 'nordischen',
    description:
      'Asen, Wanen, Riesen und Helden der nordischen Mythologie – mit interaktivem Stammbaum und Belegen aus Edda und Sagas.',
    motto: 'Das Ende steht schon fest',
    lang: 'non',
    center: 'odin',
    categories: {
      aesir: { label: 'Asen', look: 'color-1', place: 'asgard' },
      vanir: { label: 'Wanen', look: 'color-3', place: 'vanaheim' },
      giant: { label: 'Riesen', look: 'color-2', place: 'joetunheim' },
      dwarf: { label: 'Zwerge', look: 'neutral', place: 'svartalfheim' },
      norn: { label: 'Nornen & Walküren', look: 'neutral', place: 'midgard' },
      creature: { label: 'Tiere & Ungeheuer', look: 'hatched' },
      hero: { label: 'Helden & Könige', look: 'strong', place: 'midgard' },
      mortal: { label: 'Menschen', look: 'dashed', place: 'midgard' },
    },
    scopes: {
      goetter: { label: 'Götter & Riesen', categories: ['aesir', 'vanir', 'giant', 'creature'] },
      asen: { label: 'Nur Götter', categories: ['aesir', 'vanir'] },
      helden: { label: 'Helden & Menschen', categories: ['norn', 'hero', 'mortal'] },
    },
    // Dass es neun Welten gibt, sagen die Lieder. Welche es sind, zählt keine Quelle auf; das ist die heute übliche Liste.
    // Für den Ort einer Figur zählt ihre Herkunft, außer eine Quelle weist ihr einen eigenen Platz zu.
    places: {
      label: 'Welt',
      map: 'Yggdrasil',
      entries: {
        asgard: {
          label: 'Asgard',
          tagline: 'Welt der Asen',
          text: 'Die Burg der Götter, verbunden mit den anderen Welten durch die Regenbogenbrücke Bifröst. Hier liegt auch Walhall.',
          center: 'odin',
        },
        vanaheim: {
          label: 'Vanaheim',
          tagline: 'Welt der Wanen',
          text: 'Über diese Welt erfährt man fast nichts. Ihre berühmtesten Bewohner leben seit dem Friedensschluss bei den Asen.',
          center: 'njoerd',
        },
        alfheim: {
          label: 'Alfheim',
          tagline: 'Welt der Lichtalben',
          text: 'Freyr bekam sie als Geschenk zum ersten Zahn. Von den Alben, die hier wohnen, ist kein einziger Name überliefert.',
        },
        midgard: {
          label: 'Midgard',
          tagline: 'Welt der Menschen',
          text: 'Die Mitte der Welt, von den Göttern mit Ymirs Wimpern eingezäunt. Ringsum liegt das Meer mit der Midgardschlange.',
          center: 'sigurd',
        },
        joetunheim: {
          label: 'Jötunheim',
          tagline: 'Welt der Riesen',
          text: 'Das wilde Land jenseits der Grenze. Mit keiner anderen Welt sind die Götter so eng verwandt.',
          center: 'loki',
        },
        svartalfheim: {
          label: 'Svartalfheim',
          tagline: 'Welt der Zwerge',
          text: 'Hier entstehen Thors Hammer, Odins Speer und Sifs goldenes Haar. Verwandtschaft ist bei Zwergen kaum überliefert.',
        },
        muspelheim: {
          label: 'Muspelheim',
          tagline: 'Welt des Feuers',
          text: 'Sie war schon da, bevor es Götter gab. Von hier bricht am Ende das Feuer hervor, das alles verbrennt.',
        },
        niflheim: {
          label: 'Niflheim',
          tagline: 'Welt aus Eis und Nebel',
          text: 'Aus der Quelle Hvergelmir strömen eisige Flüsse. Wo ihr Reif auf die Hitze aus Muspelheim traf, begann das Leben.',
        },
        hel: {
          label: 'Hel',
          tagline: 'Reich der Toten',
          text: 'Hierher kommt, wer an Krankheit oder Alter stirbt. Das Reich heißt wie seine Herrscherin.',
        },
      },
    },
    themeColor: '#7c2318',
    // Asen, Zeitalter, Ende – altnordisch æsir, ǫld und endir in Runen
    backdrop: { figures: 'ᛅᛋᛁᚱ', timeline: 'ᚢᛚᛏ', end: 'ᛁᚾᛏᛁᚱ', lang: 'non' },
    transcribe: runes,
    sourceEra: 'mittelalterlichen',
    timeline: {
      intro:
        'Jahreszahlen nennt hier niemand. Dafür steht das Ende schon fest, mit allen Zweikämpfen. Dazwischen reichen die Heldensagen bis in die Zeit der Völkerwanderung.',
      description:
        'Die nordische Mythologie als Zeitstrahl: von Ymir und dem ersten Eis über Sigurd und Balders Tod bis Ragnarök und der neuen Welt danach.',
      // Auf nordischen Runenkalendern dienten die Runen in dieser Reihenfolge als Zahlen.
      numerals: ['ᚠ', 'ᚢ', 'ᚦ', 'ᚬ', 'ᚱ', 'ᚴ', 'ᚼ', 'ᚾ', 'ᛁ'],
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
