import type { GroundBox, GroundPoint } from './ground';

/** The roofs' ground and their tallest top, in metres on the site's ground. */
export interface RoofsBox extends GroundBox {
  readonly tallestM: number;
}

/** A square of the ground round a middle: where the sun's shadows fall. */
export interface ShadowBox {
  readonly east: number;
  readonly north: number;
  readonly halfM: number;
}

/**
 * With no scan, the roofs' own box with room for their tallest shadow round it, within these, so
 * the shadow map's pixels are spent on the house and its walls stay smooth.
 */
const HALF_MIN_M = 12;
const HALF_MAX_M = 60;
const ROOM_M = 4;

/**
 * Where the sun's shadows fall (S2.5, H14): the whole scan, so a far neighbour's
 * shadow reaches the house as the chart says it does; with no scan, round the roofs; with neither,
 * round the pin. The scan's box is where the scene draws it — moved with the map's line-up.
 */
export function shadowBoxOf(roofs: RoofsBox | null, scan: GroundBox | null): ShadowBox {
  if (scan !== null) {
    return {
      east: (scan.west + scan.east) / 2,
      north: (scan.south + scan.north) / 2,
      halfM: Math.max(scan.east - scan.west, scan.north - scan.south) / 2,
    };
  }
  if (roofs === null) return { east: 0, north: 0, halfM: HALF_MAX_M };
  const halfM =
    Math.hypot(roofs.east - roofs.west, roofs.north - roofs.south) / 2 + roofs.tallestM + ROOM_M;
  return {
    east: (roofs.west + roofs.east) / 2,
    north: (roofs.south + roofs.north) / 2,
    halfM: Math.min(HALF_MAX_M, Math.max(HALF_MIN_M, halfM)),
  };
}

/** The ground the view looks at: its middle, and how far round it the view shows. */
export interface GroundSeen {
  readonly east: number;
  readonly north: number;
  readonly radiusM: number;
}

/** The box reaches this many times as far as the view shows, so a small move stays inside it. */
const SEEN_ROOM = 1.25;
/** The box grows in steps this size, so a slow zoom fits it again only now and then. */
const HALF_STEP = 1.25;
/** Its middle sits on a grid an eighth of its half apart: a small pan keeps the same box. */
const MIDDLE_STEPS = 8;

/**
 * The part of the shadows' box the view shows (C7): the shadow map's pixels are spent where the
 * person looks — tight round one roof from close, the whole box from far — never tighter than a
 * house needs, never past the box. It moves and grows in steps, so the shadows do not swim under a
 * slow pan or zoom; `null` — no ground in view — is the whole box.
 */
export function shadowBoxSeen(room: ShadowBox, seen: GroundSeen | null): ShadowBox {
  if (seen === null) return room;
  const wanted = Math.max(HALF_MIN_M, seen.radiusM * SEEN_ROOM);
  const steps = Math.ceil(Math.log(wanted / HALF_MIN_M) / Math.log(HALF_STEP) - 1e-9);
  // The room round the view is wider than half a step of the middle's grid: what the view shows
  // stays inside wherever the middle is snapped to.
  const halfM = HALF_MIN_M * HALF_STEP ** steps;
  if (halfM >= room.halfM) return room;
  const grid = halfM / MIDDLE_STEPS;
  const within = (at: number, middle: number) =>
    Math.min(middle + room.halfM - halfM, Math.max(middle - room.halfM + halfM, at));
  return {
    east: within(Math.round(seen.east / grid) * grid, room.east),
    north: within(Math.round(seen.north / grid) * grid, room.north),
    halfM,
  };
}

/** A caster this far toward the sun still shades the box: as far as the shade model looks. */
const CASTER_REACH_M = 150;
/** What stands on the ground is counted this tall: a tower's top is inside the depth too. */
const TALL_M = 60;
/** The near plane stands this far off the light. */
const NEAR_M = 1;

/**
 * How deep the sun's shadow map reaches for a box `halfM` each way (C7, R7): the light stands far
 * enough off its middle that the box's corners, a tower's top and a neighbour as far toward the sun
 * as the shade model looks all lie past the near plane; the far plane lies past the far corners.
 * From the box, never a fixed depth: a wide site's corners are not cut.
 */
export function shadowDepthOf(halfM: number): {
  readonly distanceM: number;
  readonly nearM: number;
  readonly farM: number;
} {
  const corner = halfM * Math.SQRT2;
  const distanceM = corner + CASTER_REACH_M + TALL_M + 2 * NEAR_M;
  return { distanceM, nearM: NEAR_M, farM: distanceM + corner + TALL_M };
}

const QUARTER = Math.PI / 2;

/** The way the longest side of the outlines runs, in radians from east toward north. */
function longestWayOf(outlines: readonly (readonly GroundPoint[])[]): number {
  let longest = { lengthM: 0, way: 0 };
  for (const outline of outlines) {
    for (const [i, from] of outline.entries()) {
      const to = outline[(i + 1) % outline.length] as GroundPoint;
      const [east, north] = [to.east - from.east, to.north - from.north];
      const lengthM = Math.hypot(east, north);
      if (lengthM > longest.lengthM) longest = { lengthM, way: Math.atan2(north, east) };
    }
  }
  return longest.way;
}

/**
 * How far the sun's shadow map is turned about the sun's line, in radians (C7). A wall that runs along
 * the map's rows steps from one row to the next only now and then, and a low sun draws each step out:
 * the shadow's edge waves. So the map is turned until none of a house's three ways — its longest
 * side, square to it, and straight up — lies near its rows or columns: to the middle of the widest
 * room between them. `toward` is the way to the sun: east, up, south.
 */
export function shadowMapTurnOf(
  outlines: readonly (readonly GroundPoint[])[],
  toward: readonly [number, number, number],
): number {
  const [east, up, south] = toward;
  // Where a way over the ground points on a map that is level: across it, and up it.
  const onMap = (way: number) =>
    Math.atan2(
      -up * (east * Math.cos(way) - south * Math.sin(way)),
      south * Math.cos(way) + east * Math.sin(way),
    );
  const way = longestWayOf(outlines);
  // Rows and columns are alike: a way counts within a quarter turn.
  const ways = [onMap(way), onMap(way + QUARTER), 0]
    .map((angle) => ((angle % QUARTER) + QUARTER) % QUARTER)
    .sort((a, b) => a - b);
  const rooms = ways.map((from, i) => ({
    from,
    room: (ways[i + 1] ?? QUARTER + (ways[0] ?? 0)) - from,
  }));
  const widest = rooms.reduce((best, each) => (each.room > best.room ? each : best));
  return widest.from + widest.room / 2;
}
