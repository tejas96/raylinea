'use client';
import type { Grabbed } from '@raylinea/data/react';
import { type PointerEvent, useRef } from 'react';

/** A press that moves less than this, in CSS pixels, is a tap; more drags the thing held. */
const DRAG_PX = 6;

/** Whether a press went far enough from where it landed to be a drag. */
export const isDrag = (from: { x: number; y: number }, now: PointerEvent<HTMLDivElement>) =>
  Math.hypot(now.clientX - from.x, now.clientY - from.y) > DRAG_PX;

/** A press on a locked thing: the map takes it, and once it moves the thing says why it stays. */
export function useLockedPress(sayLocked: () => void) {
  const press = useRef<{ x: number; y: number; pointer: number } | null>(null);
  return {
    down: (event: PointerEvent<HTMLDivElement>, taken: Grabbed) => {
      const { clientX: x, clientY: y, pointerId: pointer } = event;
      if (taken === 'locked') press.current = { x, y, pointer };
    },
    move: (event: PointerEvent<HTMLDivElement>) => {
      const held = press.current;
      if (held === null || held.pointer !== event.pointerId || !isDrag(held, event)) return;
      press.current = null;
      sayLocked();
    },
    clear: () => {
      press.current = null;
    },
  };
}
