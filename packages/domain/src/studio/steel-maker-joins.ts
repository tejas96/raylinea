import { RULE_STARTS } from './steel-maker-hand';

/** A cleat is this much of its angle; a joint plate this much of the section it joins. */
export const CLEAT_M = 0.08;
export const JOIN_PLATE_M = 0.25;

/**
 * Where a long bar is cut and joined: each piece as long as a stock bar gives, joined a
 * fifth of a bay from a leg where it can be — off the end that hangs, off the middle of a span, clear
 * of what is bolted on the bar — and two bars' joins kept out of one bay where that costs at most one
 * piece more. Where no such place is in reach (a short piece people carry up, over long bays) the bar
 * joins where its piece ends.
 */

/** A bar joins this share of a bay from a leg. */
const JOIN_SHARE = 0.2;
/** A joint plate keeps this far from anything bolted on the bar; it steps 5 cm at a time, up to 20 cm, to clear it. */
const PLATE_CLEAR_M = 0.16;
const PLATE_STEPS = [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15, 0.2, -0.2];

/** A bar is never cut nearer than this to the middle of a gap between panels: a clamp's bolt stands there. */
const GAP_CLEAR_M = 0.05;

/** A place a bar may join, and the bay it stands in. */
interface JoinSpot {
  readonly q: number;
  readonly bay: number;
}

/**
 * A joint plate clear of anything bolted on the bar, and its cut clear of the clamps in the panels' gaps, where it
 * can be; where it cannot, as far from what is bolted there as it can stand.
 */
function clearOf(q: number, bolted: readonly number[], gaps: readonly number[]): number {
  const nearest = (at: number, places: readonly number[]) =>
    Math.min(...places.map((x) => Math.abs(x - at)));
  const places = PLATE_STEPS.map((step) => ({ at: q + step, off: nearest(q + step, bolted) }));
  const free = places.filter(({ off }) => off >= PLATE_CLEAR_M);
  const best = free[0] ?? places.reduce((far, one) => (one.off > far.off ? one : far));
  return (free.find(({ at }) => nearest(at, gaps) >= GAP_CLEAR_M) ?? best).at;
}

/** The lines a purlin is bolted at, with the knees on both sides of each. */
export const withKnees = (lines: readonly number[], kneeM: number): number[] =>
  lines.flatMap((x) => [x - kneeM, x, x + kneeM]);

/** Where a bar may join: a fifth of each bay from both its legs. `gaps`: the middles of the panels' gaps over it. */
export function joinSpots(
  lines: readonly number[],
  bolted: readonly number[],
  gaps: readonly number[] = [],
): JoinSpot[] {
  const spots: JoinSpot[] = [];
  const push = (q: number, bay: number) => spots.push({ q: clearOf(q, bolted, gaps), bay });
  lines.forEach((x, i) => {
    const next = lines[i + 1];
    const prev = lines[i - 1];
    if (next !== undefined) push(x + (next - x) * JOIN_SHARE, i);
    if (prev !== undefined) push(x - (x - prev) * JOIN_SHARE, i - 1);
  });
  return spots;
}

interface Walked {
  readonly cuts: readonly number[];
  readonly bays: readonly number[];
}

/** How a bar is cut: the longest piece, the shortest, and the bays to keep a join out of. */
interface Cutting {
  readonly barM: number;
  readonly least: number;
  readonly avoid: readonly number[];
}

/** The farthest place within reach a bar may join at, a bay of `avoid` only where no other bay is left. */
function farthest(spots: readonly JoinSpot[], at: number, to: number, how: Cutting) {
  const far = at + how.barM;
  let best: JoinSpot | null = null;
  let kept: JoinSpot | null = null;
  for (const spot of spots) {
    if (spot.q <= at + how.least || spot.q > far || to - spot.q < how.least) continue;
    if (best === null || spot.q > best.q) best = spot;
    if (!how.avoid.includes(spot.bay) && (kept === null || spot.q > kept.q)) kept = spot;
  }
  return kept ?? best;
}

/**
 * A bar from `from` to `to` cut where it joins: each piece as long as a bar gives, a fifth of a bay from
 * a leg, keeping off the bays in `avoid` where another bay is in reach. A bar that gives no more than
 * the shortest piece is not cut at all: the checker names the piece longer than a bar.
 */
function walk(from: number, to: number, spots: readonly JoinSpot[], how: Cutting): Walked {
  const cuts = [from];
  const bays: number[] = [];
  let at = from;
  while (how.barM > how.least && to - at > how.barM + 1e-6) {
    const best = farthest(spots, at, to, how);
    // No place a fifth from a leg: a join where the piece ends, never leaving a piece too short.
    const next = best?.q ?? Math.min(at + how.barM, to - how.least);
    if (next <= at + 1e-6) break;
    at = next;
    cuts.push(at);
    if (best !== null) bays.push(best.bay);
  }
  return { cuts: [...cuts, to], bays };
}

/** How many of a bar's joins stand in a bay an earlier bar joined in. */
const shared = (got: Walked, used: readonly number[]) =>
  got.bays.filter((bay) => used.includes(bay)).length;

/** A hand's joins of a bar that it may take: at least the shortest piece from either end. */
export const joinsKept = (from: number, to: number, forced: readonly number[], least: number) =>
  forced.filter((x) => x > from + least && x < to - least);

/**
 * Where one bar is cut: at a hand's joins where it names them, else a fifth from a leg, off the bays an
 * earlier bar joined in where it can be, when that costs at most one piece more.
 */
export function barCuts(
  from: number,
  to: number,
  spots: readonly JoinSpot[],
  barM: number,
  used: number[],
  forced: readonly number[] = [],
  least: number = RULE_STARTS.pieceLeastM,
): readonly number[] {
  const own = joinsKept(from, to, forced, least);
  const plain = { barM, least, avoid: [] };
  if (own.length > 0) {
    const ends = [from, ...own.sort((p, q) => p - q), to];
    return ends.flatMap((x, i) => {
      const next = ends[i + 1];
      return next === undefined ? [x] : walk(x, next, spots, plain).cuts.slice(0, -1);
    });
  }
  const free = walk(from, to, spots, plain);
  const apart = used.length > 0 ? walk(from, to, spots, { ...plain, avoid: used }) : free;
  const better =
    apart.cuts.length <= free.cuts.length + 1 && shared(apart, used) < shared(free, used);
  const got = better ? apart : free;
  used.push(...got.bays);
  return got.cuts;
}
