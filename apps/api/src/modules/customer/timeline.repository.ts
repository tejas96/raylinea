import type { PaginationQuery } from '@raylinea/contracts';
import { event, note, talk } from '@raylinea/db';
import type { EventType } from '@raylinea/domain';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { holdsText } from '../../common/db/list-clauses';
import { mergedFrom } from './customer-clearing.repository';

/** What happened with a customer, the newest first, each talk and note with its words. */
export async function readCustomerTimeline(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
  {
    types,
    search,
    leadId,
    limit,
    page,
  }: PaginationQuery & {
    readonly types: readonly EventType[];
    readonly search?: string;
    readonly leadId?: string;
  },
) {
  // What happened before two records were made one stands under the one that is gone.
  const ids = [customerId, ...(await mergedFrom(tx, companyId, customerId))];
  const isTalk = and(
    eq(event.subjectKind, 'talk'),
    eq(talk.tenantId, event.tenantId),
    eq(talk.id, event.subjectId),
  );
  const isNote = and(
    eq(event.subjectKind, 'note'),
    eq(note.tenantId, event.tenantId),
    eq(note.id, event.subjectId),
  );
  const where = and(
    eq(event.tenantId, companyId),
    inArray(event.customerId, ids),
    inArray(event.type, [...types]),
    leadId === undefined ? undefined : eq(event.leadId, leadId),
    // What was taken back is gone from here, and stands in the log.
    isNull(talk.archivedAt),
    isNull(note.archivedAt),
    sql`(${event.subjectKind} not in ('talk', 'note') or ${talk.id} is not null or ${note.id} is not null)`,
    search === undefined || search === ''
      ? undefined
      : holdsText([talk.note, note.text, event.actorName], search),
  );
  const rows = await tx
    .select({ event, talk, note })
    .from(event)
    .leftJoin(talk, isTalk)
    .leftJoin(note, isNote)
    .where(where)
    .orderBy(sql`${event.at} desc nulls last`, sql`${event.id} desc nulls last`)
    .limit(limit)
    .offset((page - 1) * limit);
  const [sum] = await tx
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(event)
    .leftJoin(talk, isTalk)
    .leftJoin(note, isNote)
    .where(where);
  return { rows, totalCount: sum?.count ?? 0 };
}
