import {
  type GroundPoint,
  type LegEnd,
  LINE_GAP_LEAST_M,
  type SteelPick,
  type SteelRowLines,
  tentSideOf,
} from '@raylinea/domain';
import {
  barCodeOf,
  dot3,
  flat3,
  KEEP_IN_M,
  legEndCode,
  legEndOf,
  length3,
  minus3,
  plus3,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  times3,
  unit3,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { frontOf, legsOf, type MarkedLeg } from './steel-legs-of';
import type { SteelLegPull } from './steel-legs-view';
import { steelPartAt } from './steel-pick';

/**
 * Where the lines of a table stand on the ground: the way along its
 * row and up its tilt, read off the legs the maker made, so a finger's place on the floor gives a place
 * along the row, and a picked leg how far it may go.
 */

const LEG = barCodeOf('leg');
const RAFTER = barCodeOf('rafter');
/** The bars that run along a table and carry no line of their own. */
const ALONG = new Set([barCodeOf('purlin'), barCodeOf('long')]);
const FRONT = legEndCode('front');
const BACK = legEndCode('back');
/** Two bars of one run overlap or stand this near; farther apart, a hole parts two runs. */
const RUN_GAP_M = 0.05;
/** With no rafter to read, a foot slides at most this far either way. */
const SLIDE_FREE_M = 0.3;

/** A table on the ground: its lines, the way along and up its tilt, its runs. */
export interface TableAxis {
  readonly table: number;
  readonly laid: SteelRowLines;
  /** The point of line place 0 on the floor of its front legs. */
  readonly origin: V3;
  /** Along the row, level; up its tilt; and how far a metre up the tilt goes over the floor. */
  readonly along: V3;
  readonly up: V3;
  readonly flat: number;
  /** The way up each side's tilt: a tent's side 1 runs up its own slope; `ups[0]` is `up`. */
  readonly ups: readonly V3[];
  /** How deep the table stands across, front to back, over the floor. */
  readonly deep: number;
  /** Each run's two ends along the row, as its bars reach. */
  readonly runs: readonly (readonly [number, number])[];
  readonly legs: readonly MarkedLeg[];
}

/** How far a metre up a tilt goes over the floor. */
const flatOf = (up: V3): number => length3([up[0], up[1], 0]) || 1;

/** A point's place along the row. */
export const alongOf = (axis: TableAxis, at: V3): number =>
  dot3(minus3(at, axis.origin), axis.along);

/** The bars of a table that run along it, as runs: one for each stretch with no hole. */
function runsOf(made: SteelMade, row: SteelRowMade, place: (at: V3) => number) {
  const spans: [number, number][] = [];
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (!ALONG.has(made.bars.kind[i] as number)) continue;
    const [a, b] = [place(pointOf(made.bars.from, i)), place(pointOf(made.bars.to, i))];
    spans.push([Math.min(a, b), Math.max(a, b)]);
  }
  spans.sort((p, q) => p[0] - q[0]);
  const runs: [number, number][] = [];
  for (const [from, to] of spans) {
    const last = runs.at(-1);
    if (last !== undefined && from <= last[1] + RUN_GAP_M) last[1] = Math.max(last[1], to);
    else runs.push([from, to]);
  }
  return runs;
}

/** The way a table's long bars run, the way its lines count; `null` with none. */
function barsWayOf(made: SteelMade, row: SteelRowMade): V3 | null {
  for (let i = row.bars[0]; i < row.bars[1]; i++)
    if (ALONG.has(made.bars.kind[i] as number) && made.bars.tentSide[i] === 0)
      return flat3(minus3(pointOf(made.bars.to, i), pointOf(made.bars.from, i)));
  return null;
}

/**
 * The way up one side's tilt: from a line's front leg's top to its back leg's; else along its rafter;
 * `null` for a side with neither.
 */
function sideUpOf(
  made: SteelMade,
  row: SteelRowMade,
  legs: readonly MarkedLeg[],
  side: number,
): V3 | null {
  for (const front of legs) {
    if (front.end !== FRONT || front.side !== side) continue;
    const back = legs.find(
      (leg) => leg.line === front.line && leg.end === BACK && leg.side === side,
    );
    if (back !== undefined) return unit3(minus3(back.top, front.top));
  }
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (made.bars.kind[i] === RAFTER && made.bars.tentSide[i] === side)
      return unit3(minus3(pointOf(made.bars.to, i), pointOf(made.bars.from, i)));
  }
  return null;
}

