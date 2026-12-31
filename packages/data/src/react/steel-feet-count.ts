import {
  concreteKgOf,
  type FootKind,
  type Roof,
  type SteelBlockFeet,
  type StudioDocument,
  steelGroundUnder,
} from '@raylinea/domain';
import { castM3At, roofOnSlab, type SteelMade, spotCodeOf } from '@raylinea/domain/studio-kernel';

/**
 * The feet the maker made, counted by kind: the feet's sheet and the note of the wind read this one
 * count, so neither says feet that do not stand there.
 */

const PLATE = spotCodeOf('plate');

/** The concrete of the foot of a kind small part `i` is, in m³ (a plate's: none); `null`: it is no such foot. */
function footM3At(made: SteelMade, kind: FootKind, i: number): number | null {
  if (made.feet[made.spots.key[i] as number]?.kind !== kind) return null;
  if (made.spots.kind[i] === PLATE) return kind === 'bolt' ? 0 : null;
  return castM3At(made, i);
}

/**
 * How many feet of a kind the steel stands on, and the blocks' (or caps') weight on the roof: the whole
 * steel's, or those among these stretches of its small parts.
 */
export function feetCountOf(
  made: SteelMade,
  kind: FootKind,
  among: readonly (readonly [number, number])[] = [[0, made.spots.count]],
) {
  let feet = 0;
  let m3 = 0;
  for (const [first, last] of among) {
    for (let i = first; i < last; i++) {
      const own = footM3At(made, kind, i);
      if (own === null) continue;
      feet += 1;
      m3 += own;
    }
  }
  // Summed as m³ and weighed once, as the card's blocks note weighs them: one figure in both.
  return { feet, kg: kind === 'bolt' ? null : concreteKgOf(m3) };
}

/** The rows of the tables with a foot that goes into its floor (`footReachOf`): one leg changed to bolts is enough. */
export function rowsReaching(made: SteelMade): ReadonlySet<string> {
  const reaches = ({ spots }: SteelMade['rows'][number]) =>
    (['bolt', 'tied'] as const).some((kind) => feetCountOf(made, kind, [spots]).feet > 0);
  return new Set(made.rows.filter(reaches).flatMap(({ rows }) => rows));
}

/**
 * The blocks made on a slab, plain and tied, and whether each plain one stands on a slab a bar may go into.
 * Blocks left on a roof that became one of sheets or tiles are none of these: no bar ties them to it.
 */
export function blockFeetOf(made: SteelMade, document: StudioDocument): SteelBlockFeet {
  const roofOf = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.on]));
  const floors = document.steel?.floors;
  const slabs = document.roofs.filter((roof) => roofOnSlab(roof, floors));
  const feetOn = (roofs: readonly Roof[], kind: 'block' | 'tied') => {
    const ids = new Set(roofs.map((roof) => roof.id));
    const tables = made.rows.filter(({ rows }) => ids.has(roofOf.get(rows[0] ?? '') ?? ''));
    return feetCountOf(
      made,
      kind,
      tables.map((table) => table.spots),
    ).feet;
  };
  const undrilled = slabs.filter((roof) => steelGroundUnder(document, roof) === 'undrilled');
  return {
    plain: feetOn(slabs, 'block'),
    tied: feetOn(slabs, 'tied'),
    canTie: feetOn(undrilled, 'block') === 0,
  };
}
