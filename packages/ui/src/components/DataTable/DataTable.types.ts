import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { MenuItem } from '../Menu/Menu.types';
import type { Pager, PaginationWords } from '../Pagination/Pagination.types';
import type { ReadFrameWords } from '../ReadFrame/ReadFrame.types';

/** `up` is A to Z, the smallest or the oldest first. */
export type SortWay = 'up' | 'down';

interface DataTableHead<Key extends string> {
  readonly key: Key;
  readonly head: TranslatedText;
  /** The way a first press sorts it: a name `up`, a sum or a day `down`. Without it, it does not sort. */
  readonly sorts?: SortWay;
}

/** The record's name, which is the row's link. It stays as the other columns slide under it. */
export interface DataTableName<Row, Key extends string = string> extends DataTableHead<Key> {
  readonly of: (row: Row) => string;
  readonly href: (row: Row) => string;
  /** A mark before the name: a face, a kind's tile. */
  readonly mark?: (row: Row) => ReactNode;
}

export interface DataTableColumn<Row, Key extends string = string> extends DataTableHead<Key> {
  /** One line. What does not fit is cut, and a tip says the whole. */
  readonly cell: (row: Row) => ReactNode;
  /** A figure: it stands at the end, so its units line up from row to row. */
  readonly figure?: boolean;
  readonly width?: 'narrow' | 'middle' | 'wide';
}

export interface DataTableSort<Key extends string = string> {
  readonly key: Key;
  readonly way: SortWay;
}

export interface DataTableWords extends ReadFrameWords, PaginationWords {
  /** A row's three dots, by the record's name. */
  readonly acts: (name: string) => TranslatedText;
}

/** **A list of records, a column to a fact.** What it sorts, filters and pages is the caller's read. */
export interface DataTableProps<Row, Key extends string = string> {
  /** The table's spoken name. */
  readonly label: TranslatedText;
  readonly rows: Read<readonly Row[]>;
  readonly keyOf: (row: Row) => string;
  readonly name: DataTableName<Row, Key>;
  readonly columns: readonly DataTableColumn<Row, Key>[];
  readonly onOpen: (row: Row) => void;
  readonly sorting?: {
    readonly by: DataTableSort<Key> | null;
    readonly onSort: (sort: DataTableSort<Key>) => void;
  };
  readonly acts?: (row: Row) => MenuItem[];
  /** The table also asks for a page itself, when the last page's last row is gone. */
  readonly pager?: Pager;
  /** In place of the rows when there are none: an `EmptyState`. */
  readonly empty: ReactNode;
  readonly words: DataTableWords;
}
