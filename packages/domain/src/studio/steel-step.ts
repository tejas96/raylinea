import type { RoofLineKey } from './steel-card';
import {
  type LegOutSaid,
  type LegSheet,
  type PartScope,
  type SteelOwnSheet,
  type SteelPick,
  type SteelRowNumber,
  type SteelViewKind,
  type StructureFoot,
  steelViewHoldsScene,
  structureFootUnder,
} from './steel-foot';
import {
  type SteelHandEvent,
  type SteelHandState,
  steelHandAfter,
  withScope,
} from './steel-step-hand';
import {
  isSteelRoofsEvent,
  type SteelRoofsEvent,
  type SteelRoofsState,
  steelRoofsAfter,
} from './steel-step-roofs';

// The Structure step's screen modules reach the index through this one: its foot, what it draws, its notes.
export * from './steel-answers';
export * from './steel-ask-starts';
export * from './steel-away';
export {
  type BoltPath,
  type BoltPly,
  boltLongsFor,
  cleatPathsOf,
  flatPly,
  type JointParts,
  jointPathOf,
  plyOf,
  type SteelPlateMm,
} from './steel-bolt-fit';
export * from './steel-build';
export * from './steel-by-engineer';
export * from './steel-card';
export type * from './steel-checked';
export * from './steel-code-sizes';
export * from './steel-draw';
export * from './steel-edit-beams';
export * from './steel-edit-heat-gap';
export * from './steel-edit-leg-sizes';
export * from './steel-edit-legs';
export * from './steel-edit-parts';
export * from './steel-edit-purlins';
export * from './steel-edit-rails';
export * from './steel-edit-rows';
export * from './steel-edit-split';
export * from './steel-engineer';
export * from './steel-engineer-notes';
export type { EngineerStart } from './steel-engineer-starts';
export * from './steel-floor-asks';
export { handsCarried } from './steel-follow-hand';
export * from './steel-foot';
export { handOnSide, handSidesOf, tentSideOf } from './steel-hand-side';
export * from './steel-look';
export * from './steel-lost';
export {
  ON_ROOF_RAILS,
  readyIn,
  type TableMaker,
  tableMakerOf,
  takesShield,
} from './steel-made-by';
export * from './steel-marked-worst';
export * from './steel-note-answer';
export * from './steel-notes';
export * from './steel-notes-said';
export * from './steel-own-frames';
export * from './steel-parts';
export * from './steel-picked';
export { steelFramedNew } from './steel-rows-framed';
export type * from './steel-said';
export * from './steel-section-name';
export { type CardLinePick, linesPickedOf } from './steel-step-roofs';
export { tableNumbersOf } from './steel-tables';
export * from './steel-tape';
export * from './steel-taps';
export * from './steel-usual';
export * from './steel-walk';
export * from './steel-walks';
export * from './weather-shown';

/**
 * The Structure step's own state: what stands at its foot and what is looked at there.
 * The design's changes are `steel-edit.ts`'s; this holds only what the screen shows. With no steel
 * yet the first card stands there by itself, until × puts it aside; so one Undo of the yes
 * brings the card back, and Redo the steel.
 */

export interface SteelStepState extends SteelHandState, SteelRoofsState {
  /** A part opened over the step; `null`: the bar, or with no steel yet the card (or its one line). */
  readonly foot: StructureFoot | null;
  /** × on the first card, or *Go on without*: no steel, nothing saved, until *Choose steel*. */
  readonly declined: boolean;
  /** How many times *Try again* was pressed: each asks the maker anew. */
  readonly tries: number;
  /** *Sizes* on the bar: the marks on the steel show; a picked part shows its own either way. */
  readonly sizes: boolean;
  /**
   * The legs apart at most set on the card that changes the steel, metres, by the key of the line it was
   * set on: that roof's steels are made with it, and every other roof stands as it is; a line with none,
   * each frame's own start. Never remembered past the card.
   */
  readonly spans: Readonly<Record<RoofLineKey, number>>;
}

export const STEEL_STEP_START: SteelStepState = {
  foot: null,
  picks: {},
  line: null,
  feetSeen: false,
  declined: false,
  tries: 0,
  sizes: false,
  spans: {},
  picked: null,
  notHere: [],
  takeBack: {},
};

