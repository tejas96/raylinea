import type { P2 } from './steel-maker-input';

/**
 * The two diagonals of a table's legs on the leg plan, to square it: the longest, and
 * the one across it.
 */

/** A leg of a table on the leg plan: along the first wall and square in from it, from its corner. */
export interface SteelCornerLeg {
  readonly bar: number;
  readonly along: number;
  readonly in: number;
  /** Its number on its table's leg plan, from 1. */
  readonly n: number;
  /** Past the wall's end: measured on from leg `n`, `more` metres along. */
  readonly from?: { readonly n: number; readonly more: number };
  /** How far its floor stands under the start block's, mm. */
  readonly dropMm: number;
}

/** The longest diagonal by its legs' numbers, and its metres; the other diagonal by its legs. */
export interface CornerSquare {
  readonly a: number;
  readonly b: number;
  readonly m: number;
}
export interface CornerCross {
  readonly a: number;
  readonly b: number;
}

const SAME_PLACE_M = 0.06;
/** Two legs a diagonal apart stand at least this far apart in from the wall. */
const DIAGONAL_LEAST_M = 0.2;

/** The longest diagonal of a table's legs: two legs at least `DIAGONAL_LEAST_M` apart in from the wall. */
function longest(
  legs: readonly SteelCornerLeg[],
  ats: ReadonlyMap<number, P2>,
): CornerSquare | null {
  let square: CornerSquare | null = null;
  for (const x of legs) {
    const p = ats.get(x.bar);
    if (p === undefined) continue;
    for (const y of legs) {
      const q = ats.get(y.bar);
      if (q === undefined || x.in >= y.in - DIAGONAL_LEAST_M) continue;
      const m = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (square === null || m > square.m - 0.001) square = { a: x.n, b: y.n, m };
    }
  }
  return square;
}

/** The two diagonals of a table's legs: the longest, and the one across it. */
export function diagonals(legs: readonly SteelCornerLeg[], ats: ReadonlyMap<number, P2>) {
  const square = longest(legs, ats);
  if (square === null) return { square, cross: null };
  const [x, y] = [legs.find((leg) => leg.n === square.a), legs.find((leg) => leg.n === square.b)];
  const near = (along: number, inn: number) =>
    legs.find(
      (leg) => Math.abs(leg.along - along) < SAME_PLACE_M && Math.abs(leg.in - inn) < SAME_PLACE_M,
    );
  const [x2, y2] = x && y ? [near(x.along, y.in), near(y.along, x.in)] : [undefined, undefined];
  return { square, cross: x2 && y2 ? { a: x2.n, b: y2.n } : null };
}
