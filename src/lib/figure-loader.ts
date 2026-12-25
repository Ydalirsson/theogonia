/**
 * Liest die Figuren aller Mythologien. Die Ordner bestimmen Mythologie und Gruppe, der Dateiname die ID:
 * `greek/figures/olympian/zeus.md` ist die Figur `greek/zeus` in der Gruppe `olympian`. Innerhalb einer Gruppe
 * darf es weitere Unterordner geben.
 */
import { existsSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { glob, type Loader } from 'astro/loaders';
import { MYTHOLOGIES, type Mythology, type MythologyKey } from './mythologies';

const ID = /^[a-z0-9-]+$/;

/** Mythologie und Gruppe aus einem Pfad wie `greek/figures/olympian/zeus.md`. */
function placeOf(entry: string): { mythology: string; category: string } {
  const [mythology = '', , category = ''] = entry.split('/');
  if (!Object.hasOwn(MYTHOLOGIES, mythology)) {
    throw new Error(`${entry}: Für den Ordner „${mythology}“ fehlt ein Eintrag in src/lib/mythologies.ts`);
  }
  const groups = MYTHOLOGIES[mythology as MythologyKey].categories;
  if (!Object.hasOwn(groups, category)) {
    throw new Error(`${entry}: „${category}“ ist keine Gruppe. Erlaubte Ordner: ${Object.keys(groups).join(', ')}`);
  }
  return { mythology, category };
}

/** Ort aus der Datei oder von der Gruppe; Mythologien ohne Orte haben keinen. */
function worldOf(entry: string, mythology: string, category: string, given: unknown): string | undefined {
  const { places, categories } = MYTHOLOGIES[mythology as MythologyKey] as Mythology;
  if (!places) {
    if (given) throw new Error(`${entry}: „place“ gibt es nur, wenn die Mythologie in mythologies.ts Orte hat`);
    return undefined;
  }
  const place = given ?? categories[category]!.place;
  if (typeof place !== 'string' || !Object.hasOwn(places.entries, place)) {
    throw new Error(`${entry}: „place: ${place ?? '(fehlt)'}“ ist kein Ort. Erlaubt: ${Object.keys(places.entries).join(', ')}`);
  }
  return place;
}

export function figureLoader(base: string): Loader {
  const files = new Map<string, string>();

  const loader = glob({
    pattern: '*/figures/**/*.md',
    base,
    generateId: ({ entry }) => {
      const name = basename(entry, '.md');
      if (!ID.test(name)) {
        throw new Error(`${entry}: Dateinamen bestehen nur aus Kleinbuchstaben, Ziffern und Bindestrichen`);
      }
      // Verweise nennen nur den Dateinamen, deshalb muss er innerhalb einer Mythologie eindeutig sein.
      const id = `${placeOf(entry).mythology}/${name}`;
      const other = files.get(id);
      if (other && other !== entry && existsSync(join(base, other))) {
        throw new Error(`Die Figur „${name}“ gibt es doppelt: ${other} und ${entry}`);
      }
      files.set(id, entry);
      return id;
    },
  });

  return {
    ...loader,
    name: 'figures',
    load: (context) =>
      loader.load({
        ...context,
        parseData: (figure) => {
          if ('category' in figure.data) {
            throw new Error(`${figure.filePath}: „category“ bitte entfernen, die Gruppe ergibt sich aus dem Ordner`);
          }
          const entry = relative(resolve(base), figure.filePath!).split(sep).join('/');
          const { mythology, category } = placeOf(entry);
          const place = worldOf(entry, mythology, category, figure.data.place);
          return context.parseData({ ...figure, data: { ...figure.data, mythology, category, ...(place && { place }) } });
        },
      }),
  };
}
