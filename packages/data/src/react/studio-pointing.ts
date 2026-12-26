import type { GroundPoint, ModelPoint, ScreenPoint, Way } from '@raylinea/domain';

/**
 * What the studio's camera asks the scene, as shapes alone: a reader of the studio's view
 * model never bundles the sums behind these (`pointed-at.ts`, `use-pointing.ts`).
 */

/** Where a world point (east, north, up) falls on the screen; `null` behind the eye. */
export type SteelScreenOf = (east: number, north: number, up: number) => ScreenPoint | null;

/** A line from the camera: where it stands, and one metre along the way it looks. */
export interface PointingLine {
  readonly from: ModelPoint;
  readonly way: Way;
}

export interface PointedAt {
  /** The point itself. */
  readonly at: ModelPoint;
  /** A thing's own middle at that height, so a tree turns round its trunk; `null`: a turn goes round `at`. */
  readonly round: ModelPoint | null;
}

/** What a person points at in 3D, read when the camera asks, from what stands in the scene then. */
export interface StudioPointing {
  readonly pointedAt: (
    line: PointingLine,
    screenOf: SteelScreenOf,
    on: ScreenPoint,
  ) => PointedAt | null;
  /** How high our own house stands over a place, which the camera keeps over. */
  readonly houseTopAt: (at: GroundPoint) => number;
}
