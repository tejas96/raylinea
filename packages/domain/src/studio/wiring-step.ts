import type { FactPath, StringOnBox, WirePlace, WiringAir } from './wiring';
import type { WiredThing } from './wiring-hand-things';
import type { BoxId, CableName, ModelId, StringId } from './wiring-ids';

/**
 * The Wiring step's own state (`T-M05-006`): what stands at its foot and what is picked there. The
 * design's changes are the `wiring-hand-*` files'; this holds only what the screen shows. With no wiring
 * yet the offer stands there by itself, until × puts it aside: one Undo of the yes brings it back.
 */

/** A number a person slides or types. */
export type WiringNumber =
  | { readonly of: 'cold' }
  | { readonly of: 'hot' }
  | { readonly of: 'export' }
  /** Metres of cable inside the room an inverter stands in. */
  | { readonly of: 'inside'; readonly box: BoxId }
  /** A number the datasheet of a model does not give. */
  | { readonly of: 'fact'; readonly model: ModelId; readonly path: FactPath };

/** What a new share of the roof was asked for: it waits while a person says what of their own work stays. */
export type RenewFor =
  | { readonly to: 'offer' }
  | { readonly to: 'share' }
  | { readonly to: 'count'; readonly count: number }
  /** So many of a model for the whole roof; with `one`, that inverter alone changes. */
  | {
      readonly to: 'model';
      readonly key: string;
      readonly count: number;
      readonly one: BoxId | null;
    }
  /** One inverter goes, and the others take its panels. */
  | { readonly to: 'without'; readonly box: BoxId };

export type WiringFoot =
  | { readonly kind: 'string'; readonly string: StringId }
  | {
      readonly kind:
        | 'strings'
        | 'boxes'
        | 'checks'
        /** Whether a diesel set stands on the site. */
        | 'diesel'
        | 'earth'
        | 'free'
        | 'faults'
        | 'load'
        | 'phases';
    }
  | { readonly kind: 'box' | 'remove'; readonly box: BoxId }
  /** All inverters of the catalog: for the whole roof, or for one of several (`one`). */
  | { readonly kind: 'models'; readonly one: BoxId | null }
  /** A free place on an input: a string comes to it. */
  | { readonly kind: 'place'; readonly to: StringOnBox }
  /** A thing in hand: it goes where a finger drags it or taps. */
  | { readonly kind: 'move'; readonly thing: WiredThing | { readonly of: 'all' } }
  | { readonly kind: 'cable'; readonly cable: CableName }
  | { readonly kind: 'number'; readonly number: WiringNumber }
  /** Strings made by hand stand, and a new share would take them: which stay. */
  | { readonly kind: 'renew'; readonly then: RenewFor };

/** The wiring looked at on the offer: the studio's best, the one with a spare, or one from the list. */
export type OfferPick = 'best' | 'spare' | { readonly key: string; readonly count: number };

export interface WiringStepState {
  /** What stands over the bar, the top one last; none: the bar, or with no wiring the offer. */
  readonly feet: readonly WiringFoot[];
  /** × on the first offer: no wiring, nothing saved, until *Choose wiring*. */
  readonly declined: boolean;
  /** A new offer over the wiring that stands, which stays until its yes. */
  readonly renewing: boolean;
  readonly pick: OfferPick;
  /** Where a person says the meter is, before the first wiring: the offer is laid from there. */
  readonly meter: WirePlace | null;
  /** The coldest and the hottest air a person typed where no station is near, before the first wiring. */
  readonly air: Pick<WiringAir, 'coldC' | 'hotC'> | null;
  /**
   * The offer is for so many panels, and the others come off with its yes: a meter or a bill that takes no
   * more. `null`: all of them.
   */
  readonly fewer: number | null;
  /** × on the meter's question: the offer guesses its phases, and its last number asks again. */
  readonly phaseLater: boolean;
  /** How many times *Try again* was pressed: each asks the maker anew. */
  readonly tries: number;
  /** The string last in hand: *Cable* on the bar opens its cable. */
  readonly last: StringId | null;
}

