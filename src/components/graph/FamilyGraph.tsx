/**
 * Interaktiver Stammbaum (React-Island, wird mit client:only="react" eingebunden).
 * Die Daten kommen aus /data/family.json, das beim Build aus den Content Collections entsteht.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { CATEGORIES, categoryColor, type CategoryKey } from '../../lib/categories';
import { filterBySources, focusSubgraph, type FamilyData } from '../../lib/family';
import { withBase } from '../../lib/url';
import {
  ElkEdge,
  GroupNode,
  HighlightContext,
  highlightFor,
  PersonNode,
  UnionNode,
  type ElkEdgeType,
  type GroupNodeType,
  type PersonNodeType,
  type UnionNodeType,
} from './elements';
import { computeLayout } from './layout';

interface Props {
  /** Startfokus; ohne Fokus wird der gesamte Stammbaum gezeigt. */
  focus?: string;
  /** Generationen nach oben und unten im Fokus-Modus. */
  depth?: number;
  /** Fokus und Tiefe aus der URL lesen und dort aktualisieren (?fokus=zeus&tiefe=2). */
  syncUrl?: boolean;
  /** Auswahlfelder für Fokus und Tiefe anzeigen. */
  showFocusControls?: boolean;
  /** Legende anfangs aufgeklappt (Standard: nur auf breiten Bildschirmen). */
  legendOpen?: boolean;
}

const nodeTypes = { person: PersonNode, siblings: GroupNode, union: UnionNode };
const edgeTypes = { elk: ElkEdge };
const DEPTHS = [1, 2, 3];

export default function FamilyGraph(props: Props) {
  const [data, setData] = useState<FamilyData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(withBase('data/family.json'))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<FamilyData>;
      })
      .then(setData)
      .catch((err) => {
        console.error('Stammbaum-Daten konnten nicht geladen werden:', err);
        setFailed(true);
      });
  }, []);

  if (failed) return <GraphMessage>Die Stammbaum-Daten konnten nicht geladen werden.</GraphMessage>;
  if (!data) return <GraphMessage>Stammbaum wird geladen …</GraphMessage>;

  return (
    <ReactFlowProvider>
      <Graph data={data} {...props} />
    </ReactFlowProvider>
  );
}

function GraphMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full w-full items-center justify-center text-sm text-stone-500 dark:text-stone-400">
      {children}
    </div>
  );
}

function readUrl(): { focus?: string; depth?: number } {
  const params = new URLSearchParams(window.location.search);
  const depth = Number(params.get('tiefe'));
  return { focus: params.get('fokus') ?? undefined, depth: DEPTHS.includes(depth) ? depth : undefined };
}

