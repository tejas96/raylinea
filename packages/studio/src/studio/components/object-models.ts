'use client';
import type { ObjectShown } from '@raylinea/data/react';
import { useEffect, useState } from 'react';
import type { BufferGeometry, Material, Mesh, Object3D } from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ModelMotion, shapeInPlace } from './object-motion';

/**
 * The Objects step's models: each served file is read once and kept for the page;
 * the Draco reader is the site's own copy, never an outside address.
 */

/** One drawn part of a model: its shape and its material, at its place in the model. */
export interface ModelPart {
  readonly geometry: BufferGeometry;
  readonly material: Material;
  /** The model's motion when this part moves with it: by its moving nodes, or by shape keys. */
  readonly motion: ModelMotion | null;
  /** Its points ride on the model's moving nodes. */
  readonly rides: boolean;
  /** It moves by shape keys (a flag). */
  readonly waves: boolean;
}

const ROOT = '/studio/objects';
const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/studio/draco/'));
const kept = new Map<string, Promise<readonly ModelPart[]>>();
/** A part that rides on the model's moving nodes carries, per point, which one (1-based). */
const MOVE_ATTRIBUTE = '_move';

const isShade = (node: Object3D) =>
  node.userData.raylinea_role === 'shade_proxy' || node.name.startsWith('Shade_Proxy');

/**
 * A model's drawn parts, its hidden shade shapes left out, each at the pose its clips start from.
 * The parts that move share the model's one motion; a still model has none.
 */
function partsOf(gltf: GLTF): ModelPart[] {
  const { scene } = gltf;
  scene.updateMatrixWorld(true);
  const motion = ModelMotion.of(gltf);
  const parts: ModelPart[] = [];
  scene.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh || isShade(mesh) || (mesh.parent !== null && isShade(mesh.parent))) return;
    const geometry = shapeInPlace(mesh);
    const rides = motion?.turns === true && geometry.getAttribute(MOVE_ATTRIBUTE) !== undefined;
    const waves = motion !== null && mesh.morphTargetInfluences !== undefined;
    const material = mesh.material as Material;
    parts.push({ geometry, material, motion: rides || waves ? motion : null, rides, waves });
  });
  return parts;
}

/** A level's file, or `null` for a thing drawn as a plain shape or by its shade only. */
const LEVEL = { lod0: 0, lod1: 1, lod2: 2 } as const;

/** The model file a thing is drawn from at its level; `null` for one drawn plain or by its shade only. */
export function shownFileOf(thing: ObjectShown): string | null {
  return thing.model === null || !(thing.drawn in LEVEL)
    ? null
    : modelFileOf(thing.model, LEVEL[thing.drawn as keyof typeof LEVEL]);
}

/**
 * The things drawn as models, by file and look: one instanced mesh each. A tree past the ones
 * drawn in full is drawn by its shade only: its lightest model casts, and nothing is drawn.
 */
export function modelGroupsOf(things: readonly ObjectShown[]): Map<string, ObjectShown[]> {
  const byFile = new Map<string, ObjectShown[]>();
  for (const thing of things) {
    if (thing.model === null) continue;
    const shadeOnly = thing.drawn === 'shade';
    if (shadeOnly ? !thing.casts : !(thing.drawn in LEVEL)) continue;
    const level = shadeOnly ? LEVEL.lod2 : LEVEL[thing.drawn as keyof typeof LEVEL];
    const key = `${modelFileOf(thing.model, level)}#${shadeOnly ? 'shade' : thing.look}`;
    byFile.set(key, [...(byFile.get(key) ?? []), thing]);
  }
  return byFile;
}

/** The file of a model at a detail level. */
export const modelFileOf = (model: string, level: 0 | 1 | 2) => `${ROOT}/${model}_lod${level}.glb`;

/** A file's drawn parts, read once for the page. */
export function partsAt(file: string): Promise<readonly ModelPart[]> {
  const known = kept.get(file);
  if (known !== undefined) return known;
  const read = loader.loadAsync(file).then(partsOf);
  // A file that failed is asked for again next time, not kept failed.
  read.catch(() => kept.delete(file));
  kept.set(file, read);
  return read;
}

/** Waits for the models of these things; `false`: one could not be read, and its thing stands as a plain shape. */
export async function modelsRead(things: readonly ObjectShown[]): Promise<boolean> {
  const read = await Promise.allSettled(
    things.flatMap((thing) => {
      const file = shownFileOf(thing);
      // The scene asked for each as it drew its things: one that is not kept failed then, and is not drawn yet.
      return file === null ? [] : [kept.get(file) ?? Promise.reject(new Error(file))];
    }),
  );
  return read.every(({ status }) => status === 'fulfilled');
}

/** Each file's parts once they have come; a file still on its way, or failed, is absent. */
export function useModelParts(files: readonly string[]): {
  readonly come: ReadonlyMap<string, readonly ModelPart[]>;
  /** The files that could not be read: their things are drawn as plain shapes. */
  readonly failed: ReadonlySet<string>;
} {
  const [come, setCome] = useState<ReadonlyMap<string, readonly ModelPart[]>>(() => new Map());
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const wanted = files.join('|');
  useEffect(() => {
    let live = true;
    for (const file of wanted === '' ? [] : wanted.split('|')) {
      partsAt(file)
        .then((parts) => {
          if (!live) return;
          setCome((before) => (before.has(file) ? before : new Map(before).set(file, parts)));
          // A file read on a later try is no longer failed: its things are drawn as the model.
          setFailed((before) => {
            if (!before.has(file)) return before;
            const after = new Set(before);
            after.delete(file);
            return after;
          });
        })
        .catch(() => {
          if (live) setFailed((before) => new Set(before).add(file));
        });
    }
    return () => {
      live = false;
    };
  }, [wanted]);
  return { come, failed };
}