/** A table's lines and the way they stand on the ground; `null` for a table with no legs on lines. */
export function tableAxisOf(made: SteelMade, table: number): TableAxis | null {
  const row = made.rows[table];
  const lead = row?.rows[0];
  if (row === undefined || lead === undefined || row.lines.length === 0) return null;
  const legs = legsOf(made, row);
  const front = frontOf(legs);
  const first = front[0];
  const last = front.at(-1);
  if (first === undefined || last === undefined) return null;
  const firstAt = row.lines[first.line] ?? 0;
  const lastAt = row.lines[last.line] ?? firstAt;
  const run = flat3(minus3(last.base, first.base));
  // A table of one line has no two legs to read the way along off: its long bars tell it.
  const along: V3 =
    lastAt - firstAt > 1e-3 && length3(run) > 0 ? run : (barsWayOf(made, row) ?? [1, 0, 0]);
  const up = sideUpOf(made, row, legs, 0) ?? flat3([-along[1], along[0], 0]);
  const ups = [
    up,
    ...(legs.some((leg) => leg.side === 1) ? [sideUpOf(made, row, legs, 1) ?? up] : []),
  ];
  const origin = minus3(first.base, times3(along, firstAt));
  const across = flat3(up);
  const deep = Math.max(0, ...legs.map((leg) => dot3(minus3(leg.base, origin), across)));
  const axis = {
    table,
    laid: { row: lead, lines: row.lines, ids: row.ids, stubbed: row.stubbed },
    origin,
    along,
    up,
    flat: flatOf(up),
    ups,
    deep,
    runs: [] as (readonly [number, number])[],
    legs,
  };
  const runs = runsOf(made, row, (at) => alongOf(axis, at));
  const ends = [row.lines[0] ?? 0, row.lines.at(-1) ?? 0] as const;
  return { ...axis, runs: runs.length > 0 ? runs : [[ends[0] - KEEP_IN_M, ends[1] + KEEP_IN_M]] };
}

/** The run a place along the row stands in, by its two ends; `null` in a hole or past the row. */
export const runAt = (axis: TableAxis, at: number) =>
  axis.runs.find(([from, to]) => at >= from - 1e-6 && at <= to + 1e-6) ?? null;

/** The lines of a run, by their place along the row. */
export const linesIn = (axis: TableAxis, run: readonly [number, number]): number[] =>
  axis.laid.lines.filter((at) => at >= run[0] - 1e-6 && at <= run[1] + 1e-6);

/** The leg a pick names; `null` for any other part, or a leg the steel holds no more. */
export function pickedLeg(made: SteelMade, pick: SteelPick) {
  if (pick.part !== 'bar' || pick.kind !== LEG || pick.line === null || pick.end === null)
    return null;
  const bar = steelPartAt(made, pick);
  if (bar === null) return null;
  const side = tentSideOf(made.bars.tentSide[bar]);
  return { bar, line: pick.line, end: pick.end, mid: pick.mid, side };
}

/**
 * How far a line's rafter on one side reaches, as `place` measures a point: from the lowest to the
 * highest end of its pieces (a rafter longer than a bar is cut into several); `null` with none.
 */
export function rafterReach(
  made: SteelMade,
  table: number,
  at: { readonly line: number; readonly side: number },
  place: (point: V3) => number,
): readonly [number, number] | null {
  const row = made.rows[table];
  let reach: [number, number] | null = null;
  for (let i = row?.bars[0] ?? 0; i < (row?.bars[1] ?? 0); i++) {
    const mine = made.bars.line[i] === at.line && made.bars.tentSide[i] === at.side;
    if (made.bars.kind[i] !== RAFTER || !mine) continue;
    for (const end of [place(pointOf(made.bars.from, i)), place(pointOf(made.bars.to, i))])
      reach = reach === null ? [end, end] : [Math.min(reach[0], end), Math.max(reach[1], end)];
  }
  return reach;
}

