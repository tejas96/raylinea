/**
 * DesignBasis — the shared prop contract.
 *
 * PRINT SURFACE — the web draws and prints it; a phone never produces the artefact. There is deliberately no
 * `DesignBasis.native.tsx`: a sheet is a page of paper, which has no React Native equivalent. The phone app shows the
 * studio, and this report in it, in its web view. This file stays platform-neutral because both tsconfig projects
 * compile it.
 */
import type { BasisPaper, TranslatedText } from '@raylinea/contracts';
import type { SignLine } from '@raylinea/domain';

/** The report's words, resolved by the caller (`basisPaperWords`). */
export interface DesignBasisWords {
  readonly title: TranslatedText;
  /** The heads of its table. */
  readonly name: TranslatedText;
  readonly says: TranslatedText;
  readonly from: TranslatedText;
  readonly signs: TranslatedText;
  readonly issued: (paper: Pick<BasisPaper, 'design' | 'issue'>) => TranslatedText;
  /** Who made it, and the day. */
  readonly madeOn: (by: string, day: string) => TranslatedText;
  /** `Made with {mark}`, the mark's place a `FIGURE_SLOT`. */
  readonly madeWith: TranslatedText;
  /** One line for each sign, then the faults of the wiring; `dayOf`: as the day of a sign is printed. */
  readonly signLines: (
    paper: Pick<BasisPaper, 'signs' | 'issue' | 'wiringFaults'>,
    dayOf: (day: string) => string,
  ) => readonly SignLine[];
}

export interface DesignBasisProps {
  paper: BasisPaper;
  words: DesignBasisWords;
}
