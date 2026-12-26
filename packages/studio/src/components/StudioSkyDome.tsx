'use client';
import type { TowardSun } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { useThree } from '@react-three/fiber';
import { memo, useLayoutEffect, useMemo } from 'react';
import { BackSide, Color, Vector3 } from 'three';
import type { SunSkyShown } from '../hooks/use-sun-sky';

/**
 * The sky's dome: inside the camera's far plane (3 km), past the haze. The sky is drawn first and
 * under everything — the picture on the ground writes no depth, so it must come after. A wider
 * reach (a ground design) stretches it (`sceneRoomOf`).
 */
const SKY_DISTANCE = 1_500;
/** The sky's dome's own radius, in metres: a wider scene scales it. */
export function skyDistance(): number {
  return SKY_DISTANCE;
}
const SKY_ORDER = -10;

/**
 * The calm sky over every view but the top: the scene's sky at the horizon, deeper
 * toward the zenith, both leaning to the page's colour so it sits in light and in dark. The far
 * ground fades into its horizon colour (the haze's), so ground and sky meet with no edge.
 */
const ZENITH_TO_LINE = 0.45;
/** The calm sky leans this far to the page's colour: enough to sit beside it, still a sky. */
const SKY_TO_PAGE = 0.15;
export function calmSkyOf(palette: ThemePalette): {
  readonly horizon: Color;
  readonly zenith: Color;
} {
  const page = new Color(palette.canvas);
  const horizon = new Color(palette['scene-sky']).lerp(page, SKY_TO_PAGE);
  const zenith = new Color(palette['scene-sky'])
    .lerp(new Color(palette['scene-line']), ZENITH_TO_LINE)
    .lerp(page, SKY_TO_PAGE);
  return { horizon, zenith };
}

/** The sky's dome: a gradient up from the horizon, drawn first and under everything. */
const CALM_SKY_SEGMENTS = 32;
/**
 * How high above the horizon, as the sine of the angle, the sky reaches its zenith colour: about
 * 10°, so a camera looking out over the roofs — which sees only the sky's first few degrees — sees
 * the sky's own blue, not only its pale horizon.
 */
const CALM_SKY_RISE = 0.18;
/**
 * The sunrise and sunset bloom: how far round from the sun's bearing it spreads (the power of the
 * cosine), how high it reaches (sine), and how far it leans to the sun's warm colour at most.
 */
