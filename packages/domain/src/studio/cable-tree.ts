import type { CableLink, CableNet } from './cable-net';
import { UP } from './cable-surfaces';
import type { CablePiece, CableWay } from './cables';
import type { ModelPoint } from './roof-scene';

/**
 * The shortest way of a cable from one place to every other one: one search from an
 * inverter, and every string that ends there reads its way off it, so strings that go one way lie together.
 */

export interface CableTree {
  readonly from: number;
  /** What the way from each point costs, as the net counts it; infinite where there is none. */
  readonly far: Float64Array;
  /** The point before each on its way back to `from`; -1 at `from` and where there is none. */
  readonly back: Int32Array;
  /** The point it ended at (`until`); `null` where it went on over all it may. */
  readonly ended: number | null;
}

/** A turn counts as this many metres, so a cable runs straight where two ways are as long. */
const TURN_M = 0.35;
const SAME = 1e-9;
/** Two pieces are in line within this. */
const IN_LINE = 1e-6;

/** The next point nearest the start: a heap of points, by what their way costs. */
class NearestFirst {
  private readonly nodes: number[] = [];
  private readonly costs: number[] = [];

  add(node: number, cost: number): void {
    let i = this.nodes.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if ((this.costs[up] ?? 0) <= cost) break;
      this.put(i, up);
      i = up;
    }
    this.nodes[i] = node;
    this.costs[i] = cost;
  }

  private put(to: number, from: number): void {
    this.nodes[to] = this.nodes[from] ?? 0;
    this.costs[to] = this.costs[from] ?? 0;
  }

  take(): { readonly node: number; readonly cost: number } | null {
    const node = this.nodes[0];
    const cost = this.costs[0];
    const last = this.nodes.pop();
    const lastCost = this.costs.pop();
    if (node === undefined || cost === undefined) return null;
    if (this.nodes.length === 0 || last === undefined || lastCost === undefined) {
      return { node, cost };
    }
    let i = 0;
    for (;;) {
      let next = 2 * i + 1;
      if (next >= this.nodes.length) break;
      if ((this.costs[next + 1] ?? Number.POSITIVE_INFINITY) < (this.costs[next] ?? 0)) next++;
      if ((this.costs[next] ?? 0) >= lastCost) break;
      this.put(i, next);
      i = next;
    }
    this.nodes[i] = last;
    this.costs[i] = lastCost;
    return { node, cost };
  }
}

/** Whether a way that came from `a` to `b` turns there to go on to `c`. */
function turnsAt(a: ModelPoint | undefined, b: ModelPoint, c: ModelPoint): boolean {
  if (a === undefined) return false;
  const [x, y, z] = [b.east - a.east, b.north - a.north, b.up - a.up];
  const [u, v, w] = [c.east - b.east, c.north - b.north, c.up - b.up];
  const long = Math.hypot(x, y, z) * Math.hypot(u, v, w);
  return x * u + y * v + z * w < long * STRAIGHT;
}
const STRAIGHT = 0.999;

/** Where a search may go and when it ends. */
export interface SearchOnly {
  /** It ends once it reached this point, or the first one that this says yes to. */
  readonly until?: number | ((node: number) => boolean);
  /** Once it reached this one: the points it goes on from as from its start, this one among them; none for most. */
  readonly startsAt?: (node: number, tree: Pick<CableTree, 'far' | 'back'>) => readonly number[];
  /** What a step costs more than its own. */
  readonly more?: (from: number, to: number) => number;
  /** Only the points from the first up to the second. */
  readonly within?: { readonly first: number; readonly end: number };
}

const NONE: readonly number[] = [];
const endsWhere = ({ until }: SearchOnly): ((node: number) => boolean) =>
  typeof until === 'function' ? until : (node) => node === until;

/** One search from a point. */
export function cableTreeOf(net: CableNet, from: number, only: SearchOnly = {}): CableTree {
  const far = new Float64Array(net.spots.length).fill(Number.POSITIVE_INFINITY);
  const back = new Int32Array(net.spots.length).fill(-1);
  const open = new NearestFirst();
  const start = (node: number) => {
    far[node] = 0;
    back[node] = -1;
    open.add(node, 0);
  };
  const ends = endsWhere(only);
  start(from);
  for (let next = open.take(); next !== null; next = open.take()) {
    if (ends(next.node)) return { from, far, back, ended: next.node };
    if (next.cost > (far[next.node] ?? 0)) continue;
    const starts = only.startsAt?.(next.node, { far, back }) ?? NONE;
    starts.forEach(start);
    // It goes on from them, this one among them.
    if (starts.length > 0) continue;
    for (const [to, cost] of onFrom(net, back, next, only)) {
      if (cost >= (far[to] ?? 0) - SAME) continue;
      far[to] = cost;
      back[to] = next.node;
      open.add(to, cost);
    }
  }
  return { from, far, back, ended: null };
}

