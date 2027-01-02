import { customer, lead, site } from '@raylinea/db';
import { dayAt } from '@raylinea/domain';
import { and, desc, eq, inArray, isNull, min, sql } from 'drizzle-orm';
import { type CreationKey, type Keyed, replayOf } from '../../common/creation-key';
import type { CompanyTx } from '../../common/db/company-db';
import { lockCreationKey } from '../../common/db/creation-key-lock';
import { foundOne } from '../../common/db/found-one';
import { type Sight, seenLeads } from '../../common/deal/lead-sight.repository';

export type LeadRow = typeof lead.$inferSelect;
/** What a list can know of a lead beyond the form. */
export type LeadPast = Partial<
  Pick<
    typeof lead.$inferInsert,
    | 'arrivedAt'
    | 'closedAt'
    | 'valueAmount'
    | 'sizeKwp'
    | 'pays'
    | 'lender'
    | 'lostReason'
    | 'own'
    | 'importId'
    | 'triedAt'
  >
>;

/** A lead with whom and where it is about. */
export interface LeadWhole {
  readonly lead: LeadRow;
  readonly customer: typeof customer.$inferSelect;
  readonly site: typeof site.$inferSelect;
}

const ofLead = and(eq(customer.tenantId, lead.tenantId), eq(customer.id, lead.customerId));
const atSite = and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId));

/** The tables of every list of leads. */
export const wholeLeads = (tx: CompanyTx) =>
  tx
    .select({ lead, customer, site })
    .from(lead)
    .innerJoin(customer, ofLead)
    .innerJoin(site, atSite);

export const isThere = isNull(lead.archivedAt);

/** Those of the ids that the actor sees, the deleted only when asked for. */
export async function readLeads(
  tx: CompanyTx,
  sight: Sight,
  ids: readonly string[],
  { withDeleted = false }: { readonly withDeleted?: boolean } = {},
): Promise<LeadWhole[]> {
  if (ids.length === 0) return [];
  return wholeLeads(tx).where(
    and(seenLeads(tx, sight), withDeleted ? undefined : isThere, inArray(lead.id, [...ids])),
  );
}

export async function readLead(tx: CompanyTx, sight: Sight, id: string): Promise<LeadWhole> {
  const withDeleted = sight.rights.has('lead.delete');
  return foundOne(await readLeads(tx, sight, [id], { withDeleted }));
}

/** All leads of a customer that the actor sees: the open first, then the newest. */
export async function leadsOfCustomer(
  tx: CompanyTx,
  sight: Sight,
  customerId: string,
): Promise<LeadWhole[]> {
  const withDeleted = sight.rights.has('lead.delete');
  return wholeLeads(tx)
    .where(
      and(
        seenLeads(tx, sight),
        eq(lead.customerId, customerId),
        withDeleted ? undefined : isThere,
        isNull(lead.mergedInto),
      ),
    )
    .orderBy(
      sql`${lead.archivedAt} is not null`,
      sql`${lead.outcome} <> 'open'`,
      desc(lead.arrivedAt),
      desc(lead.id),
    );
}

/** One lead, held until the transaction ends, or the shared 404. A deleted one only when asked for. */
export async function lockLead(
  tx: CompanyTx,
  sight: Sight,
  id: string,
  { isDeleted = false }: { readonly isDeleted?: boolean } = {},
): Promise<LeadRow> {
  const rows = await tx
    .select()
    .from(lead)
    .where(
      and(
        seenLeads(tx, sight),
        eq(lead.id, id),
        isDeleted ? sql`${lead.archivedAt} is not null` : isThere,
      ),
    )
    .for('update');
  return foundOne(rows);
}

/** Without a look at who asks: for a rule or a listener. `null` when it is gone. */
export async function lockAnyLead(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<LeadRow | null> {
  const [row] = await tx
    .select()
    .from(lead)
    .where(and(eq(lead.tenantId, companyId), eq(lead.id, id), isThere))
    .for('update');
  return row ?? null;
}

/** Many at once, in one order, so that two such acts never wait for each other. */
export async function lockLeads(
  tx: CompanyTx,
  sight: Sight,
  ids: readonly string[],
): Promise<LeadRow[]> {
  return tx
    .select()
    .from(lead)
    .where(and(seenLeads(tx, sight), isThere, inArray(lead.id, [...ids])))
    .orderBy(lead.id)
    .for('update');
}

/** With a key, a second send finds what the first made. */
export async function sentBefore(
  tx: CompanyTx,
  companyId: string,
  key: CreationKey,
): Promise<Keyed<LeadRow> | null> {
  await lockCreationKey(tx, key);
  const [before] = await tx
    .select()
    .from(lead)
    .where(and(eq(lead.tenantId, companyId), eq(lead.creationKey, key.key)));
  return before === undefined ? null : replayOf(before, before.creationFingerprint, key);
}

export async function addLead(tx: CompanyTx, values: typeof lead.$inferInsert): Promise<LeadRow> {
  return foundOne(await tx.insert(lead).values(values).returning());
}

export async function changeLead(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<LeadRow>,
): Promise<LeadRow> {
  const rows = await tx
    .update(lead)
    .set(values)
    .where(and(eq(lead.tenantId, companyId), eq(lead.id, id)))
    .returning();
  return foundOne(rows);
}

/** The day on which a customer first asked for something themselves; `null` for one from a list. */
export async function firstEnquiryOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
  timeZone: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ at: min(lead.arrivedAt) })
    .from(lead)
    .where(
      and(eq(lead.tenantId, companyId), eq(lead.customerId, customerId), isNull(lead.importId)),
    );
  return row?.at == null ? null : dayAt({ timeZone }, +row.at);
}
