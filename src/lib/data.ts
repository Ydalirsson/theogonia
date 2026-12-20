/**
 * Lädt die Content Collections und baut daraus das Graph-Modell.
 * Nur auf dem Server bzw. beim Build verwenden (nutzt astro:content).
 */
import { getCollection } from 'astro:content';
import { buildFamily, type FamilyData } from './family';

let cached: Promise<FamilyData> | undefined;

export function loadFamily(): Promise<FamilyData> {
  cached ??= (async () => {
    const [figures, sources] = await Promise.all([getCollection('figures'), getCollection('sources')]);
    return buildFamily(
      figures.map((f) => ({ id: f.id, ...f.data })),
      sources.map((s) => ({ id: s.id, ...s.data })),
    );
  })();
  return cached;
}
