import type { PackLabel } from '../format/languages';

/** How long the law wants a kind of record kept. */
export interface KeepTime {
  readonly record: string;
  readonly name: PackLabel;
  readonly months: number;
  /** A customer's record that no paper of these needs is not kept by this line. */
  readonly law: string;
}

/** The days in which a customer may step back from a contract made at home or from afar. */
export interface WithdrawalRule {
  readonly days: number;
  readonly counts: 'days' | 'businessDays';
  /** Regions with a longer time of their own, by code. */
  readonly byRegion: Readonly<Record<string, number>>;
  readonly law: string;
}

/** What the number of a tax paper may look like. */
export interface PaperNumberRule {
  readonly maxLength: number;
  /** RegExp source of the whole number. */
  readonly pattern: string;
}

/** The time the law asks to keep what proves a tax paper, and from which day it counts. */
export interface LogTime {
  readonly months: number;
  /** `event`: from the line itself. Else from the end of its year, and `delayMonths` after that. */
  readonly from: 'event' | 'calendarYear' | 'moneyYear';
  readonly delayMonths: number;
  /** The same in words, as a part of a sentence: "ten years". */
  readonly said: PackLabel;
  readonly law: string;
}

/** `pack.company`: the rules of the market for the company itself. The month its money year opens is in `pack.tax`. */
export interface CompanyPack {
  /** Whether a company may choose another money year than the usual one. */
  readonly mayChooseMoneyYear: boolean;
  readonly keepTimes: readonly KeepTime[];
  /** `null` where no law gives such days. */
  readonly withdrawal: WithdrawalRule | null;
  readonly invoiceNumber: PaperNumberRule | null;
  /** The letters that papers begin with here, by kind of number. One that is not named has the usual ones. */
  readonly numberLetters: Readonly<Record<string, string>>;
  /** How long the log of money and papers has to stay, whatever a company chooses. */
  readonly logTime: LogTime;
}

/** What a pack from before this rule is read with: the longest that any market of ours asks for. */
const NO_LOG_TIME: LogTime = {
  months: 120,
  from: 'event',
  delayMonths: 0,
  said: { en: '10 years' },
  law: '',
};

export const NO_COMPANY_RULES: CompanyPack = {
  mayChooseMoneyYear: false,
  keepTimes: [],
  withdrawal: null,
  invoiceNumber: null,
  numberLetters: {},
  logTime: NO_LOG_TIME,
};
