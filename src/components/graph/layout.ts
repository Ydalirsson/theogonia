/**
 * Automatisches Layout mit ELK („layered“: Generationen werden in Reihen angeordnet).
 * ELK berechnet auch die Kantenverläufe, damit lange Linien über mehrere
 * Generationen nicht quer durch andere Knoten laufen.
 */
import ELK from 'elkjs/lib/elk.bundled.js';
import type { ElkExtendedEdge, ElkNode, ElkPoint, LayoutOptions } from 'elkjs/lib/elk-api';
import type { Union } from '../../lib/family';

export const PERSON_SIZE = { width: 156, height: 64 };
export const UNION_SIZE = { width: 12, height: 12 };
const LABEL_HEIGHT = 18;

const LAYOUT_OPTIONS: LayoutOptions = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.spacing.nodeNode': '28',
  'elk.spacing.edgeNode': '14',
  'elk.spacing.edgeEdge': '8',
  'elk.layered.spacing.nodeNodeBetweenLayers': '36',
  'elk.layered.spacing.edgeNodeBetweenLayers': '14',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
};

export interface EdgeLabel {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LaidOutNode {
  id: string;
  kind: 'person' | 'union';
  x: number;
  y: number;
  /** Quelle am Verbindungspunkt (siehe unten); Position relativ zum Knoten. */
  label?: EdgeLabel;
}

export interface LaidOutEdge {
  id: string;
  source: string;
  target: string;
  /** parent: Elternteil → Verbindung, child: Verbindung → Kind */
  kind: 'parent' | 'child';
  points: ElkPoint[];
  label?: EdgeLabel;
  /** Kind hat mehrere sichtbare Abstammungen → gestrichelt. */
  contested: boolean;
}

const elk = new ELK();

const estimateLabelWidth = (text: string) => Math.ceil(text.length * 6.4) + 12;

export async function computeLayout(
  personIds: string[],
  unions: Union[],
  sourceLabel: (sourceId: string) => string,
): Promise<{ nodes: LaidOutNode[]; edges: LaidOutEdge[] }> {
  const nodeIds = new Set([...personIds, ...unions.map((u) => u.id)]);
  const kinds = new Map<string, LaidOutEdge['kind']>();
  const contestedEdges = new Set<string>();
  const unionLabels = new Map<string, string>();

  // Hat ein Kind mehrere sichtbare Abstammungen, beschriften wir die Kanten mit der Quelle.
  const parentUnionCount = new Map<string, number>();
  for (const u of unions) {
    for (const child of new Set(u.descents.map((d) => d.child))) {
      parentUnionCount.set(child, (parentUnionCount.get(child) ?? 0) + 1);
    }
  }

  const edges: ElkExtendedEdge[] = [];
  const addEdge = (
    source: string,
    target: string,
    kind: LaidOutEdge['kind'],
    contested = false,
    labelText?: string,
  ) => {
    if (!nodeIds.has(source) || !nodeIds.has(target)) return;
    const id = `${source}->${target}`;
    kinds.set(id, kind);
    if (contested) contestedEdges.add(id);
    edges.push({
      id,
      sources: [source],
      targets: [target],
      labels: labelText
        ? [{ text: labelText, width: estimateLabelWidth(labelText), height: LABEL_HEIGHT }]
        : undefined,
    });
  };

  for (const u of unions) {
    u.parents.forEach((p) => addEdge(p, u.id, 'parent'));

    const sourcesByChild = new Map<string, Set<string>>();
    for (const d of u.descents) {
      const set = sourcesByChild.get(d.child) ?? new Set<string>();
      set.add(sourceLabel(d.source));
      sourcesByChild.set(d.child, set);
    }
    // Stammen alle Kinder dieser Verbindung aus derselben Quelle, steht die Quelle einmal
    // am Verbindungspunkt statt an jeder einzelnen Kante (z. B. die vier Söhne des Iapetos).
    const isContested = (child: string) => (parentUnionCount.get(child) ?? 0) > 1;
    const unionSources = new Set(u.descents.map((d) => sourceLabel(d.source)));
    const labelAtUnion = unionSources.size === 1 && [...sourcesByChild.keys()].some(isContested);
    if (labelAtUnion) unionLabels.set(u.id, [...unionSources][0]);

    for (const [child, labels] of sourcesByChild) {
      const contested = isContested(child);
      addEdge(u.id, child, 'child', contested, contested && !labelAtUnion ? [...labels].join(', ') : undefined);
    }
  }

  const graph: ElkNode = {
    id: 'root',
    layoutOptions: LAYOUT_OPTIONS,
    children: [
      ...personIds.map((id) => ({ id, ...PERSON_SIZE })),
      ...unions.map((u): ElkNode => {
        const text = unionLabels.get(u.id);
        if (!text) return { id: u.id, ...UNION_SIZE };
        // Beschriftung außerhalb rechts neben dem Punkt; ELK hält dafür Abstand zu Nachbarn.
        return {
          id: u.id,
          ...UNION_SIZE,
          labels: [{ text, width: estimateLabelWidth(text), height: LABEL_HEIGHT }],
          layoutOptions: { 'elk.nodeLabels.placement': 'OUTSIDE V_CENTER H_RIGHT' },
        };
      }),
    ],
    edges,
  };

  const result = await elk.layout(graph);
  const unionIds = new Set(unions.map((u) => u.id));

  return {
    nodes: (result.children ?? []).map((n) => ({
      id: n.id,
      kind: unionIds.has(n.id) ? 'union' : 'person',
      x: n.x ?? 0,
      y: n.y ?? 0,
      label: n.labels?.[0]?.text
        ? {
            text: n.labels[0].text,
            x: n.labels[0].x ?? UNION_SIZE.width + 4,
            y: n.labels[0].y ?? 0,
            width: n.labels[0].width ?? 0,
            height: n.labels[0].height ?? LABEL_HEIGHT,
          }
        : undefined,
    })),
    edges: (result.edges ?? []).map((e) => {
      const section = e.sections?.[0];
      const label = e.labels?.[0];
      return {
        id: e.id,
        source: e.sources[0],
        target: e.targets[0],
        kind: kinds.get(e.id) ?? 'child',
        contested: contestedEdges.has(e.id),
        points: section ? [section.startPoint, ...(section.bendPoints ?? []), section.endPoint] : [],
        label: label?.text
          ? {
              text: label.text,
              x: label.x ?? 0,
              y: label.y ?? 0,
              width: label.width ?? 0,
              height: label.height ?? 0,
            }
          : undefined,
      };
    }),
  };
}
