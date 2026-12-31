import { MM_PER_M } from '../format/measurement';
import type { SteelFrame } from './steel';
import { barKindOf, barSizeKey, type SizeKey, type SteelMade, sizeAt } from './steel-maker';
import { STEEL_LEG_KINDS } from './steel-parts';

/**
 * The bars to cut: pieces to the millimetre, the saw's cut between them, the bar's ragged
 * end never used. Two plans are made and the one with fewer bars wins, the first on a tie: the longest
 * piece left opens a bar and the rest of it is filled as full as it can be (a knapsack on whole
 * millimetres), equal bars cut the same way; or each piece, longest first, goes into the bar it leaves
 * least room in. A leg is cut up to the next 10 mm: the slot at its rafter takes the rest up on site,
 * and a floor that falls gives few lengths, not one a leg. Past `KNAPSACK_MOST` lengths of one section
 * the knapsack is too slow for the lane and the second plan stands alone. Each piece's mark is its own
 * file's (`steel-piece-marks.ts`).
 */

/** The bar a frame buys and how it is cut: its length, the saw's cut, the ragged end that stays. */
export interface SteelStock {
  readonly barM: number;
  readonly sawMm: number;
  readonly restMm: number;
}

/** One way of cutting a bar, and how many bars are cut so. */
export interface SteelCutPattern {
  /** The pieces, longest first, in mm. */
  readonly cuts: readonly number[];
  readonly n: number;
  /** What is left of each bar after its cuts, in mm. */
  readonly leftMm: number;
}

/** The cut plan of one section on one stock. */
export interface SteelCutPlan {
  readonly size: SizeKey;
  readonly stock: SteelStock;
  readonly patterns: readonly SteelCutPattern[];
  /** Stock bars bought. */
  readonly bars: number;
  /**
   * Pieces longer than a bar gives (its length less the ragged end), in mm: never cut from a stock bar
   * and never in `bars` or `buyM`; each is bought as its own length, and the checker names it.
   */
  readonly over: readonly number[];
  /** The metres of the pieces cut from stock bars. */
  readonly usedM: number;
  readonly buyM: number;
}

/** A leg is cut up to the next this many mm: within the play of the slot at its rafter. */
const LEG_ROUND_MM = 10;
/** The most lengths of one section the knapsack plan is tried on. */
const KNAPSACK_MOST = 24;

/** How long a bar is cut, in mm: a leg up to the next 10 mm, every other piece to the mm. */
export function cutMmOf(made: SteelMade, i: number): number {
  const mm = (made.bars.long[i] as number) * MM_PER_M;
  const kind = barKindOf(made.bars.kind[i] as number);
  return kind !== null && STEEL_LEG_KINDS.includes(kind)
    ? Math.ceil(mm / LEG_ROUND_MM - 1e-6) * LEG_ROUND_MM
    : Math.round(mm);
}

/** Pieces of one length, and how many are left to cut. */
interface Length {
  readonly mm: number;
  n: number;
}

/** The fullest fill of `room` mm from what is left, each piece with the saw's cut: a bounded knapsack. */
function fill(
  left: readonly Length[],
  first: Length,
  room: number,
  saw: number,
): Map<Length, number> {
  const reach = new Int32Array(room + 1).fill(-1);
  const uses = new Int32Array(room + 1);
  reach[0] = -2;
  left.forEach((one, i) => {
    const have = one.n - (one === first ? 1 : 0);
    const w = one.mm + saw;
    if (have <= 0 || w > room) return;
    uses.fill(0);
    for (let c = w; c <= room; c++) {
      if (reach[c] === -1 && reach[c - w] !== -1 && (uses[c - w] as number) < have) {
        reach[c] = i;
        uses[c] = (uses[c - w] as number) + 1;
      }
    }
  });
  let c = room;
  while (c > 0 && reach[c] === -1) c--;
  const take = new Map<Length, number>([[first, 1]]);
  while (c > 0) {
    const one = left[reach[c] as number] as Length;
    take.set(one, (take.get(one) ?? 0) + 1);
    c -= one.mm + saw;
  }
  return take;
}

/** A cut plan's patterns, as cut from the bar `bar` mm long. */
function patternOf(cuts: readonly number[], n: number, bar: number, saw: number): SteelCutPattern {
  const sorted = [...cuts].sort((p, q) => q - p);
  const full = sorted.reduce((sum, mm) => sum + mm, 0) + (sorted.length - 1) * saw;
  return { cuts: sorted, n, leftMm: Math.max(0, bar - full) };
}

