'use client';
import { useFrame } from '@react-three/fiber';
import { type RefObject, useEffect, useRef } from 'react';
import { type SceneScreen, screenOfFrame } from './scene-screen';

/** The scene's small followers (`StudioScene`): each does one thing on every frame drawn. */

/**
 * Keeps the page's pin marker on the pin: each drawn frame puts its tip where the pin lands on the
 * screen, and hides it while the pin is behind the camera. The marker is the page's own, never
 * drawn into the scene.
 */
export function PinFollower({
  label,
  screen,
}: {
  label: RefObject<HTMLElement | null>;
  screen: SceneScreen;
}) {
  useFrame(({ camera, size }) => {
    const node = label.current;
    if (node === null) return;
    // The pin's point on the ground, where the marker's tip stands, in the frame being drawn.
    const at = screenOfFrame(screen, camera, size)(0, 0, 0);
    node.dataset.hidden = String(at === null);
    if (at !== null)
      node.style.transform = `translate(-50%, -100%) translate(${at.x}px, ${at.y}px)`;
  });
  return null;
}

/** A frame the browser was late for can read as done before it began: it held the screen this long. */
const LEAST_HELD_MS = 1;

/**
 * Tells the view's detail how long each drawn frame held the screen: from its drawing until the
 * browser is ready for the next one — a steady movement the graphics chip cannot keep up with makes
 * the browser wait, and counts. The scene draws on demand, so the time since the frame before is the
 * person's own pace — a slider moved ten times a second is no slow device — and is never judged.
 * Compare's frames, drawn twice, are not judged (L8): Compare never lowers the view's detail.
 */
export function FrameClock({
  onFrame,
  judging,
}: {
  onFrame: (heldMs: number) => void;
  judging: boolean;
}) {
  const ready = useRef(0);
  useEffect(() => () => cancelAnimationFrame(ready.current), []);
  useFrame(() => {
    if (!judging) return;
    const drawn = performance.now();
    ready.current = requestAnimationFrame((next) => onFrame(Math.max(LEAST_HELD_MS, next - drawn)));
  });
  return null;
}
