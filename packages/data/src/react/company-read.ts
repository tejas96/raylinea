'use client';
import type { Paginated } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { companyKey, type ReadKey } from '../cache/keys';
import type { ListState } from '../client/filters';
import { useRead } from './first-read';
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
  /** `false`: the first page goes out without it, as it can be read before, or cannot carry it. */
  readonly inFirstPage?: boolean;
}

/**
 * **The one way a hook reads a company's data.** `name` comes from `companyReads` with every value the
 * answer depends on: `useCompanyRead(companyReads.task(id), (signal) => task.read(id, signal))`.
 */
export function useCompanyRead<T>(
  name: ReadKey<T>,
  read: (signal: AbortSignal) => Promise<T>,
  { enabled = true, isEmpty, every, isUnseen = false, inFirstPage }: CompanyReadOptions<T> = {},
): Read<T> {
  const seat = useSeat();
  const query = useRead<T>({
    queryKey: companyKey(seat ?? NOBODY, name),
    queryFn: ({ signal }) => read(signal),
    enabled: enabled && seat !== null,
    refetchInterval: every === undefined ? false : ({ state }) => every(state.data as T),
    refetchIntervalInBackground: isUnseen,
    inFirstPage,
  });
  return readOf(query, isEmpty);
}

/**
 * One page of a list with its search, its order and its filters. The last page stays on the screen
 * while the next one comes, but never that of another company. `empty` is a list without one record;
 * filters that leave none give a page with no rows.
 */
export function useCompanyList<T, S extends ListState>(
  name: ReadKey<T, 'list'>,
  state: S,
  read: (state: S, signal: AbortSignal) => Promise<Paginated<T>>,
  { enabled = true }: { readonly enabled?: boolean } = {},
): Read<Paginated<T>> {
  const seat = useSeat();
  const { companyId, memberId } = seat ?? NOBODY;
  // A request for the finished word, not for each of its letters.
  const search = useSettled(state.search ?? '');
  const sent = { ...state, search };
  const query = useRead<Paginated<T>>({
    queryKey: [...companyKey({ companyId, memberId }, name), sent],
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
  name: ReadKey<T, 'feed'>,
  read: (page: number) => Promise<Paginated<T>>,
  { enabled = true }: { readonly enabled?: boolean } = {},
) {
  const seat = useSeat();
  return usePaginatedList({
    queryKey: companyKey(seat ?? NOBODY, name),
    fetchPage: read,
    enabled: enabled && seat !== null,
  });
}
