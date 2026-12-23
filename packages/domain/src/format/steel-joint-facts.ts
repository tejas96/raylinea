import { z } from 'zod';

/**
 * How a market's bolted joints are made: how far a hole keeps from an edge, the plate
 * washers, the crush sleeve in a closed tube, the inner sleeve that joins two tubes, and the vent and
 * drain holes a welded tube takes before hot-dip zinc. A pack stored before these facts reads the code's
 * values (`STEEL_JOINT_FACTS`).
 */

export interface SteelJointFacts {
  /**
   * A hole's centre keeps this many holes from an edge: a sheared or flame-cut plate edge (`cut`: a
   * cleat plate, a base plate, a joint plate or an inner sleeve), and a rolled or sawn one (`rolled`: a
   * section's own edge, a leg's sawn top).
   */
  readonly edgeHoles: { readonly cut: number; readonly rolled: number };
  /**
   * The square plate washer under each nut on a slotted hole: its thickness, and how far it reaches past
   * the slot's far end when its bolt stands at the slot's other end, mm.
   */
  readonly slotWasher: { readonly thickMm: number; readonly pastMm: number };
  /** A J-bolt cast in its block: its hole in the base plate, and the square washer over it (side, thickness), mm. */
  readonly castBolt: { readonly holeMm: number; readonly washerMm: readonly [number, number] };
  /** A crush sleeve's wall, mm: a steel tube under each bolt through a closed tube, as long as its inside. */
  readonly crushWallMm: number;
  /**
   * An inner sleeve joins two tubes: the pack's next smaller tube of the same shape, its outside smaller
   * than the tube's inside on each side by at least `least` and at most `most`, mm.
   */
  readonly sleeveGapMm: { readonly least: number; readonly most: number };
  /** A vent and drain hole near a welded tube's closed end: at least `leastMm`, else this share of its inside diagonal. */
  readonly vent: { readonly leastMm: number; readonly diagonalShare: number };
}

export const STEEL_JOINT_FACTS: SteelJointFacts = {
  // IS 800:2007, 10.2.4.2.
  edgeHoles: { cut: 1.7, rolled: 1.5 },
  // AISC 360-16, J3.2: at least 8 mm, covering the slot; how far past it: ours, confirm.
  slotWasher: { thickMm: 8, pastMm: 2 },
  // The plan's 16 mm hole with a square washer; the washer's size: ours, confirm.
  castBolt: { holeMm: 16, washerMm: [40, 5] },
  // Ours, confirm.
  crushWallMm: 2,
  // Ours, confirm.
  sleeveGapMm: { least: 1, most: 6 },
  // Galvanizers citing ISO 14713-2: no vent under 10 mm; a quarter of the inside diagonal is one
  // galvanizer's rule: ours, confirm with the galvanizer.
  vent: { leastMm: 10, diagonalShare: 0.25 },
};

export const STEEL_JOINTS_SOURCE =
  'IS 800:2007, 10.2.4.2 for the edge distances; AISC 360-16, J3.2 for a plate washer of 8 mm or more over a slot; 16 mm J-bolt holes with a square washer as the steel plan names them; galvanizers citing ISO 14713-2 for a vent of 10 mm or more, a quarter of the inside diagonal one galvanizer’s rule; the washers’ sides, the crush sleeve’s wall and the inner sleeve’s fit: ours, confirm';

const mm = z.number().min(0).max(200);
const holes = z.number().min(1).max(4);

/** The joint facts as a pack's row stores them; a field left out reads the code's value. */
export const steelJointFactsSchema = z
  .object({
    edgeHoles: z.object({ cut: holes, rolled: holes }),
    slotWasher: z.object({ thickMm: mm, pastMm: mm }),
    castBolt: z.object({ holeMm: mm, washerMm: z.tuple([mm, mm]) }),
    crushWallMm: mm,
    sleeveGapMm: z.object({ least: mm, most: mm }),
    vent: z.object({ leastMm: mm, diagonalShare: z.number().min(0).max(1) }),
  })
  .partial()
  .transform(
    (stored): SteelJointFacts => ({
      edgeHoles: stored.edgeHoles ?? STEEL_JOINT_FACTS.edgeHoles,
      slotWasher: stored.slotWasher ?? STEEL_JOINT_FACTS.slotWasher,
      castBolt: stored.castBolt ?? STEEL_JOINT_FACTS.castBolt,
      crushWallMm: stored.crushWallMm ?? STEEL_JOINT_FACTS.crushWallMm,
      sleeveGapMm: stored.sleeveGapMm ?? STEEL_JOINT_FACTS.sleeveGapMm,
      vent: stored.vent ?? STEEL_JOINT_FACTS.vent,
    }),
  );
