import type { GroundPoint } from './ground';
import type { SteelWalk } from './steel-ground';
import type { WalkId } from './steel-ids';
import type { LaneRoom } from './steel-walks-clear';
import { walkLanesOf } from './steel-walks-drafts';
import { laneSharedM, rowLanesOf, type WalkLane, type WalkWhy } from './steel-walks-lanes';
import { apart, WALK_MEETS_M, type WalkRoof, type WalkSite } from './steel-walks-site';

/**
 * Where a walkway the design has runs, named as the offer named it: from a place
 * people come up, or along the lane among its roof's rows it was offered on.
 */

/**
 * Where a walkway runs. `door`: a way in out of a roof door or a hatch, any other starting at a way up;
 * `ridge`: behind the rows of a two-sided roof, so along its ridge. `why` is `null` for a walkway drawn
 * by hand along no lane: `rows` is then the row nearest it, where one is near.
 */
export interface WalkWhere {
  readonly why: WalkWhy | null;
  readonly rows: readonly number[];
  readonly door: boolean;
  readonly ridge: boolean;
}

/** The roofs with two sides to a ridge. */
const TWO_SIDED: ReadonlySet<string> = new Set([
  'gable',
  'hip',
  'butterfly',
  'mansard',
  'gambrel',
  'monitor',
  'sawtooth',
]);

/** A piece of a walkway lies along a lane for half its own length at least: less only passes its end. */
function runsAlong(piece: WalkLane, lane: WalkLane, halfM: number): boolean {
  const shared = laneSharedM(piece, lane, halfM);
  const [from, to] = piece.line as [GroundPoint, GroundPoint];
  return shared > 0 && shared >= apart(from, to) / 2;
}

/** A path behind the rows of a two-sided roof runs along its ridge. */
export const walkAlongRidge = (why: WalkWhy | null, roof: WalkRoof | undefined): boolean =>
  why === 'behind' && roof !== undefined && TWO_SIDED.has(roof.shape);

/** The place people come up on a roof that stands nearest a point, within a walkway's reach of it. */
function upNear(site: WalkSite, on: string, at: GroundPoint): WalkSite['ups'][number] | undefined {
  const [near] = site.ups
    .filter((one) => one.on === on && apart(one.at, at) <= WALK_MEETS_M)
    .sort((a, b) => apart(a.at, at) - apart(b.at, at));
  return near;
}

/**
 * Where each walkway runs, by its id, as it was offered: a floor walkway that starts where people come
 * up is that way in; any other lies along the first lane of its roof it runs beside, as the offer took
 * the first of lanes alike (`room`: the lanes' as offered). A walkway along no lane, or one drawn by hand
 * that only passes a lane's end, is left out.
 */
export function walkPlacesOf(
  walks: readonly SteelWalk[],
  site: WalkSite,
  room: LaneRoom,
): ReadonlyMap<WalkId, WalkWhere> {
  const lanes = new Map<string, readonly WalkLane[]>();
  const lanesOn = (roof: WalkRoof) => {
    const known = lanes.get(roof.id) ?? rowLanesOf(roof, site, room);
    lanes.set(roof.id, known);
    return known;
  };
  const places = new Map<WalkId, WalkWhere>();
  for (const walk of walks) {
    const [first] = walk.line;
    const up =
      walk.heightM === undefined && first !== undefined ? upNear(site, walk.on, first) : undefined;
    if (up !== undefined) {
      places.set(walk.id, { why: 'way_in', rows: [], door: up.door, ridge: false });
      continue;
    }
    const roof = site.roofs.find((one) => one.id === walk.on);
    if (roof === undefined) continue;
    const pieces = walkLanesOf([walk]);
    const lane = lanesOn(roof).find((one) =>
      pieces.some((piece) => runsAlong(piece, one, room.halfM)),
    );
    if (lane === undefined) continue;
    const ridge = walkAlongRidge(lane.why, roof);
    places.set(walk.id, { why: lane.why, rows: lane.rows, door: false, ridge });
  }
  return places;
}
