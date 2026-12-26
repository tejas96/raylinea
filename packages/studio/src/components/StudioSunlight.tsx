'use client';
import type { GroundOutline } from '@raylinea/data/react/studio';
import { useEffect, useMemo } from 'react';
import { Shape, ShapeGeometry, type Texture, Vector2 } from 'three';
import type { StreetTexture } from '../hooks/use-street-texture';
import { drawnSide } from './StudioLidarCompare';

/** A drawn roof's top: its outline and how high its top stands. */
export interface SunlightRoof {
  readonly topM: number;
  readonly corners: GroundOutline;
}

/** Just over a roof's top, so the colours never fight it. */
const LIFT_M = 0.06;

const VERTEX = `
varying vec2 vGround;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vGround = vec2(world.x, -world.z);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
const FRAGMENT = `
uniform sampler2D uStreet; uniform vec4 uStreetBox; uniform sampler2D uSunRamp; uniform vec2 uSunKey;
varying vec2 vGround;
void main() {
  vec2 at = (vGround - uStreetBox.xy) / (uStreetBox.zw - uStreetBox.xy);
  vec4 street = texture2D(uStreet, at);
  // The share over the worked metres alone (L30): an edge blended with the unworked ground is no darker.
  float share = street.r / max(street.a, 0.004);
  float onKey = clamp((share - uSunKey.x) / max(0.01, uSunKey.y - uSunKey.x), 0.0, 1.0);
  gl_FragColor = vec4(texture2D(uSunRamp, vec2(onKey, 0.5)).rgb, smoothstep(0.05, 0.3, street.a));
  #include <colorspace_fragment>
}`;

/** One roof's top as a flat outline on the ground's plan, lifted to its top. */
function topOf({ corners, topM }: SunlightRoof): ShapeGeometry {
  const shape = new Shape(corners.map((corner) => new Vector2(corner.east, corner.north)));
  const geometry = new ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, topM + LIFT_M, 0);
  return geometry;
}

/**
 * Sunlight on the drawn roofs (part g, board G24; S2.6, H11): each roof's top wears
 * the street's own colours — the share of the year's sun each metre keeps, on the key from the
 * site's shadiest metre to its sunniest — smooth between metres, as the scan under it does; a
 * metre not worked yet shows the roof as it is.
 */
export function StudioSunlight({
  roofs,
  street,
  ramp,
  sunKey,
}: {
  roofs: readonly SunlightRoof[];
  street: StreetTexture;
  /** The key's colours, shade to sun. */
  ramp: Texture;
  /** The key's two ends the colours run between. */
  sunKey: { readonly low: number; readonly high: number };
}) {
  const tops = useMemo(() => roofs.map(topOf), [roofs]);
  useEffect(
    () => () => {
      for (const top of tops) top.dispose();
    },
    [tops],
  );
  const uniforms = useMemo(
    () => ({
      uStreet: { value: street.texture },
      uStreetBox: { value: street.box },
      uSunRamp: { value: ramp },
      uSunKey: { value: new Vector2(sunKey.low, sunKey.high) },
    }),
    [street, ramp, sunKey],
  );
  return (
    <>
      {tops.map((top) => (
        <mesh key={top.uuid} geometry={top} renderOrder={1} userData={drawnSide}>
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={VERTEX}
            fragmentShader={FRAGMENT}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}
