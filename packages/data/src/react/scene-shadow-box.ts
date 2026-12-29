import {
  type GroundBox,
  type GroundSeen,
  longestWayOf,
  type RoofScene,
  type ShadowBox,
  shadowBoxOf,
  shadowBoxSeen,
  shadowDepthOf,
  shadowMapTurnOf,
} from '@raylinea/domain';
import type { TowardSun } from './sun-sky-view';

/**
 * Where the 3D's shadows fall (S2.5, H14): domain's box over the roofs as the scene
 * draws them — their points times the picture's scale — and over the scan's ground while the
 * scan shows, in LiDAR, with the time strip open or not.
 */
export function sceneShadowBoxOf(
  scene: RoofScene,
  scale: number,
  scan: GroundBox | null,
): ShadowBox {
  const points = scene.prisms.flatMap((prism) => prism.outer);
  const easts = points.map((point) => point.east * scale);
  const norths = points.map((point) => point.north * scale);
  const roofs =
    points.length === 0
      ? null
      : {
          west: Math.min(...easts),
          east: Math.max(...easts),
          south: Math.min(...norths),
          north: Math.max(...norths),
          tallestM: Math.max(0, ...scene.prisms.map((prism) => prism.topM)),
        };
  return shadowBoxOf(roofs, scan);
}

/** Where the sun's shadow map lies and how deep it reaches, as the scene's light takes them. */
export interface SceneShadowMap {
  readonly box: ShadowBox;
  /** How far off the box's middle the light stands, and its near and far planes from there. */
  readonly distanceM: number;
  readonly nearM: number;
  readonly farM: number;
}

/**
 * The shadow map for the part of `room` the view shows (C7): tight round what the person is close
 * on, the whole of `room` from far or with no ground in view (`seen` `null`); its depth from the
 * box, so no corner is cut. The same object while the box stays, so the light is set again only
 * when it moves.
 */
export function sceneShadowMapOf(
  room: ShadowBox,
  seen: GroundSeen | null,
  before: SceneShadowMap | null,
): SceneShadowMap {
  const box = shadowBoxSeen(room, seen);
  const same =
    before !== null &&
    before.box.east === box.east &&
    before.box.north === box.north &&
    before.box.halfM === box.halfM;
  return same ? before : { box, ...shadowDepthOf(box.halfM) };
}

/** The way the longest side of the roofs runs, in radians from east toward north. */
export const sceneLongestWayOf = (scene: RoofScene): number =>
  longestWayOf(scene.prisms.map((prism) => prism.outer));

/** How far the shadow map is turned for a house of this longest way and this sun, so no edge of a shadow waves (C7). */
export const sceneShadowTurnOf = (way: number, toward: TowardSun): number =>
  shadowMapTurnOf(way, toward);
