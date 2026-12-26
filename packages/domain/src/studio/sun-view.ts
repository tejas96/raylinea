import type { GroundBox, GroundPoint } from './ground';
import { VIEW_TILT_3D, VIEW_TILT_MAX } from './view-moves';
import type { ViewSpread } from './view-reach';

/**
 * The sun's view: the house is the subject. The camera stands no farther from the roofs than their own
 * frame needs, from the side away from the noon sun, looking toward it, low enough that the sky shows
 * over the roofs. Where the ground at the foot of the view would lie off the picture, the view slides on
 * toward the sun until the foot lies on it, and stands back by as much, so the roofs keep their size;
 * where that would sink the roofs low in a tall room, it tilts down toward the 3D view's tilt instead.
 * The day's path is drawn round the roofs as wide as puts its noon inside the top of the view: it arches
 * over the house in the sky, and its ends come down out past the roofs. With the roofs looked at (the
 * Panels step, or a tall house) on an upright phone, their tops fill its width, seen from higher up, and
 * the path stands close round them, so the sun and its time stay in the room from morning to evening.
 * Pure numbers: the screen's camera carries them out.
 */

/** What the sun's view is worked from. */
export interface SunViewAsk {
  /** The roofs' middle, which the path stands round. */
  readonly middle: GroundPoint;
  /** The height looked at: the roofs' top, or the ground. */
  readonly upM: number;
  /** What lies on the roofs is looked at, over their walls: the view stands as high as the 3D view does. */
  readonly onRoofs: boolean;
  /** The window is taller than it is wide, as an upright phone's is. */
  readonly upright: boolean;
  /** The ground each way from the middle the view holds: every roof whole, with a little room. */
  readonly holdM: number;
  /** The noon sun's compass bearing and height, in degrees. */
  readonly noon: { readonly azimuthDegrees: number; readonly elevationDegrees: number };
  /** The view's frame, as the tangents of its half angles across the window and along its room. */
  readonly spread: ViewSpread;
  /** The picture's sharp ground; `null` with none. */
  readonly clear: GroundBox | null;
}

/** Where the camera stands for the sun, and the path's radius drawn for that view. */
export interface SunViewPose {
  readonly distance: number;
  readonly at: GroundPoint & { readonly upM: number };
  /** From straight down, in radians. */
  readonly tilt: number;
  /** The compass turn, in radians. */
  readonly turn: number;
  readonly radiusM: number;
  /** How high over the ground the path's middle stands. */
  readonly pathUpM: number;
}

const RADIANS = Math.PI / 180;
/** The share of the way to the picture's edge behind the roofs the foot of the view may reach. */
const FOOT_ON_PICTURE = 0.85;
/** The lowest the roofs' middle may sit in the room after a slide, as a share of the way to its foot. */
const ROOFS_DROP = 0.5;
/** The noon sun's place in the top half of the view's room: this share of the way up from its middle. */
const NOON_IN_ROOM = 0.8;
/** A noon sun lower than the view looks up is drawn this many camera distances out: in the sky. */
const FAR_PATH = 3;

/** The sun's view tilts as far as every 3D view may: the roofs, their street, and the sky over them. */
const SUN_VIEW_TILT = VIEW_TILT_MAX;
/** The least it tilts down to, to keep the foot of a tall room on the picture: the 3D view's own. */
const SUN_TILT_LEAST = VIEW_TILT_3D;

/** A phone looks down on the roofs this far from straight down, in radians: their faces, not the walls. */
export const VIEW_TILT_PANELS = 30 * RADIANS;
/** There the path stands this near, past the roofs' ends, and the view is this much wider, for the sun's
    time beside it: both as shares of the ground held. */
const PATH_NEAR = 0.93;
const PATH_ROOM = 1.07;

/**
 * How far behind the point looked at the ground at the foot of the room lies, from `distance` off
 * at `tilt`, looking `upM` over the ground.
 */
function footOf(tilt: number, spread: ViewSpread, distance: number, upM: number): number {
  const foot = tilt - Math.atan(spread.along);
  const down = Math.tan(foot);
  return distance * (Math.sin(tilt) - Math.cos(tilt) * down) - upM * down;
}

/**
 * How far the view slides toward the sun for the foot of the room to lie `reach` behind the roofs'
 * middle, standing back as far again times `sin`, so the roofs keep their depth: with the foot
 * `grow * distance - lift` behind the point looked at and distance = frame + ahead * sin,
 * ahead = grow * distance - lift - reach.
 */
function slideOf(tilt: number, spread: ViewSpread, frame: number, upM: number, reach: number) {
  const over = footOf(tilt, spread, frame, upM) - reach;
  return over > 0 ? over / (1 - footOf(tilt, spread, 1, 0) * Math.sin(tilt)) : 0;
}

/** How far the roofs' middle lies under the middle of the room, as a share of the way to its foot. */
function dropOf(tilt: number, spread: ViewSpread, frame: number, ahead: number): number {
  return (ahead * Math.cos(tilt)) / frame / spread.along;
}

