'use client';
import type { WalkDrawn, WalksDrawn } from '@raylinea/data/react';
import type { ScreenProjector } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  type InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { castDepthOf } from '../../../lib/scene/sun-shadow-filter';
import { type SceneScreen, screenOfFrame } from './scene-screen';
import { walkBoxesOf } from './walk-boxes';

/**
 * The walkways in the scene: each in the colour of what it is made of — FRP
 * grating's grey, aluminium, the steel's zinc, rubber pads, concrete pavers —, a free path in the Panels
 * step's free-path green, the one picked in the studio's blue, the paths offered as blue glass. No
 * colour, tick or glyph says a walkway is safe. A walking surface is drawn at least `LEAST_PX` wide on the
 * screen, so a path is seen from the view that frames a whole site.
 * Each frame the scene draws, the ends and corners of the walkway being shaped hear where the world
 * falls on the screen (`StudioSteelWalkHandles`).
 */

/** What the walkways' handles over the 3D hear each frame. */
export interface WalkHandlesFeed {
  frame(screen: ScreenProjector): void;
}

type Token = keyof ThemePalette;

/** The colour of what a walkway is made of, and of its metal parts. */
const SURFACE: Readonly<Record<WalkDrawn['made'], Token>> = {
  frp: 'scene-walk-frp',
  aluminium: 'scene-walk-aluminium',
  gi: 'scene-steel',
  rubber: 'scene-walk-rubber',
  concrete: 'scene-roof-concrete',
  own: 'scene-walk-frp',
};
const OFFER_OPACITY = 0.55;
/** Zinc and aluminium shine a little; grating, rubber and concrete do not. */
const METALS = new Set<Token>(['scene-steel', 'scene-walk-aluminium']);
const METALNESS = { metal: 0.4, other: 0.05 } as const;
const ROUGHNESS = 0.7;
const PATH_OPACITY = 0.45;
const untouched = () => null;
/** A walking surface is drawn at least this many CSS pixels wide, however far the view: a path is seen. */
const LEAST_PX = 3;

/**
 * The walking surface's own vertex line: across its way, a box narrower on the screen than `LEAST_PX`
 * is drawn that wide, measured at its middle by the camera's own projection.
 */
const WIDENED = `#include <begin_vertex>
  {
    vec4 middle = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float depth = projectionMatrix[3][3] == 0.0 ? max(-middle.z, 1e-3) : 1.0;
    float pxPerM = projectionMatrix[1][1] * hgScreenH * 0.5 / depth;
    float wide = length(instanceMatrix[2].xyz);
    float least = hgLeastPx / pxPerM;
    if (wide > 0.0 && wide < least) transformed.z *= least / wide;
  }`;

/** A surface's material made to keep its `LEAST_PX`, the screen's height read from `screenH`. */
function widened(material: MeshStandardMaterial, screenH: { value: number }): MeshStandardMaterial {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.hgScreenH = screenH;
    shader.uniforms.hgLeastPx = { value: LEAST_PX };
    shader.vertexShader = 'uniform float hgScreenH;\nuniform float hgLeastPx;\n'.concat(
      shader.vertexShader.replace('#include <begin_vertex>', WIDENED),
    );
  };
  material.customProgramCacheKey = () => 'walk-deck';
  return material;
}

/** Which colour a box takes, and whether it is glass. */
function lookOf(walk: WalkDrawn, metal: boolean): { token: Token; glass: number } {
  if (walk.offer) return { token: 'scene-panel-offer', glass: OFFER_OPACITY };
  if (walk.picked) return { token: 'scene-line', glass: 1 };
  if (metal)
    return { token: walk.made === 'aluminium' ? 'scene-walk-aluminium' : 'scene-steel', glass: 1 };
  // A free path builds nothing: the Panels step's own free-path green on the floor shows where legs
  // and things keep off — a concrete strip on a concrete roof could not be seen, or tapped.
  if (walk.look === 'path') return { token: 'scene-clear', glass: PATH_OPACITY };
  return { token: SURFACE[walk.made], glass: 1 };
}

