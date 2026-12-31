'use client';
import type { ModelView, ViewPin, ZoomEnds } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone carries out its own moves; the phone opens the studio in its web view
import { pinnedView, zoomEndsOf } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { Spherical, Vector3 } from 'three';
import { worldPointAt } from './scene-point';

/**
 * Where the studio's camera is going, read off the rig, and whether its zoom stands at a
 * limit. The numbers are `domain`'s (`view-moves.ts`).
 */

// Where the camera is going, read again for each move.
const going = new Spherical();
const aimed = new Vector3();

/**
 * The view the camera is going to: where it looks, from how far, its tilt and its turn. Round a held
 * point (`pin`) the place looked at is the one the camera ends at, not where its ease has come to.
 */
export function rigView(rig: CameraControlsImpl, pin: ViewPin | null): ModelView {
  const { radius, phi, theta } = rig.getSpherical(going, true);
  const to = { distance: radius, tilt: phi, turn: theta };
  if (pin !== null) return pinnedView(pin, to);
  return { ...to, target: worldPointAt(rig.getTarget(aimed, true)) };
}

/** Whether the camera is going to the nearest or the farthest its limits allow now (A8). */
export function rigZoomEnds(rig: CameraControlsImpl): ZoomEnds {
  const { radius } = rig.getSpherical(going, true);
  return zoomEndsOf(radius, { nearest: rig.minDistance, farthest: rig.maxDistance });
}
