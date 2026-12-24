/**
 * Liest die Figuren aller Mythologien. Die Ordner bestimmen Mythologie und Gruppe, der Dateiname die ID:
 * `greek/figures/olympian/zeus.md` ist die Figur `greek/zeus` in der Gruppe `olympian`. Innerhalb einer Gruppe
 * darf es weitere Unterordner geben.
 */
import { existsSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { glob, type Loader } from 'astro/loaders';
import { MYTHOLOGIES, type MythologyKey } from './mythologies';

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
          return context.parseData({ ...figure, data: { ...figure.data, ...placeOf(entry) } });
        },
      }),
  };
}
