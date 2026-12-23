import type { GroundPoint } from './ground';
import type { GroundShape, RoofTakesNone, RowDraft } from './panel-layout';
import type { StoodThing } from './wiring-things';

/**
 * Why one place on a roof is empty (`T-M05-004`, S6 to S8), as plain values: what keeps panels off it,
 * and the ground it takes. What a button can change there is worked out beside it.
 */
export type EmptyReason =
  /** The whole roof holds no panel. */
  | { readonly kind: 'none'; readonly why: RoofTakesNone }
  /**
   * A side of a sloped roof that is off: `percent` of what the best side gets; a point inside each side
   * that is still off once this one is on.
   */
  | {
      readonly kind: 'side_off';
      readonly percent: number;
      readonly others: readonly GroundPoint[];
    }
  /** `fixed`: a ridge, a hip or a valley, whose gap the market gives; no roof has its own. */
  | { readonly kind: 'edge'; readonly gapM: number; readonly fixed: boolean }
  /** The spare beside a side that was traced from a photo. */
  | { readonly kind: 'photo'; readonly side: number; readonly spareM: number }
  /** The gap round a room or a roof that stands on this one, by its id. */
  | { readonly kind: 'wall'; readonly roof: string; readonly gapM: number }
  /** `overM`: how high a row must stand to go over it; `null` where none may. */
  | {
      readonly kind: 'thing';
      readonly thing: string;
      readonly gapM: number;
      readonly overM: number | null;
    }
  /** It must stay open to the sky. */
  | { readonly kind: 'opening'; readonly thing: string }
  /** The clear path in front of the stairs; or the place a person showed. */
  | { readonly kind: 'stairs' }
  | { readonly kind: 'way_up' }
  | { readonly kind: 'shed'; readonly roof: string }
  | { readonly kind: 'free'; readonly area: string }
  | { readonly kind: 'rod'; readonly rod: string }
  /** An inverter or a battery stands there. */
  | { readonly kind: StoodThing['of']; readonly stood: StoodThing }
  /** A person walks here: between two rows, or on a way across them. */
  | { readonly kind: 'walk' }
  /** The strip behind a row, kept free of its winter shade. */
  | { readonly kind: 'winter' }
  | { readonly kind: 'shade'; readonly percent: number }
  /** Nothing is in the way; `one`: a panel alone that fits there, `null` where not one does. */
  | { readonly kind: 'open'; readonly one: RowDraft | null };

export interface EmptyPlace {
  /** The roof, by id. */
  readonly on: string;
  readonly at: GroundPoint;
  readonly reason: EmptyReason;
  /** The ground that lights up. */
  readonly ground: readonly GroundShape[];
}
