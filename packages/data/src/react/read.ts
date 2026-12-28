'use client';
import type { Read, ReadFailure } from '@raylinea/domain';
import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';
import { DataError } from '../errors/errors';

/** Why a failed request has no value: the transport's reason, else the server refused it. */
export function readFailureOf(error: unknown): ReadFailure {
  return error instanceof DataError && error.failure !== null ? error.failure : 'refused';
}

/**
 * **The one way a query becomes a `Read`** — every hook hands its screen this, never the query.
 * A value already on screen stays `ready` when a later re-read fails: replacing it with an error
 * would drop what the person was reading, and the shell's no-connection screen tells a lost
 * network. `isEmpty` is the read's own rule for "none yet"; a read without one is never empty.
 */
export function readOf<T>(query: UseQueryResult<T>, isEmpty?: (value: T) => boolean): Read<T> {
  const { data } = query;
  if (data !== undefined && isEmpty?.(data) === true) return { kind: 'empty' };
  return recordReadOf(query);
}

/**
 * The read of one record by its id: there, still out, or failed — never empty, since one record
 * either answers or is not found. A screen that reads one need draw no empty state.
 */
export function recordReadOf<T>(
  query: Pick<UseQueryResult<T>, 'data' | 'isError' | 'error' | 'refetch'>,
): Exclude<Read<T>, { kind: 'empty' }> {
  const { data } = query;
  if (data !== undefined) return { kind: 'ready', value: data };
  if (query.isError) {
    return {
      kind: 'failed',
      failure: readFailureOf(query.error),
      retry: () => void query.refetch(),
    };
  }
  return { kind: 'loading' };
}

/**
 * `recordReadOf`, the same object while what it is read from is the same: a screen part kept
 * from rendering again by its props sees a new read only when the read changed.
 */
export function useRecordRead<T>(query: UseQueryResult<T>): Exclude<Read<T>, { kind: 'empty' }> {
  const { data, isError, error, refetch } = query;
  return useMemo(
    () => recordReadOf({ data, isError, error, refetch }),
    [data, isError, error, refetch],
  );
}

/** `readOf`, the same object while what it is read from is the same (`useRecordRead`). */
export function useRead<T>(query: UseQueryResult<T>, isEmpty?: (value: T) => boolean): Read<T> {
  const record = useRecordRead(query);
  const { data } = query;
  const empty = data !== undefined && isEmpty?.(data) === true;
  return useMemo<Read<T>>(() => (empty ? { kind: 'empty' } : record), [empty, record]);
}

/** No value yet and the device is offline: the read is paused, never coming on its own. */
export function pausedWithNoValue(query: UseQueryResult<unknown>): boolean {
  return query.data === undefined && query.fetchStatus === 'paused';
}

/**
 * `recordReadOf` for the one read a page opens on: held back while the device is offline it has
 * failed for want of a connection, with its retry — left as loading, the page would wait and say nothing.
 */
export function openedReadOf<T>(query: UseQueryResult<T>): Exclude<Read<T>, { kind: 'empty' }> {
  return pausedWithNoValue(query)
    ? { kind: 'failed', failure: 'no_connection', retry: () => void query.refetch() }
    : recordReadOf(query);
}

/** `openedReadOf`, the same object while what it is read from is the same (`useRecordRead`). */
export function useOpenedRead<T>(query: UseQueryResult<T>): Exclude<Read<T>, { kind: 'empty' }> {
  const record = useRecordRead(query);
  const paused = pausedWithNoValue(query);
  const { refetch } = query;
  return useMemo(
    () =>
      paused ? { kind: 'failed', failure: 'no_connection', retry: () => void refetch() } : record,
    [paused, record, refetch],
  );
}

/**
 * No value yet, and a read of it has already failed — so a retry is what is out now, which React
 * Query reports as pending.
 */
export function failedBefore(query: UseQueryResult<unknown>): boolean {
  return query.data === undefined && query.errorUpdateCount > 0;
}

/**
 * Why the newest value is not here, whether an older one is or none: it is on its way, the device is offline, or
 * the last ask failed.
 */
export function missingOf({
  fetchStatus,
  isError,
  error,
}: UseQueryResult<unknown>): 'coming' | 'offline' | 'failed' {
  if (fetchStatus === 'paused') return 'offline';
  if (!isError || fetchStatus === 'fetching') return 'coming';
  return readFailureOf(error) === 'no_connection' ? 'offline' : 'failed';
}

/**
 * Where a read that has a value stands since it was last asked again: `out` while an ask is out,
 * `failed` when the last ask failed and none is out — React Query keeps such a read failed while it is
 * asked again, so it is `out` from the moment an ask goes — else `in`.
 */
export function askedAgainOf(query: UseQueryResult<unknown>): 'out' | 'failed' | 'in' {
  if (query.isFetching) return 'out';
  return query.isRefetchError ? 'failed' : 'in';
}
