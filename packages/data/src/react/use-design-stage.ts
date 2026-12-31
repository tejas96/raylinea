'use client';
import type { DesignStage } from '@raylinea/contracts';
import {
  DRAWING_STAGES,
  type DrawingStage,
  type SiteChange,
  stageOnSheets,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { DataError, isUnanswered } from '../errors/errors';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { useAction } from './action';
import type { AfterBuildScreen, StageSaid, StageSending, WrittenChange } from './after-build-view';
import type { SignsUnread } from './approval-view';
import { useRepositories } from './context';
import { type CountedOnNow, designCountedNow } from './design-counted-now';
import { missingOf } from './read';
import { useSameData } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue, StudioSaveState } from './studio-save-queue';
import { pressTroubleOf } from './use-design-signs';
import { useTenantId } from './use-tenant-id';

/** What a person says. */
type Sent =
  | { readonly stage: Exclude<DrawingStage, 'construction'> }
  /** `now`: the design as it is now is the one to build. */
  | { readonly stage: 'construction'; readonly now: boolean }
  /** `press`: tells what was written of which change from any other; `changes`: the whole list after it. */
  | { readonly press: string; readonly changes: readonly SiteChange[] };

const textOf = (changes: readonly SiteChange[]): string =>
  JSON.stringify(changes.map(({ text, codes }) => [text, [...codes].sort()]));
const sameChanges = (one: readonly SiteChange[], other: readonly SiteChange[]): boolean =>
  textOf(one) === textOf(other);

/** The list with one of its changes written again. One that somebody took out meanwhile stands at its end. */
function changesWith(
  changes: readonly WrittenChange[],
  was: WrittenChange | null,
  next: SiteChange | null,
): readonly SiteChange[] {
  const own = next === null ? [] : [next];
  const at = changes.findIndex(({ key }) => key === was?.key);
  return at < 0
    ? [...changes, ...own]
    : [...changes.slice(0, at), ...own, ...changes.slice(at + 1)];
}

/** Whether what a person sent is there now, and was not on their screen: its answer was lost, not the act. */
function isThere(
  sent: Sent,
  me: string,
  seen: string | null,
  { line, stage, construction, changes }: DesignStage,
): boolean {
  if (line === null || line.id === seen || line.by.userId !== me) return false;
  if ('changes' in sent) return sameChanges(changes, sent.changes);
  const isNow = sent.stage !== 'construction' || !sent.now || construction?.changed === false;
  return stage === sent.stage && isNow;
}

/** The server may have kept it all the same. */
const isUnheard = (failure: unknown): boolean =>
  isUnanswered(failure) || (failure instanceof DataError && failure.retryable);

/** What went out and was not heard of again, with the line that was on the screen then. */
interface Lost {
  readonly sent: Sent;
  readonly seen: string | null;
}

/** The same press once more. A stage that was lost and is there is on the screen by then. */
const isAgain = (sent: Sent, { sent: before }: Lost): boolean =>
  'press' in sent && 'press' in before && sent.press === before.press;

const written = (
  { text, codes }: SiteChange,
  at: number,
  all: DesignStage['changes'],
): WrittenChange => {
  const nth = all.slice(0, at).filter((other) => sameChanges([other], [{ text, codes }])).length;
  return { text, codes, key: JSON.stringify([text, codes, nth]) };
};

/** `isNow`: it was read of the design as it stands. */
function saidOf(
  { line, stage: read, construction: given, asVersion, changes, mayChange }: DesignStage,
  isNow: boolean,
): StageSaid {
  const stage = DRAWING_STAGES.find((each) => each === read) ?? null;
  const construction = given && { ...given, changed: isNow ? given.changed : null };
  return {
    ...{ line: line?.id ?? null, stage, construction, mayChange },
    ...{ asVersion: isNow ? asVersion : null, changes: changes.map(written) },
    onSheets: stage && stageOnSheets(stage, construction?.changed !== false),
  };
}

/**
 * What the drawings of the design are for, read while a window that says so stands open; and what a person says of
 * it. A press is shown at once, and taken back where it is not kept.
 */
