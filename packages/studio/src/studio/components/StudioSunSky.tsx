'use client';
import { roofsTopM, type TowardSun } from '@raylinea/data/react';
import type { RoofScene } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Html, Line } from '@react-three/drei';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo } from 'react';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Mesh,
  type Object3D,
  Raycaster,
} from 'three';
import type { SunSkyShown } from '../hooks/use-sun-sky';
import type { ClearGround } from './camera-limits';
import {
  fitMiddle,
  fitSpreadLeast,
  type SceneFit,
  type SunFrame,
  sunHoldOf,
  sunViewIn,
} from './camera-poses';
import { SunDisc } from './StudioSunDisc';

/** The day picked: one solid path, thick; the other days: thin and faint (R14, R15). */
const PATH_PX = 3.5;
const GHOST_PX = 2;
const GHOST_SEEN = 0.42;
/** A finger's reach along a ghost path, in CSS pixels: a tap on it picks its day (rule S1). */
const GHOST_TOUCH_PX = 44;
/** The sun's time sits in the scene's layer, under the strip and sheets; drei's own reaches over them. */
const TIME_LAYER: [number, number] = [1, 0];

/** Where the day's path stands: round the roofs' middle, as wide as the sun's view draws it. */
export function pathRoom(fit: SceneFit | null) {
  const middle = fitMiddle(fit);
  return { centre: { east: middle.east, north: middle.north } };
}

/**
 * The day's path round the roofs and the sun's view's frame of it, where its noon sun stands;
 * `null` while the time strip is closed.
 */
export function useSunPath(
  fit: SceneFit | null,
  sky: Pick<SunSkyShown, 'day'> | null,
  /** What the camera frames (`SceneFit.close`): the panels on the roofs, or the whole house. */
  framed: SceneFit | null,
  roofs: Pick<RoofScene, 'levels'>,
) {
  const onRoofs = framed?.close === true;
  const roofsUpM = onRoofs ? (framed.upM ?? 0) : roofsTopM(roofs);
  const noon = sky?.day.noon ?? null;
  return useMemo(() => {
    const room = pathRoom(fit);
    const frame: SunFrame | null =
      noon === null
        ? null
        : {
            east: room.centre.east,
            north: room.centre.north,
            onRoofs,
            roofsUpM,
            roofsHoldM: fit === null ? sunHoldOf(fit) : fitSpreadLeast(fit),
            holdM: sunHoldOf(fit),
            noonAzimuthDegrees: noon.azimuthDegrees,
            noonElevationDegrees: noon.elevationDegrees,
          };
    return { room, frame };
  }, [fit, noon, onRoofs, roofsUpM]);
}

/**
 * Something solid — a roof, the street — stands along the tap's line nearer than the path. Lines and
 * see-through or depth-only parts (the paths, the disc's glow, the shade casters) never hide it.
 */
function solidBefore(scene: Object3D, event: ThreeEvent<MouseEvent>): boolean {
  const caster = new Raycaster(event.ray.origin, event.ray.direction, 0, event.distance);
  caster.camera = event.camera;
  return caster.intersectObjects(scene.children, true).some(({ object }) => {
    if (object.type !== 'Mesh' || !object.visible) return false;
    const { material } = object as Mesh;
    const first = Array.isArray(material) ? material[0] : material;
    return first !== undefined && first.colorWrite !== false && first.transparent !== true;
  });
}

/** Another day's path: faint, with a finger's reach along it that makes it the day (rule S1). */
function GhostPath({
  points,
  colour,
  onPick,
}: {
  points: readonly [number, number, number][];
  colour: string;
  onPick: () => void;
}) {
  const scene = useThree((three) => three.scene);
  const canvas = useThree((three) => three.gl.domElement);
  const pointer = (on: boolean) => {
    const holder = canvas.closest<HTMLElement>('.hg-studio-scene');
    if (holder !== null) holder.dataset.pointer = on ? 'pick' : 'none';
  };
  // A path picked becomes the day and leaves the ghosts with no pointer-out: the cursor goes with it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: on unmount alone
  useEffect(() => () => pointer(false), []);
  const pick = (event: ThreeEvent<MouseEvent>) => {
    // A roof or the street nearer along the same line takes the tap: the path is behind it.
    if (solidBefore(scene, event)) return;
    event.stopPropagation();
    onPick();
  };
  return (
    <>
      <Line
        points={points}
        color={colour}
        lineWidth={GHOST_PX}
        transparent
        opacity={GHOST_SEEN}
        toneMapped={false}
        fog={false}
      />
      <Line
        points={points}
        color={colour}
        lineWidth={GHOST_TOUCH_PX}
        transparent
        opacity={0}
        depthWrite={false}
        toneMapped={false}
        fog={false}
        onClick={pick}
        onPointerOver={() => pointer(true)}
        onPointerOut={() => pointer(false)}
      />
    </>
  );
}

