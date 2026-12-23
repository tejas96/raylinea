'use client';
import { useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo } from 'react';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import type { LineSet } from './wiring-lines';

/** Every line of one kind as one mesh (`T-M05-006`): as wide on the screen from far as from near. */

interface LineLook {
  /** How wide on the screen; `inM`: how wide on the house, so from near it is as thick as its pipe. */
  readonly wide: number;
  readonly inM?: boolean;
  readonly opacity: number;
  readonly order: number;
  /** One colour for all of them; left out, each has its own. */
  readonly colour?: string;
}

const untouched = () => null;
/** One dot of the screen nearer: more than that shines through a thin wall from behind, seen from far. */
const NEARER = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 } as const;

/** One mesh of lines; nothing with none. */
export const WiringLines = memo(function WiringLines({
  lines,
  wide,
  inM = false,
  opacity,
  order,
  colour,
}: LineLook & { readonly lines: LineSet }) {
  const invalidate = useThree((state) => state.invalidate);
  const mesh = useMemo(() => {
    if (lines.positions.length === 0) return null;
    const geometry = new LineSegmentsGeometry();
    geometry.setPositions(lines.positions);
    if (colour === undefined) geometry.setColors(lines.colours);
    const material = new LineMaterial({
      linewidth: wide,
      worldUnits: inM,
      vertexColors: colour === undefined,
      transparent: true,
      // Cables hang side by side: the dark edge of one never hides the colour of the next.
      depthWrite: false,
      toneMapped: false,
      // Before the wall or the roof it lies on, so it never flickers into it.
      ...NEARER,
      ...{ opacity, ...(colour === undefined ? {} : { color: colour }) },
    });
    const made = new LineSegments2(geometry, material);
    made.renderOrder = order;
    made.raycast = untouched;
    return made;
  }, [lines, wide, inM, opacity, order, colour]);
  useEffect(() => {
    invalidate();
    return () => {
      mesh?.geometry.dispose();
      mesh?.material.dispose();
    };
  }, [mesh, invalidate]);
  return mesh === null ? null : <primitive object={mesh} />;
});
