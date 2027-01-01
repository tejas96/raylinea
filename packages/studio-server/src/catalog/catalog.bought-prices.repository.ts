import { MAX_RATES_PER_VERSION } from '@raylinea/contracts';
import { catalogRateEntry, type TenantScopedDb, userAccount } from '@raylinea/db/studio';
import {
  type BoughtThing,
  basisPointsToPercent,
  PLATFORM_DEFAULT_MARGIN,
  STEEL_RATE_BASIS,
} from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { and, desc, eq, lte } from 'drizzle-orm';
import {
  lockPriceBook,
  newestIn,
  publishIn,
  type StoredRate,
} from './catalog.price-book.repository';
import { priceItemIn } from './catalog.prices.repository';
import { itemRatesInForce } from './catalog.rates.repository';
import { namedIn } from './catalog.slice.repository';
import { lockCatalog, standingOf } from './catalog.standing.repository';

/*
 * The company's own prices as the studio's BOM buys at them, read and written on the CALLER's transaction,
 * so a price and what else is said of the thing change together. The catalog and the price book stay the
 * one owner of each: a write here is the same dated entry, or the same new version, their own screens make.
 */

/** Who the company is to the catalog: what an item is found in, and what a price is dated and written in. */
export interface Buyer {
  readonly tenantId: string;
  readonly marketCode: string;
  readonly currencyCode: string;
  /** The company's own day. */
  readonly pricedOn: string;
}

/** Whoever changed a price last; an account may hold no name. */
export interface PricedBy {
  readonly userId: string;
  readonly name: string | null;
}

/** An item's price in force and its own tax, as the columns' text; `null` for what nobody gave. */
export interface ItemPrice {
  readonly rate: string | null;
  readonly taxPct: string | null;
}

/** Holds the prices of such things for the caller's transaction, against the catalog's and the price book's screens. */
export async function lockPricesIn(
  tx: TenantScopedDb,
  tenantId: string,
  of: ReadonlySet<BoughtThing['of']>,
): Promise<void> {
  if (of.has('item')) await lockCatalog(tx, tenantId);
  if (of.has('steel')) await lockPriceBook(tx, tenantId);
}

/** The price of each item by its id; an item the company's catalog does not have is absent. */
export async function itemPricesIn(
  tx: TenantScopedDb,
  { tenantId, marketCode, pricedOn }: Buyer,
  ids: readonly string[],
): Promise<ReadonlyMap<string, ItemPrice>> {
  const items = await namedIn(tx, tenantId, marketCode, { ids });
  const rates = await itemRatesInForce(tx, tenantId, items, pricedOn);
  return new Map(
    items.map(({ id, taxPct }) => [id, { rate: rates.get(id)?.amount ?? null, taxPct }]),
  );
}

/** A price for an item from the company's today on; `false` where its catalog has no such item. */
export async function savePriceIn(
  tx: TenantScopedDb,
  { tenantId, marketCode, currencyCode, pricedOn }: Buyer,
  id: string,
  amount: string,
  act: Act,
): Promise<boolean> {
  await lockCatalog(tx, tenantId);
  const standing = await standingOf(tx, tenantId, marketCode, id);
  if (standing === null) return false;
  const item =
    standing.is === 'own_item'
      ? ({ on: 'own_item', id } as const)
      : ({ on: 'platform_item', id, overrideId: standing.overrideId } as const);
  const rate = { amount, currency: currencyCode, effectiveOn: pricedOn };
  await priceItemIn(tx, tenantId, item, rate, act, null);
  return true;
}

/** Who gave an item the price it has. */
export async function itemPricedByIn(
  tx: TenantScopedDb,
  { tenantId, marketCode, pricedOn }: Buyer,
  id: string,
): Promise<PricedBy | null> {
  const standing = await standingOf(tx, tenantId, marketCode, id);
  const parent = standing?.is === 'platform_item' ? standing.overrideId : id;
  if (standing === null || parent === null) return null;
  const column =
    standing.is === 'own_item'
      ? catalogRateEntry.tenantCatalogItemId
      : catalogRateEntry.tenantCatalogOverrideId;
  const [newest] = await tx
    .select({ userId: userAccount.id, name: userAccount.name })
    .from(catalogRateEntry)
    .innerJoin(userAccount, eq(userAccount.id, catalogRateEntry.enteredBy))
    .where(
      and(
        eq(catalogRateEntry.tenantId, tenantId),
        eq(column, parent),
        lte(catalogRateEntry.entryDate, pricedOn),
      ),
    )
    .orderBy(desc(catalogRateEntry.entryDate), desc(catalogRateEntry.sequence))
    .limit(1);
  return newest ?? null;
}

const steelIn = (rates: readonly StoredRate[]): string | null =>
  rates.find(({ basis }) => basis === STEEL_RATE_BASIS)?.amount ?? null;

/** The company's price for a kilo of steel, as the column's text. */
export async function steelPriceIn(tx: TenantScopedDb, tenantId: string): Promise<string | null> {
  const newest = await newestIn(tx, tenantId);
  return newest === null ? null : steelIn(newest.rates);
}

/** The price book holds as many rates as a version may, and none for a kilo of steel: one more has no room. */
export async function steelHasNoRoomIn(tx: TenantScopedDb, tenantId: string): Promise<boolean> {
  const newest = await newestIn(tx, tenantId);
  if (newest === null) return false;
  return steelIn(newest.rates) === null && newest.rates.length >= MAX_RATES_PER_VERSION;
}

/** Who published that price; `null` where the version before had the same one. */
export async function steelPricedByIn(
  tx: TenantScopedDb,
  tenantId: string,
): Promise<PricedBy | null> {
  const newest = await newestIn(tx, tenantId);
  if (newest === null) return null;
  const before = await newestIn(tx, tenantId, 1);
  if (before !== null && steelIn(before.rates) === steelIn(newest.rates)) return null;
  const { id: userId, name } = newest.version.publishedBy;
  return { userId, name };
}

/**
 * The next version of the price book with this price for a kilo of steel: every other rate and the margin
 * stay as the version in force has them, and so does the name of its steel rate.
 */
export async function saveSteelPriceIn(
  tx: TenantScopedDb,
  { tenantId, currencyCode }: Buyer,
  amount: string,
  words: { readonly rate: string; readonly note: string },
  act: Act,
): Promise<void> {
  await lockPriceBook(tx, tenantId);
  const newest = await newestIn(tx, tenantId);
  const rates = newest?.rates ?? [];
  const at = rates.findIndex(({ basis }) => basis === STEEL_RATE_BASIS);
  const steel: StoredRate = {
    ...{ name: rates[at]?.name ?? words.rate, amount },
    basis: STEEL_RATE_BASIS,
  };
  const next = {
    note: words.note,
    defaultMarginPct:
      newest?.version.defaultMarginPct ?? basisPointsToPercent(PLATFORM_DEFAULT_MARGIN),
    currencyCode,
    rates: at === -1 ? [...rates, steel] : rates.with(at, steel),
  };
  await publishIn(tx, tenantId, next, act, null);
}
