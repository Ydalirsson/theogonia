/**
 * Automatisches Layout mit ELK („layered“: Generationen stehen als Spalten nebeneinander).
 * ELK berechnet auch die Kantenverläufe, damit lange Linien über mehrere
 * Generationen nicht quer durch andere Knoten laufen.
 *
 * Damit der Baum trotz vieler Figuren lesbar bleibt, wird er vorher vereinfacht:
 *  - Figuren mit sehr vielen Verbindungen (Zeus) behalten nur die kinderreichste als Linie.
 *    An den übrigen Verbindungen steht stattdessen eine Markierung („mit Zeus“). Dasselbe gilt für
 *    Eltern, die im gewählten Bereich ausgeblendet sind.
 *  - In der kompakten Ansicht teilen sich Geschwister ohne eigene Nachkommen eine Karte.
 *  - Alle Kanten einer Verbindung laufen als gemeinsamer Strang und verzweigen sich erst am Ziel.
 */
import type { ELK, ElkExtendedEdge, ElkNode, ElkPoint, LayoutOptions } from 'elkjs/lib/elk-api';
import { inBoth, nameIn, type Named, type Naming } from '../../lib/names';
import { sourceLabel, UNNAMED_PARENT, type FamilyData, type Union } from '../../lib/family';

/** Karte mit Originalnamen und Gruppe (Fokusansicht). */
export const PERSON_SIZE = { width: 156, height: 64 };
/** Karte nur mit Namen (gesamter Stammbaum). */
export const COMPACT_SIZE = { width: 140, height: 34 };
/** Zeilenhöhe und Innenabstand der Geschwisterkarten, passend zu .person-group in global.css. */
const GROUP_ROW_HEIGHT = 25;
const GROUP_PADDING = 3;
const UNION_SIZE = { width: 12, height: 12 };
const TAG_HEIGHT = 22;
const LABEL_HEIGHT = 18;
const EXIT_HEIGHT = 26;

/** Ab so vielen sichtbaren Verbindungen wird eine Figur an den meisten nur noch als Markierung gezeigt. */
const HUB_MIN_UNIONS = 5;

const LAYOUT_OPTIONS: LayoutOptions = {
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.spacing.nodeNode': '11',
  'elk.spacing.edgeNode': '10',
  'elk.spacing.edgeEdge': '8',
  'elk.layered.spacing.nodeNodeBetweenLayers': '36',
  'elk.layered.spacing.edgeNodeBetweenLayers': '14',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  // Freie Reihenfolge innerhalb einer Generation und mehr Durchläufe ergeben deutlich weniger Kreuzungen;
  // der feste Startwert sorgt dafür, dass dieselben Daten immer dasselbe Bild ergeben.
  'elk.layered.considerModelOrder.strategy': 'NONE',
  'elk.layered.thoroughness': '60',
  'elk.randomSeed': '2',
  // Kleine, nicht verbundene Teilbäume unter statt neben den großen Baum setzen.
  'elk.aspectRatio': '1',
};

