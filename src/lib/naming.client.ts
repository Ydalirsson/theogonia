/**
 * Stellung des Namensschalters im Browser. Sie steht als data-names am <html>, gesetzt von einem kleinen Skript in
 * Document.astro, bevor etwas zu sehen ist, und bleibt für den nächsten Besuch gespeichert.
 */
import type { Naming } from './names';

/** Derselbe Schlüssel steht in Document.astro. */
const STORAGE_KEY = 'names';
const CHANGE = 'naming-change';

export const currentNaming = (): Naming => (document.documentElement.dataset.names === 'german' ? 'german' : 'nordic');

export function setNaming(naming: Naming) {
  document.documentElement.dataset.names = naming;
  try {
    localStorage.setItem(STORAGE_KEY, naming);
  } catch {
    // Speicher gesperrt: Die Wahl gilt dann nur für diese Seite.
  }
  window.dispatchEvent(new Event(CHANGE));
}

export function onNamingChange(callback: () => void) {
  window.addEventListener(CHANGE, callback);
  return () => window.removeEventListener(CHANGE, callback);
}

// „Zurück“ zeigt oft die eingefrorene Seite von vorhin, also mit der alten Stellung.
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && stored !== currentNaming()) setNaming(stored === 'german' ? 'german' : 'nordic');
  } catch {
    // siehe oben
  }
});
