/**
 * What `DataTable`, `Board` and `Pagination` (`packages/ui`) say on their own: views of one list, so one
 * file. A column's name, a stage's name and the words of an empty list are their module's.
 */
import type { Translator } from '../runtime';

const LIST = {
  acts: /*i18n*/ { id: 'What to do with {name}' },
  failed: /*i18n*/ { id: 'The list did not come' },
  failedHint: /*i18n*/ { id: 'Check your internet, then try again. Nothing is lost.' },
  retry: /*i18n*/ { id: 'Try again' },
} as const;

const PAGES = {
  pages: /*i18n*/ { id: 'Pages' },
  page: /*i18n*/ { id: 'Page {page}' },
  range: /*i18n*/ { id: '{from}–{to} of {total}' },
  previousPage: /*i18n*/ { id: 'Previous page' },
  nextPage: /*i18n*/ { id: 'Next page' },
} as const;

const BOARD = {
  columns: /*i18n*/ { id: 'Stages' },
  moveTo: /*i18n*/ { id: 'Move to {stage}' },
  moved: /*i18n*/ { id: '{name} moved to {stage}' },
  more: /*i18n*/ { id: 'Show more ({count} left)' },
  moreFailed: /*i18n*/ { id: 'The next ones did not come.' },
} as const;

type Count = (count: number) => string;

/** What any list of records says: its acts, and a read that failed. */
export function listWords(t: Translator['t']) {
  return {
    acts: (name: string) => t(LIST.acts, { name }),
    failed: t(LIST.failed),
    failedHint: t(LIST.failedHint),
    retry: t(LIST.retry),
  };
}

/** `write` puts a count in the company's own digits and grouping. */
export function paginationWords(t: Translator['t'], write: Count) {
  return {
    pages: t(PAGES.pages),
    page: (page: number) => t(PAGES.page, { page: write(page) }),
    range: (from: number, to: number, total: number) =>
      t(PAGES.range, { from: write(from), to: write(to), total: write(total) }),
    previousPage: t(PAGES.previousPage),
    nextPage: t(PAGES.nextPage),
  };
}

export function dataTableWords(t: Translator['t'], write: Count) {
  return { ...listWords(t), ...paginationWords(t, write) };
}

export function boardWords(t: Translator['t'], write: Count) {
  return {
    ...listWords(t),
    columns: t(BOARD.columns),
    moveTo: (stage: string) => t(BOARD.moveTo, { stage }),
    moved: (name: string, stage: string) => t(BOARD.moved, { name, stage }),
    more: (count: number) => t(BOARD.more, { count: write(count) }),
    moreFailed: t(BOARD.moreFailed),
  };
}
