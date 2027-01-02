import { customer, lead, site, task } from '@raylinea/db';
import { and, asc, eq, isNull, notExists, or, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { type Sight, seenLeads } from '../../common/deal/lead-sight.repository';

/**
 * New leads that nobody tried to reach: one's own, and those that nobody has yet. One with a day for the
 * first word stands on that day already.
 */
const waiting = (tx: CompanyTx, sight: Sight) =>
  and(
    seenLeads(tx, sight),
    eq(lead.outcome, 'open'),
    isNull(lead.archivedAt),
    isNull(lead.triedAt),
    sql`${lead.answerDueAt} is not null`,
    or(eq(lead.ownerId, sight.memberId), isNull(lead.ownerId)),
    notExists(
      tx
        .select({ id: task.id })
        .from(task)
        .where(
          and(
            eq(task.tenantId, lead.tenantId),
            eq(task.leadId, lead.id),
            eq(task.kind, 'followUp'),
            isNull(task.doneAt),
            isNull(task.archivedAt),
          ),
        ),
    ),
  );

export async function waitingLeads(tx: CompanyTx, sight: Sight, limit: number) {
  return tx
    .select({
      id: lead.id,
      name: customer.name,
      address: site.address,
      answerDueAt: lead.answerDueAt,
    })
    .from(lead)
    .innerJoin(
      customer,
      and(eq(customer.tenantId, lead.tenantId), eq(customer.id, lead.customerId)),
    )
    .innerJoin(site, and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId)))
    .where(waiting(tx, sight))
    .orderBy(asc(lead.answerDueAt), asc(lead.id))
    .limit(limit);
}

export async function countWaiting(
  tx: CompanyTx,
  sight: Sight,
  now: Date,
  /** When today is over. */
  midnight: Date,
): Promise<{ readonly all: number; readonly late: number; readonly next: number }> {
  const [row] = await tx
    .select({
      all: sql<number>`count(*)`.mapWith(Number),
      late: sql<number>`count(*) filter (where ${lead.answerDueAt} <= ${now.toISOString()}::timestamptz)`.mapWith(
        Number,
      ),
      next: sql<number>`count(*) filter (where ${lead.answerDueAt} >= ${midnight.toISOString()}::timestamptz)`.mapWith(
        Number,
      ),
    })
    .from(lead)
    .where(waiting(tx, sight));
  return { all: row?.all ?? 0, late: row?.late ?? 0, next: row?.next ?? 0 };
}
