/**
 * Die Amphore als Drehkörper.
 *
 * Alles Aufgemalte ist in Winkel (rund um das Gefäß) und Höhe beschrieben und wird für einen
 * Drehwinkel auf die Bildfläche gerechnet. Dadurch wandern Friese, Namen und Henkel beim Drehen
 * wie bei einem echten Gefäß um den Bauch. Die Datei läuft beim Bauen (erstes Bild, auch ohne
 * JavaScript) und im Browser (Drehen).
 */
export const WIDTH = 440;
export const HEIGHT = 744;
const CENTER = WIDTH / 2;

/** Blick leicht von oben: So weit wölben sich die Ringe nach unten, im Verhältnis zum Radius. */
const TILT = 0.13;

/** Umriss von der Lippe bis zum Fuß: Höhe und Radius. */
const PROFILE: [number, number][] = [
  [14, 70], [24, 74], [38, 71], [48, 54], [66, 46], [110, 45], [150, 48], [170, 58], [186, 80], [206, 113],
  [230, 143], [260, 167], [296, 184], [336, 192], [376, 190], [420, 181], [470, 164], [524, 139], [580, 107],
  [630, 74], [664, 50], [682, 39], [692, 38], [702, 57], [712, 68], [726, 70],
];

/** Henkel von unterhalb der Lippe zur Schulter: Abstand von der Achse und Höhe. */
const HANDLE: [number, number][] = [
  [44, 84], [66, 74], [96, 70], [124, 80], [142, 104], [148, 138], [144, 172], [136, 200], [122, 222],
];

export type Point = [number, number];

const round = (n: number) => Math.round(n * 10) / 10;
const catmullRom = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);

export function radius(z: number): number {
  const last = PROFILE.length - 1;
  if (z <= PROFILE[0]![0]) return PROFILE[0]![1];
  if (z >= PROFILE[last]![0]) return PROFILE[last]![1];
  const i = PROFILE.findIndex((p) => p[0] > z) - 1;
  const at = (k: number) => PROFILE[Math.min(last, Math.max(0, k))]!;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const t = (z - b[0]) / (c[0] - b[0]);
  // Steigungen aus den echten Abständen, sonst beult der Umriss an ungleich weiten Stützpunkten aus.
  const span = c[0] - b[0];
  const m1 = i > 0 ? ((c[1] - a[1]) / (c[0] - a[0])) * span : c[1] - b[1];
  const m2 = i + 2 <= last ? ((d[1] - b[1]) / (d[0] - b[0])) * span : c[1] - b[1];
  const [t2, t3] = [t * t, t ** 3];
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m2;
}

const project = (theta: number, z: number, r = radius(z)): Point => [
  CENTER + r * Math.sin(theta),
  z + r * Math.cos(theta) * TILT,
];

const toPath = (points: Point[], closed = true) =>
  `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}${closed ? 'Z' : ''}`;

/** Winkel auf den Bereich −π … π bringen; 0 zeigt nach vorn. */
export const normalize = (theta: number) => theta - 2 * Math.PI * Math.round(theta / (2 * Math.PI));

/* ---------- Was sich beim Drehen nicht ändert ---------- */

/** Sichtbarer Teil eines Rings zwischen zwei Höhen. */
export function band(z0: number, z1: number): string {
  const steps = Math.ceil((z1 - z0) / 6);
  const side = Array.from({ length: steps + 1 }, (_, i) => z0 + ((z1 - z0) * i) / steps);
  const arc = Array.from({ length: 25 }, (_, i) => -Math.PI / 2 + (Math.PI * i) / 24);
  return toPath([
    ...side.map((z): Point => [CENTER - radius(z), z]),
    ...arc.map((a) => project(a, z1)),
    ...side.reverse().map((z): Point => [CENTER + radius(z), z]),
    ...arc.reverse().map((a) => project(a, z0)),
  ]);
}

export const mouth = { cx: CENTER, cy: 14, rx: 70, ry: round(70 * TILT) };

/* ---------- Ornamente: Vielecke aus [Bogenlänge, Höhe], je Einheit wiederholt ---------- */

interface Ornament {
  /** Höhe, bei der die Bogenlänge gemessen wird. */
  z: number;
  count: number;
  /** Vielecke einer Einheit; x läuft von 0 bis `width`. */
  unit: { width: number; shapes: Point[][] };
}

