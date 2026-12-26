'use client';
import { theme } from '@raylinea/theme';
import { useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import type { Group } from 'three';

/** How long Match a corner, Back to automatic or an arrow glides the photo, in ms. */
const GLIDE_MS = theme.motion.durations.fast;
/** An ease that leaves fast and settles. */
const EASE_POWER = 3;
const easeOut = (t: number) => 1 - (1 - t) ** EASE_POWER;

/**
 * The straight-down picture moved by the line-up (RFC "Line up the true-position picture in 2D",
 * *Motion*): a drag is followed with no lag; a move made at once — Match a corner, Back to
 * automatic, an arrow, Undo — glides there, fast and easing out. Under reduced motion it jumps.
 * Written to the group, so no render runs per frame; the frames stop at the end.
 */
export function StudioGroundShift({
  shift,
  glide,
  children,
}: {
  /** East and north; `null`: the picture lies at its own place. */
  shift: { readonly east: number; readonly north: number } | null;
  /** A hand drags it, or reduced motion is on: it lands at once. */
  glide: boolean;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  const placed = useRef(false);
  const run = useRef<{ fromX: number; fromZ: number; at: number } | null>(null);
  const invalidate = useThree((three) => three.invalidate);
  const x = shift?.east ?? 0;
  const z = -(shift?.north ?? 0);
  useLayoutEffect(() => {
    const node = group.current;
    if (node === null) return;
    if (!glide || !placed.current) {
      placed.current = true;
      run.current = null;
      node.position.set(x, 0, z);
    } else {
      run.current = { fromX: node.position.x, fromZ: node.position.z, at: performance.now() };
    }
    invalidate();
  }, [x, z, glide, invalidate]);
  useFrame(() => {
    const going = run.current;
    const node = group.current;
    if (going === null || node === null) return;
    const t = Math.min(1, (performance.now() - going.at) / GLIDE_MS);
    const s = easeOut(t);
    node.position.set(going.fromX + (x - going.fromX) * s, 0, going.fromZ + (z - going.fromZ) * s);
    if (t < 1) invalidate();
    else run.current = null;
  });
  return <group ref={group}>{children}</group>;
}