function Graph({
  data,
  focus: initialFocus,
  depth: initialDepth = 2,
  syncUrl = false,
  showFocusControls = false,
  legendOpen = window.innerWidth >= 1024,
}: Props & { data: FamilyData }) {
  const { fitView } = useReactFlow();
  const personsById = useMemo(() => new Map(data.persons.map((p) => [p.id, p])), [data]);
  const authorBySource = useMemo(() => new Map(data.sources.map((s) => [s.id, s.author])), [data]);

  const [focus, setFocus] = useState<string | null>(() => {
    const candidate = (syncUrl ? readUrl().focus : undefined) ?? initialFocus;
    return candidate && personsById.has(candidate) ? candidate : null;
  });
  const [depth, setDepth] = useState(() => (syncUrl ? readUrl().depth : undefined) ?? initialDepth);
  const [activeSources, setActiveSources] = useState(() => new Set(data.sources.map((s) => s.id)));

  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [status, setStatus] = useState<'layout' | 'ready' | 'error'>('layout');
  const [hovered, setHovered] = useState<string | null>(null);
  const needsFit = useRef(false);
  // Im gesamten Stammbaum zählt die Übersicht, im Fokus-Modus zeigen die Karten alle Angaben.
  const compact = focus === null;

  // Fokus und Tiefe in der URL festhalten, damit Ansichten verlinkbar sind.
  useEffect(() => {
    if (!syncUrl) return;
    const url = new URL(window.location.href);
    if (focus) {
      url.searchParams.set('fokus', focus);
      url.searchParams.set('tiefe', String(depth));
    } else {
      url.searchParams.delete('fokus');
      url.searchParams.delete('tiefe');
    }
    window.history.replaceState(null, '', url);
  }, [syncUrl, focus, depth]);

  const subgraph = useMemo(() => {
    const unions = filterBySources(data.unions, activeSources);
    return focus
      ? focusSubgraph(unions, focus, depth)
      : { personIds: new Set(data.persons.map((p) => p.id)), unions };
  }, [data, activeSources, focus, depth]);

  const highlightContext = useMemo(
    () => ({ highlight: hovered ? highlightFor(subgraph.unions, hovered) : null, setHovered }),
    [subgraph, hovered],
  );
  const hoveredPerson = hovered ? personsById.get(hovered) : undefined;

  useEffect(() => {
    let cancelled = false;
    setStatus('layout');
    setHovered(null);
    // Reihenfolge aus data.persons übernehmen, damit das Layout stabil bleibt.
    const personIds = data.persons.filter((p) => subgraph.personIds.has(p.id)).map((p) => p.id);
    const name = (id: string) => personsById.get(id)?.name ?? id;

    computeLayout({
      personIds,
      unions: subgraph.unions,
      compact,
      focus,
      sourceLabel: (id) => authorBySource.get(id) ?? id,
      personName: name,
    })
      .then((layout) => {
        if (cancelled) return;
        const unionsById = new Map(subgraph.unions.map((u) => [u.id, u]));

        setNodes(
          layout.nodes.map((n): PersonNodeType | GroupNodeType | UnionNodeType => {
            const box = { id: n.id, position: { x: n.x, y: n.y }, width: n.width, height: n.height };
            if (n.kind === 'person') {
              return {
                ...box,
                type: 'person',
                data: { person: personsById.get(n.id)!, isFocus: n.id === focus, compact },
              };
            }
            if (n.kind === 'group') {
              return {
                ...box,
                type: 'siblings',
                data: { persons: (n.members ?? []).map((id) => personsById.get(id)!) },
              };
            }
            const parents = unionsById.get(n.id)?.parents ?? [];
            return {
              ...box,
              type: 'union',
              data: {
                title: parents.length === 1 ? `Nur ${name(parents[0])}` : parents.map(name).join(' & '),
                single: parents.length === 1,
                hub: n.hub ? personsById.get(n.hub) : undefined,
                label: n.label,
              },
            };
          }),
        );
        setEdges(
          layout.edges.map(
            (e): ElkEdgeType => ({
              id: e.id,
              source: e.source,
              target: e.target,
              type: 'elk',
              data: {
                points: e.points,
                label: e.label,
                arrow: e.kind === 'child',
                contested: e.contested,
                unionId: e.unionId,
                persons: e.persons,
              },
            }),
          ),
        );
        needsFit.current = true;
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Layout fehlgeschlagen:', err);
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [data, subgraph, focus, compact, personsById, authorBySource]);

  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /**
   * Rand fürs Einpassen (in Pixeln – seit React Flow 13 sind Zahlen keine Anteile mehr).
   * Die Fläche unter dem Panel oben links wird freigehalten: links daneben oder darunter,
   * je nachdem, wobei weniger Platz verloren geht.
   */
  const fitPadding = () => {
    const base = 32;
    const panel = panelRef.current?.getBoundingClientRect();
    const box = containerRef.current?.getBoundingClientRect();
    if (!panel || !box || panel.width === 0) return base;
    const left = panel.right - box.left + 16;
    const top = panel.bottom - box.top + 16;
    return left * box.height < top * box.width
      ? { top: base, right: base, bottom: base, left }
      : { top, right: base, bottom: base, left: base };
  };

  // Nach jedem neuen Layout den Ausschnitt einpassen (sobald React Flow die Knoten gerendert hat).
  useEffect(() => {
    if (!needsFit.current) return;
    needsFit.current = false;
    const frame = requestAnimationFrame(() => {
      // Auf schmalen Bildschirmen lieber lesbar bleiben und schwenken als alles winzig zeigen;
      // auf dem Desktop darf die Gesamtansicht weiter herauszoomen, damit sie vollständig passt.
      const narrow = (containerRef.current?.clientWidth ?? 0) < 768;
      void fitView({ padding: fitPadding(), duration: 250, minZoom: narrow ? 0.45 : 0.2 });
    });
    return () => cancelAnimationFrame(frame);
  }, [nodes, fitView]);

  const toggleSource = (id: string) => {
    setActiveSources((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <HighlightContext.Provider value={highlightContext}>
      <div ref={containerRef} className="family-graph h-full w-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          edgesFocusable={false}
          minZoom={0.1}
          maxZoom={2}
          aria-label="Stammbaum der griechischen Götter"
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
          <Controls
            showInteractive={false}
            onFitView={() => void fitView({ padding: fitPadding(), duration: 250 })}
          />

          <Panel ref={panelRef} position="top-left" className="flex flex-col items-start gap-2">
            {showFocusControls && (
              <div className="graph-panel flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                    Fokus
                  </span>
                  <select
                    className="graph-select"
                    value={focus ?? ''}
                    onChange={(e) => setFocus(e.target.value || null)}
                  >
                    <option value="">Gesamter Stammbaum</option>
                    {data.persons.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                    Generationen
                  </span>
                  <select
                    className="graph-select"
                    value={depth}
                    disabled={!focus}
                    onChange={(e) => setDepth(Number(e.target.value))}
                  >
                    {DEPTHS.map((d) => (
                      <option key={d} value={d}>
                        ± {d}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            <details className="graph-panel" open={legendOpen}>
              <summary className="cursor-pointer font-semibold">Quellen &amp; Legende</summary>

              <fieldset className="mt-2">
                <legend className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  Quellen
                </legend>
                {data.sources.map((s) => (
                  <label key={s.id} className="mt-1 flex items-center gap-2">
                    <input type="checkbox" checked={activeSources.has(s.id)} onChange={() => toggleSource(s.id)} />
                    <span>
                      {s.author}, <i>{s.title}</i>
                    </span>
                  </label>
                ))}
              </fieldset>

              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  Legende
                </p>
                <ul className="mt-1 space-y-1">
                  {(Object.keys(CATEGORIES) as CategoryKey[]).map((key) => (
                    <li key={key} className="flex items-center gap-2">
                      <span
                        className={`legend-swatch${key === 'mortal' ? ' legend-swatch--mortal' : ''}`}
                        style={{ '--accent': categoryColor(key) } as CSSProperties}
                      />
                      {CATEGORIES[key].label}
                    </li>
                  ))}
                  <li className="flex items-center gap-2">
                    <span className="union-node union-node--legend" /> Verbindung (Eltern)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="union-node union-node--single union-node--legend" /> Nur ein Elternteil
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="union-hub union-hub--legend">mit …</span> Elternteil ohne eigene Linie
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="legend-line legend-line--contested" /> Abweichende Überlieferung
                  </li>
                </ul>
              </div>
            </details>
          </Panel>

          {compact && hoveredPerson && (
            <Panel position="bottom-center" className="graph-info" aria-hidden="true">
              <div className="graph-panel">
                <strong>{hoveredPerson.name}</strong>
                {hoveredPerson.greek && <span lang="grc"> · {hoveredPerson.greek}</span>} ·{' '}
                {CATEGORIES[hoveredPerson.category].label}
              </div>
            </Panel>
          )}

          {status !== 'ready' && (
            <Panel position="bottom-center">
              <div className="graph-panel" role="status">
                {status === 'layout' ? 'Stammbaum wird berechnet …' : 'Das Layout konnte nicht berechnet werden.'}
              </div>
            </Panel>
          )}
        </ReactFlow>
      </div>
    </HighlightContext.Provider>
  );
}
