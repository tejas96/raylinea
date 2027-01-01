import type { DataTableSort, SortWay } from './DataTable.types';

/** What a press on a head asks for: its own first way, then the other. */
export function nextSort<Key extends string>(
  by: DataTableSort<Key> | null,
  key: Key,
  first: SortWay,
): DataTableSort<Key> {
  if (by?.key !== key) return { key, way: first };
  return { key, way: by.way === 'up' ? 'down' : 'up' };
}
