import { type GroundPoint, ringBox } from './ground';

/**
 * Four-cornered places on the ground and what meets them (`T-M05-004`): a panel seen from above
 * against a line, an outline or another panel. Two that only touch do not meet.
 */

/** Corners in order round it, the same way round for every edge. */
export type Quad = readonly GroundPoint[];

/** Meeting by less than this is touching: a place is kept to the centimetre. */
export const TOUCHING_M = 0.02;

/** Which way a ring runs: 1 round ground, -1 round a hole in it. */
export const turnOf = (ring: Quad): number =>
  ring.reduce((sum, p, i) => {
    const q = ring[(i + 1) % ring.length] as GroundPoint;
    return sum + p.east * q.north - q.east * p.north;
  }, 0) >= 0
    ? 1
    : -1;

/** How far a point stands outside one edge of a ring, its ends in order; negative inside. */
function outsideEdge(from: GroundPoint, to: GroundPoint, turn: number, at: GroundPoint): number {
  const e = to.east - from.east;
  const n = to.north - from.north;
  const length = Math.hypot(e, n) || 1;
  return (turn * ((at.east - from.east) * n - (at.north - from.north) * e)) / length;
}

/** Whether a line from `a` to `b` runs through a convex ring, deeper than `slack` metres. */
export function lineThrough(
  ring: Quad,
  a: GroundPoint,
  b: GroundPoint,
  slack = TOUCHING_M,
): boolean {
  const turn = turnOf(ring);
  let from = 0;
  let to = 1;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i] as GroundPoint;
    const q = ring[(i + 1) % ring.length] as GroundPoint;
    const at = outsideEdge(p, q, turn, a) + slack;
    const then = outsideEdge(p, q, turn, b) + slack;
    if (at > 0 && then > 0) return false;
    if (at <= 0 && then <= 0) continue;
    const cross = at / (at - then);
    if (at > 0) from = Math.max(from, cross);
    else to = Math.min(to, cross);
    if (from >= to) return false;
  }
  return true;
}

/**
 * Whether two convex rings share ground, deeper than `slack` metres; below nought, whether they stand no
 * farther apart than that.
 */
export function ringsMeet(one: Quad, other: Quad, slack = TOUCHING_M): boolean {
  return !apartBy(one, other, slack) && !apartBy(other, one, slack);
}

/** Whether one edge of `one` has the whole of `other` outside it. */
function apartBy(one: Quad, other: Quad, slack: number): boolean {
  const turn = turnOf(one);
  return one.some((from, i) => {
    const to = one[(i + 1) % one.length] as GroundPoint;
    return other.every((at) => outsideEdge(from, to, turn, at) > -slack);
  });
}

/** The middle of a ring's corners. */
export function quadMiddle(ring: Quad): GroundPoint {
  const n = ring.length || 1;
  return {
    east: ring.reduce((sum, p) => sum + p.east, 0) / n,
    north: ring.reduce((sum, p) => sum + p.north, 0) / n,
  };
}

/** Whether a convex ring lies inside an area given as rings: one way round ground, the other holes. */
export function liesIn(quad: Quad, area: readonly (readonly GroundPoint[])[], slack = TOUCHING_M) {
  return insideRings(quadMiddle(quad), area) && !crossedBy(quad, area, slack);
}

/** Whether a convex ring shares ground with any one ring of any shape. */
export function meetsShape(quad: Quad, ring: readonly GroundPoint[], slack = TOUCHING_M): boolean {
  return insideRings(quadMiddle(quad), [ring]) || crossedBy(quad, [ring], slack);
}

const crossedBy = (quad: Quad, rings: readonly (readonly GroundPoint[])[], slack: number) =>
  rings.some((ring) =>
    ring.some((a, i) => lineThrough(quad, a, ring[(i + 1) % ring.length] as GroundPoint, slack)),
  );

