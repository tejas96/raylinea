'use client';
import type { Home } from '@raylinea/contracts';
import { usePutAway } from '@raylinea/data/react';
import { HOME_STEPS, type HomeStep } from '@raylinea/domain';

export interface ShownStep {
  readonly name: HomeStep;
  readonly isDone: boolean;
}

/** One step alone is no way: who has fewer came into a company that works already. */
const FEWEST = 2;

/** The steps this person sees: theirs to do and not put off. And how far they are with them. */
export function useFirstDays(steps: Home['steps']): {
  readonly shown: readonly ShownStep[];
  /** `ready`: the last one is done, and the page says so once. `over`: the page is a day like any other. */
  readonly state: 'steps' | 'ready' | 'over';
} {
  const { isAway } = usePutAway();
  const shown = HOME_STEPS.flatMap((name) => {
    const step = steps.find((each) => each.name === name);
    return step === undefined || (isAway(name) && !step.isDone) ? [] : [{ ...step, name }];
  });
  if (shown.length < FEWEST || isAway('firstDays')) return { shown, state: 'over' };
  if (shown.some(({ isDone }) => !isDone)) return { shown, state: 'steps' };
  return { shown, state: isAway('ready') ? 'over' : 'ready' };
}