/** Where a search goes on from a point, with what each costs from its start. */
function* onFrom(
  net: CableNet,
  back: Int32Array,
  { node, cost }: { readonly node: number; readonly cost: number },
  only: SearchOnly,
): Generator<readonly [number, number]> {
  const here = net.spots[node];
  if (here === undefined) return;
  const before = net.spots[back[node] ?? -1];
  for (const link of net.links[node] ?? []) {
    const there = net.spots[link.to];
    if (there === undefined || outOf(only, link.to)) continue;
    const more = only.more?.(node, link.to) ?? 0;
    yield [link.to, cost + link.cost + more + (turnsAt(before, here, there) ? TURN_M : 0)];
  }
}

const outOf = ({ within }: SearchOnly, node: number): boolean =>
  within !== undefined && (node < within.first || node >= within.end);

const linkTo = (net: CableNet, node: number, to: number): CableLink | undefined =>
  net.links[node]
    ?.filter((link) => link.to === to)
    .reduce<CableLink | undefined>(
      (best, link) => (best === undefined || link.cost < best.cost ? link : best),
      undefined,
    );

/** The point a way began at: the search's own start, or one it went on from. */
export function startOf({ back }: Pick<CableTree, 'back'>, node: number): number {
  let at = node;
  for (let to = back[at] ?? -1; to >= 0; to = back[at] ?? -1) at = to;
  return at;
}

/** The way from a point of the net to where its search began; `null` where there is none. */
export function wayBack(
  net: CableNet,
  { far, back }: Pick<CableTree, 'far' | 'back'>,
  node: number,
): CableWay | null {
  const from = net.spots[node];
  if (from === undefined || !Number.isFinite(far[node] ?? Number.POSITIVE_INFINITY)) return null;
  const pieces: CablePiece[] = [];
  for (let at = node, to = back[at] ?? -1; to >= 0; at = to, to = back[at] ?? -1) {
    const link = linkTo(net, at, to);
    const spot = net.spots[to];
    if (link === undefined || spot === undefined) return null;
    pieces.push(...(link.pieces ?? [{ to: spot, flat: link.flat }]));
  }
  return { from, pieces };
}

const cross = (a: ModelPoint, b: ModelPoint): number =>
  Math.hypot(
    a.north * b.up - a.up * b.north,
    a.up * b.east - a.east * b.up,
    a.east * b.north - a.north * b.east,
  );
const step = (a: ModelPoint, b: ModelPoint): ModelPoint => ({
  east: b.east - a.east,
  north: b.north - a.north,
  up: b.up - a.up,
});
const sameFlat = (a: ModelPoint, b: ModelPoint): boolean => cross(a, b) < IN_LINE;

/** The same way with no point where it goes straight on over one surface, and none twice. */
export function wayStraight({ from, pieces }: CableWay): CableWay {
  const kept: CablePiece[] = [];
  for (const piece of pieces) {
    const last = kept.at(-1);
    const at = last?.to ?? from;
    if (cross(step(at, piece.to), UNIT_E) + cross(step(at, piece.to), UNIT_N) < IN_LINE) continue;
    const start = kept.at(-2)?.to ?? from;
    if (last !== undefined && sameFlat(last.flat, piece.flat)) {
      const [a, b] = [step(start, last.to), step(last.to, piece.to)];
      const ahead = a.east * b.east + a.north * b.north + a.up * b.up > 0;
      if (ahead && cross(a, b) < IN_LINE) kept.pop();
    }
    kept.push(piece);
  }
  return { from, pieces: kept };
}
const UNIT_E: ModelPoint = { east: 1, north: 0, up: 0 };
const UNIT_N: ModelPoint = { east: 0, north: 1, up: 0 };

/** One way after another, with the step from where the first ended to where the second begins. */
export const wayThen = (first: CableWay, then: CableWay): CableWay => ({
  from: first.from,
  pieces: [...first.pieces, { to: then.from, flat: then.pieces[0]?.flat ?? UP }, ...then.pieces],
});

/** The same way from its end to its start. */
export function wayTurned({ from, pieces }: CableWay): CableWay {
  const back: CablePiece[] = [];
  let at = from;
  for (const { to, flat } of pieces) {
    back.unshift({ to: at, flat });
    at = to;
  }
  return { from: at, pieces: back };
}
