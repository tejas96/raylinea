'use client';
import { type RootState, useFrame, useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo } from 'react';
import { Vector3 } from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { dotMetres } from './camera-limits';
import type { LineSet } from './wiring-lines';

/**
 * Every line of one kind as one mesh: as wide on the screen from far as from near, until they
 * would fill a big roof.
 */

interface LineLook {
  /** How wide on the screen; `inM`: how wide on the house, so from near it is as thick as its pipe. */
  readonly wide: number;
  readonly inM?: boolean;
  readonly opacity: number;
  readonly order: number;
  /** One colour for all of them; left out, each has its own. */
  readonly colour?: string;
}

type Seen = Pick<RootState, 'camera' | 'size'>;

const untouched = () => null;

/**
 * A dot of a line's width is never more than this on the house, in metres: from far the lines of a big roof
 * get thinner, or they cover all of its panels. A house is never seen from so far.
 */
const DOT_M = 0.14;
const LEAST_PX = 1;
const middle = new Vector3();

/** How many dots wide a line of `wide` is drawn, by how far the camera stands from the middle of its lines. */
function wideFrom(wide: number, mesh: LineSegments2, { camera, size }: Seen): number {
  if (mesh.geometry.boundingSphere === null) mesh.geometry.computeBoundingSphere();
  if (mesh.geometry.boundingSphere === null) return wide;
  const far = camera.position.distanceTo(
    mesh.localToWorld(middle.copy(mesh.geometry.boundingSphere.center)),
  );
  return Math.min(wide, Math.max(LEAST_PX, (wide * DOT_M) / dotMetres(far, size.height)));
}

/** One dot of the screen nearer: more than that shines through a thin wall from behind, seen from far. */
export const lineNearer = {
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -8,
} as const;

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
      ...lineNearer,
      ...{ opacity, ...(colour === undefined ? {} : { color: colour }) },
    });
    const made = new LineSegments2(geometry, material);
    made.renderOrder = order;
    made.raycast = untouched;
    return made;
  }, [lines, wide, inM, opacity, order, colour]);
  useFrame((seen) => {
    if (mesh !== null && !inM) mesh.material.linewidth = wideFrom(wide, mesh, seen);
  });
  useEffect(() => {
    invalidate();
    return () => {
      mesh?.geometry.dispose();
      mesh?.material.dispose();
    };
  }, [mesh, invalidate]);
  return mesh === null ? null : <primitive object={mesh} />;
});
