import type { GroundPoint } from './ground';
import { farFromRing, insideRings } from './panel-quads';
import { cellPoint, type RowLay, type RowSide, type Way } from './panel-rows';
import { dotOf } from './view-pin';

/**
 * What one row takes of the sun of the panels behind it: for each place of a panel's
 * glass and each height of the sun, whether the line between them runs through a panel of a row near
 * it. It is read from the rows' own planes, over the whole glass.
 */

/** The glass is read at this many places along it and up it. */
const ACROSS_AT = [-1 / 3, 0, 1 / 3] as const;
const UP_AT = [-0.45, -0.25, 0, 0.25, 0.45] as const;
/** How many places of a panel's glass are read. */
export const GLASS_PLACES = ACROSS_AT.length * UP_AT.length;

export const addedTo = (a: Way, b: Way): Way => ({
  east: a.east + b.east,
  north: a.north + b.north,
  up: a.up + b.up,
});
const minus = (a: Way, b: Way): Way => ({
  east: a.east - b.east,
  north: a.north - b.north,
  up: a.up - b.up,
});

/** The places of a panel's glass that are read, in space. */
export const glassPlaces = (middle: Way, lay: RowLay, cell: number): readonly Way[] =>
  ACROSS_AT.flatMap((a) =>
    UP_AT.map((u) => addedTo(middle, cellPoint(lay, cell, a * lay.size.alongM, u * lay.size.upM))),
  );

/** A row as something that may shade: its sides' planes, and which of its places are filled. */
export interface Caster {
  readonly at: number;
  readonly lay: RowLay;
  readonly middle: Way;
  readonly out: ReadonlySet<number>;
  readonly topUp: number;
  /** Its table from above, where the shade model has it. */
  readonly ring: readonly GroundPoint[];
}

/** One side of a row near a panel, read from each place of the panel's glass. */
export interface NearSide {
  readonly caster: Caster;
  readonly side: number;
  readonly face: RowSide;
  /** For each place: how far off the side's plane it is, and where it lies along it and up it. */
  readonly off: Float64Array;
  readonly along: Float64Array;
  readonly up: Float64Array;
}

/** Two glass planes this near to one are one: neither shades the other. */
const ONE_PLANE_M = 0.02;

/** The sides of the rows near a panel that may stand between it and the sun. */
export function sidesNear(near: readonly Caster[], places: readonly Way[]): NearSide[] {
  return near.flatMap((caster) =>
    caster.lay.sides.flatMap((face, side): NearSide[] => {
      const origin = addedTo(caster.middle, face.off);
      const off = new Float64Array(GLASS_PLACES);
      const along = new Float64Array(GLASS_PLACES);
      const up = new Float64Array(GLASS_PLACES);
      let most = 0;
      places.forEach((place, i) => {
        const to = minus(origin, place);
        off[i] = dotOf(to, face.normal);
        along[i] = -dotOf(to, face.along);
        up[i] = -dotOf(to, face.up);
        most = Math.max(most, Math.abs(off[i] as number));
      });
      return most < ONE_PLANE_M ? [] : [{ caster, side, face, off, along, up }];
    }),
  );
}

/** How many places of a panel's glass a side near it keeps the sun from; `into`: each of them is set there. */
export function placesShaded(
  { caster, side, face, off, along, up }: NearSide,
  toward: Way,
  into?: Uint8Array,
): number {
  const { lay } = caster;
  const steep = dotOf(toward, face.normal);
  if (Math.abs(steep) < 1e-6) return 0;
  const overAlong = dotOf(toward, face.along);
  const overUp = dotOf(toward, face.up);
  const pitch = { along: lay.size.alongM + lay.gapM, up: lay.size.upM + lay.gapM };
  const deep = lay.tiers * pitch.up - lay.gapM;
  let hit = 0;
  for (let i = 0; i < GLASS_PLACES; i++) {
    const away = (off[i] as number) / steep;
    if (away < 0.02) continue;
    const a = (along[i] as number) + away * overAlong + lay.wideM / 2;
    const u = (up[i] as number) + away * overUp + deep / 2;
    if (a < 0 || a > lay.wideM || u < 0 || u > deep) continue;
    if (caster.out.size > 0) {
      const place = Math.min(lay.across - 1, Math.floor(a / pitch.along));
      const tier = Math.min(lay.tiers - 1, Math.floor(u / pitch.up));
      if (caster.out.has((side * lay.tiers + tier) * lay.across + place)) continue;
    }
    hit += 1;
    if (into !== undefined) into[i] = 1;
  }
  return hit;
}

/** How far the panel's corners stand from its middle, at the most. */
const reachOf = ({ size }: RowLay) => Math.hypot(size.alongM, size.upM) / 2;

/**
 * The tangent of the highest sun a row near a panel can still hide, by how near it stands and how far
 * its top is over the panel's low edge.
 */
export function highestHidden(caster: Caster, at: Way, lay: RowLay): number {
  const reach = reachOf(lay);
  const away = Math.max(
    0.05,
    (insideRings(at, [caster.ring]) ? 0 : farFromRing(at, caster.ring)) - reach,
  );
  return (caster.topUp - at.up + reach * Math.abs(lay.sides[0]?.up.up ?? 0)) / away;
}
