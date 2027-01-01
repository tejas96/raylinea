import {
  ForbiddenException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BOM_RATE_CHANGED,
  BOM_SUPPLIERS_MAX,
  type BomCostAsk,
  type BomMoneyWire,
  type BomRateWrite,
  bomRateChangedEnvelope,
} from '@raylinea/contracts';
import {
  amountFitsWire,
  type BoughtTerms,
  basisPointsToPercent,
  boughtKeyOf,
  type KnownTerms,
  type MinorUnits,
  mayFully,
  minorUnitsOfDecimal,
  NOTHING_STANDS,
  type PurchaseRates,
  percentToBasisPoints,
  termsThatCount,
} from '@raylinea/domain';
import {
  type BomCost,
  bomCostOf,
  type CostSum,
  type LineCost,
  type LineToPrice,
  minorUnitsToDecimal,
} from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { ContractException, refusalWithFacts } from '@raylinea/server/errors/contract-exception';
import { memberRefOf } from '@raylinea/server/wire-parts';
import { amountAtScale, type Buyer, CatalogService } from '../catalog/catalog.public';
import { SettingsService } from '../settings/settings.public';
import { refusedAct } from './internal/design-wire';
import { StudioBomRatesRepository } from './studio.bom-rates.repository';

const MANAGE_CATALOG = 'onboarding.manage_catalog';

/** The columns' text as the wire has it: an amount in the currency's own digits. */
const wireTerms = ({ rate, ...rest }: BoughtTerms, digits: number): BoughtTerms => ({
  ...rest,
  rate: rate === null ? null : minorUnitsToDecimal(minorUnitsOfDecimal(rate, digits), digits),
});

/**
 * What a design's BOM costs to buy, worked out here because no device computes money. The routes are the
 * catalog grant's, as a rate is money; the design is read as who prices and buys may see it, and changing a
 * rate is the grant held outright: a limited one, as Finance's, only looks.
 */
@Injectable()
export class StudioBomCostService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioBomRatesRepository) private readonly rates: StudioBomRatesRepository,
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  async cost(
    reader: Reader,
    designId: string,
    { lines, design }: BomCostAsk,
    now: number,
  ): Promise<BomMoneyWire> {
    const { buyer, digits } = await this.buyerOf(reader, now);
    const things = [...lines, ...(design ?? [])].map(({ thing }) => thing);
    const known = await this.rates.known(reader, buyer, designId, things, BOM_SUPPLIERS_MAX);
    if (known === null) throw new NotFoundException('No such design.');
    const { tax, formats } = await this.settings.packOf(reader.tenantId);
    const terms = lines.map(({ tax: kind }, at): KnownTerms => {
      const stored = known.terms[at];
      if (stored === undefined) throw new Error('a line of the BOM has no terms');
      return {
        design: wireTerms(stored.design, digits),
        saved: wireTerms(stored.saved, digits),
        startTaxPct:
          tax.purchaseRates === null ? null : basisPointsToPercent(tax.purchaseRates[kind]),
      };
    });
    const minor = (rate: string | null) =>
      rate === null ? null : minorUnitsOfDecimal(rate, digits);
    // A line as nobody changed it costs what was typed for its thing in this design, else what is saved.
    const rateOf = new Map(
      things.map((thing, at) => {
        const stored = known.terms[at];
        return [boughtKeyOf(thing), stored ? (stored.design.rate ?? stored.saved.rate) : null];
      }),
    );
    const asked = lines.map((line, at): LineToPrice => {
      const known = termsThatCount(terms[at] ?? { ...NOTHING_STANDS, startTaxPct: null });
      const typed = line.typed?.rate;
      const rate =
        typed === undefined
          ? known.rate
          : amountAtScale(typed, digits, `lines.${at}.typed.`, 'rate');
      const taxPct = line.typed?.taxPct ?? known.taxPct;
      const taxRate = taxPct === null ? null : percentToBasisPoints(taxPct);
      return { ...line, rate: minor(rate), taxRate };
    });
    const drawn = design?.map(({ thing, amount }) => ({
      amount,
      rate: minor(rateOf.get(boughtKeyOf(thing)) ?? null),
    }));
    const cost = costInRange(() => bomCostOf({ tax, formats }, asked, drawn ?? null), digits);
    return {
      ...(cost === null ? noMoney(terms) : wireCost(cost, terms, digits)),
      currencyCode: buyer.currencyCode,
      tax: { name: tax.scheme, rates: startRatesOf(tax.purchaseRates) },
      mayType: !known.closed && mayFully(reader.rights, MANAGE_CATALOG),
      suppliers: [...known.suppliers],
    };
  }

  async setRate(
    reader: Reader,
    designId: string,
    { set, ...write }: BomRateWrite,
    act: Act,
  ): Promise<void> {
    if (!mayFully(reader.rights, MANAGE_CATALOG)) {
      throw new ForbiddenException('Your role reads the rates and does not change them.');
    }
    const { buyer, digits } = await this.buyerOf(reader, act.now);
    const typed = {
      ...set,
      ...(set.rate == null ? {} : { rate: amountAtScale(set.rate, digits, 'set.', 'rate') }),
    };
    const outcome = await this.rates.set(reader, buyer, designId, { ...write, set: typed }, act);
    switch (outcome.outcome) {
      case 'not-found':
        throw new NotFoundException('No such design.');
      case 'closed':
        throw refusedAct('host_closed');
      case 'no-room':
        throw new ContractException(
          'DOMAIN_RULE_VIOLATION',
          'The price book has no room for a rate of steel.',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      case 'changed':
        throw refusalWithFacts(bomRateChangedEnvelope, HttpStatus.CONFLICT, {
          code: BOM_RATE_CHANGED,
          message: 'This rate was changed after you opened it.',
          facts: {
            by: outcome.by === null ? null : memberRefOf(outcome.by.userId, outcome.by.name),
            changed: outcome.changed,
            now: {
              design: wireTerms(outcome.now.design, digits),
              saved: wireTerms(outcome.now.saved, digits),
            },
          },
        });
      default:
        return;
    }
  }

  /** The company as the catalog prices for it, on its own day. */
  private async buyerOf(
    { tenantId }: Reader,
    now: number,
  ): Promise<{ readonly buyer: Buyer; readonly digits: number }> {
    const { marketCode, currencyCode, resolve } = await this.catalog.scopeOf(tenantId, now);
    const { pricedOn, minorUnitDigits: digits } = resolve;
    return { buyer: { tenantId, marketCode, currencyCode, pricedOn }, digits };
  }
}

