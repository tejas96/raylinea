import { Inject, Injectable } from '@nestjs/common';
import type { BomRateWrite } from '@raylinea/contracts';
import { bomRate, designBomRate, type TenantPool, type TenantScopedDb } from '@raylinea/db/studio';
import {
  type BoughtTerms,
  type BoughtThing,
  boughtKeyOf,
  type StandingTerms,
} from '@raylinea/domain';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq, sql } from 'drizzle-orm';
import {
  type Buyer,
  lockPricesIn,
  type PricedBy,
  savePriceIn,
  saveSteelPriceIn,
  steelHasNoRoomIn,
} from '../catalog/catalog.public';
import { firstChange, type TermsChange, withSet } from './internal/bom-terms';
import { changedBy, closedIn, knownIn, suppliersIn } from './studio.bom-terms.repository';

export type RateOutcome =
  | { readonly outcome: 'saved' | 'not-found' | 'closed' | 'no-room' }
  | {
      readonly outcome: 'changed';
      readonly now: StandingTerms;
      readonly by: PricedBy | null;
      readonly changed: TermsChange;
    };

/** The columns a change sets: a key left out stays as it is. */
const columnsOf = ({ rate, ...rest }: Partial<BoughtTerms>) => ({
  ...rest,
  ...(rate === undefined ? {} : { amount: rate }),
});

/** What a person typed for this design alone. */
async function typeForDesign(
  tx: TenantScopedDb,
  tenantId: string,
  designId: string,
  thing: BoughtThing,
  typed: Partial<BoughtTerms>,
  act: Act,
): Promise<void> {
  const last = { updatedAt: new Date(act.now), updatedBy: act.actorUserId };
  const set = { ...columnsOf(typed), ...last };
  await tx
    .insert(designBomRate)
    .values({ tenantId, designId, thing: boughtKeyOf(thing), ...set })
    .onConflictDoUpdate({
      target: [designBomRate.tenantId, designBomRate.designId, designBomRate.thing],
      set,
    });
}

/** What the company saved of a thing, written where it lives: its price may be the catalog's or the price book's. */
async function saveForAll(
  tx: TenantScopedDb,
  buyer: Buyer,
  thing: BoughtThing,
  { rate, ...said }: Partial<BoughtTerms>,
  book: BomRateWrite['book'],
  act: Act,
): Promise<void> {
  const { tenantId } = buyer;
  let here: Partial<BoughtTerms> = said;
  if (rate != null) {
    if (thing.of === 'steel') {
      if (book === undefined) throw new Error('a steel rate names no version of the price book');
      await saveSteelPriceIn(tx, buyer, rate, book, act);
    } else if (thing.of === 'part' || !(await savePriceIn(tx, buyer, thing.item, rate, act))) {
      here = { ...said, rate };
    }
  }
  if (Object.keys(here).length === 0) return;
  const last = { updatedAt: new Date(act.now), updatedBy: act.actorUserId };
  const set = { ...columnsOf(here), ...last };
  const [row] = await tx
    .insert(bomRate)
    .values({ tenantId, thing: boughtKeyOf(thing), ...set })
    .onConflictDoUpdate({ target: [bomRate.tenantId, bomRate.thing], set })
    .returning({ id: bomRate.id });
  if (row === undefined) throw new Error('the bom_rate upsert returned no row');
  await recordAuditEntry(
    tx,
    memberAct('bom.rate_saved', tenantId, { kind: 'bom_rate', ref: row.id }, act),
  );
}

/**
 * The change over what stands of the thing now, on the side or the sides it is asked for: what stands so already
 * is not written, and nothing is where a term it changes moved since.
 */
async function writeOver(
  tx: TenantScopedDb,
  buyer: Buyer,
  designId: string,
  { thing, seen, set, keep, book }: BomRateWrite,
  act: Act,
): Promise<RateOutcome> {
  const [now] = await knownIn(tx, buyer, designId, [thing]);
  if (now === undefined) throw new Error('a thing of the BOM has no terms');
  const changed = firstChange(now, seen, set, keep);
  if (changed !== null) {
    const by = await changedBy(tx, buyer, designId, { thing, seen }, { now, change: changed });
    // Their own last change of the row is no other person's.
    return { outcome: 'changed', now, changed, by: by?.userId === act.actorUserId ? null : by };
  }
  const { typed, saved } = withSet(now, set, keep);
  if (Object.keys(typed).length > 0) {
    await typeForDesign(tx, buyer.tenantId, designId, thing, typed, act);
  }
  // The design has its rate all the same: a full price book keeps out only the company's own.
  if (thing.of === 'steel' && saved.rate != null && (await steelHasNoRoomIn(tx, buyer.tenantId))) {
    return { outcome: 'no-room' };
  }
  if (Object.keys(saved).length > 0) await saveForAll(tx, buyer, thing, saved, book, act);
  return { outcome: 'saved' };
}

/**
 * What the things of a BOM cost to buy, on the runtime pool. A design is found as its reader may read it:
 * who prices and buys reaches every design, also where its deal is not theirs to open. A write takes the
 * company's one lock on its rates before it reads what stands, so of two people who change a thing at once the second is told, and nothing is lost in silence.
 */
@Injectable()
export class StudioBomRatesRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** What is known of each thing, in the order asked; `null` for a design that is not the reader's to read. */
  known(
    reader: Reader,
    buyer: Buyer,
    designId: string,
    things: readonly BoughtThing[],
    suppliers: number,
  ): Promise<{
    readonly terms: readonly StandingTerms[];
    readonly suppliers: readonly string[];
    readonly closed: boolean;
  } | null> {
    return this.db.withTenantTransaction(buyer.tenantId, async (tx) => {
      const closed = await closedIn(tx, reader, designId);
      if (closed === null) return null;
      return {
        closed,
        terms: things.length === 0 ? [] : await knownIn(tx, buyer, designId, things),
        suppliers: await suppliersIn(tx, buyer.tenantId, suppliers),
      };
    });
  }

  /** One change of a thing, on the side or the sides it is asked for; the same change again writes nothing. */
  set(
    reader: Reader,
    buyer: Buyer,
    designId: string,
    write: BomRateWrite,
    act: Act,
  ): Promise<RateOutcome> {
    const { tenantId } = buyer;
    return this.db.withTenantTransaction(tenantId, async (tx): Promise<RateOutcome> => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`bom-rate:${tenantId}`}))`);
      // A price is the catalog's or the price book's too: their own screens wait from here on.
      if (write.keep && write.set.rate != null) {
        await lockPricesIn(tx, tenantId, new Set([write.thing.of]));
      }
      // Asked under the locks: a deal that closed while this waited takes no change.
      const closed = await closedIn(tx, reader, designId);
      if (closed === null) return { outcome: 'not-found' };
      if (closed) return { outcome: 'closed' };
      return writeOver(tx, buyer, designId, write, act);
    });
  }
}

/** A copy of a design costs what its source does: what was typed for that one stands in this one too. */
export async function copyBomRates(
  tx: TenantScopedDb,
  tenantId: string,
  { from, to }: { readonly from: string; readonly to: string },
): Promise<void> {
  const rows = await tx
    .select()
    .from(designBomRate)
    .where(and(eq(designBomRate.tenantId, tenantId), eq(designBomRate.designId, from)));
  if (rows.length === 0) return;
  await tx
    .insert(designBomRate)
    .values(rows.map(({ id: _id, ...row }) => ({ ...row, designId: to })));
}
