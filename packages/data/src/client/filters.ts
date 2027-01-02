import type { ColumnFilter, ListQuery } from '@raylinea/contracts';

/** A list's query as a screen holds it: its filters as values, not as text. */
export interface ListState extends Omit<ListQuery, 'filters'> {
  readonly filters: readonly ColumnFilter[];
}

/** An address holds only text, so the filters travel as JSON; the api's `listClauses` reads it. */
export function listQueryOf<S extends ListState>({
  filters,
  search,
  ...rest
}: S): Omit<S, 'filters'> & { filters?: string } {
  return {
    ...(rest as Omit<S, 'filters' | 'search'>),
    search: search === '' ? undefined : search,
    filters: filters.length === 0 ? undefined : JSON.stringify(filters),
  } as Omit<S, 'filters'> & { filters?: string };
}