const GLOW_SPREAD = 6;
const GLOW_RISE = 0.14;
const GLOW_SHARE = 0.5;
const CALM_SKY_VERTEX = `
varying vec3 vSeen;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vSeen = world.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
const CALM_SKY_FRAGMENT = `
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform float uRise;
uniform vec3 uSide;
uniform float uGlow;
uniform vec3 uWarm;
varying vec3 vSeen;
void main() {
  vec3 seen = normalize(vSeen);
  float up = clamp(seen.y / uRise, 0.0, 1.0);
  // The horizon's colour is a thin band low down, the zenith's above it, as a real sky is.
  vec3 sky = mix(uHorizon, uZenith, smoothstep(0.0, 1.0, sqrt(up)));
  // The bloom of sunrise and sunset: warm low on the sun's side, none on the far side, and none
  // under the horizon, where the far ground fades into the plain horizon colour.
  float toward = max(0.0, dot(normalize(vec3(seen.x, 0.0, seen.z) + 1e-6), uSide));
  float low = smoothstep(-0.02, 0.0, seen.y) * (1.0 - smoothstep(0.0, ${GLOW_RISE.toFixed(2)}, seen.y));
  float bloom = uGlow * pow(toward, ${GLOW_SPREAD.toFixed(1)}) * low * ${GLOW_SHARE.toFixed(2)};
  gl_FragColor = vec4(mix(sky, uWarm, bloom), 1.0);
  #include <colorspace_fragment>
}`;

/**
 * The sky's dome from its horizon colour up to its zenith colour, drawn first and under everything.
 * Its colours are set in place: a sky that changes with the sun never makes a new material (B2).
 */
function SkyDome({
  horizon,
  zenith,
  bloom = null,
}: {
  horizon: Color;
  zenith: Color;
  /** The sunrise or sunset bloom: level toward the sun, how strong, its warm colour; none by day. */
  bloom?: { readonly side: TowardSun; readonly glow: number; readonly warm: Color } | null;
}) {
  const invalidate = useThree((three) => three.invalidate);
  const uniforms = useMemo(
    () => ({
      uHorizon: { value: new Color() },
      uZenith: { value: new Color() },
      uRise: { value: CALM_SKY_RISE },
      uSide: { value: new Vector3(0, 0, -1) },
      uGlow: { value: 0 },
      uWarm: { value: new Color() },
    }),
    [],
  );
  useLayoutEffect(() => {
    uniforms.uHorizon.value.copy(horizon);
    uniforms.uZenith.value.copy(zenith);
    uniforms.uGlow.value = bloom?.glow ?? 0;
    if (bloom !== null) {
      uniforms.uSide.value.set(bloom.side[0], 0, bloom.side[2]).normalize();
      uniforms.uWarm.value.copy(bloom.warm);
    }
    invalidate();
  }, [uniforms, horizon, zenith, bloom, invalidate]);
  return (
    <mesh renderOrder={SKY_ORDER} frustumCulled={false}>
      <sphereGeometry args={[SKY_DISTANCE, CALM_SKY_SEGMENTS, CALM_SKY_SEGMENTS]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={CALM_SKY_VERTEX}
        fragmentShader={CALM_SKY_FRAGMENT}
        side={BackSide}
        depthWrite={false}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}

export const StudioCalmSky = memo(function StudioCalmSky({ palette }: { palette: ThemePalette }) {
  const { horizon, zenith } = useMemo(() => calmSkyOf(palette), [palette]);
  return <SkyDome horizon={horizon} zenith={zenith} />;
});

/**
 * The sky by the hour (S2.3, R17): between two of the day's skies — dawn's warm one,
 * the day's, dusk's, night's (`scene-sky-*`) — by domain's share for the true sun's height.
 */
export function daySkyOf(
  sky: NonNullable<SunSkyShown['now']['sky']>,
  palette: ThemePalette,
): { readonly horizon: Color; readonly zenith: Color } {
  // The low sky: dawn's in the morning, dusk's in the evening, blended by the sun's side.
  const low = (part: 'horizon' | 'zenith') =>
    new Color(palette[`scene-sky-dusk-${part}`]).lerp(
      new Color(palette[`scene-sky-dawn-${part}`]),
      sky.morning,
    );
  // The zenith runs ahead of the horizon (`high`): blue overhead while the horizon is still warm.
  const at = (part: 'horizon' | 'zenith') =>
    low(part).lerp(
      new Color(palette[`scene-sky-${sky.to}-${part}`]),
      part === 'zenith' ? sky.high : sky.share,
    );
  return { horizon: at('horizon'), zenith: at('zenith') };
}

/** How saturated the sky's light may be at most: a tint on the walls, never a colour cast. */
const SKY_LIGHT_SATURATION = 0.45;

/**
 * The sky's light by the hour: the hue of the hour's horizon — warm at sunrise,
 * cool at dusk — at the steady sky's own lightness, so the walls warm and cool with the hour and the
 * scene is never darker for it (the light's floor stays the domain's).
 */
export function hourSkyLightOf(
  sky: NonNullable<SunSkyShown['now']['sky']> | null,
  palette: ThemePalette,
): Color {
  const steady = new Color(palette['scene-sky']);
  if (sky === null) return steady;
  const own = { h: 0, s: 0, l: 0 };
  steady.getHSL(own);
  const hour = { h: 0, s: 0, l: 0 };
  daySkyOf(sky, palette).horizon.getHSL(hour);
  return new Color().setHSL(hour.h, Math.min(hour.s, SKY_LIGHT_SATURATION), own.l);
}

export const StudioDaySky = memo(function StudioDaySky({
  sky,
  side,
  palette,
}: {
  sky: NonNullable<SunSkyShown['now']['sky']>;
  /** Level toward the true sun, where its bloom stands; `null` with no sun. */
  side: TowardSun | null;
  palette: ThemePalette;
}) {
  const { horizon, zenith } = useMemo(() => daySkyOf(sky, palette), [sky, palette]);
  // Dawn's warm colour in the morning, dusk's in the evening, blended by the sun's side.
  const bloom = useMemo(
    () =>
      side === null || sky.glow === 0
        ? null
        : {
            side,
            glow: sky.glow,
            warm: new Color(palette['scene-sun-dusk']).lerp(
              new Color(palette['scene-sun-dawn']),
              sky.morning,
            ),
          },
    [side, sky, palette],
  );
  return <SkyDome horizon={horizon} zenith={zenith} bloom={bloom} />;
});

/**
 * The sky over a 3D view: by the hour while the sun shows, else the calm one every 3D view shares;
 * none straight down, nor in LiDAR, which stays dark.
 */
export function StudioSceneSky({
  shown,
  sky,
  side,
  palette,
  radius,
}: {
  shown: boolean;
  sky: SunSkyShown['now']['sky'] | null;
  side: TowardSun | null;
  palette: ThemePalette;
  /** How far round the pin the dome stands (`sceneRoomOf`): a wider scene stretches it. */
  radius: number;
}) {
  if (!shown) return null;
  return (
    <group scale={radius / SKY_DISTANCE}>
      {sky === null ? (
        <StudioCalmSky palette={palette} />
      ) : (
        <StudioDaySky sky={sky} side={side} palette={palette} />
      )}
    </group>
  );
}

/**
 * The colour behind the scene and the haze's: dark while LiDAR is on or the picture comes, the
 * page straight down, the sky's horizon in every other view — so where the sun shows the street
 * melts into its own sky, with no ring and no ridge (R12, R23).
 */
export function stageColourOf(
  palette: ThemePalette,
  dark: boolean,
  top: boolean,
  sky: SunSkyShown['now']['sky'] | null,
): string {
  if (dark) return palette['scene-shade'];
  if (top) return palette.canvas;
  const horizon = sky === null ? calmSkyOf(palette).horizon : daySkyOf(sky, palette).horizon;
  return `#${horizon.getHexString()}`;
}

/**
 * The colour behind the scene and the haze's, set in place on the scene's own background and fog:
 * a stage that follows the sky through a dawn or a dusk makes no new object each frame (B2).
 */
export function StageColour({ colour }: { colour: string }) {
  const scene = useThree((three) => three.scene);
  const invalidate = useThree((three) => three.invalidate);
  useLayoutEffect(() => {
    if (scene.background instanceof Color) scene.background.set(colour);
    scene.fog?.color.set(colour);
    invalidate();
  }, [scene, colour, invalidate]);
  return null;
}
