import {
  bomRate,
  design,
  designBomRate,
  type TenantScopedDb,
  userAccount,
} from '@raylinea/db/studio';
import {
  type BoughtThing,
  boughtKeyOf,
  isClosedState,
  NOTHING_SAID,
  type StandingTerms,
} from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import { and, desc, eq, inArray, isNotNull, max } from 'drizzle-orm';
import {
  type Buyer,
  itemPricedByIn,
  itemPricesIn,
  type PricedBy,
  steelPricedByIn,
  steelPriceIn,
} from '../catalog/catalog.public';
import { deal, dealRows, itsDeal } from '../deal/deal.public';
import { changedAlone, type TermsChange } from './internal/bom-terms';
import { designReadWhere } from './studio.design-read.repository';

/* What stands of the things a BOM buys, each read on the caller's transaction. */

/** Whether the deal of a design is closed; `null` where the design is not the reader's to read. */
export async function closedIn(
  tx: TenantScopedDb,
  reader: Reader,
  designId: string,
): Promise<boolean | null> {
  const { tenantId } = reader;
  const [row] = await tx
    .select({ state: deal.state })
    .from(design)
    .innerJoin(dealRows(), itsDeal(design))
    .where(and(eq(design.tenantId, tenantId), eq(design.id, designId), designReadWhere(reader)));
  return row === undefined ? null : isClosedState(row.state);
}

const termsOf = (table: typeof bomRate | typeof designBomRate) => ({
  thing: table.thing,
  rate: table.amount,
  taxPct: table.taxPct,
  supplier: table.supplier,
});

/** What was last said of the things asked, on the caller's transaction. */
export async function knownIn(
  tx: TenantScopedDb,
  buyer: Buyer,
  designId: string,
  things: readonly BoughtThing[],
): Promise<readonly StandingTerms[]> {
  const { tenantId } = buyer;
  const keys = [...new Set(things.map(boughtKeyOf))];
  const items = [...new Set(things.flatMap((each) => (each.of === 'item' ? [each.item] : [])))];
  const steel = things.some(({ of }) => of === 'steel') ? await steelPriceIn(tx, tenantId) : null;
  const prices = await itemPricesIn(tx, buyer, items);
  const saved = await tx
    .select(termsOf(bomRate))
    .from(bomRate)
    .where(and(eq(bomRate.tenantId, tenantId), inArray(bomRate.thing, keys)));
  const typed = await tx
    .select(termsOf(designBomRate))
    .from(designBomRate)
    .where(
      and(
        eq(designBomRate.tenantId, tenantId),
        eq(designBomRate.designId, designId),
        inArray(designBomRate.thing, keys),
      ),
    );
  const byKey = (rows: typeof saved) =>
    new Map(rows.map(({ thing, ...terms }) => [thing, terms] as const));
  const [savedOf, typedOf] = [byKey(saved), byKey(typed)];
  return things.map((thing) => {
    const key = boughtKeyOf(thing);
    const own = savedOf.get(key) ?? NOTHING_SAID;
    const price = thing.of === 'item' ? prices.get(thing.item) : undefined;
    // An item that left the catalog has its price here, as whatever no catalog holds.
    const rate = thing.of === 'steel' ? steel : price ? price.rate : own.rate;
    return {
      design: typedOf.get(key) ?? NOTHING_SAID,
      // The tax the company gave the item in its catalog, until it says another here.
      saved: { ...own, rate, taxPct: own.taxPct ?? price?.taxPct ?? null },
    };
  });
}

/** The suppliers the company named, in its saved rates and in its designs: those named last, first. */
export async function suppliersIn(
  tx: TenantScopedDb,
  tenantId: string,
  most: number,
): Promise<string[]> {
  const namedIn = (table: typeof bomRate | typeof designBomRate) =>
    tx
      .select({ name: table.supplier, at: max(table.updatedAt) })
      .from(table)
      .where(and(eq(table.tenantId, tenantId), isNotNull(table.supplier)))
      .groupBy(table.supplier)
      .orderBy(desc(max(table.updatedAt)))
      .limit(most);
  const rows = [...(await namedIn(bomRate)), ...(await namedIn(designBomRate))];
  const lastFirst = rows.sort((a, b) => Number(b.at) - Number(a.at));
  return [...new Set(lastFirst.flatMap(({ name }) => (name === null ? [] : [name])))].slice(
    0,
    most,
  );
}

/** Whoever changed it since the person saw it; `null` where the row does not say who, as after two changes of it. */
export async function changedBy(
  tx: TenantScopedDb,
  buyer: Buyer,
  designId: string,
  { thing, seen }: { readonly thing: BoughtThing; readonly seen: StandingTerms },
  { now, change }: { readonly now: StandingTerms; readonly change: TermsChange },
): Promise<PricedBy | null> {
  if (change.on === 'saved' && change.field === 'rate') {
    if (thing.of === 'steel') return steelPricedByIn(tx, buyer.tenantId);
    const by = thing.of === 'item' ? await itemPricedByIn(tx, buyer, thing.item) : null;
    if (by !== null) return by;
  }
  if (!changedAlone(now, seen, change)) return null;
  const table = change.on === 'design' ? designBomRate : bomRate;
  const [row] = await tx
    .select({ userId: userAccount.id, name: userAccount.name, taxPct: table.taxPct })
    .from(table)
    .innerJoin(userAccount, eq(userAccount.id, table.updatedBy))
    .where(
      and(
        eq(table.tenantId, buyer.tenantId),
        eq(table.thing, boughtKeyOf(thing)),
        change.on === 'design' ? eq(designBomRate.designId, designId) : undefined,
      ),
    );
  if (row === undefined) return null;
  // The tax the company has of an item may be its catalog's own: this row's last writer did not say it.
  if (change.on === 'saved' && change.field === 'taxPct' && row.taxPct === null) return null;
  return { userId: row.userId, name: row.name };
}
