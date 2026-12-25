import {
  concreteKgOf,
  type FootKind,
  MM_PER_M,
  type SteelBlockFeet,
  type StudioDocument,
  steelGroundUnder,
} from '@raylinea/domain';
import { type SteelMade, spotCodeOf } from '@raylinea/domain/studio-kernel';

/**
 * The feet the maker made, counted by kind: the feet's sheet and the note of the wind read this one
 * count, so neither says feet that do not stand there.
 */

const BLOCK = spotCodeOf('block');
const PLATE = spotCodeOf('plate');
const BLOCKS: ReadonlySet<number> = new Set([BLOCK, spotCodeOf('cap')]);

/** A block's concrete, in m³, from its sides in mm. */
export const blockM3 = (mm: readonly number[]) =>
  ((mm[0] ?? 0) * (mm[1] ?? 0) * (mm[2] ?? 0)) / MM_PER_M ** 3;

/** How many feet of a kind the steel stands on, and the blocks' (or caps') weight on the roof. */
export function feetCountOf(made: SteelMade, kind: FootKind) {
  let feet = 0;
  let m3 = 0;
  for (let i = 0; i < made.spots.count; i++) {
    const code = made.spots.kind[i] as number;
    const foot = made.feet[made.spots.key[i] as number];
    if (foot === undefined || foot.kind !== kind || (!BLOCKS.has(code) && code !== PLATE)) continue;
    if (code === PLATE && kind !== 'bolt') continue;
    feet += 1;
    const long = made.spots.long[i] as number;
    if (BLOCKS.has(code))
      m3 += blockM3([long > 0 ? long * MM_PER_M : foot.sizeMm[0], foot.sizeMm[1], foot.sizeMm[2]]);
  }
  // Summed as m³ and weighed once, as the card's blocks note weighs them: one figure in both.
  return { feet, kg: kind === 'bolt' ? null : concreteKgOf(m3) };
}

/** The blocks made, plain and tied, and whether each plain one stands on a slab a bar may go into. */
export function blockFeetOf(made: SteelMade, document: StudioDocument): SteelBlockFeet {
  const plain = feetCountOf(made, 'block').feet;
  const tied = feetCountOf(made, 'tied').feet;
  const undrilled = new Set(
    document.roofs.flatMap((roof) =>
      steelGroundUnder(document, roof) === 'undrilled' ? [roof.id] : [],
    ),
  );
  if (plain === 0 || undrilled.size === 0) return { plain, tied, canTie: true };
  const roofOf = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.on]));
  const canTie = !made.rows.some((table) => {
    if (!undrilled.has(roofOf.get(table.rows[0] ?? '') ?? '')) return false;
    for (let i = table.spots[0]; i < table.spots[1]; i++)
      if (made.spots.kind[i] === BLOCK && made.feet[made.spots.key[i] as number]?.kind === 'block')
        return true;
    return false;
  });
  return { plain, tied, canTie };
}
