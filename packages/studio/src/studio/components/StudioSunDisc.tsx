'use client';
import type { ThemePalette } from '@raylinea/theme';
import { Billboard } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, type MeshBasicMaterial } from 'three';

/**
 * The sun's disc, and its glow round it, as shares of the path's radius: a small glow, so the sky
 * round the sun stays blue.
 */
const DISC = 0.035;
const GLOW = 0.22;
const DISC_SEGMENTS = 24;
/**
 * The glow: a soft round fade, brightest at the middle and gone at its edge, tinted by the sun's
 * colour and added to the sky behind it.
 */
const GLOW_VERTEX = `
varying vec2 vAt;
void main() {
  vAt = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const GLOW_FRAGMENT = `
uniform vec3 uColour;
varying vec2 vAt;
void main() {
  float out_ = length(vAt);
  float core = 1.0 - smoothstep(0.0, 0.32, out_);
  float halo = pow(max(0.0, 1.0 - out_), 2.2);
  gl_FragColor = vec4(uColour * (0.95 * core + 0.6 * halo), 1.0);
  #include <colorspace_fragment>
}`;

/** A real sun (R13): a bright disc with a soft glow, warm near the horizon, white when high. */
export function SunDisc({
  at,
  radiusM,
  warmth,
  palette,
}: {
  at: [number, number, number];
  radiusM: number;
  warmth: number;
  palette: ThemePalette;
}) {
  // The disc's and the glow's colours are set in place as the sun warms toward the horizon: a play
  // makes no new material for them (B2).
  const invalidate = useThree((three) => three.invalidate);
  const disc = useRef<MeshBasicMaterial>(null);
  const uniforms = useMemo(() => ({ uColour: { value: new Color() } }), []);
  useLayoutEffect(() => {
    const dawn = new Color(palette['scene-sun-dawn']);
    disc.current?.color.set(palette['scene-sun-disc']).lerp(dawn, warmth);
    uniforms.uColour.value.set(palette['scene-sun-noon']).lerp(dawn, warmth);
    invalidate();
  }, [uniforms, palette, warmth, invalidate]);
  const glow = radiusM * GLOW;
  return (
    <group position={at}>
      <Billboard>
        <mesh>
          <planeGeometry args={[glow, glow]} />
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={GLOW_VERTEX}
            fragmentShader={GLOW_FRAGMENT}
            blending={AdditiveBlending}
            depthWrite={false}
            transparent
            toneMapped={false}
            fog={false}
          />
        </mesh>
      </Billboard>
      <mesh>
        <sphereGeometry args={[radiusM * DISC, DISC_SEGMENTS, DISC_SEGMENTS]} />
        <meshBasicMaterial ref={disc} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}
