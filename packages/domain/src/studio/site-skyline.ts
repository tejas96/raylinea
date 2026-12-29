import type { GroundPoint } from './ground';
import { gridHolds, type HeightGrid, heightAt } from './site-grid';
import { eachSeenAlong, type SeeBand, type SeeThroughGround, seeAlong } from './site-see-through';
import type { SunPathPoint } from './site-sun';

/**
 * The skyline a spot of the site sees: for each compass bearing, how high
 * the height map stands above the spot's eye, as an angle — the neighbours, the trees, the far side
 * of the street — with the far hills (PVGIS's horizon) laid under it. Where the sun's path dips
 * below the skyline the spot is in shade. The sun chart, the shade times and the sunlight view all
 * read it on the one shade model (`site-sun-blockers.ts`), so they agree.
 */

/** A skyline: the angle above the horizon at each bearing, `stepDeg` apart from north clockwise. */
export interface Skyline {
  readonly stepDeg: number;
  readonly elevationsDeg: readonly number[];
  /**
   * What lets some sun through over the solid skyline — a tree's crown: at each bearing, the bands
   * of sky it stands in, from its bottom's angle to its top's, and the share of the sun each lets
   * through (`site-see-through.ts`). The sun under a crown is free. Absent with none.
   */
  readonly see?: { readonly bands: readonly (readonly SeeBandDeg[])[] };
}

/** A band of sky a see-through solid stands in, as angles above the horizon. */
export interface SeeBandDeg {
  readonly lowDeg: number;
  readonly highDeg: number;
  readonly pass: number;
}

const bandDeg = (band: SeeBand): SeeBandDeg => ({
  lowDeg: Math.atan(band.low) * DEGREES,
  highDeg: Math.atan(band.high) * DEGREES,
  pass: band.pass,
});

export interface Eye extends GroundPoint {
  /** Metres above the grid's datum. */
  readonly height: number;
}

/** The chart's skyline: one bearing every 2°. */
export const SKYLINE_STEP_DEG = 2;
/** How far out every shade read looks: the chart and Sunlight alike. */
export const SUN_REACH_M = 150;
/** Far out the march strides a thirtieth of the way it has come. */
const STRIDE_PER_M = 30;
/** A spot's own roof cells are never its skyline: the march starts this far out. */
const START_M = 1;
/** Nearer than that a cell counts only where it stands this much over the line: it is read at its middle, and a steep deck rises within it. */
const NEAR_OVER_M = 0.1;
const RADIANS = Math.PI / 180;
const DEGREES = 180 / Math.PI;
const TURN = 360;

/**
 * The ground a skyline is read on: the shade model's grids, the sharpest first, each read where it
 * holds the spot, and the highest any of them stands, past which nothing farther can be steeper.
 */
export interface SkylineGround {
  readonly layers: readonly HeightGrid[];
  readonly topM: number;
  /** What lets some sun through, on layers of its own; absent or `null` with none. */
  readonly see?: SeeThroughGround | null;
}

/** The skyline from an eye: the steepest cell along each bearing, out to `SUN_REACH_M`. */
export function skylineAt(ground: SkylineGround, eye: Eye, stepDeg = SKYLINE_STEP_DEG): Skyline {
  const bearings = Math.round(TURN / stepDeg);
  const elevationsDeg: number[] = [];
  const see = ground.see ?? null;
  const bands: SeeBandDeg[][] = [];
  const march = { startM: START_M, reachM: SUN_REACH_M, stridePerM: STRIDE_PER_M };
  for (let i = 0; i < bearings; i += 1) {
    const bearing = i * stepDeg * RADIANS;
    const way = { east: Math.sin(bearing), north: Math.cos(bearing) };
    elevationsDeg.push(Math.atan(steepestAlong(ground, eye, way)) * DEGREES);
    if (see === null) continue;
    bands.push(seeAlong(see, eye, way, march).map(bandDeg));
  }
  return see === null ? { stepDeg, elevationsDeg } : { stepDeg, elevationsDeg, see: { bands } };
}

