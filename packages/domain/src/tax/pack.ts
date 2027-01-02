import type { PackLabel } from '../format/languages';
import type { OfficialNumber } from '../identity/pack';
import type { BasisPoints } from '../money/basis-points';

/**
 * `pack.tax` — the market's tax scheme as scheme-neutral structure. The scheme's own words (`GST`,
 * `CGST`, `IN_GST`) appear only as VALUES here, never as a field, a column or a line of copy
 * anywhere else.
 */

/**
 * How rates attach. `per_line_rate`: every line carries its own rate and the document's tax is the
 * sum of the lines. `document_level`: one rate on the document's taxable total.
 */
export const TAX_STRATEGIES = ['per_line_rate', 'document_level'] as const;
export type TaxStrategy = (typeof TAX_STRATEGIES)[number];

/** One component of the tax a line carries, and the part of the line's rate it takes. */
export interface TaxComponentShare {
  /** The scheme's own code — `CGST`. Printed as is: a statutory name is never translated. */
  readonly code: string;
  /** Parts of the rate, out of the sum of parts in its list. CGST and SGST take 1 each of 2. */
  readonly parts: number;
}

/**
 * Where the scheme splits tax by place: the components a line carries when the
 * supplier and the recipient sit in the same place, and when they do not. A scheme that never
 * splits declares the same single component on both sides.
 */
export interface PlaceOfSupplyRule {
  readonly samePlace: readonly TaxComponentShare[];
  readonly differentPlace: readonly TaxComponentShare[];
}

/** A rate of the scheme, by its permanent id, from a day on. A rate that changed is a second line. */
export interface TaxRate {
  readonly id: string;
  readonly name: PackLabel;
  readonly rate: BasisPoints;
  /** `YYYY-MM-DD`, both ends included. */
  readonly from: string;
  readonly until: string | null;
}

/** One contract that the law splits into parts with their own rates, whatever each part really cost. */
export interface TaxMix {
  readonly id: string;
  readonly from: string;
  readonly until: string | null;
  readonly parts: readonly { readonly rateId: string; readonly share: BasisPoints }[];
}

/** What a region takes, for an estimate. The rate of a bill comes from the address, never from here. */
export interface RegionTax {
  readonly region: string;
  /** In thousandths of a percent, finer than a basis point: `6875` is 6.875%. */
  readonly rate: number;
  /** What its towns and counties add, on average, in the same unit. */
  readonly localAverage: number;
  /** Whether a system on a home is free of it. `partlyFree`: of the region's part alone, or without the battery. */
  readonly homeSolar: 'taxed' | 'free' | 'partlyFree';
}

export interface TaxPack {
  /** The scheme's identifier — `GST`. A value, never a field name. */
  readonly scheme: string;
  readonly strategy: TaxStrategy;
  /** The numbers by which a tax office knows a company; the first is the one a customer sees. */
  readonly registrationTypes: readonly OfficialNumber[];
  readonly placeOfSupply: PlaceOfSupplyRule;
  readonly rates: readonly TaxRate[];
  readonly mixes: readonly TaxMix[];
  /** Empty where the whole country takes the same. */
  readonly byRegion: readonly RegionTax[];
  /** The month the statutory financial year opens. */
  readonly fiscalYearStartMonth: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
}
