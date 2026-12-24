import { addOnGround } from './cable-ground';
import {
  addSpot,
  CABLE_OFF_M,
  type CableNet,
  FOOT_M,
  HIGH_M,
  join,
  nearestTop,
  type WallSpot,
} from './cable-net';
import { type CableFloor, type CableSurfaces, outBy, raised, times, UP } from './cable-surfaces';
import type { CableWay } from './cables';
import type { GroundPoint } from './ground';
import type { ModelPoint } from './roof-scene';
import type { WirePlace } from './wiring';
import { besideCaseM } from './wiring-lanes';
import { plus } from './wiring-places';
import type { CableWall } from './wiring-shapes';
import type { StandSize } from './wiring-stand-size';
import { STAND_M } from './wiring-things';
import { floorOfHung } from './wiring-wall-spots';

/**
 * Where a cable meets an inverter, a board or the meter: under its case, from the side it
 * comes down on, so no cable lies over its front.
 */

/** A thing of the wiring joined to the net. */
export interface CableEnd {
  /** The point of the net under it. */
  readonly node: number;
  /** From that point up into its case. */
  readonly into: CableWay;
}

/** A cable turns up into a case this far under it. */
const UNDER_M = 0.18;

const outside = ({ out }: CableWall): ModelPoint => ({ ...out, up: 0 });

/** The two points of a wall's line beside a place on it, one each way. */
function besideOnWall(spots: readonly WallSpot[], wall: CableWall, alongM: number): WallSpot[] {
  let before: WallSpot | undefined;
  let after: WallSpot | undefined;
  for (const spot of spots) {
    if (spot.wall !== wall) continue;
    if (spot.alongM <= alongM && spot.alongM > (before?.alongM ?? -1)) before = spot;
    if (spot.alongM > alongM && spot.alongM < (after?.alongM ?? Number.POSITIVE_INFINITY)) {
      after = spot;
    }
  }
  return [before, after].filter((spot) => spot !== undefined);
}

/** A box on a wall while its cables are joined: where it hangs, and the point under it. */
interface Hung {
  readonly wall: CableWall;
  readonly alongM: number;
  readonly at: GroundPoint;
  readonly underM: number;
  readonly node: number;
  /** From its middle to where its cables come down. */
  readonly besideM: number;
}

/** From under a box on a roof's wall down to the floor before it. */
function toFloor(net: CableNet, { wall, at, node }: Hung, floor: CableFloor): void {
  const face = outBy(at, wall.out, CABLE_OFF_M);
  const foot = addSpot(net, raised(face, floor.upAt(at) + CABLE_OFF_M));
  join(net, node, foot, outside(wall));
  const top = nearestTop(net, floor.roof, outBy(at, wall.out, FOOT_M));
  if (top !== null) join(net, foot, top, UP);
}

/** From under a box to the line at the wall's foot, and up both its sides to the high one. */
function toWallLines(net: CableNet, hung: Hung): void {
  const { wall, alongM, at, underM, node, besideM } = hung;
  const flat = outside(wall);
  const face = outBy(at, wall.out, CABLE_OFF_M);
  const foot = addSpot(net, raised(face, Math.min(FOOT_M, underM - CABLE_OFF_M)));
  join(net, node, foot, flat);
  for (const { node: next } of besideOnWall(net.foot, wall, alongM)) join(net, foot, next, flat);
  for (const byM of [-besideM, besideM]) {
    const spot = plus(face, times(wall.along, byM));
    const beside = addSpot(net, raised(spot, underM));
    join(net, node, beside, flat);
    const line = besideOnWall(net.high, wall, alongM + byM);
    const highM = net.spots[line[0]?.node ?? -1]?.up ?? HIGH_M;
    if (highM <= underM) continue;
    const over = addSpot(net, raised(spot, highM));
    join(net, beside, over, flat);
    for (const { node: next } of line) join(net, over, next, flat);
  }
}

/** Joins a box that hangs on a wall. */
function onWall(
  net: CableNet,
  surfaces: CableSurfaces,
  place: Extract<WirePlace, { readonly on: 'wall' | 'inside' }>,
  size: StandSize,
  cables: number,
): CableEnd | null {
  const found = floorOfHung(surfaces, place);
  if (found === null) return null;
  const { wall, alongM, at, floor, floorM } = found;
  const bottomM = floorM + place.upM - size.highM / 2;
  const underM = Math.max(floorM + FOOT_LEAST_M, bottomM - UNDER_M);
  const face = outBy(at, wall.out, CABLE_OFF_M);
  const from = raised(face, underM);
  const besideM = size.wideM / 2 + besideCaseM(cables);
  const hung: Hung = { wall, alongM, at, underM, node: addSpot(net, from), besideM };
  if (floor === null) toWallLines(net, hung);
  else toFloor(net, hung, floor);
  // It lies on the wall to the end: out to the middle of the case's depth it would show a step.
  const pieces = [{ to: raised(face, bottomM), flat: outside(wall) }];
  return { node: hung.node, into: { from, pieces } };
}
const FOOT_LEAST_M = 0.1;

/** Up a stand's leg into the case on it. */
const upStand = (at: GroundPoint, floorM: number, flat: ModelPoint): CableWay => ({
  from: raised(at, floorM + CABLE_OFF_M),
  pieces: [{ to: raised(at, floorM + STAND_M), flat }],
});

/** Before a thing with no wall behind it. */
export const FRONT: ModelPoint = { east: 0, north: -1, up: 0 };

/** Joins a thing of the wiring to the net; `null` where its wall or its roof is gone. */
export function cableEndOf(
  net: CableNet,
  surfaces: CableSurfaces,
  place: WirePlace,
  size: StandSize,
  onGround: number[],
  /** How many cables come to it side by side. */
  cables = 1,
): CableEnd | null {
  if (place.on === 'ground') {
    const node = addOnGround(net, surfaces, raised(place.at, CABLE_OFF_M), onGround);
    onGround.push(node);
    return { node, into: upStand(place.at, 0, FRONT) };
  }
  if (place.on !== 'roof') return onWall(net, surfaces, place, size, cables);
  const floor = surfaces.floors.find(({ id }) => id === place.roof);
  if (floor === undefined) return null;
  const upM = floor.upAt(place.at);
  const node = addSpot(net, raised(place.at, upM + CABLE_OFF_M));
  const top = nearestTop(net, floor.roof, place.at);
  if (top !== null) join(net, node, top, floor.normalAt(place.at));
  return { node, into: upStand(place.at, upM, FRONT) };
}
