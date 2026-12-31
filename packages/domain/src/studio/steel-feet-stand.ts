import type { TentSide } from './steel';
import { handOnSide, tentSideOf } from './steel-hand-side';
import { onOneTop } from './steel-leg-places';
import {
  barKindOf,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotKindOf,
} from './steel-maker';
import { handBeams } from './steel-maker-hand';
import type { SteelRowAsk } from './steel-maker-input';
import { liesAlone } from './steel-maker-near';
import { STEEL_LEG_KINDS } from './steel-parts';

/**
 * What a table stands on, as the weight on its feet reads it: its lines of supports —
 * legs up the table, or a table lying on its roof on its roof's own feet in lines along the rails they
 * hold — each support with the load it takes.
 */

/** A foot: a leg or a short rail by its place in `made.bars`, or a foot on the roof in `made.spots`. */
export type SteelFootAt =
  | { readonly bar: number; readonly spot: null }
  | { readonly bar: null; readonly spot: number };

/** The small parts a table lying on its roof stands on. */
const ROOF_FEET: ReadonlySet<SteelSpotKind> = new Set([
  'hook',
  'roof_foot',
  'hanger',
  'flashing',
  'seam_clamp',
  'bracket',
]);
/** Feet this near each other along a way stand on one rail, m. */
const ONE_RAIL_M = 0.1;

/** A leg, or where a hand's beam stands in for one: it hands its load on to the beam's two legs. */
export interface Support {
  readonly t: number;
  kg: number;
  readonly onto?: readonly [Support, Support, number];
}

/** A leg line with its supports up the table, the least `t` first, and where it stands along the row. */
export interface Line {
  readonly x: number;
  readonly supports: Support[];
}

/** A table's place of a world point, seen from side 0: `x` along the row, `t` up it, flat. */
export type Place = (e: number, n: number, z: number) => { readonly x: number; readonly t: number };

/** A point of a list of points, as a table's place. */
export const placeOf = (list: Float32Array, i: number, place: Place) =>
  place(list[3 * i] as number, list[3 * i + 1] as number, list[3 * i + 2] as number);

/** A foot as the lines read it: where it is, and the load it takes. */
export interface Stood {
  readonly at: SteelFootAt;
  readonly leg: Support;
}

/** What a table stands on: its lines, its feet, and its places as the lines read them. */
export interface Stand {
  readonly place: Place;
  readonly lines: readonly Line[];
  readonly feet: readonly Stood[];
}

/** The runs of feet along a way: a foot within `ONE_RAIL_M` of the one before stands in its run. */
function runsOf<Foot>(feet: readonly Foot[], key: (foot: Foot) => number): Foot[][] {
  const sorted = [...feet].sort((a, b) => key(a) - key(b));
  const runs: Foot[][] = [];
  let last = Number.NEGATIVE_INFINITY;
  for (const foot of sorted) {
    if (key(foot) - last > ONE_RAIL_M || runs.length === 0) runs.push([]);
    runs.at(-1)?.push(foot);
    last = key(foot);
  }
  return runs;
}

/**
 * A table lying on its roof: its roof's own feet — with none, the middle of each short rail — in
 * lines along the rails they hold. Rails along the row make lines up the table, so the places are read
 * with their ways turned: the lines' `x` is up the table, their feet's `t` along it.
 */
function roofStand(made: SteelMade, row: SteelRowMade, place: Place): Stand | null {
  const found: { at: SteelFootAt; x: number; t: number }[] = [];
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = spotKindOf(made.spots.kind[i] as number);
    if (kind !== null && ROOF_FEET.has(kind))
      found.push({ at: { bar: null, spot: i }, ...placeOf(made.spots.at, i, place) });
  }
  if (found.length === 0) {
    for (let i = row.bars[0]; i < row.bars[1]; i++) {
      if (barKindOf(made.bars.kind[i] as number) !== 'short_rail') continue;
      const [a, b] = [placeOf(made.bars.from, i, place), placeOf(made.bars.to, i, place)];
      found.push({ at: { bar: i, spot: null }, x: (a.x + b.x) / 2, t: (a.t + b.t) / 2 });
    }
  }
  if (found.length === 0) return null;
  const along = runsOf(found, (foot) => foot.t);
  const turned = along.length <= runsOf(found, (foot) => foot.x).length;
  const runs = turned ? along : runsOf(found, (foot) => foot.x);
  const feet: Stood[] = [];
  const lines = runs.map((run) => {
    const supports = run.map((foot) => {
      const leg = { t: turned ? foot.x : foot.t, kg: 0 };
      feet.push({ at: foot.at, leg });
      return leg;
    });
    const x = run.reduce((sum, foot) => sum + (turned ? foot.t : foot.x), 0) / run.length;
    return { x, supports: supports.sort((p, q) => p.t - q.t) };
  });
  const read: Place = turned
    ? (e, n, z) => {
        const { x, t } = place(e, n, z);
        return { x: t, t: x };
      }
    : place;
  return { place: read, lines: lines.sort((p, q) => p.x - q.x), feet };
}

