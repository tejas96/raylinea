import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  type CreateHeaders,
  type Paginated,
  type PaginationQuery,
  type PriceBookActiveWire,
  type PriceBookPublishWire,
  type PriceBookRateWire,
  type PriceBookVersionHeadWire,
  type PriceBookVersionSummaryWire,
  type PriceBookVersionWire,
  priceBookContract,
} from '@raylinea/contracts';
import {
  basisPointsToPercent,
  isOfferedRateBasis,
  type MinorUnits,
  minorUnitsOfDecimal,
  type OfferedRateBasis,
  PLATFORM_DEFAULT_MARGIN,
  type PriceBookRateBasis,
  type Rights,
  STEEL_RATE_BASIS,
} from '@raylinea/domain';
import { minorUnitsToDecimal } from '@raylinea/domain/server';
import type { Act } from '@raylinea/server/auth/session-context';
import { CreationReplies, creationKeyOf } from '@raylinea/server/creation-key';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import {
  CatalogPriceBookRepository,
  type StoredRate,
  type VersionSummary,
} from './catalog.price-book.repository';
import { CatalogService } from './catalog.service';
import { admitWrite, amountAtScale } from './internal/write-checks';

/** The company's price for a kg of steel, in minor units of its price book's currency. */
export interface SteelRate {
  readonly currencyCode: string;
  readonly minorUnitDigits: number;
  readonly perKg: MinorUnits;
}

/**
 * The price book: a tenant's non-catalog rates as immutable versions, the newest in
 * force. Every read is the catalog's money grant's — the route's door admits Finance's limited
 * cell — and the publish is the outright grant's.
 */
@Injectable()
export class CatalogPriceBookService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CatalogPriceBookRepository) private readonly book: CatalogPriceBookRepository,
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  /**
   * The rate card in force. Before a company's first publish there is no version: no rates and the
   * platform default margin (owner ruling 1A), in the company's own currency.
   */
  async active(tenantId: string, now: number): Promise<PriceBookActiveWire> {
    const scope = await this.catalog.scopeOf(tenantId, now);
    const newest = await this.book.newest(tenantId);
    if (newest === null) {
      return {
        version: null,
        defaultMarginPct: basisPointsToPercent(PLATFORM_DEFAULT_MARGIN),
        currencyCode: scope.currencyCode,
        rates: [],
      };
    }
    return {
      version: headWire(newest.version),
      defaultMarginPct: newest.version.defaultMarginPct,
      currencyCode: newest.version.currencyCode,
      rates: newest.rates.map((rate) => rateWire(rate, scope.resolve.minorUnitDigits)),
    };
  }

  async versions(
    tenantId: string,
    page: PaginationQuery,
  ): Promise<Paginated<PriceBookVersionSummaryWire>> {
    const { versions, totalCount } = await this.book.page(tenantId, {
      limit: page.limit,
      offset: (page.page - 1) * page.limit,
    });
    return { items: versions.map(summaryWire), totalCount };
  }

  async version(tenantId: string, id: string, now: number): Promise<PriceBookVersionWire> {
    const found = await this.book.version(tenantId, id);
    if (found === null) {
      throw new NotFoundException('That price-book version is not in this company’s price book.');
    }
    const digits = (await this.catalog.scopeOf(tenantId, now)).resolve.minorUnitDigits;
    return {
      ...summaryWire(found.version),
      currencyCode: found.version.currencyCode,
      rates: found.rates.map((rate) => rateWire(rate, digits)),
    };
  }

  /**
   * The company's price for a kg of steel: the one `per_kg_steel` rate of the version
   * in force; `null` before the first publish or with no such rate.
   */
  async steelRate(tenantId: string, now: number): Promise<SteelRate | null> {
    const newest = await this.book.newest(tenantId);
    const rate = newest?.rates.find((each) => each.basis === STEEL_RATE_BASIS);
    if (newest === null || rate === undefined) return null;
    const digits = (await this.catalog.scopeOf(tenantId, now)).resolve.minorUnitDigits;
    return {
      currencyCode: newest.version.currencyCode,
      minorUnitDigits: digits,
      perKg: minorUnitsOfDecimal(rate.amount, digits),
    };
  }

  /** A new version, now the one in force: the whole rate set, scaled to the company's currency. */
  async publish(
    tenantId: string,
    rights: Rights,
    body: PriceBookPublishWire,
    headers: CreateHeaders,
    act: Act,
  ): Promise<PriceBookVersionHeadWire> {
    admitWrite(rights);
    refuseBasisNotOffered(body.rates);
    refuseSecondSteelRate(body.rates);
    const scope = await this.catalog.scopeOf(tenantId, act.now);
    const digits = scope.resolve.minorUnitDigits;
    const rates = body.rates.map((rate, index) => ({
      ...rate,
      amount: amountAtScale(rate.amount, digits, `rates.${index}.`),
    }));
    const route = priceBookContract.publish;
    const key = creationKeyOf(headers, act.actorUserId, route, body);
    const outcome = await this.book.publish(
      tenantId,
      {
        note: body.note,
        defaultMarginPct: body.defaultMarginPct,
        currencyCode: scope.currencyCode,
        rates,
      },
      body.from,
      act,
      key,
    );
    if (outcome === 'newer') {
      throw new ContractException(
        'CONFLICT',
        'Another version of the price book is in force than the one this was written from.',
        HttpStatus.CONFLICT,
        [{ path: 'from', issue: 'not the version in force' }],
      );
    }
    const found = await this.book.version(tenantId, this.replies.rowOf(outcome, route, tenantId));
    if (found === null) throw new Error('a published price-book version reads back as absent');
    return headWire(found.version);
  }
}

