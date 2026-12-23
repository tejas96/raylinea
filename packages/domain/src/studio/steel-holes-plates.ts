import type { SteelJointFacts } from '../format/steel-joint-facts';
import { holeMmOf } from './steel-bolt-fit';
import type { SteelHole } from './steel-holes-on';
import { CAST_FEET } from './steel-list-feet';
import {
  boltAt,
  footAt,
  placeKeyOf,
  plateAt,
  type SteelMade,
  spotBoltKey,
  spotCodeOf,
  spotFootKey,
  spotPlateKey,
} from './steel-maker';
import { baseHolesOf } from './steel-maker-joint-parts';

/**
 * The flat plates' own holes for the workshop: a leg's cleat plate's, as its maker drew
 * them (`legCleatOf`), and a base plate's round its middle (`baseHolesOf`) — a cast J-bolt's in the
 * pack's wider hole, an anchor's in its own. Each hole from the plate's first edge along its length
 * and across from its middle line, mm; with the plate's sides, its distance from every edge.
 */

const [PLATE, ANCHOR, LEG_CLEAT] = (['plate', 'anchor', 'leg_cleat'] as const).map(spotCodeOf);

/** The anchors under each foot, by its place: how many, and their bolt. */
function anchorsByPlace(made: SteelMade) {
  const by = new Map<string, { n: number; d: number }>();
  for (let i = 0; i < made.spots.count; i++) {
    if (made.spots.kind[i] !== ANCHOR) continue;
    const bolt = boltAt(made, spotBoltKey(made.spots, i));
    if (bolt === undefined) continue;
    const key = placeKeyOf(made.spots, i);
    by.set(key, { n: (by.get(key)?.n ?? 0) + 1, d: bolt.d });
  }
  return by;
}

/** The holes of each flat plate, by its place in `made.spots`: a leg's cleat plate and a base plate. */
export function plateHolesOf(
  made: SteelMade,
  joints: SteelJointFacts,
): ReadonlyMap<number, readonly SteelHole[]> {
  const out = new Map<number, readonly SteelHole[]>();
  const anchors = anchorsByPlace(made);
  for (let i = 0; i < made.spots.count; i++) {
    const kind = made.spots.kind[i];
    if (kind === LEG_CLEAT) {
      const plate = plateAt(made, spotPlateKey(made.spots, i));
      if (plate !== undefined)
        out.set(
          i,
          plate.holes.map((hole) => ({ ...hole, side: 'face' })),
        );
      continue;
    }
    const foot = kind === PLATE ? footAt(made, spotFootKey(made.spots, i)) : undefined;
    const under = anchors.get(placeKeyOf(made.spots, i));
    if (foot === undefined || under === undefined) continue;
    const holeMm = CAST_FEET.includes(foot.kind) ? joints.castBolt.holeMm : holeMmOf(under);
    const holes = baseHolesOf(foot.plateMm, under.n, holeMm, joints).map(
      ([along, across]): SteelHole => ({
        atMm: foot.plateMm[0] / 2 + along,
        acrossMm: across,
        mm: holeMm,
        side: 'face',
      }),
    );
    out.set(
      i,
      holes.sort((p, q) => p.atMm - q.atMm || p.acrossMm - q.acrossMm),
    );
  }
  return out;
}
