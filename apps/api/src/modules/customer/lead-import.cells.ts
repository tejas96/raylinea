import {
  type Cell,
  type ImportCellKind,
  type ImportColumn,
  type ImportFailure,
  type ImportWarning,
  type MarketPack,
  type OwnField,
  plainName,
  readCell,
  TO_NOTES,
  TO_NOWHERE,
} from '@raylinea/domain';
import type { ListGround } from './lead-import.words';

export interface RowReason {
  readonly reason: string;
  readonly column?: string;
  readonly value?: string;
}

/** What every row of one sheet is read with. */
export interface RowGround {
  readonly pack: MarketPack;
  readonly headings: readonly string[];
  readonly targets: readonly string[];
  readonly columns: ReadonlyMap<string, ImportColumn>;
  /** Field to word to what it stands for; `null` is a word that means nothing here. */
  readonly meanings: Readonly<Record<string, Readonly<Record<string, string | null>>>>;
  readonly dialCode: string;
  readonly today: string;
  readonly lists: ListGround;
  readonly ownFields: readonly OwnField[];
}

type Values = Map<string, string | number>;
const UNREAD: Readonly<Partial<Record<ImportCellKind, ImportFailure>>> = {
  phone: 'badPhone',
  email: 'badEmail',
};

/** Reads the cells by their columns. What cannot be read is not lost: it goes into the notes. */
function valuesOf(ground: RowGround, cells: readonly Cell[]) {
  const values: Values = new Map();
  const how = { ...ground, pack: ground.pack.formats };
  const reasons: RowReason[] = [];
  const notes: string[] = [];
  const keep = (at: number, cell: Cell) => notes.push(`${ground.headings[at] ?? ''}: ${cell}`);
  for (const [at, target] of ground.targets.entries()) {
    const cell = cells[at] ?? null;
    if (cell === null || target === TO_NOWHERE) continue;
    const column = ground.columns.get(target);
    if (target === TO_NOTES || column === undefined) {
      keep(at, cell);
      continue;
    }
    const read = readCell(column, cell, how);
    if (read === null) continue;
    if (read.isRead) {
      values.set(target, read.value);
      continue;
    }
    reasons.push({
      reason: UNREAD[column.kind] ?? 'badValue',
      column: target,
      value: String(cell),
    });
    keep(at, cell);
  }
  return { values, reasons, notes };
}

/** The heading over a field, as the sheet has it. */
export const headingOf = ({ targets, headings }: RowGround, key: string) =>
  headings[targets.indexOf(key)] ?? key;

const WARNING_OF: Readonly<Record<string, ImportWarning>> = {
  stage: 'unknownStage',
  owner: 'unknownOwner',
  partner: 'unknownPartner',
};

/** One row, asked field by field. */
export function cellsOf(ground: RowGround, cells: readonly Cell[]) {
  const { values, reasons, notes } = valuesOf(ground, cells);
  /** A word of a list as what it stands for. One that means nothing is told, and kept in the notes. */
  const list = (key: string): string | null => {
    const word = values.get(key);
    if (word === undefined) return null;
    const means = ground.meanings[key]?.[plainName(String(word))] ?? null;
    if (means !== null) return means;
    reasons.push({ reason: WARNING_OF[key] ?? 'unknownValue', column: key, value: String(word) });
    notes.push(`${headingOf(ground, key)}: ${word}`);
    return null;
  };
  const text = (key: string) => (values.has(key) ? String(values.get(key)) : null);
  const number = (key: string) => {
    const value = values.get(key);
    return typeof value === 'number' ? value : null;
  };
  const minor = (key: string) => {
    const value = number(key);
    return value === null ? null : Math.round(value * 10 ** ground.pack.formats.minorUnitDigits);
  };
  return { values, reasons, notes, list, text, number, minor };
}
export type RowCells = ReturnType<typeof cellsOf>;