export type SteelStepEvent =
  /** The card: *Choose steel*, or the steel's name on the bar. */
  | { readonly type: 'open_card' }
  /** The legs apart at most of the line the card acts on (`line`), or back to its frames' own with `null`. */
  | { readonly type: 'card_span'; readonly metres: number | null; readonly line: RoofLineKey }
  /**
   * The card over steel that stands, on the line it acts on (`line`: the only one, or the one open among
   * several): that roof's steel as it is, its pick let go — *As now* with `null`, *Fewer legs* with the
   * legs apart at most it stands at. Every other line keeps its own pick and spacing.
   */
  | { readonly type: 'card_now'; readonly metres: number | null; readonly line: RoofLineKey }
  /** × on the card: with no steel, the design goes on without it. */
  | { readonly type: 'card_closed'; readonly hasSteel: boolean }
  /** The yes was saved. */
  | { readonly type: 'used' }
  | { readonly type: 'open_more' }
  /** The notes; `overCard`: the first card, which stands by itself with no foot, comes back after them. */
  | { readonly type: 'open_notes'; readonly overCard: boolean }
  /** A view of the steel: Parts, the leg plan, how it is built or the walk. */
  | { readonly type: 'open_view'; readonly view: SteelViewKind }
  /** *Weather* on the bar: the facts of the place, closed with ×. */
  | { readonly type: 'open_weather' }
  /** More, *Walkways*: the paths offered, and each walkway's choices. */
  | { readonly type: 'open_walks' }
  /** More, *Your own frames* or *For the engineer*. */
  | { readonly type: 'open_own'; readonly part: SteelOwnSheet }
  /** Done, ×, Esc: the part on top closes, and what opened it comes back. */
  | { readonly type: 'close' }
  /** The maker failed: *Try again*, or go on without steel. */
  | { readonly type: 'retry' }
  | { readonly type: 'go_without' }
  /** Out of the step: what is open closes; × on the card stays said. */
  | { readonly type: 'leave' }
  /** An Undo or a Redo walked the design: legs being placed or a leg taken out end (`WALKED_FEET`). */
  | { readonly type: 'walked' }
  /** *Sizes* on the bar, on or off. */
  | { readonly type: 'sizes' }
  /** A finger picked a part of the steel: its sheet opens over the bar. */
  | { readonly type: 'pick_part'; readonly pick: SteelPick }
  /** A tap on a row's mark: its number opens. */
  | { readonly type: 'open_number'; readonly row: number; readonly number: SteelRowNumber }
  /** A picked leg's sheet: its section, or its row's height; `kgFrom` the steel's kilos now. */
  | {
      readonly type: 'open_leg';
      readonly sheet: LegSheet;
      readonly pick: SteelPick;
      readonly kgFrom: number | null;
    }
  /** The switch of a sheet that changes a part: this part, its row, every row on its frame. */
  | { readonly type: 'scope'; readonly scope: PartScope }
  /** Legs to place: *Add a leg*, or *Copy* of the picked one. */
  | { readonly type: 'place'; readonly pick: SteelPick | null }
  /** A leg taken out past a rule-book line, or one that stays; `null`: it went, and nothing is said. */
  | { readonly type: 'leg_out'; readonly pick: SteelPick; readonly said: LegOutSaid | null }
  /** Rows, joints and feet changed by hand, All steel, the floor's fall, a rod, the card on steel. */
  | SteelHandEvent
  /** A frame picked on the card, a line, a question or a sheet of the floor, taps on the 3D. */
  | SteelRoofsEvent;

/**
 * Legs being placed and a leg taken out: a walk ends them, as the copy or the leg they wait on may be
 * gone. A picked part's pill and a sheet stay: their Undo takes back their own change and leaves them
 * open, Redo brings it back again and again; a part a walk took away shows no pill.
 */
const WALKED_FEET: ReadonlySet<StructureFoot['kind']> = new Set(['place', 'leg_out']);

/** A part with nothing of its own opens at the foot; the same state where it stands there already. */
const footOpened = (state: SteelStepState, foot: StructureFoot): SteelStepState =>
  state.foot?.kind === foot.kind ? state : { ...state, foot };

