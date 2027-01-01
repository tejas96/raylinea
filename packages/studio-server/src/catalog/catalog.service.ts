import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  type CatalogItemsQuery,
  type CatalogItemWire,
  type CatalogOverrideWrite,
  type CreateHeaders,
  catalogContract,
  type OwnCatalogItemCreate,
  type OwnCatalogItemWrite,
  type Paginated,
  type RateEntryWire,
  type RateEntryWrite,
  type ResolvedCatalogItemWire,
} from '@raylinea/contracts';
import {
  badgedSchemes,
  type CatalogSort,
  certificationVerdict,
  localDate,
  may,
  type ResolvedCatalogItem,
  type Rights,
} from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { CreationReplies, creationKeyOf } from '@raylinea/server/creation-key';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { MarketPackService } from '@raylinea/server/market';
import { CatalogOpenDraftsRepository } from './catalog.open-drafts.repository';
import { CatalogPricesRepository } from './catalog.prices.repository';
import { CatalogRatesRepository } from './catalog.rates.repository';
import { CatalogRepository } from './catalog.repository';
import { CatalogSliceRepository } from './catalog.slice.repository';
import { resolvedOf } from './internal/resolve-input';
import { prefixTermsOf } from './internal/search-terms';
import { type MoneyView, rateEntryWire, resolvedWire } from './internal/wire';
import {
  admitWrite,
  MANAGE_CATALOG,
  rateToAppend,
  refused,
  refusedOrKeyed,
  type Scope,
} from './internal/write-checks';

/**
 * The catalog a tenant sees and writes: every item through the one
 * resolver, money shown only to its readers (ruling 1A), and every write admitted by the grant
 * first (decision 12) — Finance reads prices and changes nothing; adding an own SKU is also
 * `add_own_catalog_items`'s.
 */
