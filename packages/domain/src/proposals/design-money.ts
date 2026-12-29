import type { LineCost } from '../catalog/bom-cost';
import { applyRate, type BasisPoints, basisPoints, proportionOf } from '../money/basis-points';
import {
  amountFitsWire,
  type MinorUnits,
  minorUnits,
  sumMinorUnits,
  wholeMajorUnits,
} from '../money/minor-units';
import type { DesignPrice, KnownDesignPrice } from './design-facts';

/**
 * The price a design starts a proposal at: what its BOM costs to buy, over the part the company's margin
 * leaves. The battery is worked out apart, for its sale has a tax of its own.
 */

const WHOLE = 10_000;

/** What one line that is in the order costs; `null` where nobody gave its rate. */
export interface DesignLineCost {
  readonly battery: boolean;
  readonly cost: LineCost | null;
}

export interface DesignMoneyAsk {
  /** Every line that is in the order. */
  readonly lines: readonly DesignLineCost[];
  /** The design counts all it is made of. */
  readonly finished: boolean;
  readonly margin: BasisPoints;
  /** The company takes the tax it paid back; one with no tax registration pays it for good. */
  readonly taxRegistered: boolean;
  readonly minorUnitDigits: number;
}

/** The most a sale's tax adds to a price: as much again. */
const TAX_AT_MOST = 2;

const withMargin = (cost: MinorUnits, margin: BasisPoints): MinorUnits =>
  proportionOf(cost, { parts: WHOLE, ofParts: WHOLE - margin });

export function designMoneyOf(ask: DesignMoneyAsk): DesignPrice {
  const { lines, finished, margin, taxRegistered, minorUnitDigits } = ask;
  if (!finished || lines.length === 0) return { state: 'unfinished' };
  /* A tax nobody knows is a cost nobody knows, where the company pays it for good. */
  const paid = ({ cost }: DesignLineCost): MinorUnits | null => {
    if (cost === null) return null;
    if (taxRegistered) return cost.amount;
    return cost.tax === null ? null : cost.total;
  };
  const missing = lines.filter((line) => paid(line) === null).length;
  if (missing > 0) return { state: 'rates_missing', lines: missing };
  const costOf = (battery: boolean): MinorUnits | null => {
    const own = lines.filter((line) => line.battery === battery);
    return own.length === 0 ? null : sumMinorUnits(own.map((line) => paid(line) ?? minorUnits(0)));
  };
  const ownBattery = costOf(true);
  const ownSystem = costOf(false) ?? minorUnits(0);
  const cost = sumMinorUnits([ownSystem, ownBattery ?? minorUnits(0)]);
  const soldAtMost = (cost / (1 - margin / WHOLE)) * TAX_AT_MOST;
  if (!amountFitsWire(soldAtMost / 10 ** minorUnitDigits)) return { state: 'too_large' };
  const system = withMargin(ownSystem, margin);
  const battery = ownBattery === null ? null : withMargin(ownBattery, margin);
  return { state: 'known', taxRegistered, system, battery, cost };
}

export interface SaleTax {
  readonly system: BasisPoints;
  readonly battery: BasisPoints;
  readonly minorUnitDigits: number;
}

export interface DesignPriceNow {
  readonly system: MinorUnits;
  readonly battery: MinorUnits | null;
}

/** The two prices as step 3 holds them: with the tax of the sale, to a whole unit of money. */
export function designPriceNow(price: KnownDesignPrice, tax: SaleTax): DesignPriceNow {
  const sold = (before: MinorUnits, rate: BasisPoints): MinorUnits => {
    const own = applyRate(before, price.taxRegistered ? rate : basisPoints(0));
    return wholeMajorUnits(before + own, tax.minorUnitDigits);
  };
  return {
    system: sold(price.system, tax.system),
    battery: price.battery === null ? null : sold(price.battery, tax.battery),
  };
}
