import type { HandoverPaperKind } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { bomPaperWords } from './bom-paper';
import { madeWithLine } from './made-with';

/** The names of the papers that go with a plant once it is built, on the paper and on a screen. */
const TITLE: Readonly<Record<HandoverPaperKind, MessageRef>> = {
  manual: /*i18n*/ { id: 'O&M manual' },
  tests: /*i18n*/ { id: 'Test report' },
  completion: /*i18n*/ { id: 'Work completion report' },
};

const OTHER = /*i18n*/ { id: 'Paper of the plant' };
const isKnown = (what: string): what is HandoverPaperKind => Object.hasOwn(TITLE, what);

export function handoverPaperWords(t: Translator['t']) {
  const { issued, madeOn } = bomPaperWords(t);
  return {
    /** A kept paper may be one that this release does not know: it has the name that all of them have. */
    titleOf: (what: string) => t(isKnown(what) ? TITLE[what] : OTHER),
    ...{ issued, madeOn, madeWith: madeWithLine(t) },
  };
}
