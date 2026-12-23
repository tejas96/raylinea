import type { FactPath, StringOnBox, WirePlace, WiringAir } from './wiring';
import type { BatteryPick } from './wiring-battery-choices';
import type { InHand } from './wiring-hand-things';
import type { BoxId, CableName, ModelId, StringId } from './wiring-ids';

/**
 * The Wiring step's own state (`T-M05-006`): what stands at its foot and what is picked there. The
 * design's changes are the `wiring-hand-*` files'; this holds only what the screen shows. With no wiring
 * yet the offer stands there by itself, until × puts it aside: one Undo of the yes brings it back.
 */

/** A number a person slides or types. */
export type WiringNumber =
  | { readonly of: 'cold' }
  | { readonly of: 'export' }
  /** Metres of cable inside the room an inverter stands in. */
  | { readonly of: 'inside'; readonly box: BoxId }
  /** A number the datasheet of a model does not give. */
  | { readonly of: 'fact'; readonly model: ModelId; readonly path: FactPath };

/** What a new share of the roof was asked for: it waits while a person says what of their own work stays. */
export type RenewFor =
  /** `onMeter`: a house that was wired without one has a meter after all. */
  | { readonly to: 'offer'; readonly onMeter?: true }
  | { readonly to: 'share' }
  /** So many inverters, of the size that fits the number; `same`: one more of the ones that stand. */
  | { readonly to: 'count'; readonly count: number; readonly same?: true }
  /** So many of a model for the whole roof; with `one`, that inverter alone changes. */
  | {
      readonly to: 'model';
      readonly key: string;
      readonly count: number;
      readonly one: BoxId | null;
    }
  /** Small inverters of a model for the whole roof, or only for the panels on no string (`free`). */
  | { readonly to: 'small'; readonly key: string; readonly free: boolean }
  /** One inverter goes, and the others take its panels. */
  | { readonly to: 'without'; readonly box: BoxId }
  /** A new offer for fewer panels: no string stays as it is. */
  | { readonly to: 'fewer'; readonly panels: number };

export type WiringFoot =
  /** `met`: a person touched it on the house, so they see where it lies. */
  | { readonly kind: 'string'; readonly string: StringId; readonly met?: true }
  | { readonly kind: 'shade'; readonly string: StringId }
  | {
      readonly kind:
        | 'strings'
        | 'checks'
        /** Whether a diesel set stands on the site. */
        | 'diesel'
        | 'earth'
        | 'free'
        | 'faults'
        | 'load'
        /** Which meter the house has, and what to do where one phase is too small for the roof. */
        | 'meter'
        | 'phases';
    }
  /** `near`: the one a person touched on the house, so they stay where it lies. */
  | { readonly kind: 'boxes'; readonly near?: BoxId }
  | { readonly kind: 'box' | 'remove'; readonly box: BoxId }
  /** The inverters of one board of a big site, from 0. */
  | { readonly kind: 'board'; readonly board: number }
  /**
   * What still runs in a power cut, and all batteries of the catalog for it. `box` null: at the AC board of
   * small inverters alone, or of an offer off the grid. `pick` null: nobody pressed yet, `'none'`: no battery.
   */
  | {
      readonly kind: 'battery' | 'batteries';
      readonly box: BoxId | null;
      readonly pick: BatteryPick | 'none' | null;
    }
  /** A battery that needs an inverter with a port for it. */
  | { readonly kind: 'hybrid'; readonly box: BoxId; readonly pick: BatteryPick }
  /** Each panel needs a part here that shuts it off. */
  | { readonly kind: 'shut_off' }
  /** All inverters of the catalog: for the whole roof, or for one of several (`one`). */
  | { readonly kind: 'models'; readonly one: BoxId | null }
  /** A free place on an input: a string comes to it. */
  | { readonly kind: 'place'; readonly to: StringOnBox }
  /** A thing in hand: it goes where a finger drags it or taps. */
  | { readonly kind: 'move'; readonly thing: InHand }
  | { readonly kind: 'cable'; readonly cable: CableName }
  | { readonly kind: 'number'; readonly number: WiringNumber }
  /** Strings made by hand stand, and a new share would take them: which stay. */
  | { readonly kind: 'renew'; readonly then: RenewFor };

