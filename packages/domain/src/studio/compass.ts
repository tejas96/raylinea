import type { GroundPoint } from './ground';
import { cornerAfter, twiceSignedArea } from './roof-shape';

/**
 * The compass a roof's slope and a side are named by: eight ways. A side or
 * a face is said to face one of them; its exact bearing is stored and shown beside the word.
 */

const FULL_TURN = 360;
const HALF_TURN = 180;
const RADIANS = Math.PI / 180;

/** The compass's eight ways, clockwise from north. */
export const COMPASS_WAYS = [
  'north',
  'north_east',
  'east',
  'south_east',
  'south',
  'south_west',
  'west',
  'north_west',
] as const;
export type CompassWay = (typeof COMPASS_WAYS)[number];

/** The compass way nearest a bearing in degrees clockwise from north. */
export function compassOf(bearingDeg: number): CompassWay {
  const step = FULL_TURN / COMPASS_WAYS.length;
  const turned = ((bearingDeg % FULL_TURN) + FULL_TURN) % FULL_TURN;
  return COMPASS_WAYS[Math.round(turned / step) % COMPASS_WAYS.length] as CompassWay;
}

/** The bearing the equator lies in from a place: south above it, north below it. */
export function equatorBearing(latitude: number): number {
  return latitude >= 0 ? HALF_TURN : 0;
}

/** The bearing side `side` looks out to, across itself, in degrees clockwise from north. */
export function sideBearing(corners: readonly GroundPoint[], side: number): number {
  const from = corners[side] as GroundPoint;
  const to = cornerAfter(corners, side);
  // Outward is to the right of an anticlockwise side's way.
  const sign = twiceSignedArea(corners) >= 0 ? 1 : -1;
  const east = sign * (to.north - from.north);
  const north = -sign * (to.east - from.east);
  return (Math.atan2(east, north) / RADIANS + FULL_TURN) % FULL_TURN;
}
