import type { GroundPoint } from './ground';
import type { PanelWant, RoofChoice } from './panel-card';
import type { PanelFacts } from './panels';
import { ADD_START, type AddPanels, addChosen } from './panels-add';
import {
  cardStands,
  footFrom,
  footGivesWay,
  footUnder,
  type PanelsFoot,
  type PanelsSunState,
} from './panels-foot';
import {
  isPickerEvent,
  type PanelNumber,
  type PanelPickerEvent,
  PICKER_START,
  pickerAfter,
} from './panels-picker';
import type { SafetyItem, SafetyKind } from './panels-safety';
import {
  isRowHandEvent,
  type RowHand,
  type RowHandEvent,
  rowHandAfter,
  stopPast,
} from './row-hand';

/**
 * The Panels step's own state: what stands at its foot and what is picked there. The
 * design's changes are `panels-edit.ts`'s; this holds only what the screen shows.
 */

/** The ways past the end of the slider (S2 to S4), the free ones first. */
export const MORE_ROOMS = [
  /** The sides traced from a photo measured: their spare comes back. */
  'measure',
  /** Places with less of their sun than the market takes. */
  'shady',
  /** Rows on tall frames over the things people reach from below. */
  'over',
  /** A lower roof's panels lifted out of the shade of the wall beside it. */
  'level',
] as const;
export type MoreRoom = (typeof MORE_ROOMS)[number];

/** The card that offers a layout, as a person has it now; nothing of it is saved until its yes. */
export interface PanelCardState {
  /** The one roof it lays, from that roof's own *Place*; `null`: every roof of the design. */
  readonly on: string | null;
  /** The ways to make more room stand in the pictures' place. */
  readonly page: 'offer' | 'more';
  /** Every line of the page stands there in their place; *Back* leads to the page again. */
  readonly lines: boolean;
  /** It changes rows that stand: their layout, or the panel they are of; `null`: it lays the first ones. */
  readonly changes: 'layout' | 'panel' | null;
  /** The rows a person changed stay, and the new ones go round them. */
  readonly keep: boolean;
  /** The way to make more room that is looked at; `null`: the first one. */
  readonly more: MoreRoom | null;
  /** How many panels; `null` until the first layout says what the need comes to. */
  readonly want: PanelWant | null;
  /** How many is typed, in two boxes, in the slider's place. */
  readonly typing: boolean;
  /** What was chosen for each roof on this card, by the roof's id. */
  readonly choices: Readonly<Record<string, RoofChoice>>;
}

export const PANEL_CARD_START: PanelCardState = {
  on: null,
  page: 'offer',
  lines: false,
  changes: null,
  keep: true,
  more: null,
  want: null,
  typing: false,
  choices: {},
};

export interface PanelsStepState {
  readonly foot: PanelsFoot | null;
  readonly card: PanelCardState;
  /** The step was left with its card open: the card comes back as it was. */
  readonly waits: boolean;
  /** What nobody could reach as a person put that line aside: anything else is said again. */
  readonly shutLeft: string;
  /** The row in hand; `null` with none. */
  readonly hand: RowHand | null;
  /** The numbers a person filled in for a panel here, by the panel's key: this design's copy alone. */
  readonly filled: Readonly<Record<string, Partial<PanelFacts>>>;
}

export const PANELS_STEP_START: PanelsStepState = {
  foot: null,
  card: PANEL_CARD_START,
  waits: false,
  shutLeft: '',
  hand: null,
  filled: {},
};

