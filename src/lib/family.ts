/**
 * Graph-Modell für den Stammbaum.
 *
 * Statt Eltern direkt mit ihren Kindern zu verbinden, bekommt jede Verbindung
 * (ein oder zwei Elternteile) einen eigenen kleinen Knoten:
 *
 *   Zeus ──┐
 *          ├──(●)──┬──> Ares
 *   Hera ──┘       └──> Hephaistos
 *
 * So lassen sich Geburten mit nur einem Elternteil, mehrere Partner und
 * widersprüchliche Quellen einheitlich abbilden.
 *
 * Dieses Modul ist reines TypeScript ohne Astro-Importe, damit es sowohl beim
 * Build als auch im Browser (Graph-Komponente) genutzt werden kann.
 */
import { swapNames, type Named, type WordPair } from './names';
import type { SymbolKey } from './symbols';

export interface SourceInfo {
  id: string;
  author?: string;
  label?: string;
  title: string;
  date: string;
  year: number;
}

/** Kurzname einer Quelle für Beschriftungen. */
export const sourceLabel = ({ label, author, title }: SourceInfo) => label ?? author ?? title;

/** Vollständige Angabe mit Belegstelle, z. B. „Hesiod, Theogonie 116–122“. */
export function citeSource({ author, title }: SourceInfo, ref?: string): string {
  const work = author ? `${author}, ${title}` : title;
  if (!ref) return work;
  // Beginnt die Stelle mit dem Namen eines Liedes oder Kapitels, gehört ein Komma davor.
  return /^\p{Lu}\p{L}{2,}(?![\p{L}.])/u.test(ref) ? `${work}, ${ref}` : `${work} ${ref}`;
}

export interface FigureInput {
  id: string;
  name: string;
  /** Deutsche Form und der Wortlaut, den sie im Fließtext ersetzt (siehe content.config.ts). */
  german?: string;
  germanReplaces?: string;
  /** Name in der Originalsprache. */
  original?: string;
  /** Schlüssel einer Gruppe der Mythologie. */
  category: string;
  /** Orte, falls die Mythologie welche hat, der wichtigste zuerst. */
  place?: string[];
  icon?: SymbolKey;
  parentage: { parents: string[]; otherParent?: string; source: string; ref?: string; note?: string; place?: string }[];
  partners: { id: string; source: string; ref?: string; place?: string }[];
}

export interface Person extends Named {
  id: string;
  /** Name in der Originalsprache. */
  original?: string;
  /** Schlüssel einer Gruppe der Mythologie. */
  category: string;
  /** Orte, falls die Mythologie welche hat, z. B. `asgard`; der wichtigste steht vorn. */
  places?: string[];
  icon?: SymbolKey;
}

/** Laut `source` stammt `child` von dieser Verbindung ab. */
export interface Descent {
  child: string;
  source: string;
  ref?: string;
  note?: string;
  /** Nur an diesem Ort erzählt man es so. */
  place?: string;
}

/** Beleg für eine Partnerschaft ohne gemeinsame Kinder. */
export interface Attestation {
  source: string;
  ref?: string;
  place?: string;
}

export interface Union {
  id: string;
  parents: string[];
  /** Name eines Elternteils ohne eigenen Knoten oder `UNNAMED_PARENT`. */
  otherParent?: string;
  /** Eltern mit eigenem Eintrag, die im aktuellen Bereich ausgeblendet sind (siehe hidePersons). */
  hiddenParents?: string[];
  /** Kinder, die an einem anderen Ort zu Hause sind; nur gesetzt, wenn hidePersons sie behalten soll. */
  hiddenChildren?: string[];
  descents: Descent[];
  attestations: Attestation[];
}

export interface FamilyData {
  persons: Person[];
  unions: Union[];
  sources: SourceInfo[];
  /** Namen, die im Fließtext dem Schalter für deutsche Namen folgen. */
  wordPairs: WordPair[];
}

/** Wert von `otherParent`, wenn die Quelle den zweiten Elternteil nicht nennt. */
export const UNNAMED_PARENT = 'ungenannt';

export const unionId = (parents: string[], otherParent?: string) =>
  `u:${[...parents].sort().join('+')}${otherParent ? `~${otherParent}` : ''}`;

/**
 * Baut das Graph-Modell auf und prüft alle Verweise.
 * Wirft einen Fehler mit allen Problemen auf einmal, damit der Build
 * bei Tippfehlern in IDs abbricht.
 */
