'use client';
import {
  type CanvasTexture,
  type Color,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  SrcAlphaFactor,
} from 'three';
import { useGroundTinted } from './ground-tint';

/** The picture laid on one canvas, in metres east and north of the pin, and the ground around it. */
export interface GroundPicture {
  readonly texture: CanvasTexture;
  readonly edge: Color;
  readonly west: number;
  readonly east: number;
  readonly south: number;
  readonly north: number;
}

/** One layer laid flat on the ground at its place, a hair over the one under it. */
export function GroundLayer({
  ground,
  order,
  opacity,
  light = 1,
}: {
  ground: GroundPicture;
  order: number;
  opacity: number;
  /** How bright the picture is drawn: 1 as taken; under 1 darker, still solid (LiDAR's wait). */
  light?: number;
}) {
  // The hour's tint over the picture (`GroundTint`), over its own brightness.
  const tinted = useGroundTinted(light);
  return (
    <mesh
      renderOrder={order}
      rotation-x={-Math.PI / 2}
      position={[(ground.west + ground.east) / 2, 0, -(ground.south + ground.north) / 2]}
    >
      <planeGeometry args={[ground.east - ground.west, ground.north - ground.south]} />
      {/* Drawn with the solid parts, in its order: its faded edge blends over the layer under it,
          and it writes no depth, so whatever stands on the ground is drawn over it. */}
      <meshBasicMaterial
        ref={tinted}
        map={ground.texture}
        toneMapped={false}
        blending={CustomBlending}
        blendSrc={SrcAlphaFactor}
        blendDst={OneMinusSrcAlphaFactor}
        // The canvas stays opaque through the fade: blended by its own alpha, the see-through edge
        // over the surround lowered the canvas's, and the page showed through as a bright square.
        blendSrcAlpha={OneFactor}
        blendDstAlpha={OneMinusSrcAlphaFactor}
        transparent={opacity < 1}
        opacity={opacity}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
