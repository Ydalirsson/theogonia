/** Namen in alten Schriften, nur als Gestaltung. Jede Funktion liefert die einzelnen Zeichen. */

/** Griechische Großbuchstaben ohne Akzente, wie auf antiken Inschriften. */
export const greekCapitals = (name: string) =>
  [...name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()].filter((letter) => /\p{L}/u.test(letter));

/** Die 16 Runen des jüngeren Futhark (Langzweigrunen) und die altnordischen Laute, für die sie stehen. */
const FUTHARK: Record<string, string> = {
  ᚠ: 'f',
  ᚢ: 'uúoóvwyýöøœ',
  ᚦ: 'þð',
  ᚱ: 'r',
  ᚴ: 'gkcq',
  ᚼ: 'h',
  ᚾ: 'n',
  ᛁ: 'iíeéj',
  ᛅ: 'aáæ',
  ᛋ: 'sz',
  ᛏ: 'td',
  ᛒ: 'bp',
  ᛘ: 'm',
  ᛚ: 'l',
};
const RUNES = new Map(Object.entries(FUTHARK).flatMap(([rune, letters]) => [...letters].map((l) => [l, rune] as const)));

/** Umschrift in Runen. Doppelte Laute ritzte man nur einmal: Óðinn wird zu ᚢᚦᛁᚾ. */
export const runes = (name: string) =>
  [...name.normalize('NFC').toLowerCase()]
    .flatMap((letter) => RUNES.get(letter) ?? [])
    .filter((rune, i, all) => rune !== all[i - 1]);
