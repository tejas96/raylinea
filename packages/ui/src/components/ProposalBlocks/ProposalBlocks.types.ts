import type { DrawnSun, ProvenanceTier, ShownHouse, TranslatedText } from '@raylinea/contracts';
import type {
  BankDetails,
  ComponentCategory,
  ComponentLine,
  FrozenGeneration,
  MinorUnits,
  PrintedLosses,
  ProposalCover,
  ProposalEmi,
  ProposalMoney,
  ProposalPhase,
  ProposalSavings,
  RichTextValue,
  SchedulePart,
  TrancheLine,
} from '@raylinea/domain';
import type {
  ProposalBankWords,
  ProposalCompanyWords,
  ProposalEmiWords,
  ProposalGenerationWords,
  ProposalHouseWords,
  ProposalLossesWords,
  ProposalPartsWords,
  ProposalPriceWords,
  ProposalSavingsWords,
  ProposalScanWords,
  ProposalSplitWords,
  ProposalSunWords,
  ProposalTermsWords,
  ProposalTimelineWords,
  ProposalTrackRecordWords,
} from './ProposalBlocks.parts.types';

/**
 * The blocks a proposal is made of, drawn once and read three ways (one renderer). `app`
 * is the builder's step, spoken to the person building; `paper` is the document's A4 page and
 * `link` the customer's page, both spoken to the customer. Paper is light in every scheme.
 *
 * A block takes the server's own answer — the money block, the projections, the field set's lines
 * — as `packages/domain` types it, so a screen's hook passes it straight
 * through and no block formats or works out a money figure of its own.
 */
export type ProposalBlockMode = 'app' | 'paper' | 'link';

/** The price: the proposal money block, whole. */
export interface ProposalPriceBlockProps {
  mode: ProposalBlockMode;
  /**
   * The server's money block. The per-kW check and the margin print in `app` alone, and the margin
   * only when the server sent it — it sends it to holders of the cost alone.
   */
  money: ProposalMoney;
  words: ProposalPriceWords;
}

/** A year of generation, month by month: a version's `FrozenGeneration` is one. */
export type ProposalGenerationFacts = Pick<FrozenGeneration, 'monthlyKwh' | 'yearlyKwh'>;

export interface ProposalGenerationBlockProps {
  mode: ProposalBlockMode;
  generation: ProposalGenerationFacts;
  /** `estimated` for figures the source filled, `assumed` for a person's own. */
  tier: ProvenanceTier;
  words: ProposalGenerationWords;
}

/** Where the sun's energy goes, under the months of the design it is of. */
export interface ProposalLossesBlockProps {
  mode: Extract<ProposalBlockMode, 'paper' | 'link'>;
  losses: PrintedLosses;
  /** The year of the months over it, which the list ends at. */
  yearlyKwh: number;
  words: ProposalLossesWords;
}

export interface ProposalSavingsBlockProps {
  mode: ProposalBlockMode;
  savings: ProposalSavings;
  /** The net cost the savings pay back, from the same money block. */
  money: Pick<ProposalMoney, 'netCost' | 'figures'>;
  /** The lead's monthly bill; `null` where it is not known, and then no bill bars are drawn. */
  monthlyBill: MinorUnits | null;
  words: ProposalSavingsWords;
}

/** The EMI example: a projection, never an offer. */
export interface ProposalEmiBlockProps {
  mode: ProposalBlockMode;
  emi: ProposalEmi;
  /** The monthly saving beside it; `null` where none is projected. */
  savings: Pick<ProposalSavings, 'figures'> | null;
  words: ProposalEmiWords;
}

export interface ProposalSplitBlockProps {
  mode: ProposalBlockMode;
  /** The payment plan's rows, as the field set holds them. */
  tranches: readonly TrancheLine[];
  /** The money block's amounts for them; `null` until the shares add up and the payable is above zero. */
  amounts: readonly SchedulePart[] | null;
  /** The amounts' tier where they are carried to a customer; absent where the company sets its own plan. */
  tier?: ProvenanceTier;
  /**
   * The run of parts this sheet prints, as the page plan cut them (`priceSheetsOf`); the head and
   * the bar only where the plan starts. Absent: the whole plan.
   */
  slice?: { readonly from: number; readonly to: number; readonly head: boolean };
  words: ProposalSplitWords;
}

