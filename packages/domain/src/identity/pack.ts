import type { PackLabel } from '../format/languages';
import type { CheckRule } from './check-digits';

/** Where the papers of a company print it. `invoice`: on invoices alone. */
export const PRINTED_ON = ['head', 'foot', 'invoice', 'none'] as const;
export type PrintedOn = (typeof PRINTED_ON)[number];

/** In `NumberTell.what`: the signs are the office code of a region. Else it is the type of another number. */
export const TELLS_REGION = 'region';

/** A part of a number that is a fact of its own: the first two signs of a GSTIN are a state. */
export interface NumberTell {
  readonly what: string;
  /** Places in the stored value, the first of them 0, and `to` not among them. */
  readonly from: number;
  readonly to: number;
}

/** A sign that says what kind of holder a number has. */
export interface NumberHolders {
  readonly at: number;
  readonly kinds: Readonly<Record<string, PackLabel>>;
}

/** A number that an office gave, and how one tells a right one from a typing mistake. */
export interface OfficialNumber {
  /** Permanent, with the market's code in front: `IN_PAN`. Its value is stored under it. */
  readonly type: string;
  /** What the office calls it. Printed as it is, in every language, unless `isWord`. */
  readonly name: PackLabel;
  /** Its name is a word of ours, which a language translates (`market.<type>.name`): "Tax number". */
  readonly isWord: boolean;
  /** RegExp source, tried on the value in capitals and without the marks in `ignores`. */
  readonly pattern: string;
  /** The pattern in words, with an example. */
  readonly format: PackLabel;
  /** How many characters it has, where that is always the same: a slip is then said by its count. */
  readonly signs: number | null;
  /** Characters a person may write in it that mean nothing. */
  readonly ignores: string;
  readonly check: CheckRule;
  /** The sum is known from use alone: a value that fails it is asked about, and not refused. */
  readonly mayFailCheck: boolean;
  /** RegExp source of the values given out so far. One outside it is asked about, never refused. */
  readonly usual: string | null;
  /** How it is stored: `##-#######`. `null` stores it in capitals without the ignored marks. */
  readonly shape: string | null;
  /** Stored as it was typed: its marks differ by region and say something. */
  readonly keepsMarks: boolean;
  /** RegExp source of a value that belongs to one person: shown by its last four signs. */
  readonly secretWhen: string | null;
  /** Words and not a number, as the names of the managing directors. */
  readonly isText: boolean;
  readonly tells: readonly NumberTell[];
  readonly holders: NumberHolders | null;
  readonly printedOn: PrintedOn;
  /** The part of the address that is printed for it while it is empty. */
  readonly orPart: string | null;
  /** The type of the number beside which alone it is printed. */
  readonly printedWith: string | null;
}

/** What most numbers are like. A market writes down only what is different. */
export const PLAIN_NUMBER = {
  isWord: false,
  signs: null,
  ignores: '',
  check: 'none',
  mayFailCheck: false,
  usual: null,
  shape: null,
  keepsMarks: false,
  secretWhen: null,
  isText: false,
  tells: [],
  holders: null,
  printedOn: 'none',
  orPart: null,
  printedWith: null,
} as const satisfies Partial<OfficialNumber>;

/** A licence, a permit, an entry in a list of installers: a company can hold several of one kind. */
export interface RegistrationKind extends OfficialNumber {
  /** Each region gives its own, and a company has one for each where it works. */
  readonly isByRegion: boolean;
  /** Whether it ends on a day and has to be renewed. */
  readonly ends: boolean;
  /** Who gives it, where that is not the region alone: a network company. */
  readonly issuer: PackLabel | null;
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

/** What the market's help for solar looks at before it pays: names that have to be the same, an account of a kind. */
export interface IncentiveChecks {
  /** The papers (`personalPapers`) on which the name has to be the same. */
  readonly samePapers: readonly string[];
  /** Whether the money goes only into an account that is tied to the person's ID. */
  readonly asksAccountLink: boolean;
}
export const NO_INCENTIVE_CHECKS: IncentiveChecks = { samePapers: [], asksAccountLink: false };

/** `pack.identity`: the numbers of a company besides its tax registrations, and a customer's papers. */
export interface IdentityPack {
  readonly companyNumbers: readonly OfficialNumber[];
  readonly registrations: readonly RegistrationKind[];
  readonly personalPapers: readonly PersonalPaper[];
  readonly incentiveChecks: IncentiveChecks;
}

export const NO_IDENTITY: IdentityPack = {
  companyNumbers: [],
  registrations: [],
  personalPapers: [],
  incentiveChecks: NO_INCENTIVE_CHECKS,
};
