'use client';
import type { StudioView } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone works out its reach; the phone opens the studio in its web view
import { edgeDepthAhead, groundReachPerMetre, VIEW_TILT_LOWEST } from '@raylinea/domain';
import { Box3, MathUtils, Vector3 } from 'three';
import { groundSideLeast } from './scene-room';

const RADIANS = MathUtils.DEG2RAD;
/** The field of view, kept narrow: a roof reads true, with little bend at the edges. */
const FOV_DEGREES = 30;
/** The camera's field of view, in degrees, which every reach below is worked out for. */
export function fieldOfView(): number {
  return FOV_DEGREES;
}
/** The metres that one dot of a screen `heightPx` high covers, so far before the camera. */
export const dotMetres = (distance: number, heightPx: number): number =>
  (2 * Math.tan((FOV_DEGREES / 2) * RADIANS) * distance) / heightPx;

/**
 * How far the studio's camera may come and go over its picture (`T-M05-002a`): out until the
 * picture fills the room between the bars, in until it starts to blur, and only where the window
 * stays on the picture.
 */

/** The farthest the camera stands with no picture to keep it in. */
const DISTANCE_MAX = 600;
/** A floor under every other bound, so the camera never stands in the ground. */
const DISTANCE_MIN = 4;
/** In 3D, and past the Roof step in the top view, the camera comes this much nearer than the picture's sharpness allows. */
const NEAR_SHARE = 0.3;
/**
 * In the Structure step the camera comes this near, whatever the picture's sharpness: a person looks
 * at a bar of steel there, not at the picture (`T-M05-005`).
 */
const STEEL_DISTANCE_MIN = 0.6;
/**
 * The closest the camera comes to a picture: one of its pixels at most this many screen pixels.
 * Nearer, the picture only blurs; the true size comes from typed lengths, not from more zoom.
 */
const SCREEN_PX_PER_PICTURE_PX = 4;
/** The least ground the window's shorter side shows on the grid, with no picture to blur. */
const GRID_SHORT_SIDE_M = 5;
/** Under this tilt the camera looks straight down: the map's own frame, side by side. */
const FLAT_TILT = 0.001;
export const looksDown = (tilt: number): boolean => tilt < FLAT_TILT;
/**
 * How deep the ground in view is counted once the camera tilts, in camera distances: the haze
 * starts at the point looked at and has taken most of the ground by here, and the haze's end is
 * kept before the picture's edge (`hazeOf`). A low 3D camera, which looks over the horizon, keeps
 * the house framed whole at this depth.
 */
const CLEAR_DEPTH = 1.3;
/** The haze, as shares of the camera's distance: it starts at the point looked at. */
const HAZE_FROM = 1;
const HAZE_TO = 2.4;
/**
 * The nearest the haze ends, in camera distances, when the picture's edge lies nearer than the
 * limits keep it (a frame that shows the roofs whole from farther off): just past the point looked
 * at, so the edge is taken by the haze and the roofs are not.
 */
const HAZE_TO_LEAST = 1.15;
/** With the whole ground in view, the room round it, as a share of its size. */
const WHOLE_ROOM = 1.2;
/** The lowest tilt's cosine: the ground is counted along the line the camera looks, whatever it looks at. */
const LOWEST_COS = Math.cos(VIEW_TILT_LOWEST);
/** The camera may look at any height: the person holds a roof's top, a thing or the ground. */
const ANY_HEIGHT_M = 1_000;

const NO_PICTURE_GROUND = {
  west: -groundSideLeast() / 2,
  east: groundSideLeast() / 2,
  south: -groundSideLeast() / 2,
  north: groundSideLeast() / 2,
};
/**
 * How the ground holds the camera: `fill`, the ground fills the view and its edge never shows (3D);
 * `whole`, out until the whole ground shows with a little room round it, looking only where the
 * view stays on it — so at the farthest the view stands still in its middle (the top view, as
 * Reslink's does); `anywhere`, out until the whole ground shows, looking anywhere on it (LiDAR's
 * dark stage).
 */
type CameraHold = 'fill' | 'whole' | 'anywhere';

/**
 * The hold for a view: LiDAR's stage, else the top view's whole square where the ground plan holds
 * the camera (`square`), else the ground filling the view.
 */
export const cameraHoldOf = (view: StudioView, lidar: boolean, square: boolean): CameraHold =>
  lidar ? 'anywhere' : view === 'top' && square ? 'whole' : 'fill';

/** The picture's sharp ground, in metres east and north of the pin. */
export interface ClearGround {
  readonly west: number;
  readonly east: number;
  readonly south: number;
  readonly north: number;
}

