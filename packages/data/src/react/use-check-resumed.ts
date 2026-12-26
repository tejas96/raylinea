import type { FoundObject, ObjectsStepEvent, ObjectsStepState } from '@raylinea/domain';
import { useEffect } from 'react';
import { checkGoesOn } from './objects-found-moves';
import type { FoundRead } from './objects-screen-of';

/**
 * Check one by one goes on where it was left: a find drawn in the Roof step, or a look at another step,
 * and back in this one the same find is asked again, or the next once its roof stands. A new roof may
 * have the finder read again: the check waits for it, or an empty list would end it. A find that Undo or
 * Redo answered while it was asked gives way to the next one too.
 */
export function useCheckResumed(
  here: boolean,
  state: ObjectsStepState,
  { found, offered }: { readonly found: FoundRead; readonly offered: readonly FoundObject[] },
  dispatch: (event: ObjectsStepEvent) => void,
): void {
  const waits = found.kind === 'loading';
  const { picked } = state;
  const isAnswered = picked?.kind === 'found' && !offered.some(({ key }) => key === picked.key);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only coming back to the step, the finder's answer, or a find answered elsewhere is the reason
  useEffect(() => {
    if (!here || waits || !state.checking || (picked !== null && !isAnswered)) return;
    checkGoesOn(offered, dispatch);
  }, [here, waits, isAnswered]);
}
