/**
 * Fertig berechnetes Layout des gesamten Stammbaums (Startansicht). Wird beim Build als statische Datei
 * dist/data/overview.json erzeugt, damit niemand im Browser darauf warten muss.
 */
import type { APIRoute } from 'astro';
import ELK from 'elkjs/lib/elk.bundled.js';
import { computeLayout, layoutInput, type Layout } from '../../../components/graph/layout';
import { loadFamily } from '../../../lib/data';
import type { FamilyData } from '../../../lib/family';
import { mythologyPaths, type MythologyKey } from '../../../lib/mythologies';

export const getStaticPaths = mythologyPaths;

function layoutEverything(data: FamilyData): Promise<Layout> {
  const everything = { personIds: new Set(data.persons.map((p) => p.id)), unions: data.unions };
  return computeLayout(new ELK(), layoutInput(data, everything, { compact: true, focus: null }));
}

// Der Entwicklungsserver ruft GET bei jedem Seitenaufruf auf; gerechnet wird nur bei geänderten Daten.
const cached = new WeakMap<FamilyData, Promise<Layout>>();

export const GET: APIRoute = async ({ props }) => {
  const data = await loadFamily(props.mythology as MythologyKey);
  const layout = cached.get(data) ?? layoutEverything(data);
  cached.set(data, layout);
  return new Response(JSON.stringify(await layout), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
