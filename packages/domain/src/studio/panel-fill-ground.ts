import type { GroundPoint } from './ground';

/**
 * The ground of one room as the fill reads it: turned so that rows run along it, and
 * asked one band at a time which stretches of the band are free from end to end. The answer is exact
 * on any outline: a stretch is free where no edge of the room, or of anything in it, enters the band.
 */

/** The fill's own axes: `u` along a row, from its first place on; `v` up its tilt. */
export interface FillFrame {
  readonly along: GroundPoint;
  readonly back: GroundPoint;
}

const RADIANS = Math.PI / 180;

/** The axes of rows whose low edge looks to `turnDeg`. */
export function fillFrame(turnDeg: number): FillFrame {
  const turn = turnDeg * RADIANS;
  return {
    along: { east: Math.cos(turn), north: -Math.sin(turn) },
    back: { east: -Math.sin(turn), north: -Math.cos(turn) },
  };
}

export const alongOf = (frame: FillFrame, at: GroundPoint): number =>
  at.east * frame.along.east + at.north * frame.along.north;
export const backOf = (frame: FillFrame, at: GroundPoint): number =>
  at.east * frame.back.east + at.north * frame.back.north;
export const groundAt = (frame: FillFrame, u: number, v: number): GroundPoint => ({
  east: frame.along.east * u + frame.back.east * v,
  north: frame.along.north * u + frame.back.north * v,
});

/** The free stretches of a band, each a start and an end along it. */
export type Runs = readonly (readonly [number, number])[];

export interface FillGround {
  readonly fromU: number;
  readonly toU: number;
  readonly fromV: number;
  readonly toV: number;
  /** The stretches free through the whole band from `low` to `high`, none shorter than `leastM`. */
  freeIn(low: number, high: number, leastM: number, also?: Runs): (readonly [number, number])[];
}

/** Edges are looked up by the band they cross, a bin this deep, in metres. */
const BIN_M = 0.5;
/** An edge along a band's own side is beside it, never in it. */
const TOUCH_M = 1e-6;

interface Edge {
  readonly u1: number;
  readonly v1: number;
  readonly u2: number;
  readonly v2: number;
  /** An edge of the room itself, or of something in it. */
  readonly own: boolean;
}

const edgesOfRing = (
  frame: FillFrame,
  ring: readonly GroundPoint[],
  own: boolean,
): readonly Edge[] => {
  const points = ring.map((at) => ({ u: alongOf(frame, at), v: backOf(frame, at) }));
  // Everything in the room runs one way round, so two that overlap count twice, never out.
  const area = points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length] as (typeof points)[number];
    return sum + p.u * q.v - q.u * p.v;
  }, 0);
  const turned = !own && area < 0 ? [...points].reverse() : points;
  return turned.map((p, i) => {
    const q = turned[(i + 1) % turned.length] as (typeof points)[number];
    return { u1: p.u, v1: p.v, u2: q.u, v2: q.v, own };
  });
};

/** Where an edge lies along the band, the part of it inside; `null` when it stays out. */
function reachIn(edge: Edge, low: number, high: number): readonly [number, number] | null {
  const bottom = Math.min(edge.v1, edge.v2);
  const top = Math.max(edge.v1, edge.v2);
  if (bottom >= high - TOUCH_M || top <= low + TOUCH_M) return null;
  const run = edge.v2 - edge.v1;
  const at = (v: number) =>
    run === 0 ? edge.u1 : edge.u1 + ((edge.u2 - edge.u1) * (v - edge.v1)) / run;
  const a = run === 0 ? edge.u1 : at(Math.max(low, bottom));
  const b = run === 0 ? edge.u2 : at(Math.min(high, top));
  return a < b ? [a, b] : [b, a];
}

/** Whether a spot lies in the room and in nothing that stands in it. */
function freeAt(edges: readonly Edge[], u: number, v: number): boolean {
  let inRoom = false;
  let inBlock = 0;
  for (const edge of edges) {
    if (edge.v1 > v === edge.v2 > v) continue;
    const at = edge.u1 + ((edge.u2 - edge.u1) * (v - edge.v1)) / (edge.v2 - edge.v1);
    if (at <= u) continue;
    if (edge.own) inRoom = !inRoom;
    else inBlock += edge.v2 > edge.v1 ? 1 : -1;
  }
  return inRoom && inBlock === 0;
}

/** The ground inside `usable`, less everything in `taken`, on the axes of the rows. */
export function fillGroundOf(
  frame: FillFrame,
  usable: readonly (readonly GroundPoint[])[],
  taken: readonly (readonly GroundPoint[])[],
): FillGround {
  const own = usable.flatMap((ring) => edgesOfRing(frame, ring, true));
  const edges = [...own, ...taken.flatMap((ring) => edgesOfRing(frame, ring, false))];
  const reach = (pick: (edge: Edge) => number, most: boolean) =>
    own.reduce(
      (far, edge) => (most ? Math.max(far, pick(edge)) : Math.min(far, pick(edge))),
      most ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
    );
  const [fromU, toU] = [reach((e) => e.u1, false), reach((e) => e.u1, true)];
  const [fromV, toV] = [reach((e) => e.v1, false), reach((e) => e.v1, true)];
  const binOf = (v: number) => Math.floor((v - fromV) / BIN_M);
  const last = Math.max(0, binOf(toV));
  const bins: Edge[][] = Array.from({ length: last + 1 }, () => []);
  for (const edge of edges) {
    const from = Math.max(0, binOf(Math.min(edge.v1, edge.v2)));
    const to = Math.min(last, binOf(Math.max(edge.v1, edge.v2)));
    for (let bin = from; bin <= to; bin++) bins[bin]?.push(edge);
  }
  const near = (low: number, high: number): readonly Edge[] => {
    const from = Math.max(0, binOf(low));
    const to = Math.min(last, binOf(high));
    if (from === to) return bins[from] ?? [];
    const seen = new Set<Edge>();
    for (let bin = from; bin <= to; bin++) for (const edge of bins[bin] ?? []) seen.add(edge);
    return [...seen];
  };
  return {
    fromU,
    toU,
    fromV,
    toV,
    freeIn: (low, high, leastM, also = []) => {
      if (low < fromV - TOUCH_M || high > toV + TOUCH_M) return [];
      const around = near(low, high);
      const cuts: (readonly [number, number])[] = [...also];
      for (const edge of around) {
        const cut = reachIn(edge, low, high);
        if (cut !== null) cuts.push(cut);
      }
      cuts.sort((a, b) => a[0] - b[0]);
      const free: (readonly [number, number])[] = [];
      const middle = (low + high) / 2;
      let at = fromU;
      for (const [from, to] of [...cuts, [toU, toU] as const]) {
        if (from - at >= leastM && freeAt(around, (at + from) / 2, middle)) free.push([at, from]);
        at = Math.max(at, to);
      }
      return free;
    },
  };
}
