import type { LeadCounts, LeadFilterQuery, LeadListQuery } from '@raylinea/contracts';
import { customer, lead, leadStage, site, task } from '@raylinea/db';
import { and, asc, count, desc, eq, isNotNull, isNull, type SQL, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import type { FilterColumn } from '../../common/db/list-clauses';
import type { LeadWhole } from './lead.repository';
import {
  clausesOf,
  inView,
  type LeadScopeRead,
  town,
  whereOf,
  withFollowUp,
} from './lead-filter.repository';

const ofLead = and(eq(customer.tenantId, lead.tenantId), eq(customer.id, lead.customerId));
const atSite = and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId));
const inStage = and(eq(leadStage.tenantId, lead.tenantId), eq(leadStage.id, lead.stageId));
/** All that a filter can ask for stands in these tables, in the lists and in their counts alike. */
const wholes = (tx: CompanyTx, where: SQL | undefined) =>
  tx
    .select({ lead, customer, site })
    .from(lead)
    .innerJoin(customer, ofLead)
    .innerJoin(site, atSite)
    .innerJoin(leadStage, inStage)
    .leftJoin(task, withFollowUp)
    .where(where);

/** The same rows with the few columns that are counted. */
const found = (tx: CompanyTx, where: SQL | undefined) =>
  tx
    .select({
      id: lead.id,
      stageId: lead.stageId,
      outcome: lead.outcome,
      valueAmount: lead.valueAmount,
      triedAt: lead.triedAt,
      answerDueAt: lead.answerDueAt,
      dueOn: task.dueOn,
      hasPin: sql<boolean>`${site.latitude} is not null`.as('has_pin'),
      town: sql<string | null>`${town}`.as('town'),
      place:
        sql<number>`row_number() over (partition by ${lead.stageId} order by ${task.dueOn} asc nulls last, ${lead.arrivedAt} desc nulls last, ${lead.id})`
          .mapWith(Number)
          .as('place'),
    })
    .from(lead)
    .innerJoin(customer, ofLead)
    .innerJoin(site, atSite)
    .innerJoin(leadStage, inStage)
    .leftJoin(task, withFollowUp)
    .where(where)
    .as('found');

export async function listLeads(
  tx: CompanyTx,
  query: LeadListQuery,
  scope: LeadScopeRead,
): Promise<{ readonly rows: LeadWhole[]; readonly totalCount: number }> {
  const clauses = clausesOf(tx, query, scope);
  const where = and(whereOf(tx, query, scope), inView(query.view, scope.today));
  const some = found(tx, where);
  const [rows, [total]] = await Promise.all([
    wholes(tx, where)
      .orderBy(...clauses.orderBy)
      .limit(clauses.limit)
      .offset(clauses.offset),
    tx.select({ count: count() }).from(some),
  ]);
  return { rows, totalCount: total?.count ?? 0 };
}

export async function countLeads(
  tx: CompanyTx,
  query: Omit<LeadFilterQuery, 'view'>,
  scope: LeadScopeRead,
): Promise<LeadCounts> {
  const some = found(tx, and(whereOf(tx, unpaged(query), scope), isNull(lead.archivedAt)));
  const isOpen = eq(some.outcome, 'open');
  const of = (where: SQL | undefined) =>
    sql<number>`count(*) filter (where ${where ?? sql`true`})`.mapWith(Number);
  const [row] = await tx
    .select({
      open: of(isOpen),
      due: of(and(isOpen, sql`${some.dueOn} <= ${scope.today}::date`)),
      unanswered: of(and(isOpen, isNull(some.triedAt), isNotNull(some.answerDueAt))),
      won: of(eq(some.outcome, 'won')),
      lost: of(eq(some.outcome, 'lost')),
      all: of(undefined),
    })
    .from(some);
  if (row === undefined) throw new Error('a count gave no row');
  return row;
}

/** A longer list of values is narrowed by letters, not by ticks. */
const VALUES_MAX = 200;

