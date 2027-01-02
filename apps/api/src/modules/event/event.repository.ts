import type { LogFilter, PaginationQuery } from '@raylinea/contracts';
import { event } from '@raylinea/db';
import { eventTypesOf, type SubjectKind } from '@raylinea/domain';
import { and, eq, inArray, or, type SQL, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { holdsText } from '../../common/db/list-clauses';

export type EventRow = typeof event.$inferSelect;

/** As the index `event_tenant_at_idx` has it, or a big log is sorted whole for each page. */
const newestFirst = [sql`${event.at} desc nulls last`, sql`${event.id} desc nulls last`];
const oldestFirst = [sql`${event.at} asc nulls first`, sql`${event.id} asc nulls first`];

/** The records whose history is more than their own events: what hangs on them is in it too. */
const BRANCHES: Readonly<Partial<Record<SubjectKind, AnyPgColumn>>> = {
  customer: event.customerId,
  lead: event.leadId,
  project: event.projectId,
};

async function page(
  tx: CompanyTx,
  where: SQL | undefined,
  { limit, page: number }: PaginationQuery,
  order: readonly SQL[] = newestFirst,
): Promise<{ rows: EventRow[]; totalCount: number }> {
  const [rows, totalCount] = await Promise.all([
    tx
      .select()
      .from(event)
      .where(where)
      .orderBy(...order)
      .limit(limit)
      .offset((number - 1) * limit),
    tx.$count(event, where),
  ]);
  return { rows, totalCount };
}

export function readTimeline(
  tx: CompanyTx,
  companyId: string,
  subject: { readonly kind: string; readonly id: string },
  query: PaginationQuery,
) {
  const branch = Object.hasOwn(BRANCHES, subject.kind)
    ? BRANCHES[subject.kind as SubjectKind]
    : undefined;
  const own = and(eq(event.subjectKind, subject.kind), eq(event.subjectId, subject.id));
  const where = and(
    eq(event.tenantId, companyId),
    branch === undefined ? own : or(own, eq(branch, subject.id)),
  );
  return page(tx, where, query);
}

function logWhere({ companyId, timeZone }: Actor, filter: LogFilter): SQL | undefined {
  const { search, fields, memberId, subjectKind, subjectId, area, action, from, to } = filter;
  const midnight = (day: string) => sql`(${day}::date::timestamp at time zone ${timeZone})`;
  const types =
    area === undefined && action === undefined ? null : [...eventTypesOf({ area, action })];
  return and(
    eq(event.tenantId, companyId),
    search === undefined || search === ''
      ? undefined
      : or(
          holdsText([event.subjectLabel, event.actorName, event.actingName], search),
          fields === undefined
            ? undefined
            : sql`${event.changes} ?| string_to_array(${fields}, ',')`,
        ),
    memberId === undefined
      ? undefined
      : or(eq(event.actorId, memberId), eq(event.actingId, memberId)),
    subjectKind === undefined ? undefined : eq(event.subjectKind, subjectKind),
    subjectId === undefined ? undefined : eq(event.subjectId, subjectId),
    types === null ? undefined : inArray(event.type, types),
    from === undefined ? undefined : sql`${event.at} >= ${midnight(from)}`,
    to === undefined ? undefined : sql`${event.at} < ${midnight(to)} + interval '1 day'`,
  );
}

export function readLog(tx: CompanyTx, actor: Actor, filter: LogFilter & PaginationQuery) {
  const order = filter.order === 'oldest' ? oldestFirst : newestFirst;
  return page(tx, logWhere(actor, filter), filter, order);
}

/** One portion of the file that the log is exported to. */
export async function readLogPortion(
  tx: CompanyTx,
  actor: Actor,
  filter: LogFilter,
  after: EventRow | null,
  limit: number,
): Promise<EventRow[]> {
  const isOlder =
    after === null
      ? undefined
      : sql`(${event.at}, ${event.id}) < (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`;
  return tx
    .select()
    .from(event)
    .where(and(logWhere(actor, filter), isOlder))
    .orderBy(...newestFirst)
    .limit(limit);
}
