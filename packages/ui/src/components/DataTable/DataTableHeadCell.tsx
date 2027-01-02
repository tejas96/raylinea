import type { ReactNode } from 'react';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { TableHead, type TablePin } from '../../shadcn/table';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { nextSort } from './DataTable.logic';
import type { DataTableHead, DataTableProps } from './DataTable.types';

interface DataTableHeadCellProps<Key extends string> {
  column: DataTableHead<Key>;
  sorting: DataTableProps<unknown, Key>['sorting'];
  figure?: boolean;
  pin?: TablePin;
  className?: string;
  /** Before the name of the column: the box that chooses all rows in view. */
  before?: ReactNode;
}

/** A column's name, and the press that sorts by it. The arrow of the column in force stays drawn. */
export function DataTableHeadCell<Key extends string>({
  column,
  sorting,
  figure,
  pin,
  className,
  before,
}: DataTableHeadCellProps<Key>) {
  const { head } = column;
  if (sorting === undefined || column.sorts === undefined) {
    return (
      <TableHead end={figure} pin={pin} className={className}>
        <span className="flex items-center gap-3">
          {before}
          <span className="block truncate">{head}</span>
        </span>
      </TableHead>
    );
  }
  const { key, sorts } = column;
  const way = sorting.by?.key === key ? sorting.by.way : undefined;
  return (
    <TableHead
      end={figure}
      pin={pin}
      className={className}
      aria-sort={way === undefined ? 'none' : way === 'up' ? 'ascending' : 'descending'}
    >
      {before === undefined ? null : (
        <span className="me-5 inline-flex align-middle">{before}</span>
      )}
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
