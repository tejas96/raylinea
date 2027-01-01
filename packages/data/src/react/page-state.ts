'use client';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { readRelease } from '../transport/read-release';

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
    queryKey: ['release', address],
    queryFn: ({ signal }) => readRelease(address, signal),
    refetchInterval: RELEASE_EVERY_MS,
    refetchOnWindowFocus: 'always',
    initialData: own,
    staleTime: RELEASE_EVERY_MS,
  });
  return data !== null && data !== undefined && data !== own;
}

/** Whether the device has a network. What is read waits without one, and goes on by itself. */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
    () => true,
  );
}
