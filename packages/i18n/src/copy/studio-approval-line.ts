import type { TranslatedText } from '@raylinea/contracts';
import type { DesignSignKind } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';

type T = Translator['t'];

/** What the first screen says of the signs, in one line. */
const LINE = {
  coming: /*i18n*/ { id: 'Checking the signs' },
  both: /*i18n*/ { id: 'Signed for version {version}, steel and electric.' },
  bothApart: /*i18n*/ { id: 'Signed, steel and electric.' },
  one: /*i18n*/ {
    id: '{sign, select, steel {Steel is signed for version {version}.} other {Electric is signed for version {version}.}}',
  },
  old: /*i18n*/ {
    id: 'Signed for version {version}. The design changed since: {count, plural, one {# change.} other {# changes.}}',
  },
  oldOne: /*i18n*/ {
    id: '{sign, select, steel {The steel sign is for version {version}.} other {The electric sign is for version {version}.}} The design changed since: {count, plural, one {# change.} other {# changes.}}',
  },
  returned: /*i18n*/ { id: 'Sent back by {name}: “{note}”' },
  none: /*i18n*/ { id: 'Not signed yet.' },
  other: /*i18n*/ {
    id: '{sign, select, steel {Steel is signed. Electric is not signed yet.} other {Electric is signed. Steel is not signed yet.}}',
  },
  propose: /*i18n*/ { id: 'You can send a proposal now.' },
  things: /*i18n*/ { id: '{count, plural, one {# thing to check.} other {# things to check.}}' },
} as const;

/** The words of that line. */
export const approvalLineWords = (t: T) => ({
  coming: t(LINE.coming),
  signed: (signs: readonly DesignSignKind[], version: number | null) => {
    const [first = 'steel', second] = signs;
    if (second === undefined) return t(LINE.one, { sign: first, version: version ?? '–' });
    return version === null ? t(LINE.bothApart) : t(LINE.both, { version });
  },
  /** `sign`: only this one is old. */
  old: (sign: DesignSignKind | null, version: number, count: number) =>
    sign === null ? t(LINE.old, { version, count }) : t(LINE.oldOne, { sign, version, count }),
  returned: (name: string, note: string) => t(LINE.returned, { name, note }),
  /**
   * `signed`: the other one is given; `left`: what the reader has still to check; `maySend`: a proposal
   * waits for no sign.
   */
  unsigned: (
    signed: DesignSignKind | null,
    left: number | null,
    maySend: boolean,
  ): TranslatedText => {
    const said = signed === null ? t(LINE.none) : t(LINE.other, { sign: signed });
    if (left !== null && left > 0) {
      return assembled(`${said} ${t(LINE.things, { count: left })}`);
    }
    return maySend ? assembled(`${said} ${t(LINE.propose)}`) : said;
  },
});
