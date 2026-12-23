import { type MinorUnits, minorUnits } from '../money/minor-units';
import type { SystemType } from '../proposals/system-type';
import type { DealSegment } from '../tenancy/segment';

/**
 * `pack.subsidy` — the market's public-money incentive model, possibly none. The
 * scheme's own words (`PM Surya Ghar`, `DCR`) appear only as VALUES here, never as a field, a
 * column or a line of copy anywhere else. `subsidy/amount.ts` is the maths that reads this and
 * `subsidy/path.ts` the two rules that are not maths; proposals consumes the computed amount into
 * the payable and runs the component gate, projects the claim stage and the checklist row.
 *
 * The model is INJECTED CONFIGURATION, so a slab revision is a pack-data update that takes the
 * next pack version and self-stales the outputs computed under the old one.
 * Nothing here is tenant-editable: no manual slab entry exists anywhere in the
 * product.
 */

/**
 * One rung of the capacity ladder: `perKw` for the next `kw` of system capacity. Rungs are read
 * in order and capacity past the last rung earns nothing, so the scheme's headline cap is the
 * SUM of the ladder and is never authored beside it — two numbers for one fact drift apart the
 * first time one of them is revised.
 */
export interface CapacitySlab {
  /** Width of the rung in kWp, not the capacity it ends at. */
  readonly kw: number;
  readonly perKw: MinorUnits;
}

/**
 * A geography's own ladder, added on top of the market's (the IN
 * state axis). Same shape as the market ladder because it is computed by the same
 * function — one formula, applied twice.
 */
export interface RegionalTopUp {
  /** The market's own administrative-area code, matched against the deal's. */
  readonly region: string;
  readonly slabs: readonly CapacitySlab[];
}

/** Who and what the incentive reaches. Geography is the top-up table's own dimension. */
export interface SubsidyEligibility {
  readonly segments: readonly DealSegment[];
  /**
   * Scheme keys from `pack.certification-schemes` that every component on a
   * subsidy-path output must carry. The gate that fails a non-conforming one is proposals';
   * this pack supplies the rule, and an empty list means the path gates on nothing.
   *
   * A key here that the market never declared would gate on nothing and pass every
   * non-conforming component silently. Open sets cannot be tied by a type, so
   * `undeclaredSchemes` is the read that ties them.
   */
  readonly requiredSchemes: readonly string[];
  /**
   * The system types the incentive reaches: a type outside the list is not offered the
   * incentive at all. A pack stored before the list existed reads as every type.
   */
  readonly systemTypes: readonly SystemType[];
}

/**
 * Who the incentive is paid to. Paid to the `customer`, it never lowers what the customer
 * pays the company: the payable, the payment plan and the Won value are the full amount, and the
 * incentive shows beside them as information. Paid to the `company`, it comes off the payable.
 */
export const INCENTIVE_RECEIVERS = ['customer', 'company'] as const;
export type IncentiveReceiver = (typeof INCENTIVE_RECEIVERS)[number];

/** When the canonical incentive-claim stage may be skipped in this market. */
export interface IncentiveStage {
  /** A project with no incentive skips it in every market, so that case is not pack data. */
  readonly skippableForSegments: readonly DealSegment[];
}

/**
 * A market that runs no public-money incentive. The claim stage is skippable market-wide and
 * subsidy rows leave checklists and computations — all of it read off this one
 * declaration, so a market declaring none carries no empty ladders to misread.
 */
export interface NoSubsidy {
  readonly offered: false;
}

export interface SubsidyModel {
  readonly offered: true;
  /** The scheme's identifier — `PM Surya Ghar`. A value, never a field name. */
  readonly scheme: string;
  readonly eligibility: SubsidyEligibility;
  /** Who receives the money. A pack stored before the fact existed reads `customer`. */
  readonly paidTo: IncentiveReceiver;
  readonly slabs: readonly CapacitySlab[];
  readonly regionalTopUps: readonly RegionalTopUp[];
  readonly incentiveStage: IncentiveStage;
}

export type SubsidyPack = NoSubsidy | SubsidyModel;

/**
 * India — PM Surya Ghar, residential rooftop. The ladder's own sum is the scheme's
 * ₹78,000 headline: ₹30,000 × 2 kW plus ₹18,000 × 1 kW, with the fourth kW and every kW after
 * it earning nothing. Values in paise, the currency's minor unit.
 *
 * `regionalTopUps` is authored EMPTY. The rule names a state dimension and the suite carries no
 * state's figures, so the axis exists and grants nothing until a state's own ladder is authored
 * as the pack-data update the rule makes it.
 */
export const IN_SUBSIDY: SubsidyModel = {
  offered: true,
  scheme: 'PM Surya Ghar',
  eligibility: {
    /** Residential rooftop; a commercial deal is outside the scheme. */
    segments: ['residential'],
    /** The subsidy path requires DCR-compliant components. */
    requiredSchemes: ['DCR'],
    /** A rooftop system that feeds the grid; an off-grid system is outside the scheme. */
    systemTypes: ['on_grid', 'hybrid'],
  },
  /** The government pays the homeowner after commissioning (owner ruling 2026-11-13). */
  paidTo: 'customer',
  slabs: [
    { kw: 2, perKw: minorUnits(3_000_000) },
    { kw: 1, perKw: minorUnits(1_800_000) },
  ],
  regionalTopUps: [],
  /** The claim stage applies in IN and commercial projects skip it. */
  incentiveStage: { skippableForSegments: ['commercial'] },
};