export const WIRING_STEP_START: WiringStepState = {
  feet: [],
  declined: false,
  renewing: false,
  pick: 'best',
  meter: null,
  air: null,
  fewer: null,
  phaseLater: false,
  tries: 0,
  last: null,
};

export type WiringStepEvent =
  /** *Choose wiring*. */
  | { readonly type: 'choose' }
  /** *New wiring*, over the one that stands. */
  | { readonly type: 'renew' }
  /** An offer for fewer panels: the ones that come off go with its yes. */
  | { readonly type: 'fewer'; readonly panels: number }
  /** × on the offer: the old wiring stands as it was, or there is none. */
  | { readonly type: 'offer_closed' }
  | { readonly type: 'pick'; readonly pick: OfferPick }
  /** The yes was saved. */
  | { readonly type: 'taken' }
  | { readonly type: 'air'; readonly air: Pick<WiringAir, 'coldC' | 'hotC'> }
  | { readonly type: 'meter'; readonly place: WirePlace }
  | { readonly type: 'phase_later' }
  | { readonly type: 'phase_asked' }
  /** A thing touched on the house, or a place on the bar: it stands alone at the foot. */
  | { readonly type: 'open'; readonly foot: WiringFoot }
  /** A thing opened from the card that stands: × leads back to that card. */
  | { readonly type: 'over'; readonly foot: WiringFoot }
  /** ×, Esc: the part on top closes, and what opened it comes back. */
  | { readonly type: 'close' }
  /** *Done*: the bar comes back. */
  | { readonly type: 'rest' }
  | { readonly type: 'retry' }
  /** Out of the step: what is open closes; × on the offer stays said. */
  | { readonly type: 'leave' };

const opened = (state: WiringStepState, feet: readonly WiringFoot[]): WiringStepState => {
  const top = feet.at(-1);
  return { ...state, feet, last: top?.kind === 'string' ? top.string : state.last };
};

/** A card over the one that opened it; the same kind again takes that one's place. */
const over = ({ feet }: WiringStepState, foot: WiringFoot): readonly WiringFoot[] =>
  feet.at(-1)?.kind === foot.kind ? [...feet.slice(0, -1), foot] : [...feet, foot];

const CLOSED = { feet: [], renewing: false, pick: 'best', fewer: null } as const;

/** The state after an event; the same object where nothing changed. */
export function wiringStepAfter(state: WiringStepState, event: WiringStepEvent): WiringStepState {
  switch (event.type) {
    case 'choose':
      return { ...state, ...CLOSED, declined: false };
    case 'renew':
      return { ...state, ...CLOSED, renewing: true };
    case 'fewer':
      return { ...state, ...CLOSED, declined: false, renewing: true, fewer: event.panels };
    case 'offer_closed':
      return { ...state, ...CLOSED, declined: state.declined || !state.renewing };
    case 'pick':
      return { ...state, feet: [], pick: event.pick };
    case 'taken':
      return { ...state, ...CLOSED, declined: false };
    case 'air':
      return { ...state, air: event.air };
    case 'meter':
      return { ...state, meter: event.place };
    case 'phase_later':
      return { ...state, phaseLater: true };
    case 'phase_asked':
      return { ...state, phaseLater: false };
    case 'open':
      return opened(state, [event.foot]);
    case 'over':
      return opened(state, over(state, event.foot));
    case 'close':
      return state.feet.length === 0 ? state : { ...state, feet: state.feet.slice(0, -1) };
    case 'rest':
      return state.feet.length === 0 ? state : { ...state, feet: [] };
    case 'retry':
      return { ...state, tries: state.tries + 1 };
    case 'leave':
      return state.feet.length === 0 && !state.renewing ? state : { ...state, ...CLOSED };
  }
}
