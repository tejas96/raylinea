import { spring, useShouldReduceMotion, useTempoTransition } from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { motion } from 'motion/react';
import type { MouseEvent } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { Checkbox } from '../../shadcn/checkbox';
import { cn } from '../../shadcn/cn';
import { TableCell } from '../../shadcn/table';
import { Menu } from '../Menu/Menu';
import { foldedOf } from './DataTable.logic';
import type { DataTableProps } from './DataTable.types';

type DataTableRowProps<Row> = Pick<DataTableProps<Row>, 'name' | 'columns' | 'onOpen' | 'acts'> & {
  row: Row;
  /** Whether it is chosen, and the press that turns it; none where nothing is chosen. */
  isChosen: boolean;
  onChoose: (() => void) | undefined;
};

/** A press on something of its own inside the row, or the end of a mark over its words, opens nothing. */
function isRowPress(event: MouseEvent<HTMLTableRowElement>): boolean {
  const own = (event.target as Element).closest(
    'a, button, input, [role="checkbox"], [role^="menu"]',
  );
  return own === null && isPlainPress(event) && !window.getSelection()?.toString();
}

/** One record. A new order slides it to its new place. */
export function DataTableRow<Row>({
  row,
  name,
  columns,
  onOpen,
  acts,
  isChosen,
  onChoose,
}: DataTableRowProps<Row>) {
  const t = useT();
  const calm = useShouldReduceMotion();
  const slide = useTempoTransition(spring.reflow);
  const said = name.of(row);
  return (
    <motion.tr
      layout={calm ? false : 'position'}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ layout: slide }}
      className="group/row cursor-pointer"
      onClick={(event) => {
        // The menu's list is drawn on the page's root, but React hands its presses on to the row.
        if (event.currentTarget.contains(event.target as Node) && isRowPress(event)) onOpen(row);
      }}
    >
      <TableCell
        pin="start"
        scope="row"
        className={cn(columns.some(({ folds }) => folds !== undefined) && 'max-xl:py-2')}
      >
        <span className="flex min-w-0 items-center gap-3">
          {onChoose === undefined ? null : (
            <Checkbox
              aria-label={t('list.choose', { name: said })}
              checked={isChosen}
              onCheckedChange={onChoose}
            />
          )}
          {name.mark === undefined ? null : <span className="shrink-0">{name.mark(row)}</span>}
          <span className="flex min-w-0 flex-col">
            <a
              href={name.href(row)}
              data-cut=""
              className="truncate rounded-xs text-sm font-medium text-foreground no-underline hover:underline"
              onClick={(event) => {
                if (!isPlainPress(event)) return;
                event.preventDefault();
                onOpen(row);
              }}
            >
              {said}
            </a>
            <Folded row={row} columns={columns} />
          </span>
        </span>
      </TableCell>
      {columns.map((column) => (
        <TableCell
          key={column.key}
          end={column.figure}
          data-cut=""
          className={foldedOf(column)?.column}
        >
          {column.cell(row)}
        </TableCell>
      ))}
      {acts === undefined ? null : (
        <TableCell pin="end" className="px-1 text-center">
          <Menu items={acts(row)} label={t('list.acts', { name: said })} />
        </TableCell>
      )}
    </motion.tr>
  );
}

/** The facts whose columns a narrow window has no room for. */
function Folded<Row>({ row, columns }: Pick<DataTableRowProps<Row>, 'row' | 'columns'>) {
  return columns.map((column) => {
    const folded = foldedOf(column);
    return folded === null ? null : (
      <span
        key={column.key}
        data-cut=""
        className={cn(
          // The first fact says what the record is, and the others come after it.
          'truncate text-xs text-muted-foreground first-of-type:text-sm first-of-type:text-foreground',
          folded.under,
        )}
      >
        {column.cell(row)}
      </span>
    );
  });
}
