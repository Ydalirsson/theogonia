import { MYTHOLOGIES, type Mythology, type MythologyKey } from './mythologies';

/**
 * Hängt einen Pfad an die Basis-URL der Seite an (wichtig für GitHub Pages,
 * wo die Seite z. B. unter /<repo-name>/ liegt).
 */
export function withBase(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

/** Adressen innerhalb einer Mythologie, z. B. /griechisch/figuren/zeus/. */
export function urlsFor(mythology: MythologyKey) {
  const { slug, places }: Mythology = MYTHOLOGIES[mythology];
  const sectionUrl = (path = '') => withBase(`${slug}/${path}`);
  return {
    sectionUrl,
    figureUrl: (id: string) => sectionUrl(`figuren/${id}/`),
    /** Stammbaum, auf Wunsch rund um eine Figur. Mit Orten ist die Startseite eine Karte, der Baum liegt darunter. */
    graphUrl: (focusId?: string) =>
      sectionUrl(focusId ? `stammbaum/${places ? 'alles/' : ''}?fokus=${encodeURIComponent(focusId)}` : 'stammbaum/'),
    /** Stammbaum eines Orts, auf Wunsch mit hervorgehobener Figur. */
    placeUrl: (place: string, figureId?: string) =>
      sectionUrl(`stammbaum/${place}/${figureId ? `?figur=${encodeURIComponent(figureId)}` : ''}`),
  };
}