const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => {
  const mid = (x0 + x1) / 2;
  return x1 - x0 > 14
    ? [[x0, y0], [mid, y0], [x1, y0], [x1, y1], [mid, y1], [x0, y1]]
    : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
};

/** Mäander in einem Feld von 28 × 21. */
const meander = (top: number): Point[][] =>
  [
    rect(0, 18, 28, 21),
    rect(22, 0, 25, 18),
    rect(6, 0, 22, 3),
    rect(6, 3, 9, 14),
    rect(9, 11, 17, 14),
    rect(14, 6, 17, 11),
  ].map((shape) => shape.map(([x, y]): Point => [x, y + top]));

/** Laufender Hund: die Welle, die sich fortlaufend überschlägt. */
function wave(top: number, height: number, width: number): Point[][] {
  const [cx, cy] = [width * 0.56, top + height * 0.46];
  const steps = 22;
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = Math.PI * (1.02 + 2.7 * t);
    const reach = height * (0.46 - 0.33 * t);
    const half = height * (0.12 - 0.05 * t);
    outer.push([cx + Math.cos(angle) * (reach + half) * 1.12, cy + Math.sin(angle) * (reach + half)]);
    inner.push([cx + Math.cos(angle) * (reach - half) * 1.12, cy + Math.sin(angle) * (reach - half)]);
  }
  const bottom = top + height;
  const [start, end] = [outer[0]!, inner[0]!];
  // Der Wellenrücken läuft vom Fuß der vorigen Welle hinauf.
  const back: Point[] = [[end[0], bottom], [-width * 0.12, bottom], [width * -0.02, bottom - height * 0.12], [start[0] - height * 0.06, cy + height * 0.22]];
  return [[...outer, ...inner.reverse(), ...back], rect(0, bottom - 2.6, width, bottom)];
}

const tongue = (z0: number, z1: number, width: number): Point[][] => {
  const [half, mid] = [width * 0.33, width / 2];
  const tip = Array.from({ length: 7 }, (_, i): Point => {
    const a = (Math.PI * i) / 6;
    return [mid + Math.cos(a) * half, z1 - half + Math.sin(a) * half];
  });
  return [[[mid - half * 0.8, z0], [mid + half * 0.8, z0], ...tip]];
};

const ray = (z0: number, z1: number, width: number): Point[][] => [
  [0, 0.25, 0.5, 0.75].map((t): Point => [(width * (1 + t)) / 2, z0 + (z1 - z0) * t]).concat([[width, z1], [0, z1]],
    [0.75, 0.5, 0.25].map((t): Point => [(width * (1 - t)) / 2, z0 + (z1 - z0) * t])),
];

const repeat = (z: number, count: number, shapes: (width: number) => Point[][]): Ornament => {
  const width = (2 * Math.PI * radius(z)) / count;
  return { z, count, unit: { width, shapes: shapes(width) } };
};

export const ORNAMENTS = {
  zungen: repeat(224, 30, (w) => tongue(172, 234, w)),
  maeander: repeat(303, 41, (w) => meander(293).map((s) => s.map(([x, y]): Point => [(x * w) / 28, y]))),
  welle: repeat(400, 34, (w) => wave(388, 23, w)),
  strahlen: repeat(640, 20, (w) => ray(560, 678, w)),
};

export type OrnamentKey = keyof typeof ORNAMENTS;

export function ornamentPath(key: OrnamentKey, turn: number): string {
  const { z, count, unit } = ORNAMENTS[key];
  const r = radius(z);
  let d = '';
  for (let i = 0; i < count; i++) {
    const center = normalize(((i + 0.5) * unit.width) / r + turn);
    if (Math.abs(center) > Math.PI / 2 + unit.width / r) continue;
    for (const shape of unit.shapes) {
      const angles = shape.map(([x]) => center + (x - unit.width / 2) / r);
      if (angles.every((a) => Math.abs(a) >= Math.PI / 2)) continue;
      // Was über den Rand hinausragt, endet am Umriss.
      d += toPath(shape.map(([, y], k) => project(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, angles[k]!)), y)));
    }
  }
  return d;
}

/* ---------- Henkel ---------- */

