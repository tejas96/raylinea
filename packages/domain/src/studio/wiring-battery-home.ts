import type { WirePlace } from './wiring';
import { placeGone, placeReadOf } from './wiring-box-place';
import type { WiringGround } from './wiring-ground';
import { plus } from './wiring-places';
import type { PlacedThing, StandSize } from './wiring-stand-size';
import { type StandsAsk, standsOf } from './wiring-stands';
import { FULL_TURN, wallOfPlace } from './wiring-wall-spots';

/**
 * Where the studio stands a battery (`T-M05-006`): on the floor, as near as it can to the inverter it
 * serves, on the same wall, roof or ground, clear of all that stands there. A person may move it.
 */

/** Between the battery and what stands beside it. */
const GAP_M = 0.15;
const STEP_M = 0.25;
/** It is looked for this far to each side: past it the cable is longer than one on another wall. */
const FAR_M = 6;
const RADIANS = Math.PI / 180;

/** A place `byM` metres to the side of another, along the way its wall runs. */
function beside(place: WirePlace, byM: number, upM: number): WirePlace {
  const side = ((place.faceDeg + FULL_TURN / 4) % FULL_TURN) * RADIANS;
  const at = plus(place.at, { east: Math.sin(side) * byM, north: Math.cos(side) * byM });
  const moved: WirePlace = { ...place, at, setBy: 'system' };
  return moved.on === 'wall' || moved.on === 'inside' ? { ...moved, upM } : moved;
}

/** Whether a place on a wall is on that very wall and not past its end. */
function onSameWall({ surfaces }: WiringGround, place: WirePlace, to: WirePlace): boolean {
  if (place.on !== 'wall' && place.on !== 'inside') return true;
  if (to.on !== 'wall' && to.on !== 'inside') return false;
  return wallOfPlace(surfaces, place)?.wall === wallOfPlace(surfaces, to)?.wall;
}

/** The nearest free place beside a thing, on either side of it; `null` where none is. */
function nearestBeside(
  ground: WiringGround,
  { document }: StandsAsk,
  { place, size }: PlacedThing,
  battery: StandSize,
  others: readonly PlacedThing[],
): WirePlace | null {
  if (placeGone(ground.surfaces, place)) return null;
  const from = (size.wideM + battery.wideM) / 2 + Math.max(GAP_M, size.sideM, battery.sideM);
  const upM = battery.highM / 2;
  for (let byM = from; byM <= FAR_M; byM += STEP_M) {
    for (const side of [byM, -byM]) {
      const at = beside(place, side, upM);
      if (!onSameWall(ground, place, at)) continue;
      const read = placeReadOf(document, ground.surfaces, { place: at, size: battery }, others);
      if (read.refused === null && read.warns.length === 0) return at;
    }
  }
  return null;
}

/** Where a battery of a size stands beside the inverter, or the meter, it serves; `null` where nothing is free. */
export function batteryHomeOf(
  ground: WiringGround,
  ask: StandsAsk,
  serves: PlacedThing,
  battery: StandSize,
  others: readonly PlacedThing[],
): WirePlace | null {
  const near = nearestBeside(ground, ask, serves, battery, others);
  if (near !== null) return near;
  // Any wall that has the room, then the roof or the ground.
  const { onFloor: _stands, ...hangs } = battery;
  const place = standsOf(ask, [hangs], [[serves.place.at]])?.boxes[0];
  if (place === undefined) return null;
  return place.on === 'wall' ? { ...place, upM: battery.highM / 2 } : place;
}