interface Group {
  readonly key: string;
  readonly token: Token;
  readonly glass: number;
  /** Walking surfaces, drawn at least `LEAST_PX` wide. */
  readonly deck: boolean;
  readonly matrices: readonly Matrix4[];
}

function groupsOf(walks: readonly WalkDrawn[]): Group[] {
  const groups = new Map<
    string,
    { token: Token; glass: number; deck: boolean; matrices: Matrix4[] }
  >();
  for (const walk of walks) {
    for (const box of walkBoxesOf(walk)) {
      const { token, glass } = lookOf(walk, box.metal);
      const deck = box.deck === true;
      const key = `${token}:${glass}:${deck}`;
      const group = groups.get(key) ?? { token, glass, deck, matrices: [] };
      group.matrices.push(new Matrix4().compose(box.at, box.turn, box.size));
      groups.set(key, group);
    }
  }
  return [...groups.entries()].map(([key, group]) => ({ key, ...group }));
}

function WalkMesh({
  group,
  palette,
  geometry,
  screenH,
}: {
  group: Group;
  palette: ThemePalette;
  geometry: BoxGeometry;
  screenH: { value: number };
}) {
  const mesh = useRef<InstancedMesh>(null);
  const solid = group.glass >= 1;
  const material = useMemo(() => {
    const made = new MeshStandardMaterial({
      color: palette[group.token],
      roughness: ROUGHNESS,
      metalness: METALS.has(group.token) ? METALNESS.metal : METALNESS.other,
      transparent: !solid,
      opacity: group.glass,
      depthWrite: solid,
    });
    return group.deck ? widened(made, screenH) : made;
  }, [palette, group.token, group.glass, group.deck, solid, screenH]);
  const depth = useMemo(() => castDepthOf(), []);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => depth.dispose(), [depth]);
  useLayoutEffect(() => {
    const held = mesh.current;
    if (held === null) return;
    group.matrices.forEach((matrix, i) => {
      held.setMatrixAt(i, matrix);
    });
    held.instanceMatrix.needsUpdate = true;
  }, [group]);
  // The count alone makes the mesh: a light or dark switch gives it a new material and keeps its boxes
  // where they stand.
  return (
    <instancedMesh
      key={group.matrices.length}
      ref={mesh}
      args={[undefined, undefined, group.matrices.length]}
      geometry={geometry}
      material={material}
      castShadow={solid}
      receiveShadow={solid}
      customDepthMaterial={depth}
      raycast={untouched}
      frustumCulled={false}
    />
  );
}

export const StudioSteelWalkways = memo(function StudioSteelWalkways({
  drawn,
  palette,
  handles,
  screen,
}: {
  drawn: WalksDrawn;
  palette: ThemePalette;
  handles: RefObject<WalkHandlesFeed | null>;
  /** The studio's maths for where a scene point lands on the screen. */
  screen: SceneScreen;
}) {
  const geometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const groups = useMemo(() => groupsOf(drawn.walks), [drawn.walks]);
  const camera = useThree((three) => three.camera);
  const size = useThree((three) => three.size);
  // One uniform every surface reads: the screen's height, for its least width in pixels.
  const screenH = useRef({ value: size.height }).current;
  useEffect(() => {
    screenH.value = size.height;
  }, [screenH, size.height]);
  const shaping = drawn.handles.length > 0 || drawn.draft !== null;
  useFrame(() => {
    if (!shaping) return;
    handles.current?.frame(screenOfFrame(screen, camera, size));
  });
  return (
    <group name="walkways">
      {groups.map((group) => (
        <WalkMesh
          key={group.key}
          group={group}
          palette={palette}
          geometry={geometry}
          screenH={screenH}
        />
      ))}
    </group>
  );
});
