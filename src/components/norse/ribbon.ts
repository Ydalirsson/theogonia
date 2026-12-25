/** Bänder mit wechselnder Breite entlang von Bézierkurven: Schlangenleiber, Äste und Wurzeln. */
export type Point = [x: number, y: number];
/** Zwei Kontrollpunkte und der Endpunkt; der Anfang ist das Ende der vorigen Kurve. */
export type Curve = [Point, Point, Point];

const STEPS = 24;

export const curvePath = (start: Point, curves: Curve[]) =>
  `M${start}${curves.map((c) => `C${c.map((p) => p.join(' ')).join(' ')}`).join('')}`;

/** Punkte auf der Mittellinie mit der Richtung quer dazu. */
export function sample(start: Point, curves: Curve[]): { at: Point; normal: Point }[] {
  return curves.flatMap(([b, c, d], i) => {
    const a = i === 0 ? start : curves[i - 1]![2];
    return Array.from({ length: STEPS }, (_, k) => {
      const t = (k + 1) / STEPS;
      const u = 1 - t;
      const mix = (axis: 0 | 1) => u ** 3 * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t ** 3 * d[axis];
      const slope = (axis: 0 | 1) =>
        3 * u * u * (b[axis] - a[axis]) + 6 * u * t * (c[axis] - b[axis]) + 3 * t * t * (d[axis] - c[axis]);
      const [dx, dy] = [slope(0), slope(1)];
      const length = Math.hypot(dx, dy) || 1;
      return { at: [mix(0), mix(1)], normal: [-dy / length, dx / length] };
    });
  });
}

/** Umriss eines Bands; `halfWidth` bekommt die Stelle von 0 (Anfang) bis 1 (Ende). */
export function ribbon(start: Point, curves: Curve[], halfWidth: (t: number) => number): string {
  const points = sample(start, curves);
  const edge = (side: 1 | -1) =>
    points.map(({ at, normal }, i) => {
      const w = side * halfWidth(i / (points.length - 1));
      return `${(at[0] + normal[0] * w).toFixed(1)} ${(at[1] + normal[1] * w).toFixed(1)}`;
    });
  return `M${[...edge(1), ...edge(-1).reverse()].join('L')}Z`;
}
