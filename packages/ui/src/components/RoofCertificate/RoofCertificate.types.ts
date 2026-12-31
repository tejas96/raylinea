/**
 * RoofCertificate — the shared prop contract.
 *
 * PRINT SURFACE — the web draws and prints it; a phone never produces the artefact. There is deliberately no
 * `RoofCertificate.native.tsx`: a sheet is a page of paper, which has no React Native equivalent. The phone app
 * shows the studio, and this certificate in it, in its web view. This file stays platform-neutral because both
 * tsconfig projects compile it.
 */
import type { RoofPaper, TranslatedText } from '@raylinea/contracts';

/** The certificate's words, resolved by the caller (`roofPaperWords`). */
export interface RoofCertificateWords {
  readonly titleOf: (house: RoofPaper['house']) => TranslatedText;
  readonly houseOf: (house: RoofPaper['house']) => TranslatedText;
  readonly house: TranslatedText;
  readonly issued: (paper: Pick<RoofPaper, 'design' | 'issue'>) => TranslatedText;
  /** Who made it, and the day. */
  readonly madeOn: (by: string, day: string) => TranslatedText;
  /** `Made with {mark}`, the mark's place a `FIGURE_SLOT`. */
  readonly madeWith: TranslatedText;
  /** Over what the engineer writes. */
  readonly words: TranslatedText;
  readonly name: TranslatedText;
  readonly qualification: TranslatedText;
  readonly licence: TranslatedText;
  readonly day: TranslatedText;
  readonly stamp: TranslatedText;
}

export interface RoofCertificateProps {
  paper: RoofPaper;
  words: RoofCertificateWords;
}
