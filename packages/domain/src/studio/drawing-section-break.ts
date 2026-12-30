import type { Across, ViewPlace } from './drawing-view';

/** A tall house, drawn shorter than it is: a piece of its wall where nothing stands is left out. */

/** A stretch of height that is left out. */
export interface HouseBreak {
  readonly fromM: number;
  readonly toM: number;
}

/** So much of a bare wall stays: under the roof for its lengths, and under the break. */
const OVER_M = 2;
const UNDER_M = 1;
/** Less than this is not worth a break. */
const LEAST_M = 1;

/**
 * Each piece of wall that can be left out: between two heights with nothing between them, and not through anything
 * that must keep its shape, such as a slope, a leg or a mast.
 */
export function breaksIn(
  heights: readonly number[],
  whole: readonly (readonly [fromM: number, toM: number])[],
): readonly HouseBreak[] {
  const sorted = [...heights].sort((a, b) => a - b);
  return sorted.slice(1).flatMap((over, i) => {
    const under = sorted[i] as number;
    const [fromM, toM] = [under + UNDER_M, over - OVER_M];
    const cuts = whole.some(([low, high]) => low < toM && high > fromM);
    return cuts || toM - fromM < LEAST_M ? [] : [{ fromM, toM }];
  });
}

/** How high a height stands in a house that is broken there. */
export const upBroken =
  (breaks: readonly HouseBreak[]) =>
  (upM: number): number =>
    breaks.reduce((up, { fromM, toM }) => up - Math.max(0, Math.min(upM, toM) - fromM), upM);

/** Where a section stands on the paper; a place of the ground has none there. */
export type SectionPlace = Pick<ViewPlace, 'scale' | 'k' | 'spot' | 'view'>;

/** The same place on the paper, with the pieces left out. */
export function placeBroken(
  { scale, k, spot, view }: ViewPlace,
  breaks: readonly HouseBreak[],
): SectionPlace {
  const up = upBroken(breaks);
  return { scale, k, view, spot: (at: Across) => spot({ right: at.right, up: up(at.up) }) };
}
