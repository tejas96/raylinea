import { boxShared, type GroundPoint, ringBox } from './ground';
import { distanceToSegment, pointInside } from './roof-shape';
import { walkFloorStands } from './steel-walks-kinds';
import {
  minus,
  moved,
  nearestOn,
  nearOf,
  rightOf,
  samplesOf,
  sidesOf,
  unit,
  type WalkRoof,
  type WalkRow,
  type WalkSite,
  type WalkStand,
  type WalkThing,
} from './steel-walks-site';

/**
 * Cleaning reach: a panel is in reach when each of its corners lies within the reach of
 * a walkway's edge, or of the floor round its own row where a person may stand on it (a concrete floor,
 * never a sheet, a fragile roof or a cover). A tall frame's panels stand out of reach from the floor.
 */

/** Floor round a row is stood on this far out from its edge, a sample every this far. */
const FLOOR_OUT_M = 0.3;
const FLOOR_STEP_M = 0.5;

/** The floor a person may stand on round a row: points just outside its edges, on the roof, clear of things. */
function floorRound(
  row: WalkRow,
  roof: WalkRoof,
  rows: readonly WalkRow[],
  things: readonly WalkThing[],
) {
  if (!walkFloorStands(roof) || row.tall) return [];
  // A floor point stands FLOOR_OUT_M off the row: only a row or a thing whose box comes that near holds it.
  const others = nearOf(rows, row.ring, FLOOR_OUT_M).filter(
    (other) => other.on === row.on && other.id !== row.id,
  );
  const near = nearOf(things, row.ring, FLOOR_OUT_M).filter((thing) => thing.on === row.on);
  const blocked = (at: GroundPoint) =>
    !pointInside(at, roof.ring) ||
    others.some((other) => pointInside(at, other.ring)) ||
    near.some((thing) => pointInside(at, thing.ring));
  return sidesOf(row.ring).flatMap(([a, b]) => {
    // The row's corners go round the right way or the left: step away from its middle either way.
    const out = rightOf(unit(minus(b, a)));
    const middle = row.ring.reduce(
      (sum, p) => ({ east: sum.east + p.east / 4, north: sum.north + p.north / 4 }),
      { east: 0, north: 0 },
    );
    const sign =
      out.east * (a.east - middle.east) + out.north * (a.north - middle.north) >= 0 ? 1 : -1;
    return samplesOf([a, b], FLOOR_STEP_M)
      .map((at) => moved(at, out, FLOOR_OUT_M * sign))
      .filter((at) => !blocked(at));
  });
}

export interface RowReach {
  readonly row: string;
  readonly panels: number;
  readonly inReach: number;
}

/** A corner lies within `reachM` of a place a person may stand: a walkway's edge or the floor. */
function reaches(
  at: GroundPoint,
  floor: readonly GroundPoint[],
  stands: readonly WalkStand[],
  reachM: number,
): boolean {
  return (
    floor.some((spot) => Math.hypot(at.east - spot.east, at.north - spot.north) <= reachM) ||
    stands.some((stand) => Math.max(0, nearestOn(stand.line, at).off - stand.halfM) <= reachM)
  );
}

/** The floor a person may stand on round each row, by its id: it never changes with the walkways. */
export type WalkFloors = ReadonlyMap<string, readonly GroundPoint[]>;

/** The floor round each of the site's rows, worked out once for every count of reach that reads it. */
export function walkFloorsOf(site: Pick<WalkSite, 'roofs' | 'rows' | 'things'>): WalkFloors {
  const roofs = new Map(site.roofs.map((roof) => [roof.id, roof]));
  return new Map(
    site.rows.map((row) => {
      const roof = roofs.get(row.on);
      return [row.id, roof === undefined ? [] : floorRound(row, roof, site.rows, site.things)];
    }),
  );
}

/** Each row's panels, and how many of them lie in reach of the floor and the walkways given. */
export function walkReachOf(
  site: Pick<WalkSite, 'roofs' | 'rows' | 'things'>,
  stands: readonly WalkStand[],
  reachM: number,
  floors: WalkFloors = walkFloorsOf(site),
): readonly RowReach[] {
  return site.rows.map((row) => {
    const floor = floors.get(row.id) ?? [];
    const box = ringBox(row.ring, reachM + 2);
    // A walkway's whole width is boxed, not its corners: a long one beside the row's middle reaches it.
    const near = stands.filter(
      (stand) => stand.on === row.on && boxShared(box, ringBox(stand.line, stand.halfM)) !== null,
    );
    const inReach = row.panels.filter((corners) =>
      corners.every((corner) => reaches(corner, floor, near, reachM)),
    ).length;
    return { row: row.id, panels: row.panels.length, inReach };
  });
}

/** Panels in reach, in all. */
export const panelsInReach = (reach: readonly RowReach[]): number =>
  reach.reduce((sum, row) => sum + row.inReach, 0);

/** A walkway's line lies in no thing and on its roof: each point of it this far inside, at least. */
export function lineOnRoof(line: readonly GroundPoint[], roof: WalkRoof, inM: number): boolean {
  return samplesOf(line, FLOOR_STEP_M).every(
    (at) => pointInside(at, roof.ring) && offRingInside(at, roof) >= inM,
  );
}
/** How far a point inside a roof stands from its nearest side, less that side's wall. */
function offRingInside(at: GroundPoint, roof: WalkRoof): number {
  return sidesOf(roof.ring).reduce((least, [a, b], side) => {
    const far = distanceToSegment(at, a, b) - (roof.wallIn[side] ?? 0);
    return Math.min(least, far);
  }, Number.POSITIVE_INFINITY);
}
