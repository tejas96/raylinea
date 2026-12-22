import type { OfferPick } from '@raylinea/domain';
import type { ModelRefusal, NoOffer, NotLaid } from '@raylinea/domain/studio-kernel';
import type { FaultShown } from './wiring-parts-shown';

/** What the offer of the Wiring step shows (`T-M05-006`), as values: the page says the words. */

/** An inverter's name as a person reads it, and its kW. */
export interface InverterNamed {
  readonly brand: string;
  readonly model: string;
  readonly kw: number | null;
}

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
        /** Bigger than this roof needs. */
        readonly big: boolean;
        readonly over: boolean;
      }
    | { readonly fits: false; readonly why: ModelRefusal }
  );

/** The four numbers, from the sun to the meter. */
export interface OfferFigures {
  readonly panelKw: number;
  readonly strings: number;
  readonly acKw: number;
  /** `null`: nobody told which meter it is, and the offer guesses. */
  readonly phases: 1 | 3 | null;
}

export type OfferState =
  /** The first answer is not in: the card is a skeleton. */
  | 'coming'
  | 'offered'
  /** Nothing of the catalog can be offered: `none` says why. */
  | 'none'
  | 'failed'
  /** No station is in reach: a person types the coldest dawn first. */
  | 'no_air';

export interface OfferView {
  readonly state: OfferState;
  /** What stands is of the ask before: the numbers are quiet and the yes waits. */
  readonly working: boolean;
  readonly panels: number;
  /** Panels that come off with the yes: an offer for fewer. */
  readonly off: number;
  /** It stands over a wiring that stays until the yes. */
  readonly over: boolean;
  readonly tiles: readonly OfferTile[];
  /** The inverters of the catalog. */
  readonly all: number;
  readonly figures: OfferFigures | null;
  /** The one thing to know before the yes. */
  readonly note: FaultShown | null;
  /** A press on it opens where a person puts it right before the yes. */
  readonly noteOpens: boolean;
  readonly none: {
    readonly why: NoOffer | NotLaid;
    readonly least: number | null;
    readonly near: readonly ModelRow[];
  } | null;
}
