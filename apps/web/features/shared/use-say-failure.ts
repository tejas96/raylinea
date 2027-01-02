'use client';
import type { ActionAnswer } from '@raylinea/data/react';
import { useToast } from '@raylinea/ui';
import { useCallback } from 'react';
import { useRefusal } from './refusal';

/** Says in the corner why an act failed that has no place of its own for it. Answers whether it worked. */
export function useSayFailure(): (answer: ActionAnswer<unknown>) => boolean {
  const say = useRefusal();
  const toast = useToast();
  return useCallback(
    (answer) => {
      if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
      return answer.kind === 'done';
    },
    [say, toast],
  );
}
