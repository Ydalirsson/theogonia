/**
 * Interaktiver Stammbaum (React-Island, wird mit client:only="react" eingebunden).
 * Die Daten kommen aus /<mythologie>/data/family.json, das beim Build aus den Content Collections entsteht.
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
import { filterByPlace, filterBySources, focusSubgraph, hidePersons, UNNAMED_PARENT, type FamilyData, type Union } from '../../lib/family';
import { categoryColor, MYTHOLOGIES, scopesOf, swatchClass, type Mythology, type MythologyKey } from '../../lib/mythologies';
import { inBoth, nameIn, swapNames } from '../../lib/names';
import { urlsFor } from '../../lib/url';
import {
  ElkEdge,
  ExitNode,
  FigureSymbol,
  GroupNode,
  HighlightContext,
  highlightFor,
  MythologyContext,
  PersonNode,
  UnionNode,
  useNaming,
  type ElkEdgeType,
  type ExitNodeType,
  type GroupNodeType,
  type PersonNodeType,
  type UnionNodeType,
} from './elements';
import { layoutInput } from './layout';
import { liveLayout, overviewLayout } from './layout.client';

interface Props {
  mythology: MythologyKey;
  /** Figur, deren Verwandtschaft anfangs gezeigt wird; ohne Angabe beginnt der Graph mit allen Figuren. */
  focus?: string;
  /** Figur, bei der das Fenster in großen Übersichten startet. */
  center?: string;
  /** Nur die Figuren dieses Orts zeigen, mit Verweisen auf Verwandte an anderen Orten. */
  place?: string;
  /** Generationen nach oben und unten in der Startansicht. */
  depth?: number;
  /** Ansicht aus der URL lesen und dort aktualisieren (?fokus=zeus&tiefe=2, ?bereich=heroen, ?gruppen=titan,nymph). */
  syncUrl?: boolean;
  /** Auswahlfelder für Fokus und Tiefe anzeigen. */
  showFocusControls?: boolean;
  /** Legende anfangs aufgeklappt (Standard: nur auf breiten Bildschirmen). */
  legendOpen?: boolean;
}

const nodeTypes = { person: PersonNode, siblings: GroupNode, union: UnionNode, exit: ExitNode };
const edgeTypes = { elk: ElkEdge };
const DEPTHS = [1, 2, 3];
/** Gilt, wenn ein Link nur die Figur nennt (?fokus=styx). */
const DEFAULT_DEPTH = 2;
/** Im Auswahlfeld stehen Bereiche und Figuren; das Präfix unterscheidet sie. */
const SCOPE_PREFIX = 'bereich:';
/** Ab so vielen Figuren zeigt auch die Ansicht um eine Figur kompakte Karten. */
const COMPACT_FROM = 30;
/** Passt eine Ansicht nur kleiner als MIN_ZOOM ins Bild, beginnt sie stattdessen in Lesegröße bei einer Figur. */
const MIN_ZOOM = 0.7;
const READING_ZOOM = 1;

/** Vorgefertigter Bereich, der genau diesen Gruppen entspricht. */
const findScope = (scopes: Mythology['scopes'], groups: ReadonlySet<string>) =>
  Object.keys(scopes).find((key) => {
    const { categories } = scopes[key]!;
    return categories.length === groups.size && categories.every((c) => groups.has(c));
  });

/** Figur mit den meisten Verbindungen, falls die gewünschte Startfigur ausgeblendet ist. */
function mostConnected(unions: Union[]): string | undefined {
  const count = new Map<string, number>();
  for (const id of unions.flatMap((u) => u.parents)) count.set(id, (count.get(id) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export default function FamilyGraph(props: Props) {
  const [data, setData] = useState<FamilyData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(urlsFor(props.mythology).sectionUrl('data/family.json'))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<FamilyData>;
      })
      .then(setData)
      .catch((err) => {
        console.error('Stammbaum-Daten konnten nicht geladen werden:', err);
        setFailed(true);
      });
  }, [props.mythology]);

  if (failed) return <GraphMessage>Die Stammbaum-Daten konnten nicht geladen werden.</GraphMessage>;
  if (!data) return <GraphMessage>Stammbaum wird geladen …</GraphMessage>;

  return (
    <MythologyContext value={props.mythology}>
      <ReactFlowProvider>
        <Graph data={data} {...props} />
      </ReactFlowProvider>
    </MythologyContext>
  );
}

function GraphMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full w-full items-center justify-center text-sm text-stone-500 dark:text-stone-400">
      {children}
    </div>
  );
}

interface View {
  /** Figur im Zentrum oder null für eine Übersicht. */
  focus: string | null;
  depth: number;
  /** Sichtbare Gruppen. */
  groups: ReadonlySet<string>;
}

/** Liest die Ansicht aus der URL; null, wenn dort keine (gültige) steht. */
function readUrl({ categories, scopes }: Pick<Mythology, 'categories' | 'scopes'>, isFigure: (id: string) => boolean): View | null {
  const params = new URLSearchParams(window.location.search);
  const focus = params.get('fokus');
  const scope = params.get('bereich');
  const depth = Number(params.get('tiefe'));
  const groups = (params.get('gruppen') ?? '').split(',').filter((g) => Object.hasOwn(categories, g));
  const view = { depth: DEPTHS.includes(depth) ? depth : DEFAULT_DEPTH };

  if (focus && isFigure(focus)) return { ...view, focus, groups: new Set(groups.length > 0 ? groups : Object.keys(categories)) };
  if (groups.length > 0) return { ...view, focus: null, groups: new Set(groups) };
  if (scope && Object.hasOwn(scopes, scope)) {
    return { ...view, focus: null, groups: new Set(scopes[scope]!.categories) };
  }
  return null;
}

