import type { GroundPoint } from './ground';
import {
  type ObjectBox,
  type ObjectSideLength,
  objectGapSet,
  objectReach,
  offParapets,
} from './objects-sides';
import { type ObjectSpot, objectSpotAt, ringCrossings } from './objects-spot';
import type { RoofScene } from './roof-scene';

/**
 * A thing's gap to a side as a person typed it: the thing goes there, or — where the roof it stands on
 * ends first — it stays, and the most the roof has room for is said. A thing never falls off its roof
 * for a number; one that lands on another roof goes there, since that is seen.
 */
export type GapKept =
  | { readonly kind: 'moved'; readonly spot: ObjectSpot }
  | { readonly kind: 'past_roof'; readonly mostM: number | null };

/** Further than any roof runs, for a line that looks for the roof's far edge. */
const FAR_M = 10_000;
/** A gap this near the most is the most: the most as it is said, to the centimetre or the inch. */
const SAME_M = 0.013;

const along = (at: GroundPoint, way: GroundPoint, metres: number): GroundPoint => ({
  east: at.east + way.east * metres,
  north: at.north + way.north * metres,
});

/** How far the box may still go the way `way` points: to the first wall face, edge or hole of its roof. */
function roomTo(scene: RoofScene, roof: number, box: ObjectBox, way: GroundPoint): number {
  const far = along(box.at, way, FAR_M);
  const met = scene.prisms
    .filter(({ roof: on, part }) => on === roof && (part === 'body' || part === 'parapet'))
    .flatMap(({ outer, holes }) => [outer, ...holes])
    .flatMap((ring) => ringCrossings(box.at, far, ring));
  return (met.length === 0 ? 0 : Math.min(...met) * FAR_M) - objectReach(box, way);
}

/** Whether a point lies on `roof`, clear of its walls. */
function clearOn(scene: RoofScene, roof: number, at: GroundPoint): boolean {
  return objectSpotAt(scene, () => at)?.roof === roof && offParapets(scene, roof, at) === at;
}

/** What a typed gap of `metres` along `length` makes of the thing in `box`, on `roof` (`null`: the ground). */
export function objectGapKept(
  scene: RoofScene,
  { box, roof }: { readonly box: ObjectBox; readonly roof: number | null },
  length: Pick<ObjectSideLength, 'way' | 'clearM'>,
  metres: number,
): GapKept {
  const at = objectGapSet(box.at, length, metres);
  const spot = objectSpotAt(scene, () => at);
  if (spot === null) return { kind: 'past_roof', mostM: null };
  if (roof === null) return { kind: 'moved', spot };
  const back = { east: -length.way.east, north: -length.way.north };
  const mostM = length.clearM + roomTo(scene, roof, box, back);
  // Past the first edge it may still stand on a roof: over a notch, or on the roof beside.
  const stands =
    metres <= mostM + SAME_M ||
    (spot.roof !== null && clearOn(scene, spot.roof, along(at, back, objectReach(box, back))));
  if (stands) return { kind: 'moved', spot };
  return { kind: 'past_roof', mostM: mostM < 0 ? null : mostM };
}
