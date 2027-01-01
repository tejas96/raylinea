import { spring, useShouldReduceMotion, useTempoTransition } from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { motion } from 'motion/react';
import type { MouseEvent } from 'react';
import { isPlainPress } from '../../primitives/plain-press';
import { TableCell } from '../../shadcn/table';
import { Menu } from '../Menu/Menu';
import type { DataTableProps } from './DataTable.types';

type DataTableRowProps<Row> = Pick<DataTableProps<Row>, 'name' | 'columns' | 'onOpen' | 'acts'> & {
  row: Row;
};

/** A press on something of its own inside the row, or the end of a mark over its words, opens nothing. */
function isRowPress(event: MouseEvent<HTMLTableRowElement>): boolean {
  const own = (event.target as Element).closest('a, button, input, [role^="menu"]');
  return own === null && isPlainPress(event) && !window.getSelection()?.toString();
}

/** One record. A new order slides it to its new place. */
export function DataTableRow<Row>({ row, name, columns, onOpen, acts }: DataTableRowProps<Row>) {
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
      <TableCell pin="start" scope="row">
        <span className="flex min-w-0 items-center gap-3">
          {name.mark === undefined ? null : <span className="shrink-0">{name.mark(row)}</span>}
          <a
            href={name.href(row)}
            data-cut=""
            className="min-w-0 truncate rounded-xs text-sm font-medium text-foreground no-underline hover:underline"
            onClick={(event) => {
              if (!isPlainPress(event)) return;
              event.preventDefault();
              onOpen(row);
            }}
          >
            {said}
          </a>
        </span>
      </TableCell>
      {columns.map((column) => (
        <TableCell key={column.key} end={column.figure} data-cut="">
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
