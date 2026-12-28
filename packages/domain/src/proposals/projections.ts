import { madeInYear } from '../format/energy-facts';
import type { EnergySource } from '../format/energy-source';
import type { Freshness } from '../format/freshness';
import { MONTHS_PER_YEAR } from '../format/month';
import type { FormatPack } from '../format/pack';
import type { ProjectionAssumptions } from '../format/projection';
import { type QualifiedAmount, qualifyMinorUnits } from '../format/qualified';
import { type BasisPoints, shareOfBasisPoints } from '../money/basis-points';
import {
  amountForQuantity,
  type MinorUnits,
  minorUnits,
  sumMinorUnits,
  wholeMajorUnits,
} from '../money/minor-units';
import type { EmiFields, FinancialFields, MonthlyFigures } from './field-set';

/**
 * A proposal's projections: what the system saves, when it pays for
 * itself, and what an EMI would be. Each is a projection — never money owed, earned or promised —
 * and travels with the assumptions it rests on. Server-only: every figure here is worked out.
 */

export interface SavingsInput {
  readonly formats: FormatPack;
  /** The system's kWh for each month of its first year (`systemMonthlyKwh`). */
  readonly monthlyKwh: MonthlyFigures;
  /** How much less it makes each year than in the year before; `null` where no design says it. */
  readonly yearlyFall: BasisPoints | null;
  readonly source: EnergySource | null;
  readonly financials: FinancialFields & { readonly tariffPerKwh: MinorUnits };
  /** The lead's monthly bill; `null` where it is not known, and then nothing caps the saving. */
  readonly monthlyBill: MinorUnits | null;
  /** What one exported unit earns (`formats.proposal.exportRatePerKwh`). */
  readonly exportRatePerKwh: MinorUnits;
  /** What the system costs the customer once the incentive reaches them. */
  readonly netCost: MinorUnits;
  /** The incentive the net cost already counts; `null` for none. */
  readonly incentive: MinorUnits | null;
  readonly freshness: Freshness | null;
}

export interface ProposalSavings {
  readonly yearly: MinorUnits;
  /** A twelfth of the year — the figure the customer reads first. */
  readonly monthly: MinorUnits;
  /** The bill left after an average month's saving; `null` where the bill is not known. */
  readonly billWithSolar: MinorUnits | null;
  /** The saving summed over the horizon, the tariff rising and the panels making less each year. */
  readonly lifetime: MinorUnits;
  /** The saving to date at the end of each year of the horizon — the curve the net cost crosses. */
  readonly cumulative: readonly MinorUnits[];
  /** Years until the saving to date reaches the net cost; `null` where nothing is saved. */
  readonly paybackYears: number | null;
  readonly assumptions: ProjectionAssumptions;
  readonly figures: {
    readonly yearly: QualifiedAmount;
    readonly monthly: QualifiedAmount;
    readonly lifetime: QualifiedAmount;
  };
}

/**
 * The units a bill pays for at one tariff; `null` at a tariff of nothing. A proposal's saving is capped
 * by it at the tariff typed there; a design reads a home's bill by its power company's own steps where
 * they are known (`home-bill.ts`), and any other by this.
 */
export function unitsOfBill(bill: MinorUnits, tariffPerKwh: MinorUnits): number | null {
  return tariffPerKwh <= 0 ? null : bill / tariffPerKwh;
}

/**
 * One month's saving: the units used on site at the tariff, the rest at the export
 * rate, and never more than the bill where the bill is known — a system cannot save what was never
 * being paid.
 */
function monthSaving(input: SavingsInput, kwh: number): MinorUnits {
  const { tariffPerKwh } = input.financials;
  const { monthlyBill } = input;
  const billed = monthlyBill === null ? null : unitsOfBill(monthlyBill, tariffPerKwh);
  if (monthlyBill === null || billed === null) return amountForQuantity(tariffPerKwh, kwh);
  const usedOnSite = Math.min(kwh, billed);
  const earned = sumMinorUnits([
    amountForQuantity(tariffPerKwh, usedOnSite),
    amountForQuantity(input.exportRatePerKwh, kwh - usedOnSite),
  ]);
  return earned > monthlyBill ? monthlyBill : earned;
}

/** A year's saving at today's tariff, with this share of the first year's kWh still made. */
const yearSaving = (input: SavingsInput, made: number): MinorUnits =>
  sumMinorUnits(input.monthlyKwh.map((kwh) => monthSaving(input, kwh * made)));

