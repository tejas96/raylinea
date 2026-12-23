import { type GroundPoint, meanOf, ringBox } from './ground';
import { roadHeadingTo } from './road-camera';
import { nearestOnSegment, pointInside } from './roof-shape';

/**
 * The road view's sides: where the map provider is asked for the house's
 * street photos, and which photo stands for each side of the house. It asks nothing of the
 * provider: the screen does, and tells the answers here.
 */

/** The four sides a house is seen from. */
export const ROAD_SIDES = ['north', 'east', 'south', 'west'] as const;
export type RoadSide = (typeof ROAD_SIDES)[number];

/** A street photo: the provider's name for it, and where it stands on the site's ground. */
export interface RoadPhoto extends GroundPoint {
  readonly id: string;
}

/** The house as the road view reads it: each roof's outline, at its true place. */
export type RoadHouse = readonly (readonly GroundPoint[])[];

/** How far out from each side of the house the provider is asked for that side's photos. */
const ROAD_ASKS_OUT_M = [10, 25, 45, 70] as const;
/** A photo farther than this from the house's walls shows a street, not the house. */
export const ROAD_PHOTO_REACH_M = 90;

/** The way each side looks out of the house. */
const OUT: Readonly<Record<RoadSide, GroundPoint>> = {
  north: { east: 0, north: 1 },
  east: { east: 1, north: 0 },
  south: { east: 0, north: -1 },
  west: { east: -1, north: 0 },
};

const between = (from: GroundPoint, to: GroundPoint) =>
  Math.hypot(to.east - from.east, to.north - from.north);

/** The middle of the roofs' corners; `null` with no roof. */
export function roadHouseMiddle(house: RoadHouse): GroundPoint | null {
  const corners = house.flat();
  return corners.length === 0 ? null : meanOf(corners);
}

/**
 * Where the provider is asked for the house's photos: out from the middle of each side of the box
 * round the roofs, that way. A long house has its streets far from its middle, and near its walls.
 */
export function roadAsks(house: RoadHouse): readonly GroundPoint[] {
  if (house.length === 0) return [];
  const box = ringBox(house.flat());
  const middle = { east: (box.west + box.east) / 2, north: (box.south + box.north) / 2 };
  const half = { east: (box.east - box.west) / 2, north: (box.north - box.south) / 2 };
  return ROAD_SIDES.flatMap((side) =>
    ROAD_ASKS_OUT_M.map((out) => ({
      east: middle.east + OUT[side].east * (half.east + out),
      north: middle.north + OUT[side].north * (half.north + out),
    })),
  );
}

/** The point of the house's walls nearest a spot. */
function nearestWall(house: RoadHouse, at: GroundPoint): GroundPoint | null {
  let nearest: GroundPoint | null = null;
  for (const roof of house) {
    for (const [i, from] of roof.entries()) {
      const on = nearestOnSegment(at, from, roof[(i + 1) % roof.length] as GroundPoint);
      if (nearest === null || between(at, on) < between(at, nearest)) nearest = on;
    }
  }
  return nearest;
}

/**
 * The side of the house a photo stands on: the way it lies from the wall nearest it, a quarter turn
 * each, north the one round 0°. So a photo before a wall is that wall's, however long the house,
 * and one off a corner is the side's it faces more squarely. `null` on a roof, or too far to show
 * the house.
 */
function sideOf(house: RoadHouse, photo: GroundPoint): RoadSide | null {
  if (house.some((roof) => pointInside(photo, roof))) return null;
  const wall = nearestWall(house, photo);
  if (wall === null || between(wall, photo) > ROAD_PHOTO_REACH_M) return null;
  return ROAD_SIDES[Math.floor(((roadHeadingTo(wall, photo) + 45) % 360) / 90)] as RoadSide;
}

/**
 * The photo for each side of the house, from every photo the provider gave: of those that stand on
 * that side, the one nearest the house's middle that sees the roof — or, when none does, the
 * nearest all the same. A side is `null` only where the provider holds no photo. A photo is told by
 * where it stands, never by which ask found it: an ask to the north may answer with a photo to the
 * west.
 */
export function roadPhotosBySide(
  house: RoadHouse,
  photos: readonly RoadPhoto[],
  sees: (photo: RoadPhoto) => boolean,
): Readonly<Record<RoadSide, RoadPhoto | null>> {
  const middle = roadHouseMiddle(house) ?? { east: 0, north: 0 };
  const stood: Record<RoadSide, RoadPhoto[]> = { north: [], east: [], south: [], west: [] };
  const known = new Set<string>();
  for (const photo of photos) {
    if (known.has(photo.id)) continue;
    known.add(photo.id);
    const side = sideOf(house, photo);
    if (side !== null) stood[side].push(photo);
  }
  const pick = (side: RoadSide): RoadPhoto | null => {
    const nearest = stood[side].sort((a, b) => between(middle, a) - between(middle, b));
    return nearest.find(sees) ?? nearest[0] ?? null;
  };
  return { north: pick('north'), east: pick('east'), south: pick('south'), west: pick('west') };
}

/** The side the road view opens on: the one whose photo stands nearest the house's walls. */
export function roadFirstSide(
  house: RoadHouse,
  sides: Readonly<Record<RoadSide, RoadPhoto | null>>,
): RoadSide | null {
  let first: RoadSide | null = null;
  let nearest = Number.POSITIVE_INFINITY;
  for (const side of ROAD_SIDES) {
    const photo = sides[side];
    const wall = photo === null ? null : nearestWall(house, photo);
    if (photo === null || wall === null) continue;
    const far = between(wall, photo);
    if (far < nearest) {
      nearest = far;
      first = side;
    }
  }
  return first;
}
