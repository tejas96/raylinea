import type { MinorUnits } from '../money/minor-units';
import type { HouseSeen } from './house-pictures';

/** The design a proposal stands on, as step 3's card shows it: what the view model works out and the words say. */

/** One model the design put in the proposal: how many, and its size in W, kW or kWh. */
export interface DesignPartShown {
  readonly brand: string;
  readonly count: number | null;
  readonly size: number | null;
}

/** How a price stands beside the one the BOM makes. `Use`: what goes with a price that can be taken. */
export type DesignPriceShown<Use = unknown> =
  | { readonly kind: 'same' }
  /** Another one stands, or none: the BOM's can be taken. */
  | ({ readonly kind: 'other'; readonly amount: MinorUnits } & Use)
  /** The BOM makes none, and none is typed. `why`: a reason of a later release is one this app cannot name. */
  | {
      readonly kind: 'waits';
      readonly waits: { readonly why: string; readonly lines: number | null };
    };

export interface DesignCardShown<Use = unknown> {
  readonly version: number;
  /** The design is not as it was in that version. */
  readonly changed: boolean;
  /** Its house in a picture; `null` for none. */
  readonly house: HouseSeen | null;
  readonly capacityKw: number;
  readonly panels: readonly DesignPartShown[];
  readonly inverters: readonly DesignPartShown[];
  readonly batteries: readonly DesignPartShown[];
  readonly yearlyKwh: number | null;
  /** By the names the customer reads. */
  readonly extras: readonly string[];
  /** The size that stands in the proposal: a person may have typed another. */
  readonly standsKw: number | null;
  readonly price: DesignPriceShown<Use> | null;
  readonly batteryPrice: DesignPriceShown<Use> | null;
}
