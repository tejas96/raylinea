import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { listOf } from './list-of';

type T = Translator['t'];

/** How the Structure step names its rows inside a line: "Row 3", "Rows 3 and 6", or a count of them. */

export const SAID_ROWS = {
  named: /*i18n*/ { id: '{count, plural, one {Row {rows}} other {Rows {rows}}}' },
  counted: /*i18n*/ { id: '{count, plural, one {# row} other {# rows}}' },
  at: /*i18n*/ { id: '{rows}: {line}' },
} as const;

/** Past this many rows a line counts them instead of naming each. */
export const ROWS_NAMED_MOST = 4;

/** Row numbers joined as the reader lists them: "3, 5 and 8". */
export const rowNumbersOf = (t: T, rows: readonly number[]): TranslatedText =>
  listOf(
    t,
    rows.map((n) => assembled(String(n))),
  );

/** Row numbers as one phrase: "Row 3", "Rows 3 and 6", or past four "12 rows". */
export function saidRowsOf(t: T, rows: readonly number[]): TranslatedText {
  if (rows.length > ROWS_NAMED_MOST) return t(SAID_ROWS.counted, { count: rows.length });
  return t(SAID_ROWS.named, { count: rows.length, rows: rowNumbersOf(t, rows) });
}
