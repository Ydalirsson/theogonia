import { MYTHOLOGIES, type MythologyKey } from './mythologies';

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
  const sectionUrl = (path = '') => withBase(`${MYTHOLOGIES[mythology].slug}/${path}`);
  return {
    sectionUrl,
    figureUrl: (id: string) => sectionUrl(`figuren/${id}/`),
    graphUrl: (focusId?: string) =>
      sectionUrl(focusId ? `stammbaum/?fokus=${encodeURIComponent(focusId)}` : 'stammbaum/'),
  };
}