/** How far a point may go from `from` along `step` before it leaves `low`..`high`. */
const leave = (from: number, step: number, low: number, high: number) =>
  step === 0 ? Number.POSITIVE_INFINITY : ((step > 0 ? high : low) - from) / step;

export function sunViewOf(ask: SunViewAsk): SunViewPose {
  const { middle, upM, holdM, noon, spread, clear } = ask;
  const azimuth = noon.azimuthDegrees * RADIANS;
  // The camera stands on the side away from the noon sun, looking toward it.
  const turn = Math.atan2(-Math.sin(azimuth), Math.cos(azimuth));
  const back = { east: Math.sin(turn), north: -Math.cos(turn) };
  const upright = ask.onRoofs && ask.upright;
  // As far as the roofs' frame needs, the room's narrower way; with the path close round them, its own too.
  const frame = upright
    ? holdM * Math.max(PATH_ROOM / spread.across, PATH_NEAR / NOON_IN_ROOM / spread.along)
    : holdM / Math.min(spread.across, spread.along);
  const edge =
    clear === null
      ? Number.POSITIVE_INFINITY
      : Math.max(
          0,
          Math.min(
            leave(middle.east, back.east, clear.west, clear.east),
            leave(middle.north, back.north, clear.south, clear.north),
          ),
        );
  const reach = edge * FOOT_ON_PICTURE;
  // The view slides toward the sun until the foot of the room is on the picture, while the roofs'
  // middle stays no lower than ROOFS_DROP of the way down to the foot; past that it tilts down a
  // degree at a time first, no lower than the least tilt.
  let tilt = upright ? VIEW_TILT_PANELS : ask.onRoofs ? SUN_TILT_LEAST : SUN_VIEW_TILT;
  let ahead = slideOf(tilt, spread, frame, upM, reach);
  while (tilt > SUN_TILT_LEAST && dropOf(tilt, spread, frame, ahead) > ROOFS_DROP) {
    tilt -= RADIANS;
    ahead = slideOf(tilt, spread, frame, upM, reach);
  }
  const distance = frame + ahead * Math.sin(tilt);
  const at = {
    east: middle.east - back.east * ahead,
    north: middle.north - back.north * ahead,
    upM,
  };
  // Close round the roofs' tops the path is no wider than the room they fill.
  return upright
    ? { distance, at, tilt, turn, radiusM: holdM * PATH_NEAR, pathUpM: upM }
    : { distance, at, tilt, turn, radiusM: pathRadius(ask, tilt, distance, ahead), pathUpM: 0 };
}

/** The roofs are seen while they are drawn at least this deep, as a share of the wall under them. */
const ROOFS_SEEN = 0.45;

/**
 * The sun's view of a design: the whole house from low down, the sky over it, as long as that looks down
 * on the roofs. On a tall house the wall would fill it: its roofs are looked at then, as the panels
 * on them are.
 */
export function sunViewFor(
  ask: SunViewAsk,
  /** The tallest roof's top, and the ground to hold round the roofs seen from there. */
  roofs: Pick<SunViewAsk, 'upM' | 'holdM'>,
): SunViewPose {
  const view = sunViewOf(ask);
  if (ask.onRoofs) return view;
  const { at, distance, tilt } = view;
  const ahead = Math.hypot(at.east - ask.middle.east, at.north - ask.middle.north);
  const over = at.upM + distance * Math.cos(tilt) - roofs.upM;
  const way = distance * Math.sin(tilt) - ahead;
  // Looked at from `over` above their top and `way` off, the ground held is drawn 2 * holdM * over
  // deep to the wall's upM * way.
  const seen = 2 * roofs.holdM * over >= ROOFS_SEEN * roofs.upM * way;
  return seen ? view : sunViewOf({ ...ask, ...roofs, onRoofs: true });
}

/**
 * The path's radius round the middle that puts its noon sun `NOON_IN_ROOM` of the way up the top
 * half of the room, never in on the roofs; a noon sun lower than the view looks up goes far out.
 */
function pathRadius(ask: SunViewAsk, tilt: number, distance: number, ahead: number): number {
  const elevation = ask.noon.elevationDegrees * RADIANS;
  // The camera, behind the middle and over the ground.
  const behind = distance * Math.sin(tilt) - ahead;
  const up = ask.upM + distance * Math.cos(tilt);
  // The angle over the horizon the noon sun is put at.
  const over = Math.atan(ask.spread.along) * NOON_IN_ROOM - (Math.PI / 2 - tilt);
  const slope = Math.tan(over);
  // (r sin e - up) = slope (behind + r cos e)
  const rise = Math.sin(elevation) - slope * Math.cos(elevation);
  const radius = rise > 0 ? (up + slope * behind) / rise : Number.POSITIVE_INFINITY;
  return Math.max(ask.holdM, Math.min(radius, distance * FAR_PATH));
}
