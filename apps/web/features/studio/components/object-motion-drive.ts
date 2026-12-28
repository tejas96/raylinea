'use client';
import type { ObjectShown } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';

import { useFrame, useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useState } from 'react';
import {
  Frustum,
  type InstancedMesh,
  Matrix4,
  Mesh,
  Sphere,
  type Texture,
  type WebGLRenderTarget,
} from 'three';
import { skyMapOf } from '../../../lib/scene/calm-sky';
import type { ModelPart } from './object-models';
import { type ModelMotion, phaseOf } from './object-motion';

/**
 * Plays a part's motion while it can be seen: each
 * frame it draws asks for the next, only while `moving` holds (the 3D view, full detail, no reduced
 * motion) and a thing of the part stands in the camera's view. A hidden page draws no frame, so
 * the loop rests with it; once it stops, the parts hold the pose they reached.
 */
export function useMotionDrive(
  mesh: RefObject<InstancedMesh | null>,
  part: ModelPart,
  things: readonly ObjectShown[],
  moving: boolean,
) {
  const invalidate = useThree((state) => state.invalidate);
  const motion = moving ? part.motion : null;
  useEffect(() => {
    if (motion !== null) invalidate();
  }, [motion, invalidate]);
  const seen = useMemo(
    () => ({
      frustum: new Frustum(),
      view: new Matrix4(),
      sphere: new Sphere(),
      weights: new Mesh(),
    }),
    [],
  );
  useFrame(({ camera, clock }) => {
    const node = mesh.current;
    if (motion === null || node === null || node.boundingSphere === null) return;
    seen.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    seen.frustum.setFromProjectionMatrix(seen.view);
    seen.sphere.copy(node.boundingSphere).applyMatrix4(node.matrixWorld);
    if (!seen.frustum.intersectsSphere(seen.sphere)) return;
    motion.sampleAt(clock.elapsedTime);
    if (part.waves) weighEach(node, things, motion, seen.weights);
    invalidate();
  });
}

/**
 * Each thing's shape-key weights, at its phase (at rest when its model has no motion). three's
 * instanced mesh keeps no weights of its own: drawn before every thing has its own, it throws on
 * each frame and the frame loop never ends.
 */
export function weighEach(
  node: InstancedMesh,
  things: readonly ObjectShown[],
  motion: ModelMotion | null,
  holder: Mesh = new Mesh(),
) {
  const keys = node.geometry.morphAttributes.position?.length ?? 0;
  for (const [i, thing] of things.entries()) {
    const weights = motion?.weightsAt(phaseOf(thing.id)) ?? [];
    holder.morphTargetInfluences = Array.from({ length: keys }, (_, k) => weights[k] ?? 0);
    node.setMorphAt(i, holder);
  }
  if (node.morphTexture !== null) node.morphTexture.needsUpdate = true;
}

/**
 * The sky the models reflect (`skyMapOf`), made once per theme. It lights only the models' own look;
 * the roofs and the scan keep theirs.
 */
export function useObjectSky(palette: ThemePalette): Texture | null {
  const gl = useThree((state) => state.gl);
  const [sky, setSky] = useState<WebGLRenderTarget | null>(null);
  // Made in an effect, never while rendering: a render React throws away makes nothing, and the
  // map is let go by the same effect that made it.
  useEffect(() => {
    const made = skyMapOf(gl, palette);
    setSky(made);
    return () => {
      setSky(null);
      made.dispose();
    };
  }, [gl, palette]);
  return sky?.texture ?? null;
}
