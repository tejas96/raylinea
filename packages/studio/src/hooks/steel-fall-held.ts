'use client';
import { useSyncExternalStore } from 'react';

/**
 * The fall arrow's way while a finger turns its slider: the page alone holds
 * it, 60 times a second, so the arrows on the floor turn with the slider; the design takes the way only
 * once the slider is let go.
 */
export interface FallTurning {
  /** The roof whose floor the sheet says falls. */
  readonly roof: string;
  /** Clockwise from north. */
  readonly deg: number;
}

let turning: FallTurning | null = null;
const listeners = new Set<() => void>();

/** The page holds one studio: the one slider that turns the fall is its own too. */
export const fallHeld = {
  now: (): FallTurning | null => turning,
  set(next: FallTurning | null) {
    if (next?.deg === turning?.deg && next?.roof === turning?.roof) return;
    turning = next;
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export const useFallHeld = (): FallTurning | null =>
  useSyncExternalStore(fallHeld.subscribe, fallHeld.now, fallHeld.now);