export type PanelsStepEvent =
  | RowHandEvent
  | PanelPickerEvent
  /** The card opens on a fresh offer: for every roof, or for one of them alone. */
  | {
      readonly type: 'open_card';
      readonly on: string | null;
      readonly changes?: PanelCardState['changes'];
    }
  /** The card that changes rows: every roof or one of them, and whether a person's own rows stay. */
  | { readonly type: 'change_on'; readonly on: string | null }
  | { readonly type: 'keep_rows'; readonly keep: boolean }
  /** A choice for these roofs: how they hold their panels, how the rows lie, which sides are on. */
  | { readonly type: 'choose'; readonly roofs: readonly string[]; readonly to: RoofChoice }
  | { readonly type: 'want'; readonly want: PanelWant | null }
  | { readonly type: 'typing'; readonly on: boolean }
  | { readonly type: 'lines'; readonly open: boolean }
  /** The ways to make more room, with one of them looked at; or back to the offer. */
  | { readonly type: 'more'; readonly open: boolean; readonly pick: MoreRoom | null }
  | { readonly type: 'open_way_up' }
  | { readonly type: 'open_cut' }
  | {
      readonly type: 'open_why';
      readonly on: string;
      readonly at: GroundPoint;
      readonly reachM: number;
    }
  | { readonly type: 'open_way' }
  | { readonly type: 'open_rows' }
  | { readonly type: 'open_many' }
  | { readonly type: 'open_add'; readonly way: AddPanels['way'] }
  /** One, a block or an area; upright or sideways; the block's size; the area drawn; a tap that missed. */
  | { readonly type: 'add_choose'; readonly to: Partial<AddPanels> }
  | { readonly type: 'open_sun'; readonly below: number }
  | { readonly type: 'sun_to'; readonly to: Partial<PanelsSunState> }
  | { readonly type: 'open_safety' }
  | { readonly type: 'draw_safety'; readonly what: SafetyKind; readonly onWall?: boolean }
  | { readonly type: 'pick_safety'; readonly item: SafetyItem }
  /** The picker, with the step's panel picked on it. */
  | {
      readonly type: 'open_picker';
      readonly picked: string | null;
      readonly row: string | null;
    }
  /** A number of the picked panel's datasheet typed; `null` lets it go. */
  | {
      readonly type: 'fill_fact';
      readonly key: string;
      readonly fact: PanelNumber;
      readonly value: number | null;
    }
  /** The part on top closes: the picker and the way up go back to what opened them. */
  | { readonly type: 'close' }
  /** A yes said: nothing is open. What was filled in stays for this opening. */
  | { readonly type: 'reset' }
  /** Another step taken in hand; and this one again, with its card as it was left. */
  | { readonly type: 'leave' }
  | { readonly type: 'shut_left'; readonly which: string }
  | { readonly type: 'card_back' };

function filledAfter(
  filled: PanelsStepState['filled'],
  event: Extract<PanelsStepEvent, { type: 'fill_fact' }>,
): PanelsStepState['filled'] {
  const { [event.fact]: _old, ...others } = filled[event.key] ?? {};
  const facts = event.value === null ? others : { ...others, [event.fact]: event.value };
  return { ...filled, [event.key]: facts };
}

/** The card on its first page. */
const ON_OFFER = { page: 'offer', lines: false } as const;

/** The card after an act on it. */
function cardAfter(card: PanelCardState, event: PanelsStepEvent): PanelCardState {
  switch (event.type) {
    case 'choose': {
      const chosen = event.roofs.map((on) => [on, { ...card.choices[on], ...event.to }] as const);
      return { ...card, choices: { ...card.choices, ...Object.fromEntries(chosen) } };
    }
    case 'want':
      return { ...card, want: event.want };
    case 'change_on':
      // Another roof holds another number: the card reads it afresh.
      return { ...card, on: event.on, want: null, typing: false, ...ON_OFFER };
    case 'keep_rows':
      return { ...card, keep: event.keep };
    case 'typing':
      return { ...card, typing: event.on };
    case 'lines':
      return { ...card, lines: event.open };
    case 'more':
      return { ...card, page: event.open ? 'more' : 'offer', more: event.pick };
    default:
      return card;
  }
}

