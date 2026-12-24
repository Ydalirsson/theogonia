/**
 * Liest die Figuren einer Mythologie. Der Ordner bestimmt die Gruppe, der Dateiname die ID:
 * `figures/olympian/zeus.md` ist die Figur `zeus` in der Gruppe `olympian`. Innerhalb einer Gruppe darf es
 * weitere Unterordner geben.
 */
import { existsSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { glob, type Loader } from 'astro/loaders';
import { CATEGORY_KEYS } from './categories';

const ID = /^[a-z0-9-]+$/;

function groupOf(base: string, filePath: string): string {
  const [group = ''] = relative(resolve(base), filePath).split(sep);
  if (!(CATEGORY_KEYS as string[]).includes(group)) {
    throw new Error(`${filePath}: „${group}“ ist keine Gruppe. Erlaubte Ordner: ${CATEGORY_KEYS.join(', ')}`);
  }
  return group;
}

export function figureLoader(base: string): Loader {
  const files = new Map<string, string>();

  const loader = glob({
    pattern: '**/*.md',
    base,
    generateId: ({ entry }) => {
      const id = basename(entry, '.md');
      if (!ID.test(id)) throw new Error(`${entry}: Dateinamen bestehen nur aus Kleinbuchstaben, Ziffern und Bindestrichen`);
      // Verweise nennen nur die ID, deshalb muss sie über alle Ordner hinweg eindeutig sein.
      const other = files.get(id);
      if (other && other !== entry && existsSync(join(base, other))) {
        throw new Error(`Die Figur „${id}“ gibt es doppelt: ${other} und ${entry}`);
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
        parseData: (entry) => {
          if ('category' in entry.data) {
            throw new Error(`${entry.filePath}: „category“ bitte entfernen, die Gruppe ergibt sich aus dem Ordner`);
          }
          return context.parseData({ ...entry, data: { ...entry.data, category: groupOf(base, entry.filePath!) } });
        },
      }),
  };
}
