/** A time that a law gives, in the days it counts in. */
export interface LegalTime {
  readonly count: number;
  readonly unit: 'days' | 'workdays' | 'months';
}

/** The clocks for somebody who asks about their data. `null`: no law of a time is known. */
export interface RequestTimes {
  /** Until the company says that it got the question. */
  readonly confirm: LegalTime | null;
  readonly answer: LegalTime | null;
  /** How much longer it may take when the person is told so in time. */
  readonly more: LegalTime | null;
}

/** `pack.privacy`: what the company owes the people whose data it keeps. */
export interface PrivacyPack {
  readonly requests: RequestTimes;
  /** A region with a law of its own. */
  readonly requestsByRegion: Readonly<Record<string, RequestTimes>>;
  /** Months after the last word with somebody who did not buy. */
  readonly leadKeep: {
    /** What the company starts with. */
    readonly usual: number | null;
    /** The longest that the law takes; `null` where it names no number. */
    readonly most: number | null;
  };
  /** What a new person has to be told about their data. */
  readonly notice: {
    readonly isNeeded: boolean;
    /** The first day of that duty. */
    readonly since: string | null;
    /** The time for somebody whose data came from others. */
    readonly within: LegalTime | null;
  };
}

const NO_TIMES: RequestTimes = { confirm: null, answer: null, more: null };

/** Nothing is known of a law: no clock runs, and the company sets its own times. */
export const NO_PRIVACY: PrivacyPack = {
  requests: NO_TIMES,
  requestsByRegion: {},
  leadKeep: { usual: null, most: null },
  notice: { isNeeded: false, since: null, within: null },
};
