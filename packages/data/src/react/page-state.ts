'use client';
import { onlineManager, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { pageReads } from '../cache/keys';
import { DataError } from '../errors/errors';
import { readRelease } from '../transport/read-release';
import { keptUnder } from './read';

const RELEASE_EVERY_MS = 300_000;

/**
 * Whether the page is older than what the server has now: a release came while it was open. Asked when
 * the person comes back to the page, and every five minutes.
 */
export function useIsOutdated({
  own,
  address,
}: {
  /** The release this page came with. */
  readonly own: string;
  readonly address: string;
}): boolean {
  const { data } = useQuery({
    ...keptUnder(pageReads.release(address), (signal) => readRelease(address, signal)),
    refetchInterval: RELEASE_EVERY_MS,
    refetchOnWindowFocus: 'always',
    initialData: own,
    staleTime: RELEASE_EVERY_MS,
  });
  return data !== null && data !== undefined && data !== own;
}

/**
 * Whether an answer of the server came that this page cannot read: the page is then too old to go on,
 * if a newer one is there.
 */
export function useIsUnreadable(): boolean {
  const cache = useQueryClient().getQueryCache();
  return useSyncExternalStore(
    (onChange) => cache.subscribe(onChange),
    () => cache.getAll().some(({ state }) => isUnreadable(state.error)),
    () => false,
  );
}

const isUnreadable = (error: unknown) =>
  error instanceof DataError && error.failure === 'unreadable_answer';

/** Whether the device has a network. What is read waits without one, and goes on by itself. */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
    () => true,
  );
}

const onSeen = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};

/** Whether the person can see this page now: its tab is open and its window is not put away. */
export function useIsSeen(): boolean {
  return useSyncExternalStore(
    onSeen,
    () => document.visibilityState === 'visible',
    () => true,
  );
}
