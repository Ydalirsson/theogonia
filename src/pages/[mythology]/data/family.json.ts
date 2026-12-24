/**
 * Graph-Daten für die Stammbaum-Komponente. Wird beim Build als statische
 * Datei dist/data/family.json erzeugt und vom Browser einmal geladen.
 */
import type { APIRoute } from 'astro';
import { loadFamily } from '../../../lib/data';
import { mythologyPaths, type MythologyKey } from '../../../lib/mythologies';

export const getStaticPaths = mythologyPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(JSON.stringify(await loadFamily(props.mythology as MythologyKey)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
