import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { TableHead, type TablePin } from '../../shadcn/table';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { nextSort } from './DataTable.logic';
import type { DataTableProps, SortWay } from './DataTable.types';

interface DataTableHeadCellProps<Key extends string> {
  column: { key: Key; head: DataTableProps<unknown>['label']; sorts?: SortWay };
  sorting: DataTableProps<unknown, Key>['sorting'];
  figure?: boolean;
  pin?: TablePin;
}

/** A column's name, and the press that sorts by it. The arrow of the column in force stays drawn. */
export function DataTableHeadCell<Key extends string>({
  column,
  sorting,
  figure,
  pin,
}: DataTableHeadCellProps<Key>) {
  const { key, head, sorts } = column;
  if (sorting === undefined || sorts === undefined) {
    return (
      <TableHead end={figure} pin={pin}>
        <span className="block truncate">{head}</span>
      </TableHead>
    );
  }
  const way = sorting.by?.key === key ? sorting.by.way : undefined;
  return (
    <TableHead
      end={figure}
      pin={pin}
      aria-sort={way === undefined ? 'none' : way === 'up' ? 'ascending' : 'descending'}
    >
      <Press
        className={cn(
          'group/sort -mx-2 inline-flex h-control-sm max-w-[calc(100%+var(--sp-4))] cursor-pointer items-center gap-1 rounded-sm border-0 bg-transparent px-2 text-xs font-normal text-inherit hover:bg-accent hover:text-foreground',
          figure && 'flex-row-reverse',
          way !== undefined && 'text-foreground',
        )}
        onClick={() => sorting.onSort(nextSort(sorting.by, key, sorts))}
      >
        <span className="truncate">{head}</span>
        <span
          className={cn(
            'shrink-0 transition-[opacity,rotate]',
            way === undefined &&
              'opacity-0 group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60',
            (way ?? sorts) === 'up' && 'rotate-180',
          )}
        >
          <ShellGlyph name="arrow-down" size="dense" tone="current" still />
        </span>
      </Press>
    </TableHead>
  );
}
