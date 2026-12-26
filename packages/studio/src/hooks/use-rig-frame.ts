'use client';
import type { GroundBox, ZoomEnds } from '@raylinea/domain';
import { useFrame, useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { type RefObject, useRef } from 'react';
import { Fog, type PerspectiveCamera, Vector3 } from 'three';
import type { CameraFraming } from '../components/camera-framing';
import type { CameraGrip } from '../components/camera-grip';
import { hazeOf } from '../components/camera-limits';
import { rigZoomEnds } from '../components/camera-moves';
import { keepPlanes, type SceneRoom } from '../components/scene-room';

/**
 * The camera's near plane, at most this share of its distance: depth stays fine enough at every zoom that
 * the ground's layers, a centimetre apart, never show through each other.
 */
const NEAR_SHARE = 0.02;

/**
 * Each drawn frame places the camera for the person's hold on the map, then sets the haze from where the
 * camera stands now, the limits for the tilt it is going to, and the room it may look in; and tells the
 * view's turn and its zoom's ends as they change.
 */
export function useRigFrame(
  controls: RefObject<CameraControlsImpl | null>,
  { grip, framing }: { readonly grip: CameraGrip; readonly framing: CameraFraming },
  { box, room }: { readonly box: GroundBox | null; readonly room: SceneRoom },
  {
    onTurn,
    onZoomEnds,
  }: {
    readonly onTurn: (turn: number) => void;
    readonly onZoomEnds: (ends: ZoomEnds) => void;
  },
): void {
  const camera = useThree((three) => three.camera) as PerspectiveCamera;
  const scene = useThree((three) => three.scene);
  const told = useRef<number | null>(null);
  const toldEnds = useRef<ZoomEnds | null>(null);
  const looked = useRef(new Vector3()).current;
  useFrame(() => {
    const rig = controls.current;
    if (rig === null) return;
    grip.follow();
    const { fog } = scene;
    // The far ground fades into the sky, or the page straight down, before the picture's edge.
    if (fog instanceof Fog) {
      const haze = hazeOf(
        camera.position,
        rig.getTarget(looked),
        rig.polarAngle,
        rig.distance,
        box,
      );
      fog.near = haze.near;
      fog.far = haze.far;
    }
    const near = grip.roomRound(rig.distance * NEAR_SHARE);
    keepPlanes(camera, room, rig.distance, near);
    if (told.current !== rig.azimuthAngle) {
      told.current = rig.azimuthAngle;
      onTurn(rig.azimuthAngle);
    }
    framing.keepIn(rig);
    const ends = rigZoomEnds(rig);
    const was = toldEnds.current;
    if (was === null || was.nearest !== ends.nearest || was.farthest !== ends.farthest) {
      toldEnds.current = ends;
      onZoomEnds(ends);
    }
  });
}
