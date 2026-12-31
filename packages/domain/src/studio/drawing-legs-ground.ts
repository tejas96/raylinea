import { MM_PER_M } from '../format/measurement';
import type { blocksUnder } from './steel-feet-blocks';
import type { MarkedLeg } from './steel-legs';
import {
  footAt,
  placesIn,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  spotFootKey,
  spotKindOf,
  type V3,
} from './steel-maker';

/** Where a tape for the height of a leg starts: the floor, or the soil that its block stands in. */

/** How high the ground is at a block: what it stands on, or the soil that it stands in. */
function blockGround({ spots, feet }: SteelMade, spot: number): number {
  const [, , under] = pointOf(spots.at, spot);
  const foot = footAt({ feet }, spotFootKey(spots, spot));
  return foot?.kind === 'raised'
    ? under + (foot.sizeMm[2] - (foot.aboveSoilMm ?? 0)) / MM_PER_M
    : under;
}

/** The mats of a table: the posts of a weights frame stand a little over the floor that these lie on. */
const matsOf = ({ spots }: SteelMade, row: SteelRowMade): readonly V3[] =>
  placesIn(row.spots)
    .filter((i) => spotKindOf(spots.kind[i] as number) === 'mat')
    .map((i) => pointOf(spots.at, i));

/** How high the ground of each leg of a table is. */
export function legGroundOf(
  made: SteelMade,
  row: SteelRowMade,
  under: ReturnType<typeof blocksUnder>,
): (leg: Pick<MarkedLeg, 'bar' | 'base' | 'floor'>) => number {
  const mats = matsOf(made, row);
  const matNear = ([east, north]: V3) =>
    mats.reduce<readonly [far: number, up: number] | null>((best, [e, n, up]) => {
      const far = Math.hypot(e - east, n - north);
      return best === null || far < best[0] ? [far, up] : best;
    }, null)?.[1];
  return ({ bar, base, floor }) => {
    const block = under.get(bar);
    return block === undefined ? (matNear(base) ?? floor[2]) : blockGround(made, block.spot);
  };
}
