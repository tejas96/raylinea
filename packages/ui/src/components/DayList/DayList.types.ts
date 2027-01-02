import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { Pager } from '../Pagination/Pagination.types';

/** What one line says. All of it are facts as a person reads them. */
export interface DayListLine {
  /** The day it belongs under: lines of one day stand next to each other. */
  readonly day: string;
  readonly time: string;
  readonly what: string;
  /** What it happened to. */
  readonly record: string;
  readonly who: string;
}

/** **What happened, day by day**, the newest first. It sorts and groups nothing: the read comes in order. */
export interface DayListProps<Row> {
  /** The list's spoken name. */
  readonly label: TranslatedText;
  readonly rows: Read<readonly Row[]>;
  readonly keyOf: (row: Row) => string;
  readonly lineOf: (row: Row) => DayListLine;
  readonly onOpen: (row: Row) => void;
  readonly pager?: Pager;
  /** In place of the lines when there are none. */
  readonly empty: ReactNode;
}
