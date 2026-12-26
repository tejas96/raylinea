import type { EngineerInput, EngineerLeg } from '@raylinea/domain';
import { type SteelAnswer, spotCodeOf } from '@raylinea/domain/studio-kernel';
import { rowNameOf } from './steel-number-of';

/**
 * What the engineer's list reads off the made steel: the legs on caps cast on column stubs,
 * and the legs' cleat plates with the bolts of one joint.
 */

const CAP = spotCodeOf('cap');
const LEG_CLEAT = spotCodeOf('leg_cleat');
const BOLT = spotCodeOf('bolt');

/** The legs' cleat plates as the maker made them, and the bolts of one joint; `null` with none. */
export function cleatsOf(answer: SteelAnswer | null): EngineerInput['cleats'] {
  if (answer === null) return null;
  const { spots, plates, bolts } = answer.made;
  const keys = new Set<number>();
  let cleats = 0;
  let through = 0;
  let bolt: number | null = null;
  for (let i = 0; i < spots.count; i++) {
    if (spots.kind[i] === LEG_CLEAT) {
      cleats += 1;
      keys.add(spots.key[i] as number);
    } else if (spots.kind[i] === BOLT) {
      through += 1;
      bolt ??= spots.bolt[i] as number;
    }
  }
  const d = bolt === null ? undefined : bolts[bolt]?.d;
  if (cleats === 0 || d === undefined) return null;
  const sides = [...keys].flatMap((key) => {
    const plate = plates[key];
    return plate === undefined ? [] : [plate.mm];
  });
  return { plates: sides, bolts: Math.round(through / cleats), d };
}

/** The legs that stand on caps cast on column stubs, by their row's number and their own. */
export function capLegsOf(answer: SteelAnswer | null): readonly EngineerLeg[] {
  if (answer === null) return [];
  const { spots } = answer.made;
  const legs: EngineerLeg[] = [];
  for (let i = 0; i < spots.count; i++) {
    if (spots.kind[i] === CAP)
      legs.push({ row: rowNameOf(spots.row[i] as number), leg: (spots.line[i] as number) + 1 });
  }
  return legs;
}
