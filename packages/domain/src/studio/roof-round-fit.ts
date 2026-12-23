import type { GroundPoint } from './ground';
import { ROOF_CURVE_SIDES_MIN, type RoofCurve } from './roof-parts';
import { between } from './roof-shape';

/**
 * Taps on one circle (the pencil plan's 4.4): the circle that fits a roof's corners,
 * and the longest run of them that lies on one — the run Round is offered for.
 */

/** How far a tap may stand off the circle and still be on it: 10 cm, or 4% of a wide circle. */
const ON_CIRCLE_M = 0.1;
const ON_CIRCLE_SHARE = 0.04;
/** One step along a curve turns at most this far about its centre: a sixth of a turn. */
const STEP_MAX_RADIANS = Math.PI / 3;
/** A curve turns at least this far in all about its centre: a twelfth of a turn. */
const TURN_MIN_RADIANS = Math.PI / 6;

/** The corners from `from`, `count` of them, counted round. */
export const cornersFrom = (corners: readonly GroundPoint[], from: number, count: number) =>
  Array.from({ length: count }, (_, i) => corners[(from + i) % corners.length] as GroundPoint);

/** A circle through points: its centre and radius. */
interface Circle {
  readonly centre: GroundPoint;
  readonly radius: number;
}

/** The circle that fits points best (Kasa's fit); `null` for points in a line. */
export function circleThrough(points: readonly GroundPoint[]): Circle | null {
  const o = points[0];
  if (o === undefined) return null;
  let [xx, xy, yy, x, y, zx, zy, z] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const point of points) {
    const [px, py] = [point.east - o.east, point.north - o.north];
    const pz = px * px + py * py;
    xx += px * px;
    xy += px * py;
    yy += py * py;
    x += px;
    y += py;
    zx += px * pz;
    zy += py * pz;
    z += pz;
  }
  const n = points.length;
  // x² + y² + D·x + E·y + F = 0, solved by Cramer's rule.
  const m = [
    [xx, xy, x],
    [xy, yy, y],
    [x, y, n],
  ];
  const v = [-zx, -zy, -z];
  const det = (q: number[][]) => {
    const [a, b, c] = q as [number[], number[], number[]];
    return (
      (a[0] as number) *
        ((b[1] as number) * (c[2] as number) - (b[2] as number) * (c[1] as number)) -
      (a[1] as number) *
        ((b[0] as number) * (c[2] as number) - (b[2] as number) * (c[0] as number)) +
      (a[2] as number) * ((b[0] as number) * (c[1] as number) - (b[1] as number) * (c[0] as number))
    );
  };
  const whole = det(m);
  if (Math.abs(whole) < 1e-9) return null;
  const [d, e, f] = [0, 1, 2].map(
    (k) =>
      det(m.map((row, i) => row.map((each, j) => (j === k ? (v[i] as number) : each)))) / whole,
  ) as [number, number, number];
  const centre = { east: o.east - d / 2, north: o.north - e / 2 };
  const squared = (d * d + e * e) / 4 - f;
  return squared <= 0 ? null : { centre, radius: Math.sqrt(squared) };
}

/** The turn from one point to the next about a centre, in radians, between −π and π. */
export function turnAbout(centre: GroundPoint, from: GroundPoint, to: GroundPoint): number {
  const a = Math.atan2(from.north - centre.north, from.east - centre.east);
  const b = Math.atan2(to.north - centre.north, to.east - centre.east);
  let turn = b - a;
  while (turn > Math.PI) turn -= 2 * Math.PI;
  while (turn < -Math.PI) turn += 2 * Math.PI;
  return turn;
}

/** Whether points in order lie on one circle: each near it, each step short, all one way round. */
function onOneCircle(points: readonly GroundPoint[]): Circle | null {
  if (points.length < ROOF_CURVE_SIDES_MIN + 1) return null;
  const circle = circleThrough(points);
  if (circle === null) return null;
  const near = Math.max(ON_CIRCLE_M, ON_CIRCLE_SHARE * circle.radius);
  const off = (point: GroundPoint) => Math.abs(between(point, circle.centre) - circle.radius);
  if (points.some((point) => off(point) > near)) return null;
  const turns = points
    .slice(1)
    .map((to, i) => turnAbout(circle.centre, points[i] as GroundPoint, to));
  const way = Math.sign(turns[0] ?? 0);
  // A run that turns too little in all is a straight wall tapped often, not a curve.
  const total = Math.abs(turns.reduce((sum, turn) => sum + turn, 0));
  if (total < TURN_MIN_RADIANS) return null;
  const steady = turns.every(
    (turn) => Math.abs(turn) <= STEP_MAX_RADIANS && Math.sign(turn) === way,
  );
  return steady && way !== 0 ? circle : null;
}

/**
 * The longest run of a roof's corners that lie on one circle, five or more in a row; the whole
 * outline when every corner does. `null` where none does: a rectangle's four corners lie on a
 * circle, and four are too few to say.
 */
export function roundRunOf(corners: readonly GroundPoint[]): RoofCurve | null {
  const count = corners.length;
  if (count < ROOF_CURVE_SIDES_MIN + 1) return null;
  // The whole outline closes round onto its first corner.
  if (onOneCircle([...corners, corners[0] as GroundPoint]) !== null)
    return { from: 0, sides: count };
  let best: RoofCurve | null = null;
  for (let from = 0; from < count; from++) {
    for (let points = count; points >= ROOF_CURVE_SIDES_MIN + 1; points--) {
      if (best !== null && points - 1 <= best.sides) break;
      if (onOneCircle(cornersFrom(corners, from, points)) !== null) {
        best = { from, sides: points - 1 };
        break;
      }
    }
  }
  return best;
}
