import type { GroundPoint } from './ground';
import { clearAt, clearNear, type LaneRoom } from './steel-walks-clear';
import {
  apart,
  dot,
  minus,
  rightOf,
  samplesOf,
  unit,
  type WalkRoof,
  type WalkRow,
  type WalkSite,
  type Way,
} from './steel-walks-site';

/**
 * Where walkways can run on a roof: in the gaps between rows, in front of and
 * behind them, beside their ends, and from the roof's way up to them — each kept on the roof, clear of
 * tanks and hatches, off the panels, and away from what breaks under a foot; and routed round what stands
 * in the way, never across it.
 */

/** Why a walkway runs where it does, as its line on the list names it. */
export type WalkWhy = 'way_in' | 'between' | 'front' | 'behind' | 'beside';

export interface WalkLane {
  readonly on: string;
  readonly why: WalkWhy;
  /** The rows it runs beside, by number. */
  readonly rows: readonly number[];
  readonly line: readonly GroundPoint[];
  /** Between two rows: the free width there. */
  readonly freeM: number | null;
  /** The rows it serves are tall frames: a raised walkway. */
  readonly tall: boolean;
}

/** Rows this near to the same way are laid together. */
const SAME_WAY_DEG = 5;
/** Two rows overlap along the row by this much at least to have a gap between them. */
const OVERLAP_M = 0.5;
/** A gap narrower than this is no way at all. */
const GAP_LEAST_M = 0.3;
/** A lane stands this far off a row's edge. */
const OFF_ROW_M = 0.1;
/** A piece of lane shorter than this is dropped. */
const RUN_LEAST_M = 1;
const STEP_M = 0.1;
const ROUTE_STEP_M = 0.25;

/** The clear pieces of a straight line, each long enough to walk. */
function clearPieces(
  from: GroundPoint,
  to: GroundPoint,
  ok: (at: GroundPoint) => boolean,
): GroundPoint[][] {
  const points = samplesOf([from, to], STEP_M);
  const pieces: GroundPoint[][] = [];
  let run: GroundPoint[] = [];
  for (const at of points) {
    if (ok(at)) {
      run.push(at);
      continue;
    }
    if (run.length > 1) pieces.push([run[0] as GroundPoint, run[run.length - 1] as GroundPoint]);
    run = [];
  }
  if (run.length > 1) pieces.push([run[0] as GroundPoint, run[run.length - 1] as GroundPoint]);
  return pieces.filter(([a, b]) => apart(a as GroundPoint, b as GroundPoint) >= RUN_LEAST_M);
}

interface Laid {
  readonly row: WalkRow;
  readonly u: readonly [number, number];
  readonly v: readonly [number, number];
}

/** A row's span along `u` and `v`, the ways of its group. */
function laidOf(row: WalkRow, u: Way, v: Way): Laid {
  const us = row.ring.map((p) => dot(p, u));
  const vs = row.ring.map((p) => dot(p, v));
  return { row, u: [Math.min(...us), Math.max(...us)], v: [Math.min(...vs), Math.max(...vs)] };
}

/** Rows laid the same way, with their group's ways: along the rows, and up their tilt. */
function groupsOf(rows: readonly WalkRow[]) {
  const groups = new Map<number, { u: Way; v: Way; rows: WalkRow[] }>();
  for (const row of rows) {
    const [a, b, , d] = row.ring as [GroundPoint, GroundPoint, GroundPoint, GroundPoint];
    const along = unit(minus(d, a));
    const deg = ((Math.atan2(along.north, along.east) * 180) / Math.PI + 360) % 180;
    const key = Math.round(deg / SAME_WAY_DEG) % (180 / SAME_WAY_DEG);
    const group = groups.get(key);
    if (group !== undefined) group.rows.push(row);
    else groups.set(key, { u: along, v: unit(minus(b, a)), rows: [row] });
  }
  return [...groups.values()];
}

const overlapOf = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.min(a[1], b[1]) - Math.max(a[0], b[0]);

