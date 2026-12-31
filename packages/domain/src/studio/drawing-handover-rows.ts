import type { Fact } from './drawing-tables';
import type { HandoverCell, HandoverTable } from './handover-paper';

/** How a table of a paper after the build is made. */

export const saysCell = (says: string): HandoverCell => ({ says, write: null });
export const writeCell = (says = ''): HandoverCell => ({ says, write: 'words' });
export const tickCell = (): HandoverCell => ({ says: '', write: 'tick' });

type Told = Partial<Pick<HandoverTable, 'note' | 'heads'>>;
const tableOf = (
  look: HandoverTable['look'],
  title: string,
  rows: HandoverTable['rows'],
  { note = null, heads = [] }: Told = {},
): HandoverTable => ({ look, title, note, heads, rows });

/** Names, each with what it is; `null`: a person writes that by hand. */
export const factsTable = (
  title: string,
  facts: readonly (readonly [name: string, says: string | null])[],
): HandoverTable =>
  tableOf(
    'facts',
    title,
    facts.map(([name, says]) => [saysCell(name), says === null ? writeCell() : saysCell(says)]),
  );

/** Names with room to write beside each. */
export const askedTable = (title: string, names: readonly string[]): HandoverTable =>
  factsTable(
    title,
    names.map((name) => [name, null]),
  );

export const stepsTable = (title: string, steps: readonly string[]): HandoverTable =>
  tableOf(
    'steps',
    title,
    steps.map((step, at) => [saysCell(`${at + 1}`), saysCell(step)]),
  );

export const pointsTable = (title: string, points: readonly string[]): HandoverTable =>
  tableOf(
    'points',
    title,
    points.map((point) => [saysCell(point)]),
  );

export const checksTable = (title: string, checks: readonly Fact[]): HandoverTable =>
  tableOf(
    'checks',
    title,
    checks.map((check) => check.map(saysCell)),
  );

interface Column<Row> {
  readonly head: string;
  readonly cellOf: (row: Row) => HandoverCell;
}

/** A row has a cell under each head, and no other. */
export const testsTable = <Row>(
  title: string,
  rows: readonly Row[],
  { note, columns }: { readonly note: string | null; readonly columns: readonly Column<Row>[] },
): HandoverTable =>
  tableOf(
    'tests',
    title,
    rows.map((row) => columns.map(({ cellOf }) => cellOf(row))),
    { note, heads: columns.map(({ head }) => head) },
  );

/** Who signs, each with room for a name, a sign and a day. */
export const signsTable = (
  title: string,
  heads: readonly string[],
  who: readonly string[],
): HandoverTable =>
  tableOf(
    'signs',
    title,
    who.map((name) => [saysCell(name), ...heads.slice(1).map(() => writeCell())]),
    { heads },
  );

/** So many numbers stand beside each other. */
const ACROSS = 3;
/** A longer list is the maker's own: nobody writes it by hand. */
const BY_HAND_MAX = 300;

/** A box for the number of each thing; past what a person writes by hand, `behind` says where the list goes. */
export function numbersTable(
  title: string,
  names: readonly string[],
  { note, behind }: { readonly note: string; readonly behind: (many: number) => string },
): HandoverTable {
  if (names.length > BY_HAND_MAX) return pointsTable(title, [behind(names.length)]);
  const rows: HandoverCell[][] = [];
  for (let at = 0; at < names.length; at += ACROSS) {
    const own = names.slice(at, at + ACROSS).flatMap((name) => [saysCell(name), writeCell()]);
    while (own.length < 2 * ACROSS) own.push(saysCell(''));
    rows.push(own);
  }
  return tableOf('numbers', title, rows, { note });
}