/** A leg on its line: its bar, its end, its side of a tent. */
interface LegOn {
  readonly bar: number;
  readonly end: number;
  readonly side: TentSide;
  readonly x: number;
  readonly leg: Support;
}

/** The hand's beams of a table, each with the side of it it lies on. */
const beamsOf = (ask: SteelRowAsk, row: SteelRowMade) =>
  ask.sides.flatMap(({ bands }, k) => {
    const side = tentSideOf(k);
    const hand = ask.hand && handOnSide(ask.hand, side);
    return handBeams(hand, row.ids, onOneTop(ask.form, liesAlone(bands))).map((beam) => ({
      ...beam,
      side,
    }));
  });

/** The legs of a table, by their line. */
function legsOf(made: SteelMade, row: SteelRowMade, place: Place) {
  const legs = new Map<number, LegOn[]>();
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    const kind = barKindOf(made.bars.kind[i] as number);
    if (kind === null || !STEEL_LEG_KINDS.includes(kind)) continue;
    const { x, t } = placeOf(made.bars.from, i, place);
    const line = made.bars.line[i] as number;
    const side = tentSideOf(made.bars.tentSide[i]);
    const own = { bar: i, end: made.bars.end[i] as number, side, x, leg: { t, kg: 0 } };
    legs.set(line, [...(legs.get(line) ?? []), own]);
  }
  return legs;
}

/** The lines of a table: its legs, and the supports a hand's beams stand in for. */
function linesOf(made: SteelMade, ask: SteelRowAsk, row: SteelRowMade, place: Place) {
  const legs = legsOf(made, row, place);
  const lines = new Map<number, Line>();
  for (const [line, list] of legs) {
    const x = list.reduce((sum, one) => sum + one.x, 0) / list.length;
    lines.set(line, { x, supports: list.map((one) => one.leg) });
  }
  // A beam from line `from` to line `to` carries the end of each line between: its share goes to the
  // leg at each of the beam's ends on its own side of the table, by how near each stands.
  for (const beam of beamsOf(ask, row)) {
    const end = (line: number) =>
      legs.get(line)?.find((one) => one.end === beam.end && one.side === beam.side);
    const [a, b] = [end(beam.from), end(beam.to)];
    const [xFrom, xTo] = [row.lines[beam.from], row.lines[beam.to]];
    if (xFrom === undefined || xTo === undefined || a === undefined || b === undefined) continue;
    for (let i = beam.from + 1; i < beam.to; i++) {
      const x = row.lines[i] ?? xFrom;
      const own = lines.get(i) ?? { x, supports: [] };
      const onB = xTo > xFrom ? (x - xFrom) / (xTo - xFrom) : 0.5;
      own.supports.push({ t: (a.leg.t + b.leg.t) / 2, kg: 0, onto: [a.leg, b.leg, onB] });
      lines.set(i, own);
    }
  }
  const ordered = [...lines.values()].filter((line) => line.supports.length > 0);
  for (const line of ordered) line.supports.sort((p, q) => p.t - q.t);
  return {
    lines: ordered.sort((p, q) => p.x - q.x),
    legs: [...legs.values()].flat(),
  };
}

/** What a table stands on: its legs, else its roof's own feet; `null` for a table on neither. */
export function standOf(
  made: SteelMade,
  ask: SteelRowAsk,
  row: SteelRowMade,
  place: Place,
): Stand | null {
  const { lines, legs } = linesOf(made, ask, row, place);
  if (legs.length === 0) return roofStand(made, row, place);
  const feet = legs.map((one) => ({ at: { bar: one.bar, spot: null }, leg: one.leg }) as const);
  return { place, lines, feet };
}
