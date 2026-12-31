import type { HandoverPaper } from '@raylinea/contracts';
import type { HandoverLook } from '@raylinea/domain';
import {
  PAPER_LINE,
  PAPER_ROW_SPACE,
  type PagedTable,
  type PageRoom,
  paperLinesOf,
  paperPagesOf,
} from '../../utils/paper-pages';

type Table = HandoverPaper['tables'][number];
type Row = Table['rows'][number];
/** What some of the looks have; the others have the usual. A later release may send one that is not known here. */
type PerLook<Of> = Readonly<
  Partial<Record<HandoverLook, Of>> & Record<string & {}, Of | undefined>
>;
/** A table without its rows. */
export type TableHead = Omit<Table, 'rows'>;

/** The room under the title of a page, in px. */
const PAGE = 840;
/** The title of a table, with the space over it. */
const TITLE = 48;
/** What stands round the lines over the tables, and round the notes under them. */
const ROUND = 26;
/** The least height of a row that a person writes in, by hand. */
const HAND: PerLook<number> = { tests: 51, numbers: 33, signs: 55 };
const HAND_LINE = 33;

/** Long lists alone go over a page. */
const LONG = ['checks', 'tests', 'numbers'] as const satisfies readonly HandoverLook[];

/** About so many letters stand on one line, over the page and in the columns of each kind of table. */
const WIDE = 104;
const LETTERS: PerLook<readonly number[]> = {
  ...{ facts: [30, 74], checks: [24, 80], steps: [4, 100], points: [104] },
  ...{ numbers: [15, 18, 15, 18, 15, 18], signs: [28, 28, 24, 20] },
};
const lettersOf = ({ look }: Pick<Table, 'look'>, columns: number): readonly number[] => {
  const own = LETTERS[look];
  return own?.length === columns
    ? own
    : Array.from({ length: columns }, () => Math.floor(WIDE / columns));
};

const linesOf = (texts: readonly string[], letters: readonly number[]): number =>
  Math.max(...texts.map((text, at) => paperLinesOf(text, letters[at] ?? WIDE)));

const heightOf = (row: Row, table: TableHead): number => {
  const says = linesOf(
    row.map((cell) => cell.says),
    lettersOf(table, row.length),
  );
  const isByHand = row.some(({ write }) => write !== null);
  const least = isByHand ? (HAND[table.look] ?? HAND_LINE) : 0;
  return Math.max(least, says * PAPER_LINE + PAPER_ROW_SPACE);
};

const headOf = ({ note, heads, look }: TableHead): number =>
  TITLE +
  (note === null ? 0 : paperLinesOf(note, WIDE) * PAPER_LINE) +
  (heads.length === 0
    ? 0
    : linesOf(heads, lettersOf({ look }, heads.length)) * PAPER_LINE + PAPER_ROW_SPACE);

const heightOfLines = (lines: readonly string[]): number =>
  lines.length === 0
    ? 0
    : ROUND + PAPER_LINE * lines.reduce((sum, line) => sum + paperLinesOf(line, WIDE), 0);

/** The cells of a row, each with its column. */
export const inColumns = <Cell>(cells: readonly Cell[]): readonly { nth: number; cell: Cell }[] =>
  cells.map((cell, at) => ({ nth: at + 1, cell }));

/** The tables page by page: a table that goes on over the page stands under its title again. */
export function handoverPagesOf({
  lacks,
  tables,
  notes,
}: Pick<HandoverPaper, 'lacks' | 'tables' | 'notes'>): readonly (readonly PagedTable<
  TableHead,
  Row
>[])[] {
  const room: PageRoom<TableHead, Row> = {
    ...{
      page: PAGE,
      start: heightOfLines(lacks),
      end: heightOfLines(notes.length === 0 ? [] : [notes.join(' ')]),
    },
    ...{ headOf, heightOf, isWhole: ({ look }) => !LONG.some((long) => long === look) },
  };
  return paperPagesOf(
    tables.map(({ rows, ...of }) => ({ of, rows })),
    room,
  );
}
