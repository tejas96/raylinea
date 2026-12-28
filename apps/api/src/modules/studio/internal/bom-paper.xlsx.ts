import type { BomPaperContent } from '@raylinea/contracts';
import { type FormatPack, formatDate, formatWithUnit, PAPER_LANGUAGE } from '@raylinea/domain';
import type { BomPaperWords, PaperSum } from '@raylinea/i18n';
import ExcelJS, { type Worksheet } from 'exceljs';
import { pictureSizeOf } from './picture-size';

/**
 * A paper as an Excel, for a person who works on with it: one flat table, so a filter and a sum work, its
 * head frozen under the company and the project. A number is a number. Everything else is a text cell, so a
 * name that begins with "=" or "+" is never run as a formula.
 */

type PaperRow = BomPaperContent['groups'][number]['rows'][number];
type Money = NonNullable<BomPaperContent['money']>;
type Cell = string | number | null;

export interface PaperLogo {
  readonly contentType: 'image/png' | 'image/jpeg';
  readonly bytes: Uint8Array;
}

interface Column {
  readonly head: string;
  readonly width: number;
  readonly of: (row: PaperRow, group: string) => Cell;
  /** How its numbers are shown; without one, as they are. */
  readonly format?: string;
  /** Its numbers may be in another unit than the order's, and then say theirs. */
  readonly inOwnUnit?: true;
  /** The part of a sum that stands in it. */
  readonly sum?: 'amount' | 'tax' | 'total';
}

/** In letters of the sheet's own face. */
const WIDTH = { group: 32, name: 38, spec: 38, word: 18, count: 11, unit: 18, note: 30, money: 15 };
/** The company, the project, who made it and what it says, then the head of the table. */
const HEAD_ROW = 5;
/** In dots, of which 96 are 72 points: it stands inside the company's row. */
const LOGO_BOX = { width: 160, height: 44 };
const COMPANY_ROW_POINTS = 36;
const COMPANY_FONT_POINTS = 14;
const PAPER_SIZE = { a4: 9, a3: 8 } as const;
const HEAD_FILL = 'FFEDF1F5';
const NOT_SIGNED_INK = 'FFB42318';
/** In the row of who made it: whether an engineer signed it. */
const SIGN_COLUMN = 3;

