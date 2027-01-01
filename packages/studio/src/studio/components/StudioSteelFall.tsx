'use client';
import { STEEL_FALL_ARROW_M, type SteelDrawn } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { memo, useMemo } from 'react';
import { useFallHeld } from '../hooks/steel-fall-held';
import { lineNearer } from './StudioWiringLines';
import { type ScenePoint, sceneAt } from './scene-point';

/**
 * The floor's fall in the Structure step: arrows on the floor toward the drains, or the way a person
 * turned; never over the panels' glass, and hidden by what stands before them, as paint on the floor
 * is. While the fall sheet's arrow slider moves, its roof's arrows turn with it.
 */

/** An arrow this long, its head this long and this far off its line, and its stroke this wide. */
const ARROW_M = STEEL_FALL_ARROW_M;
const HEAD_M = 0.55;
const HEAD_DEG = 30;
const LINE_PX = 3;
const HALF_TURN_DEG = 180;
const RADIANS = Math.PI / HALF_TURN_DEG;

/** One arrow's three strokes, as pairs of scene points: its shaft and the two sides of its head. */
function strokesOf(at: readonly [number, number, number], deg: number): ScenePoint[] {
  const way = (d: number) => [Math.sin(d * RADIANS), Math.cos(d * RADIANS)] as const;
  const [e, n] = way(deg);
  const [x, y, u] = at;
  const tail = sceneAt(x - (e * ARROW_M) / 2, y - (n * ARROW_M) / 2, u);
  const tip: [number, number] = [x + (e * ARROW_M) / 2, y + (n * ARROW_M) / 2];
  const head = (side: number) => {
    const [he, hn] = way(deg + HALF_TURN_DEG + side * HEAD_DEG);
    return sceneAt(tip[0] + he * HEAD_M, tip[1] + hn * HEAD_M, u);
  };
  const point = sceneAt(tip[0], tip[1], u);
  return [tail, point, point, head(1), point, head(-1)];
}

export const StudioSteelFall = memo(function StudioSteelFall({
  fall,
  palette,
}: {
  fall: SteelDrawn['fall'];
  palette: ThemePalette;
}) {
  const turning = useFallHeld();
  const strokes = useMemo(
    () =>
      fall.flatMap((arrow) => {
        const live = turning !== null && arrow.toward === 'arrow' && turning.roof === arrow.roof;
        return strokesOf(arrow.at, live ? turning.deg : arrow.deg);
      }),
    [fall, turning],
  );
  if (strokes.length === 0) return null;
  return (
    <Line
      points={strokes}
      segments
      color={palette['scene-mark']}
      lineWidth={LINE_PX}
      transparent
      depthWrite={false}
      {...lineNearer}
    />
  );
});
