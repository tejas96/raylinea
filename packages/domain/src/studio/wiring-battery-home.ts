import type { WirePlace } from './wiring';
import { placeGone, placeReadOf } from './wiring-box-place';
import { sunHoursOf, type WiringGround } from './wiring-ground';
import { SUNNY_HOURS } from './wiring-place-read';
import { plus } from './wiring-places';
import { type PlacedThing, rowSizeOf, type StandSize } from './wiring-stand-size';
import { type StandsAsk, standsOf } from './wiring-stands';
import { FULL_TURN, wallOfPlace } from './wiring-wall-spots';

/**
 * Where the studio stands a battery: on the floor, as near as it can to the inverter it
 * serves and out of the sun, on the same wall, roof or ground, clear of all that stands there. A person may move it.
 */

/** Between the battery and what stands beside it. */
const GAP_M = 0.15;
const STEP_M = 0.25;
/** It is looked for this far to each side: past it the cable is longer than one on another wall. */
const FAR_M = 6;
const RADIANS = Math.PI / 180;
const HAIR = 1e-6;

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

/**
 * Whether a thing on a wall stands in the free space that it or another one needs: beside it, or under an
 * inverter, over its cables. A person may put it there; the studio does not.
 */
function crowds(
  { surfaces }: WiringGround,
  { place, size }: PlacedThing,
  others: readonly PlacedThing[],
): boolean {
  const mine = hungAt(surfaces, place);
  return others.some((other) => {
    const its = hungAt(surfaces, other.place);
    if (mine === null || its === null || its.wall !== mine.wall) return false;
    const [low, high] = its.upM < mine.upM ? [other, { place, size }] : [{ place, size }, other];
    const wideM = (size.wideM + other.size.wideM) / 2 + Math.max(size.sideM, other.size.sideM);
    const highM = (size.highM + other.size.highM) / 2 + Math.max(low.size.aboveM, high.size.belowM);
    return (
      Math.abs(its.alongM - mine.alongM) < wideM - HAIR &&
      Math.abs(its.upM - mine.upM) < highM - HAIR
    );
  });
}

/** The wall a thing is on, and where on it; `null`: it stands on a roof or on the ground. */
function hungAt(surfaces: WiringGround['surfaces'], place: WirePlace) {
  if (place.on !== 'wall' && place.on !== 'inside') return null;
  const at = wallOfPlace(surfaces, place);
  return at === null ? null : { ...at, upM: place.upM };
}

/** Whether a place is free, with nothing that a person should know of it. */
function standsWell(
  ground: WiringGround,
  document: StandsAsk['document'],
  stands: PlacedThing,
  others: readonly PlacedThing[],
): boolean {
  const { refused, warns } = placeReadOf(document, ground.surfaces, stands, others);
  return refused === null && warns.length === 0 && !crowds(ground, stands, others);
}

/** The nearest free place beside a thing, on either side of it, out of the sun where one is; `null`: none. */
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
  let sunny: WirePlace | null = null;
  for (let byM = from; byM <= FAR_M; byM += STEP_M) {
    for (const side of [byM, -byM]) {
      const at = beside(place, side, upM);
      if (!onSameWall(ground, place, at)) continue;
      const stands = { place: at, size: battery };
      if (!standsWell(ground, document, stands, others)) continue;
      if (sunHoursOf(ground, document, stands) <= SUNNY_HOURS) return at;
      sunny ??= at;
    }
  }
  return sunny;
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
  const place = standsOf(ask, [rowSizeOf(hangs, false)], [[serves.place.at]])?.boxes[0];
  if (place === undefined) return null;
  return place.on === 'wall' ? { ...place, upM: battery.highM / 2 } : place;
}
