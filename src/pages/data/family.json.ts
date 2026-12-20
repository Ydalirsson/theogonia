/**
 * Graph-Daten für die Stammbaum-Komponente. Wird beim Build als statische
 * Datei dist/data/family.json erzeugt und vom Browser einmal geladen.
 */
import type { APIRoute } from 'astro';
import { loadFamily } from '../../lib/data';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await loadFamily()), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