export function handles(turn: number): { d: string; front: boolean }[] {
  return [-Math.PI / 2, Math.PI / 2].map((side) => {
    const theta = side + turn;
    const at = (k: number) => HANDLE[Math.min(HANDLE.length - 1, Math.max(0, k))]!;
    const points: Point[] = [];
    for (let i = 0; i < HANDLE.length - 1; i++) {
      for (let s = 0; s < 6; s++) {
        const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        points.push(project(theta, catmullRom(a[1], b[1], c[1], d[1], s / 6), catmullRom(a[0], b[0], c[0], d[0], s / 6)));
      }
    }
    points.push(project(theta, at(99)[1], at(99)[0]));
    return { d: toPath(points, false), front: Math.cos(theta) > 0.02 };
  });
}

/* ---------- Schrift ---------- */

/** Buchstabenbreiten der Commissioner (Stärke 650, ausgestellte Strichenden) in Tausendstel der Schriftgröße. */
const ADVANCE: Record<string, number> = {
  A: 716, B: 663, C: 684, D: 737, E: 599, F: 580, G: 729, H: 756, I: 315, J: 320, K: 697, L: 582, M: 962,
  N: 757, O: 815, P: 648, Q: 815, R: 693, S: 599, T: 645, U: 729, V: 709, W: 1043, X: 715, Y: 678, Z: 685,
  Ä: 716, Ö: 815, Ü: 729,
};
const TRACKING = 60;

const advance = (letter: string) => {
  const width = ADVANCE[letter];
  if (width === undefined) throw new Error(`Amphore: Breite für „${letter}“ fehlt in ADVANCE`);
  return width + TRACKING;
};
const widthOf = (name: string, size: number) => ([...name].reduce((sum, l) => sum + advance(l), 0) * size) / 1000;

export interface Letter {
  letter: string;
  theta: number;
  z: number;
}

export interface PlacedName {
  letters: Letter[];
  /** Klickfläche des ganzen Namens: Mitte und halbe Breite als Winkel, Ober- und Unterkante. */
  patch: [center: number, half: number, top: number, bottom: number];
}

/**
 * Verteilt Namen mit gleichen Abständen rund um das Gefäß. Die ersten `front` Namen stehen zusammen
 * in der Mitte der Vorderseite. `z` ist die Grundlinie.
 */
export function placeNames(names: string[], z: number, size: number, front = 1): PlacedName[] {
  const r = radius(z - size * 0.35);
  const widths = names.map((name) => widthOf(name, size));
  const gap = (2 * Math.PI * r - widths.reduce((a, b) => a + b, 0)) / names.length;
  if (gap < size * 0.55) throw new Error(`Amphore: Zu viele Namen für den Fries bei Höhe ${z}`);
  let x = -(widths.slice(0, front).reduce((a, b) => a + b, 0) + gap * (front - 1)) / 2;
  return names.map((name, i) => {
    let cursor = x;
    const half = widths[i]! / 2 + size * 0.2;
    const center = normalize((x + widths[i]! / 2) / r);
    x += widths[i]! + gap;
    const letters = [...name].map((letter) => {
      const width = (advance(letter) * size) / 1000;
      cursor += width;
      return { letter, theta: normalize((cursor - width / 2) / r), z };
    });
    return { letters, patch: [center, half / r, z - size * 0.95, z + size * 0.25] };
  });
}

/** Fläche unter einem Namen, damit auch die Lücken zwischen den Buchstaben zum Link gehören. */
export function patchPath([center, half, top, bottom]: PlacedName['patch'], turn: number): string {
  const middle = normalize(center + turn);
  const from = Math.max(-Math.PI / 2, middle - half);
  const to = Math.min(Math.PI / 2, middle + half);
  if (from >= to) return '';
  const angles = Array.from({ length: 7 }, (_, i) => from + ((to - from) * i) / 6);
  return toPath([...angles.map((a) => project(a, top)), ...angles.reverse().map((a) => project(a, bottom))]);
}

/** Transformation eines Buchstabens, oder `null`, wenn er auf der Rückseite steht. */
export function letterTransform(theta: number, z: number, turn: number): string | null {
  const a = normalize(theta + turn);
  if (Math.cos(a) < 0.06) return null;
  const [x, y] = project(a, z);
  return `matrix(${Math.cos(a).toFixed(3)} ${(-Math.sin(a) * TILT).toFixed(3)} 0 1 ${round(x)} ${round(y)})`;
}
