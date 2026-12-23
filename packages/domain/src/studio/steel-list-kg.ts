import { MM_PER_M } from '../format/measurement';
import {
  barSizeKey,
  boltAt,
  footAt,
  plateAt,
  type SteelMade,
  sizeAt,
  spotBoltKey,
  spotCodeOf,
  spotFootKey,
  spotPlateKey,
  spotSizeKey,
} from './steel-maker';
import { CLEAT_M, JOIN_PLATE_M } from './steel-maker-joins';

/**
 * The kilos of each part of the steel, one owner for the parts list, the rows' sums and
 * the weight on the feet, so the three are one sum.
 */

/** Steel weighs this much a cubic metre: a plate's kilos from its sides. */
const STEEL_KG_M3 = 7_850;

const PLATE = spotCodeOf('plate');
const CLEAT = spotCodeOf('cleat');
const SPLICE = spotCodeOf('splice');
const SLEEVE = spotCodeOf('sleeve');
const LEG_CLEAT = spotCodeOf('leg_cleat');
const plateKg = (mm: readonly number[]) =>
  (((mm[0] ?? 0) * (mm[1] ?? 0) * (mm[2] ?? 0)) / MM_PER_M ** 3) * STEEL_KG_M3;

/** A small part's own kilos, by its kind and key; 0 for what has no steel of its own here. */
function ownKg(made: SteelMade, i: number): number {
  const kind = made.spots.kind[i] as number;
  if (kind === PLATE) return plateKg(footAt(made, spotFootKey(made.spots, i))?.plateMm ?? []);
  if (kind === LEG_CLEAT) return plateKg(plateAt(made, spotPlateKey(made.spots, i))?.mm ?? []);
  const kgM = sizeAt(made, spotSizeKey(made.spots, i))?.kgM ?? 0;
  if (kind === CLEAT) return kgM * CLEAT_M;
  if (kind === SPLICE || kind === SLEEVE) return kgM * JOIN_PLATE_M;
  return 0;
}

/** The kilos of a small part, and of the crush sleeves and plate washers its bolts take. */
export const spotKg = (made: SteelMade, i: number): number =>
  ownKg(made, i) + (boltAt(made, spotBoltKey(made.spots, i))?.kg ?? 0);

/** A bar's kilos: its length at its section's weight a metre, from the table. */
export const barKg = (made: SteelMade, i: number): number =>
  (made.bars.long[i] as number) * (sizeAt(made, barSizeKey(made.bars, i))?.kgM ?? 0);
