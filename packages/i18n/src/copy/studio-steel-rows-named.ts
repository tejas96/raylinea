import type { TranslatedText } from '@raylinea/contracts';
import type { RoofName } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { listOf } from './list-of';
import { roofNameWord } from './studio-roof-kinds';

type T = Translator['t'];

/** How the Structure step names its rows and roofs inside a line: "Row 3", "Rows 3 and 6", or a count of them. */

export const SAID_ROWS = {
  named: /*i18n*/ { id: '{count, plural, one {Row {rows}} other {Rows {rows}}}' },
  /** `many`, not `count`: a row of an imported file has the same English, and another word in Marathi. */
  counted: /*i18n*/ { id: '{many, plural, one {# row} other {# rows}}' },
  at: /*i18n*/ { id: '{rows}: {line}' },
} as const;

const ROOFS = /*i18n*/ { id: '{count, plural, one {# roof} other {# roofs}}' };

/** Past this many rows or roofs a line counts them instead of naming each. */
export const ROWS_NAMED_MOST = 4;

/** Roofs as one phrase: "Roof 1 and Roof 3", or past four "12 roofs". */
export const saidRoofsOf = (t: T, roofs: readonly RoofName[]): TranslatedText =>
  roofs.length > ROWS_NAMED_MOST
    ? t(ROOFS, { count: roofs.length })
    : listOf(
        t,
        roofs.map((roof) => roofNameWord(t, roof)),
      );

/** Row numbers joined as the reader lists them: "3, 5 and 8". */
export const rowNumbersOf = (t: T, rows: readonly number[]): TranslatedText =>
  listOf(
    t,
    rows.map((n) => assembled(String(n))),
  );

/** Row numbers as one phrase: "Row 3", "Rows 3 and 6", or past four "12 rows". */
export function saidRowsOf(t: T, rows: readonly number[]): TranslatedText {
  if (rows.length > ROWS_NAMED_MOST) return t(SAID_ROWS.counted, { many: rows.length });
  return t(SAID_ROWS.named, { count: rows.length, rows: rowNumbersOf(t, rows) });
}
