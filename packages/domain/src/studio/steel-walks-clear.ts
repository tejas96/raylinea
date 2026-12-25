import type { GroundPoint } from './ground';
import { distanceToSegment, pointInside, segmentsCross } from './roof-shape';
import {
  nearOf,
  offRing,
  samplesOf,
  sidesOf,
  stretchesApart,
  stretchOffRing,
  type WalkRoof,
  type WalkSite,
} from './steel-walks-site';

/**
 * Where a walkway's point stands clear: on the roof, in from its walls, off the rows, round
 * tanks and hatches with a person's room, and away from what breaks under a foot. A stretch asks only what
 * passes near it, so a lane on a roof of thousands of rows reads the two rows beside it.
 */

/** What a lane keeps clear of, and by how much. */
export interface LaneRoom {
  readonly halfM: number;
  /** A person's room round a tank or a hatch. */
  readonly clearM: number;
  /** From a fragile sheet or a skylight; 0 for a staging, which spans them. */
  readonly fragileM: number;
}

/** A point stands clear: on the roof, in from its walls, off rows, things and fragile places. */
export function clearAt(
  at: GroundPoint,
  roof: WalkRoof,
  site: Pick<WalkSite, 'rows' | 'things'>,
  room: LaneRoom,
): boolean {
  if (!pointInside(at, roof.ring)) return false;
  const sides = sidesOf(roof.ring);
  if (
    sides.some(
      ([a, b], side) => distanceToSegment(at, a, b) < (roof.wallIn[side] ?? 0) + room.halfM,
    )
  )
    return false;
  if (site.rows.some((row) => row.on === roof.id && offRing(at, row.ring) < room.halfM))
    return false;
  if (
    site.things.some(
      (thing) => thing.on === roof.id && offRing(at, thing.ring) < room.halfM + room.clearM,
    )
  )
    return false;
  return roof.fragile.every((ring) => offRing(at, ring) >= room.halfM + room.fragileM);
}

/**
 * Whether a point of the stretch from `a` to `b` stands clear (`clearAt`), asking only what passes nearer
 * the stretch than its room: nothing farther can keep a point of it from standing clear. A stretch inside
 * the roof, clear of its walls, with nothing that near, stands clear all along.
 */
export function clearNear(
  a: GroundPoint,
  b: GroundPoint,
  roof: WalkRoof,
  site: Pick<WalkSite, 'rows' | 'things'>,
  room: LaneRoom,
): (at: GroundPoint) => boolean {
  const near = <Item extends { readonly ring: readonly GroundPoint[] }>(
    items: readonly Item[],
    reachM: number,
  ) => nearOf(items, [a, b], reachM).filter((item) => stretchOffRing(a, b, item.ring) < reachM);
  const rows = near(
    site.rows.filter((row) => row.on === roof.id),
    room.halfM,
  );
  const things = near(
    site.things.filter((thing) => thing.on === roof.id),
    room.halfM + room.clearM,
  );
  const fragile = near(
    roof.fragile.map((ring) => ({ ring })),
    room.halfM + room.fragileM,
  ).map((one) => one.ring);
  const inside =
    pointInside(a, roof.ring) &&
    sidesOf(roof.ring).every(
      ([c, d], side) =>
        !segmentsCross(a, b, c, d) &&
        stretchesApart(a, b, c, d) >= (roof.wallIn[side] ?? 0) + room.halfM,
    );
  if (inside && rows.length + things.length + fragile.length === 0) return () => true;
  const here = { ...roof, fragile };
  return (at) => clearAt(at, here, { rows, things }, room);
}

const SAMPLE_M = 0.5;

/** A line lies on its roof, each point of it at least `inM` in from the walls. */
export const lineOnRoof = (line: readonly GroundPoint[], roof: WalkRoof, inM: number): boolean =>
  samplesOf(line, SAMPLE_M).every(
    (at) =>
      pointInside(at, roof.ring) &&
      sidesOf(roof.ring).every(
        ([a, b], side) => distanceToSegment(at, a, b) - (roof.wallIn[side] ?? 0) >= inM,
      ),
  );
