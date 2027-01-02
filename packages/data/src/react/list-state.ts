'use client';
import type { ColumnFilter } from '@raylinea/contracts';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ListState } from '../client/filters';
import { listStateFrom, listStateText, startedList } from '../client/list-address';

export interface ListControls<S extends ListState> {
  readonly state: S;
  search(text: string): void;
  /** Without a `way`, the same column again turns the order round. */
  sortBy(column: NonNullable<S['sort']>, way?: ListState['direction']): void;
  /** One filter for each column; `null` takes it away. */
  filter(field: string, filter: ColumnFilter | null): void;
  /** Any value of the list's own, such as a tab. */
  set(change: Partial<S>): void;
  goTo(page: number): void;
  /** Takes off all that narrows the list. */
  clear(): void;
}

/** What a page starts a list with; the rest has one start for every list. */
export type ListStart<S extends ListState> = Omit<S, 'page' | 'limit' | 'filters'> &
  Partial<Pick<S, 'limit' | 'filters'>>;

/**
 * Where the state of a list is kept: in the page's address, so that a filtered list can be sent to
 * somebody and is there after Back. The app hands it in, for it has the router.
 */
export interface ListPlace {
  /** The part of the address after the `?`. */
  readonly address: string;
  /** Puts it there in place of the old one. A turn of the page is a step that Back undoes. */
  write(address: string, isStep: boolean): void;
}

/**
 * The state of one list: every change but a turn of the page goes back to the first page. Without a
 * `place` it lives as long as its part: for a list in a panel.
 */
export function useListState<S extends ListState>(
  start: ListStart<S>,
  place?: ListPlace,
): ListControls<S> {
  const [first] = useState(() => startedList<S>(start));
  const [own, setOwn] = useState(first);
  const address = place?.address;
  const placed = useMemo(
    () => (address === undefined ? null : listStateFrom(address, first)),
    [address, first],
  );
  const state = placed ?? own;
  const now = useRef({ state, place });
  useLayoutEffect(() => {
    now.current = { state, place };
  });
  const change = useCallback(
    (part: Partial<ListState>) => {
      const { state: before, place: kept } = now.current;
      const next: S = { ...before, page: 1, ...part };
      if (kept === undefined) setOwn(next);
      else kept.write(listStateText(next, first), part.page !== undefined);
      // A second change in the same moment builds on this one, not on what is still drawn.
      now.current = { state: next, place: kept };
    },
    [first],
  );
  return useMemo(() => {
    const { filters, sort: sorted, direction } = state;
    return {
      state,
      set: (part) => change(part),
      search: (search) => change({ search }),
      sortBy: (sort, way) => {
        const turned = sorted === sort && direction === 'asc' ? 'desc' : 'asc';
        change({ sort, direction: way ?? turned });
      },
      filter: (field, filter) => {
        const others = filters.filter((each) => each.field !== field);
        change({ filters: filter === null ? others : [...others, filter] });
      },
      goTo: (page) => change({ page }),
      // What the list asked with its own values too, a person or a day; its order and its length stay.
      clear: () => change({ ...first, sort: sorted, direction, limit: state.limit }),
    };
  }, [state, change, first]);
}
