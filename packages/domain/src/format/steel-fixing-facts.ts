import { z } from 'zod';

/**
 * How a market's fixings are sized and checked: how far an anchor set in a slab keeps from
 * the slab's edge, the hanger bolts of rails on a sloped roof by what they are set in, how far a
 * clamp's bolt reaches past the panel's frame, and how near the sea a nylon washer goes between an
 * aluminium clamp and zinc steel. A pack stored before these facts reads the code's values
 * (`STEEL_FIXING_FACTS`).
 */

/** What a hanger bolt is set in: a slab's concrete, a purlin under a sheet, a solid board under a tile. */
export const HANGER_INTO = ['slab', 'purlin', 'board'] as const;
export type HangerInto = (typeof HANGER_INTO)[number];

/** A hanger bolt as it starts: its thread, mm, how deep it goes in (`null`: the frame's anchor depth), and resin. */
export interface HangerStart {
  readonly dMm: number;
  readonly intoMm: number | null;
  readonly resin: boolean;
}

export interface SteelFixingFacts {
  /** An anchor set in a slab keeps at least this far from the slab's edge, centre to edge, mm. */
  readonly anchorEdgeMm: number;
  /** Each hanger bolt by what it is set in. */
  readonly hanger: Readonly<Record<HangerInto, HangerStart>>;
  /** Over the roof a hanger bolt reaches this far past the rail's underside: the rail's foot and its nut, mm. */
  readonly hangerPastMm: number;
  /** A clamp's bolt reaches this far past the panel's frame height: the clamp's top and the nut under it, mm. */
  readonly clampPastMm: number;
  /** Nearer the sea than this, a nylon washer stands between each aluminium clamp and the zinc steel under it, km. */
  readonly seaWasherKm: number;
}

export const STEEL_FIXING_FACTS: SteelFixingFacts = {
  // Ours, confirm: an anchor maker's sheet names its own least edge distance for its anchor and depth.
  anchorEdgeMm: 100,
  // The roof table: M12 in resin into a slab (its depth is the frame's anchor's); M10 into a purlin or a
  // solid board, 60 and 80 mm in: ours, confirm.
  hanger: {
    slab: { dMm: 12, intoMm: null, resin: true },
    purlin: { dMm: 10, intoMm: 60, resin: false },
    board: { dMm: 10, intoMm: 80, resin: false },
  },
  // Ours, confirm.
  hangerPastMm: 20,
  // 25 mm past a 35 mm frame gives the plan's M8 × 60: ours, confirm with the clamp maker's sheet.
  clampPastMm: 25,
  // Ours, confirm: ISO 9223 puts the saltiest air classes on the coast; the distance is ours.
  seaWasherKm: 5,
};

export const STEEL_FIXING_SOURCE =
  'The roof table for hanger bolts in resin into a slab; an anchor’s edge distance, the hanger bolts’ depth into a purlin or a board, the reach of a hanger bolt and of a clamp’s bolt, and how near the sea a nylon washer goes: ours, confirm with the anchor, clamp and rail makers’ sheets';

const mm = z.number().min(0).max(1_000);
const hanger = z.object({
  dMm: z.number().min(4).max(30),
  intoMm: mm.nullable(),
  resin: z.boolean(),
});

/** The fixing facts as a pack's row stores them; a field left out reads the code's value. */
export const steelFixingFactsSchema = z
  .object({
    anchorEdgeMm: mm,
    hanger: z.object({ slab: hanger, purlin: hanger, board: hanger }),
    hangerPastMm: mm,
    clampPastMm: mm,
    seaWasherKm: z.number().min(0).max(100),
  })
  .partial()
  .transform(
    (stored): SteelFixingFacts => ({
      anchorEdgeMm: stored.anchorEdgeMm ?? STEEL_FIXING_FACTS.anchorEdgeMm,
      hanger: stored.hanger ?? STEEL_FIXING_FACTS.hanger,
      hangerPastMm: stored.hangerPastMm ?? STEEL_FIXING_FACTS.hangerPastMm,
      clampPastMm: stored.clampPastMm ?? STEEL_FIXING_FACTS.clampPastMm,
      seaWasherKm: stored.seaWasherKm ?? STEEL_FIXING_FACTS.seaWasherKm,
    }),
  );
