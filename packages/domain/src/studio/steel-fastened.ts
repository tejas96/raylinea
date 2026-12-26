import type { SteelFastened } from './steel-build';
import { tally } from './steel-list-feet';
import {
  barCodeOf,
  LYING_RAILS,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotCodeOf,
  spotKindOf,
} from './steel-maker';

/**
 * The bar each cleat, joint plate and inner sleeve holds. On legs they hold the purlins; on a sloped roof
 * a cleat ties a rail to the lower rail it crosses, and a joint plate stands where two pieces of its own
 * rail meet. So how it is built puts each up with its bar, and names its bolts by it.
 */

/** The small parts that fasten bars. */
export const FASTENING_SPOTS = [
  'cleat',
  'splice',
  'sleeve',
] as const satisfies readonly SteelSpotKind[];
const FASTENS: ReadonlySet<number> = new Set(FASTENING_SPOTS.map(spotCodeOf));
const CLEAT = spotCodeOf('cleat');
const UNDER = barCodeOf('under_rail');

const placeAt = (list: Float32Array, i: number) =>
  `${list[i * 3]}|${list[i * 3 + 1]}|${list[i * 3 + 2]}`;

/** What each small part of a table fastens, by its place in `made.spots`; `null` for one that fastens no bar. */
export function fastenedOf(
  made: SteelMade,
  row: SteelRowMade,
): (spot: number) => SteelFastened | null {
  let rails = false;
  const lower = new Set<string>();
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    const kind = made.bars.kind[i] as number;
    if (LYING_RAILS.has(kind)) rails = true;
    if (kind === UNDER) lower.add(placeAt(made.bars.from, i));
  }
  return (spot) => {
    const kind = made.spots.kind[spot] as number;
    if (!FASTENS.has(kind)) return null;
    if (!rails) return 'purlin';
    // A lower rail's piece starts at the very point its joint plate stands.
    const joins = kind !== CLEAT && lower.has(placeAt(made.spots.at, spot));
    return joins ? 'under_rail' : 'roof_rail';
  };
}

/** Each table's small parts by their kind, their key and the bar they fasten. */
export function spotsListed(made: SteelMade) {
  const spots = tally<{
    readonly kind: SteelSpotKind;
    readonly key: number;
    readonly holds: SteelFastened | null;
  }>();
  for (const row of made.rows) {
    const holdsOf = fastenedOf(made, row);
    for (let i = row.spots[0]; i < row.spots[1]; i++) {
      const kind = spotKindOf(made.spots.kind[i] as number);
      if (kind === null) continue;
      const [key, holds] = [made.spots.key[i] as number, holdsOf(i)];
      spots.add(`${kind}|${key}|${holds}`, { kind, key, holds });
    }
  }
  return spots.list();
}
