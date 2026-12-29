import type { BomOwn, StepInHand } from '@raylinea/domain';
import type { ApprovalScreen } from './approval-view';
import type { BomItems, BomMoney, BomPriced, BomRateMoves } from './bom-money-view';
import type { BomPaperMoves, BomPapers } from './bom-papers-view';
import type { BomHeld, BomMoves } from './bom-screen-view';
import type { DesignProposalScreen } from './design-proposal-view';
import type { ResultNote } from './result-note-view';
import type { SideSaving } from './studio-save-queue';

/**
 * The Result step as the studio shows it: how big the design is, what it gives in a year, what the customer
 * sees of it, the BOM, and the two signs. It counts what the steps before made; what a person changes of the BOM is saved
 * with the design.
 */

/** What the panels give in a year, or why that is not said: never a zero for a figure that is not known. */
export type YearSaid =
  /** `coming`: a change since is still worked out. */
  | { readonly kind: 'known'; readonly kwh: number; readonly coming: boolean }
  | { readonly kind: 'coming' }
  /** No source knows the sun of this place. */
  | { readonly kind: 'unknown' }
  | { readonly kind: 'offline' }
  | { readonly kind: 'failed'; readonly retry: () => void };

export interface DesignSize {
  readonly panels: number;
  readonly kwp: number;
  readonly year: YearSaid;
}

export interface BomShown extends BomHeld {
  /** A change since is still counted. */
  readonly coming: boolean;
  readonly notes: readonly ResultNote[];
  /** What it costs to buy; `null` for a person without the right to money. */
  readonly money: BomMoney | null;
  readonly items: BomItems;
  readonly papers: BomPapers;
}

/** What a person does in the BOM's window: to the list, to its rates and its papers, and to what every new design has. */
export interface BomActs extends Omit<BomMoves, 'add'>, BomRateMoves, BomPaperMoves {
  /** A new item; `priced`: with its rate, `every`: every new design has it too. */
  readonly add: (
    item: Omit<BomOwn, 'id'>,
    more?: { readonly priced: BomPriced | null; readonly every: boolean },
  ) => void;
  readonly setEvery: (item: Omit<BomOwn, 'id'>, every: boolean) => void;
}

/** What stands over a step: the question before the customer's view, or that view. */
export type CustomerStands = 'asks' | 'open';

/** What the customer sees, from the Structure and from the Result step: a look, never a link. */
export interface CustomerLook {
  readonly stands: CustomerStands | null;
  /** How many panels no longer fit where they stand: it asks before it shows them. */
  readonly unfit: number;
  /** Opens it, or asks first. */
  readonly show: () => void;
  readonly showAnyway: () => void;
  /** To the Panels step, where they are put right. */
  readonly repair: () => void;
  readonly close: () => void;
}

export interface ResultScreen {
  readonly here: boolean;
  /** Worked out in every step; the first screen and the customer's card show it. */
  readonly size: DesignSize;
  /** The house has no meter: power it does not use or store is lost, which the customer's card says too. */
  readonly noMeter: boolean;
  /** The one line over the first screen: the most serious; `null` with nothing to say. */
  readonly note: ResultNote | null;
  /** The BOM stands open; `null`: it is closed. */
  readonly list: BomShown | null;
  /** The two signs of the design, and their window. */
  readonly approval: ApprovalScreen;
  /** The proposal made from the design. */
  readonly proposal: DesignProposalScreen;
  readonly customer: CustomerLook;
  /** What a person does to the BOM. */
  readonly bomActs: BomActs;
  /** The BOM, the signs, what the customer sees, or what a proposal would lose, holds the foot. */
  readonly footOpen: boolean;
  /** A rate, or an item for new designs, is not saved yet; or it waits for its card to close. */
  readonly unsent: boolean;
  /** Where those stand; what waits for its card is not on its way yet. */
  readonly saving: SideSaving;
  readonly moves: {
    readonly openBom: () => void;
    readonly closeBom: () => void;
    readonly toStep: (step: StepInHand) => void;
    /** To where a note is put right. */
    readonly toNote: (note: ResultNote) => void;
    readonly leave: () => void;
    /** What is not saved goes out again; one that was changed elsewhere opens, for the person to decide. */
    readonly sendAgain: () => void;
    /** The person leaves without what is not saved. */
    readonly letGo: () => void;
    /** What is open closes; `false` with nothing open. */
    readonly back: () => boolean;
  };
}