/** Every lane beside the rows of one roof: between, in front, behind, and beside the ends. */
export function rowLanesOf(
  roof: WalkRoof,
  site: Pick<WalkSite, 'rows' | 'things'>,
  room: LaneRoom,
): readonly WalkLane[] {
  const on = site.rows.filter((row) => row.on === roof.id);
  const lanes: WalkLane[] = [];
  for (const { u, v, rows } of groupsOf(on)) {
    const laid = rows.map((row) => laidOf(row, u, v));
    const at = (pu: number, pv: number): GroundPoint => ({
      east: u.east * pu + v.east * pv,
      north: u.north * pu + v.north * pv,
    });
    const push = (lane: Omit<WalkLane, 'line' | 'on'>, from: GroundPoint, to: GroundPoint) => {
      const ok = clearNear(from, to, roof, site, room);
      for (const line of clearPieces(from, to, ok)) lanes.push({ ...lane, on: roof.id, line });
    };
    const off = room.halfM + OFF_ROW_M;
    for (const a of laid) {
      const behind = laid
        .filter((b) => b !== a && b.v[0] >= a.v[1] - STEP_M && overlapOf(a.u, b.u) >= OVERLAP_M)
        .sort((p, q) => p.v[0] - q.v[0])[0];
      const front = laid.some(
        (b) => b !== a && b.v[1] <= a.v[0] + STEP_M && overlapOf(a.u, b.u) >= OVERLAP_M,
      );
      const tall = a.row.tall;
      if (behind !== undefined) {
        const gap = behind.v[0] - a.v[1];
        if (gap >= GAP_LEAST_M) {
          const mid = a.v[1] + gap / 2;
          const span = [Math.min(a.u[0], behind.u[0]), Math.max(a.u[1], behind.u[1])] as const;
          const rowsOf = [a.row.number, behind.row.number].sort((p, q) => p - q);
          const lane = {
            why: 'between' as const,
            rows: rowsOf,
            freeM: gap,
            tall: tall || behind.row.tall,
          };
          push(lane, at(span[0], mid), at(span[1], mid));
        }
      } else {
        const lane = { why: 'behind' as const, rows: [a.row.number], freeM: null, tall };
        push(lane, at(a.u[0], a.v[1] + off), at(a.u[1], a.v[1] + off));
      }
      if (!front) {
        const lane = { why: 'front' as const, rows: [a.row.number], freeM: null, tall };
        push(lane, at(a.u[0], a.v[0] - off), at(a.u[1], a.v[0] - off));
      }
    }
    const vs = [
      Math.min(...laid.map((l) => l.v[0])),
      Math.max(...laid.map((l) => l.v[1])),
    ] as const;
    const us = [
      Math.min(...laid.map((l) => l.u[0])),
      Math.max(...laid.map((l) => l.u[1])),
    ] as const;
    const numbers = [...new Set(rows.map((row) => row.number))].sort((p, q) => p - q);
    const tall = rows.some((row) => row.tall);
    for (const pu of [us[0] - off, us[1] + off]) {
      push({ why: 'beside', rows: numbers, freeM: null, tall }, at(pu, vs[0]), at(pu, vs[1]));
    }
  }
  return lanes;
}

/** Whether a straight stretch stands clear all along. */
export const stretchClear = (
  a: GroundPoint,
  b: GroundPoint,
  roof: WalkRoof,
  site: Pick<WalkSite, 'rows' | 'things'>,
  room: LaneRoom,
) => samplesOf([a, b], ROUTE_STEP_M).every(clearNear(a, b, roof, site, room));

/**
 * The shortest clear way from `from` to `to` on a roof: straight where nothing stands between, else round
 * the corners of what does, each a little wider than the walkway needs. `null` where no way is clear.
 */