/** What one column holds and how often, the most frequent first. */
export async function valuesOf(
  tx: CompanyTx,
  query: LeadFilterQuery,
  value: FilterColumn['value'],
  scope: LeadScopeRead,
): Promise<
  { readonly value: string; readonly count: number; readonly sumAmount: string | null }[]
> {
  const text = sql<string>`${value}::text`;
  const rows = tx
    .select({ value: text.as('value'), worth: lead.valueAmount })
    .from(lead)
    .innerJoin(customer, ofLead)
    .innerJoin(site, atSite)
    .innerJoin(leadStage, inStage)
    .leftJoin(task, withFollowUp)
    .where(
      and(whereOf(tx, unpaged(query), scope), inView(query.view, scope.today), sql`${text} <> ''`),
    )
    .as('rows');
  return tx
    .select({
      value: rows.value,
      count: count(),
      sumAmount: sql<string | null>`sum(${rows.worth})::text`,
    })
    .from(rows)
    .groupBy(rows.value)
    .orderBy(desc(count()), asc(rows.value))
    .limit(VALUES_MAX);
}

const unpaged = (query: Omit<LeadFilterQuery, 'view'>): LeadListQuery => ({
  ...query,
  view: 'all',
  limit: 1,
  page: 1,
});

/** How many stand in each stage and what they are worth, with the ids of the cards of one page. */
export async function boardOf(
  tx: CompanyTx,
  query: LeadFilterQuery & {
    readonly limit: number;
    readonly page: number;
    readonly stageId?: string;
  },
  scope: LeadScopeRead,
) {
  const where = and(
    whereOf(tx, query, scope),
    inView(query.view, scope.today),
    query.stageId === undefined ? undefined : eq(lead.stageId, query.stageId),
  );
  const some = found(tx, where);
  const first = (query.page - 1) * query.limit;
  const [sums, ids] = await Promise.all([
    tx
      .select({
        stageId: some.stageId,
        count: count(),
        sum: sql<string | null>`sum(${some.valueAmount})::text`,
      })
      .from(some)
      .groupBy(some.stageId),
    tx
      .select({ id: some.id })
      .from(some)
      .where(and(sql`${some.place} > ${first}`, sql`${some.place} <= ${first + query.limit}`))
      .orderBy(asc(some.stageId), asc(some.place)),
  ]);
  return { sums, ids: ids.map(({ id }) => id) };
}

const PINS_MAX = 5_000;
const TOWNS_MAX = 200;

export async function mapOf(tx: CompanyTx, query: LeadFilterQuery, scope: LeadScopeRead) {
  const where = and(
    whereOf(tx, { ...query, limit: 1, page: 1 }, scope),
    inView(query.view, scope.today),
  );
  const some = found(tx, where);
  const [rows, [total], towns] = await Promise.all([
    wholes(tx, and(where, isNotNull(site.latitude)))
      .orderBy(desc(lead.arrivedAt))
      .limit(PINS_MAX),
    tx
      .select({
        all: count(),
        withoutPin: sql<number>`count(*) filter (where not ${some.hasPin})`.mapWith(Number),
      })
      .from(some),
    tx
      .select({ name: some.town, count: count() })
      .from(some)
      .groupBy(some.town)
      .orderBy(desc(count()), asc(some.town))
      .limit(TOWNS_MAX),
  ]);
  return { rows, totalCount: total?.all ?? 0, withoutPin: total?.withoutPin ?? 0, towns };
}

/** One portion of the file that a list is exported to. */
export async function leadPortion(
  tx: CompanyTx,
  query: LeadFilterQuery,
  scope: LeadScopeRead,
  page: number,
  limit: number,
): Promise<LeadWhole[]> {
  const paged = { ...query, page, limit };
  const clauses = clausesOf(tx, paged, scope);
  return wholes(tx, and(whereOf(tx, paged, scope), inView(query.view, scope.today)))
    .orderBy(...clauses.orderBy)
    .limit(limit)
    .offset(clauses.offset);
}
