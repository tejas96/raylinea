import type { Roof } from './document';
import type { GroundPoint } from './ground';
import type { BuildingScanFit } from './roof-buildings';
import type { SiteBuilding, SiteLineUp } from './site-data';
import { coverAt, type Outline, outlinesOf, samplesOf } from './site-outline-cover';
import { roofDataReadsOf, roofScanRangeOf, type SiteGrids } from './site-roof-reads';

/**
 * Where the scan sees each drawn building: the one shift, within 5 m of where it
 * stands, that puts the most of its roofs on the scan's building outlines, with the map where the
 * line-up laid it — so a roof traced on the leaning sky picture finds its true spot. A building the
 * scan sees past 5 m is said to stand beyond the reach and is not moved: a move to the edge would
 * walk it 5 m a press. Worked in the studio's Web Worker: a campus asks it of every building at
 * once.
 */

/** A building is looked for this far round where it stands, first in half metres, then in 10 cm. */
export const SCAN_REACH_M = 5;
const COARSE_STEP_M = 0.5;
const FINE_STEP_M = 0.1;
/** A shift must cover this much more than where it stands, and move it this far, to be one. */
const BETTER_BY = 1.05;
const MOVE_MIN_M = 0.1;
const CM = 100;

const toCm = (metres: number) => Math.round(metres * CM) / CM;

interface Tried extends GroundPoint {
  readonly cover: number;
}

/** Every shift on a square of `reach` round `middle`, `step` apart, within the scan's reach. */
function shiftsRound(middle: GroundPoint, reach: number, step: number): GroundPoint[] {
  const steps = Math.round(reach / step);
  const shifts: GroundPoint[] = [];
  for (let i = -steps; i <= steps; i += 1) {
    for (let j = -steps; j <= steps; j += 1) {
      const shift = { east: middle.east + i * step, north: middle.north + j * step };
      if (Math.hypot(shift.east, shift.north) <= SCAN_REACH_M + 1e-9) shifts.push(shift);
    }
  }
  return shifts;
}

/**
 * The shift that covers the most: the middle of those that tie, so a roof sits centred on its
 * building; where that middle falls between two places, the tied shift nearest it.
 */
function bestOf(tried: readonly Tried[], coverOf: (shift: GroundPoint) => number): Tried {
  const most = Math.max(0, ...tried.map((one) => one.cover));
  const tied = tried.filter((one) => one.cover === most && most > 0);
  if (tied.length === 0) return { east: 0, north: 0, cover: 0 };
  const centre = {
    east: tied.reduce((sum, one) => sum + one.east, 0) / tied.length,
    north: tied.reduce((sum, one) => sum + one.north, 0) / tied.length,
  };
  if (coverOf(centre) >= most) return { ...centre, cover: most };
  const away = (one: GroundPoint) => Math.hypot(one.east - centre.east, one.north - centre.north);
  return tied.reduce((a, b) => (away(b) < away(a) ? b : a));
}

/**
 * Whether the scan's building stands farther off than the reach: the roofs lie under half on any
 * scan building where they stand, and the best shift stands at the edge of the reach and covers
 * more a step past it — a move to the edge would only walk them part way. Roofs that lie on a
 * building where they stand are never past the reach.
 */
function pastReach(best: Tried, coverOf: (shift: GroundPoint) => number, onHere: boolean): boolean {
  if (onHere) return false;
  const far = Math.hypot(best.east, best.north);
  if (best.cover === 0 || far < SCAN_REACH_M - COARSE_STEP_M) return false;
  const out = (far + COARSE_STEP_M) / far;
  return coverOf({ east: best.east * out, north: best.north * out }) > best.cover;
}

/**
 * The best shift for one building's sample points: `null` where none beats where it stands, or
 * where the scan's building stands past the reach.
 */
function scanShiftOf(
  points: readonly GroundPoint[],
  outlines: readonly Outline[],
): Pick<BuildingScanFit, 'shift' | 'beyondReach' | 'cover'> {
  const coverOf = (shift: GroundPoint) => coverAt(points, outlines, shift);
  const here = coverOf({ east: 0, north: 0 });
  const tryAll = (shifts: readonly GroundPoint[]) =>
    shifts.map((shift) => ({ ...shift, cover: coverOf(shift) }));
  const coarse = bestOf(
    tryAll(shiftsRound({ east: 0, north: 0 }, SCAN_REACH_M, COARSE_STEP_M)),
    coverOf,
  );
  const best = bestOf(tryAll(shiftsRound(coarse, COARSE_STEP_M, FINE_STEP_M)), coverOf);
  const share = (count: number) => (points.length === 0 ? 0 : count / points.length);
  if (pastReach(best, coverOf, here >= points.length / 2))
    return { shift: null, beyondReach: true, cover: share(here) };
  const far = Math.hypot(best.east, best.north);
  if (best.cover <= here * BETTER_BY || best.cover === 0 || far < MOVE_MIN_M) {
    return { shift: null, beyondReach: false, cover: share(here) };
  }
  return {
    shift: { east: toCm(best.east), north: toCm(best.north) },
    beyondReach: false,
    cover: share(best.cover),
  };
}

const NO_FIT = { shift: null, beyondReach: false, cover: 0 } as const;

/** A sure fit lays this share of its building or more on a scan building. */
const SURE_COVER = 0.9;

/**
 * Where the system may move a building: its fit's shift when the fit is sure — a
 * clear read in every roof on its ground, within the reach, and 90 % or more of it on a scan
 * building there; else `null`, and the building stays where it is drawn.
 */
export function sureShiftOf(
  fit: Pick<BuildingScanFit, 'shift' | 'beyondReach' | 'cover' | 'reads'>,
  ground: readonly string[],
): GroundPoint | null {
  if (fit.shift === null || fit.beyondReach || fit.cover < SURE_COVER) return null;
  const clear = ground.every((id) => {
    const read = fit.reads[id];
    return read?.kind === 'roof' && read.clear;
  });
  return clear ? fit.shift : null;
}

/**
 * Each building's fit: its shift onto the scan, and what the height map reads in each of its roofs
 * there. `buildings` holds each building's roofs on the ground (which the outline search uses) and
 * all its roofs (which are read).
 */
export function scanFitsOf(input: {
  readonly buildings: readonly {
    readonly ground: readonly Pick<Roof, 'id' | 'corners'>[];
    readonly members: readonly Pick<Roof, 'id' | 'corners'>[];
  }[];
  readonly outlines: readonly SiteBuilding['outline'][];
  readonly grids: SiteGrids;
  readonly lineUp: SiteLineUp;
}): BuildingScanFit[] {
  const { lineUp } = input;
  const outlines = outlinesOf(input.outlines, lineUp);
  return input.buildings.map((building) => {
    const { shift, beyondReach, cover } =
      outlines.length === 0 ? NO_FIT : scanShiftOf(samplesOf(building.ground), outlines);
    const by = shift ?? { east: 0, north: 0 };
    const placed = building.members.map((roof) => ({
      id: roof.id,
      corners: roof.corners.map((c) => ({ east: c.east + by.east, north: c.north + by.north })),
    }));
    const ranges = Object.fromEntries(
      placed.flatMap((roof) => {
        const range = roofScanRangeOf(roof.corners, input.grids, lineUp);
        return range === null ? [] : [[roof.id, range]];
      }),
    );
    const reads = roofDataReadsOf(placed, input.grids, lineUp);
    return { shift, beyondReach, cover, reads, ranges };
  });
}