/**
 * How much ground a camera straight down sees from one metre up, each way from its middle, in the
 * room between the bars — where the person works, and where `setViewOffset` puts the middle. Under
 * the glass bars the picture's faded edge may show; the room between them is always picture.
 */
export function seenPerMetre(
  size: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number },
) {
  const down = Math.tan((FOV_DEGREES / 2) * RADIANS);
  const room = Math.max(1, size.height - free.top - free.bottom) / size.height;
  const wide = size.width / size.height;
  return { across: down * wide, along: down * room };
}

/**
 * How far round the point it looks at a view shows ground, per metre the camera stands off it,
 * `tilt` radians from straight down: the frame's farthest corner on the ground, cut where the haze
 * takes it. The sun's shadow map is fitted to it (C7).
 */
export function groundShownPerMetre(
  size: { readonly width: number; readonly height: number },
  tilt: number,
): number {
  return groundReachPerMetre(tilt, seenPerMetre(size, NO_BARS), CLEAR_DEPTH);
}
const NO_BARS = { top: 0, bottom: 0 };

/**
 * How far round the point looked at the view shows ground, per metre the camera stands off: the
 * map's own frame each way straight down; tilted, the farthest corner on the ground, whichever way
 * the view turns.
 */
function shownPerMetre(seen: ReturnType<typeof seenPerMetre>, tilt: number) {
  if (looksDown(tilt)) return seen;
  const round = groundReachPerMetre(tilt, seen, CLEAR_DEPTH);
  return { across: round, along: round };
}

/**
 * The farthest the camera stands with the picture still filling the room the view shows — or, held
 * `whole` or `anywhere`, with all of it in the room and a little round it.
 */
function farthestOver(
  clear: ClearGround,
  seen: ReturnType<typeof seenPerMetre>,
  tilt: number,
  hold: CameraHold,
): number {
  const whole = hold !== 'fill';
  // The whole ground in view is counted straight down: tilted, the view only shows more round it.
  const shown = whole ? seen : shownPerMetre(seen, tilt);
  const across = (clear.east - clear.west) / 2 / shown.across;
  const along = (clear.north - clear.south) / 2 / shown.along;
  const farthest = whole ? Math.max(across, along) * WHOLE_ROOM : Math.min(across, along);
  return Math.max(DISTANCE_MIN, farthest);
}

/** The closest the camera comes: by the picture's sharpness, or on the grid by the ground shown. */
function closestOver(
  metresPerPixel: number | null,
  size: { readonly width: number; readonly height: number },
): number {
  const down = Math.tan((FOV_DEGREES / 2) * RADIANS);
  const closest =
    metresPerPixel === null
      ? GRID_SHORT_SIDE_M / 2 / (down * Math.min(1, size.width / size.height))
      : (metresPerPixel * size.height) / (2 * SCREEN_PX_PER_PICTURE_PX * down);
  return Math.max(DISTANCE_MIN, closest);
}

/**
 * Where the camera may look at from this far off, at this tilt: the picture less what the view
 * shows round the point it looks at, so no edge of the picture comes into view — once the view is
 * wider than the picture, its middle alone. Scene x runs east, y up and z south: any height.
 */
export function lookRoom(
  clear: ClearGround,
  seen: ReturnType<typeof seenPerMetre>,
  distance: number,
  tilt: number,
  hold: CameraHold,
): Box3 {
  const shown = shownPerMetre(seen, tilt);
  // Held `anywhere`, the edge may show: the camera looks anywhere on the ground.
  const keep = hold === 'anywhere' ? 0 : 1;
  const across = keep * Math.min(shown.across * distance, (clear.east - clear.west) / 2);
  const along = keep * Math.min(shown.along * distance, (clear.north - clear.south) / 2);
  return new Box3(
    new Vector3(clear.west + across, -ANY_HEIGHT_M, -(clear.north - along)),
    new Vector3(clear.east - across, ANY_HEIGHT_M, -(clear.south + along)),
  );
}

/**
 * How near and how far the camera may stand now, for the picture it shows, the window it fills and
 * its tilt from straight down: tilted, it sees farther, so it stands nearer.
 */
