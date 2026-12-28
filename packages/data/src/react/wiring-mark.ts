import type { Earthed, GroundPoint, InHand, ModelPoint, StringId } from '@raylinea/domain';
import type { PanelSpot } from './panel-spots';
import type { BoxDrawn, DrawnTone, ThingDrawn, WiringDrawn } from './wiring-drawn';

/** An inverter as its tag names it. */
export interface BoxTagged extends Pick<BoxDrawn, 'id' | 'nth' | 'kw'> {
  /** It goes inside the house. */
  readonly inside: boolean;
}

/** What a mark over the house says: the page has the words. */
export type WiringMarkSaid =
  | { readonly of: 'string'; readonly id: StringId; readonly nth: number; readonly panels: number }
  /** A panel's place in the string in hand; the first and the last carry the cable. */
  | { readonly of: 'panel'; readonly nth: number; readonly end: boolean }
  | { readonly of: 'free'; readonly panels: number }
  /**
   * One inverter, or those that stand too close to tell apart; `all` of the design. `number`: its number
   * alone, on its case, where the tags with their size would not stand beside each other.
   */
  | {
      readonly of: 'box';
      readonly boxes: readonly BoxTagged[];
      readonly all: number;
      /** The one it stands over goes inside: it hangs on no wall that a person sees. */
      readonly inside: boolean;
      readonly number: boolean;
      /** Some others share one tag: this one is told by its name, for "8 · 20 kW" beside "7 × 20 kW" reads as 15. */
      readonly beside: boolean;
    }
  | {
      readonly of: 'thing';
      readonly what: ThingDrawn['what'];
      /** What a press takes in hand; `null` of a thing the design does not have yet. */
      readonly thing: InHand | null;
      readonly guess: boolean;
      readonly holds: ThingDrawn['holds'];
    }
  | { readonly of: 'dot'; readonly nth: number }
  | { readonly of: 'pit'; readonly earthed: Earthed }
  | { readonly of: 'sun'; readonly hours: number }
  /** On each panel with a small part under it. */
  | { readonly of: 'part' }
  /** Over the first panel in shade, while the card about them stands. */
  | { readonly of: 'shade' }
  /** The thing that a note of the signs is about, by its name. */
  | { readonly of: 'pin'; readonly name: string }
  | { readonly of: 'no'; readonly why: NonNullable<WiringDrawn['no']>['why'] };

export interface WiringMark {
  readonly key: string;
  readonly said: WiringMarkSaid;
  readonly at: ModelPoint;
  /** Other places on its own thing, where one of its neighbours has the first: along the panels of its string. */
  readonly also: readonly ModelPoint[];
  /** The panels it speaks of: it stands over them all, never on one. */
  readonly clear: readonly ModelPoint[];
  /** The middle of an inverter's case, where its number alone stands. */
  readonly face: ModelPoint | null;
  /** On a wall: it shows only to an eye before the wall. */
  readonly out: GroundPoint | null;
  readonly tone: DrawnTone;
  readonly picked: boolean;
  /** A name that shows only where its thing is this tall on the screen; `null` shows from far too. */
  readonly nearM: number | null;
  /** A press on it opens its part now; else the press goes to the house. */
  readonly opens: boolean;
}

/** Where each panel lies, by its key. */
export type Spots = ReadonlyMap<string, PanelSpot>;
export type Laid = Omit<WiringMark, 'opens'>;
type Bare = Omit<Laid, 'key' | 'said' | 'at'>;
export const BARE: Bare = {
  also: [],
  clear: [],
  face: null,
  out: null,
  tone: null,
  picked: false,
  nearM: null,
};
