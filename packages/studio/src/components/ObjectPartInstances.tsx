'use client';
import type { ObjectShown } from '@raylinea/data/react';

import { useThree } from '@react-three/fiber';
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry,
  InstancedBufferAttribute,
  type InstancedMesh,
  type Material,
  Matrix4,
  type MeshStandardMaterial,
  Quaternion,
  type Texture,
  Vector3,
} from 'three';
import type { ModelPart } from './object-models';
import { partMaterialOf, phaseOf, turnedDepthOf } from './object-motion';
import { useMotionDrive, weighEach } from './object-motion-drive';
import { castDepthOf } from './sun-shadow-filter';

/** Scene space: x east, y up, z south. */
const UP = new Vector3(0, 1, 0);
const DEGREES = 180;
/** A thing's turn, in degrees clockwise from north, as the scene's turn about up. */
export const turnRadiansOf = (turnDeg: number) => (-turnDeg * Math.PI) / DEGREES;
/**
 * How strongly the sky shows on a model's own look: a soft fill and the sheen on its paint, under
 * the sky's light the whole scene already takes, so a model reads lit, never glowing.
 */
const SKY_ON_MODELS = 0.55;

/** How a model's own look is lit and whether its parts move. */
export interface ObjectsLook {
  /** The sky the models reflect; `null` until it is made. */
  readonly sky: Texture | null;
  /** The sky's share of the light now (`SceneLightView.sky`). */
  readonly skyShare: number;
  /** The models' own motion plays. */
  readonly moving: boolean;
}

/** Where an instance stands: its place, its turn and its size against the model's own. */
function matrixOf(thing: ObjectShown): Matrix4 {
  const turn = new Quaternion().setFromAxisAngle(UP, turnRadiansOf(thing.turnDeg));
  const scale = new Vector3(
    thing.width / thing.modelSize.width,
    thing.height / thing.modelSize.height,
    thing.depth / thing.modelSize.depth,
  );
  return new Matrix4().compose(
    new Vector3(thing.at.east, thing.footM, -thing.at.north),
    turn,
    scale,
  );
}

/** A shape that shares the part's points and keeps its own per-thing phase. */
function phasedShapeOf(geometry: BufferGeometry): BufferGeometry {
  const own = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    own.setAttribute(name, attribute);
  }
  own.setIndex(geometry.index);
  own.morphAttributes = geometry.morphAttributes;
  own.morphTargetsRelative = geometry.morphTargetsRelative;
  for (const group of geometry.groups) own.addGroup(group.start, group.count, group.materialIndex);
  return own;
}

/** A part's own look on its model: its material, the sky on it, turned where it moves. */
function useOwnLook(part: ModelPart, own: boolean, look: ObjectsLook | null) {
  const material = useMemo(
    () => (own ? partMaterialOf(part.material, part.motion, part.rides) : null),
    [own, part],
  );
  useEffect(() => () => material?.dispose(), [material]);
  const depth = useMemo(() => {
    if (!own) return null;
    return part.rides && part.motion !== null ? turnedDepthOf(part.motion) : castDepthOf();
  }, [own, part]);
  useEffect(() => () => depth?.dispose(), [depth]);
  const sky = look?.sky ?? null;
  const share = look?.skyShare ?? 0;
  useLayoutEffect(() => {
    const lit = material as MeshStandardMaterial | null;
    if (lit === null || !('envMap' in lit)) return;
    // A new map, or none, builds the shader again; a new strength does not.
    if (lit.envMap !== sky) lit.needsUpdate = true;
    lit.envMap = sky;
    lit.envMapIntensity = SKY_ON_MODELS * share;
  }, [material, sky, share]);
  return { material, depth };
}

/** One part of one model at one level and look, for every thing that shows it. */
export const PartInstances = memo(function PartInstances({
  part,
  things,
  glass,
  shadowOnly = null,
  look = null,
}: {
  part: ModelPart;
  things: readonly ObjectShown[];
  glass: Material | null;
  /** A thing drawn by its shade only: it casts, through a material that draws nothing. */
  shadowOnly?: Material | null;
  /** The model's own look: the sky on it and its motion; `null` for a plain shape. */
  look?: ObjectsLook | null;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  // Only the model's own look moves and takes the sky: glass and a shade-only tree stay still.
  const own = glass === null && shadowOnly === null && look !== null;
  const moves = own && part.motion !== null;
  const geometry = useMemo(
    () => (moves ? phasedShapeOf(part.geometry) : part.geometry),
    [moves, part.geometry],
  );
  useEffect(
    () => () => (geometry === part.geometry ? undefined : geometry.dispose()),
    [geometry, part.geometry],
  );
  const { material, depth } = useOwnLook(part, own, look);
  useLayoutEffect(() => {
    const node = mesh.current;
    if (node === null) return;
    for (const [i, thing] of things.entries()) node.setMatrixAt(i, matrixOf(thing));
    node.count = things.length;
    node.instanceMatrix.needsUpdate = true;
    if (moves) {
      const phases = Float32Array.from(things, (thing) => phaseOf(thing.id));
      geometry.setAttribute('hgPhase', new InstancedBufferAttribute(phases, 1));
    }
    // Any part with shape keys, glass too, gets each thing's weights before it is drawn.
    if (geometry.morphAttributes.position !== undefined) weighEach(node, things, part.motion);
    node.computeBoundingSphere();
    invalidate();
  }, [things, invalidate, moves, geometry, part.motion]);
  useMotionDrive(mesh, part, things, moves && look?.moving === true);
  const casts = glass === null && things.some((thing) => thing.casts);
  return (
    <instancedMesh
      ref={mesh}
      args={[
        geometry,
        shadowOnly ?? glass ?? material ?? part.material,
        Math.max(1, things.length),
      ]}
      customDepthMaterial={depth ?? undefined}
      castShadow={casts}
      receiveShadow={glass === null && shadowOnly === null}
      frustumCulled={false}
    />
  );
});
