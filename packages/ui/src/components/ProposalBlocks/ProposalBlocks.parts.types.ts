import type { TranslatedText } from '@raylinea/contracts';
import type {
  ComponentCategory,
  ComponentLine,
  CustomerLossName,
  PrintedLosses,
  ProjectChainStage,
  ShadeSource,
  ShadeTaken,
  SunDayEnd,
  SunDayMonth,
} from '@raylinea/domain';
import type { QRCodeProps } from '../QRCode/QRCode.types';

/**
 * The blocks' own words, built in `packages/i18n` (`proposalBlockWords`) for one voice: the person
 * building (`app`) or the customer (`paper`, `link`). A figure arrives as the text the server sent,
 * so a sentence never joins a number to a word itself.
 */

export interface ProposalPriceWords {
  /** `Your investment`, or `{customer} pays you` to the person building. */
  readonly overline: TranslatedText;
  readonly aboveZero: TranslatedText;
  /** `Includes GST {amount}` — the tax's name is the market pack's. */
  readonly includesTax: (amount: string) => TranslatedText;
  /** The line a company registered for no tax prints in its place. */
  readonly noTax: TranslatedText;
  readonly discount: (amount: string) => TranslatedText;
  readonly perKw: (amount: string) => TranslatedText;
  /** The incentive tile's name, and the net cost's. */
  readonly incentive: TranslatedText;
  readonly netCost: TranslatedText;
  readonly margin: (amount: string, percent: string) => TranslatedText;
  readonly loss: (amount: string, percent: string) => TranslatedText;
  readonly onlyYou: TranslatedText;
  /**
   * The basis line the document carries, verbatim — printed in the reading flow
   * for the customer. Absent where the document carries none.
   */
  readonly basis?: TranslatedText;
}

export interface ProposalGenerationWords {
  readonly overline: TranslatedText;
  /** The annual figure's unit — `kWh a year`. */
  readonly perYear: TranslatedText;
  /**
   * The energy source label, with its place where the caller adds one. Absent where no
   * source fed the figures — a person typed them, and their tier says so.
   */
  readonly source?: TranslatedText;
  /** The chart's spoken name — `Generation by month, highest in {month}`. */
  readonly chart: (peakMonth: string) => TranslatedText;
  /** The line under the bars — `About {units} units a month. …`. */
  readonly average: (units: string) => TranslatedText;
}

/** Where the sun's energy goes (`proposalLossesWords`). */
export interface ProposalLossesWords {
  readonly title: TranslatedText;
  /** The first line — `Sun on 40 panels`, or `With no losses`. */
  readonly start: (losses: Pick<PrintedLosses, 'sunOnPanels'>) => TranslatedText;
  readonly loss: (name: CustomerLossName) => TranslatedText;
  /** The last line — `You get`. */
  readonly get: TranslatedText;
  /** Under the list: the weather it was worked out on, and that it is an estimate. */
  readonly note: (losses: Pick<PrintedLosses, 'years'>) => TranslatedText;
}

export interface ProposalSavingsWords {
  readonly overline: TranslatedText;
  /** The hero figure's unit — `a month`. */
  readonly perMonth: TranslatedText;
  readonly billToday: TranslatedText;
  readonly billWithSolar: TranslatedText;
  /** The curve's spoken name — `Savings pass the net cost after {years} years`. */
  readonly chart: (years: string) => TranslatedText;
  /** Its name where the savings never reach the net cost within the horizon. */
  readonly chartNoPayback: TranslatedText;
  /** The dashed line's label — `Net cost {amount}`. */
  readonly netCost: (amount: string) => TranslatedText;
  readonly firstYear: TranslatedText;
  readonly lastYear: (years: number) => TranslatedText;
  /** `{years} years`, over `to pay for itself`. */
  readonly paybackValue: (years: string) => TranslatedText;
  readonly paybackLabel: TranslatedText;
  /** The horizon's whole saving, as the market compacts it, over `saved in {years} years`. */
  readonly lifetimeLabel: (years: number) => TranslatedText;
  readonly yearlyLabel: TranslatedText;
  /** The projection's word and its assumptions, as the caller states them. */
  readonly projection: TranslatedText;
}

export interface ProposalEmiWords {
  /** Under the instalment — `a month for {years} years`. */
  readonly monthlyLabel: (months: number) => TranslatedText;
  readonly savingLabel: TranslatedText;
  /** The projection's word and its assumptions, and that it is no offer. */
  readonly projection: TranslatedText;
}

