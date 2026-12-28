'use client';
import {
  type SceneLightView,
  type SceneShadowMap,
  sceneShadowBoxOf,
  sceneShadowMapOf,
  sceneShadowTurnOf,
} from '@raylinea/data/react';
import type { GroundBox, GroundSeen, RoofScene, ShadowBox } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useState } from 'react';
import { type Camera, Color, type DirectionalLight, Object3D, Vector3 } from 'three';
import { groundShownPerMetre } from './camera-limits';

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
/** The scene's own up: the shadow map's, before its turn. */
const UP = new Vector3(0, 1, 0);
/**
 * Where the shadows fall (S2.5, H14): over the scan's ground while the scan shows, in LiDAR, with
 * the time strip open or not; else round the roofs as the picture scales them.
 */
function useShadowBox(scene: RoofScene, scale: number, scanGround: GroundBox | null): ShadowBox {
  return useMemo(() => sceneShadowBoxOf(scene, scale, scanGround), [scene, scale, scanGround]);
}

/** What a sun over these roofs is drawn with, wherever it stands: the scene's own, and that of a proposal's pictures. */
export function useSunLamp(
  roofs: RoofScene,
  scale: number,
  scanGround: GroundBox | null,
  {
    look,
    sky,
    palette,
  }: {
    readonly look: { readonly shadowMapPx: number };
    readonly sky: { readonly skyLight: Color };
    readonly palette: ThemePalette;
  },
) {
  const room = useShadowBox(roofs, scale, scanGround);
  const { shadowMapPx } = look;
  return { ...{ shadowMapPx, room, roofs, palette }, skyColour: sky.skyLight };
}

/**
 * The ground the camera looks at (C7): where its middle line meets the ground, and how far round
 * that the view shows, by the camera's own rule for the ground a tilted view shows
 * (`groundShownPerMetre`). `null` for a view that looks along the ground or up.
 */
function groundSeenOf(
  camera: Camera,
  size: { readonly width: number; readonly height: number },
  way: Vector3,
): GroundSeen | null {
  camera.getWorldDirection(way);
  if (way.y >= 0 || camera.position.y <= 0) return null;
  const far = -camera.position.y / way.y;
  return {
    east: camera.position.x + way.x * far,
    north: -(camera.position.z + way.z * far),
    radiusM: far * groundShownPerMetre(size, Math.acos(Math.min(1, -way.y))),
  };
}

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
export const StudioSunLight = memo(function StudioSunLight({
  light,
  palette,
  shadowMapPx,
  room,
  roofs,
  sunOpen,
  lidar,
  whole = false,
  skyColour,
}: {
  light: SceneLightView;
  /** The sky's light colour: the hour's sky with the sun shown in 3D (`hourSkyLightOf`); else `scene-sky`. */
  skyColour: Color;
  palette: ThemePalette;
  shadowMapPx: number;
  /** Where the roofs stand and how far round them their shadows fall. */
  room: ShadowBox;
  /** The roofs as drawn: the shadow map is turned off their edges. */
  roofs: RoofScene;
  /**
   * Shadows are cast only where they are what is shown — the sun's view, LiDAR and a proposal's
   * pictures. The picture under the roofs holds its own; elsewhere a cast shade over it is only ever a false one on some chips.
   */
  sunOpen: boolean;
  lidar: boolean;
  /** The shadows of the whole room, wherever the person looks: another camera draws them. */
  whole?: boolean;
}) {
  // The sun casts while it is up; how deep its shadows are is the light's own share (`shade`),
  // which fades to none toward the horizon — on the picture, the roofs and the scan alike — so
  // nothing snaps off at the end of the day line and a play never switches the casting.
  const casts = (sunOpen || lidar) && light.up;
  // The shadow map is spent on the part of its box the view shows (C7): sharp on the roof the
  // person is close on, the whole box from far. The box moves in steps, so this sets state only
  // now and then, never each frame.
  const [fitted, setFitted] = useState<SceneShadowMap>(() => sceneShadowMapOf(room, null, null));
  const way = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    setFitted((now) =>
      sceneShadowMapOf(room, casts && !whole ? groundSeenOf(camera, size, way) : null, now),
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
        sceneShadowTurnOf(roofs, light.toward),
      ),
    [roofs, light.toward],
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
