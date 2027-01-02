/** Where a long list stands. */
export interface Pager {
  /** From 1. Past the last, its records went: ask for the page `pageBack` answers, as `DataTable` does. */
  readonly page: number;
  readonly limit: number;
  /** Every record that matches, on all pages. */
  readonly totalCount: number;
  readonly onPage: (page: number) => void;
  /** How many a page can hold, where the reader chooses: the smallest first. */
  readonly sizes?: readonly number[];
  readonly onLimit?: (limit: number) => void;
}

/** **The foot of a long list**: what is in view, and the way to the rest. `DataTable` has its own. */
export interface PaginationProps {
  readonly pager: Pager;
}
