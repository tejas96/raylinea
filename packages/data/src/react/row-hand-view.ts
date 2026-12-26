import type {
  CompassWay,
  KnownHold,
  ModelPoint,
  ObjectKind,
  RowEnd,
  RowHand,
  RowSideKey,
  RowStop,
} from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';
import type { PointerScale } from './roof-step-view';
import type { RowNumberMoves, RowNumbersView } from './row-numbers-view';

/** The row in hand, as its bar and the scene draw it. */

/** What a press holds: the row itself, its turn knob, or one of its ends. */
export type RowGrip = 'move' | 'turn' | RowEnd;

export type RowStopShown = RowStop & {
  /** The thing that stands there. */
  readonly kind: ObjectKind | null;
  /** The thing opens to the sky: nothing ever stands over it. */
  readonly opens: boolean;
  /** The row can go over it. */
  readonly raises: boolean;
};

/** The bar's facts. */
export interface RowInBar {
  readonly id: string;
  /** How many rows are in hand, and the panels of them all. */
  readonly rows: number;
  readonly count: number;
  /** As it is shown. */
  readonly kwp: number;
  readonly tiltDeg: number;
  /** How the roof holds them; `null` where no one word says it: two ways, or a low frame nobody walks under. */
  readonly hold: KnownHold | null;
  readonly mode: RowHand['mode'];
  /** Its tilt and gaps, while their sheet stands open. */
  readonly numbers: RowNumbersView | null;
  readonly locked: boolean;
  /** How many panels the whole design holds, beside the − and + of this row. */
  readonly inAll: number;
  readonly splits: boolean;
  /** What the hand holds now; `null` at rest. */
  readonly holds: RowGrip | null;
  readonly stop: RowStopShown | null;
  /** It was let go where a row in hand shades a solar water heater in winter. */
  readonly shadesHeater: boolean;
  /** The distance whose box is open, as it is now. */
  readonly typing: { readonly side: RowSideKey; readonly metres: number } | null;
}

export type ModelLine = readonly [ModelPoint, ModelPoint];

/** A place of the row a tap takes out or puts in. */
export interface RowSpot {
  /** Its cell, or the end a new column comes at. */
  readonly cell: number | RowEnd;
  readonly at: ModelPoint;
  /** A panel stands there: a tap takes it out. */
  readonly filled: boolean;
  /** The empty place's corners; none for a filled one. */
  readonly corners: readonly ModelPoint[];
}

/** What the scene draws of it, beside its panels. */
export interface RowInScene {
  readonly row: PanelRowShown;
  /** Round each of its tables. */
  readonly outline: readonly (readonly ModelPoint[])[];
  /**
   * Its ends and its turn knob, each as the line from the row's edge out to where it stands; `null`:
   * it is locked, held, or has none.
   */
  readonly ends: { readonly first: ModelLine; readonly last: ModelLine } | null;
  readonly knob: {
    readonly line: ModelLine;
    /** The way its low edge looks: in whole degrees, and on the compass. */
    readonly turnDeg: number;
    readonly way: CompassWay;
  } | null;
  readonly distances: readonly {
    readonly side: RowSideKey;
    readonly metres: number;
    readonly line: ModelLine;
  }[];
  /** The lines that pulled it to where it is. */
  readonly guides: readonly ModelLine[];
  readonly spots: readonly RowSpot[];
  /** The ground round what stopped it. */
  readonly stopAt: readonly ModelPoint[] | null;
}

export interface RowMoves extends RowNumberMoves {
  readonly pickRow: (id: string | null) => void;
  /** Every row a person has not locked. */
  readonly pickAll: () => void;
  /** The rows under a box drawn on the screen, by the sight at each of its corners in turn. */
  readonly pickBox: (corners: readonly RowSight[]) => void;
  /** What a press here would do: take the row in hand along, or pick another; `null`: the map's. */
  readonly over: (sight: RowSight) => 'held' | 'other' | null;
  /**
   * Takes the row, its knob or an end in hand; `near`: what lies within a finger round the press.
   * `false` where it may not be.
   */
  readonly grab: (grip: RowGrip, sight: RowSight, near: readonly RowSight[]) => boolean;
  readonly dragTo: (sight: RowSight, scale: PointerScale | undefined) => void;
  /** Keeps it as it was let go, one Undo step; or puts it back. */
  readonly drop: (keeps: boolean) => void;
  /**
   * An arrow key the way it points on the screen, the view turned by `turn`: ten centimetres, or one;
   * `false` with no row in hand.
   */
  readonly nudge: (east: number, north: number, turn: number, fine: boolean) => boolean;
  readonly setMode: (mode: RowHand['mode']) => void;
  readonly toggleSpot: (cell: number | RowEnd) => void;
  readonly quarterTurn: () => void;
  readonly copyRow: () => void;
  readonly splitRow: () => void;
  readonly lockRow: (locked: boolean) => void;
  readonly deleteRow: () => void;
  /** Another panel for this row alone: the picker opens for it. */
  readonly otherPanel: () => void;
  /** Over what stopped it, where it was asked to stand. */
  readonly raiseOver: () => void;
  readonly stopSeen: () => void;
  readonly openSide: (side: RowSideKey | null) => void;
  readonly setSide: (metres: number) => void;
}

/** Where a line of sight meets a height, as the press on the map gives it. */
export type RowSight = (
  heightM: number,
) => { readonly east: number; readonly north: number } | null;
