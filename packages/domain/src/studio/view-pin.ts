import type { Way } from './panel-rows';
import type { ModelPoint } from './roof-scene';

/**
 * A point of the model held at its place on the screen while the 3D camera turns, tilts and zooms:
 * the camera goes round what the person pressed, and toward what they point at, never
 * round a point of its own; a press on the sky holds the middle of the view. Pure sums: the screen's camera carries them out.
 */

/** How the camera stands to a point: how far off, its tilt from straight down and its turn, in radians. */
export interface ViewStand {
  readonly distance: number;
  readonly tilt: number;
  readonly turn: number;
}

/** Where the camera looks, and how it stands to it. */
export interface ModelView extends ViewStand {
  readonly target: ModelPoint;
}

/**
 * The point held, and how far it lies from the camera to the right, up and ahead, each as a share of
 * the camera's distance: a zoom scales all three alike, so the point keeps its place on the screen.
 */
export interface ViewPin {
  readonly point: ModelPoint;
  readonly right: number;
  readonly up: number;
  readonly ahead: number;
}

/** The camera's own ways for a tilt and a turn. */
function waysOf({ tilt, turn }: Pick<ModelView, 'tilt' | 'turn'>) {
  const [flat, high] = [Math.sin(tilt), Math.cos(tilt)];
  const [east, north] = [Math.sin(turn), Math.cos(turn)];
  return {
    ahead: { east: -flat * east, north: flat * north, up: -high },
    right: { east: north, north: east, up: 0 },
    up: { east: -high * east, north: high * north, up: flat },
  } as const satisfies Record<string, Way>;
}

/** How far one way goes along another. */
export const dotOf = (a: Way, b: Way): number => a.east * b.east + a.north * b.north + a.up * b.up;

/** The point `far` along a way. */
export const movedAlong = (from: ModelPoint, way: Way, far: number): ModelPoint => ({
  east: from.east + way.east * far,
  north: from.north + way.north * far,
  up: from.up + way.up * far,
});

/** Where a line of sight stands at a height; `null` behind where it starts, or beside the level. */
export function sightAtHeight(from: ModelPoint, way: Way, up: number): ModelPoint | null {
  const far = (up - from.up) / way.up;
  return Number.isFinite(far) && far >= 0 ? movedAlong(from, way, far) : null;
}

/** Where the camera stands for a view. */
export const eyeOf = (view: ModelView): ModelPoint =>
  movedAlong(view.target, waysOf(view).ahead, -view.distance);

/** A point held where the view shows it now. */
export function pinOf(view: ModelView, point: ModelPoint): ViewPin {
  const ways = waysOf(view);
  const eye = eyeOf(view);
  const to = { east: point.east - eye.east, north: point.north - eye.north, up: point.up - eye.up };
  return {
    point,
    right: dotOf(to, ways.right) / view.distance,
    up: dotOf(to, ways.up) / view.distance,
    ahead: dotOf(to, ways.ahead) / view.distance,
  };
}

/** The view that shows a held point at its place, for a distance, a tilt and a turn. */
export function pinnedView(pin: ViewPin, to: ViewStand): ModelView {
  const ways = waysOf(to);
  const beside = movedAlong(pin.point, ways.right, -pin.right * to.distance);
  const under = movedAlong(beside, ways.up, -pin.up * to.distance);
  // The camera stands back by the point's share; it looks at what lies its whole distance ahead.
  return { ...to, target: movedAlong(under, ways.ahead, (1 - pin.ahead) * to.distance) };
}

/** Ground farther than this many camera heights lies at the horizon: it is the sky's. */
const HORIZON_HEIGHTS = 6;

/** Whether a point met at a level lies at the horizon from a camera that stands there. */
export const atHorizon = (eye: ModelPoint, at: ModelPoint): boolean =>
  Math.hypot(at.east - eye.east, at.north - eye.north, at.up - eye.up) >
  HORIZON_HEIGHTS * Math.abs(eye.up - at.up);

/**
 * The farthest the camera may stand, as a distance to where it looks now, for a limit counted to a
 * level (the height the view was framed at) while a zoom goes round `point`. `null`: the camera
 * stands under the point, where a zoom out goes down, never farther from the level.
 */
export function farthestRound(
  view: ModelView,
  point: ModelPoint,
  limit: { readonly farthest: number; readonly levelM: number },
): number | null {
  const over = eyeOf(view).up - point.up;
  if (over <= 0) return null;
  const high = limit.farthest * Math.cos(view.tilt) + limit.levelM - point.up;
  return Math.max(0, high / over) * view.distance;
}
