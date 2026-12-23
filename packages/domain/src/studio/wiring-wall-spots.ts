import { type CableSurfaces, dot, floorUnder, outBy, times } from './cable-surfaces';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects';
import { thingRing } from './panel-room-blocks';
import { LEVEL_M } from './roof-levels';
import { between, nearestOnSegment, pointInside } from './roof-shape';
import type { WirePlace } from './wiring';
import { SUNNY_HOURS } from './wiring-place-read';
import { minus, plus } from './wiring-places';
import type { CableWall } from './wiring-shapes';
import { groundOfBox, walksThrough } from './wiring-things';

/**
 * The places along the walls where an inverter may hang (`T-M05-006`), the best first: a hand reaches it,
 * it is out of the sun, near the strings and the meter, and a person can stand before it.
 */

/** Its middle hangs this high over the floor, where a hand can reach; and between these at most. */
export const HANGS_M = 1.4;
export const HANGS_LEAST_M = 1.1;
export const HANGS_MOST_M = 1.9;
/** It stands out of the wall by this much. */
const HANGS_DEEP_M = 0.3;
/** Free ground in front of it. */
export const FRONT_M = 1;
/** Places along a wall are looked at this far apart. */
export const LOOK_M = 0.25;
/** A box stands this far from a corner of the wall. */
const CORNER_M = 0.4;
/** An hour of sun past this many a day counts as this many metres of cable. */
const SHADY_HOURS = 3;
const HOUR_AS_M = 3;
/** Such a wall is taken only where the cable to one in shade is this much longer. */
const SUNNY_AS_M = 30;
/** A neighbour's house or a tree stands right before it: taken only where every other wall is as bad. */
const SHUT_AS_M = 80;
/** The ground first: a box on a roof's wall is reached by its stairs. */
const ON_ROOF_M = 25;
/** A metre to the meter counts for more than one to the panels: its cable is the thick one. */
const TO_METER = 1.5;
/**
 * With more panels than this on one inverter its many copper strings cost more a metre than the one
 * aluminium cable to the meter, down to twice as much.
 */
const FEW_PANELS = 90;
const LEAST_TO_METER = 0.5;

const meterCounts = ({ panelsEach = 0 }: SpotsAsk): number =>
  Math.max(LEAST_TO_METER, (TO_METER * FEW_PANELS) / Math.max(panelsEach, FEW_PANELS));
/** A place names the nearest wall of its roof, up to this far. */
const WALL_NEAR_M = 0.6;
/** What lies under a place of a wall is looked at this far out of it. */
const BELOW_LOOK_M = 0.2;

const DEGREES = 180 / Math.PI;
export const FULL_TURN = 360;
/** The compass way a wall looks. */
export const wallFaceDeg = ({ out }: Pick<CableWall, 'out'>): number =>
  (Math.atan2(out.east, out.north) * DEGREES + FULL_TURN) % FULL_TURN;

/** What a place of a wall is like: its hours of sun a day over the year, and whether something stands before it. */
export interface WallSun {
  readonly hours: number;
  readonly shut: boolean;
}

/** A stretch of a wall already taken, in metres along it. */
export interface TakenWall {
  readonly wall: CableWall;
  readonly from: number;
  readonly to: number;
}

export interface SpotsAsk {
  readonly document: StudioDocument;
  readonly surfaces: CableSurfaces;
  /** What a place is like, `alongM` along a wall over a floor `floorM` high. */
  readonly sunOn: (wall: CableWall, alongM: number, floorM: number) => WallSun;
  /** Where the meter stands; `null` while nobody told. */
  readonly meter: GroundPoint | null;
  /** How many panels each inverter looked at serves; not told: few. */
  readonly panelsEach?: number | undefined;
}

