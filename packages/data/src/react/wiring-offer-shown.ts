import type { ModelLine, ModelRefusal, NoOffer, OfferPick } from '@raylinea/domain';
import type { BatteriesGo } from './wiring-ask-shown';
import type { AloneView } from './wiring-battery-shown';
import type { InverterNamed } from './wiring-inverter-name';
import type { FaultShown } from './wiring-parts-shown';

/** What the offer of the Wiring step shows, as values: the page says the words. */

/** Why a tile of the offer stands there: `half` and `most`, what still works where one stops. */
export type OfferWhy = 'best' | 'nearest' | 'half' | 'most' | 'picked';

export interface OfferTile extends InverterNamed {
  readonly pick: OfferPick;
  readonly count: number;
  readonly why: OfferWhy;
  readonly picked: boolean;
}

/** One model of the catalog for this roof: what each would carry, or why it is not for it. */
export type ModelRow = InverterNamed & {
  readonly key: string;
  readonly stock: 'out_of_stock' | 'discontinued' | null;
  readonly inUse: boolean;
  /** The one of the offer that stands on the roof now. */
  readonly picked: boolean;
  /** Another row has the same brand and size: only its model tells the two apart. */
  readonly twin: boolean;
} & (
    | {
        readonly fits: true;
        readonly count: number;
        readonly panels: readonly [number, number];
        /** Where one of several changes: the fewest and the most on the others then. */
        readonly others: readonly [number, number] | null;
        readonly left: number;
        /** How well they are filled. */
        readonly load: Extract<ModelLine, { readonly count: number }>['load'];
        /** Of small ones: their AC lines, and the most panels on one; `null` for others. */
        readonly lines: { readonly count: number; readonly longest: number } | null;
      }
    | { readonly fits: false; readonly why: ModelRefusal }
  );

/** The four numbers, from the sun to the meter. */
export interface OfferFigures {
  readonly panelKw: number;
  readonly strings: number;
  /** AC lines of small inverters. */
  readonly lines: number;
  readonly acKw: number;
  /** `null`: nobody told which meter it is, and the offer guesses. */
  readonly phases: 1 | 3 | null;
}

export type OfferState =
  /** The first answer is not in: the card is a skeleton. */
  | 'coming'
  | 'offered'
  /** Too few panels for a string: small inverters carry them, one under each (`E21`). */
  | 'few'
  /** Nothing of the catalog can be offered: `none` says why. */
  | 'none'
  | 'failed'
  /** No station is in reach: a person types the coldest dawn first. */
  | 'no_air';

/** What a person made themself that goes with the yes to an offer for fewer panels: its card names it. */
export interface OwnGoes {
  /** Their strings by their numbers, from 1. */
  readonly strings: readonly number[];
  /** The lines of legs a hand set on rows that go, 0 for other steel it changed; `null` where none goes. */
  readonly legLines: number | null;
  readonly batteries: BatteriesGo;
}

export interface OfferView {
  readonly state: OfferState;
  /** What stands is of the ask before: the numbers are quiet and the yes waits. */
  readonly working: boolean;
  /** It waits for the heights around the house, and not for the strings. */
  readonly heights: boolean;
  readonly panels: number;
  /** Panels that come off with the yes: an offer for fewer. */
  readonly off: number;
  /** What a person made themself that goes with them; `null`: nothing. */
  readonly own: OwnGoes | null;
  /** It stands over a wiring that stays until the yes. */
  readonly over: boolean;
  /** The panels were laid anew, and no string was left. */
  readonly bare: boolean;
  readonly tiles: readonly OfferTile[];
  /** The inverters of the catalog; `null` until it is read. */
  readonly all: number | null;
  readonly figures: OfferFigures | null;
  /** The one thing to know before the yes. */
  readonly note: FaultShown | null;
  /** A press on it opens where a person puts it right before the yes. */
  readonly noteOpens: boolean;
  /** No line comes to the house: which battery runs it (`E42`). */
  readonly alone: AloneView | null;
  readonly none: {
    readonly why: NoOffer;
    /** The fewest panels an inverter needs, for `too_few`; else 0. */
    readonly least: number;
    /** They face one way, as a string asks. */
    readonly oneWay: boolean;
    readonly near: readonly ModelRow[];
    /** So many panels hang on one small inverter of the offer; 1 without that offer. */
    readonly each: number;
  } | null;
}
