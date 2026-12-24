/** Griechischer Name in Großbuchstaben ohne Akzente, wie auf antiken Inschriften. */
export const capitals = (greek: string) =>
  [...greek.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()].filter((letter) => /\p{L}/u.test(letter));