/** An hour's dot on the path, in CSS pixels: a white bead with a gold ring (B5). */
const DOT_PX = 9;
/** A place in the scene is three numbers: east, up, south. */
const XYZ = 3;
const DOT_VERTEX = `
uniform float uSize;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize;
}`;
const DOT_FRAGMENT = `
uniform vec3 uCore;
uniform vec3 uRing;
void main() {
  float out_ = length(gl_PointCoord * 2.0 - 1.0);
  float ring = smoothstep(0.42, 0.56, out_);
  float seen = 1.0 - smoothstep(0.86, 1.0, out_);
  if (seen <= 0.0) discard;
  gl_FragColor = vec4(mix(uCore, uRing, ring), seen);
  #include <colorspace_fragment>
}`;

/**
 * The whole hours on the day's path: one small dot each, all drawn in one call and built once for
 * the day. No hour's words stand in the scene: the time rides on the sun, so nothing covers it.
 */
function HourDots({
  points,
  palette,
}: {
  points: readonly [number, number, number][];
  palette: ThemePalette;
}) {
  const dpr = useThree((three) => three.viewport.dpr);
  const geometry = useMemo(() => {
    const dots = new BufferGeometry();
    dots.setAttribute('position', new Float32BufferAttribute(points.flat(), XYZ));
    return dots;
  }, [points]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(
    () => ({
      uCore: { value: new Color(palette['scene-mark']) },
      uRing: { value: new Color(palette['scene-sun-gold']) },
      uSize: { value: DOT_PX * dpr },
    }),
    [palette, dpr],
  );
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={DOT_VERTEX}
        fragmentShader={DOT_FRAGMENT}
        transparent
        depthWrite={false}
        toneMapped={false}
        fog={false}
      />
    </points>
  );
}

/** Where a step toward the sun stands in the scene: on the path's round, about the roofs. */
type Place = (toward: TowardSun) => [number, number, number];

const NO_PATH = { radiusM: 0, pathUpM: 0 } as const;

/** The path's round as the sun's view holds it (`StudioCameraRig`), and each step's place on it. */
export function useSunRound(
  { room, frame }: ReturnType<typeof useSunPath>,
  free: { readonly top: number; readonly bottom: number },
  clear: ClearGround | null,
): { readonly radiusM: number; readonly place: Place } {
  const size = useThree((three) => three.size);
  const { radiusM, pathUpM } = frame === null ? NO_PATH : sunViewIn(frame, size, free, clear);
  const { east, north } = room.centre;
  return useMemo(
    () => ({
      radiusM,
      place: (toward) => [
        east + toward[0] * radiusM,
        pathUpM + toward[1] * radiusM,
        -north + toward[2] * radiusM,
      ],
    }),
    [east, north, radiusM, pathUpM],
  );
}

/**
 * The day's part of the sun's scene (S2.2, board frame 2): the day picked as one solid
 * path with a dot at its hours, the other days as faint ghosts a tap makes the day. It is drawn
 * once for the day: a slide and a play leave it as it is (B2).
 */
export const StudioSunDay = memo(function StudioSunDay({
  day,
  pickDay,
  place,
  palette,
}: Pick<SunSkyShown, 'day' | 'pickDay'> & { place: Place; palette: ThemePalette }) {
  const points = useMemo(() => day.path.map(place), [day.path, place]);
  const dots = useMemo(() => day.dots.map(place), [day.dots, place]);
  const ghosts = useMemo(
    () => day.ghosts.map((ghost) => ({ day: ghost.day, points: ghost.path.map(place) })),
    [day.ghosts, place],
  );
  const colour = palette['scene-sun-noon'];
  return (
    <>
      {ghosts.map((ghost) =>
        ghost.points.length < 2 ? null : (
          <GhostPath
            key={ghost.day}
            points={ghost.points}
            colour={colour}
            onPick={() => pickDay(ghost.day)}
          />
        ),
      )}
      {points.length < 2 ? null : (
        // Far out in the sky, the path is never taken by the ground's haze.
        <Line points={points} color={colour} lineWidth={PATH_PX} toneMapped={false} fog={false} />
      )}
      {dots.length === 0 ? null : <HourDots points={dots} palette={palette} />}
    </>
  );
});

/**
 * The moment's part: the sun's disc on the path and the time that rides on it (board frame 2). It
 * alone moves with a slide and a play.
 */
export function StudioSunNow({
  sun,
  time,
  place,
  radiusM,
  palette,
}: {
  sun: NonNullable<SunSkyShown['now']['sun']>;
  time: string | null;
  place: Place;
  radiusM: number;
  palette: ThemePalette;
}) {
  const at = place(sun.toward);
  return (
    <>
      <SunDisc at={at} radiusM={radiusM} warmth={sun.warmth} palette={palette} />
      {time === null ? null : (
        <Html position={at} center className="hg-sun-time-at" zIndexRange={TIME_LAYER}>
          <span className="hg-sun-time">{time}</span>
        </Html>
      )}
    </>
  );
}
