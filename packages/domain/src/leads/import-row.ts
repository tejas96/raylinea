import { asciiDigits } from '../format/digits';
import { figureDateOf } from '../format/figure-date';
import { readAmount, readFigure } from '../format/number';
import type { FormatPack } from '../format/pack';
import { internationalDigitsOf, phoneE164Of } from '../format/phone';
import type { ImportCellKind, ImportColumn } from './import-columns';

/** A cell as the file holds it: a day is `YYYY-MM-DD`, a number a number, all else text. */
export type Cell = string | number | null;

/** Why a file is no list, or `stopped`: a step that did not get through. */
export const IMPORT_PROBLEMS = ['unreadable', 'empty', 'tooLong', 'stopped'] as const;
export type ImportProblem = (typeof IMPORT_PROBLEMS)[number];

/** What happens to a row. What needs a look stands first. */
export const IMPORT_RESULTS = ['fail', 'skip', 'update', 'new'] as const;
export type ImportResult = (typeof IMPORT_RESULTS)[number];
/** The same, and those that ask something, whatever happens to them. */
export const IMPORT_ROW_PARTS = ['asks', ...IMPORT_RESULTS] as const;
export type ImportRowPart = (typeof IMPORT_ROW_PARTS)[number];

/** Why a row cannot be taken over. */
export const IMPORT_FAILURES = [
  'noName',
  'noContact',
  'badPhone',
  'badEmail',
  'twiceInFile',
] as const;
export type ImportFailure = (typeof IMPORT_FAILURES)[number];
/** What was left open in a row that is taken over all the same. */
export const IMPORT_WARNINGS = [
  'unknownStage',
  'unknownOwner',
  'unknownPartner',
  'unknownValue',
  'pastFollowUp',
  'badValue',
] as const;
export type ImportWarning = (typeof IMPORT_WARNINGS)[number];

/** What is done with somebody who is there already. */
export const IMPORT_CHOICES = ['skip', 'fill'] as const;
export type ImportChoice = (typeof IMPORT_CHOICES)[number];

export const IMPORT_ROWS_MAX = 20_000;
export const IMPORT_COLUMNS_MAX = 100;

export type ReadCell =
  | { readonly isRead: true; readonly value: string | number }
  | { readonly isRead: false };

interface Reading {
  readonly pack: FormatPack;
  /** The code that numbers without one belong to, `+91`. */
  readonly dialCode: string;
  readonly today: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const FOREIGN_DIGITS = { min: 7, max: 12 } as const;
const UNREAD: ReadCell = { isRead: false };
const read = (value: string | number | null): ReadCell =>
  value === null ? UNREAD : { isRead: true, value };

function phoneOf(raw: string, { pack, dialCode }: Reading): string | null {
  if (dialCode === pack.phone.dialCode || internationalDigitsOf(raw) !== null) {
    return phoneE164Of(pack, raw);
  }
  const digits = asciiDigits(raw).replace(/\D/g, '').replace(/^0+/, '');
  const fits = digits.length >= FOREIGN_DIGITS.min && digits.length <= FOREIGN_DIGITS.max;
  return fits ? `${dialCode}${digits}` : null;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
function dayOf(raw: string, { pack, today }: Reading): string | null {
  if (ISO_DAY.test(raw)) return raw.slice(0, 10);
  const found = figureDateOf(pack, raw, today);
  return found === null || found.kind === 'none' ? null : found.day;
}

/** Units and signs that people type behind a figure: "5 kW", "₹ 2,400". */
const figureOf = (raw: string) => raw.replaceAll(/[^\d.,'\s\p{Nd}-]/gu, '').trim();

const READERS: Readonly<
  Record<ImportCellKind, (cell: string | number, reading: Reading) => string | number | null>
> = {
  text: (cell) => String(cell),
  list: (cell) => String(cell),
  phone: (cell, reading) => phoneOf(String(cell), reading),
  email: (cell) => {
    const email = String(cell).trim().toLowerCase();
    return EMAIL.test(email) ? email : null;
  },
  number: (cell, { pack }) => (typeof cell === 'number' ? cell : readFigure(pack, figureOf(cell))),
  money: (cell, { pack }) => (typeof cell === 'number' ? cell : readAmount(pack, figureOf(cell))),
  date: (cell, reading) => dayOf(String(cell), reading),
};

/** One cell as the value its column stands for. An empty one is read as nothing. */
export function readCell(column: ImportColumn, cell: Cell, reading: Reading): ReadCell | null {
  if (cell === null || String(cell).trim() === '') return null;
  return read(READERS[column.kind](typeof cell === 'string' ? cell.trim() : cell, reading));
}
