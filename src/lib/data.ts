/**
 * Lädt die Content Collections einer Mythologie und baut daraus das Graph-Modell.
 * Nur auf dem Server bzw. beim Build verwenden (nutzt astro:content).
 */
import { getCollection, getEntry } from 'astro:content';
import { buildFamily, type FamilyData } from './family';
import type { MythologyKey } from './mythologies';

/** Figuren mit ihrer kurzen ID (`zeus`); in der Collection steht die Mythologie davor (`greek/zeus`). */
export async function loadFigures(mythology: MythologyKey) {
  const entries = await getCollection('figures', (entry) => entry.data.mythology === mythology);
  return entries.map((entry) => ({ id: entry.id.slice(mythology.length + 1), data: entry.data, entry }));
}

async function loadSources(mythology: MythologyKey) {
  const entry = await getEntry('sources', mythology);
  if (!entry) throw new Error(`src/content/${mythology}/sources.yaml fehlt`);
  return Object.entries(entry.data).map(([id, source]) => ({ id, ...source }));
}

export async function loadEpochs(mythology: MythologyKey) {
  const entry = await getEntry('epochs', mythology);
  if (!entry) throw new Error(`src/content/${mythology}/epochs.yaml fehlt`);
  return Object.entries(entry.data)
    .map(([id, epoch]) => ({ id, ...epoch }))
    .sort((a, b) => a.order - b.order);
}

const cached = new Map<MythologyKey, Promise<FamilyData>>();

export function loadFamily(mythology: MythologyKey): Promise<FamilyData> {
  let family = cached.get(mythology);
  if (!family) {
    family = (async () => {
      const [figures, sources] = await Promise.all([loadFigures(mythology), loadSources(mythology)]);
      return buildFamily(
        figures.map(({ id, data }) => ({ id, ...data })),
        sources,
      );
    })();
    cached.set(mythology, family);
  }
  return family;
}
