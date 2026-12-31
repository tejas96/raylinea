'use client';
import type { DesignSigns, DesignSignWrite, SignAskWrite } from '@raylinea/contracts';
import {
  DESIGN_SIGN_REFUSALS,
  type DesignSignKind,
  type DesignSignRefusal,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { DataError, isUnanswered } from '../errors/errors';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { SignRefusedError } from '../studio/design-sign-repository';
import { useAction } from './action';
import type { StageTrouble } from './after-build-view';
import type { SignSending, SignsUnread, SignTrouble } from './approval-view';
import { useRepositories } from './context';
import { UnsavedError } from './design-counted-now';
import { missingOf, readFailureOf } from './read';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue, StudioSaveState } from './studio-save-queue';
import { useTenantId } from './use-tenant-id';

const isRefusal = (text: string): text is DesignSignRefusal =>
  (DESIGN_SIGN_REFUSALS as readonly string[]).includes(text);

/** Why a press on the design as it stands was not kept. */
export function pressTroubleOf(error: unknown): StageTrouble {
  if (error instanceof UnsavedError) return 'unsaved';
  if (error instanceof DesignMovedOnError) return 'moved_on';
  return readFailureOf(error) === 'no_connection' ? 'offline' : 'failed';
}

export const signTroubleOf = (error: unknown): SignTrouble =>
  error instanceof SignRefusedError && isRefusal(error.refusal)
    ? error.refusal
    : pressTroubleOf(error);

/** A sign is written on the newest save there is: `body` reads it as the press goes out. */
type Sent =
  | {
      readonly what: 'sign';
      readonly kind: DesignSignKind;
      readonly body: () => Promise<DesignSignWrite>;
    }
  | { readonly what: 'ask'; readonly body: SignAskWrite };

/** What was sent and is kept: a sign of one kind, or an ask. */
export type SignSent = Omit<Extract<Sent, { what: 'sign' }>, 'body'> | { readonly what: 'ask' };

/** Whether what a person sent is there now, and was not on their screen: its answer was lost, not the act. */
function isThere(sent: Sent, me: string, before: DesignSigns | undefined, now: DesignSigns) {
  if (sent.what === 'ask') return now.ask?.by.userId === me && now.ask.at !== before?.ask?.at;
  const [line, was] = [now.signs[sent.kind].line, before?.signs[sent.kind].line];
  return line?.by.userId === me && line.id !== was?.id;
}

/**
 * The two signs of the design, read against its newest save. While a change is on its way the answer that stands
 * is of the design before it: `now` is `null` then.
 */
export function useDesignSigns(input: {
  readonly designId: string;
  /** Who reads and signs. */
  readonly me: string;
  readonly on: boolean;
  readonly saving: StudioSaveState;
  readonly queue: Pick<StudioSaveQueue, 'isPast'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
  readonly onSent: (sent: SignSent) => void;
}) {
  const { designId, me, on, saving, queue, readAgain, onSent } = input;
  const { designSign } = useRepositories();
  const tenantId = useTenantId();
  const client = useQueryClient();
  const key = queryKeys.studio.signs(tenantId, designId);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => designSign.signs(designId, signal),
    enabled: tenantId !== '' && on,
    // Another person signs, or sends it back: the answer is asked for again as the step is taken in hand.
    staleTime: 0,
  });
  const { data, refetch } = query;
  const missing = missingOf(query);
  const unread = useMemo(
    (): SignsUnread =>
      missing === 'coming'
        ? missing
        : { offline: missing === 'offline', retry: () => void refetch() },
    [missing, refetch],
  );
  const saved = saving.kind === 'saved';
  useEffect(() => {
    if (on && saved && data !== undefined && queue.isPast(data.version)) void refetch();
  }, [on, saved, data, queue, refetch]);

  const send = useAction<Sent, DesignSigns>(
    async (sent) => {
      try {
        if (sent.what === 'ask') return await designSign.ask(designId, sent.body);
        return await designSign.sign(designId, await sent.body());
      } catch (failure) {
        const lost = isUnanswered(failure) || (failure instanceof DataError && failure.retryable);
        const now = lost ? await designSign.signs(designId).catch(() => null) : null;
        if (now !== null && isThere(sent, me, data, now)) return now;
        throw failure;
      }
    },
    {
      onDone: async (answer, sent) => {
        // A read that began before this was kept must not stand over its answer.
        await client.cancelQueries({ queryKey: key });
        client.setQueryData(key, answer);
        onSent(sent);
      },
      onFailed: (failure) => {
        // The next press is for the design, its signs and its people as they are saved now.
        if (failure instanceof DesignMovedOnError) {
          void readAgain();
          // Or somebody said since that the drawings are for something else.
          void client.invalidateQueries({ queryKey: queryKeys.studio.stage(tenantId, designId) });
        }
        void refetch();
      },
    },
  );
  const { pending, failure } = send;
  const sending = useMemo((): SignSending => {
    if (pending) return { kind: 'sending' };
    return failure === null ? { kind: 'idle' } : { kind: 'failed', why: signTroubleOf(failure) };
  }, [pending, failure]);
  const now = data !== undefined && saved && !queue.isPast(data.version) ? data : null;
  return {
    ...{ unread, now, last: data ?? null, sending },
    moves: useStableMoves({
      send: (kind: DesignSignKind, body: () => Promise<DesignSignWrite>) =>
        void send.run({ what: 'sign', kind, body }),
      ask: (body: SignAskWrite) => void send.run({ what: 'ask', body }),
      forget: send.clear,
      readAgain: () => void refetch(),
    }),
  };
}
