'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/** The sizes on the steel settle this long after the view stops. */
export const STEEL_MARKS_SETTLE_MS = 150;

/**
 * The view's moves, calmed: `moved` says the view moved; `still` counts each time it
 * has then stood still for `waitMs`, so what is laid on the screen is laid again once, never each frame.
 */
export function useViewCalm(waitMs = STEEL_MARKS_SETTLE_MS): {
  readonly still: number;
  readonly moved: () => void;
} {
  const [still, setStill] = useState(0);
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);
  const moved = useCallback(() => {
    clearTimeout(rest.current);
    rest.current = setTimeout(() => setStill((now) => now + 1), waitMs);
  }, [waitMs]);
  return { still, moved };
}
