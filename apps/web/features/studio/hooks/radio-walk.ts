import type { RefObject } from 'react';

const WALK: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * The arrow keys of a row of choices, as a radio group has them: each goes to the next one and picks it. An
 * option with no pick stands grey, and the walk stops before it.
 */
export const radioWalk =
  (row: RefObject<HTMLElement | null>, picks: readonly ((() => void) | null)[]) =>
  (from: number) =>
  (key: string): boolean => {
    const by = WALK[key];
    if (by === undefined) return false;
    const pick = picks[from + by] ?? null;
    if (pick !== null) {
      pick();
      row.current?.querySelectorAll<HTMLElement>('[role="radio"]')[from + by]?.focus();
    }
    return true;
  };
