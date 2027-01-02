import { cn } from '../../shadcn/cn';
import type { DataTableColumn, DataTableSort, SortWay } from './DataTable.types';

/** What a press on a head asks for: its own first way, then the other. */
export function nextSort<Key extends string>(
  by: DataTableSort<Key> | null,
  key: Key,
  first: SortWay,
): DataTableSort<Key> {
  if (by?.key !== key) return { key, way: first };
  return { key, way: by.way === 'up' ? 'down' : 'up' };
}

type Folds = NonNullable<DataTableColumn<unknown>['folds']>;

const GONE: Record<Folds, string> = { phone: 'max-md:hidden', middle: 'max-xl:hidden' };
const UNDER: Record<Folds, string> = { phone: 'md:hidden', middle: 'xl:hidden' };

/** What hides a column where its fact stands under the name, and that fact where the column is there. */
export const foldedOf = ({ folds, skipsPhone }: { folds?: Folds; skipsPhone?: boolean }) =>
  folds === undefined
    ? null
    : { column: GONE[folds], under: cn(UNDER[folds], skipsPhone === true && 'max-md:hidden') };