function Graph({
  data,
  mythology,
  focus: initialFocus,
  center,
  place,
  depth: initialDepth = DEFAULT_DEPTH,
  syncUrl = false,
  showFocusControls = false,
  legendOpen = window.innerWidth >= 1024,
}: Props & { data: FamilyData }) {
  const { fitView, setViewport, viewportInitialized } = useReactFlow();
  const { categories, inflected, lang, places }: Mythology = MYTHOLOGIES[mythology];
  const { figureUrl, placeUrl, sectionUrl } = urlsFor(mythology);
  const scopes = useMemo(() => scopesOf(MYTHOLOGIES[mythology]), [mythology]);
  const categoryKeys = useMemo(() => Object.keys(categories), [categories]);
  const personsById = useMemo(() => new Map(data.persons.map((p) => [p.id, p])), [data]);
  const naming = useNaming();
  /** Für Auswahlfeld und Listen: nach der gezeigten Namensform sortiert. */
  const byName = (ids: string[]) =>
    ids
      .map((id) => ({ id, name: nameIn(personsById.get(id)!, naming) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'de'));

  const startView = useMemo<View>(
    () => ({
      focus: initialFocus && personsById.has(initialFocus) ? initialFocus : null,
      depth: initialDepth,
      groups: new Set(categoryKeys),
    }),
    [initialFocus, initialDepth, personsById, categoryKeys],
  );
  const [view, setView] = useState<View>(() => (syncUrl && readUrl({ categories, scopes }, (id) => personsById.has(id))) || startView);
  const { focus, depth, groups } = view;
  const showsAllGroups = groups.size === categoryKeys.length;
  const scope = focus ? undefined : findScope(scopes, groups);
  const [activeSources, setActiveSources] = useState(() => new Set(data.sources.map((s) => s.id)));

  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [status, setStatus] = useState<'layout' | 'ready' | 'error'>('layout');
  const [hovered, setHovered] = useState<string | null>(null);
  /** Aus einer anderen Welt angesprungene Figur (?figur=bestla). */
  const [arrival] = useState(() => (place ? new URLSearchParams(window.location.search).get('figur') : null));
  const [pinnedId, setPinnedId] = useState<string | null>(arrival);
  const needsFit = useRef(false);
  const firstFit = useRef(true);

  // Ansicht in der URL festhalten, damit sie verlinkbar ist. Die Startansicht bleibt ohne Parameter.
  useEffect(() => {
    if (!syncUrl) return;
    const url = new URL(window.location.href);
    ['fokus', 'tiefe', 'bereich', 'gruppen'].forEach((key) => url.searchParams.delete(key));
    const isStart = focus === startView.focus && depth === startView.depth && showsAllGroups;
    if (!isStart) {
      if (focus) {
        url.searchParams.set('fokus', focus);
        url.searchParams.set('tiefe', String(depth));
      }
      if (scope) url.searchParams.set('bereich', scope);
      else if (!showsAllGroups) url.searchParams.set('gruppen', [...groups].join(','));
    }
    window.history.replaceState(null, '', url.href.replaceAll('%2C', ','));
  }, [syncUrl, startView, focus, depth, groups, scope, showsAllGroups]);

  const subgraph = useMemo(() => {
    const known = filterBySources(data.unions, activeSources);
    const attested = place ? filterByPlace(known, place) : known;
    const all = focus
      ? focusSubgraph(attested, focus, depth)
      : { personIds: new Set(data.persons.map((p) => p.id)), unions: attested };
    // Die Figur im Zentrum bleibt immer sichtbar, auch wenn ihre Gruppe ausgeblendet ist.
    const isHidden = (id: string) => id !== focus && !groups.has(personsById.get(id)!.category);
    const isElsewhere = (id: string) => place !== undefined && !personsById.get(id)!.places?.includes(place);
    const atPlace = hidePersons(all.unions, new Set([...all.personIds].filter(isElsewhere)), true);
    const unions = hidePersons(atPlace, new Set([...all.personIds].filter((id) => !isElsewhere(id) && isHidden(id))));
    const personIds = [...all.personIds].filter((id) => !isElsewhere(id) && !isHidden(id));

    // An einem Ort stehen Figuren ohne Verwandtschaft in einer eigenen Liste statt verstreut im Baum.
    const related = new Set(unions.flatMap((u) => [...u.parents, ...u.descents.map((d) => d.child)]));
    const loose = place && related.size > 0 ? personIds.filter((id) => !related.has(id)) : [];
    return { personIds: new Set(personIds.filter((id) => !loose.includes(id))), unions, loose };
  }, [data, personsById, activeSources, focus, depth, groups, place]);

  /** Nichts ausgeblendet: Dafür liegt das Layout fertig bereit. */
  const isEverything = !place && focus === null && showsAllGroups && activeSources.size === data.sources.length;

  // Übersichten und große Verwandtschaften brauchen Platz, sonst zeigen die Karten alle Angaben.
  const compact = focus === null || subgraph.personIds.size >= COMPACT_FROM;

  // Eine fixierte Figur, die in der aktuellen Ansicht fehlt, würde alles abdunkeln.
  const pinned = pinnedId && subgraph.personIds.has(pinnedId) ? pinnedId : null;
  const active = pinned ?? hovered;
  const highlightContext = useMemo(
    () => ({
      highlight: active ? highlightFor(subgraph.unions, active) : null,
      pinned,
      setHovered,
      togglePinned: (id: string) => setPinnedId((prev) => (prev === id ? null : id)),
    }),
    [subgraph, active, pinned],
  );
  const activePerson = active ? personsById.get(active) : undefined;
  const activeName = activePerson && nameIn(activePerson, naming);

  useEffect(() => {
    if (!pinned) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setPinnedId(null);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinned]);

  useEffect(() => {
    let cancelled = false;
    setStatus('layout');
    setHovered(null);
    const elsewhere = (id: string) => {
      const homes = place ? (personsById.get(id)?.places ?? []) : [];
      return place && homes.length > 0 && !homes.includes(place) ? places?.entries[homes[0]!]?.label : undefined;
    };
    const jumpUrl = (id: string) => placeUrl(personsById.get(id)!.places![0]!, id);
    const input = layoutInput(data, subgraph, { compact, focus, elsewhere });
    const name = input.personName;

    (isEverything ? overviewLayout(mythology, input) : liveLayout(input))
      .then((layout) => {
        if (cancelled) return;
        const unionsById = new Map(subgraph.unions.map((u) => [u.id, u]));

        setNodes(
          layout.nodes.map((n): PersonNodeType | GroupNodeType | UnionNodeType | ExitNodeType => {
            const box = { id: n.id, position: { x: n.x, y: n.y }, width: n.width, height: n.height };
            if (n.kind === 'person') {
              return {
                ...box,
                type: 'person',
                data: { person: personsById.get(n.id)!, isFocus: n.id === (focus ?? center), compact },
              };
            }
            if (n.kind === 'group') {
              return {
                ...box,
                type: 'siblings',
                data: { persons: (n.members ?? []).map((id) => personsById.get(id)!) },
              };
            }
            if (n.exit) {
              const { text, persons } = n.exit;
              return {
                ...box,
                type: 'exit',
                data: { text, href: jumpUrl(persons[0]!), persons: persons.map((id) => personsById.get(id)!) },
              };
            }
            const union = unionsById.get(n.id);
            const parents = [...(union?.parents ?? []), ...(union?.hiddenParents ?? [])];
            const other = union?.otherParent === UNNAMED_PARENT ? 'anderer Elternteil ungenannt' : union?.otherParent;
            const single = parents.length === 1 && !other;
            return {
              ...box,
              type: 'union',
              data: {
                title: inBoth((form) => {
                  const names = [...parents.map((id) => name(id, form)), ...(other ? [other] : [])].join(' & ');
                  return single ? `Nur ${names}` : names;
                }),
                single,
                tag: n.tag && {
                  text: n.tag.text,
                  person: n.tag.person ? personsById.get(n.tag.person) : undefined,
                  href: n.tag.leavesPlace && n.tag.person ? jumpUrl(n.tag.person) : undefined,
                },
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
    // placeUrl entsteht bei jedem Zeichnen neu, hängt aber nur von mythology ab.
  }, [data, mythology, subgraph, focus, center, compact, isEverything, personsById, place, places]);

  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /**
   * Rand fürs Einpassen (in Pixeln – seit React Flow 13 sind Zahlen keine Anteile mehr).
   * Die Fläche unter dem Panel oben links wird freigehalten: links daneben oder darunter,
   * je nachdem, wobei weniger Platz verloren geht.
   */
  const fitPadding = () => {
    const base = 32;
    const even = { top: base, right: base, bottom: base, left: base };
    const panel = panelRef.current?.getBoundingClientRect();
    const box = containerRef.current?.getBoundingClientRect();
    if (!panel || !box || panel.width === 0) return even;
    const left = panel.right - box.left + 16;
    const top = panel.bottom - box.top + 16;
    return left * box.height < top * box.width
      ? { ...even, left }
      : { ...even, top };
  };

  // Nach jedem neuen Layout den Ausschnitt einpassen (sobald React Flow die Knoten gerendert hat).
  useEffect(() => {
    // Vorher nimmt React Flow noch keinen Ausschnitt an.
    if (!needsFit.current || !viewportInitialized) return;
    const frame = requestAnimationFrame(() => {
      // Erst hier abhaken: Läuft der Effekt vorher noch einmal, wird dieser Durchgang abgebrochen und wiederholt.
      needsFit.current = false;
      containerRef.current?.setAttribute('data-placed', '');
      const box = containerRef.current?.getBoundingClientRect();
      const padding = fitPadding();
      // Beim ersten Mal direkt am Ziel erscheinen, danach sanft hinfahren.
      const duration = firstFit.current ? 0 : 250;
      firstFit.current = false;
      const nodeOf = (id?: string | null) =>
        nodes.find((n) => n.id === id || (n.type === 'siblings' && (n as GroupNodeType).data.persons.some((p) => p.id === id)));
      const start = nodeOf(focus) ?? nodeOf(arrival) ?? nodeOf(center) ?? nodeOf(mostConnected(subgraph.unions));
      if (box && start) {
        const width = box.width - padding.left - padding.right;
        const height = box.height - padding.top - padding.bottom;
        const right = Math.max(...nodes.map((n) => n.position.x + (n.width ?? 0)));
        const bottom = Math.max(...nodes.map((n) => n.position.y + (n.height ?? 0)));
        if (Math.min(width / right, height / bottom) < MIN_ZOOM) {
          const x = start.position.x + (start.width ?? 0) / 2;
          const y = start.position.y + (start.height ?? 0) / 2;
          void setViewport(
            {
              x: padding.left + width / 2 - x * READING_ZOOM,
              y: padding.top + height / 2 - y * READING_ZOOM,
              zoom: READING_ZOOM,
            },
            { duration },
          );
          return;
        }
      }
      void fitView({ padding, duration });
    });
    return () => cancelAnimationFrame(frame);
    // focus und subgraph sind hier bewusst keine Abhängigkeiten: Maßgeblich ist das neue Layout, das später eintrifft.
  }, [nodes, fitView, setViewport, viewportInitialized]);

  const toggleSource = (id: string) => {
    setActiveSources((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const setGroups = (next: string[]) => setView((prev) => ({ ...prev, groups: new Set(next) }));
  const toggleGroup = (key: string) => {
    setGroups(categoryKeys.filter((k) => (k === key ? !groups.has(k) : groups.has(k))));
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
          zoomOnDoubleClick={false}
          onPaneClick={() => setPinnedId(null)}
          aria-label={`Stammbaum der ${inflected} Mythologie`}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
          <Controls
            showInteractive={false}
            onFitView={() => void fitView({ padding: fitPadding(), duration: 250 })}
          />

          <Panel ref={panelRef} position="top-left" className="flex flex-col items-start gap-2">
            {places && (place || showFocusControls) && (
              <div className="graph-panel flex flex-col gap-2">
                <a className="graph-link" href={sectionUrl('stammbaum/')}>
                  {places.back}
                </a>
                {place && (
                  <>
                    <label className="flex items-center gap-2">
                      <span className="sr-only">{places.label}</span>
                      <select
                        className="graph-select graph-select--title"
                        value={place}
                        onChange={(e) => window.location.assign(placeUrl(e.target.value))}
                      >
                        {Object.entries(places.entries)
                          .filter(([key]) => key === place || data.persons.some((p) => p.places?.includes(key)))
                          .map(([key, { label }]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        <option value="alles">Alles zusammen</option>
                      </select>
                    </label>
                    <p className="max-w-64 max-sm:hidden">{swapNames(places.entries[place]!.text, data.wordPairs, naming)}</p>
                  </>
                )}
              </div>
            )}
            {subgraph.loose.length > 0 && (
              <details className="graph-panel graph-panel--loose nowheel" open={window.innerWidth >= 1024}>
                <summary className="cursor-pointer font-semibold">Außerdem hier ({subgraph.loose.length})</summary>
                <ul className="mt-1.5">
                  {byName(subgraph.loose).map(({ id, name }) => {
                    const category = categories[personsById.get(id)!.category]!;
                    return (
                      <li key={id} className="flex items-center gap-2 py-0.5">
                        <span className={swatchClass(category)} style={{ '--accent': categoryColor(category) } as CSSProperties} />
                        <a className="graph-link" href={figureUrl(id)} aria-current={id === arrival ? 'true' : undefined}>
                          {name}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
            {showFocusControls && (
              <div className="graph-panel flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                    Ansicht
                  </span>
                  <select
                    className="graph-select"
                    value={focus ?? `${SCOPE_PREFIX}${scope ?? ''}`}
                    onChange={(e) => {
                      const { value } = e.target;
                      if (value.startsWith(SCOPE_PREFIX)) {
                        const { categories: shown } = scopes[value.slice(SCOPE_PREFIX.length)]!;
                        setView((prev) => ({ ...prev, focus: null, groups: new Set(shown) }));
                      } else {
                        // Aus einer Übersicht heraus alle Gruppen zeigen, sonst fehlte ein Teil der Familie.
                        setView((prev) => ({ ...prev, focus: value, groups: prev.focus ? prev.groups : new Set(categoryKeys) }));
                      }
                    }}
                  >
                    <optgroup label="Übersicht">
                      {!focus && !scope && (
                        <option value={SCOPE_PREFIX} disabled>
                          Eigene Auswahl
                        </option>
                      )}
                      {Object.entries(scopes).map(([key, { label }]) => (
                        <option key={key} value={`${SCOPE_PREFIX}${key}`}>
                          {label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Einzelne Figur">
                      {byName([...personsById.keys()]).map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </optgroup>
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
                    onChange={(e) => setView((prev) => ({ ...prev, depth: Number(e.target.value) }))}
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
            <details className="graph-panel graph-panel--scroll nowheel" open={legendOpen}>
              <summary className="cursor-pointer font-semibold">Filter &amp; Legende</summary>

              <fieldset className="mt-2">
                <legend className="w-full text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  Gruppen
                </legend>
                {Object.entries(categories).map(([key, category]) => (
                  <div key={key} className="mt-1 flex items-center gap-2">
                    <label className="flex grow items-center gap-2">
                      <input
                        type="checkbox"
                        checked={groups.has(key)}
                        // Mindestens eine Gruppe bleibt sichtbar, sonst wäre der Graph leer.
                        disabled={groups.size === 1 && groups.has(key)}
                        onChange={() => toggleGroup(key)}
                      />
                      <span
                        className={swatchClass(category)}
                        style={{ '--accent': categoryColor(category) } as CSSProperties}
                      />
                      {category.label}
                    </label>
                    <button
                      type="button"
                      className="graph-link"
                      aria-label={`Nur ${category.label} anzeigen`}
                      onClick={() => setView((prev) => ({ ...prev, focus: null, groups: new Set([key]) }))}
                    >
                      nur
                    </button>
                  </div>
                ))}
                {!showsAllGroups && (
                  <button type="button" className="graph-link mt-1" onClick={() => setGroups(categoryKeys)}>
                    Alle Gruppen anzeigen
                  </button>
                )}
              </fieldset>

              <fieldset className="mt-3">
                <legend className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  Quellen
                </legend>
                {data.sources.map((s) => (
                  <label key={s.id} className="mt-1 flex items-center gap-2">
                    <input type="checkbox" checked={activeSources.has(s.id)} onChange={() => toggleSource(s.id)} />
                    <span>
                      {s.author && `${s.author}, `}
                      <i>{s.title}</i>
                    </span>
                  </label>
                ))}
              </fieldset>

              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  Legende
                </p>
                <ul className="mt-1 space-y-1">
                  <li className="flex items-center gap-2">
                    <span className="union-node union-node--legend" /> Verbindung (Eltern)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="union-node union-node--single union-node--legend" /> Nur ein Elternteil
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="union-tag union-tag--legend">mit …</span> Elternteil ohne eigene Linie
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="legend-line legend-line--contested" /> Abweichende Überlieferung
                  </li>
                </ul>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                  Klick fixiert eine Figur, Doppelklick öffnet ihren Eintrag.
                </p>
              </div>
            </details>
          </Panel>

          {activePerson && (
            <Panel position="bottom-center" className={pinned ? undefined : 'graph-info'} aria-hidden={!pinned}>
              <div className="graph-panel flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  <strong>{activeName}</strong>
                  {activePerson.icon && <FigureSymbol icon={activePerson.icon} />}
                  {activePerson.original && activePerson.original !== activeName && <span lang={lang}> · {activePerson.original}</span>} ·{' '}
                  {categories[activePerson.category]!.label}
                </span>
                {pinned && (
                  <>
                    <a className="graph-link" href={figureUrl(pinned)}>
                      Eintrag öffnen
                    </a>
                    <button type="button" className="graph-link" onClick={() => setPinnedId(null)}>
                      Lösen
                    </button>
                  </>
                )}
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
