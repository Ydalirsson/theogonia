/**
 * Hängt einen Pfad an die Basis-URL der Seite an (wichtig für GitHub Pages,
 * wo die Seite z. B. unter /<repo-name>/ liegt).
 */
export function withBase(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

export const figureUrl = (id: string) => withBase(`figuren/${id}/`);
export const graphUrl = (focusId?: string) =>
  withBase(focusId ? `stammbaum/?fokus=${encodeURIComponent(focusId)}` : 'stammbaum/');
