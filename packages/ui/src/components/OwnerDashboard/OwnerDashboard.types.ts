import type { OwnerDashboard, TranslatedText } from '@raylinea/contracts';
import type {
  ForecastStage,
  LeadStage,
  LostReason,
  NeedsYouKind,
  Read,
  WinRate,
} from '@raylinea/domain';
import type { FocusAfter } from '../../primitives/FocusAfter';
import type { NumberFieldWords } from '../NumberField/NumberField.types';

/**
 * The owner dashboard's words, built in `packages/i18n` (`ownerDashboardWords`).
 * Every figure arrives already formatted; a word beside a value is one message with it.
 */
export interface OwnerDashboardWords {
  readonly needsYouNow: TranslatedText;
  readonly position: (at: number, of: number) => TranslatedText;
  /** Each attention item's headline, its count in it where it has one. */
  readonly needTitle: (kind: NeedsYouKind, count: number) => TranslatedText;
  readonly unassignedLine: (hours: number) => TranslatedText;
  /** The one-tap offer for waiting leads (plan gap 17): its act, its reason, the way to pick instead. */
  readonly assignTo: (name: string) => TranslatedText;
  readonly pickSomeone: TranslatedText;
  readonly fewestOpen: (name: string, count: number) => TranslatedText;
  readonly assignFailed: TranslatedText;
  readonly lateLine: (amount: string, days: number) => TranslatedText;
  readonly blockedLine: (name: string, days: number) => TranslatedText;
  readonly waitingLine: (name: string | null, stage: LeadStage, days: number) => TranslatedText;
  /** The oldest shared proposal nobody has opened: whose it is, and for how many days. */
  readonly unopenedLine: (name: string | null, days: number) => TranslatedText;
  readonly myTasksLine: TranslatedText;
  /** The act each item opens: Assign, Open, Review, Open My Day. */
  readonly needAct: (kind: NeedsYouKind) => TranslatedText;
  readonly nextNeed: TranslatedText;
  readonly allClearTitle: TranslatedText;
  readonly allClearBody: TranslatedText;
  readonly cashTitle: TranslatedText;
  readonly soFarThisMonth: TranslatedText;
  readonly vsLastMonth: (amount: string) => TranslatedText;
  readonly toCollect: TranslatedText;
  readonly late: (count: number) => TranslatedText;
  readonly wonSoFar: TranslatedText;
  readonly wonDeals: (count: number) => TranslatedText;
  /** A share already formatted as a number (`format.number`), with its percent sign in place. */
  // biome-ignore lint/plugin/copy-prop-type: a figure — it fills a ring's centre and another sentence, never stands as words
  readonly percent: (value: string) => string;
  readonly ofTarget: (share: string, target: string) => TranslatedText;
  readonly noTarget: TranslatedText;
  readonly setTarget: TranslatedText;
  readonly editTarget: TranslatedText;
  readonly targetLabel: TranslatedText;
  readonly saveTarget: TranslatedText;
  readonly clearTarget: TranslatedText;
  readonly cancel: TranslatedText;
  readonly targetFailed: TranslatedText;
  /** The device's refusals of a typed target, said on the field before anything is sent. */
  readonly targetNotPositive: TranslatedText;
  readonly targetTooLarge: TranslatedText;
  /** An amount finer than the currency's minor unit: at most `digits` places. */
  readonly targetTooFine: (digits: number) => TranslatedText;
  /** The inline target field's own words (`numberFieldWords`). */
  readonly numberField: NumberFieldWords;
  readonly forecastTitle: TranslatedText;
  readonly forecastGap: TranslatedText;
  readonly forecastNote: TranslatedText;
  /** How many open proposals stand behind the figure — "expected from 5 open proposals". */
  readonly forecastFrom: (count: number) => TranslatedText;
  /** A stage's name; one a newer server learned reads as sent. */
  readonly forecastStage: (stage: ForecastStage | (string & {})) => TranslatedText;
  /** A stage's line: its count, what it is worth and the likelihood — "3 · ₹18,28,575 × 30%". */
  readonly forecastStageLine: (count: number, total: string, likelihood: string) => TranslatedText;
  /** The split bar's spoken name. */
  readonly forecastBarName: TranslatedText;
  /** "Expected, not promised. It is never added to Won.". */
  readonly forecastHonest: TranslatedText;
  readonly pipelineTitle: TranslatedText;
  readonly openLeads: (count: number) => TranslatedText;
  readonly stage: (stage: LeadStage) => TranslatedText;
  readonly valuesGap: TranslatedText;
  readonly medianWon: (amount: string, of: number) => TranslatedText;
  readonly winLossTitle: TranslatedText;
  readonly windowDays: (days: number) => TranslatedText;
  readonly winRate: (rate: string) => TranslatedText;
  /** Beside the ring, which holds the figure: what the figure is, never the figure again. */
  readonly winRateName: TranslatedText;
  readonly winRateMeaning: TranslatedText;
  readonly tooFew: (won: number, lost: number) => TranslatedText;
  readonly wonLost: (won: number, lost: number) => TranslatedText;
  readonly lostReason: (reason: LostReason) => TranslatedText;
  readonly noLosses: TranslatedText;
  readonly export: TranslatedText;
  readonly teamScope: TranslatedText;
  readonly loading: TranslatedText;
  readonly failedTitle: TranslatedText;
  readonly failedMessage: TranslatedText;
  readonly retry: TranslatedText;
}

/** Which record an attention item opens. */
export type NeedOpen =
  | { readonly kind: 'unassigned' }
  /** Give the waiting leads to the suggested member, in one tap. */
  | { readonly kind: 'assign_waiting' }
  | { readonly kind: 'payments_late'; readonly projectId: string }
  | { readonly kind: 'blocked_on_us'; readonly projectId: string }
  | { readonly kind: 'waiting_longest'; readonly leadId: string }
  | { readonly kind: 'proposals_unopened'; readonly proposalId: string }
  | { readonly kind: 'my_overdue_tasks' };

/**
 * The owner dashboard: the hero is what needs you now — one item
 * at a time with its act, the rest one tap on — then cash (collected so far, to collect, late),
 * won so far against the inline target, the forecast's honest gap until proposals price the
 * pipeline, the pipeline by stage, and win/loss on closed deals. Read-only, save the target.
 */
export interface OwnerDashboardProps {
  readonly read: Exclude<Read<OwnerDashboard>, { readonly kind: 'empty' }>;
  readonly words: OwnerDashboardWords;
  readonly needsYou: readonly NeedsYouKind[];
  readonly winRate: WinRate | null;
  readonly onNeed: (open: NeedOpen) => void;
  readonly onSetTarget: (amount: string | null) => void;
  readonly targetSaving: boolean;
  readonly targetFailed: boolean;
  /** The one-tap assign is out, or did not land. */
  readonly assigning: boolean;
  readonly assignFailed: boolean;
  /**
   * Opens the proposals list at a forecast stage. Absent, a stage's row is plain
   * words: nothing is offered that opens nothing.
   */
  readonly onForecastStage?: (stage: string) => void;
  readonly onExport: () => void;
  readonly focusAfter: FocusAfter;
}
