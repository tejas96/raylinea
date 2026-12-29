import type { PerspectiveCamera } from 'three';
import { skyDistance } from './StudioSkyDome';

/**
 * How big the studio's 3D scene is: the plain ground, the sky's dome and the camera's
 * far plane, for the ground a design may show.
 */

/** The ground plane round the picture, or the plain ground with none: a square this wide. */
const GROUND_SIDE_M = 1_200;
/** The plain ground's side with no wider reach, in metres. */
export function groundSideLeast(): number {
  return GROUND_SIDE_M;
}
/** The camera's far plane: never nearer than this. */
const FAR_LEAST_M = 3_000;
/** Past a wider reach the plain ground runs this many reaches across, and the sky stands this many off. */
const GROUND_PER_REACH = 1.4;
const SKY_PER_REACH = 2;

/** How big the scene is: the plain ground's side, the sky's dome, and the nearest far plane. */
export interface SceneRoom {
  readonly groundSide: number;
  readonly skyRadius: number;
  readonly farLeast: number;
}

/**
 * The scene's size for the ground a design may show (the owner's rulings: a square 730 m across
 * for a roof design, 3 km for ground). A reach the sky's dome already covers keeps
 * the scene as it was — the pictures cover its far corners; a wider one (a ground design) grows the
 * plain ground, the sky and the far plane with it, so the far land is never cut off.
 */
export function sceneRoomOf(reachAcross: number | null): SceneRoom {
  if (reachAcross === null || reachAcross <= skyDistance()) {
    return { groundSide: GROUND_SIDE_M, skyRadius: skyDistance(), farLeast: FAR_LEAST_M };
  }
  const skyRadius = reachAcross * SKY_PER_REACH;
  return {
    groundSide: reachAcross * GROUND_PER_REACH,
    skyRadius,
    farLeast: skyRadius + reachAcross,
  };
}

/**
 * The camera's near plane, at most this share of its distance: depth stays fine enough at every zoom that
 * the ground's layers, a centimetre apart, never show through each other.
 */
const NEAR_SHARE = 0.02;
export const nearPlaneOf = (distance: number): number => distance * NEAR_SHARE;

/** The camera's far plane, a share of how far it stands off. */
const FAR_SHARE = 4;

/**
 * The camera's near and far planes: the near one as given, the far one a share of how far it stands
 * off, never nearer than the scene's own room — so a ground design's far land is never cut off.
 */
export function keepPlanes(
  camera: PerspectiveCamera,
  room: SceneRoom,
  distance: number,
  near: number,
): void {
  const far = Math.max(room.farLeast, distance * FAR_SHARE);
  if (camera.near === near && camera.far === far) return;
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
}
