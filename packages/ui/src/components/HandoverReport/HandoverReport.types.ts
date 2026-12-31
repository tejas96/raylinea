/**
 * HandoverReport — the shared prop contract.
 *
 * PRINT SURFACE — the web draws and prints it; a phone never produces the artefact. There is deliberately no
 * `HandoverReport.native.tsx`: a sheet is a page of paper, which has no React Native equivalent. The phone app shows
 * the studio, and this paper in it, in its web view. This file stays platform-neutral because both tsconfig projects
 * compile it.
 */
import type { HandoverPaper, TranslatedText } from '@raylinea/contracts';

/** What the paper says of itself, resolved by the caller (`handoverPaperWords`). Its tables have words of their own. */
export interface HandoverReportWords {
  readonly titleOf: (what: HandoverPaper['what']) => TranslatedText;
  readonly issued: (paper: Pick<HandoverPaper, 'design' | 'issue'>) => TranslatedText;
  /** Who made it, and the day. */
  readonly madeOn: (by: string, day: string) => TranslatedText;
  /** `Made with {mark}`, the mark's place a `FIGURE_SLOT`. */
  readonly madeWith: TranslatedText;
}

export interface HandoverReportProps {
  paper: HandoverPaper;
  words: HandoverReportWords;
}