/** A part opened at the foot; `null` for any other event. */
function footOpened(state: PanelsStepState, event: PanelsStepEvent): PanelsStepState | null {
  const from = footFrom(state.foot);
  switch (event.type) {
    case 'open_card':
      return {
        ...state,
        foot: { kind: 'card' },
        card: { ...PANEL_CARD_START, on: event.on, changes: event.changes ?? null },
        waits: false,
        hand: null,
      };
    case 'card_back':
      return { ...state, foot: { kind: 'card' }, waits: false, hand: null };
    case 'leave':
      // The roof or a thing changes under it: the card opens on its offer, with what was chosen on it.
      return cardStands(state.foot)
        ? { ...state, foot: null, card: { ...state.card, ...ON_OFFER }, waits: true, hand: null }
        : footOpened(state, { type: 'reset' });
    case 'open_way_up':
      return {
        ...state,
        foot: { kind: 'way_up', from: from === 'card' ? 'card' : 'pill' },
        card: { ...state.card, lines: false },
      };
    case 'open_cut':
      return { ...state, foot: { kind: 'cut' }, waits: false, hand: null };
    case 'open_why': {
      const { on, at, reachM } = event;
      return { ...state, foot: { kind: 'why', on, at, reachM }, hand: null };
    }
    case 'open_way':
      return { ...state, foot: { kind: 'way' }, hand: null };
    case 'shut_left':
      return { ...state, shutLeft: event.which };
    case 'open_rows':
      return { ...state, foot: { kind: 'rows' }, hand: stopPast(state.hand) };
    case 'open_many':
      return { ...state, foot: { kind: 'many' }, hand: null };
    case 'open_add':
      return { ...state, foot: { kind: 'add', ...ADD_START, way: event.way }, hand: null };
    case 'open_sun': {
      const foot = { kind: 'sun', show: 'panels', below: event.below, spot: null } as const;
      return { ...state, foot, hand: null };
    }
    case 'open_safety':
      return { ...state, foot: { kind: 'safety' }, hand: null };
    case 'draw_safety': {
      const { what, onWall = false } = event;
      return { ...state, foot: { kind: 'draw', what, onWall }, hand: null };
    }
    case 'pick_safety':
      return { ...state, foot: { kind: 'item', item: event.item }, hand: null };
    case 'open_picker': {
      const picker = { ...PICKER_START, picked: event.picked };
      const foot = { kind: 'picker', picker, from, row: event.row } as const;
      return { ...state, foot, hand: stopPast(state.hand) };
    }
    case 'close': {
      // The picked rows go with the box that picks them.
      const hand = state.foot?.kind === 'many' ? null : stopPast(state.hand);
      return { ...state, foot: footUnder(state.foot), hand };
    }
    case 'reset':
      return state.foot === null && state.hand === null && !state.waits
        ? state
        : { ...state, foot: null, card: PANEL_CARD_START, waits: false, hand: null };
    default:
      return null;
  }
}

/** A choice inside the part that stands open; `null` for any other event. */
function footWithin(foot: PanelsFoot, event: PanelsStepEvent): PanelsFoot | null {
  if (event.type === 'add_choose' && foot.kind === 'add') {
    return { ...foot, ...addChosen(foot, event.to) };
  }
  if (event.type !== 'sun_to' || foot.kind !== 'sun') return null;
  // Another view of the sun has places of its own: the one tapped goes.
  const spot = event.to.show === undefined ? {} : { spot: null };
  return { ...foot, ...spot, ...event.to };
}

/** The step after an event: total, and the same object where nothing changed. */
export function panelsStepAfter(state: PanelsStepState, event: PanelsStepEvent): PanelsStepState {
  if (isRowHandEvent(event)) {
    const hand = rowHandAfter(state.hand, event);
    // A row taken in hand has the foot: the line that stood there goes.
    const foot = hand !== null && footGivesWay(state.foot) ? null : state.foot;
    return hand === state.hand && foot === state.foot ? state : { ...state, hand, foot };
  }
  const opened = footOpened(state, event);
  if (opened !== null) return opened;
  if (event.type === 'fill_fact') return { ...state, filled: filledAfter(state.filled, event) };
  const { foot } = state;
  const within = foot === null ? null : footWithin(foot, event);
  if (within !== null) return { ...state, foot: within };
  const card = cardAfter(state.card, event);
  if (card !== state.card) return { ...state, card };
  if (foot?.kind !== 'picker' || !isPickerEvent(event)) return state;
  const picker = pickerAfter(foot.picker, event);
  return picker === foot.picker ? state : { ...state, foot: { ...foot, picker } };
}
