import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { ModelPoint } from './roof-scene';
import { LINE_UP_LIFT_MAX_M, LINE_UP_STEP_M, type SiteLineUp } from './site-data';

/**
 * The road view's camera: where a street photo stands and looks, in the
 * design's own metres, so the design is drawn on the photo in place. Pure sums: the photo comes
 * from the map provider's viewer, which gives where it stands, its heading, its pitch and its zoom.
 */

/** A street photo's lens stands this far over the street under it. */
export const ROAD_CAMERA_OVER_STREET_M = 2.5;

const RADIANS = Math.PI / 180;
/** Nearer than this in front of the lens a point has no place on the screen. */
const NEAR_M = 0.05;

/** A point of the photo's box on the screen, in CSS pixels from its top left. */
export interface RoadScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** The camera a street photo was taken by, as the design sees it. */
export interface RoadCamera extends GroundPoint {
  /** The lens above the site's ground, in metres. */
  readonly heightM: number;
  /** Clockwise from north. */
  readonly headingDeg: number;
  /** Up from level. */
  readonly pitchDeg: number;
  /** The photo's angle of view across its box. */
  readonly acrossDeg: number;
  /** The photo's box on the screen, in CSS pixels. */
  readonly width: number;
  readonly height: number;
}

/**
 * The angle of view across the viewer's box at a zoom: `2·atan(2^(1 − zoom))`. Not `180 / 2^zoom`:
 * the two agree at zoom 1 only, and a phone opens near zoom 2, where the other is 7° out.
 */
export function roadAcrossDeg(zoom: number): number {
  return (2 * Math.atan(2 ** (1 - zoom))) / RADIANS;
}

const NO_LINE_UP: SiteLineUp = { east: 0, north: 0, lift: 0 };

/** The road view's line-up in force: the person's, else none. */
export function roadLineUpOf(site: { readonly roadLineUp?: SiteLineUp } | undefined): SiteLineUp {
  return site?.roadLineUp ?? NO_LINE_UP;
}

/**
 * The camera of a photo that stands at `photo` on the site's ground, over a street `streetM` above
 * the ground. The person's line-up moves the design under the photo, which is the camera moved the
 * other way.
 */
export function roadCameraOf(input: {
  readonly photo: GroundPoint;
  readonly streetM: number;
  readonly headingDeg: number;
  readonly pitchDeg: number;
  readonly zoom: number;
  readonly width: number;
  readonly height: number;
  readonly lineUp: SiteLineUp;
}): RoadCamera {
  const { photo, lineUp } = input;
  return {
    east: photo.east - lineUp.east,
    north: photo.north - lineUp.north,
    heightM: input.streetM + ROAD_CAMERA_OVER_STREET_M - lineUp.lift,
    headingDeg: input.headingDeg,
    pitchDeg: input.pitchDeg,
    acrossDeg: roadAcrossDeg(input.zoom),
    width: input.width,
    height: input.height,
  };
}

/** The camera's own axes on the ground's east, up and north, and its half angles' tangents. */
function lensOf(camera: RoadCamera) {
  const h = camera.headingDeg * RADIANS;
  const p = camera.pitchDeg * RADIANS;
  const across = Math.tan((camera.acrossDeg * RADIANS) / 2);
  return {
    forward: { east: Math.sin(h) * Math.cos(p), up: Math.sin(p), north: Math.cos(h) * Math.cos(p) },
    right: { east: Math.cos(h), up: 0, north: -Math.sin(h) },
    above: { east: -Math.sin(h) * Math.sin(p), up: Math.cos(p), north: -Math.cos(h) * Math.sin(p) },
    across,
    // The box's own shape gives the angle up and down.
    upDown: (across * camera.height) / camera.width,
  };
}

/** A way from the lens, on the ground's east, up and north. */
interface LensWay {
  readonly east: number;
  readonly up: number;
  readonly north: number;
}

/**
 * Where a way from the lens shows on the photo: the one step from the lens to the screen for the
 * design and the sky alike. `null` where it lies less than `nearest` ahead of the lens.
 */
function onScreen(camera: RoadCamera, way: LensWay, nearest: number): RoadScreenPoint | null {
  const lens = lensOf(camera);
  const dot = (axis: LensWay) => way.east * axis.east + way.up * axis.up + way.north * axis.north;
  const ahead = dot(lens.forward);
  if (ahead < nearest) return null;
  return {
    x: ((dot(lens.right) / (ahead * lens.across) + 1) / 2) * camera.width,
    y: ((1 - dot(lens.above) / (ahead * lens.upDown)) / 2) * camera.height,
  };
}