export function routeOf(
  from: GroundPoint,
  to: GroundPoint,
  roof: WalkRoof,
  site: Pick<WalkSite, 'rows' | 'things'>,
  room: LaneRoom,
): readonly GroundPoint[] | null {
  const ok = (at: GroundPoint) => clearAt(at, roof, site, room);
  if (stretchClear(from, to, roof, site, room)) return [from, to];
  const grow = room.halfM + room.clearM + STEP_M;
  const rings = [
    ...site.rows.filter((row) => row.on === roof.id).map((row) => row.ring),
    ...site.things.filter((thing) => thing.on === roof.id).map((thing) => thing.ring),
    ...roof.fragile,
  ];
  const corners = rings.flatMap((ring) => {
    const middle = ring.reduce(
      (sum, p) => ({
        east: sum.east + p.east / ring.length,
        north: sum.north + p.north / ring.length,
      }),
      { east: 0, north: 0 },
    );
    return ring.map((p) => {
      const out = unit(minus(p, middle));
      return {
        east: p.east + out.east * grow * Math.SQRT2,
        north: p.north + out.north * grow * Math.SQRT2,
      };
    });
  });
  const nodes = [from, to, ...corners.filter(ok)];
  // Dijkstra over the stretches that stand clear: few nodes, one roof.
  const far = nodes.map(() => Number.POSITIVE_INFINITY);
  const back = nodes.map(() => -1);
  const done = nodes.map(() => false);
  far[0] = 0;
  for (;;) {
    let next = -1;
    for (let i = 0; i < nodes.length; i++)
      if (!done[i] && (next === -1 || (far[i] as number) < (far[next] as number))) next = i;
    if (next === -1 || far[next] === Number.POSITIVE_INFINITY) return null;
    if (next === 1) break;
    done[next] = true;
    const here = nodes[next] as GroundPoint;
    nodes.forEach((there, i) => {
      if (done[i] || i === next) return;
      const by = (far[next] as number) + apart(here, there);
      if (by < (far[i] as number) && stretchClear(here, there, roof, site, room)) {
        far[i] = by;
        back[i] = next;
      }
    });
  }
  const way: GroundPoint[] = [];
  for (let i = 1; i !== -1; i = back[i] as number) way.unshift(nodes[i] as GroundPoint);
  return way;
}

/** The lane nearest a point, with where on it, and how far. */
export function nearestLane(
  lanes: readonly WalkLane[],
  at: GroundPoint,
): { readonly lane: WalkLane; readonly to: GroundPoint; readonly far: number } | null {
  let best: { lane: WalkLane; to: GroundPoint; far: number } | null = null;
  for (const lane of lanes) {
    const [a, b] = lane.line as [GroundPoint, GroundPoint];
    const way = unit(minus(b, a));
    const t = Math.min(apart(a, b), Math.max(0, dot(minus(at, a), way)));
    const to = { east: a.east + way.east * t, north: a.north + way.north * t };
    const far = apart(to, at);
    if (best === null || far < best.far) best = { lane, to, far };
  }
  return best;
}

/** How far two lanes run along one another, near enough to be one walkway; 0 where they do not. */
export function laneSharedM(a: WalkLane, b: WalkLane, halfM: number): number {
  const [a0, a1] = a.line as [GroundPoint, GroundPoint];
  const [b0, b1] = b.line as [GroundPoint, GroundPoint];
  const way = unit(minus(a1, a0));
  if (Math.abs(dot(way, unit(minus(b1, b0)))) < Math.cos((SAME_WAY_DEG * Math.PI) / 180)) return 0;
  const side = rightOf(way);
  const across = Math.abs(dot(minus(b0, a0), side));
  const along = [dot(minus(b0, a0), way), dot(minus(b1, a0), way)].sort((p, q) => p - q);
  const overlap = Math.min(apart(a0, a1), along[1] as number) - Math.max(0, along[0] as number);
  return across < 2 * halfM + OFF_ROW_M ? Math.max(0, overlap) : 0;
}

/** Two lanes along one another, near enough to be one walkway: the second adds nothing. */
export const sameLane = (a: WalkLane, b: WalkLane, halfM: number): boolean =>
  laneSharedM(a, b, halfM) > 0;
