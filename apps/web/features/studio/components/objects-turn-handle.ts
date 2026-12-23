import type { ObjectShown } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';

/**
 * The turn handle of the picked thing in the top view (owner 2026-12-05: a thing can
 * be turned, and its controls stand next to it): a round knob past the thing's north side, as it is
 * turned; a drag round the thing turns it, in whole degrees, or in 15° steps with Shift held. Only
 * a thing added by hand that has sides to turn has one: not a round, a neighbour's outline, a
 * find or a thing a person locked. The knob is drawn on the page (`StudioObjectsOverlay`) where this puts it on the ground.
 */

/**
 * The knob's middle stands this far past the thing's side, on the ground and on the screen, the
 * larger: clear of the thing at any zoom, so a finger on it never covers the thing.
 */
const HANDLE_OUT_M = 1.2;
const HANDLE_OUT_PX = 36;
/** A press this near the knob's middle takes it: the larger of a reach on the ground and on the screen. */
const HANDLE_REACH_M = 0.4;
const HANDLE_REACH_PX = { mouse: 18, touch: 24 } as const;
const HALF = 0.5;
const HALF_TURN_DEG = 180;
const FULL_TURN_DEG = 360;
/** Shift held turns in these steps. */
const SNAP_DEG = 15;

/**
 * The picked thing's turn handle and the thing's middle, at the screen's scale (ground metres per
 * pixel); `null` where it has none.
 */
export function turnHandleOf(
  shown: readonly ObjectShown[],
  metresPerPixel: number,
): TurnHandle | null {
  const thing = shown.find((each) => each.ring === 'picked');
  if (thing === undefined || !thing.turnable || thing.locked) return null;
  const { plan } = thing;
  const out = plan.depth * HALF + Math.max(HANDLE_OUT_M, HANDLE_OUT_PX * metresPerPixel);
  const rad = (thing.turnDeg * Math.PI) / HALF_TURN_DEG;
  return {
    handle: {
      east: thing.at.east + out * Math.sin(rad),
      north: thing.at.north + out * Math.cos(rad),
    },
    middle: thing.at,
    half: { width: plan.width * HALF, depth: plan.depth * HALF },
    turnDeg: thing.turnDeg,
  };
}

/** The handle, the thing's middle it turns round, and the thing's half sizes and turn. */
export interface TurnHandle {
  readonly handle: GroundPoint;
  readonly middle: GroundPoint;
  readonly half: { readonly width: number; readonly depth: number };
  readonly turnDeg: number;
}

/** Whether a point of the ground lies on the thing itself: a press there moves it. */
export function onThing(turn: TurnHandle, at: GroundPoint): boolean {
  const rad = (-turn.turnDeg * Math.PI) / HALF_TURN_DEG;
  const e = at.east - turn.middle.east;
  const n = at.north - turn.middle.north;
  const across = e * Math.cos(rad) + n * Math.sin(rad);
  const along = -e * Math.sin(rad) + n * Math.cos(rad);
  return Math.abs(across) <= turn.half.width && Math.abs(along) <= turn.half.depth;
}

/** Whether a press at this point of the ground takes the handle. */
export function onTurnHandle(
  handle: GroundPoint,
  at: GroundPoint,
  metresPerPixel: number,
  touch: boolean,
): boolean {
  const reach = Math.max(
    HANDLE_REACH_M,
    HANDLE_REACH_PX[touch ? 'touch' : 'mouse'] * metresPerPixel,
  );
  return Math.hypot(at.east - handle.east, at.north - handle.north) <= reach;
}

/** The turn a pointer at this point asks for: clockwise from north, in (-180, 180]. */
export function turnTowards(middle: GroundPoint, at: GroundPoint, snap: boolean): number {
  const raw =
    (Math.atan2(at.east - middle.east, at.north - middle.north) * HALF_TURN_DEG) / Math.PI;
  const step = snap ? SNAP_DEG : 1;
  const kept = Math.round(raw / step) * step;
  return kept > HALF_TURN_DEG ? kept - FULL_TURN_DEG : kept;
}
