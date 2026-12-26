import type { Coordinate } from '../format/areas';
import type { Roof } from './document';
import type { GroundPoint } from './ground';
import type { NoBetter, RoomFor } from './objects-copies';
import { roofKindOf } from './roof-kind';
import { pointInside } from './roof-shape';
import { objectKeepClearOf, type SiteObject } from './site-objects';
import { sunAt } from './sun';

/**
 * Best spot (frame 16): for a thing that can move, the place on its roof where its
 * shadow falls on the roof least over a year — the 21st of each month, every hour from 8:00 to
 * 17:00 — kept a half-size and its keep-clear gap in from the roof's edge.
 */

/** A thing's shade on one roof: where it stands, its height above its foot, the roof's outline, the sun. */
interface ShadeInput {
  readonly at: GroundPoint;
  readonly heightM: number;
  readonly roof: readonly GroundPoint[];
  readonly place: Coordinate;
  readonly year: number;
}

/** The roof is tried every this many metres. */
const STEP_M = 0.5;
/** A spot is offered only where its shade is under this share of the shade the thing casts now. */
const BETTER_SHARE = 0.9;

interface Sun {
  readonly e: number;
  readonly n: number;
  readonly runPerM: number;
}

function sunsOfYear(place: Coordinate, year: number): Sun[] {
  const suns: Sun[] = [];
  const shiftH = place.longitude / 15;
  for (let month = 0; month < 12; month += 1) {
    for (let hour = 8; hour <= 17; hour += 1) {
      const sun = sunAt(place, Date.UTC(year, month, 21) + (hour - shiftH) * 3_600_000);
      if (sun.elevationDegrees <= 2) continue;
      const az = (sun.azimuthDegrees * Math.PI) / 180;
      suns.push({
        e: Math.sin(az),
        n: Math.cos(az),
        runPerM: 1 / Math.tan((sun.elevationDegrees * Math.PI) / 180),
      });
    }
  }
  return suns;
}

/**
 * How much of its roof a thing at `at` shades over the year: its shadow's samples on the roof, counted no
 * farther than `most`.
 */
function shadeOn(
  at: GroundPoint,
  input: ShadeInput,
  suns: readonly Sun[],
  most = Number.POSITIVE_INFINITY,
): number {
  let shade = 0;
  for (const sun of suns) {
    if (shade >= most) return shade;
    const reach = input.heightM * sun.runPerM;
    for (let d = STEP_M; d <= reach; d += STEP_M) {
      if (pointInside({ east: at.east - sun.e * d, north: at.north - sun.n * d }, input.roof))
        shade += 1;
    }
  }
  return shade;
}

/** Every place tried on a roof: one each `STEP_M`, over the box round its outline. */
function placesOver(roof: readonly GroundPoint[]): readonly GroundPoint[] {
  const east = roof.map((p) => p.east);
  const north = roof.map((p) => p.north);
  const places: GroundPoint[] = [];
  for (let e = Math.min(...east); e <= Math.max(...east); e += STEP_M) {
    for (let n = Math.min(...north); n <= Math.max(...north); n += STEP_M) {
      places.push({ east: e, north: n });
    }
  }
  return places;
}

/** Where a thing shades its roof least: a better place, or why there is none. */
export type BestSpot =
  | { readonly kind: 'at'; readonly at: GroundPoint }
  | { readonly kind: NoBetter };

/**
 * The best spot on the roof for a thing, its keep-clear gap round it. `roomFor` says what stands in the
 * way, and is asked only where the shade is less than the least so far.
 */
export function bestSpotOf(
  thing: SiteObject,
  roof: readonly GroundPoint[],
  { place, year, roomFor }: Pick<ShadeInput, 'place' | 'year'> & { readonly roomFor: RoomFor },
): BestSpot {
  const gapM = objectKeepClearOf(thing);
  const input: ShadeInput = { at: thing.at, heightM: thing.height.metres, roof, place, year };
  const suns = sunsOfYear(place, year);
  const places = placesOver(roof).filter((at) => pointInside(at, roof));
  const noRoomAt = (at: GroundPoint) => roomFor({ ...thing, at }, gapM);
  let least = shadeOn(input.at, input, suns) * BETTER_SHARE;
  let best: GroundPoint | null = null;
  let isTaken = false;
  for (const at of places) {
    const shade = shadeOn(at, input, suns, least);
    if (shade >= least) continue;
    const none = noRoomAt(at);
    if (none === null) {
      best = at;
      least = shade;
    } else if (none === 'taken') isTaken = true;
  }
  if (best !== null) return { kind: 'at', at: best };
  if (isTaken) return { kind: 'taken' };
  return { kind: places.some((at) => noRoomAt(at) === null) ? 'here' : 'no_room' };
}

/** The share of one roof's sun a thing takes, with the year's suns worked out once. */
function takenWith(input: ShadeInput, suns: readonly Sun[]): number {
  const cells = placesOver(input.roof).filter((at) => pointInside(at, input.roof)).length;
  if (cells === 0 || suns.length === 0) return 0;
  return Math.min(1, shadeOn(input.at, input, suns) / (cells * suns.length));
}

/**
 * The share of the roof's sun over a year a thing takes (frame 14, the bar's Sun line):
 * the hours its shadow lies on the roof, over the hours of sun the whole roof gets — each sampled
 * every half metre. Shade the roof already has is not taken off, so it reads a little high there.
 */
export function sunTakenOf(input: ShadeInput): number {
  return takenWith(input, sunsOfYear(input.place, input.year));
}

/** A thing anywhere — on a roof, on the ground beside one, found by the scan — and the roofs. */
export interface SunTakenInput {
  readonly at: GroundPoint;
  /** Where its foot stands, above the datum the roofs' levels are measured from, and its height. */
  readonly footM: number;
  readonly heightM: number;
  /** The roof it stands on, by its place in the design; `null` on the ground. */
  readonly on: number | null;
  readonly roofs: readonly Roof[];
  /** Each roof's top above the datum, in the design's order (`RoofScene.levels`). */
  readonly levels: readonly { readonly topM: number }[];
  readonly place: Coordinate;
  readonly year: number;
}

/**
 * The Sun line's share (frames 14 and 15): the most of any one roof's yearly sun the
 * thing takes. On its own roof all of it shades that roof, on a slope too; any other roof only
 * the part of it above that roof's top can shade, so a tree no taller than a roof takes none of
 * it. A hole is not a roof of its own.
 */
export function sunTakenMostOf(input: SunTakenInput): number {
  const suns = sunsOfYear(input.place, input.year);
  let most = 0;
  input.roofs.forEach((roof, i) => {
    if (roofKindOf(roof) === 'hole') return;
    const top = input.levels[i]?.topM ?? Number.POSITIVE_INFINITY;
    const heightM = i === input.on ? input.heightM : input.footM + input.heightM - top;
    if (heightM <= 0) return;
    const roofInput = { ...input, heightM, roof: roof.corners };
    most = Math.max(most, takenWith(roofInput, suns));
  });
  return most;
}
