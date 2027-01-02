import { useT } from '@raylinea/i18n/react';
import { useId } from 'react';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { PagerFoot } from '../Pagination/PagerFoot';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import type { DayListLine, DayListPair, DayListProps } from './DayList.types';

const WAITING = ['w-2/3', 'w-1/2', 'w-3/5', 'w-2/3', 'w-1/2', 'w-3/5'];

/** Lines under the name of their day. The hour stands first, so a day is read downwards like a diary. */
export function DayList<Row>({
  label,
  rows: read,
  keyOf,
  lineOf,
  onOpen,
  heads,
  order,
  pager,
  empty,
}: DayListProps<Row>) {
  const t = useT();
  return (
    <ReadFrame
      read={read}
      isNone={(rows) => rows.length === 0}
      empty={empty}
      failed={t('list.failed')}
      className="flex flex-col"
    >
      {(rows, waiting) => (
        <>
          <section
            aria-label={label}
            aria-busy={waiting}
            data-waiting={waiting && rows !== null}
            className="flex flex-col gap-6 transition-opacity data-[waiting=true]:opacity-60"
          >
            <Heads heads={heads} order={order} />
            {rows === null ? (
              <Waiting />
            ) : (
              daysOf(rows, lineOf).map(({ day, lines }) => (
                <Day key={day} day={day} lines={lines} keyOf={keyOf} onOpen={onOpen} />
              ))
            )}
          </section>
          <PagerFoot pager={pager} className="pt-2" />
        </>
      )}
    </ReadFrame>
  );
}

/** The same columns under every day, so that one fact is read straight down. */
const COLUMNS =
  'grid grid-cols-[--spacing(16)_minmax(0,1fr)] gap-x-4 gap-y-1 xl:grid-cols-[--spacing(16)_minmax(0,7fr)_minmax(0,3fr)_minmax(0,2fr)_minmax(0,2fr)]';

function Heads({ heads, order }: Pick<DayListProps<unknown>, 'heads' | 'order'>) {
  return (
    <div className={cn(COLUMNS, 'items-center text-xs text-muted-foreground')}>
      <Press
        aria-label={order.turn}
        className="-mx-2 inline-flex h-control-sm cursor-pointer items-center gap-1 justify-self-start rounded-sm px-2 text-foreground hover:bg-accent"
        onClick={order.onTurn}
      >
        {heads.time}
        <span
          className={cn('inline-flex transition-[rotate]', order.isOldestFirst && 'rotate-180')}
        >
          <ShellGlyph name="arrow-down" size="dense" tone="current" still />
        </span>
      </Press>
      <span className="max-xl:hidden">{heads.what}</span>
      <span className="max-xl:hidden">{heads.who}</span>
      <span className="max-xl:hidden">{heads.part}</span>
      <span className="max-xl:hidden">{heads.from}</span>
    </div>
  );
}

function Pair({ main, more, className }: DayListPair & { readonly className?: string }) {
  return (
    <span
      className={cn('flex min-w-0 flex-col [overflow-wrap:anywhere] text-foreground', className)}
    >
      {main}
      {more === null || more === '' ? null : <span className="text-muted-foreground">{more}</span>}
    </span>
  );
}

interface DayOf<Row> {
  readonly day: string;
  readonly lines: { readonly row: Row; readonly line: DayListLine }[];
}

function daysOf<Row>(rows: readonly Row[], lineOf: (row: Row) => DayListLine) {
  const days: DayOf<Row>[] = [];
  for (const row of rows) {
    const line = lineOf(row);
    const last = days.at(-1);
    if (last !== undefined && last.day === line.day) last.lines.push({ row, line });
    else days.push({ day: line.day, lines: [{ row, line }] });
  }
  return days;
}

type DayProps<Row> = DayOf<Row> & Pick<DayListProps<Row>, 'keyOf' | 'onOpen'>;

function Day<Row>({ day, lines, keyOf, onOpen }: DayProps<Row>) {
  const name = useId();
  return (
    <section aria-labelledby={name}>
      <h2 id={name} className="m-0 pb-1 text-sm font-medium text-foreground">
        {day}
      </h2>
      <ul className="m-0 flex list-none flex-col p-0 text-sm">
        {lines.map(({ row, line }) => (
          <li
            key={keyOf(row)}
            className="border-0 border-b border-solid border-border last:border-b-0"
          >
            <button
              type="button"
              onClick={() => onOpen(row)}
              className={cn(
                COLUMNS,
                '-mx-3 w-[calc(100%+var(--sp-6))] cursor-pointer rounded-sm border-0 bg-transparent px-3 py-2.5 text-start [font:inherit] hover:bg-accent',
              )}
            >
              <span className="text-muted-foreground tabular-nums">{line.time}</span>
              <Pair {...line.what} />
              <Pair {...line.who} className="max-xl:col-start-2" />
              <span className="text-muted-foreground max-xl:hidden">{line.part}</span>
              <span className="[overflow-wrap:anywhere] text-muted-foreground tabular-nums max-xl:hidden">
                {line.from}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Waiting() {
  return WAITING.map((width, line) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: bars of a wait, all alike
    <span key={line} className={`rl-skeleton block h-3.5 ${width}`} />
  ));
}