/** A spot is in shade, for the shade times and the chart, where it keeps under half the sun. */
const SHADED_UNDER = 0.5;

/** The spot is in shade at this point of the sun's path: it keeps under half the sun. */
export const shadedAt = (skyline: Skyline, elevationDeg: number, azimuthDeg: number) =>
  sunPassOf(skyline, elevationDeg, azimuthDeg) < SHADED_UNDER;

/**
 * The share of the sun a spot keeps from a point of the sun's path: none behind the solid skyline,
 * what a see-through solid lets through where the sun stands in its band — a quarter behind a
 * crown that stops three quarters, all of it under the crown — else all of it.
 */
export function sunPassOf(skyline: Skyline, elevationDeg: number, azimuthDeg: number): number {
  if (elevationDeg < skylineAtBearing(skyline, azimuthDeg)) return 0;
  const { see } = skyline;
  if (see === undefined || see.bands.length === 0) return 1;
  const count = see.bands.length;
  const nearest = Math.round((((azimuthDeg % TURN) + TURN) % TURN) / skyline.stepDeg) % count;
  let pass = 1;
  for (const band of see.bands[nearest] ?? []) {
    if (elevationDeg >= band.lowDeg && elevationDeg < band.highDeg)
      pass = Math.min(pass, band.pass);
  }
  return pass;
}

/** The ground's first layer that holds a point — the sharpest; `null` past them all. */
export function layerAt(ground: SkylineGround, p: GroundPoint): HeightGrid | null {
  for (const layer of ground.layers) if (gridHolds(layer, p)) return layer;
  return null;
}

/**
 * The steepest rise from the eye along one way: each spot read on the sharpest layer that holds
 * it, the next half that layer's cell on, or a thirtieth of the way out where that is longer — a
 * metre at 30 m, 5 m at the reach, where a narrower thing hides little sky — to the layers' edge
 * or `SUN_REACH_M`, or where even the highest cell could rise no steeper.
 */
function steepestAlong(ground: SkylineGround, eye: Eye, way: GroundPoint): number {
  const rise = ground.topM - eye.height;
  let steepest = 0;
  let d = START_M;
  while (d <= SUN_REACH_M && rise / d > steepest) {
    const spot = { east: eye.east + way.east * d, north: eye.north + way.north * d };
    const layer = layerAt(ground, spot);
    if (layer === null) break;
    // A cell with no data reads NaN, which is never steeper.
    const slope = (heightAt(layer, spot) - eye.height) / d;
    if (slope > steepest) steepest = slope;
    d += strideAt(layer, d);
  }
  return steepest;
}

/**
 * The first spot that stands over a line of sight, `slope` its rise for each metre, read from `startM` out; `null` where
 * the line is free.
 */
export function hitAlong(
  ground: SkylineGround,
  eye: Eye,
  way: GroundPoint,
  slope: number,
  startM = START_M,
): GroundPoint | null {
  const rise = ground.topM - eye.height;
  for (let d = startM; d <= SUN_REACH_M && rise > slope * d; ) {
    const spot = { east: eye.east + way.east * d, north: eye.north + way.north * d };
    const layer = layerAt(ground, spot);
    if (layer === null) return null;
    const over = d < START_M ? NEAR_OVER_M : 0;
    if (heightAt(layer, spot) - eye.height > slope * d + over) return spot;
    d += strideAt(layer, d);
  }
  return null;
}

/** How far on the next spot of a march is read: half a cell, or more far out. */
const strideAt = (layer: HeightGrid, d: number) => Math.max(layer.stepM / 2, d / STRIDE_PER_M);

