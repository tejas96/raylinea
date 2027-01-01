import type { ComponentProps } from 'react';
import { cn } from './cn';

/**
 * shadcn's table: plain rows on a hairline each, one line to a cell. The head and the pinned ends stay
 * as the rest slides under them, so each paints its own ground; the lines are the cells' own, since a
 * table that shares its borders leaves them behind.
 */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <table
      data-slot="table"
      className={cn(
        'w-full table-fixed border-separate border-spacing-0 text-start text-sm text-foreground',
        className,
      )}
      {...props}
    />
  );
}

/** Which end of the table a cell stays at. */
export type TablePin = 'start' | 'end';

/** Each a pixel past the edge: on a zoomed page the words that slide under show in the gap. */
const PINNED: Record<TablePin, string> = {
  start:
    'sticky -start-px z-1 after:pointer-events-none after:absolute after:inset-y-0 after:start-full after:w-3 after:shade-start rtl:after:shade-end after:opacity-0 after:transition-opacity group-data-[before=true]/slide:after:opacity-100',
  end: 'sticky -end-px z-1 after:pointer-events-none after:absolute after:inset-y-0 after:end-full after:w-3 after:shade-end rtl:after:shade-start after:opacity-0 after:transition-opacity group-data-[after=true]/slide:after:opacity-100',
};

interface CellProps {
  pin?: TablePin;
  /** A figure stands at the end, so its units line up from row to row. */
  end?: boolean;
}

export function TableHead({
  pin,
  end = false,
  className,
  ...props
}: ComponentProps<'th'> & CellProps) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={cn(
        'sticky top-0 z-2 h-10 border-0 border-b border-solid border-border bg-card px-4 text-start text-xs font-normal text-muted-foreground first:ps-5',
        end && 'text-end',
        pin && [PINNED[pin], 'z-3'],
        className,
      )}
      {...props}
    />
  );
}

/** One with a `scope` names its row, and a screen reader says it before each of the row's cells. */
export function TableCell({
  pin,
  end = false,
  className,
  ...props
}: ComponentProps<'td'> & CellProps) {
  const Cell = props.scope === undefined ? 'td' : 'th';
  return (
    <Cell
      data-slot="table-cell"
      className={cn(
        'h-12 truncate border-0 border-b border-solid border-border bg-card px-4 py-0 text-start font-normal transition-[background-color] group-hover/row:bg-accent group-last/row:border-b-0 first:ps-5',
        end && 'text-end tabular-nums',
        pin && [PINNED[pin], 'overflow-visible'],
        className,
      )}
      {...props}
    />
  );
}
