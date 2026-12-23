import type {
  LengthsMeasured,
  NumberAt,
  ParapetBuild,
  RoofKind,
  RoofNumber,
  RoofNumberShown,
  RoofNumberTyped,
  RoofShape,
} from '@raylinea/domain';

/**
 * A roof's sheet beyond its height, and a side's sheet: the view model's
 * types, apart from the hook that asks the roof kernel (`use-roof-sheet-rows.ts`).
 */

/** The rows of a roof's sheet a phone opens one at a time. */
export type SheetRowKey =
  | 'kind'
  | 'material'
  | 'shape'
  | 'height'
  | 'slope'
  | 'parapet'
  | 'setback'
  | 'stairs'
  | 'faces'
  | 'low'
  | RoofNumber;

/**
 * Which sheet shows over the roof: its own, one side's, or one face's of an Any-shape roof standing
 * in faces drawn by hand. The parapet's details are rows of the roof's own, under its switch.
 */
export type SheetPart =
  | { readonly kind: 'roof' }
  | { readonly kind: 'side'; readonly side: number }
  | { readonly kind: 'face'; readonly face: number };

export interface RoofSheetRowsState {
  readonly sheetPart: SheetPart;
  /** On a phone, the one row open; `null` with every row closed. */
  readonly rowOpen: SheetRowKey | null;
  /**
   * The row a tap on the model asks for, a new object on every tap: the sheet scrolls to it. `focus`: what
   * asks for it wants that number changed, so its control takes the focus too.
   */
  readonly rowTapped: { readonly key: SheetRowKey; readonly focus: boolean } | null;
  /** A number moving on its slider, not kept yet: the model shows it. */
  readonly numberInHand: { readonly at: NumberAt; readonly value: number } | null;
  /** A number as its box takes it, in the reader's units. */
  numberTyped(shown: RoofNumberShown): RoofNumberTyped;
  /**
   * The number a person turned to typing, on the sheet showing now — by its keyboard switch, or by
   * a digit typed on its slider, which its box opens holding: that box alone takes the focus.
   */
  readonly numberStarted: { readonly key: SheetRowKey; readonly digit: string | null } | null;
}

export interface RoofSheetRowMoves {
  /** A row tapped on a phone: it opens and the one open closes; tapped again, it closes. */
  openRow(key: SheetRowKey | null): void;
  /** A number's slider moved: the model follows; nothing is kept yet. */
  slideNumber(key: RoofNumber, value: number): void;
  /** The slider let go: the number in hand is kept as one change. */
  keepNumber(): void;
  /** A number typed, or stepped by − and +: kept at once. */
  setNumber(key: RoofNumber, value: number): void;
  /**
   * A number turned to typing — by its keyboard switch, or a digit typed on its slider (`digit`),
   * which its box opens holding: its box takes the focus.
   */
  startNumber(key: SheetRowKey, digit: string | null): void;
  /** The reset: the studio's value comes back, or on a side the roof's. */
  resetNumber(key: RoofNumber): void;
  pickShape(shape: RoofShape): void;
  /** What it is: the roof made into another kind. */
  makeKind(kind: RoofKind): void;
  setParapetAllRound(on: boolean): void;
  setParapetBuilt(build: ParapetBuild): void;
  setLengthsMeasured(to: LengthsMeasured): void;
  /** A side tapped on the model: it lights, and its sheet shows in the roof's place. */
  openSide(side: number): void;
  /** Back: from a side's sheet or a face's to the roof's. */
  backToRoof(): void;
  /** The open side's parapet, on or off; a person's from then on. */
  setSideWall(on: boolean): void;
  /** The open side's parapet handed back to the roof's setting. */
  sideWallFollows(): void;
  /** The open side made the shed's low side, or the side the glass faces. */
  markSide(mark: 'low' | 'glass'): void;
  /** The open face of an Any-shape roof made to slope down to one of its sides. */
  setFaceLow(side: number): void;
  /** The open end made a gable end or a hip. */
  endSide(end: 'gable' | 'hip'): void;
  /** Undo with a number in hand puts it back first; `true` when there was one. */
  dropNumber(): boolean;
}
