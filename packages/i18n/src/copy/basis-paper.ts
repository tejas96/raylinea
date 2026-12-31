import type { BasisPaper } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { bomPaperWords } from './bom-paper';
import { madeWithLine } from './made-with';
import { type PaperSignLine, paperSignLines } from './paper-signs';
import { plainWords } from './studio-approval-form';

/** The design basis report as a paper: its frame, the heads of its table, and its signs. */
const PAPER = {
  title: /*i18n*/ { id: 'Design basis report' },
  name: /*i18n*/ { id: 'What' },
  says: /*i18n*/ { id: 'Value' },
  from: /*i18n*/ { id: 'Source' },
  signs: /*i18n*/ { id: 'Signs' },
} as const;

export function basisPaperWords(t: Translator['t']) {
  const { issued, madeOn } = bomPaperWords(t);
  return {
    ...plainWords(t, PAPER),
    ...{ issued, madeOn, madeWith: madeWithLine(t) },
    /** Who signed the version that the report is of, and the faults of its wiring as the device counted them. */
    signLines: (
      { signs, issue, wiringFaults }: Pick<BasisPaper, 'signs' | 'issue' | 'wiringFaults'>,
      dayOf: (day: string) => string,
    ): readonly PaperSignLine[] =>
      paperSignLines(t, signs, { version: issue.version, dayOf, faults: wiringFaults ?? null }),
  };
}