@Injectable()
export class CatalogService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CatalogSliceRepository) private readonly slice: CatalogSliceRepository,
    @Inject(CatalogOpenDraftsRepository) private readonly openDrafts: CatalogOpenDraftsRepository,
    @Inject(CatalogRepository) private readonly items: CatalogRepository,
    @Inject(CatalogPricesRepository) private readonly prices: CatalogPricesRepository,
    @Inject(CatalogRatesRepository) private readonly rates: CatalogRatesRepository,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  async list(
    tenantId: string,
    rights: Rights,
    query: CatalogItemsQuery,
    now: number,
  ): Promise<Paginated<ResolvedCatalogItemWire>> {
    const scope = await this.scopeOf(tenantId, now);
    const money = moneyFor(rights, scope);
    const { limit, page, q, preferred, archived, sort, ...narrowing } = query;
    const { rows, totalCount } = await this.slice.page(
      tenantId,
      scope.marketCode,
      {
        ...narrowing,
        terms: prefixTermsOf(q),
        preferred,
        archived: archived ?? false,
        sort: orderSeenBy(sort, money),
        moneyVisible: money.visible,
      },
      { limit, offset: (page - 1) * limit, pricedOn: scope.resolve.pricedOn },
    );
    return {
      items: rows.map((row) => resolvedWire(resolvedOf(row, scope.resolve), money)),
      totalCount,
    };
  }

  async item(tenantId: string, rights: Rights, id: string, now: number): Promise<CatalogItemWire> {
    const scope = await this.scopeOf(tenantId, now);
    const row = await this.slice.item(tenantId, scope.marketCode, id, scope.resolve.pricedOn);
    if (row === null) throw refused({ outcome: 'not-found' });
    return {
      ...resolvedWire(resolvedOf(row, scope.resolve), moneyFor(rights, scope)),
      openDraftCount: await this.openDrafts.naming(tenantId, id),
    };
  }

  async createItem(
    tenantId: string,
    rights: Rights,
    body: OwnCatalogItemCreate,
    headers: CreateHeaders,
    act: Act,
  ): Promise<CatalogItemWire> {
    const { rate, ...form } = body;
    // A price is written only by whoever may read one (b14): the add grant adds unpriced.
    if (rate !== undefined || !may(rights, 'onboarding.add_own_catalog_items')) admitWrite(rights);
    const scope = await this.scopeOf(tenantId, act.now);
    const item = ownItemOf(form, scope);
    const entry = rate === undefined ? null : rateToAppend(rate, scope, 'rate.');
    const route = catalogContract.createItem;
    const key = creationKeyOf(headers, act.actorUserId, route, body);
    const keyed = await this.items.createOwnItem(tenantId, item, entry, act, key);
    return this.item(tenantId, rights, this.replies.rowOf(keyed, route, tenantId), act.now);
  }

  async saveItem(
    tenantId: string,
    rights: Rights,
    id: string,
    body: OwnCatalogItemWrite,
    act: Act,
  ): Promise<CatalogItemWire> {
    admitWrite(rights);
    const scope = await this.scopeOf(tenantId, act.now);
    const refusal = await this.items.saveOwnItem(
      tenantId,
      scope.marketCode,
      id,
      ownItemOf(body, scope),
      act,
    );
    if (refusal !== null) throw refused(refusal);
    return this.item(tenantId, rights, id, act.now);
  }

  async setArchived(
    tenantId: string,
    rights: Rights,
    id: string,
    archived: boolean,
    act: Act,
  ): Promise<CatalogItemWire> {
    admitWrite(rights);
    const scope = await this.scopeOf(tenantId, act.now);
    const refusal = await this.items.setArchived(tenantId, scope.marketCode, id, archived, act);
    if (refusal !== null) throw refused(refusal);
    return this.item(tenantId, rights, id, act.now);
  }

  async saveOverride(
    tenantId: string,
    rights: Rights,
    id: string,
    body: CatalogOverrideWrite,
    headers: CreateHeaders,
    act: Act,
  ): Promise<CatalogItemWire> {
    admitWrite(rights);
    const scope = await this.scopeOf(tenantId, act.now);
    const { rate, ...patch } = body;
    const entry = rate === undefined ? null : rateToAppend(rate, scope, 'rate.');
    const route = catalogContract.saveOverride;
    // The item id is in the fingerprint: one key replayed on another item is another request.
    const key = creationKeyOf(headers, act.actorUserId, route, { id, ...body });
    const outcome = await this.prices.saveOverride(
      tenantId,
      scope.marketCode,
      id,
      patch,
      entry,
      act,
      key,
    );
    return this.item(
      tenantId,
      rights,
      refusedOrKeyed(outcome, this.replies, route, tenantId),
      act.now,
    );
  }

  async clearOverride(
    tenantId: string,
    rights: Rights,
    id: string,
    act: Act,
  ): Promise<CatalogItemWire> {
    admitWrite(rights);
    const scope = await this.scopeOf(tenantId, act.now);
    const today = { effectiveOn: scope.resolve.pricedOn, currency: scope.currencyCode };
    const refusal = await this.prices.clearOverride(tenantId, scope.marketCode, id, today, act);
    if (refusal !== null) throw refused(refusal);
    return this.item(tenantId, rights, id, act.now);
  }

  async recordRate(
    tenantId: string,
    rights: Rights,
    id: string,
    body: RateEntryWrite,
    headers: CreateHeaders,
    act: Act,
  ): Promise<CatalogItemWire> {
    admitWrite(rights);
    const scope = await this.scopeOf(tenantId, act.now);
    const entry = rateToAppend(body, scope, '');
    const route = catalogContract.recordRate;
    const key = creationKeyOf(headers, act.actorUserId, route, { id, ...body });
    const outcome = await this.prices.recordRate(tenantId, scope.marketCode, id, entry, act, key);
    return this.item(
      tenantId,
      rights,
      refusedOrKeyed(outcome, this.replies, route, tenantId),
      act.now,
    );
  }

  async rateEntries(
    tenantId: string,
    id: string,
    page: { readonly limit: number; readonly page: number },
    now: number,
  ): Promise<Paginated<RateEntryWire>> {
    const scope = await this.scopeOf(tenantId, now);
    const ledger = await this.prices.rateParentOf(tenantId, scope.marketCode, id);
    if ('outcome' in ledger) throw refused(ledger);
    if (ledger.parent === null) return { items: [], totalCount: 0 };
    const offset = (page.page - 1) * page.limit;
    const { entries, totalCount } = await this.rates.history(tenantId, ledger.parent, {
      limit: page.limit,
      offset,
    });
    const digits = scope.resolve.minorUnitDigits;
    return { items: entries.map((entry) => rateEntryWire(entry, digits)), totalCount };
  }

  /** What these items are, for another module of the server: with their rates, so never for a wire as they are. */
  async itemsOf(
    tenantId: string,
    ids: readonly string[],
    now: number,
  ): Promise<readonly ResolvedCatalogItem[]> {
    const { marketCode, resolve } = await this.scopeOf(tenantId, now);
    const rows = await this.slice.items(tenantId, marketCode, ids, resolve.pricedOn);
    return rows.map((row) => resolvedOf(row, resolve));
  }

  /** The tenant's market, currency and day, and its market's pack, as every act reads them. */
  async scopeOf(tenantId: string, now: number): Promise<Scope> {
    const tenant = await this.slice.tenantOf(tenantId);
    if (tenant === null) throw new Error('the guard admitted a catalog route with no company');
    const pack = await this.markets.currentPackOf(tenant.marketCode);
    return {
      ...tenant,
      certificationSchemes: pack.certificationSchemes,
      formats: pack.formats,
      resolve: {
        pricedOn: localDate(now, tenant.timezone),
        badgedSchemes: badgedSchemes(pack.certificationSchemes),
        minorUnitDigits: pack.formats.minorUnitDigits,
      },
    };
  }
}

/**
 * An order by price, or by when a price last moved, tells a reader the figures the wire hides
 * from them (ruling 1A): such a reader gets the preferred order instead.
 */
function orderSeenBy(sort: CatalogSort | undefined, money: MoneyView): CatalogSort | undefined {
  return money.visible || (sort !== 'price' && sort !== 'recent') ? sort : 'preferred';
}

function moneyFor(rights: Rights, scope: Scope): MoneyView {
  return { visible: may(rights, MANAGE_CATALOG), minorUnitDigits: scope.resolve.minorUnitDigits };
}

/** The form as stored, each claim held to the market's evidence rule first. */
function ownItemOf(form: OwnCatalogItemWrite, scope: Scope): OwnCatalogItemWrite {
  form.certifications.forEach((claim, index) => {
    const verdict = certificationVerdict(scope.certificationSchemes, claim);
    if (verdict === 'held') return;
    const field = verdict === 'undeclared' ? 'scheme' : 'reference';
    throw new ContractException(
      'DOMAIN_RULE_VIOLATION',
      'This market does not hold that certification as entered.',
      HttpStatus.UNPROCESSABLE_ENTITY,
      [{ path: `certifications.${index}.${field}`, issue: verdict }],
    );
  });
  return form;
}
