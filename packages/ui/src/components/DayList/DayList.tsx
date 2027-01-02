import { useT } from '@raylinea/i18n/react';
import { useId } from 'react';
import { PagerFoot } from '../Pagination/PagerFoot';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import type { DayListLine, DayListProps } from './DayList.types';

const WAITING = ['w-2/3', 'w-1/2', 'w-3/5', 'w-2/3', 'w-1/2', 'w-3/5'];

/** Lines under the name of their day. The hour stands first, so a day is read downwards like a diary. */
export function DayList<Row>({
  label,
  rows: read,
  keyOf,
  lineOf,
  onOpen,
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
            className="-mx-3 border-0 border-b border-solid border-border last:border-b-0"
          >
            <button
              type="button"
              onClick={() => onOpen(row)}
              className="grid w-full cursor-pointer grid-cols-[--spacing(14)_minmax(0,1fr)] gap-x-3 rounded-sm border-0 bg-transparent px-3 py-2.5 text-start [font:inherit] hover:bg-accent lg:grid-cols-[--spacing(14)_minmax(0,4fr)_minmax(0,5fr)_minmax(0,3fr)]"
            >
              <span className="text-muted-foreground tabular-nums">{line.time}</span>
              <span className="[overflow-wrap:anywhere] text-foreground">{line.what}</span>
              <span className="[overflow-wrap:anywhere] text-foreground max-lg:col-start-2">
                {line.record}
              </span>
              <span className="[overflow-wrap:anywhere] text-muted-foreground max-lg:col-start-2">
                {line.who}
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
