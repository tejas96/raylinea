import { Readable } from 'node:stream';
import type { ImportProblem } from '@raylinea/contracts';
import { type Cell, IMPORT_COLUMNS_MAX, IMPORT_ROWS_MAX } from '@raylinea/domain';
import { type CellValue, Workbook, type Worksheet } from 'exceljs';

export interface Sheet {
  readonly headings: readonly string[];
  readonly rows: readonly { readonly rowNumber: number; readonly cells: readonly Cell[] }[];
}

const DAY = 'YYYY-MM-DD'.length;
const CELL_MAX = 2_000;
/** How a text begins that a spreadsheet program saved as "Unicode". */
const WIDE: Readonly<Record<string, string>> = {
  '\u00ff\u00fe': 'utf-16le',
  '\u00fe\u00ff': 'utf-16be',
};
const DELIMITERS = [',', ';', '\t'] as const;

/** The first sheet of a file, by what a person sees in it: days as days, a formula as its answer. */
export async function readSheet(bytes: Uint8Array, type: string): Promise<Sheet | ImportProblem> {
  const sheet = await sheetIn(bytes, type).catch(() => undefined);
  if (sheet === undefined) return 'unreadable';
  const rows: Sheet['rows'][number][] = [];
  let headings: readonly string[] | null = null;
  for (let rowNumber = 1; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const { values } = sheet.getRow(rowNumber);
    const cells = Array.isArray(values)
      ? Array.from(values.slice(1, IMPORT_COLUMNS_MAX + 1), cellOf)
      : [];
    if (cells.every((cell) => cell === null)) continue;
    if (headings === null) {
      headings = cells.map((cell) => String(cell ?? '').trim());
      continue;
    }
    rows.push({ rowNumber, cells });
    if (rows.length > IMPORT_ROWS_MAX) return 'tooLong';
  }
  if (headings === null || rows.length === 0) return 'empty';
  const width = Math.max(headings.length, ...rows.map(({ cells }) => cells.length));
  return { headings: Array.from({ length: width }, (_, at) => headings[at] ?? ''), rows };
}

async function sheetIn(bytes: Uint8Array, type: string): Promise<Worksheet | undefined> {
  const book = new Workbook();
  if (type !== 'text/csv') {
    const { buffer, byteOffset, byteLength } = bytes;
    await book.xlsx.load(buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer);
    return book.worksheets.find(({ rowCount }) => rowCount > 0) ?? book.worksheets[0];
  }
  const text = textOf(bytes);
  return book.csv.read(Readable.from([text]), {
    // As it stands: a phone number that starts with a zero is no number.
    map: (value: unknown) => value,
    parserOptions: { delimiter: delimiterOf(text), quote: '"', ignoreEmpty: false },
  });
}

/** Older spreadsheet programs still save their own letters and not UTF-8. */
function textOf(bytes: Uint8Array): string {
  const wide = WIDE[String.fromCharCode(...bytes.subarray(0, 2))];
  if (wide !== undefined) return new TextDecoder(wide).decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** The sign that parts the headings; a German file has a semicolon. */
function delimiterOf(text: string): string {
  const [line = ''] = text.split('\n', 1);
  const count = (sign: string) => line.split(sign).length;
  return [...DELIMITERS].sort((one, other) => count(other) - count(one))[0] ?? ',';
}

function cellOf(value: CellValue | undefined): Cell {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.toISOString().slice(0, DAY);
  if (typeof value !== 'object') return String(value).trim().slice(0, CELL_MAX) || null;
  if ('richText' in value) return cellOf(value.richText.map(({ text }) => text).join(''));
  if ('text' in value) return cellOf(value.text);
  if ('result' in value) return cellOf(value.result);
  return null;
}
