import { useT } from '@raylinea/i18n/react';
import { AnimatePresence } from 'motion/react';
import { type ReactNode, useEffect, useRef } from 'react';
import { SlideBox } from '../../primitives/SlideBox';
import { useHiddenSides } from '../../primitives/use-hidden-sides';
import { Checkbox } from '../../shadcn/checkbox';
import { cn } from '../../shadcn/cn';
import { Table, TableCell, TableHead } from '../../shadcn/table';
import { toggled } from '../FilterBar/FilterBar.logic';
import { CutTip } from './CutTip';
import { foldedOf } from './DataTable.logic';
import type { DataTableChoice, DataTableColumn, DataTableProps } from './DataTable.types';
import { DataTableHeadCell } from './DataTableHeadCell';
import { DataTableRow } from './DataTableRow';

const WIDTH: Record<NonNullable<DataTableColumn<unknown>['width']>, string> = {
  narrow: 'w-32',
  middle: 'w-44',
  wide: 'w-64',
};

/** As many rows as a wait draws, so the card stands near its height before the read comes. */
const WAITING = ['w-3/4', 'w-1/2', 'w-2/3', 'w-3/5', 'w-1/2', 'w-3/4'];

type DataTableGridProps<Row, Key extends string> = Omit<
  DataTableProps<Row, Key>,
  'rows' | 'pager' | 'empty'
> & {
  /** `null` before the first rows came. */
  rows: readonly Row[] | null;
  waiting: boolean;
  page: number | undefined;
};

export function DataTableGrid<Row, Key extends string>({
  label,
  rows,
  waiting,
  page,
  keyOf,
  name,
  columns,
  onOpen,
  sorting,
  acts,
  choice,
}: DataTableGridProps<Row, Key>) {
  return (
    <Slide from={`${page} ${sorting?.by?.key} ${sorting?.by?.way}`}>
      <Table
        aria-label={label}
        aria-busy={waiting}
        data-waiting={waiting && rows !== null}
        className="transition-opacity data-[waiting=true]:opacity-60"
      >
        <colgroup>
          <col className="w-52 md:w-64" />
          {columns.map(({ key, figure, width = figure ? 'narrow' : 'middle', folds }) => (
            <col key={key} className={cn(WIDTH[width], foldedOf({ folds })?.column)} />
          ))}
          {acts === undefined ? null : <col className="w-13" />}
        </colgroup>
        <thead>
          <tr>
            <DataTableHeadCell
              column={name}
              sorting={sorting}
              pin="start"
              before={
                choice === undefined ? undefined : (
                  <ChooseAll keys={(rows ?? []).map(keyOf)} choice={choice} />
                )
              }
            />
            {columns.map((column) => (
              <DataTableHeadCell
                key={column.key}
                column={column}
                sorting={sorting}
                figure={column.figure}
                className={foldedOf(column)?.column}
              />
            ))}
            {acts === undefined ? null : <TableHead pin="end" aria-hidden="true" />}
          </tr>
        </thead>
        <tbody>
          {rows === null ? (
            <WaitingRows columns={columns} acts={acts !== undefined} />
          ) : (
            // The first rows stand in the server's page: only later ones come in.
            <AnimatePresence initial={false}>
              {rows.map((row) => (
                <DataTableRow
                  key={keyOf(row)}
                  row={row}
                  name={name}
                  columns={columns}
                  onOpen={onOpen}
                  acts={acts}
                  isChosen={choice?.chosen.includes(keyOf(row)) === true}
                  onChoose={choice === undefined ? undefined : () => turn(choice, keyOf(row))}
                />
              ))}
            </AnimatePresence>
          )}
        </tbody>
      </Table>
    </Slide>
  );
}

const turn = ({ chosen, onChange }: DataTableChoice, key: string) => onChange(toggled(chosen, key));

/** All rows in view, or none of them: what was chosen on another page stays. */
function ChooseAll({ keys, choice }: { keys: readonly string[]; choice: DataTableChoice }) {
  const t = useT();
  const { chosen, onChange } = choice;
  const count = keys.filter((key) => chosen.includes(key)).length;
  const isAll = count > 0 && count === keys.length;
  return (
    <Checkbox
      aria-label={t('list.chooseAll')}
      checked={isAll}
      indeterminate={count > 0 && !isAll}
      onCheckedChange={() =>
        onChange([...chosen.filter((key) => !keys.includes(key)), ...(isAll ? [] : keys)])
      }
    />
  );
}

interface WaitingRowsProps {
  columns: readonly Pick<DataTableColumn<unknown>, 'key' | 'figure' | 'folds'>[];
  acts: boolean;
}

function WaitingRows({ columns, acts }: WaitingRowsProps) {
  return WAITING.map((width, row) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: bars of a wait, all alike
    <tr key={row}>
      <TableCell pin="start">
        <span className={`rl-skeleton block h-3.5 ${width}`} />
      </TableCell>
      {columns.map(({ key, figure, folds }) => (
        <TableCell key={key} end={figure} className={foldedOf({ folds })?.column}>
          <span className={cn('rl-skeleton block h-3.5', width, figure && 'ms-auto')} />
        </TableCell>
      ))}
      {acts ? <TableCell pin="end" /> : null}
    </tr>
  ));
}

/**
 * The room the columns slide in. Its head and its ends stay, so it takes no more than the window. A new
 * page or a new order is read from its first row: `from` names the two.
 */
function Slide({ from, children }: { from: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useHiddenSides(box);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page or order is what it waits for
  useEffect(() => {
    if (box.current !== null) box.current.scrollTop = 0;
  }, [from]);
  return (
    <SlideBox
      ref={box}
      className="group/slide relative max-h-[calc(100dvh-var(--header-h)-var(--sp-16)*2)] scroll-pt-10 overflow-auto overscroll-x-contain"
    >
      {children}
      <CutTip within={box} />
    </SlideBox>
  );
}