export function useDesignStage(input: {
  readonly designId: string;
  readonly me: string;
  readonly on: boolean;
  readonly saving: StudioSaveState;
  readonly queue: Pick<StudioSaveQueue, 'savedVersion' | 'isPast' | 'madeVersion'>;
  readonly latest: Parameters<typeof designCountedNow>[0]['latest'];
  readonly now: CountedOnNow;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): {
  readonly said: StageSaid | null;
  /** `null`: it is read. */
  readonly unread: SignsUnread | null;
  readonly sending: StageSending;
  readonly forget: () => void;
  readonly moves: AfterBuildScreen['moves'];
} {
  const { designId, me, on, saving, queue, latest, readAgain } = input;
  const { designStage } = useRepositories();
  const tenantId = useTenantId();
  const client = useQueryClient();
  const now = useStableMoves(input.now);
  const key = queryKeys.studio.stage(tenantId, designId);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => designStage.stage(designId, signal),
    enabled: tenantId !== '' && on,
    // Another person says it: it is asked for again as a window that says so opens.
    staleTime: 0,
  });
  const { data, refetch } = query;
  const saved = saving.kind === 'saved';
  const isPast = data !== undefined && queue.isPast(data.version);
  useEffect(() => {
    if (on && saved && isPast) void refetch();
  }, [on, saved, isPast, refetch]);

  const [picked, setPicked] = useState<DrawingStage | null>(null);
  const seen = data?.line?.id ?? null;
  const lost = useRef<Lost | null>(null);
  const write = async (sent: Sent): Promise<DesignStage> => {
    if ('changes' in sent) {
      const changes = sent.changes.map(({ text, codes }) => ({ text, codes: [...codes] }));
      return designStage.writeChanges(designId, { seen, changes });
    }
    if (sent.stage !== 'construction') return designStage.say(designId, { ...sent, seen });
    const { stage } = sent;
    const looked = sent.now ? { now: await designCountedNow({ now, queue, latest }) } : {};
    return designStage.say(designId, { stage, seen, ...looked });
  };
  /** What is said now, where it is what went out with no answer. */
  const found = async ({ sent, seen: before }: Lost): Promise<DesignStage | null> => {
    const after = await designStage.stage(designId);
    return isThere(sent, me, before, after) ? after : null;
  };
  const send = useAction<Sent, DesignStage>(
    async (sent) => {
      const before = lost.current;
      // The same press again does not write it twice.
      const there = before !== null && isAgain(sent, before) ? await found(before) : null;
      if (there !== null) return there;
      const out = { sent, seen };
      lost.current = null;
      try {
        return await write(sent);
      } catch (failure) {
        if (!isUnheard(failure)) throw failure;
        const kept = await found(out).catch(() => null);
        if (kept !== null) return kept;
        lost.current = out;
        throw failure;
      }
    },
    {
      onDone: async (answer) => {
        // A read that began before this was kept must not stand over its answer.
        await client.cancelQueries({ queryKey: key });
        client.setQueryData(key, answer);
        lost.current = null;
        setPicked(null);
      },
      onFailed: (failure) => {
        setPicked(null);
        // The next press is for the design and what is said of it as they are saved now.
        if (failure instanceof DesignMovedOnError) void readAgain();
        void refetch();
      },
    },
  );
  const { pending, failure } = send;
  const sending = useMemo((): StageSending => {
    if (pending) return { kind: 'sending', stage: picked };
    return failure === null ? { kind: 'idle' } : { kind: 'failed', why: pressTroubleOf(failure) };
  }, [pending, failure, picked]);
  const missing = missingOf(query);
  const unread = useMemo((): SignsUnread | null => {
    // One of the design before its last save says nothing of the design as it stands.
    if (data !== undefined && (!isPast || missing === 'coming')) return null;
    return missing === 'coming'
      ? missing
      : { offline: missing === 'offline', retry: () => void refetch() };
  }, [data, isPast, missing, refetch]);
  const isNow = data !== undefined && saved && queue.madeVersion(data.version);
  const said = useSameData(data === undefined ? null : saidOf(data, isNow));
  const say = (sent: Extract<Sent, { stage: DrawingStage }>) => {
    if (send.isOut()) return;
    setPicked(sent.stage);
    void send.run(sent);
  };
  return {
    ...{ said, unread, sending, forget: send.clear },
    moves: useStableMoves<AfterBuildScreen['moves']>({
      say: (stage) => {
        if (stage === said?.stage) return;
        // The first time there is no version to go back to: the design as it is now is the one to build.
        const isFirst = said?.construction == null;
        say(stage === 'construction' ? { stage, now: isFirst } : { stage });
      },
      sayNow: () => say({ stage: 'construction', now: true }),
      change: async (was, next) => {
        const changes = changesWith(said?.changes ?? [], was, next);
        const press = JSON.stringify([was?.key ?? null, next]);
        return (await send.run({ press, changes })).kind === 'done';
      },
      readAgain: () => void refetch(),
    }),
  };
}
