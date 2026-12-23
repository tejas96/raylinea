import type { SteelList } from '@raylinea/domain/studio-kernel';

/**
 * What goes on the joints' bolts as it is bought, written once for Parts and How it is
 * built: a square plate washer by its sides and the bolt it takes, a crush sleeve by its tube and length.
 * Sizes in mm and a bolt's name are never translated.
 */

const BY = ' × ';

/** A square plate washer: its side, side and thickness, and the bolt it takes. */
export const washerSize = (one: SteelList['washers'][number]) =>
  `${[one.mm[0], one.mm[0], one.mm[1]].join(BY)}, M${one.d}`;

/** A crush sleeve: a tube by its outside and wall, cut to its length, round its bolt. */
export const sleeveSize = (one: SteelList['sleeves'][number]) =>
  `Ø${one.outMm}${BY}${(one.outMm - one.boreMm) / 2}, ${one.mm} mm, M${one.d}`;