/** The height of the floor before a wall, where a person can stand on it; `null` where none is. */
function floorBefore(
  { surfaces, document }: SpotsAsk,
  wall: CableWall,
  alongM: number,
): number | null {
  const at = plus(wall.from, times(wall.along, alongM));
  const topM = surfaces.floors.find(({ roof }) => roof === wall.roof)?.topM ?? 0;
  const [near, before] = [outBy(at, wall.out, LEVEL_M * 2), outBy(at, wall.out, FRONT_M)];
  const [here, there] = [near, before].map((spot) => floorUnder(surfaces, spot)?.topM ?? 0);
  if (here === undefined || there === undefined || here > topM - HANGS_MOST_M) return null;
  // A step down a metre before the wall leaves no place to stand.
  if (Math.abs(there - here) > LEVEL_M) return null;
  const blocked = objectsOf(document).some((thing) => pointInside(before, thingRing(thing, 0)));
  return blocked ? null : here;
}

export interface WallSpot {
  readonly wall: CableWall;
  readonly alongM: number;
  readonly floorM: number;
  readonly cost: number;
}

/** A place along a wall while it is looked at: `wayM` is its cable to the panels and to the meter. */
interface Middle {
  readonly wall: CableWall;
  readonly alongM: number;
  readonly wayM: number;
}

/** Whether a walkway of the roof below runs right before a row on a wall: the row would stand in its way. */
function walkwayBefore(
  { document }: SpotsAsk,
  wall: CableWall,
  alongM: number,
  wideM: number,
): boolean {
  const place = { at: plus(wall.from, times(wall.along, alongM)), faceDeg: wallFaceDeg(wall) };
  return walksThrough(document, (by) =>
    groundOfBox(place, { wideM: wideM + 2 * by, deepM: 2 * by }, HANGS_DEEP_M),
  ).some((nth) => document.steel?.walks[nth]?.on !== wall.id);
}

/** A place on a wall for a row `wideM` long with its middle there; `null` where it is not free. */
function spotOn(ask: SpotsAsk, { wall, alongM, wayM }: Middle, wideM: number): WallSpot | null {
  const spans = [alongM - wideM / 2, alongM, alongM + wideM / 2];
  const floors = spans.map((along) => floorBefore(ask, wall, along));
  const [floorM = null] = floors;
  if (floorM === null || floors.some((floor) => floor !== floorM)) return null;
  if (floorM > 0 && walkwayBefore(ask, wall, alongM, wideM)) return null;
  const { hours, shut } = ask.sunOn(wall, alongM, floorM);
  const sunny = hours > SUNNY_HOURS ? SUNNY_AS_M : 0;
  const sun = Math.max(0, hours - SHADY_HOURS) * HOUR_AS_M + sunny;
  const more = (shut ? SHUT_AS_M : 0) + (floorM > 0 ? ON_ROOF_M : 0);
  return { wall, alongM, floorM, cost: wayM + sun + more };
}

/** The middles of all places along a wall for a row `wideM` long. */
function middlesOn(ask: SpotsAsk, wall: CableWall, wideM: number, near: GroundPoint): Middle[] {
  const { meter } = ask;
  const room = wall.lengthM - wideM - 2 * CORNER_M;
  if (room < 0) return [];
  const counts = meterCounts(ask);
  return Array.from({ length: Math.ceil(room / LOOK_M) + 1 }, (_, i) => {
    const alongM = CORNER_M + Math.min(i * LOOK_M, room) + wideM / 2;
    const at = plus(wall.from, times(wall.along, alongM));
    const toMeter = meter === null ? 0 : between(at, meter) * counts;
    return { wall, alongM, wayM: between(at, near) + toMeter };
  });
}

/** Whether a row `wideM` long with its middle there lies on nothing that stands on the wall already. */
const isFree = (
  { wall, alongM }: Pick<Middle, 'wall' | 'alongM'>,
  wideM: number,
  taken: readonly TakenWall[],
): boolean =>
  !taken.some(
    (each) =>
      each.wall === wall &&
      each.from < alongM + wideM / 2 - TOUCH_M &&
      each.to > alongM - wideM / 2 + TOUCH_M,
  );
/** Places are kept to the centimetre: two that touch are beside each other. */
const TOUCH_M = 0.03;

/** That very place of a wall for a row `wideM` long; `null` where the row does not fit or cannot hang there. */
export function wallSpotAt(
  ask: SpotsAsk,
  at: Pick<Middle, 'wall' | 'alongM'>,
  wideM: number,
  taken: readonly TakenWall[],
): WallSpot | null {
  const ends = [at.alongM - wideM / 2, at.wall.lengthM - at.alongM - wideM / 2];
  const fits = ends.every((roomM) => roomM >= CORNER_M - TOUCH_M);
  return fits && isFree(at, wideM, taken) ? spotOn(ask, { ...at, wayM: 0 }, wideM) : null;
}

