/**
 * Fertig berechnetes Layout des gesamten Stammbaums (Startansicht). Wird beim Build als statische Datei
 * dist/data/overview.json erzeugt, damit niemand im Browser darauf warten muss.
 */
import type { APIRoute } from 'astro';
import ELK from 'elkjs/lib/elk.bundled.js';
import { computeLayout, layoutInput, type Layout } from '../../components/graph/layout';
import { loadFamily } from '../../lib/data';
import type { FamilyData } from '../../lib/family';

function layoutEverything(data: FamilyData): Promise<Layout> {
  const everything = { personIds: new Set(data.persons.map((p) => p.id)), unions: data.unions };
  return computeLayout(new ELK(), layoutInput(data, everything, { compact: true, focus: null }));
}

// Der Entwicklungsserver ruft GET bei jedem Seitenaufruf auf; gerechnet wird nur bei geänderten Daten.
let cached: { data: FamilyData; layout: Promise<Layout> } | undefined;

export const GET: APIRoute = async () => {
  const data = await loadFamily();
  if (cached?.data !== data) cached = { data, layout: layoutEverything(data) };
  return new Response(JSON.stringify(await cached.layout), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
