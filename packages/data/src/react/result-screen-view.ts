import type { BomOwn, StepInHand } from '@raylinea/domain';
import type { AfterBuildScreen } from './after-build-view';
import type { ApprovalScreen } from './approval-view';
import type { BomItems, BomMoney, BomPriced, BomRateMoves } from './bom-money-view';
import type { BomPaperMoves, BomPapers } from './bom-papers-view';
import type { BomHeld, BomMoves } from './bom-screen-view';
import type { DesignProposalScreen } from './design-proposal-view';
import type { DrawingsFilesScreen, DrawingsScreen } from './drawings-view';
import type { EnergyPaperScreen } from './energy-papers-view';
import type { EnergyWindow, YearSaid } from './energy-view';
import type { HandoverPaperScreen } from './handover-papers-view';
import type { PaperSetScreen } from './paper-set-view';
import type { ResultNote } from './result-note-view';
import type { RoofPapersScreen } from './roof-papers-view';
import type { SideSaving } from './studio-save-queue';

/**
 * The Result step as the studio shows it: how big the design is, what it gives in a year, what the customer
 * sees of it, the BOM, the energy of a year, the drawings, and the two signs. It counts what the steps before made; what a
 * person changes of the BOM and of the losses is saved with the design.
 */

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
  /** The year leads to where it comes from. */
  readonly yearOpens: boolean;
  /** The house has no meter: power it does not use or store is lost, which the customer's card says too. */
  readonly noMeter: boolean;
  /** The one line over the first screen: the most serious; `null` with nothing to say. */
  readonly note: ResultNote | null;
  /** The BOM stands open; `null`: it is closed. */
  readonly list: BomShown | null;
  /** The energy of a year stands open; `null`: it is closed. */
  readonly energy: EnergyWindow | null;
  /** That year on paper, asked for in its window. */
  readonly energyPaper: EnergyPaperScreen;
  /** One of the two covers the house: nothing on it is framed, and its room stays as it was. */
  readonly covers: boolean;
  /** The drawings, and their window beside the house. */
  readonly drawings: DrawingsScreen;
  /** The files of those drawings, asked for in their window. */
  readonly drawingsPaper: DrawingsFilesScreen;
  /** The papers of the design for one reader, in one PDF. */
  readonly paperSet: PaperSetScreen;
  /** The roof certificates of its buildings, in the window of the signs. */
  readonly roofPapers: RoofPapersScreen;
  /** The two signs of the design, and their window. */
  readonly approval: ApprovalScreen;
  /** What the drawings are for, and what changed on the site: a page of the signs' window. */
  readonly afterBuild: AfterBuildScreen;
  /** The papers that go with the plant, asked for on that page. */
  readonly handoverPaper: HandoverPaperScreen;
  /** The proposal made from the design. */
  readonly proposal: DesignProposalScreen;
  readonly customer: CustomerLook;
  /** What a person does to the BOM. */
  readonly bomActs: BomActs;
  /** What stands open holds the foot: the BOM, the year's energy, the drawings, the signs, the customer's look, or a proposal's ask. */
  readonly footOpen: boolean;
  /** A rate, or what new designs start with, is not saved yet; or it waits for its card to close. */
  readonly unsent: boolean;
  /** Where those stand; what waits for its card is not on its way yet. */
  readonly saving: SideSaving;
  readonly moves: {
    readonly openBom: () => void;
    readonly closeBom: () => void;
    readonly openEnergy: () => void;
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
