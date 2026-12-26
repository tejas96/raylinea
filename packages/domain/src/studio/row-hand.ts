import type { PanelFaultWhy } from './panels-cut';

/**
 * The row a person has in hand in the Panels step, or several: which,
 * what the hand does with them, and why it last stopped. The row itself, as it is dragged, is the hook's.
 */

/** Where a dragged row's distance is read: the sides of the row, as its low edge looks. */
export type RowSideKey = 'left' | 'right' | 'front' | 'back';

/** A row's numbers (S33): its tilt, how high its low edge stands, and its two gaps. */
export const ROW_NUMBERS = ['tilt', 'low', 'between', 'gap'] as const;
export type RowNumber = (typeof ROW_NUMBERS)[number];

/** One of them with its slider's ends: the tilt in degrees, the others in metres. */
export interface RowNumberShown {
  readonly key: RowNumber;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** Whether a row shades the next at midwinter or stands in the shade of the one before, and the gap that clears it. */
export interface RowShade {
  /** How many rows shade the one behind them. */
  readonly rows: number;
  /** The widest gap one of them asks for, in metres. */
  readonly needsM: number;
  /** The gap that takes them out of the shade of the row before them; `null` where it shades none of them. */
  readonly beforeNeedsM: number | null;
}

/** Why a row went no further: what stands there, by id. */
export type RowStop =
  /** `no_room`: no free place for what was asked. */
  | { readonly why: PanelFaultWhy | 'locked' | 'no_room'; readonly with: string | null }
  /** The rows in hand lost panels that do not fit there: so many are `left` of the `of` they held. */
  | {
      readonly why: 'fewer';
      readonly with: null;
      readonly left: number;
      readonly of: number;
    };

/** What is said of a change that was tried: panels are lost only where it was kept. */
export const rowStopSaid = (stop: RowStop | null, kept: boolean): RowStop | null =>
  stop?.why === 'fewer' && !kept ? null : stop;

export interface RowHand {
  /** The row picked, by id. */
  readonly row: string;
  /** The rows picked with it: each change goes to them all. */
  readonly others: readonly string[];
  /**
   * `row`: its bar stands at the foot; `panels`: each of its panels has its − and +; `numbers`: its tilt
   * and its gaps stand there on their sliders.
   */
  readonly mode: 'row' | 'panels' | 'numbers';
  /** A number set here is every row's. */
  readonly forAll: boolean;
  /** It was dragged or nudged here: what its new place brings is said. */
  readonly moved: boolean;
  /** It was moved along here: its four distances show, and a tap on one types it. */
  readonly measured: boolean;
  /** The side whose distance is typed in its box; `null` with none open. */
  readonly typing: RowSideKey | null;
  readonly stop: RowStop | null;
}

export type RowHandEvent =
  | { readonly type: 'pick_row'; readonly row: string | null }
  /** Several at once; none lets go of those in hand. */
  | { readonly type: 'pick_rows'; readonly rows: readonly string[] }
  | { readonly type: 'row_mode'; readonly mode: RowHand['mode'] }
  | { readonly type: 'row_for_all'; readonly on: boolean }
  /** The row was moved by hand; `measured`: from its place, so its distances show. */
  | { readonly type: 'row_moved'; readonly measured: boolean }
  | { readonly type: 'row_side'; readonly side: RowSideKey | null }
  /** It went no further; `null`: the reason is seen, or it moves again. */
  | { readonly type: 'row_stop'; readonly stop: RowStop | null };

const FRESH: Omit<RowHand, 'row'> = {
  others: [],
  mode: 'row',
  forAll: false,
  moved: false,
  measured: false,
  typing: null,
  stop: null,
};

/** The hand after an event of its own; the same object where nothing changed. */
export function rowHandAfter(hand: RowHand | null, event: RowHandEvent): RowHand | null {
  if (event.type === 'pick_row') {
    if (event.row === null) return null;
    return hand?.row === event.row && hand.others.length === 0
      ? hand
      : { row: event.row, ...FRESH };
  }
  if (event.type === 'pick_rows') {
    const [row, ...others] = event.rows;
    return row === undefined ? null : { ...FRESH, row, others };
  }
  if (hand === null) return null;
  switch (event.type) {
    case 'row_mode':
      return {
        ...hand,
        mode: event.mode,
        forAll: false,
        moved: false,
        measured: false,
        typing: null,
        stop: null,
      };
    case 'row_for_all':
      return { ...hand, forAll: event.on };
    case 'row_moved':
      return event.measured
        ? { ...hand, moved: true, measured: true, typing: null }
        : { ...hand, moved: true };
    case 'row_side':
      return { ...hand, typing: event.side };
    case 'row_stop':
      return hand.stop === event.stop ? hand : { ...hand, stop: event.stop };
  }
}

/** The hand once another part opens or closes: why a row last stopped, and what its place brought, is past. */
export const stopPast = (hand: RowHand | null): RowHand | null =>
  hand === null || (hand.stop === null && !hand.moved)
    ? hand
    : { ...hand, stop: null, moved: false };

const ROW_EVENTS: ReadonlySet<string> = new Set([
  'pick_row',
  'pick_rows',
  'row_mode',
  'row_for_all',
  'row_moved',
  'row_side',
  'row_stop',
] satisfies RowHandEvent['type'][]);

/** Every row in hand, by id. */
export const rowsInHand = (hand: RowHand | null): readonly string[] =>
  hand === null ? [] : [hand.row, ...hand.others];

const NONE: readonly string[] = [];

/** The rows in hand beside the first one. */
export const rowsBeside = (hand: RowHand | null): readonly string[] => hand?.others ?? NONE;

/** The row in hand with no other, by id. */
export const rowAlone = (hand: RowHand | null): string | null =>
  hand === null || hand.others.length > 0 ? null : hand.row;

export const isRowHandEvent = (event: { readonly type: string }): event is RowHandEvent =>
  ROW_EVENTS.has(event.type);
