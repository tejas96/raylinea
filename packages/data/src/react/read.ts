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
 * either answers or is not found. A screen that reads one need draw no empty state. Held back while
 * the device is offline it has failed for want of a connection, with its retry: left as loading, the
 * page would wait and say nothing.
 */
export function recordReadOf<T>(
  query: Pick<UseQueryResult<T>, 'data' | 'isError' | 'error' | 'fetchStatus' | 'refetch'>,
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
  if (query.fetchStatus === 'paused') {
    return { kind: 'failed', failure: 'no_connection', retry: () => void query.refetch() };
  }
  return { kind: 'loading' };
}

/**
 * `recordReadOf`, the same object while what it is read from is the same: a screen part kept
 * from rendering again by its props sees a new read only when the read changed.
 */
export function useRecordRead<T>(query: UseQueryResult<T>): Exclude<Read<T>, { kind: 'empty' }> {
  const { data, isError, error, fetchStatus, refetch } = query;
  return useMemo(
    () => recordReadOf({ data, isError, error, fetchStatus, refetch }),
    [data, isError, error, fetchStatus, refetch],
  );
}