export function reachOf(
  clear: ClearGround | null,
  metresPerPixel: number | null,
  size: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number },
  tilt: number,
  hold: CameraHold,
  near = false,
  steel = false,
): { readonly nearest: number; readonly farthest: number } {
  const farthest =
    clear === null ? DISTANCE_MAX : farthestOver(clear, seenPerMetre(size, free), tilt, hold);
  const closest = closestOver(metresPerPixel, size);
  const nearer = near ? Math.max(DISTANCE_MIN, closest * NEAR_SHARE) : closest;
  const nearest = steel ? STEEL_DISTANCE_MIN : nearer;
  return { nearest: Math.min(nearest, farthest), farthest };
}

/** The ground one screen pixel covers, looking straight down from this far up. */
export function groundPerPixel(distance: number, height: number): number {
  return (2 * distance * Math.tan((FOV_DEGREES / 2) * RADIANS)) / height;
}

/**
 * The picture's sharpness for the camera, in metres per pixel, `null` with no picture: the sharp
 * centre's sets how close it comes; the first view opens on the surround's where there is one.
 */
export interface Sharpness {
  readonly metresPerPixel: number | null;
  readonly openingMetresPerPixel: number | null;
  /**
   * The ground the first view stays inside, where the camera may go farther: the ground plan's
   * wide picture, so the studio opens on one picture and loads no tile. `null`: the limits alone.
   */
  readonly openingClear: ClearGround | null;
}

/**
 * How far the first view stands before a roof: the picture at its own sharpness
 * (`openingDistance`), else `fallback` — and no farther than keeps it inside the ground it opens
 * on (`openingClear`, the ground plan's wide picture: one picture, no tile).
 */
export function firstViewDistance(
  sharpness: Sharpness,
  size: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number },
  tilt: number,
  fallback: number,
): number {
  const ratio = window.devicePixelRatio;
  const distance = openingDistance(sharpness.openingMetresPerPixel, size, ratio) ?? fallback;
  const clear = sharpness.openingClear;
  if (clear === null) return distance;
  return Math.min(distance, farthestOver(clear, seenPerMetre(size, free), tilt, 'fill'));
}

/** The most ground the window's shorter side shows as the studio opens: the house and its neighbours. */
const OPENING_SHORT_SIDE_M = 90;

/**
 * How far the camera stands as the studio opens: the picture at its own sharpness — one of its
 * pixels on one of the screen's own pixels, so a 2× or 3× screen shows it crisp, never blown up —
 * but the window's shorter side showing no more than the house and its neighbours, and never
 * nearer than one picture pixel to one CSS pixel. With no picture, `null`: the view frames the
 * ground round the pin instead.
 */
export function openingDistance(
  metresPerPixel: number | null,
  size: { readonly width: number; readonly height: number },
  screenPixelsPerCss: number,
): number | null {
  if (metresPerPixel === null) return null;
  const shortSide = Math.min(size.width, size.height);
  const perCss = Math.max(
    metresPerPixel,
    Math.min(metresPerPixel * screenPixelsPerCss, OPENING_SHORT_SIDE_M / shortSide),
  );
  return (perCss * size.height) / (2 * Math.tan((FOV_DEGREES / 2) * RADIANS));
}

/**
 * The haze for where the camera stands: from the point it looks at, ending where the picture's
 * edge lies straight ahead, so that edge is never seen — never nearer than just past the point
 * looked at, nor farther than its own share of the distance. Inside the limits the picture's edge
 * lies past the ground they keep on it. Straight down it is the distance's shares alone. Scene x
 * runs east, y up and z south.
 */
export function hazeOf(
  camera: Vector3,
  looked: Vector3,
  tilt: number,
  distance: number,
  clear: ClearGround | null,
): { readonly near: number; readonly far: number } {
  const ahead = { east: looked.x - camera.x, north: camera.z - looked.z };
  const across = Math.hypot(ahead.east, ahead.north);
  const edge =
    across === 0
      ? null
      : edgeDepthAhead(
          { east: camera.x, north: -camera.z, up: camera.y },
          { east: ahead.east / across, north: ahead.north / across },
          tilt,
          clear ?? NO_PICTURE_GROUND,
        );
  // Measured from the ground in the middle of the view: the point looked at may stand up on the
  // roofs, and the ground lies on past it along the view — measured from the point itself, a tall
  // roof put the ground in the haze and the picture went dark.
  // Never past the picture's edge, which the haze is there to hide (a low camera over a tall roof).
  const ground = Math.min(
    distance + looked.y / Math.max(Math.cos(tilt), LOWEST_COS),
    edge ?? Number.POSITIVE_INFINITY,
  );
  const far = Math.max(ground * HAZE_TO_LEAST, edge ?? Number.POSITIVE_INFINITY);
  return { near: ground * HAZE_FROM, far: Math.min(ground * HAZE_TO, far) };
}
