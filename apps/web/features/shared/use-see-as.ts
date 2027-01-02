'use client';
import { useActAs, useLookAs } from '@raylinea/data/react';
import { useLeave } from './leave/leave-context';
import { useGo } from './leave/use-go';
import { useSayFailure } from './use-say-failure';

/** The app as somebody else: only to look, or to work in their name. What is not saved is asked about first. */
export function useSeeAs() {
  const go = useGo();
  const { leave } = useLeave();
  const sayFailure = useSayFailure();
  const look = useLookAs();
  const act = useActAs();
  const start = (run: () => ReturnType<typeof act.run>) =>
    leave(async () => {
      const answer = await run();
      if (answer.kind === 'done') go('/', true);
      return sayFailure(answer);
    });
  return {
    lookAs: (id: string) => start(() => look.run({ kind: 'member', id })),
    actAs: (id: string) => start(() => act.run(id)),
    isLooking: look.pending,
    isActing: act.pending,
  };
}
