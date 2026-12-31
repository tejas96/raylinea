import { type GroundPoint, savedPoint } from './ground';
import type { HandRound, HandSegment } from './panel-work-hand';
import type { RowSideKey } from './row-hand';

/**
 * How far each side of a row in hand stands from what is next to it: the roof's
 * edge, another row, a thing. A person reads the four as the row moves, and types one to set it.
 */

const SLACK_M = 1e-6;

/** The four sides of a row, as a person looks at it the way its low edge looks. */
const ROW_SIDES: readonly RowSideKey[] = ['left', 'right', 'front', 'back'];

/** How far a side stands from what is next to it, and the line that shows it. */
export interface RowDistance {
  readonly side: RowSideKey;
  readonly metres: number;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  /** The way that side looks, one metre long. */
  readonly way: GroundPoint;
}

/** Read from the side's middle, unless another part of it stands nearer by more than this. */
const NEARER_M = 0.05;
/** Rays from these places of a side: what is next to any part of it counts. */
const RAYS = [0, -0.98, 0.98, -0.5, 0.5] as const;

/** How far a ray goes until it meets a line; `null` where it does not. */
export function rayMeets(from: GroundPoint, way: GroundPoint, [a, b]: HandSegment): number | null {
  const [e, n] = [b.east - a.east, b.north - a.north];
  const cross = way.east * n - way.north * e;
  if (Math.abs(cross) < SLACK_M) return null;
  const [de, dn] = [a.east - from.east, a.north - from.north];
  const far = (de * n - dn * e) / cross;
  const along = (de * way.north - dn * way.east) / cross;
  return far >= -SLACK_M && along >= -SLACK_M && along <= 1 + SLACK_M ? Math.max(0, far) : null;
}

/** The distance from each side of a row at `middle` to the first thing, row or edge it meets. */
export function rowDistancesOf(round: HandRound, middle: GroundPoint): readonly RowDistance[] {
  const { axes, halfU, halfV, walls } = round;
  const away = (way: GroundPoint, by: number) => ({ east: way.east * by, north: way.north * by });
  const looks: Readonly<
    Record<
      RowSideKey,
      {
        readonly way: GroundPoint;
        readonly out: number;
        readonly run: GroundPoint;
        readonly half: number;
      }
    >
  > = {
    left: { way: away(axes.along, -1), out: halfU, run: axes.back, half: halfV },
    right: { way: axes.along, out: halfU, run: axes.back, half: halfV },
    front: { way: away(axes.back, -1), out: halfV, run: axes.along, half: halfU },
    back: { way: axes.back, out: halfV, run: axes.along, half: halfU },
  };
  return ROW_SIDES.flatMap((side): RowDistance[] => {
    const { way, out, run, half } = looks[side];
    let best: RowDistance | null = null;
    for (const ray of RAYS) {
      const from = {
        east: middle.east + way.east * out + run.east * half * ray,
        north: middle.north + way.north * out + run.north * half * ray,
      };
      for (const wall of walls) {
        const metres = rayMeets(from, way, wall);
        if (metres === null || (best !== null && metres >= best.metres - NEARER_M)) continue;
        const to = { east: from.east + way.east * metres, north: from.north + way.north * metres };
        best = { side, metres, from, to, way };
      }
    }
    return best === null ? [] : [best];
  });
}

/** The row's middle once one of its distances is typed: it moves along that side's own way. */
export function rowAtDistance(
  middle: GroundPoint,
  distance: RowDistance,
  metres: number,
): GroundPoint {
  const { way } = distance;
  const by = distance.metres - metres;
  return savedPoint({ east: middle.east + way.east * by, north: middle.north + way.north * by });
}