const startRatesOf = (rates: PurchaseRates | null): string[] =>
  [...new Set(Object.values(rates ?? {}))].sort((a, b) => a - b).map(basisPointsToPercent);

/** What it all costs; `null` where a sum is past what an amount can be: it is never answered wrong. */
function costInRange(work: () => BomCost, digits: number): BomCost | null {
  try {
    const cost = work();
    const largest = Math.max(cost.all.cost?.total ?? 0, Math.abs(cost.changes ?? 0));
    return amountFitsWire(largest / 10 ** digits) ? cost : null;
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

type MoneyOfLines = Omit<BomMoneyWire, 'currencyCode' | 'tax' | 'mayType' | 'suppliers'>;

/** What is known of each thing, without which nobody could correct the rate that is too large. */
const noMoney = (terms: readonly KnownTerms[]): MoneyOfLines => ({
  lines: terms.map((known) => ({ ...known, cost: null })),
  groups: [],
  bos: null,
  all: { cost: null, missing: 0 },
  taxMissing: 0,
  tooLarge: true,
  changes: null,
});

/** The sums as decimal text, each line beside what is known of it. */
function wireCost(
  { lines, groups, bos, all, taxMissing, changes }: BomCost,
  terms: readonly KnownTerms[],
  digits: number,
): MoneyOfLines {
  const text = (amount: MinorUnits) => minorUnitsToDecimal(amount, digits);
  const sum = ({ cost, missing }: CostSum) => ({
    cost: cost && { amount: text(cost.amount), tax: text(cost.tax), total: text(cost.total) },
    missing,
  });
  const line = ({ amount, tax, total }: LineCost) => ({
    ...{ amount: text(amount), total: text(total) },
    tax: tax === null ? null : text(tax),
  });
  return {
    lines: terms.map((known, at) => {
      const cost = lines[at] ?? null;
      return { ...known, cost: cost && line(cost) };
    }),
    groups: groups.map(({ group, ...of }) => ({ group, ...sum(of) })),
    bos: bos && sum(bos),
    all: sum(all),
    taxMissing,
    tooLarge: false,
    changes: changes === null ? null : text(changes),
  };
}
