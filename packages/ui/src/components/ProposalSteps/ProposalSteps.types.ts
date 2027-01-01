import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { FocusAfter } from '../../primitives/FocusAfter';
import type {
  BankStepView,
  ClientStepView,
  CompanyStepView,
  ComponentsStepView,
  FinancialsStepView,
  PaymentStepView,
  PerformanceStepView,
  SystemStepView,
  TimelineStepView,
  TrackRecordStepView,
} from './ProposalSteps.parts.types';
import type { FieldMarks, StepNotice } from './ProposalSteps.shared.types';
import type { ProposalStepWords } from './ProposalSteps.words.types';
import type { TermsStepView } from './TermsStep.types';

export type * from './ProposalSteps.parts.types';
export type * from './ProposalSteps.shared.types';
export type * from './TermsStep.types';

/**
 * The builder's eleven steps, drawn from one view per
 * step. A view is what the pair's `packages/data` hook assembles: the values the step shows, its
 * words, and one callback per commit. A field commits when it is left and says what its
 * commit came to; nothing here saves, computes a money figure or decides a rule.
 *
 * Money a person TYPES travels as the major-unit number in the field; every figure a person READS
 * is the server's own text, inside the proposal block the step shows.
 */

export type ProposalStepView =
  | CompanyStepView
  | TrackRecordStepView
  | SystemStepView
  | PerformanceStepView
  | FinancialsStepView
  | TimelineStepView
  | PaymentStepView
  | ComponentsStepView
  | TermsStepView
  | ClientStepView
  | BankStepView;

export interface ProposalStepProps {
  /** The desktop form: the stage beside the step shows the page, so the step draws no hero. */
  readonly wide: boolean;
  readonly words: ProposalStepWords;
  /** The step's view as its read stands: loading draws the loading bars, failed its retry. */
  readonly read: Read<ProposalStepView>;
  /** The lead moved to another person while the draft was open. */
  readonly moved?: StepNotice;
  /**
   * A save is out and the step's hero figures are about to move: the word that says so —
   * `Updating…`. The hero then reads as stale, never as current.
   */
  readonly updating?: TranslatedText;
  /** Where focus lands once *Try again* has gone: the step's title, which stays while it reloads. */
  readonly focusAfter: FocusAfter;
  /** The fields the checklist names on this step, once Generate was asked for. */
  readonly marks?: FieldMarks;
}