/**
 * What each year of the horizon saves: the tariff rises, and the panels make less. Each month is held to the
 * bill anew, so a system larger than the bill keeps its saving for longer.
 */
function savingByYear(input: SavingsInput): readonly number[] {
  const { tariffRise, horizonYears } = input.financials;
  const fall = shareOfBasisPoints(input.yearlyFall ?? 0);
  return Array.from(
    { length: horizonYears },
    (_, year) => yearSaving(input, madeInYear(fall, year + 1)) * (1 + tariffRise / 10_000) ** year,
  );
}

/**
 * Years until the savings have paid the net cost back: whole years passed, plus the part of
 * the year it is reached in. `null` where nothing is saved or the horizon ends first.
 */
function paybackYearsOf(
  netCost: MinorUnits,
  yearly: MinorUnits,
  byYear: readonly number[],
): number | null {
  if (yearly <= 0) return null;
  if (netCost <= 0) return 0;
  let paid = 0;
  for (const [year, saved] of byYear.entries()) {
    if (paid + saved >= netCost) return year + (netCost - paid) / saved;
    paid += saved;
  }
  return null;
}

/** What the system saves, as projections carrying their assumptions. */
export function proposalSavings(input: SavingsInput): ProposalSavings {
  const { tariffRise, horizonYears } = input.financials;
  const whole = (amount: number) => wholeMajorUnits(amount, input.formats.minorUnitDigits);
  /* Every figure is worked from the exact year and rounded once, so none rounds a rounded one. */
  const exactYearly = yearSaving(input, 1);
  const exactMonthly = exactYearly / MONTHS_PER_YEAR;
  const yearly = whole(exactYearly);
  const monthly = whole(exactMonthly);
  const byYear = savingByYear(input);
  let saved = 0;
  const cumulative = byYear.map((year) => {
    saved += year;
    return whole(saved);
  });
  const assumptions: ProjectionAssumptions = {
    horizonYears,
    escalationRate: tariffRise,
    ...(input.yearlyFall === null ? {} : { yearlyFall: input.yearlyFall }),
    ...(input.incentive === null ? {} : { incentive: input.incentive }),
  };
  const figure = (amount: MinorUnits): QualifiedAmount =>
    qualifyMinorUnits(input.formats, amount, {
      /* A figure filled from the size and the location is `estimated`. */
      tier: 'estimated',
      projection: assumptions,
      energySource: input.source,
      freshness: input.freshness,
    });
  const lifetime = cumulative[cumulative.length - 1] ?? minorUnits(0);
  return {
    yearly,
    monthly,
    billWithSolar:
      input.monthlyBill === null ? null : whole(Math.max(0, input.monthlyBill - exactMonthly)),
    lifetime,
    cumulative,
    paybackYears: paybackYearsOf(input.netCost, exactYearly, byYear),
    assumptions,
    figures: { yearly: figure(yearly), monthly: figure(monthly), lifetime: figure(lifetime) },
  };
}

export interface ProposalEmi {
  /** The equated instalment each month. */
  readonly monthly: MinorUnits;
  readonly months: number;
  readonly assumptions: ProjectionAssumptions;
  readonly figure: QualifiedAmount;
}

/**
 * The EMI example: the payable repaid in equal monthly instalments at the typed yearly
 * rate over the typed tenure. An example, never a loan offer — a labelled projection of a typed
 * price, so its tier is the price's. `null` where there is nothing to repay or no months to repay in.
 */
export function proposalEmi(
  formats: FormatPack,
  payable: MinorUnits,
  emi: EmiFields,
  freshness: Freshness | null,
): ProposalEmi | null {
  const months = Math.round(emi.tenureYears * MONTHS_PER_YEAR);
  if (payable <= 0 || months <= 0) return null;
  const monthlyRate = emi.rate / 10_000 / MONTHS_PER_YEAR;
  const growth = (1 + monthlyRate) ** months;
  const factor = monthlyRate === 0 ? 1 / months : (monthlyRate * growth) / (growth - 1);
  const monthly = amountForQuantity(payable, factor);
  const assumptions: ProjectionAssumptions = {
    horizonYears: emi.tenureYears,
    interestRate: emi.rate,
  };
  return {
    monthly,
    months,
    assumptions,
    figure: qualifyMinorUnits(formats, monthly, {
      tier: 'assumed',
      projection: assumptions,
      energySource: null,
      freshness,
    }),
  };
}
