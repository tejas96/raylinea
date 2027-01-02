import { companyProfile, membership, task, tenant } from '@raylinea/db';
import { dayAfter } from '@raylinea/domain';
import { and, asc, count, eq, gte, isNull, lt, lte } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { due, isOpen } from './task.repository';

/** As many as one notice names. */
const NAMED = 2;
/** The days of a week after its first one. */
const DAYS_LEFT = 6;

/** Where a company is and what its clock shows, and whether there is a team. */
export async function readWeekPlace(tx: CompanyTx, companyId: string) {
  const [company] = await tx
    .select({
      country: tenant.countryCode,
      marketCode: tenant.marketCode,
      timeZone: companyProfile.timeZone,
      name: companyProfile.brandName,
    })
    .from(tenant)
    .innerJoin(companyProfile, eq(companyProfile.tenantId, tenant.id))
    .where(eq(tenant.id, companyId));
  if (company === undefined) return null;
  const people = await tx.$count(
    membership,
    and(eq(membership.tenantId, companyId), isNull(membership.offAt)),
  );
  return { ...company, country: company.country ?? company.marketCode, people };
}

/** What is late on a day and what is due in the week from it: how many, and the first ones with whose. */
export async function readWeek(tx: CompanyTx, companyId: string, today: string) {
  const until = dayAfter(today, DAYS_LEFT);
  const open = and(eq(task.tenantId, companyId), isNull(task.archivedAt), isOpen);
  const read = async (of: ReturnType<typeof and>) => {
    const where = and(open, of);
    const [all] = await tx.select({ count: count() }).from(task).where(where);
    const first = await tx
      .select({ title: task.title, who: membership.name })
      .from(task)
      .innerJoin(
        membership,
        and(eq(membership.tenantId, task.tenantId), eq(membership.id, task.assigneeId)),
      )
      .where(where)
      .orderBy(asc(due), asc(task.id))
      .limit(NAMED);
    return { count: all?.count ?? 0, first };
  };
  return {
    until,
    late: await read(lt(task.dueOn, today)),
    due: await read(and(gte(task.dueOn, today), lte(task.dueOn, until))),
  };
}
