/**
 * Namen in zwei Formen: Odin heißt im Deutschen Wotan. Der Schalter im Seitenkopf bestimmt, welche Form zu sehen ist.
 * Gibt es keine deutsche Form, fehlt `german`, und der Name steht in beiden Stellungen gleich da.
 *
 * Statische Seiten enthalten beide Formen, global.css blendet eine davon aus (.name-nordic, .name-german). Der
 * Stammbaum entsteht erst im Browser und fragt die Stellung selbst ab (naming.client.ts).
 */
export type Naming = 'nordic' | 'german';

export interface Named {
  name: string;
  german?: string;
}

/** Wort im Fließtext und sein deutsches Gegenstück. */
export type WordPair = [nordic: string, german: string];

export const nameIn = ({ name, german }: Named, naming: Naming) => (naming === 'german' && german) || name;

/** Baut einen Text wie „mit Odin“ in beiden Formen. */
export function inBoth(build: (naming: Naming) => string): Named {
  const [name, german] = [build('nordic'), build('german')];
  return german === name ? { name } : { name, german };
}

/**
 * Zerlegt einen Text an den Namen, die eine deutsche Form haben, auch im Genitiv (Odins, Wotans). Zitate in „…“ bleiben,
 * wie sie sind. Das hilft auch bei Sätzen über einen Namen selbst.
 */
export function splitNames(text: string, pairs: WordPair[]): Named[] {
  if (pairs.length === 0) return [{ name: text }];
  const german = new Map(pairs);
  // Längere zuerst, sonst träfe „Fenrir“ vor „Wolf Fenrir“. Mit Bindestrich davor ist es ein anderer Name: Utgard-Loki.
  const words = [...german.keys()].sort((a, b) => b.length - a.length).join('|');
  const pattern = new RegExp(`„[^“]*“|(?<![\\p{L}-])(${words})(s?)(?!\\p{L})`, 'gu');

  const parts: Named[] = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const [whole, word, genitive] = match;
    if (!word) continue;
    if (match.index > end) parts.push({ name: text.slice(end, match.index) });
    parts.push({ name: whole, german: german.get(word)! + genitive });
    end = match.index + whole.length;
  }
  if (end < text.length) parts.push({ name: text.slice(end) });
  return parts;
}

export const swapNames = (text: string, pairs: WordPair[], naming: Naming) =>
  splitNames(text, pairs)
    .map((part) => nameIn(part, naming))
    .join('');

/** Wie splitNames, für fertiges HTML: Nur der Text zwischen den Tags wird angefasst. */
export const namedHtml = (html: string, pairs: WordPair[]) =>
  html.replace(/<[^>]*>|[^<]+/g, (piece) =>
    piece.startsWith('<')
      ? piece
      : splitNames(piece, pairs)
          .map(({ name, german }) =>
            german ? `<span class="name-nordic">${name}</span><span class="name-german">${german}</span>` : name,
          )
          .join(''),
  );