/** Where a point of the model shows on the photo; `null` behind the lens. */
export function roadScreenOf(camera: RoadCamera, point: ModelPoint): RoadScreenPoint | null {
  const way = {
    east: point.east - camera.east,
    up: point.up - camera.heightM,
    north: point.north - camera.north,
  };
  return onScreen(camera, way, NEAR_M);
}

/**
 * A way in the sky — a step toward the sun, as the scene names it (east, up, south) — must lie at
 * least this far ahead of the lens (the cosine of its angle off the lens's axis) to be drawn: past
 * it, near the photo's own side, a point flies far off the screen.
 */
const SKY_AHEAD_MIN = 0.1;

/**
 * Where a way in the sky shows on the photo (part i, board frame 11): a point so far
 * out that the lens's own place moves it not at all, so the sun and its path stand over every tree
 * and roof of the photo, as they do in the sky. `null` behind the lens or off its side.
 */
export function roadSkyOf(
  camera: RoadCamera,
  toward: readonly [number, number, number],
): RoadScreenPoint | null {
  const [east, up, south] = toward;
  return onScreen(camera, { east, up, north: -south }, SKY_AHEAD_MIN);
}

/**
 * A path through the sky on the photo, as runs of points: the path breaks where it passes behind
 * the lens or off its side, so no line is drawn across the photo between its two ends.
 */
