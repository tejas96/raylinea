import type { TranslatedText } from '@raylinea/contracts';

/** Where a long list stands. */
export interface Pager {
  /** From 1. Past the last, its records went: ask for the page `pageBack` answers, as `DataTable` does. */
  readonly page: number;
  readonly limit: number;
  /** Every record that matches, on all pages. */
  readonly totalCount: number;
  readonly onPage: (page: number) => void;
}

export interface PaginationWords {
  /** The row's spoken name. */
  readonly pages: TranslatedText;
  /** What is in view: "1–25 of 312". */
  readonly range: (from: number, to: number, total: number) => TranslatedText;
  readonly page: (page: number) => TranslatedText;
  readonly previousPage: TranslatedText;
  readonly nextPage: TranslatedText;
}

/** **The foot of a long list**: what is in view, and the way to the rest. `DataTable` has its own. */
export interface PaginationProps {
  readonly pager: Pager;
  readonly words: PaginationWords;
}
