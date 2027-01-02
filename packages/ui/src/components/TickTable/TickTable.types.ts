import type { TranslatedText } from '@raylinea/contracts';

export interface TickColumn {
  readonly key: string;
  readonly label: TranslatedText;
  /** Why none of its boxes can be ticked now: it is off as a whole. */
  readonly offReason?: TranslatedText;
}

export interface TickRow {
  readonly key: string;
  readonly label: TranslatedText;
  /** The columns that are ticked. */
  readonly on: readonly string[];
}

/** **The same few yes or no for each of several things**: which notice comes by which way. */
export interface TickTableProps {
  readonly label: TranslatedText;
  readonly columns: readonly TickColumn[];
  readonly rows: readonly TickRow[];
  readonly onTick: (row: string, column: string) => void;
}
