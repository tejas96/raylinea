'use client';
import type { GroundPoint } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { DoubleSide, type Object3D, type Scene, Shape, ShapeGeometry, Vector2 } from 'three';

/**
 * Compare in the scene (the LiDAR board, frames 10–12; C2, L8): left of the line the
 * drawn roofs, right of it the scan alone with each drawn roof as an outline and a thin top, and a
 * post from the scan's roof to the drawn top where they differ. Two draws only while the line is in
 * view; the sun's shadows are worked once a frame, for the first.
 */

/** A drawn roof as Compare's scan side shows it. */
export interface CompareRoof {
  readonly corners: readonly GroundPoint[];
  readonly topM: number;
  /** Where its pin stands, and how far its top stands over the scan's (`null`: nothing to say). */
  readonly spot: GroundPoint;
  readonly gapM: number | null;
}

/** Which side of the line a part of the scene belongs to; the rest is drawn on both. */
export const drawnSide = { compareSide: 'drawn' } as const;
const scanSide = { compareSide: 'scan' } as const;

/** The outline and the post, in CSS pixels; the thin top's share of the mark colour. */
const OUTLINE_PX = 3;
const TOP_SEEN = 0.2;
/** Just over the drawn top, so the outline never fights the scan's own roof. */
const LIFT_M = 0.03;
/** A gap this small has no post. */
const POST_MIN_M = 0.15;

interface Sides {
  readonly drawn: Object3D[];
  readonly scan: Object3D[];
  readonly cuts: { value: number }[];
}

/** The parts each side shows or hides: the drawn roofs, Sunlight on their tops; the outlines. */
function sidesOf(scene: Scene): Sides {
  const sides: Sides = { drawn: [], scan: [], cuts: [] };
  scene.traverse((node) => {
    if (node.name === 'roofs' || node.userData.compareSide === 'drawn') sides.drawn.push(node);
    if (node.userData.compareSide === 'scan') sides.scan.push(node);
    const cut = node.userData.compareCut as { value: number } | undefined;
    if (cut !== undefined && !sides.cuts.includes(cut)) sides.cuts.push(cut);
  });
  return sides;
}

/** One side's parts shown, the other's hidden; what each part was is given back after. */
function showSide(sides: Sides, scan: boolean): () => void {
  const was = [...sides.drawn, ...sides.scan].map((node) => [node, node.visible] as const);
  for (const node of sides.drawn) node.visible = node.visible && !scan;
  for (const node of sides.scan) node.visible = scan;
  for (const cut of sides.cuts) cut.value = scan ? 0 : 1;
  return () => {
    for (const [node, visible] of was) node.visible = visible;
    for (const cut of sides.cuts) cut.value = 1;
  };
}

/**
 * Draws the frame itself while Compare's scan shows (`share` under 1): the drawn side left of the
 * line, the scan side right of it, each through its own part of the view.
 */
export function CompareSplit({ share }: { readonly share: number }) {
  const invalidate = useThree((three) => three.invalidate);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new share is what asks for a frame
  useEffect(() => {
    invalidate();
    return () => invalidate();
  }, [share, invalidate]);
  useFrame(({ gl, scene, camera, size }) => {
    const sides = sidesOf(scene);
    if (share <= 0) {
      const back = showSide(sides, true);
      gl.render(scene, camera);
      back();
      return;
    }
    const x = Math.round(size.width * share);
    gl.setScissorTest(true);
    gl.setScissor(0, 0, x, size.height);
    gl.render(scene, camera);
    // The second draw reads the shadows the first worked out.
    const shadows = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    const back = showSide(sides, true);
    gl.setScissor(x, 0, size.width - x, size.height);
    gl.render(scene, camera);
    back();
    gl.shadowMap.autoUpdate = shadows;
    gl.setScissorTest(false);
  }, 1);
  return null;
}

/** A roof's top as a flat shape at its height. */
function topOf(roof: CompareRoof): ShapeGeometry {
  const shape = new Shape(roof.corners.map((corner) => new Vector2(corner.east, corner.north)));
  const geometry = new ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, roof.topM + LIFT_M, 0);
  return geometry;
}

/**
 * Compare's scan side: each drawn roof as an outline and a thin top, and its post to the scan. Each
 * part is see-through-drawn, so it lies over the see-through scan (`lidar-scan-look.ts`'s order).
 */
export function CompareGhost({
  roofs,
  palette,
}: {
  readonly roofs: readonly CompareRoof[];
  readonly palette: ThemePalette;
}) {
  const tops = useMemo(() => roofs.map(topOf), [roofs]);
  useEffect(
    () => () => {
      for (const top of tops) top.dispose();
    },
    [tops],
  );
  const mark = palette['scene-mark'];
  return (
    <group userData={scanSide} visible={false}>
      {roofs.map((roof, i) => {
        const y = roof.topM + LIFT_M;
        const ring = [...roof.corners, roof.corners[0] ?? { east: 0, north: 0 }].map(
          (c) => [c.east, y, -c.north] as [number, number, number],
        );
        const post =
          roof.gapM === null || Math.abs(roof.gapM) < POST_MIN_M
            ? null
            : ([
                [roof.spot.east, roof.topM - roof.gapM, -roof.spot.north],
                [roof.spot.east, roof.topM, -roof.spot.north],
              ] as [number, number, number][]);
        const key = ring.map((p) => p.join(',')).join(';');
        const top = tops[i];
        return (
          <group key={key}>
            <Line
              points={ring}
              color={mark}
              lineWidth={OUTLINE_PX}
              transparent
              depthTest={false}
              renderOrder={9}
            />
            {post === null ? null : (
              <Line
                points={post}
                color={mark}
                lineWidth={OUTLINE_PX}
                transparent
                depthTest={false}
                renderOrder={9}
              />
            )}
            {top === undefined ? null : (
              <mesh geometry={top} renderOrder={8}>
                <meshBasicMaterial
                  color={mark}
                  transparent
                  opacity={TOP_SEEN}
                  depthTest={false}
                  side={DoubleSide}
                  toneMapped={false}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