/** The customer's house in pictures of its design. */
export interface ProposalHouseBlockProps {
  mode: Extract<ProposalBlockMode, 'paper' | 'link'>;
  house: Pick<ShownHouse, 'whole' | 'top' | 'close'>;
  /** `false`: the page has no room under the whole house. */
  small?: boolean;
  words: ProposalHouseWords;
}

/** The code that opens the customer's house in 3D: on paper alone, as their link is that house already. */
export type ProposalScanBlockProps =
  /** The customer's own link. */
  | { link: string; words: ProposalScanWords }
  /** A draft: its code comes with the version it becomes, and its words say so. */
  | { link: null; words: ProposalScanWords & Required<Pick<ProposalScanWords, 'draft'>> };

/** The sun and the shade on the customer's panels: the whole of the page on paper, a card that opens in the link. */
export interface ProposalSunBlockProps {
  mode: Extract<ProposalBlockMode, 'paper' | 'link'>;
  sun: DrawnSun;
  words: ProposalSunWords;
  /** Said where Google's map lies under the house. */
  imagery: TranslatedText;
  /** Shows the shadows by the hour in a better place, as the house's own 3D; with none they open in the card. */
  onHours?: (() => void) | null;
}

export interface ProposalPartsBlockProps {
  mode: ProposalBlockMode;
  /** The rows stand closer: the page holds pictures too. */
  tight?: boolean;
  /** The categories this proposal must fill (`requiredCategories`), in their order. */
  categories: readonly ComponentCategory[];
  /** Step 8's lines; the two or three a person picked for a category read as alternatives, a design's as all of it. */
  components: readonly ComponentLine[];
  words: ProposalPartsWords;
  /** `app` only: opens the picker for a category. Without it a tile is read, not pressed. */
  onPick?: (category: ComponentCategory) => void;
  /** What the design has besides for the customer, by name. */
  extras?: readonly string[];
}

export interface ProposalTimelineBlockProps {
  mode: ProposalBlockMode;
  phases: readonly ProposalPhase[];
  /** How many steps earlier sheets printed: the first step here is numbered one after them. */
  before?: number;
  words: ProposalTimelineWords;
}

export interface ProposalTrackRecordBlockProps {
  mode: ProposalBlockMode;
  /** The company's track record as this proposal prints it; a count not given is left out. */
  record: ProposalCover;
  words: ProposalTrackRecordWords;
}

/** Who the proposal is from and who it is for. A fact that is absent prints nothing. */
export interface ProposalCompany {
  readonly name: string;
  readonly address?: string;
  /** The tax registration with the pack's label on it — `GSTIN 27AABCS1429P1ZQ`. */
  readonly taxId?: string;
  readonly logoSrc?: string;
  readonly customerName: string;
  readonly siteAddress?: string;
  /** The server's number; absent on a draft. */
  readonly number?: string;
}

export interface ProposalCompanyBlockProps {
  mode: ProposalBlockMode;
  company: ProposalCompany;
  words: ProposalCompanyWords;
}

export interface ProposalTermsBlockProps {
  mode: ProposalBlockMode;
  /** The version's terms, as the company wrote them. */
  terms: RichTextValue;
  /** Fills a logo block the terms hold; a version whose company has no logo holds no such block. */
  logoSrc?: string;
  words: ProposalTermsWords;
}

export interface ProposalBankBlockProps {
  mode: ProposalBlockMode;
  /** The account the customer pays into — the business profile's, never a placeholder. */
  bank: BankDetails;
  /** `app` only: the details are saved and this proposal does not print them. */
  notPrinted?: boolean;
  words: ProposalBankWords;
}