/** The walls with the least way each can cost, the shortest first. */
function wallsByWay(ask: SpotsAsk, near: GroundPoint) {
  const { surfaces, meter } = ask;
  const counts = meterCounts(ask);
  const farM = (at: GroundPoint, { from, to }: CableWall) =>
    between(nearestOnSegment(at, from, to), at);
  return surfaces.walls
    .map((wall) => ({
      wall,
      leastM: farM(near, wall) + (meter === null ? 0 : farM(meter, wall) * counts),
    }))
    .sort((a, b) => a.leastM - b.leastM);
}

/** The best free place for a row `wideM` long; `null` where no wall has the room. */
export function bestWallSpot(
  ask: SpotsAsk,
  near: GroundPoint,
  wideM: number,
  taken: readonly TakenWall[],
): WallSpot | null {
  let best: WallSpot | null = null;
  // Past the best cost so far no way is short enough to win: the walls and the places after it are left out.
  const wins = (cost: number) => best === null || cost < best.cost;
  for (const { wall, leastM } of wallsByWay(ask, near)) {
    if (!wins(leastM)) break;
    const middles = middlesOn(ask, wall, wideM, near).filter(
      (middle) => wins(middle.wayM) && isFree(middle, wideM, taken),
    );
    for (const middle of middles.sort((a, b) => a.wayM - b.wayM)) {
      if (!wins(middle.wayM)) break;
      const spot = spotOn(ask, middle, wideM);
      if (spot !== null && wins(spot.cost)) best = spot;
    }
  }
  return best;
}

/** A box `highM` high at a place on a wall. */
export const hungAt = ({ wall, floorM }: WallSpot, alongM: number, highM: number): WirePlace => ({
  on: 'wall',
  roof: wall.id,
  at: plus(wall.from, times(wall.along, alongM)),
  upM: Math.max(HANGS_M, floorM > 0 ? 0 : highM / 2),
  faceDeg: wallFaceDeg(wall),
  setBy: 'system',
});

/** The way along a wall that goes to the right, as a person who stands before it sees it: 1 or -1. */
export const rightAlong = ({ out, along }: CableWall): 1 | -1 =>
  dot({ east: out.north, north: -out.east }, along) > 0 ? -1 : 1;

/** The wall a place names: the nearest one of its roof within 60 cm; `null` where it has none any more. */
export function wallOfPlace(
  { walls }: Pick<CableSurfaces, 'walls'>,
  place: Extract<WirePlace, { readonly on: 'wall' | 'inside' }>,
): { readonly wall: CableWall; readonly alongM: number; readonly at: GroundPoint } | null {
  let best: { wall: CableWall; alongM: number; at: GroundPoint; far: number } | null = null;
  for (const wall of walls) {
    if (wall.id !== place.roof) continue;
    const at = nearestOnSegment(place.at, wall.from, wall.to);
    const far = between(at, place.at);
    if (far <= WALL_NEAR_M && (best === null || far < best.far)) {
      best = { wall, alongM: dot(minus(at, wall.from), wall.along), at, far };
    }
  }
  return best;
}

/** A box on a wall with the floor it hangs over: a roof's top, or the ground; `null` where its wall is gone. */
export function floorOfHung(
  surfaces: CableSurfaces,
  place: Extract<WirePlace, { readonly on: 'wall' | 'inside' }>,
) {
  const found = wallOfPlace(surfaces, place);
  if (found === null) return null;
  return { ...found, ...wallFootAt(surfaces, found.wall, found.at) };
}

/** What a wall stands over at one of its places, seen from outside: a lower roof's top, or the ground. */
export function wallFootAt(surfaces: CableSurfaces, wall: CableWall, at: GroundPoint) {
  const under = floorUnder(surfaces, outBy(at, wall.out, BELOW_LOOK_M));
  const floor = under === null || under.roof === wall.roof ? null : under;
  return { floor, floorM: floor?.upAt(at) ?? 0 };
}
