import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { Pager } from '../Pagination/Pagination.types';

/** Two facts that are read together: the first says it, the second says more about it. */
export interface DayListPair {
  readonly main: string;
  readonly more: string | null;
}

/** What one line says. All of it are facts as a person reads them. */
export interface DayListLine {
  /** The day it belongs under: lines of one day stand next to each other. */
  readonly day: string;
  readonly time: string;
  /** What happened, and what it happened to. */
  readonly what: DayListPair;
  readonly who: DayListPair;
  /** What sort of thing it was, and in which part of the product. */
  readonly kind: DayListPair;
  /** From where it was done. */
  readonly from: string;
}

/** The names over the columns. A narrow list has no columns, and leaves them out. */
export interface DayListHeads {
  readonly time: TranslatedText;
  readonly what: TranslatedText;
  readonly who: TranslatedText;
  readonly kind: TranslatedText;
  readonly from: TranslatedText;
}

/** **What happened, day by day.** It sorts and groups nothing: the read comes in order. */
export interface DayListProps<Row> {
  /** The list's spoken name. */
  readonly label: TranslatedText;
  readonly heads: DayListHeads;
  /** Which end comes first. The press on the time's name turns it round. */
  readonly order: {
    readonly isOldestFirst: boolean;
    /** What the press does now: "Oldest first". */
    readonly turn: TranslatedText;
    readonly onTurn: () => void;
  };
  readonly rows: Read<readonly Row[]>;
  readonly keyOf: (row: Row) => string;
  readonly lineOf: (row: Row) => DayListLine;
  readonly onOpen: (row: Row) => void;
  readonly pager?: Pager;
  /** In place of the lines when there are none. */
  readonly empty: ReactNode;
}
