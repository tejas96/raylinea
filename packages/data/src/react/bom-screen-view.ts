import type {
  BomAct,
  BomGroupName,
  BomOption,
  BomOwn,
  BomWords,
  CableSizeAsked,
  LegShape,
  ShownBom,
  ShownLine,
  StudioStep,
} from '@raylinea/domain';
import type { PaperChoice } from './bom-papers-view';
import type { SteelSizeOffer } from './steel-legs-view';
import type { SteelOwnSize } from './steel-own-size';

/**
 * What a person does in the BOM's window: a line opened as its card, an item of their own, the list with only
 * the lines a person changed, and the drawings changed to what they buy.
 */

/** The sizes a line may be bought in; the ones offered hold the size of the drawings. */
export type BomSizesOffered =
  | {
      readonly of: 'cable';
      readonly offers: readonly CableSizeAsked[];
      /** The size it is bought in now; `drawn`: the one the drawings show. */
      readonly now: CableSizeAsked;
      readonly drawn: CableSizeAsked;
    }
  | {
      readonly of: 'bar';
      /** `null`: a shape no market table sizes. */
      readonly shape: LegShape | null;
      readonly offers: readonly SteelSizeOffer[];
      /** The section it is bought in now, as the trade writes it. */
      readonly now: string;
      /** Drawn in steel: it may be bought in aluminium. */
      readonly steel: boolean;
      /** The weight of one bar, kg. */
      readonly kgEach: number;
    };

export interface BomCard {
  readonly line: ShownLine;
  /** The other colour of this cable; `together`: what is done to one is done to both. */
  readonly twin: { readonly line: ShownLine; readonly together: boolean } | null;
  readonly sizes: BomSizesOffered | null;
  /** The drawings can be changed to the size that is bought. */
  readonly canDraw: boolean;
  /**
   * It was opened for its rate, and that field takes the focus. `walk`: from the count of missing rates, and the
   * next one is one press away. `null`: for all of it.
   */
  readonly rate: 'one' | 'walk' | null;
}

/** What the last Undo took back, while Redo still brings it again. */
export interface BomUndone {
  readonly step: StudioStep;
  /** The lines whose change it was; none where it was no change of the BOM. */
  readonly lines: readonly ShownLine[];
  /** It was said: a card opened or closed since. */
  readonly heard: boolean;
}

export interface BomHeld {
  /** `null` until each step before has answered: a short list would read as a full one. */
  readonly bom: ShownBom | null;
  /** The person may change it: they may edit the design, and have the turn. */
  readonly may: boolean;
  /** A line opens as its card: to change it, or to look at what it costs. */
  readonly opens: boolean;
  /** Only the lines a person changed are shown. */
  readonly onlyByHand: boolean;
  readonly card: BomCard | null;
  /** *Add an item* stands open for this group. */
  readonly adding: BomGroupName | null;
  /** *Print or send* stands open, for this paper. */
  readonly printing: PaperChoice | null;
  /** The drawings changed from here, and the new count is still worked out: until then nothing is changed. */
  readonly counting: boolean;
  /** How many items became others when the drawings were changed. */
  readonly redrawn: number | null;
  readonly undone: BomUndone | null;
  /** The last act found no room: a design holds so many changes and own items. */
  readonly full: boolean;
}

/** The words a person may type for a line. */
export type BomTyped = Pick<BomWords, 'spec' | 'make' | 'note'>;

export interface BomMoves {
  readonly openLine: (key: string) => void;
  readonly closeCard: () => void;
  /** *Done*: what stands there now is right, also where the design moved. */
  readonly doneCard: () => void;
  /** An act on this line; `twin`: the other of its pair, where the two are changed as one. */
  readonly act: (act: BomAct, key: string, twin?: string) => void;
  /** A section of a bar that a person typed; `false`: outside what a reader takes. */
  readonly ownSection: (typed: SteelOwnSize) => boolean;
  readonly together: (on: boolean) => void;
  /** *Change the drawings too*. */
  readonly draw: () => void;
  readonly startAdd: (group: BomGroupName) => void;
  /** *Print or send*. */
  readonly startPrint: () => void;
  readonly choosePaper: (to: Partial<PaperChoice>) => void;
  /** `false`: it did not go into the design, as where that is full of changes. */
  readonly add: (item: Omit<BomOwn, 'id'>) => boolean;
  /**
   * So many more of a line that is there, with the words typed for them, and `told` where the customer shall read of
   * it too; its card opens. `false` as for `add`.
   */
  readonly addTo: (key: string, more: number, words: BomTyped, told: boolean) => boolean;
  /** One of the optional items: it is added at once, and its card opens. */
  readonly addOption: (option: BomOption) => void;
  readonly showByHand: (only: boolean) => void;
}
