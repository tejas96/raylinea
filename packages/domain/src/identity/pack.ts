import type { PackLabel } from '../format/languages';
import type { CheckRule } from './check-digits';

/** A number that an office gave, and how one tells a right one from a typing mistake. */
export interface OfficialNumber {
  /** Permanent, with the market's code in front: `IN_PAN`. Its value is stored under it. */
  readonly type: string;
  /** What the office calls it. Printed as it is, in every language. */
  readonly name: PackLabel;
  /** RegExp source, tried on the value in capitals and without the marks in `ignores`. */
  readonly pattern: string;
  /** The pattern in words, with an example. */
  readonly format: PackLabel;
  /** Characters a person may write in it that mean nothing. */
  readonly ignores: string;
  readonly check: CheckRule;
  /** RegExp source of the values given out so far. One outside it is asked about, never refused. */
  readonly usual: string | null;
  /** How it is stored: `##-#######`. `null` stores it in capitals without the ignored marks. */
  readonly shape: string | null;
  /** Stored as it was typed: its marks differ by region and say something. */
  readonly keepsMarks: boolean;
  /** RegExp source of a value that belongs to one person: shown by its last four signs. */
  readonly secretWhen: string | null;
}

/** What of a personal paper's number may be stored. */
export const KEPT_NUMBERS = ['whole', 'hidden', 'lastFour', 'none'] as const;
export type KeptNumber = (typeof KEPT_NUMBERS)[number];

/** What of its picture. `masked`: with the number made unreadable for good. */
export const KEPT_COPIES = ['yes', 'masked', 'none'] as const;
export type KeptCopy = (typeof KEPT_COPIES)[number];

/** A paper of a home customer. One that no work needs is not offered by itself. */
export interface PersonalPaper {
  readonly type: string;
  readonly name: PackLabel;
  readonly isUsual: boolean;
  readonly keptNumber: KeptNumber;
  readonly keptCopy: KeptCopy;
  readonly pattern: string | null;
  readonly check: CheckRule;
}

/** `pack.identity`: the numbers of a company besides its tax registrations, and a customer's papers. */
export interface IdentityPack {
  readonly companyNumbers: readonly OfficialNumber[];
  readonly personalPapers: readonly PersonalPaper[];
}

export const NO_IDENTITY: IdentityPack = { companyNumbers: [], personalPapers: [] };
