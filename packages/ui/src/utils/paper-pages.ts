/** How the tables of a printed report go over its pages. A page that is still a little too full is scaled by `PaperSheet`. */

/** Rows under one title. */
export interface PagedTable<Of, Row> {
  readonly of: Of;
  readonly rows: readonly Row[];
}

/** What stands on a page, in px. */
export interface PageRoom<Of, Row> {
  readonly page: number;
  /** What stands over the first table takes of the first page. */
  readonly start?: number;
  /** What stands under the last table takes of the last page. */
  readonly end: number;
  /** A title, with all that stands between it and its first row. */
  readonly headOf: (of: Of) => number;
  readonly heightOf: (row: Row, of: Of) => number;
  /** One that is read in one look: it goes over the page only where a whole page has no room for it. */
  readonly isWhole?: (of: Of) => boolean;
}

/** A line of a table, and the space round a row. */
export const PAPER_LINE = 17;
export const PAPER_ROW_SPACE = 9;
/** No title stands at the foot of a page with fewer rows than this under it. */
const ROWS_UNDER_TITLE = 2;

/** The lines that a text takes in a column of about so many letters. */
export const paperLinesOf = (text: string | null, letters: number): number =>
  Math.max(1, Math.ceil((text ?? '').length / letters));

type Tables<Of, Row> = readonly PagedTable<Of, Row>[];

const heightOfAll = <Of, Row>(
  { of, rows }: PagedTable<Of, Row>,
  { headOf, heightOf }: PageRoom<Of, Row>,
): number => headOf(of) + rows.reduce((sum, row) => sum + heightOf(row, of), 0);

/** How many of these rows stand in what is left of a page. */
function fitting<Of, Row>(
  { of, rows }: PagedTable<Of, Row>,
  { headOf, heightOf }: PageRoom<Of, Row>,
  room: number,
): number {
  let left = room - headOf(of);
  const over = rows.findIndex((row) => {
    left -= heightOf(row, of);
    return left < 0;
  });
  return over === -1 ? rows.length : over;
}

/** Whether these rows have to wait for the next page, with so many of them fitting on this one. */
function isForNextPage<Of, Row>(
  table: PagedTable<Of, Row>,
  count: number,
  room: PageRoom<Of, Row>,
): boolean {
  if (count >= table.rows.length) return false;
  if (count < Math.min(ROWS_UNDER_TITLE, table.rows.length)) return true;
  return room.isWhole?.(table.of) === true && heightOfAll(table, room) <= room.page;
}

/**
 * The tables page by page, in their order. One that does not fit goes on over the page, under its title again; the
 * last page keeps room for what stands under them all, with a table over it.
 */
export function paperPagesOf<Of, Row>(
  tables: Tables<Of, Row>,
  room: PageRoom<Of, Row>,
): readonly Tables<Of, Row>[] {
  const pages: PagedTable<Of, Row>[][] = [[]];
  let left = room.page - (room.start ?? 0);
  for (const { of, rows } of tables) {
    let rest = rows;
    while (rest.length > 0) {
      const table = { of, rows: rest };
      const count = fitting(table, room, left);
      const page = pages.at(-1) ?? [];
      if (page.length > 0 && isForNextPage(table, count, room)) {
        pages.push([]);
        left = room.page;
        continue;
      }
      const shown = { of, rows: rest.slice(0, Math.max(1, count)) };
      page.push(shown);
      left -= heightOfAll(shown, room);
      rest = rest.slice(shown.rows.length);
    }
  }
  const last = pages.at(-1) ?? [];
  return left >= room.end ? pages : [...pages.slice(0, -1), ...endWithRoom(last, room)];
}

/** The last page as two, so that the second has room for what stands under the tables. */
function endWithRoom<Of, Row>(
  page: Tables<Of, Row>,
  room: PageRoom<Of, Row>,
): readonly Tables<Of, Row>[] {
  const [end, over] = [page.at(-1), page.slice(0, -1)];
  if (end === undefined) return [page];
  if (over.length > 0 && room.page - heightOfAll(end, room) >= room.end) return [over, [end]];
  const { of, rows } = end;
  const at = -ROWS_UNDER_TITLE;
  return [[...over, { of, rows: rows.slice(0, at) }], [{ of, rows: rows.slice(at) }]];
}