export interface ProposalSplitWords {
  readonly overline: TranslatedText;
  readonly under: (percent: string) => TranslatedText;
  readonly over: (percent: string) => TranslatedText;
  /** The bar's spoken name. */
  readonly chart: TranslatedText;
  /** When a part falls due, said to the customer — `On signing`. */
  readonly due: (stage: ProjectChainStage) => TranslatedText;
}

/** What the small pictures of the house show. */
export interface ProposalHouseWords {
  readonly top: TranslatedText;
  readonly close: TranslatedText;
}

/** Beside the code on paper that opens the house in 3D (`house3dScanWords`). */
export interface ProposalScanWords {
  readonly title: TranslatedText;
  /** What to do with it. */
  readonly line: TranslatedText;
  /** In the place of `line` on a draft, whose code comes with the version it becomes; absent on a version. */
  readonly draft?: TranslatedText;
  /** What the code itself says (`qrCodeWords`). */
  readonly code: Pick<QRCodeProps, 'label' | 'errorTitle' | 'errorMessage'>;
}

/** The page and the card of the sun on the customer's roof (`houseSunWords`). */
export interface ProposalSunWords {
  readonly title: TranslatedText;
  readonly percent: (percent: number) => TranslatedText;
  /** After the large figure: `of the year's sun reaches your panels.` */
  readonly reaches: TranslatedText;
  /** The dark and the bright end of the colours. */
  readonly keyFrom: (percent: number) => TranslatedText;
  readonly keyTo: TranslatedText;
  readonly takes: TranslatedText;
  readonly taken: (taken: ShadeTaken) => TranslatedText;
  readonly leastPanel: TranslatedText;
  readonly from: TranslatedText;
  readonly sources: (from: readonly ShadeSource[]) => TranslatedText;
  readonly day: (end: SunDayEnd, month: SunDayMonth) => TranslatedText;
  readonly hour: (clock: number) => TranslatedText;
  /** `Shade on 17 panels`, or `No shade`. */
  readonly shaded: (count: number) => TranslatedText;
  /** The letter of the north. */
  readonly north: TranslatedText;
  readonly colours: TranslatedText;
  /** What it was worked out on, and whether the houses near it are in it. */
  readonly how: (scanned: boolean) => TranslatedText;
  /** `link`: shows and hides the hours. */
  readonly see: TranslatedText;
  readonly hide: TranslatedText;
}

export interface ProposalPartsWords {
  /** A category's name — `Solar panels`. */
  readonly kind: (category: ComponentCategory) => TranslatedText;
  /** How many, in words — `6 panels`, `1 unit`. */
  readonly count: (category: ComponentCategory, count: number) => TranslatedText;
  /** What prints for a line — its specification and warranty; `null` where it holds neither. */
  // biome-ignore lint/plugin/copy-prop-type: a line's own facts joined — its figures with their units, the company's words for the rest
  readonly detail: (line: ComponentLine) => string | null;
  /** A certification scheme's name, as the market pack words it — `DCR`. */
  // biome-ignore lint/plugin/copy-prop-type: a scheme's name, as the market pack words it
  readonly scheme: (scheme: string) => string;
  /** Between two brands of one kind the customer gets one of — `or`. */
  readonly or: TranslatedText;
  /** Between two the customer gets both of: the design holds them. */
  readonly and: TranslatedText;
  /** Before what comes along with the system — `Also for you`. */
  readonly also: TranslatedText;
  /** `app`: an empty kind's line — `Pick a brand`. */
  readonly pick: TranslatedText;
  /** `paper`: an empty kind's line while the draft is previewed. */
  readonly notPicked: TranslatedText;
  /** What a press on a kind's tile does, spoken — `Pick {kind}`. */
  readonly pickKind: (kind: TranslatedText) => TranslatedText;
}

export interface ProposalTimelineWords {
  /** How long a step takes — `3 days`. */
  readonly days: (days: number) => TranslatedText;
}

export interface ProposalTrackRecordWords {
  readonly installedKw: TranslatedText;
  readonly customers: TranslatedText;
  readonly cities: TranslatedText;
}

export interface ProposalCompanyWords {
  readonly proposalOverline: TranslatedText;
  /** A draft's place for the number. */
  readonly draft: TranslatedText;
  /** How the customer takes the system — owns it, or pays for its power. */
  readonly type: TranslatedText;
}

export interface ProposalTermsWords {
  /** The words a logo block reads while the company has no logo — `RichTextView`'s own slot. */
  readonly logoLabel: TranslatedText;
}

export interface ProposalBankWords {
  /** The account number's lead-in — `A/c`. */
  readonly account: (accountNumber: string) => TranslatedText;
  /** `Saved · not printed`. */
  readonly notPrinted: TranslatedText;
}
