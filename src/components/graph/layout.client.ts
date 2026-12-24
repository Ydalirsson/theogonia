/** Layout im Browser: aus dem Build geladen oder live berechnet. */
import ELK from 'elkjs/lib/elk-api.js';
import workerUrl from 'elkjs/lib/elk-worker.min.js?url';
import type { MythologyKey } from '../../lib/mythologies';
import { urlsFor } from '../../lib/url';
import { computeLayout, type Layout, type LayoutInput } from './layout';

// Eigener Thread, damit die Seite während der Berechnung bedienbar bleibt.
const elk = new ELK({ workerUrl });

export const liveLayout = (input: LayoutInput): Promise<Layout> => computeLayout(elk, input);

let overview: Promise<Layout> | undefined;

/**
 * Alle Figuren mit allen Quellen: Das dauert mehrere Sekunden und steht deshalb schon seit dem Build in
 * data/overview.json. Fehlt die Datei, wird live gerechnet.
 */
export function overviewLayout(mythology: MythologyKey, input: LayoutInput): Promise<Layout> {
  overview ??= fetch(urlsFor(mythology).sectionUrl('data/overview.json'))
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<Layout>;
    })
    .catch((err) => {
      console.warn('Vorberechnete Übersicht fehlt, sie wird live berechnet:', err);
      return liveLayout(input);
    });
  return overview;
}
