import type { GroundPoint } from './ground';
import { ringUnder } from './panel-quads';
import { LEVEL_GROUND, type RowGround } from './panel-rows';
import { type Plane, planeOf, upOn } from './roof-cuts';
import type { RoofFacts } from './roof-levels';
import type { RoofScene, SceneFace } from './roof-scene';

/**
 * The surface a saved row stands on. The design does not name it, because a side of a
 * roof has no name of its own: a row's middle finds it, and a row whose side has gone from under it
 * still stands on the nearest one, so it is drawn where a person can see that it no longer fits.
 */

export interface RowSurface {
  /** Its place among its roof's sides; `null` on a flat roof. */
  readonly side: number | null;
  readonly ground: RowGround;
  /** How high it stands above the datum at a place. */
  readonly deck: Plane;
}

const DEGREES = 180 / Math.PI;
const FULL_TURN = 360;

/** The slope and the fall of a plane. */
export function groundOf(deck: Plane): RowGround {
  return {
    slopeDeg: Math.atan(Math.hypot(deck.b, deck.c)) * DEGREES,
    downDeg: (Math.atan2(-deck.b, -deck.c) * DEGREES + FULL_TURN) % FULL_TURN,
  };
}

/** A gap is measured along a side where the market says so: from above it is this share of itself. */
export const seenAlong = (
  { setbackMeasure }: Pick<RoofFacts, 'setbackMeasure'>,
  slopeDeg: number,
): number => (setbackMeasure === 'along_face' ? Math.cos(slopeDeg / DEGREES) : 1);

/** The height of a roof's floor at a place: on its sloped side there, else its level top. */
export const floorUpAt = (
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  roof: number,
  at: GroundPoint,
): number => upOn(rowSurfaceOf(scene, roof, at).deck, at);

/** The surface of roof `roof` at a place, in the model as it is drawn. */
export function rowSurfaceOf(
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  roof: number,
  at: GroundPoint,
): RowSurface {
  const sides = scene.faces.filter((face) => face.roof === roof);
  if (sides.length === 0) {
    return {
      side: null,
      ground: LEVEL_GROUND,
      deck: { a: scene.levels[roof]?.topM ?? 0, b: 0, c: 0 },
    };
  }
  const side = ringUnder(
    sides.map((face) => [face.corners, ...face.holes]),
    at,
  );
  const deck = planeOf((sides[side] as SceneFace).corners);
  return { side, ground: groundOf(deck), deck };
}
