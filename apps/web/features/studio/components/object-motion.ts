'use client';
import {
  AnimationMixer,
  type BufferAttribute,
  type BufferGeometry,
  DataTexture,
  FloatType,
  type Material,
  Matrix3,
  Matrix4,
  type Mesh,
  type Object3D,
  PropertyBinding,
  RGBAFormat,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { castDepthOf } from '../../../lib/scene/sun-shadow-filter';

/**
 * The models' own motion (a rotor, a fan, leaves, a flag), played as Blender made it. The export
 * keeps each model one mesh: every point carries which moving node it rides on (`_move`), and the
 * nodes travel bare with their clips. Here each node's turn is sampled once a frame into a small
 * texture and the graphics chip turns each point by it, so a model stays one draw call per
 * material however many parts move. A part that moves by shape keys plays its weights per thing.
 */

/** How many starting points the things of one model spread over, so a row of fans never turns as one. */
const PHASES = 4;
/** One 4×4 matrix is 4 texels of 4 floats. */
const TEXELS_PER_MATRIX = 4;
const FLOATS_PER_TEXEL = 4;
const MATRIX_FLOATS = 16;
const IDENTITY = new Matrix4().toArray();
/** A small prime that spreads ids over the phases. */
const HASH_STEP = 31;

/** Which starting point a thing takes: the same for a thing every time, from its id. */
export function phaseOf(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * HASH_STEP + id.charCodeAt(i)) % PHASES;
  return hash;
}

/** A model's motion, sampled at a time for each phase. */
export class ModelMotion {
  /** Each moving node's turn from its rest, per phase: a row per phase, node 0 the still one. */
  readonly texture: DataTexture;
  /** Moving nodes turn points (a rotor); without any, only a shape-key part moves. */
  readonly turns: boolean;
  private readonly mixer: AnimationMixer;
  private readonly scene: Object3D;
  private readonly nodes: readonly Object3D[];
  private readonly restInverse: readonly Matrix4[];
  private readonly wave: Mesh | null;
  private readonly weights: number[][];
  private readonly loopS: number;
  private sampledS = Number.NaN;
  private readonly turn = new Matrix4();

  /** A model's motion, or `null` for a model with no clip. */
  static of(gltf: GLTF): ModelMotion | null {
    return gltf.animations.length === 0 ? null : new ModelMotion(gltf);
  }

  private constructor(gltf: GLTF) {
    this.scene = gltf.scene;
    this.mixer = new AnimationMixer(gltf.scene);
    for (const clip of gltf.animations) this.mixer.clipAction(clip).play();
    this.loopS = Math.max(...gltf.animations.map((clip) => clip.duration));
    let names: readonly string[] = [];
    let wave: Mesh | null = null;
    gltf.scene.traverse((node) => {
      if (Array.isArray(node.userData.moves)) names = node.userData.moves as string[];
      const mesh = node as Mesh;
      if (mesh.isMesh && mesh.morphTargetInfluences !== undefined) wave = mesh;
    });
    this.wave = wave;
    this.nodes = names.flatMap((name) => {
      const node = gltf.scene.getObjectByName(PropertyBinding.sanitizeNodeName(name));
      return node === undefined ? [] : [node];
    });
    this.turns = this.nodes.length > 0;
    this.mixer.setTime(0);
    gltf.scene.updateMatrixWorld(true);
    this.restInverse = this.nodes.map((node) => node.matrixWorld.clone().invert());
    const width = TEXELS_PER_MATRIX * (this.nodes.length + 1);
    this.texture = new DataTexture(
      new Float32Array(width * PHASES * FLOATS_PER_TEXEL),
      width,
      PHASES,
      RGBAFormat,
      FloatType,
    );
    this.weights = Array.from({ length: PHASES }, () => []);
    this.sampleAt(0);
  }

  /** The pose at this time in seconds, each phase a share of the loop on; once per time. */
  sampleAt(timeS: number): void {
    if (timeS === this.sampledS) return;
    this.sampledS = timeS;
    const data = this.texture.image.data as Float32Array;
    const row = (this.nodes.length + 1) * MATRIX_FLOATS;
    for (let phase = 0; phase < PHASES; phase++) {
      this.mixer.setTime(timeS + (this.loopS * phase) / PHASES);
      this.scene.updateMatrixWorld(true);
      data.set(IDENTITY, phase * row);
      for (const [i, node] of this.nodes.entries()) {
        const restInverse = this.restInverse[i];
        if (restInverse === undefined) continue;
        this.turn.multiplyMatrices(node.matrixWorld, restInverse);
        this.turn.toArray(data, phase * row + (i + 1) * MATRIX_FLOATS);
      }
      this.weights[phase] = [...(this.wave?.morphTargetInfluences ?? [])];
    }
    this.texture.needsUpdate = true;
  }

  /** A shape-key part's weights for a thing at this phase. */
  weightsAt(phase: number): readonly number[] {
    return this.weights[phase] ?? [];
  }
}

/** Turns each point by the node it rides on; the same lines in the colour and the shadow pass. */
const MOVE_HEAD = /* glsl */ `
attribute float _move;
attribute float hgPhase;
uniform sampler2D hgMoves;
mat4 hgMoveAt() {
  int x = int( _move + 0.5 ) * 4;
  int y = int( hgPhase + 0.5 );
  return mat4( texelFetch( hgMoves, ivec2( x, y ), 0 ), texelFetch( hgMoves, ivec2( x + 1, y ), 0 ),
    texelFetch( hgMoves, ivec2( x + 2, y ), 0 ), texelFetch( hgMoves, ivec2( x + 3, y ), 0 ) );
}
`;

function turnedBy(material: Material, motion: ModelMotion, key: string): Material {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.hgMoves = { value: motion.texture };
    shader.vertexShader = MOVE_HEAD.concat(
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n\tobjectNormal = mat3( hgMoveAt() ) * objectNormal;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n\ttransformed = ( hgMoveAt() * vec4( transformed, 1.0 ) ).xyz;',
        ),
    );
  };
  material.customProgramCacheKey = () => key;
  return material;
}

/** A part's own material: its look, turned by its model's moving nodes where it rides on them. */
export function partMaterialOf(
  base: Material,
  motion: ModelMotion | null,
  rides: boolean,
): Material {
  const material = base.clone();
  return motion !== null && rides ? turnedBy(material, motion, 'hg-move') : material;
}

/** The shadow pass of a turned part: its shadow turns with it. */
export function turnedDepthOf(motion: ModelMotion): Material {
  return turnedBy(castDepthOf(), motion, 'hg-move-depth');
}

/**
 * A mesh's shape in its model's place. Shape-key offsets move with the part's turn and size (three
 * moves only the shape itself), never with its place.
 */
export function shapeInPlace(mesh: Mesh): BufferGeometry {
  const geometry = mesh.geometry.clone();
  const linear = new Matrix3().setFromMatrix4(mesh.matrixWorld);
  const normal = new Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (const offset of geometry.morphAttributes.position ?? []) {
    (offset as BufferAttribute).applyMatrix3(linear);
  }
  for (const offset of geometry.morphAttributes.normal ?? []) {
    // Offsets are small: turned, never stretched to a unit length as `applyNormalMatrix` would.
    (offset as BufferAttribute).applyMatrix3(normal);
  }
  return geometry.applyMatrix4(mesh.matrixWorld);
}