/** A typed unit inside a number's format: a quote or a backslash would end the text it stands in. */
const inFormat = (said: string) => said.replaceAll(/["\\]/g, '');
const amountOf = (text: string | null | undefined): number | null =>
  text == null ? null : Number(text);

/** The columns of a paper: what its reader needs, and the money where it has any. */
function columnsOf(
  { reader, money }: BomPaperContent,
  words: BomPaperWords,
  formats: FormatPack,
): readonly Column[] {
  const count = { width: WIDTH.count, inOwnUnit: true } as const;
  const office = reader === 'office';
  return [
    { head: words.group, width: WIDTH.group, of: (_, group) => group },
    { head: words.item, width: WIDTH.name, of: ({ name }) => name },
    { head: words.spec, width: WIDTH.spec, of: ({ spec }) => spec },
    ...(reader === 'crew'
      ? []
      : [{ head: words.make, width: WIDTH.word, of: ({ make }: PaperRow) => make }]),
    ...(office
      ? [
          { head: words.qty, ...count, of: ({ qty }: PaperRow) => qty },
          { head: words.wastage, ...count, of: ({ wastage }: PaperRow) => wastage },
        ]
      : []),
    { head: words.order, width: WIDTH.count, of: ({ order }) => order },
    { head: words.unit, width: WIDTH.unit, of: ({ unit }) => unit },
    ...(office || reader === 'crew'
      ? [
          {
            head: words.changed,
            width: WIDTH.note,
            of: ({ labels }: PaperRow) => labels.join('. ') || null,
          },
        ]
      : []),
    ...(office ? [{ head: words.note, width: WIDTH.note, of: ({ note }: PaperRow) => note }] : []),
    ...(money === null ? [] : moneyColumnsOf(money, office, words, formats)),
  ];
}

function moneyColumnsOf(
  { currencyCode, taxName }: Money,
  office: boolean,
  words: BomPaperWords,
  { minorUnitDigits }: FormatPack,
): readonly Column[] {
  const plain = `#,##0${minorUnitDigits === 0 ? '' : `.${'0'.repeat(minorUnitDigits)}`}`;
  const orFree = `${plain};-${plain};"${inFormat(words.money.free)}"`;
  const width = WIDTH.money;
  const { rate, amount, total } = words.money;
  const head = (said: typeof rate) => words.inCurrency(said, currencyCode);
  return [
    {
      ...{ head: head(rate), width, format: orFree },
      of: ({ money }) => (money === null ? null : (amountOf(money.rate) ?? words.missing)),
    },
    {
      ...{ head: words.ratePer, width: WIDTH.count },
      of: ({ money, unit }) => (money === null ? null : (money.per ?? unit)),
    },
    {
      ...{ head: head(amount), width, format: plain, sum: 'amount' },
      of: ({ money }) => amountOf(money?.cost?.amount),
    },
    {
      ...{ head: words.money.taxOf(taxName, '%'), width: WIDTH.count },
      of: ({ money }) =>
        money === null
          ? null
          : (amountOf(money.taxPct) ?? (money.cost === null ? null : words.missing)),
    },
    {
      ...{ head: head(words.money.asPrinted(taxName)), width, format: plain, sum: 'tax' },
      of: ({ money }) => amountOf(money?.cost?.tax),
    },
    {
      ...{ head: head(total), width, format: plain, sum: 'total' },
      of: ({ money }) => amountOf(money?.cost?.total),
    },
    ...(office
      ? [
          {
            ...{ head: words.supplier, width: WIDTH.word },
            of: ({ money }: PaperRow) => money?.supplier ?? null,
          },
        ]
      : []),
  ];
}

/** The logo at its own shape, inside the first row. */
function putLogo(sheet: Worksheet, { bytes, contentType }: PaperLogo): boolean {
  const size = pictureSizeOf(bytes, contentType);
  if (size === null || size.width === 0 || size.height === 0) return false;
  const scale = Math.min(LOGO_BOX.width / size.width, LOGO_BOX.height / size.height);
  const id = sheet.workbook.addImage({
    // The library's own type for bytes is a name for `ArrayBuffer`.
    buffer: new Uint8Array(bytes).buffer as ExcelJS.Buffer,
    extension: contentType === 'image/png' ? 'png' : 'jpeg',
  });
  sheet.addImage(id, {
    tl: { col: 0, row: 0 },
    ext: { width: size.width * scale, height: size.height * scale },
    editAs: 'oneCell',
  });
  return true;
}

/** Whose paper it is, of what, and what it is worth: four rows, so the table stands high on a small screen. */
function putHeading(
  sheet: Worksheet,
  paper: BomPaperContent,
  logo: PaperLogo | null,
  words: BomPaperWords,
  formats: FormatPack,
): void {
  const { name, address } = paper.company;
  // The row before its picture: the library opens the row a picture stands in, and would write below it.
  const company = sheet.addRow([null, null, address]);
  const pictured = logo !== null && putLogo(sheet, logo);
  company.height = COMPANY_ROW_POINTS;
  company.alignment = { vertical: 'middle' };
  const named = company.getCell(pictured ? 2 : 1);
  named.value = name;
  named.font = { bold: true, size: COMPANY_FONT_POINTS };
  const kw = formatWithUnit(formats, paper.kw, 'kW');
  const title = sheet.addRow([words.title(paper), words.projectOf(paper.project, kw), paper.site]);
  title.font = { bold: true };
  const dayOf = (day: string) => formatDate(formats, day, PAPER_LANGUAGE);
  const signs = words.signed(paper, dayOf);
  const made = sheet.addRow([
    words.issued(paper),
    words.madeOn(paper.madeBy, dayOf(paper.day)),
    signs.map(({ text }) => text).join('\n'),
  ]);
  const signed = made.getCell(SIGN_COLUMN);
  signed.font = signs.every(({ counts }) => counts)
    ? { bold: true }
    : { bold: true, color: { argb: NOT_SIGNED_INK } };
  if (signs.length > 1) made.alignment = { vertical: 'top', wrapText: true };
  sheet.addRow([words.basis(paper.money !== null)]);
}

/** The table: its head, then each line with the name of its group, under one filter. */
function putTable(sheet: Worksheet, { groups }: BomPaperContent, columns: readonly Column[]): void {
  const head = sheet.addRow(columns.map((column) => column.head));
  head.font = { bold: true };
  head.alignment = { vertical: 'middle', wrapText: true };
  head.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEAD_FILL } };
  });
  for (const { name, rows } of groups) {
    for (const line of rows) {
      const row = sheet.addRow(columns.map((column) => column.of(line, name)));
      row.alignment = { vertical: 'top', wrapText: true };
      const ownUnit = line.countedIn && `General" ${inFormat(line.countedIn)}"`;
      columns.forEach(({ format, inOwnUnit }, at) => {
        const shown = inOwnUnit ? ownUnit : format;
        if (shown) row.getCell(at + 1).numFmt = shown;
      });
    }
  }
  sheet.autoFilter = {
    from: { row: HEAD_ROW, column: 1 },
    to: { row: sheet.rowCount, column: columns.length },
  };
}