export function buildFamily(figures: FigureInput[], sources: SourceInfo[]): FamilyData {
  const personIds = new Set(figures.map((f) => f.id));
  const sourceIds = new Set(sources.map((s) => s.id));
  const unions = new Map<string, Union>();
  const errors: string[] = [];

  const checkPerson = (id: string, where: string) => {
    if (!personIds.has(id)) errors.push(`${where}: unbekannte Figur "${id}"`);
  };
  const checkSource = (id: string, where: string) => {
    if (!sourceIds.has(id)) errors.push(`${where}: unbekannte Quelle "${id}"`);
  };
  const getUnion = (parents: string[], otherParent?: string) => {
    const id = unionId(parents, otherParent);
    let union = unions.get(id);
    if (!union) {
      union = { id, parents: [...parents].sort(), otherParent, descents: [], attestations: [] };
      unions.set(id, union);
    }
    return union;
  };

  for (const figure of figures) {
    figure.parentage.forEach((entry, i) => {
      const where = `${figure.id}.md › parentage[${i}]`;
      entry.parents.forEach((p) => checkPerson(p, where));
      checkSource(entry.source, where);
      if (entry.parents.includes(figure.id)) errors.push(`${where}: Figur ist ihr eigener Elternteil`);
      if (new Set(entry.parents).size !== entry.parents.length) errors.push(`${where}: Elternteil doppelt angegeben`);
      if (entry.otherParent && entry.parents.length > 1) {
        errors.push(`${where}: "otherParent" ist nur bei einem einzelnen Elternteil erlaubt`);
      }
      getUnion(entry.parents, entry.otherParent).descents.push({
        child: figure.id,
        source: entry.source,
        ref: entry.ref,
        note: entry.note,
        place: entry.place,
      });
    });

    figure.partners.forEach((entry, i) => {
      const where = `${figure.id}.md › partners[${i}]`;
      checkPerson(entry.id, where);
      checkSource(entry.source, where);
      if (entry.id === figure.id) errors.push(`${where}: Figur ist ihr eigener Partner`);
      const union = getUnion([figure.id, entry.id]);
      // Beide Seiten dürfen die Partnerschaft eintragen – nur einmal pro Quelle zählen.
      if (!union.attestations.some((a) => a.source === entry.source)) {
        union.attestations.push({ source: entry.source, ref: entry.ref, place: entry.place });
      }
    });
  }

  if (errors.length > 0) {
    throw new Error(`Fehler in den Figurendaten:\n  - ${errors.join('\n  - ')}`);
  }

  const wordPairs = figures.flatMap(({ name, german, germanReplaces }): WordPair[] =>
    german ? [[germanReplaces ?? name, german]] : [],
  );
  /** Auch Zusätze folgen dem Schalter: Aus „Vali (Lokis Sohn)“ wird „Vali (Loges Sohn)“. */
  const derived = (name: string) => {
    const german = swapNames(name, wordPairs, 'german');
    return german === name ? undefined : german;
  };

  return {
    wordPairs,
    persons: figures
      .map(({ id, name, german = derived(name), original, category, place, icon }) => ({
        id,
        name,
        german,
        original,
        category,
        places: place,
        icon,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'de')),
    unions: [...unions.values()].sort((a, b) => a.id.localeCompare(b.id)),
    sources: [...sources].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id)),
  };
}

function filterEvidence(unions: Union[], keep: (evidence: Descent | Attestation) => boolean): Union[] {
  return unions
    .map((u) => ({ ...u, descents: u.descents.filter(keep), attestations: u.attestations.filter(keep) }))
    .filter((u) => u.descents.length > 0 || u.attestations.length > 0);
}

/** Behält nur Abstammungen und Partnerschaften aus den aktiven Quellen. */
export const filterBySources = (unions: Union[], active: ReadonlySet<string>) =>
  filterEvidence(unions, ({ source }) => active.has(source));

/** Lässt weg, was man sich nur an einem anderen Ort erzählt. */
export const filterByPlace = (unions: Union[], shown: string) =>
  filterEvidence(unions, ({ place }) => !place || place === shown);

/**
 * Blendet Figuren aus. Ausgeblendete Eltern sichtbarer Kinder bleiben als `hiddenParents` an der
 * Verbindung stehen, damit ein Halbgott auch ohne die Götter im Bild seinen Vater nennt. Mit `keepLinks`
 * bleiben auch Kinder und Partner vermerkt, für die Verweise auf andere Orte.
 */
