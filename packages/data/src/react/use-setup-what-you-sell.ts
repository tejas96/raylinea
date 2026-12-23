'use client';
import {
  type TenantSegment,
  WHAT_YOU_SELL_STEP_AT_OPEN,
  type WhatYouSellAnswers,
  type WhatYouSellQuestion,
  whatYouSellAnswers,
  whatYouSellRefused,
  whatYouSellStep,
  whatYouSellUnanswered,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useReducer } from 'react';
import { queryKeys } from '../cache/keys';
import { useAction } from './action';
import { useRepositories } from './context';
import { useSession } from './use-session';

/** The what-you-sell step, as both screens consume it (Law 11). */
export interface SetupWhatYouSellStep {
  readonly answers: WhatYouSellAnswers;
  /** The company's stored answers are still being read: the questions are live, the way on waits. */
  readonly checking: boolean;
  /** The questions `Continue` was refused at and that are still owed. */
  readonly refused: readonly WhatYouSellQuestion[];
  /** How many times `Continue` was refused; it rises in the render that names the questions. */
  readonly refusals: number;
  readonly saving: boolean;
  /** The last save did not land: nothing the person answered is lost. */
  readonly failed: boolean;
  chooseSegment(segment: TenantSegment): void;
  declareSize(kwp: number): void;
  /** Refuses at the questions still owed; with both answered, saves them and records the step. */
  submit(): void;
  /** Opens the next step without the answers; the next sign-in asks for this step again. */
  putOff(): void;
}

/**
 * The way on. The profile is read before it is written because the write replaces it
 * whole: the name, the city, the address and the bank details go back exactly as they came. A read
 * that got no answer is made again by the save, so a person is never held on a failed check. The
 * step's answer replaces the progress `useLanding` holds, which is what moves the person on.
 */
export function useSetupWhatYouSell(): SetupWhatYouSellStep {
  const { user, putOffSetup } = useSession();
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const tenantId = user?.tenant?.id ?? '';
  const [step, dispatch] = useReducer(whatYouSellStep, WHAT_YOU_SELL_STEP_AT_OPEN);
  // Neither the read nor the save waits for a connection: held back offline, the save would spin
  // with no end and no second way on, where a failure draws both.
  const profileRead = {
    queryKey: queryKeys.settings.businessProfile(tenantId),
    queryFn: ({ signal }: { signal: AbortSignal }) => repositories.settings.businessProfile(signal),
    staleTime: Number.POSITIVE_INFINITY,
    networkMode: 'always',
  } as const;
  const profile = useQuery(profileRead);
  const stored = profile.data ?? null;

  const save = useAction(async (declared: WhatYouSellAnswers) => {
    const read = await queryClient.fetchQuery(profileRead);
    const saved = await repositories.settings.saveBusinessProfile({ ...read, ...declared });
    queryClient.setQueryData(profileRead.queryKey, saved);
    const progress = await repositories.onboarding.recordStep('what_you_sell', 'completed');
    queryClient.setQueryData(queryKeys.setup.progress(tenantId), progress);
  });
  const { pending, failure, run } = save;
  // A save reads again when the first read got no answer; that read is the save's, not a check.
  const checking = stored === null && profile.error === null && !pending;

  return useMemo(() => {
    const answers = whatYouSellAnswers(step, stored);
    return {
      answers,
      checking,
      refused: whatYouSellRefused(step, stored),
      refusals: step.refusals,
      saving: pending,
      failed: failure !== null,
      chooseSegment: (segment) => dispatch({ type: 'segment-chosen', segment }),
      declareSize: (kwp) => dispatch({ type: 'size-declared', kwp }),
      submit: () => {
        if (pending) return;
        dispatch({ type: 'continue-pressed', stored });
        if (whatYouSellUnanswered(answers).length === 0) void run(answers);
      },
      putOff: () => putOffSetup('what_you_sell'),
    };
  }, [step, stored, checking, pending, failure, run, putOffSetup]);
}