/** The longest piece left opens a bar, and the rest of it is filled as full as it can be; equal bars cut the same. */
function knapsackPlan(
  lengths: readonly Length[],
  cap: number,
  bar: number,
  saw: number,
): SteelCutPattern[] {
  const left = lengths.map((one) => ({ ...one }));
  const patterns: SteelCutPattern[] = [];
  for (;;) {
    const first = left.find((one) => one.n > 0);
    if (first === undefined) return patterns;
    const take = fill(left, first, Math.max(0, cap - first.mm - saw), saw);
    const times = Math.max(1, Math.min(...[...take].map(([one, n]) => Math.floor(one.n / n))));
    for (const [one, n] of take) one.n -= n * times;
    patterns.push(
      patternOf(
        [...take].flatMap(([one, n]) => Array<number>(n).fill(one.mm)),
        times,
        bar,
        saw,
      ),
    );
  }
}

/**
 * Each piece, longest first, into the bar it leaves least room in (best fit decreasing): where a bar's
 * fill would eat the short pieces the long ones need beside them, this keeps them for later.
 */
function bestFitPlan(
  lengths: readonly Length[],
  cap: number,
  bar: number,
  saw: number,
): SteelCutPattern[] {
  // Bars by the room they have left, the least first, so the best one is found by halving.
  const bars: { room: number; cuts: number[] }[] = [];
  const at = (room: number) => {
    let [lo, hi] = [0, bars.length];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((bars[mid] as { room: number }).room < room) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  for (const { mm, n } of lengths) {
    for (let k = 0; k < n; k++) {
      const i = at(mm + saw);
      const [one] = i < bars.length ? bars.splice(i, 1) : [{ room: cap, cuts: [] as number[] }];
      if (one === undefined) continue;
      one.room -= mm + saw;
      one.cuts.push(mm);
      bars.splice(at(one.room), 0, one);
    }
  }
  const same = new Map<string, { cuts: number[]; n: number }>();
  for (const one of bars) {
    const key = one.cuts.join('+');
    same.set(key, { cuts: one.cuts, n: (same.get(key)?.n ?? 0) + 1 });
  }
  return [...same.values()].map(({ cuts, n }) => patternOf(cuts, n, bar, saw));
}

const barsIn = (patterns: readonly SteelCutPattern[]) =>
  patterns.reduce((sum, one) => sum + one.n, 0);

/** Pieces in mm into bars of one stock, with the least left over: the better of the two ways, the knapsack's on a tie. */
export function cutPlanOf(
  piecesMm: readonly number[],
  stock: SteelStock,
  size: SizeKey,
): SteelCutPlan {
  const bar = Math.round(stock.barM * MM_PER_M);
  // The bar's own ragged end stays: the last cut never reaches it.
  const cap = bar + stock.sawMm - stock.restMm;
  const counts = new Map<number, number>();
  const over: number[] = [];
  let usedMm = 0;
  for (const mm of piecesMm) {
    if (mm + stock.sawMm > cap) over.push(mm);
    else {
      counts.set(mm, (counts.get(mm) ?? 0) + 1);
      usedMm += mm;
    }
  }
  const lengths: Length[] = [...counts].map(([mm, n]) => ({ mm, n })).sort((p, q) => q.mm - p.mm);
  const bestFit = bestFitPlan(lengths, cap, bar, stock.sawMm);
  const knapsack =
    lengths.length <= KNAPSACK_MOST ? knapsackPlan(lengths, cap, bar, stock.sawMm) : null;
  const patterns = knapsack === null || barsIn(bestFit) < barsIn(knapsack) ? bestFit : knapsack;
  const bars = barsIn(patterns);
  return { size, stock, patterns, bars, over, usedM: usedMm / MM_PER_M, buyM: bars * stock.barM };
}

/** A frame's stock. */
export const stockOf = (frame: SteelFrame): SteelStock => ({
  barM: frame.barM.metres,
  sawMm: frame.sawMm,
  restMm: frame.rules.sawRestMm,
});

/** The cut plans of every section, one for each stock its rows' frames buy it in. */
export function steelCutsOf(made: SteelMade, frames: readonly SteelFrame[]): SteelCutPlan[] {
  const groups = new Map<string, { size: SizeKey; stock: SteelStock; mm: number[] }>();
  for (const row of made.rows) {
    const frame = frames.find((one) => one.id === row.frame);
    if (frame === undefined) continue;
    const stock = stockOf(frame);
    for (let i = row.bars[0]; i < row.bars[1]; i++) {
      const size = barSizeKey(made.bars, i);
      if (sizeAt(made, size) === undefined) continue;
      const key = `${size}|${stock.barM}|${stock.sawMm}|${stock.restMm}`;
      const group = groups.get(key) ?? { size, stock, mm: [] };
      group.mm.push(cutMmOf(made, i));
      groups.set(key, group);
    }
  }
  return [...groups.values()].map((group) => cutPlanOf(group.mm, group.stock, group.size));
}
