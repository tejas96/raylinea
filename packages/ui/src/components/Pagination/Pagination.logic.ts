import type { Pager } from './Pagination.types';

export const lastPage = ({ totalCount, limit }: Pager): number =>
  Math.max(1, Math.ceil(totalCount / limit));

/** Whether the list needs a foot: pages to turn, or another number of rows to choose. */
export const hasFoot = (pager: Pager): boolean =>
  lastPage(pager) > 1 ||
  pager.page > 1 ||
  pager.totalCount > Math.min(...(pager.sizes ?? [pager.limit]));

/** The last page there is, when the one asked for is past it: its records went, and other pages have some. */
export function pageBack(pager: Pager | undefined): number | null {
  if (pager === undefined || pager.totalCount === 0) return null;
  const last = lastPage(pager);
  return pager.page > last ? last : null;
}

export function pageRange({ page, limit, totalCount }: Pager) {
  const to = Math.min(page * limit, totalCount);
  return { from: Math.min((page - 1) * limit + 1, to), to };
}

/** A page's number, or a gap, by the place it stands at. */
export type PageSlot =
  | { readonly key: string; readonly page: number }
  | { readonly key: string; readonly page: null };

/**
 * The numbers that are drawn: always the first and the last, and those round the page in view. They are
 * seven places at every page, so the arrows stay under the pointer that presses them.
 */
export function pageSlots(page: number, last: number): readonly PageSlot[] {
  const row =
    last <= 7
      ? Array.from({ length: last }, (_, index) => index + 1)
      : page <= 4
        ? [1, 2, 3, 4, 5, null, last]
        : page >= last - 3
          ? [1, null, last - 4, last - 3, last - 2, last - 1, last]
          : [1, null, page - 1, page, page + 1, null, last];
  return row.map((at, index) => ({ key: at === null ? `gap-${index}` : `page-${at}`, page: at }));
}

/** The room the words, the arrows and seven numbers take on one line, in px. */
const NUMBERS_ROOM = 560;

export const showsNumbers = (width: number): boolean => width >= NUMBERS_ROOM;
