import { type GroundBox, type GroundPoint, meanOf } from './ground';
import { roofMiddle } from './roof-shape';

/**
 * The calls a site's height map takes: one call holds a group of roofs and
 * what stands round them, so roofs far apart — a campus — each get a call of their own. A house is
 * one call round the pin.
 */

export interface RoofGroup {
  readonly middle: GroundPoint;
  /** Which of the roofs asked for fall in it, by their place in the list. */
  readonly members: readonly number[];
  /** Metres round the middle the call asks for. */
  readonly radiusM: number;
}

/** Roofs whose middles lie within this of a group's middle join it. */
const GROUP_APART_M = 70;
/**
 * A call reaches this far past every roof's ends — and past the pin's building — so what stands
 * beside the property, and shades it, is read too (owner ruling: the property and 50 m round it).
 */
const SITE_REACH_M = 50;
/** Google's widest radius at the sharpest detail: a far group's call is asked this wide. */
export const CALL_RADIUS_MAX_M = 100;
/** Google's widest radius at the plain detail (0.25 m a cell): the same price as any smaller. */
export const PLAIN_RADIUS_MAX_M = 250;
/** The call round the pin, before any roof, sees the street and the neighbours. */
const PIN_RADIUS_M = 50;

const PIN = { east: 0, north: 0 };

/** A call's middle is snapped to a grid about 22 m a side: its call reaches this much further. */
const SNAP_MARGIN_M = 16;
/**
 * A call's radius is a whole number of these, at least the smallest: so a roof edit that grows a
 * group by a metre still finds the map kept for it, as the radius is part of the kept key.
 */
export const RADIUS_STEP_M = 25;
const RADIUS_MIN_M = 50;

/**
 * A plain call's radius from its snapped middle: its group's, the snap's margin more, in whole
 * steps within Google's widest at the plain detail. A sharp call is never snapped.
 */
export const snappedRadius = (radiusM: number): number =>
  Math.min(
    PLAIN_RADIUS_MAX_M,
    Math.max(RADIUS_MIN_M, Math.ceil((radiusM + SNAP_MARGIN_M) / RADIUS_STEP_M) * RADIUS_STEP_M),
  );

const farthest = (points: readonly GroundPoint[], from: GroundPoint) =>
  Math.max(0, ...points.map((p) => Math.hypot(p.east - from.east, p.north - from.north)));

/**
 * The groups the roofs fall in, the pin's first, each roof by its middle. The pin's group stays
 * centred on the pin, so drawing a roof near the house never moves its call: the answer kept for
 * it serves on. Any other group is centred on its roofs. A group's call reaches past its roofs'
 * ends; the pin's also past `pinBuilding`, the outline of the building the pin stands on.
 */
export function roofGroupsOf(
  roofs: readonly (readonly GroundPoint[])[],
  pinBuilding: readonly GroundPoint[] = [],
): RoofGroup[] {
  const groups: GroundPoint[][] = [[PIN]];
  const members: number[][] = [[]];
  const middleOfGroup = (members: readonly GroundPoint[], i: number) =>
    i === 0 ? PIN : meanOf(members);
  roofs.forEach((corners, index) => {
    const middle = roofMiddle(corners);
    const near = groups.findIndex((points, i) => {
      const at = middleOfGroup(points, i);
      return Math.hypot(at.east - middle.east, at.north - middle.north) <= GROUP_APART_M;
    });
    if (near < 0) {
      groups.push([middle]);
      members.push([index]);
    } else {
      groups[near]?.push(middle);
      members[near]?.push(index);
    }
  });
  return groups.map((points, i) => {
    const middle = middleOfGroup(points, i);
    const own = members[i] ?? [];
    const ends = [...own.flatMap((index) => roofs[index] ?? []), ...(i === 0 ? pinBuilding : [])];
    const reach = ends.length === 0 ? 0 : Math.ceil(farthest(ends, middle) + SITE_REACH_M);
    const radiusM = Math.min(PLAIN_RADIUS_MAX_M, Math.max(i === 0 ? PIN_RADIUS_M : 0, reach));
    return { middle, members: own, radiusM };
  });
}

/**
 * What of a site's map the studio shows — LiDAR's scan and its photo: the pin's building and every
 * roof, 50 m past them, and at least 100 m round the pin, as a 100 m call showed. A map of 100 m or
 * less is shown whole; a bigger one sends no more than the property needs.
 */
export function siteShownBoxOf(
  roofs: readonly (readonly GroundPoint[])[],
  pinBuilding: readonly GroundPoint[],
): GroundBox {
  const points = [PIN, ...roofs.flat(), ...pinBuilding];
  const easts = points.map((p) => p.east);
  const norths = points.map((p) => p.north);
  return {
    west: Math.min(-CALL_RADIUS_MAX_M, Math.min(...easts) - SITE_REACH_M),
    east: Math.max(CALL_RADIUS_MAX_M, Math.max(...easts) + SITE_REACH_M),
    south: Math.min(-CALL_RADIUS_MAX_M, Math.min(...norths) - SITE_REACH_M),
    north: Math.max(CALL_RADIUS_MAX_M, Math.max(...norths) + SITE_REACH_M),
  };
}
