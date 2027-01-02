type Cell = string | number | boolean | Date | null | undefined | object;

const PLAIN_NUMBER = /^[+-]?\d[\d\s.,]*$/;
/** A cell that a spreadsheet would run as a formula. */
const RUNS = /^[=+\-@\t\r]/;

function textOf(cell: Cell): string {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) return cell.toISOString();
  return typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
}

function written(cell: Cell): string {
  const text = textOf(cell);
  const safe = RUNS.test(text) && !PLAIN_NUMBER.test(text) ? `'${text}` : text;
  return /["\n\r,;]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** A CSV file that every spreadsheet opens in the right letters, and in which no cell is a formula. */
export function csvOf(rows: Iterable<readonly Cell[]>): string {
  const lines: string[] = [];
  for (const row of rows) lines.push(row.map(written).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
