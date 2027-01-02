import { lead } from '@raylinea/db';
import { type AnyColumn, and, asc, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import type { LeadRow } from './lead.repository';

const openOf = (companyId: string, column: AnyColumn, memberId: string) =>
  and(
    eq(lead.tenantId, companyId),
    eq(column, memberId),
    eq(lead.outcome, 'open'),
    isNull(lead.archivedAt),
  );

export async function countOwn(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<number> {
  return tx.$count(lead, openOf(companyId, lead.ownerId, memberId));
}

const lockOpen = (tx: CompanyTx, companyId: string, column: AnyColumn, memberId: string) =>
  tx
    .select()
    .from(lead)
    .where(openOf(companyId, column, memberId))
    .orderBy(asc(lead.id))
    .for('update');

export const lockOwn = (tx: CompanyTx, companyId: string, memberId: string): Promise<LeadRow[]> =>
  lockOpen(tx, companyId, lead.ownerId, memberId);

export const lockDesigned = (
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<LeadRow[]> => lockOpen(tx, companyId, lead.designerId, memberId);

/** Who looks after a customer now: the owner of the newest lead that has one, an open one first. */
export async function ownerOfCustomer(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ ownerId: lead.ownerId })
    .from(lead)
    .where(
      and(
        eq(lead.tenantId, companyId),
        eq(lead.customerId, customerId),
        isNull(lead.archivedAt),
        isNotNull(lead.ownerId),
      ),
    )
    .orderBy(desc(sql`${lead.outcome} = 'open'`), desc(lead.arrivedAt))
    .limit(1);
  return row?.ownerId ?? null;
}

/** New leads whose first answer is over its time, each told of once. */
export async function takeUnanswered(
  tx: CompanyTx,
  companyId: string,
  now: Date,
): Promise<LeadRow[]> {
  return tx
    .update(lead)
    .set({ lateToldAt: now })
    .where(
      and(
        eq(lead.tenantId, companyId),
        eq(lead.outcome, 'open'),
        isNull(lead.archivedAt),
        isNull(lead.triedAt),
        isNull(lead.lateToldAt),
        sql`${lead.answerDueAt} <= ${now.toISOString()}::timestamptz`,
      ),
    )
    .returning();
}

/** The sales of a customer that go on. */
export async function openLeadsOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<readonly string[]> {
  const rows = await tx
    .select({ id: lead.id })
    .from(lead)
    .where(
      and(
        eq(lead.tenantId, companyId),
        eq(lead.customerId, customerId),
        eq(lead.outcome, 'open'),
        isNull(lead.archivedAt),
      ),
    );
  return rows.map(({ id }) => id);
}

/** Whether any lead was ever written down here. */
export async function hasLeads(tx: CompanyTx, companyId: string): Promise<boolean> {
  const rows = await tx
    .select({ id: lead.id })
    .from(lead)
    .where(eq(lead.tenantId, companyId))
    .limit(1);
  return rows.length > 0;
}

/** Their leads that nobody answered yet wait for no first answer any more. */
export async function stopWaiting(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<void> {
  await tx
    .update(lead)
    .set({ answerDueAt: null })
    .where(
      and(
        eq(lead.tenantId, companyId),
        eq(lead.customerId, customerId),
        eq(lead.outcome, 'open'),
        isNull(lead.triedAt),
      ),
    );
}