export interface EdgeLabel {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UnionTag {
  text: Named;
  /** Figur, deren Kategorie die Farbe bestimmt; fehlt bei Eltern ohne eigenen Eintrag. */
  person?: string;
  /** Der Elternteil ist an einem anderen Ort zu Hause: Die Markierung führt dorthin. */
  leavesPlace?: boolean;
}

/** Kinder, die an einem anderen Ort zu Hause sind. */
export interface Exit {
  text: Named;
  persons: string[];
}

export interface LaidOutNode {
  id: string;
  kind: 'person' | 'group' | 'union' | 'exit';
  x: number;
  y: number;
  width: number;
  height: number;
  /** Nur bei Gruppen: die Geschwister auf der gemeinsamen Karte. */
  members?: string[];
  /** Nur bei Verbindungen: Eltern, die als Markierung statt als Linie dargestellt sind. */
  tag?: UnionTag;
  exit?: Exit;
  /** Quelle am Verbindungspunkt (siehe unten); Position relativ zum Knoten. */
  label?: EdgeLabel;
}

export interface LaidOutEdge {
  id: string;
  source: string;
  target: string;
  /** Verbindung, zu der die Kante gehört, und die Figuren am anderen Ende. */
  unionId: string;
  persons: string[];
  /** parent: Elternteil → Verbindung, child: Verbindung → Kind */
  kind: 'parent' | 'child';
  points: ElkPoint[];
  label?: EdgeLabel;
  /** Kind hat mehrere sichtbare Abstammungen → gestrichelt. */
  contested: boolean;
}

export interface LayoutInput {
  personIds: string[];
  unions: Union[];
  /** Bei vielen Figuren: kleine Karten, Geschwister ohne Nachkommen zusammengefasst. */
  compact: boolean;
  /** Figur im Fokus; ihre Verbindungen bleiben immer als Linien sichtbar. */
  focus: string | null;
  sourceLabel: (sourceId: string) => string;
  personName: (personId: string, naming: Naming) => string;
  /** Name des Orts, wenn die Figur nicht an dem gezeigten zu Hause ist. */
  elsewhere: (personId: string) => string | undefined;
}

export interface Layout {
  nodes: LaidOutNode[];
  edges: LaidOutEdge[];
}

/** Eingabe für einen Ausschnitt; die Reihenfolge der Figuren kommt aus den Daten, damit das Layout stabil bleibt. */
export function layoutInput(
  data: FamilyData,
  subgraph: { personIds: ReadonlySet<string>; unions: Union[] },
  view: Pick<LayoutInput, 'compact' | 'focus'> & { elsewhere?: LayoutInput['elsewhere'] },
): LayoutInput {
  const persons = new Map(data.persons.map((p) => [p.id, p]));
  const labels = new Map(data.sources.map((s) => [s.id, sourceLabel(s)]));
  return {
    elsewhere: () => undefined,
    ...view,
    personIds: data.persons.filter((p) => subgraph.personIds.has(p.id)).map((p) => p.id),
    unions: subgraph.unions,
    sourceLabel: (id) => labels.get(id) ?? id,
    personName: (id, naming) => nameIn(persons.get(id) ?? { name: id }, naming),
  };
}

const estimateLabelWidth = (text: string) => Math.ceil(text.length * 6.4) + 12;
/** Platz für die längere Namensform, so passt dasselbe Layout zu beiden Stellungen des Namensschalters. */
const estimateNamedWidth = ({ name, german = '' }: Named) => Math.max(estimateLabelWidth(name), estimateLabelWidth(german));

const childrenOf = (union: Union) => [...new Set(union.descents.map((d) => d.child))];

/** Ordnet Verbindungen den Elternteil zu, der dort nur als Markierung erscheint. */
function findHubs(unions: Union[], focus: string | null): Map<string, string> {
  const byParent = new Map<string, Union[]>();
  for (const u of unions) {
    for (const p of u.parents) byParent.set(p, [...(byParent.get(p) ?? []), u]);
  }

  const hubs = new Map<string, string>();
  for (const [person, own] of byParent) {
    if (person === focus || own.length < HUB_MIN_UNIONS) continue;
    const main = own.reduce((best, u) => (childrenOf(u).length > childrenOf(best).length ? u : best));
    for (const u of own) {
      // Mindestens ein Elternteil muss als Linie bleiben, sonst hinge die Verbindung in der Luft.
      if (u !== main && u.parents.length === 2 && !hubs.has(u.id)) hubs.set(u.id, person);
    }
  }
  return hubs;
}

/** Geschwister ohne eigene Verbindungen und mit eindeutiger Abstammung, je Verbindung. */
function findSiblingGroups(
  unions: Union[],
  parentUnionCount: Map<string, number>,
  focus: string | null,
): Map<string, string[]> {
  const hasOwnUnion = new Set(unions.flatMap((u) => u.parents));
  const groups = new Map<string, string[]>();
  for (const u of unions) {
    const leaves = childrenOf(u).filter(
      (c) => c !== focus && !hasOwnUnion.has(c) && parentUnionCount.get(c) === 1,
    );
    if (leaves.length > 1) groups.set(u.id, leaves);
  }
  return groups;
}

/** `elk` läuft im Browser in einem eigenen Thread (layout.client.ts), beim Bauen direkt (data/overview.json.ts). */
export async function computeLayout(
  elk: Pick<ELK, 'layout'>,
  { personIds, unions, compact, focus, sourceLabel, personName, elsewhere }: LayoutInput,
): Promise<Layout> {
  const visible = new Set(personIds);

  // Hat ein Kind mehrere sichtbare Abstammungen, beschriften wir die Kanten mit der Quelle.
  const parentUnionCount = new Map<string, number>();
  for (const u of unions) {
    for (const child of childrenOf(u)) {
      parentUnionCount.set(child, (parentUnionCount.get(child) ?? 0) + 1);
    }
  }

  const hubs = findHubs(unions, focus);
  const groups = compact ? findSiblingGroups(unions, parentUnionCount, focus) : new Map<string, string[]>();
  const grouped = new Set([...groups.values()].flat());

  /** Eltern ohne Linie: „mit …“ neben einem sichtbaren Elternteil, sonst „von …“. */
  const tagFor = (u: Union, hub: string | undefined): UnionTag | undefined => {
    const persons = [...(hub ? [hub] : []), ...(u.hiddenParents ?? [])];
    // Wohnen alle Genannten am selben anderen Ort, steht er nur einmal am Ende.
    const homes = new Set(persons.map(elsewhere));
    const sharedHome = homes.size === 1 ? [...homes][0] : undefined;
    // Eltern ohne eigenen Eintrag stehen in der Gesamtansicht nur im Tooltip, das spart Platz.
    const namesOther = u.otherParent && u.otherParent !== UNNAMED_PARENT && (!compact || persons.length > 0);
    if (persons.length === 0 && !namesOther) return undefined;
    const hasLine = u.parents.some((p) => p !== hub);
    const suffix = sharedHome ? ` (${sharedHome})` : '';
    const text = inBoth((naming) => {
      const names = persons.map((id) =>
        elsewhere(id) && !sharedHome ? `${personName(id, naming)} (${elsewhere(id)})` : personName(id, naming),
      );
      if (namesOther) names.push(u.otherParent!);
      return `${hasLine ? 'mit' : 'von'} ${names.join(' & ')}${suffix}`;
    });
    return { text, person: persons[0], leavesPlace: persons.some((id) => elsewhere(id)) };
  };

  type NodeInfo = Pick<LaidOutNode, 'kind' | 'members' | 'tag' | 'exit'>;
  type EdgeInfo = Omit<LaidOutEdge, 'id' | 'points' | 'label'>;
  const nodeInfo = new Map<string, NodeInfo>();
  const edgeInfo = new Map<string, EdgeInfo>();
  const children: ElkNode[] = [];
  const edges: ElkExtendedEdge[] = [];

  // Alle Kanten einer Verbindung nutzen denselben Ein- und Ausgang und laufen so als ein Strang.
  const portIn = (id: string) => `${id}|in`;
  const portOut = (id: string) => `${id}|out`;
  const ports = (id: string): Pick<ElkNode, 'ports'> => ({
    ports: [
      { id: portIn(id), width: 0, height: 0, layoutOptions: { 'elk.port.side': 'WEST' } },
      { id: portOut(id), width: 0, height: 0, layoutOptions: { 'elk.port.side': 'EAST' } },
    ],
  });

  // Dasselbe gilt für Figuren mit vielen Linien (Zeus im Fokus), sonst fächern sie wie ein Kamm auf.
  const lineCount = new Map<string, number>();
  for (const u of unions) {
    for (const p of u.parents) if (p !== hubs.get(u.id)) lineCount.set(p, (lineCount.get(p) ?? 0) + 1);
  }
  const isBundled = (person: string) => (lineCount.get(person) ?? 0) >= HUB_MIN_UNIONS;

  for (const id of personIds) {
    if (grouped.has(id)) continue;
    nodeInfo.set(id, { kind: 'person' });
    children.push({
      id,
      ...(compact ? COMPACT_SIZE : PERSON_SIZE),
      ...(isBundled(id) && { ...ports(id), layoutOptions: { 'elk.portConstraints': 'FIXED_SIDE' } }),
    });
  }

  const addEdge = (info: EdgeInfo, labelText?: string) => {
    const id = `${info.source}->${info.target}`;
    edgeInfo.set(id, info);
    edges.push({
      id,
      sources: [info.kind === 'child' || isBundled(info.source) ? portOut(info.source) : info.source],
      targets: [info.kind === 'parent' || isBundled(info.target) ? portIn(info.target) : info.target],
      labels: labelText
        ? [{ text: labelText, width: estimateLabelWidth(labelText), height: LABEL_HEIGHT }]
        : undefined,
    });
  };

  for (const u of unions) {
    const hub = hubs.get(u.id);
    const isContested = (child: string) => (parentUnionCount.get(child) ?? 0) > 1;

    const sourcesByChild = new Map<string, Set<string>>();
    for (const d of u.descents) {
      const set = sourcesByChild.get(d.child) ?? new Set<string>();
      set.add(sourceLabel(d.source));
      sourcesByChild.set(d.child, set);
    }
    // Stammen alle Kinder dieser Verbindung aus derselben Quelle, steht die Quelle einmal
    // am Verbindungspunkt statt an jeder einzelnen Kante (z. B. die vier Söhne des Iapetos).
    const unionSources = new Set(u.descents.map((d) => sourceLabel(d.source)));
    const labelAtUnion = unionSources.size === 1 && [...sourcesByChild.keys()].some(isContested);
    const unionLabel = labelAtUnion ? [...unionSources][0] : undefined;

    const tag = tagFor(u, hub);
    nodeInfo.set(u.id, { kind: 'union', tag });
    children.push({
      id: u.id,
      ...(tag ? { width: estimateNamedWidth(tag.text) + 8, height: TAG_HEIGHT } : UNION_SIZE),
      ...ports(u.id),
      // Beschriftung über dem Punkt; ELK hält dafür Abstand zu Nachbarn.
      labels: unionLabel
        ? [{ text: unionLabel, width: estimateLabelWidth(unionLabel), height: LABEL_HEIGHT }]
        : undefined,
      layoutOptions: {
        'elk.portConstraints': 'FIXED_SIDE',
        'elk.nodeLabels.placement': 'OUTSIDE V_TOP H_CENTER',
      },
    });

    for (const p of u.parents) {
      if (p === hub || !visible.has(p)) continue;
      addEdge({ source: p, target: u.id, unionId: u.id, persons: [p], kind: 'parent', contested: false });
    }

    for (const [child, labels] of sourcesByChild) {
      if (grouped.has(child) || !visible.has(child)) continue;
      const contested = isContested(child);
      addEdge(
        { source: u.id, target: child, unionId: u.id, persons: [child], kind: 'child', contested },
        contested && !labelAtUnion ? [...labels].join(', ') : undefined,
      );
    }

    // Kinder an anderen Orten: je Ort ein Verweis am Ende der Linie. Wohnt auch kein Elternteil hier, wären es nur
    // auswärtige Geschwister, die zeigt der Stammbaum dort.
    const byPlace = new Map<string, string[]>();
    for (const child of u.parents.length > 0 ? (u.hiddenChildren ?? []) : []) {
      const place = elsewhere(child);
      if (place) byPlace.set(place, [...(byPlace.get(place) ?? []), child]);
    }
    for (const [place, persons] of byPlace) {
      const id = `x:${u.id}|${place}`;
      const [shown, more] = persons.length > 3 ? [persons.slice(0, 2), ' …'] : [persons, ''];
      const text = inBoth((naming) => `${shown.map((id) => personName(id, naming)).join(', ')}${more} (${place})`);
      nodeInfo.set(id, { kind: 'exit', exit: { text, persons } });
      children.push({ id, width: estimateNamedWidth(text) + 22, height: EXIT_HEIGHT });
      addEdge({ source: u.id, target: id, unionId: u.id, persons, kind: 'child', contested: false });
    }

    const members = groups.get(u.id);
    if (members) {
      const id = `g:${u.id}`;
      nodeInfo.set(id, { kind: 'group', members });
      children.push({
        id,
        width: COMPACT_SIZE.width,
        height: members.length * GROUP_ROW_HEIGHT + 2 * GROUP_PADDING,
      });
      addEdge({ source: u.id, target: id, unionId: u.id, persons: members, kind: 'child', contested: false });
    }
  }

  const result = await elk.layout({ id: 'root', layoutOptions: LAYOUT_OPTIONS, children, edges });

  return {
    nodes: (result.children ?? []).map((n) => {
      const label = n.labels?.[0];
      return {
        id: n.id,
        ...nodeInfo.get(n.id)!,
        x: n.x ?? 0,
        y: n.y ?? 0,
        width: n.width ?? 0,
        height: n.height ?? 0,
        label: label?.text ? toLabel(label.text, label) : undefined,
      };
    }),
    edges: (result.edges ?? []).map((e) => {
      const section = e.sections?.[0];
      const label = e.labels?.[0];
      return {
        id: e.id,
        ...edgeInfo.get(e.id)!,
        points: section ? [section.startPoint, ...(section.bendPoints ?? []), section.endPoint] : [],
        label: label?.text ? toLabel(label.text, label) : undefined,
      };
    }),
  };
}

const toLabel = (text: string, box: Partial<Omit<EdgeLabel, 'text'>>): EdgeLabel => ({
  text,
  x: box.x ?? 0,
  y: box.y ?? 0,
  width: box.width ?? 0,
  height: box.height ?? LABEL_HEIGHT,
});
