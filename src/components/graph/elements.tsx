/**
 * Knoten- und Kantentypen für React Flow.
 */
import { createContext, useContext, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  Handle,
  Position,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import type { ElkPoint } from 'elkjs/lib/elk-api';
import type { Person, Union } from '../../lib/family';
import { categoryColor, MYTHOLOGIES, MYTHOLOGY_KEYS, type MythologyKey } from '../../lib/mythologies';
import { nameIn, type Named } from '../../lib/names';
import { currentNaming, onNamingChange } from '../../lib/naming.client';
import { SYMBOLS, type SymbolKey } from '../../lib/symbols';
import { urlsFor } from '../../lib/url';
import type { EdgeLabel } from './layout';

export type PersonNodeType = Node<{ person: Person; isFocus: boolean; compact: boolean }, 'person'>;
export type GroupNodeType = Node<{ persons: Person[] }, 'siblings'>;
export type UnionNodeType = Node<
  { title: Named; single: boolean; tag?: { text: Named; person?: Person; href?: string }; label?: EdgeLabel },
  'union'
>;
export type ExitNodeType = Node<{ text: Named; href: string; persons: Person[] }, 'exit'>;
export type ElkEdgeType = Edge<
  {
    points: ElkPoint[];
    label?: EdgeLabel;
    arrow: boolean;
    contested: boolean;
    unionId: string;
    persons: string[];
  },
  'elk'
>;

/** Was beim Überfahren einer Figur oder Verbindung hervorgehoben bleibt; alles andere wird abgedunkelt. */
export interface Highlight {
  persons: Set<string>;
  unions: Set<string>;
  /** Schlüssel aus `linkKey`: nur diese Linien gehören zur Auswahl. */
  links: Set<string>;
}

const linkKey = (unionId: string, personId: string) => `${unionId}|${personId}`;

/** Direkte Verwandtschaft einer Figur (Eltern, Partner, Kinder) oder alle Beteiligten einer Verbindung. */
export function highlightFor(unions: Union[], id: string): Highlight {
  const result: Highlight = { persons: new Set(), unions: new Set(), links: new Set() };
  const add = (union: Union, children: string[]) => {
    result.unions.add(union.id);
    for (const person of [...union.parents, ...children]) {
      result.persons.add(person);
      result.links.add(linkKey(union.id, person));
    }
  };
  for (const u of unions) {
    const children = [...u.descents.map((d) => d.child), ...(u.hiddenChildren ?? [])];
    if (u.id === id || u.parents.includes(id)) add(u, children);
    else if (children.includes(id)) add(u, [id]);
  }
  if (!unions.some((u) => u.id === id)) result.persons.add(id);
  return result;
}

/** Mythologie des Stammbaums; sie bestimmt Gruppen, Adressen und die Sprache der Originalnamen. */
export const MythologyContext = createContext<MythologyKey>(MYTHOLOGY_KEYS[0]);

export const HighlightContext = createContext<{
  highlight: Highlight | null;
  /** Per Klick fixierte Figur; ihre Hervorhebung bleibt auch ohne Maus stehen. */
  pinned: string | null;
  setHovered: (id: string | null) => void;
  togglePinned: (id: string) => void;
}>({ highlight: null, pinned: null, setHovered: () => {}, togglePinned: () => {} });

/** Maus- und Tastaturfokus lösen dieselbe Hervorhebung aus. */
function useHover(id: string) {
  const { setHovered } = useContext(HighlightContext);
  return {
    onMouseEnter: () => setHovered(id),
    onMouseLeave: () => setHovered(null),
    onFocus: () => setHovered(id),
    onBlur: () => setHovered(null),
  };
}

/** Stellung des Namensschalters im Seitenkopf. */
export const useNaming = () => useSyncExternalStore(onNamingChange, currentNaming);

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

/** Handles braucht React Flow, um Kanten zuzuordnen; den Verlauf berechnet aber ELK. */
function HiddenHandles() {
  return (
    <>
      <Handle type="target" position={Position.Left} isConnectable={false} className="graph-handle" />
      <Handle type="source" position={Position.Right} isConnectable={false} className="graph-handle" />
    </>
  );
}

/** Zeichen hinter dem Namen. Die Bedeutung steht im Tooltip; für Screenreader wäre sie hier nur Beiwerk. */
export function FigureSymbol({ icon }: { icon: SymbolKey }) {
  const { label, body } = SYMBOLS[icon];
  return (
    <svg
      className="figure-symbol"
      viewBox="0 0 24 24"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<title>${label}</title>${body}` }}
    />
  );
}

/** Ab dieser Länge wird der Name auf den Karten kleiner gesetzt, damit er hineinpasst. */
const LONG_NAME = 13;
/** Noch längere Namen brauchen die kleinste Schrift, auch auf den großen Karten. */
const LONGEST_NAME = 18;
/** Darüber passt auch die nicht mehr. */
const TIGHT_NAME = 24;

/**
 * Karte einer Figur. Ein Klick fixiert ihre Hervorhebung, erst ein Doppelklick öffnet den Eintrag.
 * Es bleibt trotzdem ein echter Link: Eingabetaste, Screenreader und „In neuem Tab öffnen“
 * funktionieren wie gewohnt.
 */
function PersonLink({
  person,
  className,
  compact,
  isFocus = false,
}: {
  person: Person;
  className: string;
  compact: boolean;
  isFocus?: boolean;
}) {
  const mythology = useContext(MythologyContext);
  const { highlight, pinned, togglePinned } = useContext(HighlightContext);
  const hover = useHover(person.id);
  const name = nameIn(person, useNaming());
  const { categories, lang } = MYTHOLOGIES[mythology];
  const category = categories[person.category]!;
  const href = urlsFor(mythology).figureUrl(person.id);
  const onClick = (event: MouseEvent) => {
    // detail === 0: per Tastatur oder Hilfstechnik ausgelöst
    if (event.detail === 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (event.detail === 1) togglePinned(person.id);
  };
  const dimmed = highlight !== null && !highlight.persons.has(person.id);
  // In der kompakten Ansicht sind Zusatzangaben nur für Screenreader da; sichtbar stehen sie in der Infozeile.
  const detail = (name: string) => (compact ? 'sr-only' : name);

  return (
    <a
      href={href}
      className={classes(
        className,
        `person--${category.look}`,
        name.length > LONG_NAME && 'person--long',
        name.length > LONGEST_NAME && 'person--longest',
        name.length > TIGHT_NAME && 'person--tight',
        pinned === person.id && 'person--pinned',
        dimmed && 'graph-dimmed',
      )}
      style={{ '--accent': categoryColor(category) } as CSSProperties}
      aria-current={isFocus ? 'page' : undefined}
      draggable={false}
      onClick={onClick}
      onDoubleClick={() => window.location.assign(href)}
      {...hover}
    >
      <span className="person-node__name">
        {name}
        {person.icon && <FigureSymbol icon={person.icon} />}
      </span>
      {person.original && person.original !== name && (
        <span className={detail('person-node__original')} lang={lang}>
          {person.original}
        </span>
      )}
      <span className={detail('person-node__category')}>{category.label}</span>
    </a>
  );
}

export function PersonNode({ data }: NodeProps<PersonNodeType>) {
  const { person, isFocus, compact } = data;
  return (
    <>
      <HiddenHandles />
      <PersonLink
        person={person}
        compact={compact}
        isFocus={isFocus}
        className={classes(
          'person-node',
          compact && 'person-node--compact',
          isFocus && 'person-node--focus',
        )}
      />
    </>
  );
}

/**
 * Geschwister ohne eigene Nachkommen auf einer gemeinsamen Karte, jede Zeile ist ein eigener Link.
 * Der Typ heißt „siblings“, weil React Flow für „group“ eigene Stile mitbringt.
 */
export function GroupNode({ data }: NodeProps<GroupNodeType>) {
  return (
    <>
      <HiddenHandles />
      <div className="person-group">
        {data.persons.map((person) => (
          <PersonLink key={person.id} person={person} compact className="person-group__row" />
        ))}
      </div>
    </>
  );
}

export function UnionNode({ id, data }: NodeProps<UnionNodeType>) {
  const { title, single, tag, label } = data;
  const { categories } = MYTHOLOGIES[useContext(MythologyContext)];
  const naming = useNaming();
  const { highlight } = useContext(HighlightContext);
  const { onMouseEnter, onMouseLeave } = useHover(id);
  const dimmed = highlight !== null && !highlight.unions.has(id);
  // Steht der andere Elternteil an einem anderen Ort, führt die Markierung dorthin.
  const Tag = tag?.href ? 'a' : 'div';

  return (
    <>
      <HiddenHandles />
      <Tag
        href={tag?.href}
        className={classes(
          tag ? 'union-tag' : 'union-node',
          tag?.href && 'union-tag--link',
          !tag && single && 'union-node--single',
          dimmed && 'graph-dimmed',
        )}
        style={tag?.person && ({ '--accent': categoryColor(categories[tag.person.category]!) } as CSSProperties)}
        title={nameIn(title, naming)}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {tag && nameIn(tag.text, naming)}
      </Tag>
      {label && (
        <span
          className={classes('union-node__label', dimmed && 'graph-dimmed')}
          style={{ left: label.x, top: label.y, width: label.width, height: label.height }}
        >
          {label.text}
        </span>
      )}
    </>
  );
}

/** Kinder an einem anderen Ort; ein Klick führt in den Stammbaum dort. */
export function ExitNode({ data }: NodeProps<ExitNodeType>) {
  const { text, href, persons } = data;
  const naming = useNaming();
  const { categories } = MYTHOLOGIES[useContext(MythologyContext)];
  const { highlight } = useContext(HighlightContext);
  const dimmed = highlight !== null && !persons.some((p) => highlight.persons.has(p.id));
  return (
    <>
      <HiddenHandles />
      <a
        href={href}
        className={classes('exit-node', dimmed && 'graph-dimmed')}
        style={{ '--accent': categoryColor(categories[persons[0]!.category]!) } as CSSProperties}
        draggable={false}
      >
        {nameIn(text, naming)}
      </a>
    </>
  );
}

/** Orthogonaler Pfad mit abgerundeten Ecken durch die von ELK berechneten Punkte. */
function roundedPath(points: ElkPoint[], radius: number): string {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [prev, cur, next] = [points[i - 1], points[i], points[i + 1]];
    const lenIn = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const lenOut = Math.hypot(next.x - cur.x, next.y - cur.y);
    if (lenIn === 0 || lenOut === 0) {
      d += ` L ${cur.x} ${cur.y}`;
      continue;
    }
    const r = Math.min(radius, lenIn / 2, lenOut / 2);
    const ax = cur.x + ((prev.x - cur.x) / lenIn) * r;
    const ay = cur.y + ((prev.y - cur.y) / lenIn) * r;
    const bx = cur.x + ((next.x - cur.x) / lenOut) * r;
    const by = cur.y + ((next.y - cur.y) / lenOut) * r;
    d += ` L ${ax} ${ay} Q ${cur.x} ${cur.y} ${bx} ${by}`;
  }
  const last = points[points.length - 1];
  return `${d} L ${last.x} ${last.y}`;
}

function arrowHead(points: ElkPoint[], size = 7): string {
  const end = points[points.length - 1];
  const prev = points[points.length - 2];
  const len = Math.hypot(end.x - prev.x, end.y - prev.y) || 1;
  const ux = (end.x - prev.x) / len;
  const uy = (end.y - prev.y) / len;
  const bx = end.x - ux * size;
  const by = end.y - uy * size;
  const px = -uy * size * 0.55;
  const py = ux * size * 0.55;
  return `${end.x},${end.y} ${bx + px},${by + py} ${bx - px},${by - py}`;
}

export function ElkEdge({ id, data }: EdgeProps<ElkEdgeType>) {
  const { highlight } = useContext(HighlightContext);
  if (!data || data.points.length < 2) return null;
  const { points, label, arrow, contested, unionId, persons } = data;
  const dimmed = highlight !== null && !persons.some((p) => highlight.links.has(linkKey(unionId, p)));

  return (
    <>
      <BaseEdge
        id={id}
        path={roundedPath(points, 6)}
        className={classes(
          'graph-edge',
          contested && 'graph-edge--contested',
          dimmed && 'graph-dimmed',
          highlight !== null && !dimmed && 'graph-edge--active',
        )}
      />
      {arrow && <polygon points={arrowHead(points)} className={classes('graph-edge-arrow', dimmed && 'graph-dimmed')} />}
      {label && (
        <EdgeLabelRenderer>
          <div
            className={classes('graph-edge-label', dimmed && 'graph-dimmed')}
            style={{
              transform: `translate(${label.x}px, ${label.y}px)`,
              width: label.width,
              height: label.height,
            }}
          >
            {label.text}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