export function hidePersons(unions: Union[], hidden: ReadonlySet<string>, keepLinks = false): Union[] {
  if (hidden.size === 0) return unions;
  return unions
    .map((u) => {
      const hiddenParents = [...(u.hiddenParents ?? []), ...u.parents.filter((p) => hidden.has(p))];
      const hiddenChildren = keepLinks
        ? [...new Set(u.descents.filter((d) => hidden.has(d.child)).map((d) => d.child))]
        : u.hiddenChildren;
      return {
        ...u,
        parents: u.parents.filter((p) => !hidden.has(p)),
        hiddenParents,
        hiddenChildren,
        descents: u.descents.filter((d) => !hidden.has(d.child)),
        attestations: hiddenParents.length > 0 && !keepLinks ? [] : u.attestations,
      };
    })
    .filter(
      (u) =>
        u.descents.length > 0 ||
        (u.parents.length > 0 && (u.attestations.length > 0 || (u.hiddenChildren?.length ?? 0) > 0)),
    );
}

export interface Subgraph {
  personIds: Set<string>;
  unions: Union[];
}

/**
 * Ausschnitt rund um eine Figur: `depth` Generationen Vorfahren und Nachkommen,
 * dazu Geschwister und alle Partner, mit denen Kinder im Ausschnitt gezeugt wurden.
 */
export function focusSubgraph(unions: Union[], focus: string, depth: number): Subgraph {
  const asChild = new Map<string, Union[]>();
  const asParent = new Map<string, Union[]>();
  const push = (map: Map<string, Union[]>, key: string, union: Union) => {
    const list = map.get(key);
    if (list) {
      if (!list.includes(union)) list.push(union);
    } else {
      map.set(key, [union]);
    }
  };
  for (const u of unions) {
    u.descents.forEach((d) => push(asChild, d.child, u));
    u.parents.forEach((p) => push(asParent, p, u));
  }

  const persons = new Set([focus]);
  const included = new Map<string, Union>();

  // Vorfahren
  let frontier = [focus];
  for (let level = 0; level < depth; level++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const u of asChild.get(id) ?? []) {
        included.set(u.id, u);
        for (const p of u.parents) {
          if (!persons.has(p)) {
            persons.add(p);
            next.push(p);
          }
        }
      }
    }
    frontier = next;
  }

  // Geschwister
  for (const u of asChild.get(focus) ?? []) {
    u.descents.forEach((d) => persons.add(d.child));
  }

  // Nachkommen und Partner
  frontier = [focus];
  for (let level = 0; level < depth; level++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const u of asParent.get(id) ?? []) {
        included.set(u.id, u);
        u.parents.forEach((p) => persons.add(p));
        for (const d of u.descents) {
          if (!persons.has(d.child)) {
            persons.add(d.child);
            next.push(d.child);
          }
        }
      }
    }
    frontier = next;
  }

  return {
    personIds: persons,
    unions: [...included.values()].map((u) => ({
      ...u,
      descents: u.descents.filter((d) => persons.has(d.child)),
    })),
  };
}

export interface Relations {
  parents: { parents: string[]; otherParent?: string; source: string; ref?: string; note?: string }[];
  partners: { id: string; sources: string[] }[];
  /** `coParent` ist eine Figur mit eigenem Eintrag, `otherParent` nur ein Name (siehe Union). */
  children: { id: string; coParent?: string; otherParent?: string; source: string; ref?: string }[];
  siblings: string[];
}

/** Alle direkten Beziehungen einer Figur, für die Detailseite. */
export function relationsOf(data: FamilyData, id: string): Relations {
  const parents: Relations['parents'] = [];
  const partners = new Map<string, Set<string>>();
  const children: Relations['children'] = [];
  const siblings = new Set<string>();

  for (const u of data.unions) {
    const own = u.descents.filter((d) => d.child === id);
    for (const d of own) {
      parents.push({ parents: u.parents, otherParent: u.otherParent, source: d.source, ref: d.ref, note: d.note });
    }
    if (own.length > 0) {
      u.descents.forEach((d) => d.child !== id && siblings.add(d.child));
    }

    if (u.parents.includes(id)) {
      const coParent = u.parents.find((p) => p !== id);
      if (coParent) {
        const sources = partners.get(coParent) ?? new Set<string>();
        u.descents.forEach((d) => sources.add(d.source));
        u.attestations.forEach((a) => sources.add(a.source));
        partners.set(coParent, sources);
      }
      for (const d of u.descents) {
        children.push({ id: d.child, coParent, otherParent: u.otherParent, source: d.source, ref: d.ref });
      }
    }
  }

  return {
    parents,
    partners: [...partners].map(([pid, sources]) => ({ id: pid, sources: [...sources] })),
    children,
    siblings: [...siblings],
  };
}
