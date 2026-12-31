'use client';
import type { SteelPoint } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { lengthLook } from './StudioObjectMarks';
import { sceneOf, shifted } from './steel-view-marks';

/** The dark edge each side of the light line. */
const EDGE_PX = 1;

/**
 * A tape length from `a` to `b` with a tick `across` each end: a dark line under a light one, so it reads
 * against the sky, a wall, the photo and the light floor alike.
 */
export function TapeLine({
  a,
  b,
  across,
  lift,
  palette,
}: {
  a: SteelPoint;
  b: SteelPoint;
  across: { readonly east: number; readonly north: number };
  /** How far over its points it stands; the floor's own when left out. */
  lift?: number;
  palette: ThemePalette;
}) {
  const { widthPx, order } = lengthLook;
  const strokes = [
    { color: palette['scene-shade'], lineWidth: widthPx + EDGE_PX * 2, renderOrder: order },
    { color: palette['scene-mark'], lineWidth: widthPx, renderOrder: order + 1 },
  ];
  const lines: readonly (readonly [SteelPoint, SteelPoint])[] = [
    [a, b],
    [shifted(a, across, 1), shifted(a, across, -1)],
    [shifted(b, across, 1), shifted(b, across, -1)],
  ];
  return strokes.map((stroke) =>
    lines.map(([from, to], i) => (
      <Line
        // biome-ignore lint/suspicious/noArrayIndexKey: the length itself, then its two ticks
        key={`${stroke.renderOrder}-${i}`}
        points={[sceneOf(from, lift), sceneOf(to, lift)]}
        transparent
        depthTest={false}
        {...stroke}
      />
    )),
  );
}
