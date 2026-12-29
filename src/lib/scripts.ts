/** Namen in alten Schriften, nur als Gestaltung. Jede Funktion liefert die einzelnen Zeichen. */

/** Griechische Großbuchstaben ohne Akzente, wie auf antiken Inschriften. */
export const greekCapitals = (name: string) =>
  [...name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()].filter((letter) => /\p{L}/u.test(letter));

/**
 * Runen des älteren Futhark in ihrer überlieferten Reihenfolge und die altnordischen Laute, für die sie hier stehen.
 * Alle Runen der Seite kommen aus dieser Tabelle. S ist das mehrfach gewinkelte ᛊ, nicht der Blitz ᛋ, den die SS
 * benutzt hat. Altnordisch ö (ǫ) ist aus a entstanden. Ohne eigenen Laut in den Namen: ᛇ, ᛉ und ᛜ.
 */
const FUTHARK: Record<string, string> = {
  ᚠ: 'f',
  ᚢ: 'uúyý',
  ᚦ: 'þ',
  ᚨ: 'aáæöǫ',
  ᚱ: 'r',
  ᚲ: 'kcq',
  ᚷ: 'g',
  ᚹ: 'vw',
  ᚺ: 'h',
  ᚾ: 'n',
  ᛁ: 'ií',
  ᛃ: 'j',
  ᛈ: 'p',
  ᛊ: 'sz',
  ᛏ: 't',
  ᛒ: 'b',
  ᛖ: 'eé',
  ᛗ: 'm',
  ᛚ: 'l',
  ᛞ: 'dð',
  ᛟ: 'oóøœ',
};
/** Die Runenreihe selbst, z. B. zum Zählen. */
export const FUTHARK_ROW = Object.keys(FUTHARK);
const RUNES = new Map(Object.entries(FUTHARK).flatMap(([rune, letters]) => [...letters].map((l) => [l, rune] as const)));

/** Umschrift in Runen. Doppelte Laute ritzte man nur einmal: Óðinn wird zu ᛟᛞᛁᚾ. */
export const runes = (name: string) =>
  [...name.normalize('NFC').toLowerCase().replaceAll('x', 'ks')]
    .flatMap((letter) => RUNES.get(letter) ?? [])
    .filter((rune, i, all) => rune !== all[i - 1]);
