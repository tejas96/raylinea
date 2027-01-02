import { task } from '@raylinea/db';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { due, inScope, isOpen, seenBy, type TaskRow } from './task.repository';

/** The open ones of a view that are due up to today, the longest late first. */
export async function dueTasks(
  tx: CompanyTx,
  actor: Actor,
  view: 'mine' | 'given',
  today: string,
  limit: number,
): Promise<TaskRow[]> {
  return tx
    .select()
    .from(task)
    .where(and(inScope(actor, { view }), isOpen, sql`${task.dueOn} <= ${today}::date`))
    .orderBy(asc(due), asc(task.id))
    .limit(limit);
}

/** Whether the company wrote any to-do yet, also one that is done or gone. */
export async function hasTasks(tx: CompanyTx, companyId: string): Promise<boolean> {
  const rows = await tx
    .select({ id: task.id })
    .from(task)
    .where(eq(task.tenantId, companyId))
    .limit(1);
  return rows.length > 0;
}

/** Who has open ones up to today, the most late first. */
export async function countByPerson(tx: CompanyTx, actor: Actor, today: string) {
  const late = sql<number>`count(*) filter (where ${task.dueOn} < ${today}::date)`.mapWith(Number);
  const now = sql<number>`count(*) filter (where ${task.dueOn} = ${today}::date)`.mapWith(Number);
  return tx
    .select({ memberId: task.assigneeId, late, today: now })
    .from(task)
    .where(and(seenBy(actor), isOpen, sql`${task.dueOn} <= ${today}::date`))
    .groupBy(task.assigneeId)
    .orderBy(desc(late), desc(now), asc(task.assigneeId));
}
