import { lead, leadSourceCost } from '@raylinea/db';
import { and, count, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { type Sight, seenLeads } from '../../common/deal/lead-sight.repository';

export interface Period {
  readonly from: string;
  readonly to: string;
  readonly timeZone: string;
}

/** Those that came on the days of the period, on the company's clock. */
const arrivedIn = ({ from, to, timeZone }: Period) =>
  sql`(${lead.arrivedAt} at time zone ${timeZone})::date between ${from}::date and ${to}::date`;

/** What came from each source in a time, and what became of it. */
export async function sourcesOf(tx: CompanyTx, sight: Sight, period: Period) {
  const of = (outcome: 'won' | 'lost') =>
    sql<number>`count(*) filter (where ${lead.outcome} = ${outcome})`.mapWith(Number);
  return tx
    .select({
      source: lead.source,
      leads: count(),
      won: of('won'),
      lost: of('lost'),
      wonAmount: sql<string>`coalesce(sum(${lead.valueAmount}) filter (where ${lead.outcome} = 'won'), 0)::text`,
    })
    .from(lead)
    .where(and(seenLeads(tx, sight), isNull(lead.archivedAt), arrivedIn(period)))
    .groupBy(lead.source)
    .orderBy(desc(count()), lead.source);
}

const ANSWERS_READ = 10_000;

/** The clock of the first answer of each lead that had one, the newest first. */
export async function answersOf(tx: CompanyTx, sight: Sight, period: Period) {
  return tx
    .select({
      ownerId: lead.ownerId,
      from: sql<Date>`coalesce(${lead.askedAgainAt}, ${lead.arrivedAt})`.mapWith(lead.arrivedAt),
      triedAt: lead.triedAt,
      answerDueAt: lead.answerDueAt,
    })
    .from(lead)
    .where(
      and(
        seenLeads(tx, sight),
        isNull(lead.archivedAt),
        isNotNull(lead.answerDueAt),
        arrivedIn(period),
      ),
    )
    .orderBy(desc(lead.arrivedAt))
    .limit(ANSWERS_READ);
}

export async function costsBetween(
  tx: CompanyTx,
  companyId: string,
  from: string,
  to: string,
): Promise<{ readonly source: string; readonly amount: number }[]> {
  return tx
    .select({
      source: leadSourceCost.source,
      amount: sql<number>`sum(${leadSourceCost.amount})`.mapWith(Number),
    })
    .from(leadSourceCost)
    .where(
      and(
        eq(leadSourceCost.tenantId, companyId),
        sql`${leadSourceCost.month} >= date_trunc('month', ${from}::date)`,
        sql`${leadSourceCost.month} <= ${to}::date`,
      ),
    )
    .groupBy(leadSourceCost.source);
}

/** What was paid for a source in a month; `null` takes it away. */
export async function setCost(
  tx: CompanyTx,
  values: {
    readonly companyId: string;
    readonly memberId: string;
    readonly source: string;
    readonly month: string;
    readonly amount: number | null;
  },
): Promise<void> {
  const { companyId, source, month, amount, memberId } = values;
  const stamp = { updatedAt: new Date(), updatedBy: memberId };
  if (amount === null) {
    await tx
      .delete(leadSourceCost)
      .where(
        and(
          eq(leadSourceCost.tenantId, companyId),
          eq(leadSourceCost.source, source),
          eq(leadSourceCost.month, month),
        ),
      );
    return;
  }
  await tx
    .insert(leadSourceCost)
    .values({ tenantId: companyId, source, month, amount, ...stamp })
    .onConflictDoUpdate({
      target: [leadSourceCost.tenantId, leadSourceCost.source, leadSourceCost.month],
      set: { amount, ...stamp },
    });
}