/**
 * The wiring looked at on the offer: the studio's best, the one with a spare, or one from the list; of
 * small inverters `count` is one for each panel or each few.
 */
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
  /** No line comes to this house, as a person said on the offer; `null`: as the wiring that stands has it. */
  readonly offGrid: boolean | null;
  /** The battery looked at on an offer off the grid; `null`: the studio's own. */
  readonly battery: BatteryPick | null;
  /**
   * The meter's question: `first` stands by itself before the first wiring; × makes it `later`, and the
   * offer guesses its phases; a press on the offer's last number makes it `asked`.
   */
  readonly phaseAsk: 'first' | 'later' | 'asked';
  /** The string that got a part under its panels in shade just now: the bar says it once. */
  readonly won: StringId | null;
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
  offGrid: null,
  battery: null,
  phaseAsk: 'first',
  won: null,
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
  /** The air a person typed before the first yes; `null`: the station's again. */
  | { readonly type: 'air'; readonly air: Pick<WiringAir, 'coldC' | 'hotC'> | null }
  /** The meter as a person put it in an offer; `null`: where the studio itself would. */
  | { readonly type: 'meter'; readonly place: WirePlace | null }
  | { readonly type: 'phase_later' }
  /** Whether a line comes to the house: with none the offer brings a battery. */
  | { readonly type: 'off_grid'; readonly offGrid: boolean }
  | { readonly type: 'battery'; readonly pick: BatteryPick }
  | { readonly type: 'phase_asked' }
  /** Its panels in shade have a part under them now. */
  | { readonly type: 'won'; readonly string: StringId }
  /** The meter or the load was told and saved with the site: what asked for it closes. */
  | { readonly type: 'supply_told' }
  /** A thing touched on the house, or a place on the bar: it stands alone at the foot. */
  | { readonly type: 'open'; readonly foot: WiringFoot }
  /** A thing opened from the card that stands: × leads back to that card. */
  | { readonly type: 'over'; readonly foot: WiringFoot }
  /**
   * ×, Esc: the part on top closes, and what opened it comes back. `foot`: the one a person sees, for one
   * over it whose thing an Undo took is still in the list, and goes with it.
   */
  | { readonly type: 'close'; readonly foot?: WiringFoot | null }
  /** *Done*: the bar comes back, or the list of what to look at that the part was opened from. */
  | { readonly type: 'rest' }
  | { readonly type: 'retry' }
  /** Out of the step: what is open closes; × on the offer stays said. */
  | { readonly type: 'leave' };

const opened = (state: WiringStepState, feet: readonly WiringFoot[]): WiringStepState => {
  const top = feet.at(-1);
  const last = top?.kind === 'string' ? top.string : state.last;
  return { ...state, feet, last, won: null };
};

/** A card over the one that opened it; one of its kind that stands already is gone back to. */
function over({ feet }: WiringStepState, foot: WiringFoot): readonly WiringFoot[] {
  const at = feet.findIndex(({ kind }) => kind === foot.kind);
  return [...(at < 0 ? feet : feet.slice(0, at)), foot];
}

/** The lists a person goes down line by line: *Done* with one line is not done with the list. */
const LISTS: ReadonlySet<WiringFoot['kind']> = new Set(['checks', 'faults'] as const);
const rested = ({ feet }: WiringStepState): readonly WiringFoot[] =>
  feet.slice(0, feet.slice(0, -1).findLastIndex(({ kind }) => LISTS.has(kind)) + 1);

const CLOSED = {
  feet: [],
  renewing: false,
  pick: 'best',
  fewer: null,
  offGrid: null,
  battery: null,
} as const;

/** The parts that ask what the site's connection is, or for another one. */
const ASKS_SUPPLY: ReadonlySet<WiringFoot['kind']> = new Set(['meter', 'phases', 'load'] as const);

/** The state after an event; the same object where nothing changed. */
export function wiringStepAfter(state: WiringStepState, event: WiringStepEvent): WiringStepState {
  switch (event.type) {
    case 'choose':
      return { ...state, ...CLOSED, declined: false };
    case 'renew':
      // The meter told on an offer before is that offer's: this one starts from where it stands.
      // So is the question of the meter: it is asked again only where a person presses for it.
      return { ...state, ...CLOSED, renewing: true, meter: null, phaseAsk: 'first' };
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
      return { ...state, phaseAsk: 'later' };
    case 'off_grid':
      return { ...state, feet: [], pick: 'best', offGrid: event.offGrid, battery: null };
    case 'battery':
      return { ...state, feet: [], battery: event.pick };
    case 'phase_asked':
      return { ...state, phaseAsk: 'asked' };
    case 'won':
      return { ...state, feet: [], won: event.string };
    case 'supply_told':
      return { ...state, feet: state.feet.filter(({ kind }) => !ASKS_SUPPLY.has(kind)) };
    case 'open':
      return opened(state, [event.foot]);
    case 'over':
      return opened(state, over(state, event.foot));
    case 'close': {
      const seen = event.foot == null ? -1 : state.feet.indexOf(event.foot);
      const feet = state.feet.slice(0, seen);
      return state.feet.length === 0 ? state : { ...state, feet };
    }
    case 'rest':
      return state.feet.length === 0 && state.won === null
        ? state
        : { ...state, feet: rested(state), won: null };
    case 'retry':
      return { ...state, tries: state.tries + 1 };
    case 'leave':
      return state.feet.length === 0 && !state.renewing && state.won === null
        ? state
        : { ...state, ...CLOSED, won: null };
  }
}