/** What lets some of the sun through on a line of sight: the first spot of it, and the least share that passes. */
export function crownAlong(
  see: SeeThroughGround,
  eye: Eye,
  way: GroundPoint,
  slope: number,
  startM = START_M,
): { readonly at: GroundPoint; readonly pass: number } | null {
  let met: { at: GroundPoint; pass: number } | null = null;
  const march = { startM, reachM: SUN_REACH_M, stridePerM: STRIDE_PER_M };
  eachSeenAlong(see, eye, way, march, (band, at) => {
    if (slope < band.low || slope >= band.high || band.pass >= (met?.pass ?? 1)) return;
    met = { at: met?.at ?? at, pass: band.pass };
  });
  return met;
}

/** The skyline's angle at any bearing, between its two nearest. */
export function skylineAtBearing(skyline: Skyline, bearingDeg: number): number {
  const count = skyline.elevationsDeg.length;
  if (count === 0) return 0;
  const at = (((bearingDeg % TURN) + TURN) % TURN) / skyline.stepDeg;
  const below = Math.floor(at) % count;
  const above = (below + 1) % count;
  const t = at - Math.floor(at);
  return (
    (skyline.elevationsDeg[below] as number) * (1 - t) +
    (skyline.elevationsDeg[above] as number) * t
  );
}

/** The higher of two skylines at each of the first one's bearings: the near and the far. */
export function skylinesJoined(near: Skyline, far: Skyline | null): Skyline {
  if (far === null) return near;
  return {
    ...near,
    elevationsDeg: near.elevationsDeg.map((angle, i) =>
      Math.max(angle, skylineAtBearing(far, i * near.stepDeg)),
    ),
  };
}

/**
 * A far horizon read with its bearings counted from the south (PVGIS: 0 south, 90 west, −90 east),
 * as a skyline counted from the north, `stepDeg` apart.
 */
export function skylineFromSouthBearings(
  points: readonly { readonly bearingFromSouthDeg: number; readonly elevationDeg: number }[],
  stepDeg: number,
): Skyline | null {
  if (points.length === 0) return null;
  const fromNorth = points
    .map((p) => ({
      bearing: (((p.bearingFromSouthDeg + TURN / 2) % TURN) + TURN) % TURN,
      angle: Math.max(0, p.elevationDeg),
    }))
    .sort((a, b) => a.bearing - b.bearing);
  const count = Math.round(TURN / stepDeg);
  const elevationsDeg: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const bearing = i * stepDeg;
    let low = fromNorth[fromNorth.length - 1] as (typeof fromNorth)[number];
    let high = fromNorth[0] as (typeof fromNorth)[number];
    for (const point of fromNorth) {
      if (point.bearing <= bearing) low = point;
      if (point.bearing >= bearing) {
        high = point;
        break;
      }
    }
    const span = (((high.bearing - low.bearing) % TURN) + TURN) % TURN;
    const into = (((bearing - low.bearing) % TURN) + TURN) % TURN;
    const t = span === 0 ? 0 : into / span;
    elevationsDeg.push(low.angle + (high.angle - low.angle) * t);
  }
  return { stepDeg, elevationsDeg };
}

/** The stretches of a day's path that lie behind the skyline: shade, from one instant to another. */
export function shadeStretches(
  path: readonly SunPathPoint[],
  skyline: Skyline,
): { fromMs: number; toMs: number }[] {
  return shadeStretchesBy(path, (point) =>
    shadedAt(skyline, point.elevationDegrees, point.azimuthDegrees),
  );
}

/** The stretches of a day's path, the sun up, for which `shaded` holds: from one instant to another. */
export function shadeStretchesBy(
  path: readonly SunPathPoint[],
  shaded: (point: SunPathPoint) => boolean,
): { fromMs: number; toMs: number }[] {
  const stretches: { fromMs: number; toMs: number }[] = [];
  let from: number | null = null;
  let last: number | null = null;
  for (const point of path) {
    if (point.elevationDegrees <= 0) continue;
    const inShade = shaded(point);
    if (inShade && from === null) from = point.atMs;
    if (!inShade && from !== null) {
      stretches.push({ fromMs: from, toMs: point.atMs });
      from = null;
    }
    last = point.atMs;
  }
  if (from !== null && last !== null) stretches.push({ fromMs: from, toMs: last });
  return stretches;
}
