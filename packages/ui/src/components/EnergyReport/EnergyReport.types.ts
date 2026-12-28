/**
 * EnergyReport — the shared prop contract.
 *
 * PRINT SURFACE — the web draws and prints it; a phone never produces the artefact. There is deliberately no
 * `EnergyReport.native.tsx`: one sheet is one page of paper, which has no React Native equivalent. The phone app
 * shows the studio, and this report in it, in its web view. This file stays platform-neutral because both tsconfig
 * projects compile it.
 */
import type { EnergyPaper, TranslatedText } from '@raylinea/contracts';
import type { ProposalSunWords } from '../ProposalBlocks/ProposalBlocks.parts.types';

/** How the report prints a figure of its market inside its words. */
export interface EnergyReportSay {
  readonly number: (value: number) => string;
  readonly percent: (value: number, digits: number) => string;
}

/** One figure behind the year: its value large, its name, and how it is meant. */
export interface EnergyReportNumber {
  readonly value: string;
  readonly name: TranslatedText;
  readonly why: TranslatedText;
}

/** The report's words, resolved by the caller (`energyPaperWords`). */
export interface EnergyReportWords {
  readonly title: TranslatedText;
  /** The name of the page of the year; that of the shade is `sun.title`. */
  readonly power: TranslatedText;
  readonly pageName: (title: TranslatedText, page: number, count: number) => TranslatedText;
  readonly issued: (paper: Pick<EnergyPaper, 'design' | 'issue'>) => TranslatedText;
  readonly made: (name: string, day: string) => TranslatedText;
  /** `Made with {mark}`, the mark's place a `FIGURE_SLOT`. */
  readonly madeWith: TranslatedText;
  readonly sun: ProposalSunWords;
  /** Google's credit, where its map lies under the roof. */
  readonly imagery: TranslatedText;
  readonly first: TranslatedText;
  readonly eachKw: (figure: string) => TranslatedText;
  readonly size: (size: string, panels: number) => TranslatedText;
  readonly inverter: (size: string) => TranslatedText;
  readonly roofs: (size: string) => TranslatedText;
  readonly months: TranslatedText;
  readonly goes: TranslatedText;
  /** The first line of the losses: the sun on so many panels, or what they give with no losses. */
  readonly start: (fromSun: boolean, panels: number) => TranslatedText;
  readonly loss: (name: string) => TranslatedText;
  readonly get: TranslatedText;
  /** What stands behind the year. */
  readonly numbers: (
    paper: Pick<EnergyPaper, 'year' | 'sun' | 'loadPercent' | 'last'>,
    say: EnergyReportSay,
  ) => readonly EnergyReportNumber[];
  /** What is only a usual value or not known, and what the whole is. */
  readonly notes: (
    paper: Pick<EnergyPaper, 'year' | 'usual' | 'guessed' | 'limitUnknown'>,
  ) => readonly TranslatedText[];
}

export interface EnergyReportProps {
  paper: EnergyPaper;
  words: EnergyReportWords;
}
