import { type MouseEvent, type PointerEvent, useEffect, useRef } from 'react';

/** A finger held on a control this long asks what it is, in milliseconds. */
const HELD_MS = 450;

/**
 * A finger has no hover, so one held on a control asks for its words. The finger that asked presses
 * nothing as it lifts, and the words go with it.
 */
export function useHeldFinger(show: (open: boolean) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const asked = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const lift = () => {
    clearTimeout(timer.current);
    if (asked.current) show(false);
  };
  /** The browser's own mouse events of the finger that asked: a menu opens on the first of them. */
  const swallow = (event: MouseEvent) => {
    if (!asked.current) return;
    event.preventDefault();
    event.stopPropagation();
  };
  return {
    onPointerDown: (event: PointerEvent) => {
      asked.current = false;
      if (event.pointerType === 'mouse') return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        asked.current = true;
        show(true);
      }, HELD_MS);
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    // A finger that slid off sends no click: the next key's click is its own.
    onKeyDownCapture: () => {
      asked.current = false;
    },
    onMouseDownCapture: swallow,
    onClickCapture: (event: MouseEvent) => {
      swallow(event);
      asked.current = false;
    },
  };
}