/** What each group costs, then the whole, each figure under the column it is of. */
function putSums(
  sheet: Worksheet,
  { groups, money }: BomPaperContent,
  columns: readonly Column[],
  words: BomPaperWords,
): void {
  if (money === null) return;
  const each = groups.flatMap(({ name, sum }): readonly PaperSum[] =>
    sum === null ? [] : [words.sumOf(words.money.asPrinted(name), sum)],
  );
  sheet.addRow([]);
  for (const sum of [...each, ...words.sums(money)]) {
    const row = sheet.addRow([sum.name, sum.lacks]);
    row.font = { bold: true };
    columns.forEach(({ sum: part, format }, at) => {
      if (part === undefined) return;
      const cell = row.getCell(at + 1);
      cell.value = amountOf(sum[part]);
      if (format !== undefined) cell.numFmt = format;
    });
  }
}

function putList(sheet: Worksheet, head: string, lines: readonly (readonly Cell[])[]): void {
  if (lines.length === 0) return;
  sheet.addRow([]);
  sheet.addRow([head]).font = { bold: true };
  for (const line of lines) sheet.addRow([...line]);
}

export async function bomPaperWorkbook(
  paper: BomPaperContent,
  logo: PaperLogo | null,
  words: BomPaperWords,
  formats: FormatPack,
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = paper.company.name;
  const columns = columnsOf(paper, words, formats);
  const sheet = workbook.addWorksheet(words.title(paper), {
    views: [{ state: 'frozen', ySplit: HEAD_ROW }],
    pageSetup: {
      paperSize: PAPER_SIZE[paper.size] as ExcelJS.PaperSize,
      ...{ orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
      printTitlesRow: `${HEAD_ROW}:${HEAD_ROW}`,
    },
  });
  sheet.columns = columns.map(({ width }) => ({ width }));
  putHeading(sheet, paper, logo, words, formats);

  putTable(sheet, paper, columns);
  putSums(sheet, paper, columns, words);
  putList(
    sheet,
    words.notDrawn,
    paper.notDrawn.map(({ name, amount }) => [null, name, amount]),
  );
  putList(
    sheet,
    words.asks,
    paper.asks.map((ask) => [ask]),
  );
  putList(
    sheet,
    words.notes,
    paper.notes.map((note) => [note]),
  );
  sheet.addRow([]);
  sheet.addRow([words.madeWith]);
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
