'use client';
import type { StudioPointing } from '@raylinea/data/react/studio';
import type { ModelPoint, ModelView, ViewPin, ViewStand } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone keeps out of the house; the phone opens the studio in its web view
import { eyeOf, pinnedView } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { MathUtils } from 'three';
import type { FrameTo } from './camera-framing';
import { worldPointAt } from './scene-point';

/**
 * The studio camera never stands in our own house nor under the ground: a house is
 * solid from its top down, so a camera over the top under it is clear. At a wall the camera climbs along
 * it, a little with each step; where it can not, the way that is blocked stops and the others go on.
 * A zoom out is never held: out of a corner it goes to the nearest place that is clear.
 */

/** The camera keeps this far over a roof, a parapet and the ground, and off a wall, in metres. */
const CLEAR_M = 0.3;
/** After a slow frame the way is checked in steps no longer than these, up to `STEPS_MOST`: no house is hopped through. */
const STEP_TURN = MathUtils.degToRad(10);
const STEP_M = 0.5;
const STEPS_MOST = 60;
/** At a wall the camera looks this much steeper at most with each step, tried in so many parts. */
const CLIMB_DEGREES = 3;
const CLIMB = MathUtils.degToRad(CLIMB_DEGREES);
const CLIMB_PARTS = 6;
/** A view that would end in the house is tried this much steeper each time. */
const STEEPER = MathUtils.degToRad(2);

type House = Pick<StudioPointing, 'houseTopAt'>;

/** The places round the camera the house is read at: under it, and as far off each way as it keeps. */
const ROUND = [
  [0, 0],
  [CLEAR_M, 0],
  [-CLEAR_M, 0],
  [0, CLEAR_M],
  [0, -CLEAR_M],
] as const;

const stands = (eye: ModelPoint, house: House): boolean =>
  ROUND.every(
    ([east, north]) =>
      eye.up >= house.houseTopAt({ east: eye.east + east, north: eye.north + north }) + CLEAR_M,
  );

const lerp = (from: number, to: number, share: number): number => from + (to - from) * share;

/** The stands a blocked step may take, the best first: up along the wall, then each way stopped. */
function* waysRound(next: ViewStand, { distance, tilt, turn }: ViewStand): Generator<ViewStand> {
  for (let part = 1; part <= CLIMB_PARTS; part++) {
    yield { ...next, tilt: Math.max(0, next.tilt - (CLIMB * part) / CLIMB_PARTS) };
  }
  yield { ...next, turn };
  yield { ...next, tilt };
  yield { ...next, turn, tilt };
  yield { distance, tilt, turn };
}

/** The goal with each part the way changed kept as the way has it. */
const heldIn = (goal: ViewStand, next: ViewStand, way: ViewStand): ViewStand => ({
  distance: way.distance === next.distance ? goal.distance : way.distance,
  tilt: way.tilt === next.tilt ? goal.tilt : way.tilt,
  turn: way.turn === next.turn ? goal.turn : way.turn,
});

/** Each farther stand a zoom out of a corner tries, this many times as far as the one before. */
const FARTHER = 1.15;
/** A zoom out wants to see more: a steeper look costs this many times what standing farther does. */
const STEEPER_COST = 3;

/**
 * Out of a corner: the clear stand at least as far as asked that changes the view least, its distance
 * and its tilt; `null` with none inside the limit.
 */
function wayOut(pin: ViewPin, asked: ViewStand, farthest: number, house: House): ViewStand | null {
  let best: { readonly stand: ViewStand; readonly change: number } | null = null;
  for (let distance = asked.distance; distance <= farthest; distance *= FARTHER) {
    for (let tilt = asked.tilt; tilt >= 0; tilt -= STEEPER) {
      const stand = { ...asked, distance, tilt };
      const change = Math.log(distance / asked.distance) + (asked.tilt - tilt) * STEEPER_COST;
      if (best !== null && change >= best.change) break;
      if (stands(eyeOf(pinnedView(pin, stand)), house)) best = { stand, change };
    }
  }
  return best?.stand ?? null;
}