/** Whether a point lies inside rings that do not overlap: in an odd number of them. */
export function insideRings(at: GroundPoint, rings: readonly (readonly GroundPoint[])[]): boolean {
  let inside = false;
  for (const ring of rings) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length] as GroundPoint;
      if (a.north > at.north === b.north > at.north) return;
      const east = a.east + ((at.north - a.north) / (b.north - a.north)) * (b.east - a.east);
      if (at.east < east) inside = !inside;
    });
  }
  return inside;
}

/** How far a point stands from a line between two points. */
export function farFromLine(at: GroundPoint, a: GroundPoint, b: GroundPoint): number {
  const e = b.east - a.east;
  const n = b.north - a.north;
  const span = e * e + n * n;
  const along = span === 0 ? 0 : ((at.east - a.east) * e + (at.north - a.north) * n) / span;
  const share = Math.min(1, Math.max(0, along));
  return Math.hypot(at.east - a.east - e * share, at.north - a.north - n * share);
}

/** How far a point stands from the nearest edge of a ring. */
export const farFromRing = (at: GroundPoint, ring: Quad): number =>
  Math.min(...ring.map((a, i) => farFromLine(at, a, ring[(i + 1) % ring.length] as GroundPoint)));

/**
 * Which of some grounds a place lies on, its holes left out: the one under it, else the nearest; -1 with
 * none. What is drawn, laid and checked all read a row's side here.
 */
export function ringUnder(
  grounds: readonly (readonly (readonly GroundPoint[])[])[],
  at: GroundPoint,
): number {
  const under = grounds.findIndex((rings) => insideRings(at, rings));
  if (under >= 0 || grounds.length === 0) return under;
  const far = grounds.map(([outer = []]) => farFromRing(at, outer));
  return far.indexOf(Math.min(...far));
}

/** Places found by where they lie: what is near a box, without looking at every one. */
export class NearIndex<Item> {
  private readonly cells = new Map<string, Item[]>();
  constructor(private readonly cellM: number) {}

  private keysOf(ring: Quad, aroundM = 0): string[] {
    const { west, east, south, north } = ringBox(ring, aroundM);
    const keys: string[] = [];
    for (let e = Math.floor(west / this.cellM); e <= east / this.cellM; e++) {
      for (let n = Math.floor(south / this.cellM); n <= north / this.cellM; n++)
        keys.push(`${e},${n}`);
    }
    return keys;
  }

  add(ring: Quad, item: Item): void {
    for (const key of this.keysOf(ring)) {
      const held = this.cells.get(key);
      if (held === undefined) this.cells.set(key, [item]);
      else held.push(item);
    }
  }

  /** What may lie within `aroundM` of a ring. */
  near(ring: Quad, aroundM = 0): ReadonlySet<Item> {
    return new Set(this.keysOf(ring, aroundM).flatMap((key) => this.cells.get(key) ?? []));
  }
}

/** A square round a place. */
export const squareRound = ({ east, north }: GroundPoint, halfM: number): Quad => [
  { east: east - halfM, north: north - halfM },
  { east: east + halfM, north: north - halfM },
  { east: east + halfM, north: north + halfM },
  { east: east - halfM, north: north + halfM },
];

/** Whether a panel reaches into the round a box holds: read on the round's own axes, its edge at 1. */
export function roundMeets(quad: Quad, box: Quad): boolean {
  const [a, b, , d] = box as readonly [GroundPoint, GroundPoint, GroundPoint, GroundPoint];
  const middle = quadMiddle(box);
  const wide = { e: (b.east - a.east) / 2, n: (b.north - a.north) / 2 };
  const deep = { e: (d.east - a.east) / 2, n: (d.north - a.north) / 2 };
  const [w, h] = [Math.hypot(wide.e, wide.n), Math.hypot(deep.e, deep.n)];
  const on = quad.map((at): GroundPoint => {
    const [e, n] = [at.east - middle.east, at.north - middle.north];
    return {
      east: (e * wide.e + n * wide.n) / (w * w),
      north: (e * deep.e + n * deep.n) / (h * h),
    };
  });
  const centre = { east: 0, north: 0 };
  const edge = 1 - TOUCHING_M / Math.min(w, h);
  return insideRings(centre, [on]) || farFromRing(centre, on) < edge;
}
