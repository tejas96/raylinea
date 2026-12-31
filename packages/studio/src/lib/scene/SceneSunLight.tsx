'use client';
import {
  type SceneLightView,
  type SceneShadowMap,
  sceneShadowMapOf,
  sceneShadowTurnOf,
} from '@raylinea/data/react';
import type { GroundSeen, ShadowBox } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useState } from 'react';
import { type Camera, Color, type DirectionalLight, Object3D, Vector3 } from 'three';

/** One of the shadow map's pixels on the ground, in metres. */
const texelOf = (halfM: number, shadowMapPx: number) => (2 * halfM) / shadowMapPx;
/**
 * How far a shadow's test is pushed off the face it lies on, in map pixels: with the casters' own
 * push (`castDepthOf`) a face never shades itself in stripes under a low sun, and no more, so
 * a tank's or a panel's shadow still meets its foot.
 */
const SHADOW_NORMAL_BIAS_PX = 2;
/** How far a shadow's test is pushed toward the sun, in metres: the depth map's own grain. */
const SHADOW_DEPTH_BIAS_M = 0.02;
/**
 * The shadow map takes its new box. three.js reads the box only when the map is first made: without
 * this it stays as wide as the whole site however close the view comes, and its shadows as coarse.
 */
const fitShadowCamera = (light: DirectionalLight) => light.shadow.camera.updateProjectionMatrix();
/** The ground a camera sees; `null` with none in view. */
type SeesGround = (
  camera: Camera,
  size: { readonly width: number; readonly height: number },
) => GroundSeen | null;

/** The scene's own up: the shadow map's, before its turn. */
const UP = new Vector3(0, 1, 0);
/**
 * The light at full: the sky's fill and the sun's strength. The fill is low enough that a pale wall
 * in the sun and one in shade read as two faces, never both clipped to white; domain's
 * `sceneLightOf` gives the share of each by the sun's height, and keeps the sky's from going dark.
 */
const SKY_LIGHT = 0.8;
const SUN_LIGHT = 2.4;
/**
 * The sun's light from where the sun stands (S2.3): warm and long when low, white when
 * high, its shadows fading out as it comes down to the horizon, a warm glow once it sets; the sky's fill never lets the scene go black. Its
 * shadow map is as sharp as the view's detail allows; a new size is a new light, as three.js keeps
 * a map once made.
 */
export const SceneSunLight = memo(function SceneSunLight({
  light,
  palette,
  shadowMapPx,
  room,
  way,
  shows,
  seen,
  skyColour,
}: {
  light: SceneLightView;
  /** The sky's light colour: the hour's sky with the sun shown in 3D (`hourSkyLightOf`); else `scene-sky`. */
  skyColour: Color;
  palette: ThemePalette;
  shadowMapPx: number;
  /** Where the roofs stand and how far round them their shadows fall. */
  room: ShadowBox;
  /** The way the longest side of the roofs runs: the shadow map is turned off their edges. */
  way: number;
  /**
   * Shadows are cast only where they are what is shown — the sun's view, LiDAR, a proposal's
   * pictures and its house in 3D. The picture under the roofs holds its own; elsewhere a cast shade over it is only ever a false one on some chips.
   */
  shows: boolean;
  /** What ground the person's camera sees, for shadows as sharp as they are close; `null`: always the whole room's. */
  seen: SeesGround | null;
}) {
  // The sun casts while it is up; how deep its shadows are is the light's own share (`shade`),
  // which fades to none toward the horizon — on the picture, the roofs and the scan alike — so
  // nothing snaps off at the end of the day line and a play never switches the casting.
  const casts = shows && light.up;
  // The shadow map is spent on the part of its box the view shows (C7): sharp on the roof the
  // person is close on, the whole box from far. The box moves in steps, so this sets state only
  // now and then, never each frame.
  const [fitted, setFitted] = useState<SceneShadowMap>(() => sceneShadowMapOf(room, null, null));
  useFrame(({ camera, size }) => {
    setFitted((now) =>
      sceneShadowMapOf(room, casts && seen !== null ? seen(camera, size) : null, now),
    );
  });
  // A new box of the scene's own (the scan shown, a roof moved) is the box at once.
  const map = fitted.box.halfM > room.halfM ? sceneShadowMapOf(room, null, null) : fitted;
  const { box } = map;
  // The light looks at the box's middle: its shadows are laid round it.
  const target = useMemo(() => new Object3D(), []);
  const [east, up, south] = light.toward;
  const mapUp = useMemo(
    () =>
      UP.clone().applyAxisAngle(
        new Vector3(...light.toward).normalize(),
        sceneShadowTurnOf(way, light.toward),
      ),
    [way, light.toward],
  );
  // The shadow camera faces the sun: at a slant bearing the ground's square needs √2 its half each
  // way, or its corners fall outside the shadow map. How far off the light stands and how deep its
  // shadows reach come from the box, so the corners of a wide site are never cut and a far
  // neighbour toward the sun still casts.
  const half = box.halfM * Math.SQRT2;
  const texel = texelOf(half, shadowMapPx);
  const colour = new Color(palette['scene-mark']).lerp(
    new Color(palette[light.up ? 'scene-sun-dawn' : 'scene-sun-dusk']),
    light.warmth,
  );
  return (
    <>
      <hemisphereLight
        color={skyColour}
        groundColor={palette['scene-ground']}
        intensity={SKY_LIGHT * light.sky}
      />
      <primitive object={target} position={[box.east, 0, -box.north]} />
      <directionalLight
        position={[
          box.east + east * map.distanceM,
          up * map.distanceM,
          -box.north + south * map.distanceM,
        ]}
        target={target}
        intensity={SUN_LIGHT * light.sun}
        color={colour}
        castShadow={casts}
        shadow-intensity={light.shade}
        shadow-mapSize={[shadowMapPx, shadowMapPx]}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-up={mapUp}
        shadow-camera-near={map.nearM}
        shadow-camera-far={map.farM}
        onUpdate={fitShadowCamera}
        shadow-bias={-SHADOW_DEPTH_BIAS_M / (map.farM - map.nearM)}
        shadow-normalBias={texel * SHADOW_NORMAL_BIAS_PX}
      />
    </>
  );
});
