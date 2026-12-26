import type { BomLeft, BomOwn, CountedStep, StepInHand } from '@raylinea/domain';
import type { BomItems, BomMoney, BomPriced, BomRateMoves } from './bom-money-view';
import type { BomHeld, BomMoves } from './bom-screen-view';
import type { SideSaving } from './studio-save-queue';
import type { FaultShown } from './wiring-parts-shown';

/**
 * The Result step as the studio shows it: how big the design is, what it gives in a year, what the customer
 * sees of it, and the BOM. It counts what the steps before made; what a person changes of the BOM is saved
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

/** What a person must know of a step before they trust the count. */
export type ResultNote =
  /** Panels that no longer fit where they stand: they are counted all the same. */
  | { readonly kind: 'unfit'; readonly step: 'panels'; readonly count: number }
  /** Rows held in a way their roof does not take: put right in the Structure step, where the roof takes a frame at all. */
  | { readonly kind: 'hold'; readonly step: 'structure'; readonly count: number }
  /** What the Structure step's own dot counts: faults, and what nobody has said yet. */
  | { readonly kind: 'to_check'; readonly step: 'structure'; readonly count: number }
  /** The Wiring step holds its way on for these. */
  | { readonly kind: 'faults'; readonly step: 'wiring'; readonly count: number }
  /** The warnings of the site that a person went past in the Wiring step: over the load, the meter, the phases. */
  | {
      readonly kind: 'site';
      readonly step: 'wiring';
      readonly faults: readonly [FaultShown, ...FaultShown[]];
    }
  | { readonly kind: 'failed'; readonly step: CountedStep; readonly retry: () => void }
  /** `also`: neither of the two is done, said in one line. */
  | { readonly kind: 'not_done'; readonly step: CountedStep; readonly also?: CountedStep }
  /** No line comes to the house: the year's kWh is what the panels can make, not what it uses. */
  | { readonly kind: 'no_meter'; readonly step: 'wiring' }
  /** Panels on no string. */
  | { readonly kind: 'free'; readonly step: 'wiring'; readonly count: number }
  /** What the step holds and no line of the BOM counts. */
  | { readonly kind: 'left'; readonly step: CountedStep; readonly left: readonly BomLeft[] };

export interface BomShown extends BomHeld {
  /** A change since is still counted. */
  readonly coming: boolean;
  readonly notes: readonly ResultNote[];
  /** What it costs to buy; `null` for a person without the right to money. */
  readonly money: BomMoney | null;
  readonly items: BomItems;
}

/** What a person does in the BOM's window: to the list, to its rates, and to what every new design has. */
export interface BomActs extends Omit<BomMoves, 'add'>, BomRateMoves {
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
  readonly customer: CustomerLook;
  /** What a person does to the BOM. */
  readonly bomActs: BomActs;
  /** The BOM, or what the customer sees, holds the foot. */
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
