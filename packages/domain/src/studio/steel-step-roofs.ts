import type { RoofLineKey } from './steel-card';
import {
  type SteelFrameSheet,
  type SteelMakerFrame,
  type StructureFoot,
  steelCardStands,
} from './steel-foot';
import type { CardFrame } from './steel-ready';
import type { ReadyAsk } from './steel-ready-words';
import type { SteelTap } from './steel-taps';

/**
 * The Structure step's state for the card's roofs (`T-M05-005`): the frame picked on each line, the
 * line open, a question or a sheet of the floor, and taps on the 3D. `steel-step.ts` hands these
 * events here.
 */

/**
 * What a person picked on one line of the card: a ready frame, or a company frame by its row id —
 * never both, so a line on a company frame never follows a ready pick.
 */
export type CardLinePick = { readonly ready: CardFrame } | { readonly own: string };

/** The lines a person picked on, each with its pick. */
export const linesPickedOf = (picks: SteelRoofsState['picks']) =>
  Object.entries(picks) as [RoofLineKey, CardLinePick][];

export interface SteelRoofsState {
  readonly foot: StructureFoot | null;
  /**
   * The pick on each line of the card, by the line's key; a line with none, or with a company frame
   * that no longer suits it, takes its first.
   */
  readonly picks: Readonly<Record<RoofLineKey, CardLinePick>>;
  /** The line of the card whose frames stand open; `null`: the lines, or the one line's frames. */
  readonly line: RoofLineKey | null;
  /** The legs moved off a thing or with no free place were looked at, until the next yes. */
  readonly feetSeen: boolean;
}

export type SteelRoofsEvent =
  | { readonly type: 'pick'; readonly line: RoofLineKey; readonly ready: CardFrame }
  /** A company frame's tile picked on a line (`A1`, `E20`): the company frame's row id. */
  | { readonly type: 'pick_own'; readonly line: RoofLineKey; readonly own: string }
  /** A line of the card opened, or back to the lines with `null`. */
  | { readonly type: 'open_line'; readonly line: RoofLineKey | null }
  /** A question of a line: on its card, or from the notes once the steel stands. */
  | { readonly type: 'open_ask'; readonly line: RoofLineKey; readonly ask: ReadyAsk }
  | { readonly type: 'open_maker'; readonly ready: SteelMakerFrame }
  /** More, or a note's *Set it*: the floor; a pergola, the clamp points with no rib. */
  | { readonly type: 'open_floor' }
  | { readonly type: 'open_frame'; readonly frame: SteelFrameSheet }
  /** The moved and stuck legs were looked at. */
  | { readonly type: 'feet_seen' }
  /** Taps on the 3D mark a thing of the floor of these roofs, over the sheet that started them. */
  | {
      readonly type: 'open_tap';
      readonly tap: SteelTap;
      readonly on: readonly [string, ...string[]];
    };

/** Every event of the card's roofs, by its type: a new one is named here, or nothing compiles. */
const ROOF_EVENTS = {
  pick: true,
  pick_own: true,
  open_line: true,
  open_ask: true,
  open_maker: true,
  open_floor: true,
  open_frame: true,
  feet_seen: true,
  open_tap: true,
} as const satisfies Record<SteelRoofsEvent['type'], true>;

export const isSteelRoofsEvent = (event: { readonly type: string }): event is SteelRoofsEvent =>
  Object.hasOwn(ROOF_EVENTS, event.type);

/** A question opened over the card comes back to it; else to the bar. */
const cardOf = (state: SteelRoofsState): 'card' | null =>
  state.foot === null || steelCardStands(state.foot) ? 'card' : null;

/** The notes a *Set it* was pressed on: what comes back once the part it opened closes. */
const notesOf = (state: SteelRoofsState) => (state.foot?.kind === 'notes' ? state.foot : null);

/** The state after an event of the card's roofs; the same object where nothing changed. */
export function steelRoofsAfter<State extends SteelRoofsState>(
  state: State,
  event: SteelRoofsEvent,
): State {
  switch (event.type) {
    case 'pick': {
      const had = state.picks[event.line];
      if (had !== undefined && 'ready' in had && had.ready === event.ready) return state;
      return { ...state, picks: { ...state.picks, [event.line]: { ready: event.ready } } };
    }
    case 'pick_own': {
      const had = state.picks[event.line];
      if (had !== undefined && 'own' in had && had.own === event.own) return state;
      return { ...state, picks: { ...state.picks, [event.line]: { own: event.own } } };
    }
    case 'open_line':
      return state.line === event.line ? state : { ...state, line: event.line };
    case 'open_ask':
      return {
        ...state,
        foot: {
          kind: 'ask',
          line: event.line,
          ask: event.ask,
          from: notesOf(state) ?? cardOf(state),
        },
      };
    case 'open_maker':
      return { ...state, foot: { kind: 'maker', ready: event.ready, from: cardOf(state) } };
    case 'open_floor':
      return { ...state, foot: { kind: 'floor', from: notesOf(state) } };
    case 'open_frame':
      return { ...state, foot: { kind: event.frame } };
    case 'feet_seen':
      return state.feetSeen ? state : { ...state, feetSeen: true };
    case 'open_tap': {
      // One kind of tap at a time: a new one takes the place of the one running, over the same sheet.
      const from = state.foot?.kind === 'tap' ? state.foot.from : state.foot;
      return { ...state, foot: { kind: 'tap', tap: event.tap, on: event.on, from } };
    }
  }
}
