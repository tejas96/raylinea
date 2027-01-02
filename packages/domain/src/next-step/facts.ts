import type { Outcome, TalkResult } from '../leads';

/**
 * What is known of one deal, from the first call to the service after years. Each part of the product
 * adds one property (`quote`, `proposal`, `project` …) and fills it in the api (`DealSources`). A part
 * that has nothing for a deal leaves its property out.
 */
export interface DealFacts {
  readonly lead: LeadFacts;
}

/** Days are the company's, `YYYY-MM-DD`; times `HH:MM` on its clock. */
export interface LeadFacts {
  readonly outcome: Outcome;
  readonly arrivedOn: string;
  readonly closedOn: string | null;
  readonly hasOwner: boolean;
  readonly hasPhone: boolean;
  readonly hasEmail: boolean;
  /** They said stop to every way by which they could be reached. */
  readonly wantsSilence: boolean;
  /** The first time the customer was reached, or only tried. */
  readonly triedOn: string | null;
  readonly reachedOn: string | null;
  readonly lastTalkOn: string | null;
  readonly lastResult: TalkResult | null;
  /** Calls since the customer was last reached. */
  readonly triesInRow: number;
  readonly followUp: DueMoment | null;
  readonly visit: (DueMoment & { readonly isDone: boolean }) | null;
  readonly hasUse: boolean;
  /** The day the bill was asked for, while it has not come. */
  readonly billAskedOn: string | null;
  readonly hasAddress: boolean;
}

export interface DueMoment {
  readonly dueOn: string | null;
  readonly dueTime: string | null;
}

/** The moment at which one looks, on the company's clock. */
export interface LookedAt {
  readonly today: string;
  readonly time: string;
}
