import type { BasisPoints } from '../money/basis-points';
import {
  amountForQuantity,
  type MinorUnits,
  minorUnits,
  sumMinorUnits,
} from '../money/minor-units';
import { BOM_GROUPS, type BomGroupName } from '../studio/bom';
import { type MoneyScheme, taxBreakdown } from '../tax/breakdown';
import { type BoughtLine, inBos } from './bought-rates';

/**
 * What the lines of a BOM cost to buy. Each line is rounded once, its tax once on that, and every sum is the
 * sum of its lines. A rate nobody gave is never 0: the line has no amount, and the sum says how many are missing.
 */

export interface LineToPrice extends Pick<BoughtLine, 'group' | 'amount' | 'counts'> {
  readonly rate: MinorUnits | null;
  readonly taxRate: BasisPoints | null;
}

export interface Cost {
  readonly amount: MinorUnits;
  readonly tax: MinorUnits;
  readonly total: MinorUnits;
}

/** What one line costs. `tax`: `null` where nobody knows its tax rate; its total is its amount then. */
export interface LineCost extends Omit<Cost, 'tax'> {
  readonly tax: MinorUnits | null;
}

/** The lines that count of a group, or of the whole. */
export interface CostSum {
  /** Of the lines with a rate; `null`: none has one. */
  readonly cost: Cost | null;
  /** Lines with no rate. */
  readonly missing: number;
}

export interface BomCost {
  /** In the order asked; `null`: no rate, or it is not in the order. */
  readonly lines: readonly (LineCost | null)[];
  readonly groups: readonly (CostSum & { readonly group: BomGroupName })[];
  /** All but the panels, the inverters and the services; `null` with no such line. */
  readonly bos: CostSum | null;
  readonly all: CostSum;
  /** Lines with an amount and no tax rate: their total is their amount. */
  readonly taxMissing: number;
  /** What the changes by hand add to the amount, or take off; `null`: none did, or a rate is not known. */
  readonly changes: MinorUnits | null;
}

/** Tax on a purchase is one sum, however the scheme splits it by place: a place unlike the other has one part. */
const TWO_PLACES = { supplier: 'supplier', recipient: 'site' };

function costOf(
  scheme: MoneyScheme,
  { amount, rate, taxRate, counts }: LineToPrice,
): LineCost | null {
  if (rate === null || !counts) return null;
  const bought = amountForQuantity(rate, amount);
  if (taxRate === null) return { amount: bought, tax: null, total: bought };
  const line = { taxableAmount: bought, rateBasisPoints: taxRate };
  const { taxAmount: tax, totalAmount: total } = taxBreakdown(scheme, [line], TWO_PLACES);
  return { amount: bought, tax, total };
}

interface Priced {
  readonly asked: LineToPrice;
  readonly cost: LineCost | null;
}

function sumOf(priced: readonly Priced[]): CostSum {
  const costs = priced.flatMap(({ cost }) => (cost === null ? [] : [cost]));
  const of = (key: keyof Cost) => sumMinorUnits(costs.map((cost) => cost[key] ?? minorUnits(0)));
  return {
    cost: costs.length === 0 ? null : { amount: of('amount'), tax: of('tax'), total: of('total') },
    missing: priced.filter(({ asked }) => asked.counts && asked.rate === null).length,
  };
}

/** The amount now less the amount of the design's own lines, where every rate of both is known. */
function changesOf(
  { cost, missing }: CostSum,
  design: readonly Pick<LineToPrice, 'amount' | 'rate'>[] | null,
): MinorUnits | null {
  if (design === null || missing > 0) return null;
  let drawn = 0;
  for (const { amount, rate } of design) {
    if (rate === null) return null;
    drawn += amountForQuantity(rate, amount);
  }
  const changes = (cost?.amount ?? 0) - drawn;
  return changes === 0 ? null : minorUnits(changes);
}

export function bomCostOf(
  scheme: MoneyScheme,
  asked: readonly LineToPrice[],
  design: readonly Pick<LineToPrice, 'amount' | 'rate'>[] | null,
): BomCost {
  const priced = asked.map((line): Priced => ({ asked: line, cost: costOf(scheme, line) }));
  const all = sumOf(priced);
  const bos = priced.filter(({ asked: { group } }) => inBos(group));
  return {
    lines: priced.map(({ cost }) => cost),
    groups: BOM_GROUPS.flatMap((group) => {
      const own = priced.filter((line) => line.asked.group === group);
      return own.length === 0 ? [] : [{ group, ...sumOf(own) }];
    }),
    bos: bos.length === 0 ? null : sumOf(bos),
    all,
    taxMissing: priced.filter(({ asked: line, cost }) => cost !== null && line.taxRate === null)
      .length,
    changes: changesOf(all, design),
  };
}
