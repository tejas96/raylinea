'use client';
import type { PanelsDrawn } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ComponentRef, memo, useMemo, useRef } from 'react';
import { Box3, Vector3 } from 'three';
import { groundPerPixel } from './camera-limits';

/** Clear of the roof's top, and of the roof's own lines over it. */
const LIFT_M = 0.04;
const LINE_PX = 1.5;
const OPACITY = 0.8;
/** A metre this wide on the screen shows the lines whole; from farther off they fade, or a big plant is one white veil. */
const WHOLE_PX_PER_M = 8;
/** Under every mark of the step in hand. */
const ORDER = 2;

/**
 * Round each panel placed, in the steps before the Panels step: a roof is changed and a thing is placed
 * there with the panels in sight. One set of thin lines, which no press meets.
 */
export const StudioPanelRings = memo(function StudioPanelRings({
  rings,
  flat,
  palette,
}: {
  rings: PanelsDrawn['rings'];
  flat: boolean;
  palette: ThemePalette;
}) {
  const points = useMemo(
    () =>
      rings.flatMap((ring) => {
        const at = ring.map((corner): [number, number, number] => [
          corner.east,
          (flat ? 0 : corner.up) + LIFT_M,
          -corner.north,
        ]);
        return at.flatMap((from, i) => [from, at[(i + 1) % at.length] ?? from]);
      }),
    [rings, flat],
  );
  const middle = useMemo(() => {
    const box = new Box3();
    const at = new Vector3();
    for (const point of points) box.expandByPoint(at.set(...point));
    return box.getCenter(at);
  }, [points]);
  const lines = useRef<ComponentRef<typeof Line>>(null);
  useFrame(({ camera, size }) => {
    if (lines.current === null) return;
    const metre = 1 / groundPerPixel(camera.position.distanceTo(middle), size.height);
    lines.current.material.opacity = OPACITY * Math.min(1, metre / WHOLE_PX_PER_M);
  });
  if (points.length === 0) return null;
  return (
    <Line
      ref={lines}
      segments
      points={points}
      color={palette['scene-mark']}
      lineWidth={LINE_PX}
      transparent
      opacity={OPACITY}
      depthWrite={false}
      renderOrder={ORDER}
      raycast={() => null}
    />
  );
});