export function roadSkyRuns(
  camera: RoadCamera,
  path: readonly (readonly [number, number, number])[],
): readonly (readonly RoadScreenPoint[])[] {
  const runs: RoadScreenPoint[][] = [];
  let run: RoadScreenPoint[] = [];
  for (const toward of path) {
    const at = roadSkyOf(camera, toward);
    if (at !== null) {
      run.push(at);
      continue;
    }
    if (run.length > 1) runs.push(run);
    run = [];
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

/**
 * A straight line of the model, cut to the part in front of the lens: a line that runs behind the
 * camera has no place on the photo past that point. `null` when all of it is behind.
 */
export function roadNearClipped(
  camera: RoadCamera,
  from: ModelPoint,
  to: ModelPoint,
): { readonly from: ModelPoint; readonly to: ModelPoint } | null {
  const { forward } = lensOf(camera);
  const aheadOf = (point: ModelPoint) =>
    (point.east - camera.east) * forward.east +
    (point.up - camera.heightM) * forward.up +
    (point.north - camera.north) * forward.north;
  const [a, b] = [aheadOf(from), aheadOf(to)];
  const near = NEAR_M * 2;
  if (a < near && b < near) return null;
  // The point of the line that stands just in front of the lens.
  const cut = (share: number): ModelPoint => ({
    east: from.east + (to.east - from.east) * share,
    north: from.north + (to.north - from.north) * share,
    up: from.up + (to.up - from.up) * share,
  });
  const share = (near - a) / (b - a);
  return { from: a < near ? cut(share) : from, to: b < near ? cut(share) : to };
}

/**
 * The point of the level `upM` metres above the ground that a spot of the photo looks at; `null`
 * where the line of sight never meets that level (the sky over a roof, the street under it).
 */
export function roadGroundOf(
  camera: RoadCamera,
  screen: RoadScreenPoint,
  upM: number,
): GroundPoint | null {
  const lens = lensOf(camera);
  const side = ((2 * screen.x) / camera.width - 1) * lens.across;
  const rise = (1 - (2 * screen.y) / camera.height) * lens.upDown;
  const way = {
    east: lens.forward.east + lens.right.east * side + lens.above.east * rise,
    up: lens.forward.up + lens.right.up * side + lens.above.up * rise,
    north: lens.forward.north + lens.right.north * side + lens.above.north * rise,
  };
  const far = (upM - camera.heightM) / way.up;
  if (!Number.isFinite(far) || far <= 0) return null;
  return { east: camera.east + way.east * far, north: camera.north + way.north * far };
}

/**
 * A street photo stands within a few metres of where the provider says: a line-up farther than
 * this is a slip of the hand — a drag to the horizon meets the roof's level far away — never a fix.
 */
export const ROAD_LINE_UP_MAX_M = 30;

/** A move on the ground, kept within the line-up's reach: its way stays, its length stops there. */
function withinReach(east: number, north: number): { east: number; north: number } {
  const far = Math.hypot(east, north);
  const share = far > ROAD_LINE_UP_MAX_M ? ROAD_LINE_UP_MAX_M / far : 1;
  return { east: east * share, north: north * share };
}

const toStep = (metres: number) => Math.round(metres / LINE_UP_STEP_M) * LINE_UP_STEP_M;
// Whole centimetres, and never a minus zero: a step back to the start is the start.
const tidy = (metres: number) => Math.round(toStep(metres) * 100) / 100 + 0;

/**
 * The line-up after a point of the design is dragged on the photo: `grip`, a point of the model the
 * person holds (a roof's edge, at its own height), is moved to `to` on the screen. Its height is
 * known, so the drag gives the whole move on the ground — across the photo and toward it — within
 * the line-up's reach, and the lift stays. `camera` is the one the photo is drawn by now, with
 * `lineUp` in it. The same when the line of sight never meets the grip's level.
 */
export function roadLineUpDragged(
  lineUp: SiteLineUp,
  camera: RoadCamera,
  grip: ModelPoint,
  to: RoadScreenPoint,
): SiteLineUp {
  const seen = roadGroundOf(camera, to, grip.up);
  if (seen === null) return lineUp;
  const moved = withinReach(
    lineUp.east + seen.east - grip.east,
    lineUp.north + seen.north - grip.north,
  );
  return { east: tidy(moved.east), north: tidy(moved.north), lift: lineUp.lift };
}

/**
 * The line-up moved one arrow's way on the photo, `steps` 10 cm steps: left and right move the
 * design across the photo, up and down lift it, within the lift's own limit.
 */
export function roadLineUpNudged(
  lineUp: SiteLineUp,
  headingDeg: number,
  way: { readonly right: number; readonly up: number },
  steps = 1,
): SiteLineUp {
  const h = headingDeg * RADIANS;
  const by = steps * LINE_UP_STEP_M;
  const lift = Math.max(
    -LINE_UP_LIFT_MAX_M,
    Math.min(LINE_UP_LIFT_MAX_M, lineUp.lift + way.up * by),
  );
  const to = withinReach(
    lineUp.east + Math.cos(h) * way.right * by,
    lineUp.north - Math.sin(h) * way.right * by,
  );
  return { east: tidy(to.east), north: tidy(to.north), lift: tidy(lift) };
}

/** How far the person moved the design under the photo, in metres: one figure for the sheet. */
export function roadLineUpMovedM(lineUp: SiteLineUp): number {
  return Math.hypot(lineUp.east, lineUp.north, lineUp.lift);
}

/** The heading from a photo's spot to a point of the ground, clockwise from north, 0 to 360. */
export function roadHeadingTo(from: GroundPoint, to: GroundPoint): number {
  const deg = Math.atan2(to.east - from.east, to.north - from.north) / RADIANS;
  return (deg + 360) % 360;
}

/** A street photo never first looks steeper than this: past it the street is out of the photo. */
const FIRST_PITCH_MAX_DEG = 50;
/** The roof's edge first shows this far above the photo's middle: in sight, the wall under it. */
const EDGE_OVER_MIDDLE_DEG = 14;

/**
 * The pitch a photo first looks at, so the roof's top edge is in the photo: the edge stands `upM`
 * over the lens, `farM` away. A low roof far off is seen level; a tall one near is looked up at.
 */
export function roadPitchTo(upM: number, farM: number): number {
  const edge = Math.atan2(upM, farM) / RADIANS;
  return Math.max(0, Math.min(FIRST_PITCH_MAX_DEG, edge - EDGE_OVER_MIDDLE_DEG));
}

/** The design with the road view's line-up on it; a line-up of nothing is none. */
export function roadLinedUp(document: StudioDocument, lineUp: SiteLineUp): StudioDocument {
  const none = lineUp.east === 0 && lineUp.north === 0 && lineUp.lift === 0;
  const was = document.site?.roadLineUp;
  if (none) return roadLineUpCleared(document);
  const same =
    was !== undefined &&
    was.east === lineUp.east &&
    was.north === lineUp.north &&
    was.lift === lineUp.lift;
  return same ? document : { ...document, site: { ...document.site, roadLineUp: lineUp } };
}

/** Back to where the photo lay by itself: the person's line-up goes. */
export function roadLineUpCleared(document: StudioDocument): StudioDocument {
  if (document.site?.roadLineUp === undefined) return document;
  const { roadLineUp: _gone, ...site } = document.site;
  return { ...document, site };
}
