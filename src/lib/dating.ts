/** Antike Zeitrechnungen, auf die sich die Jahreszahlen im Zeitstrahl stützen. */
export const DATINGS = {
  paros: {
    label: 'Parische Chronik',
    text: 'Eine Marmortafel von der Insel Paros, 264/63 v. Chr. Sie zählt von ihrer Gegenwart rückwärts und behandelt Mythos und Geschichte gleich.',
  },
  eratosthenes: {
    label: 'Eratosthenes',
    text: 'Gelehrter in Alexandria, 3. Jahrhundert v. Chr. Sein Datum für Trojas Fall setzte sich in der Antike weitgehend durch.',
  },
  herodot: {
    label: 'Herodot',
    text: 'Geschichtsschreiber, 5. Jahrhundert v. Chr. Er gibt runde Abstände zu seiner eigenen Zeit an.',
  },
} as const satisfies Record<string, { label: string; text: string }>;

export type DatingKey = keyof typeof DATINGS;

export const DATING_KEYS = Object.keys(DATINGS) as [DatingKey, ...DatingKey[]];

interface AncientDate {
  year: number;
  by: DatingKey;
  approx: boolean;
}

/** Trojas Fall, der Fixpunkt der antiken Zeitrechnung. Herodot nennt dafür keine eigene Zahl. */
const FALL_OF_TROY: Partial<Record<DatingKey, number>> = { paros: 1209, eratosthenes: 1184 };

/** Das attische Jahr begann im Sommer, deshalb umfasst es zwei unserer Jahre: 1209/08 v. Chr. */
export const formatYear = ({ year, approx }: AncientDate) =>
  approx ? `um ${year} v. Chr.` : `${year}/${String((year - 1) % 100).padStart(2, '0')} v. Chr.`;

/** Abstand zu heute, gerundet. Ein Jahr 0 gab es nicht. */
export function yearsAgo({ year, approx }: AncientDate, today = new Date().getFullYear()): string {
  const step = approx ? 100 : 10;
  const years = Math.round((today + year - 1) / step) * step;
  return `vor rund ${years.toLocaleString('de-DE')} Jahren`;
}

/** Abstand zu Trojas Fall in derselben Zeitrechnung. */
export function relativeToTroy({ year, by }: AncientDate): string | undefined {
  const troy = FALL_OF_TROY[by];
  if (troy === undefined || troy === year) return undefined;
  const years = Math.abs(year - troy);
  return `${years} ${years === 1 ? 'Jahr' : 'Jahre'} ${year > troy ? 'vor' : 'nach'} Trojas Fall`;
}
