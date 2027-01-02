'use client';
import type { Paginated } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import type { ListState } from '../client/filters';
import { readOf } from './read';
import { type Seat, useSeat } from './seat';
import { useSettled } from './settled';
import { usePaginatedList } from './use-paginated-list';

/** Nobody reads under this name: a read waits until the person and the company are known. */
const NOBODY: Seat = { companyId: '', memberId: '' };

export interface CompanyReadOptions<T> {
  readonly enabled?: boolean;
  /** The read's own rule for "none yet". */
  readonly isEmpty?: (value: T) => boolean;
  /** Milliseconds until it is read again by itself, from the last value; `false` stops it. */
  readonly every?: (value: T | undefined) => number | false;
  /** Goes on with `every` while the person looks at another window. */
  readonly isUnseen?: boolean;
}

/**
 * **The one way a hook reads a company's data.** `name` is the module's own, with every value the answer
 * depends on: `useCompanyRead(['task', id], (signal) => task.read(id, signal))`.
 */
export function useCompanyRead<T>(
  name: readonly unknown[],
  read: (signal: AbortSignal) => Promise<T>,
  { enabled = true, isEmpty, every, isUnseen = false }: CompanyReadOptions<T> = {},
): Read<T> {
  const seat = useSeat();
  const { companyId, memberId } = seat ?? NOBODY;
  const query = useQuery({
    queryKey: queryKeys.company(companyId, memberId, name),
    queryFn: ({ signal }) => read(signal),
    enabled: enabled && seat !== null,
    refetchInterval: every === undefined ? false : ({ state }) => every(state.data as T),
    refetchIntervalInBackground: isUnseen,
  });
  return readOf(query, isEmpty);
}

/**
 * One page of a list with its search, its order and its filters. The last page stays on the screen
 * while the next one comes, but never that of another company. `empty` is a list without one record;
 * filters that leave none give a page with no rows.
 */
export function useCompanyList<T, S extends ListState>(
  name: readonly unknown[],
  state: S,
  read: (state: S, signal: AbortSignal) => Promise<Paginated<T>>,
  { enabled = true }: { readonly enabled?: boolean } = {},
): Read<Paginated<T>> {
  const seat = useSeat();
  const { companyId, memberId } = seat ?? NOBODY;
  // A request for the finished word, not for each of its letters.
  const search = useSettled(state.search ?? '');
  const sent = { ...state, search };
  const query = useQuery({
    queryKey: queryKeys.company(companyId, memberId, [...name, sent]),
    queryFn: ({ signal }) => read(sent, signal),
    enabled: enabled && seat !== null,
    placeholderData: (last, before) =>
      before?.queryKey[1] === companyId && before.queryKey[2] === memberId ? last : undefined,
  });
  const isNarrowed = search !== '' || state.filters.length > 0;
  return readOf(query, ({ totalCount }) => totalCount === 0 && !isNarrowed);
}

/** A list that grows downwards: a history, the notices. */
export function useCompanyFeed<T extends { id: string }>(
  name: readonly unknown[],
  read: (page: number) => Promise<Paginated<T>>,
  { enabled = true }: { readonly enabled?: boolean } = {},
) {
  const seat = useSeat();
  const { companyId, memberId } = seat ?? NOBODY;
  return usePaginatedList({
    queryKey: queryKeys.company(companyId, memberId, name),
    fetchPage: read,
    enabled: enabled && seat !== null,
  });
}