/**
 * How far a foot may slide along its own side's rafter (`up`, that side's way up it): inside it, and
 * short of the other feet of its line on that side.
 */
function slideRange(
  made: SteelMade,
  axis: TableAxis,
  leg: { readonly line: number; readonly end: LegEnd; readonly side: number },
  top: V3,
  up: V3,
) {
  const { line, side } = leg;
  const reach = rafterReach(made, axis.table, leg, (point) => dot3(point, up));
  if (reach === null) return { min: -SLIDE_FREE_M, max: SLIDE_FREE_M };
  const s = dot3(top, up) - reach[0];
  const long = reach[1] - reach[0];
  let [min, max] = [KEEP_IN_M - s, long - KEEP_IN_M - s];
  const own = legEndCode(leg.end);
  for (const other of axis.legs) {
    if (other.line !== line || other.side !== side || other.end === own) continue;
    const apart = dot3(minus3(other.top, top), up);
    if (apart > 0) max = Math.min(max, apart - LINE_GAP_LEAST_M);
    else min = Math.max(min, apart + LINE_GAP_LEAST_M);
  }
  return { min: Math.min(0, min), max: Math.max(0, max) };
}

/** The bars of a line, a tent's two sides both: a line pulled along the row moves them all. */
function lineBarsOf(made: SteelMade, table: number, line: number): number[] {
  const row = made.rows[table];
  const out: number[] = [];
  for (let i = row?.bars[0] ?? 0; i < (row?.bars[1] ?? 0); i++)
    if (made.bars.line[i] === line) out.push(i);
  return out;
}

/** What a pull of a picked leg reads: the ways it may go, how far, and the spacing it is told against. */
export function legPullOf(
  made: SteelMade,
  axis: TableAxis,
  pick: SteelPick,
  rules: { readonly spanM: number; readonly sagRodM: number },
): SteelLegPull | null {
  const leg = pickedLeg(made, pick);
  const at = leg === null ? undefined : axis.laid.lines[leg.line];
  if (leg === null || at === undefined || legEndOf(legEndCode(leg.end, leg.mid)) === null)
    return null;
  const run = runAt(axis, at) ?? [at, at];
  const own = linesIn(axis, run);
  const index = own.indexOf(at);
  const prev = own[index - 1] ?? null;
  const next = own[index + 1] ?? null;
  const top = pointOf(made.bars.to, leg.bar);
  const base = pointOf(made.bars.from, leg.bar);
  // A tent's side 1 slides up its own slope: the hand's slide is up the tilt, on either side.
  const up = axis.ups[leg.side] ?? axis.up;
  const slide = slideRange(made, axis, leg, top, up);
  const low = Math.max(run[0] + KEEP_IN_M, (prev ?? -Infinity) + LINE_GAP_LEAST_M);
  const high = Math.min(run[1] - KEEP_IN_M, (next ?? Infinity) - LINE_GAP_LEAST_M);
  return {
    ...{ table: axis.table, line: leg.line, end: leg.end, mid: leg.mid, side: leg.side },
    along: axis.along,
    up,
    flat: flatOf(up),
    base,
    top,
    lineBars: lineBarsOf(made, axis.table, leg.line),
    legBar: leg.bar,
    ...{ at, prev, next },
    alongMin: Math.min(0, low - at),
    alongMax: Math.max(0, high - at),
    slideMin: leg.end === 'top' ? 0 : slide.min,
    slideMax: leg.end === 'top' ? 0 : slide.max,
    ...rules,
  };
}

/** How far a finger moved over the floor goes along the row, and up the tilt of a foot's rafter. */
export function pullOf(pull: SteelLegPull, from: GroundPoint, to: GroundPoint) {
  const move: V3 = [to.east - from.east, to.north - from.north, 0];
  const over = flat3([pull.up[0], pull.up[1], 0]);
  return { along: dot3(move, pull.along), slide: dot3(move, over) / pull.flat };
}

/** Where a place along the row stands on the floor of a table, beside a line of its legs. */
export const placeOnAxis = (axis: TableAxis, at: number): V3 =>
  plus3(axis.origin, times3(axis.along, at));
