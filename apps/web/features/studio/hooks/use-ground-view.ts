'use client';
import type { GroundBox, TileView } from '@raylinea/domain';
import { useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { useEffect, useState } from 'react';
import { type Camera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { dotMetres } from '../components/camera-limits';

/** The screen's four corners, in the camera's own units (−1 to 1). */
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const GROUND = new Plane(new Vector3(0, 1, 0), 0);

/**
 * The ground on screen, as the tiles are picked for it: the screen's corners on the ground and the
 * ground one screen point covers at the middle, in the picture's own metres (`scale` undone).
 * `null` where a corner looks past the horizon: no view tiles there.
 */
function groundViewOf(
  camera: Camera,
  distance: number,
  height: number,
  pixelRatio: number,
  scale: number,
): TileView | null {
  const ray = new Raycaster();
  const hit = new Vector3();
  const corners = [];
  for (const [x, y] of CORNERS) {
    ray.setFromCamera(new Vector2(x, y), camera);
    if (ray.ray.intersectPlane(GROUND, hit) === null) return null;
    // Scene x runs east and z south.
    corners.push({ east: hit.x / scale, north: -hit.z / scale });
  }
  return { corners, metresPerPoint: dotMetres(distance, height) / scale, pixelRatio };
}

/**
 * The ground the view shows, read when the camera comes to rest — camera-controls' `rest`, and
 * `sleep`, which a move made in one frame (Reduce Motion) sends without a `rest` — and when the
 * window or its bars change size. Nothing is read while the hand moves: tiles are asked only for a
 * view that stays (`T-M05-002`, the owner's plan of 11 Dec 2026). Off (`null`) outside the top view.
 */
export function useGroundView(on: boolean, scale: number): TileView | null {
  const controls = useThree((three) => three.controls) as CameraControlsImpl | null;
  const camera = useThree((three) => three.camera);
  const size = useThree((three) => three.size);
  const gl = useThree((three) => three.gl);
  const [view, setView] = useState<TileView | null>(null);
  useEffect(() => {
    if (!on || controls === null) {
      setView(null);
      return;
    }
    const read = () => {
      camera.updateMatrixWorld();
      setView(groundViewOf(camera, controls.distance, size.height, gl.getPixelRatio(), scale));
    };
    read();
    controls.addEventListener('rest', read);
    controls.addEventListener('sleep', read);
    return () => {
      controls.removeEventListener('rest', read);
      controls.removeEventListener('sleep', read);
    };
  }, [on, controls, camera, size, gl, scale]);
  return view;
}

/** How far the 3D view's ground reaches past the point it looks at, in camera distances: its haze's end. */
const SEEN_PER_DISTANCE = 2.4;

/**
 * Whether the 3D view's ground reaches past a box (the wide picture, in the picture's own metres):
 * the point looked at and its haze's end, read when the camera comes to rest. Off in the top view.
 */
export function useSeenPast(on: boolean, scale: number, box: GroundBox): boolean {
  const controls = useThree((three) => three.controls) as CameraControlsImpl | null;
  const [past, setPast] = useState(false);
  const { west, east, south, north } = box;
  useEffect(() => {
    if (!on || controls === null) return;
    const looked = new Vector3();
    const read = () => {
      controls.getTarget(looked);
      const reach = (controls.distance * SEEN_PER_DISTANCE) / scale;
      const [x, y] = [looked.x / scale, -looked.z / scale];
      setPast(x - reach < west || x + reach > east || y - reach < south || y + reach > north);
    };
    read();
    controls.addEventListener('rest', read);
    controls.addEventListener('sleep', read);
    return () => {
      controls.removeEventListener('rest', read);
      controls.removeEventListener('sleep', read);
    };
  }, [on, controls, scale, west, east, south, north]);
  return on && past;
}