/** The camera's step round a pin from where it stood clear toward `to`, as far as it stays clear. */
function step(pin: ViewPin, from: ViewStand, to: ViewStand, house: House): ViewStand {
  const eye = (stand: ViewStand) => eyeOf(pinnedView(pin, stand));
  const clear = (stand: ViewStand) => stands(eye(stand), house);
  // A camera already in the house (a roof raised over it) is blocked by nothing on its way out.
  const [a, b] = [eye(from), eye(to)];
  if (inside(a, house)) return to;
  const far = Math.hypot(b.east - a.east, b.north - a.north, b.up - a.up);
  const turned = Math.max(Math.abs(to.turn - from.turn), Math.abs(to.tilt - from.tilt));
  const steps = Math.min(
    STEPS_MOST,
    Math.max(1, Math.ceil(turned / STEP_TURN), Math.ceil(far / STEP_M)),
  );
  let [good, goal] = [from, to];
  for (let i = 0; i < steps; i++) {
    const share = 1 / (steps - i);
    const next = {
      distance: lerp(good.distance, goal.distance, share),
      tilt: lerp(good.tilt, goal.tilt, share),
      turn: lerp(good.turn, goal.turn, share),
    };
    const way = clear(next) ? next : ([...waysRound(next, good)].find(clear) ?? good);
    // What was stopped or climbed stays so for the rest of the way.
    goal = heldIn(goal, next, way);
    good = way;
  }
  return good;
}

/** The tilt nearest to a view's own, no lower, from which the camera stands clear; its own with none. */
function tiltFrom(view: ModelView, house: House): number {
  for (let tilt = view.tilt; tilt >= 0; tilt -= STEEPER) {
    if (stands(eyeOf({ ...view, tilt }), house)) return tilt;
  }
  return view.tilt;
}

/** A frame whose end lies in the house is flown to from steeper above: a flight ends clear of it. */
export function outOfHouse<To extends FrameTo>(to: To, rig: CameraControlsImpl, house: House): To {
  const view = {
    ...{ target: worldPointAt(to.at), distance: to.going, tilt: to.tilt },
    turn: to.turn ?? rig.azimuthAngle,
  };
  return { ...to, tilt: tiltFrom(view, house) };
}

/** The near plane never comes nearer than this, in metres. */
const NEAREST_M = 0.05;

/** How far round the camera nothing of the house stands, up to `far`: the near plane cuts none of it open. */
export function roomRound(eye: ModelPoint, far: number, house: House): number {
  for (let room = far; room > NEAREST_M; room /= 2) {
    const free = ROUND.every(([east, north]) => {
      const at = {
        east: eye.east + (east / CLEAR_M) * room,
        north: eye.north + (north / CLEAR_M) * room,
      };
      return eye.up - room >= house.houseTopAt(at);
    });
    if (free) return room;
  }
  return NEAREST_M;
}

/** Whether a camera stands in the house: a roof raised over it. */
const inside = (eye: ModelPoint, house: House): boolean => eye.up < house.houseTopAt(eye);

/** Whether a camera moved straight from one place to another stands clear all the way. */
function walks(from: ModelPoint, to: ModelPoint, house: House): boolean {
  const far = Math.hypot(to.east - from.east, to.north - from.north, to.up - from.up);
  const steps = Math.min(STEPS_MOST, Math.max(1, Math.ceil(far / STEP_M)));
  return Array.from({ length: steps }, (_, i) => (i + 1) / steps).every((share) =>
    stands(
      {
        east: lerp(from.east, to.east, share),
        north: lerp(from.north, to.north, share),
        up: lerp(from.up, to.up, share),
      },
      house,
    ),
  );
}

export const clearWay = { inside, step, walks, wayOut, stands };