type RateBases = readonly { readonly name: string; readonly basis: PriceBookRateBasis }[];
type SentRates = PriceBookPublishWire['rates'];
type OfferedRates = (SentRates[number] & { readonly basis: OfferedRateBasis })[];

/**
 * A publish takes only a basis the picker offers (`PRICE_BOOK_RATE_BASES_OFFERED`). The wire takes any
 * text as a basis (the contract sets no length bound) so a page of a later release's reader can send a
 * rate it could not read back as read; a page sends no other. `per_kg_steel` is offered in the release
 * after the one that first reads it (#528 reads, #529 offers). A phone build older than both is kept
 * out because the release ships a phone build from #528 or later with a version above 1.0 and sets
 * `MOBILE_MIN_VERSION` (an api environment value) to it before #529 deploys; a web tab from before
 * reloads.
 */
function refuseBasisNotOffered(rates: SentRates): asserts rates is OfferedRates {
  const refused = rates.flatMap((rate, index) =>
    isOfferedRateBasis(rate.basis)
      ? []
      : [{ path: `rates.${index}.basis`, issue: 'a publish does not take this basis' }],
  );
  if (refused.length === 0) return;
  throw new ContractException(
    'VALIDATION_FAILED',
    'A publish does not take this rate’s basis yet.',
    HttpStatus.BAD_REQUEST,
    refused,
  );
}

/**
 * A version holds one price for a kg of steel: the studio finds the steel's price by
 * its basis, so a second one would leave it to guess. Refused naming every steel rate after the first.
 */
function refuseSecondSteelRate(rates: RateBases): void {
  const steel = rates.flatMap((rate, index) =>
    rate.basis === STEEL_RATE_BASIS ? [{ name: rate.name, index }] : [],
  );
  if (steel.length <= 1) return;
  throw new ContractException(
    'CONFLICT',
    `A version holds one price for a kg of steel: ${steel.map(({ name }) => name).join(', ')}.`,
    HttpStatus.CONFLICT,
    steel.slice(1).map(({ name, index }) => ({
      path: `rates.${index}.basis`,
      issue: `a second price for a kg of steel: ${name}`,
    })),
  );
}

function headWire(version: VersionSummary): PriceBookVersionHeadWire {
  return {
    id: version.id,
    number: version.number,
    publishedAt: version.publishedAt.toISOString(),
    publishedBy: version.publishedBy,
    note: version.note,
  };
}

function summaryWire(version: VersionSummary): PriceBookVersionSummaryWire {
  return {
    ...headWire(version),
    defaultMarginPct: version.defaultMarginPct,
    rateCount: version.rateCount,
    active: version.active,
  };
}

/** A stored rate as the panel shows it: the column's decimal scaled to the currency's digits. */
function rateWire(rate: StoredRate, minorUnitDigits: number): PriceBookRateWire {
  return {
    name: rate.name,
    basis: rate.basis,
    amount: minorUnitsToDecimal(minorUnitsOfDecimal(rate.amount, minorUnitDigits), minorUnitDigits),
  };
}
