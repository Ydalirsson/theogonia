/**
 * Knoten- und Kantentypen für React Flow.
 */
import type { CSSProperties } from 'react';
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
import { CATEGORIES, categoryColor } from '../../lib/categories';
import type { Person } from '../../lib/family';
import { figureUrl } from '../../lib/url';
import type { EdgeLabel } from './layout';

export type PersonNodeType = Node<{ person: Person; isFocus: boolean }, 'person'>;
export type UnionNodeType = Node<{ title: string; single: boolean; label?: EdgeLabel }, 'union'>;
export type ElkEdgeType = Edge<{ points: ElkPoint[]; label?: EdgeLabel; arrow: boolean; contested: boolean }, 'elk'>;

/** Handles braucht React Flow, um Kanten zuzuordnen; den Verlauf berechnet aber ELK. */
function HiddenHandles() {
  return (
    <>
      <Handle type="target" position={Position.Top} isConnectable={false} className="graph-handle" />
      <Handle type="source" position={Position.Bottom} isConnectable={false} className="graph-handle" />
    </>
  );
}

export function PersonNode({ data }: NodeProps<PersonNodeType>) {
  const { person, isFocus } = data;
  const className = [
    'person-node',
    person.category === 'mortal' && 'person-node--mortal',
    isFocus && 'person-node--focus',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <HiddenHandles />
      <a
        href={figureUrl(person.id)}
        className={className}
        style={{ '--accent': categoryColor(person.category) } as CSSProperties}
        aria-current={isFocus ? 'page' : undefined}
      >
        <span className="person-node__name">{person.name}</span>
        {person.greek && (
          <span className="person-node__greek" lang="grc">
            {person.greek}
          </span>
        )}
        <span className="person-node__category">{CATEGORIES[person.category].label}</span>
      </a>
    </>
  );
}

export function UnionNode({ data }: NodeProps<UnionNodeType>) {
  return (
    <>
      <HiddenHandles />
      <div className={`union-node${data.single ? ' union-node--single' : ''}`} title={data.title} />
      {data.label && (
        <span
          className="union-node__label"
          style={{ left: data.label.x, top: data.label.y, width: data.label.width, height: data.label.height }}
        >
          {data.label.text}
        </span>
      )}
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
  if (!data || data.points.length < 2) return null;
  const { points, label, arrow, contested } = data;

  return (
    <>
      <BaseEdge
        id={id}
        path={roundedPath(points, 6)}
        className={contested ? 'graph-edge graph-edge--contested' : 'graph-edge'}
      />
      {arrow && <polygon points={arrowHead(points)} className="graph-edge-arrow" />}
      {label && (
        <EdgeLabelRenderer>
          <div
            className="graph-edge-label"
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
