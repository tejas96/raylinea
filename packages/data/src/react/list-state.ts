'use client';
import type { ColumnFilter } from '@raylinea/contracts';
import { DEFAULT_PAGE_LIMIT } from '@raylinea/contracts';
import { useCallback, useMemo, useState } from 'react';
import type { ListState } from '../client/filters';

export interface ListControls<S extends ListState> {
  readonly state: S;
  search(text: string): void;
  /** The same column again turns the order round. */
  sortBy(column: NonNullable<S['sort']>): void;
  /** One filter for each column; `null` takes it away. */
  filter(field: string, filter: ColumnFilter | null): void;
  /** Any value of the list's own, such as a tab. */
  set(change: Partial<S>): void;
  goTo(page: number): void;
  clear(): void;
}

/** What a page starts a list with; the rest has one start for every list. */
export type ListStart<S extends ListState> = Omit<S, 'page' | 'limit' | 'filters'> &
  Partial<Pick<S, 'limit' | 'filters'>>;

/** The state of one list: every change but a turn of the page goes back to the first page. */
export function useListState<S extends ListState>(start: ListStart<S>): ListControls<S> {
  const [state, setState] = useState<S>(
    () => ({ limit: DEFAULT_PAGE_LIMIT, filters: [], ...start, page: 1 }) as unknown as S,
  );
  const set = useCallback(
    (change: Partial<S>) => setState((now) => ({ ...now, page: 1, ...change })),
    [],
  );
  return useMemo(() => {
    const change = (shared: Partial<ListState>) => set(shared as Partial<S>);
    const { filters, sort: sorted, direction } = state;
    return {
      state,
      set,
      search: (search) => change({ search }),
      sortBy: (sort) =>
        change({ sort, direction: sorted === sort && direction === 'asc' ? 'desc' : 'asc' }),
      filter: (field, filter) => {
        const others = filters.filter((each) => each.field !== field);
        change({ filters: filter === null ? others : [...others, filter] });
      },
      goTo: (page) => change({ page }),
      clear: () => change({ search: '', filters: [] }),
    };
  }, [state, set]);
}
