import type { DataTablePager, DataTableSort, SortWay } from './DataTable.types';

/** What a press on a head asks for: its own first way, then the other. */
export function nextSort<Key extends string>(
  by: DataTableSort<Key> | null,
  key: Key,
  first: SortWay,
): DataTableSort<Key> {
  if (by?.key !== key) return { key, way: first };
  return { key, way: by.way === 'up' ? 'down' : 'up' };
}

/** The last page there is, when the one asked for is past it: its rows went, and other pages have some. */
export function pageBack(pager: DataTablePager | undefined): number | null {
  if (pager === undefined || pager.totalCount === 0) return null;
  const last = Math.ceil(pager.totalCount / pager.limit);
  return pager.page > last ? last : null;
}

export function pageRange({ page, limit, totalCount }: DataTablePager) {
  const to = Math.min(page * limit, totalCount);
  return { from: Math.min((page - 1) * limit + 1, to), to, last: page * limit >= totalCount };
}