/** A part picked opens its sheet; not while a view holds the 3D, whose taps are its own. */
const partPicked = (state: SteelStepState, pick: SteelPick): SteelStepState =>
  steelViewHoldsScene(state.foot) ? state : { ...state, foot: { kind: 'part', pick } };

/** One line's entry of the card let go; every other line's stays. */
const lineLetGo = <Value>(
  of: Readonly<Record<RoofLineKey, Value>>,
  line: RoofLineKey,
): Readonly<Record<RoofLineKey, Value>> =>
  line in of ? Object.fromEntries(Object.entries(of).filter(([key]) => key !== line)) : of;

/** One line's spacing set, or let go with `null`; every other line's stays. */
const spanSet = (
  spans: SteelStepState['spans'],
  line: RoofLineKey,
  metres: number | null,
): SteelStepState['spans'] => {
  if (metres === null) return lineLetGo(spans, line);
  return spans[line] === metres ? spans : { ...spans, [line]: metres };
};

/** The notes open over what stands now: the card, More, or the bar (`null`). */
const notesFrom = (foot: StructureFoot | null, overCard: boolean): 'card' | 'more' | null => {
  if (overCard) return 'card';
  return foot?.kind === 'more' || foot?.kind === 'card' ? foot.kind : null;
};

/** The state after an event; the same object where nothing changed. */
export function steelStepAfter(state: SteelStepState, event: SteelStepEvent): SteelStepState {
  if (isSteelRoofsEvent(event)) return steelRoofsAfter(state, event);
  switch (event.type) {
    case 'open_card':
      return {
        ...state,
        foot: { kind: 'card' },
        declined: false,
        picks: {},
        line: null,
        takeBack: {},
        spans: {},
      };
    case 'card_span': {
      const spans = spanSet(state.spans, event.line, event.metres);
      return spans === state.spans ? state : { ...state, spans };
    }
    case 'card_now':
      return {
        ...state,
        picks: lineLetGo(state.picks, event.line),
        spans: spanSet(state.spans, event.line, event.metres),
      };
    case 'card_closed':
      return {
        ...state,
        foot: null,
        picks: {},
        line: null,
        spans: {},
        declined: !event.hasSteel,
      };
    case 'used':
      return {
        ...state,
        ...{ foot: null, picks: {}, line: null, spans: {} },
        ...{ declined: false, feetSeen: false },
      };
    case 'open_more':
      return footOpened(state, { kind: 'more' });
    case 'open_notes':
      return { ...state, foot: { kind: 'notes', from: notesFrom(state.foot, event.overCard) } };
    case 'open_view':
      return footOpened(state, { kind: event.view });
    case 'open_weather':
      return footOpened(state, { kind: 'weather' });
    case 'open_walks':
      return footOpened(state, { kind: 'walks' });
    case 'open_own':
      return footOpened(state, { kind: event.part });
    case 'close':
      return state.foot === null ? state : { ...state, foot: structureFootUnder(state.foot) };
    case 'retry':
      return { ...state, tries: state.tries + 1 };
    case 'go_without':
      return { ...state, foot: null, declined: true };
    case 'leave':
      return state.foot === null ? state : { ...state, foot: null };
    case 'walked':
      return state.foot !== null && WALKED_FEET.has(state.foot.kind)
        ? { ...state, foot: null }
        : state;
    case 'sizes':
      return { ...state, sizes: !state.sizes };
    case 'pick_part':
      return partPicked(state, event.pick);
    case 'open_number':
      return { ...state, foot: { kind: 'number', row: event.row, number: event.number } };
    case 'open_leg': {
      // Height is the row's own number, so its switch starts on the row; a shape on the leg tapped.
      const { pick, kgFrom } = event;
      const foot: StructureFoot =
        event.sheet === 'height'
          ? { kind: 'leg', sheet: 'height', pick, scope: 'row', kgFrom }
          : { kind: 'leg', sheet: 'shape', pick, scope: 'part', kgFrom };
      return { ...state, foot };
    }
    case 'scope':
      return withScope(state, event.scope);
    case 'place':
      return { ...state, foot: { kind: 'place', pick: event.pick } };
    case 'leg_out':
      return {
        ...state,
        foot: event.said === null ? null : { kind: 'leg_out', pick: event.pick, said: event.said },
      };
    default:
      return steelHandAfter(state, event);
  }
}
