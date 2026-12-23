import type { MinorUnits } from '../money/minor-units';
import type { StatutoryExtra, TaxPack } from './pack';

/**
 * Which scheme-tagged extras bind at a given turnover. Strictly past the threshold: at
 * exactly ₹5 crore the IN e-invoicing duty has not begun. What binds stays bound and is never
 * backfilled — the invoice's duty, judged at each financial-year close on the pack's
 * `fiscalYearStartMonth`.
 */
export function activeStatutoryExtras(
  tax: TaxPack,
  fiscalYearTurnover: MinorUnits,
): readonly StatutoryExtra[] {
  return tax.statutoryExtras.filter(
    (extra) => fiscalYearTurnover > extra.activatesWhenTurnoverExceeds,
  );
}
