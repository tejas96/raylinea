import { task } from '@raylinea/db';
import type { TaskKind } from '@raylinea/domain';
import { and, eq, ne } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { isOpen, isThere, type TaskRow } from './task.repository';

/** The open follow-up or visit of a lead, held; it has one of each at most. */
export async function openOfLead(
  tx: CompanyTx,
  companyId: string,
  leadId: string,
  kind: TaskKind,
): Promise<TaskRow | null> {
  const [row] = await tx
    .select()
    .from(task)
    .where(and(isThere(companyId), isOpen, eq(task.leadId, leadId), eq(task.kind, kind)))
    .for('update');
  return row ?? null;
}

/** Every to-do of one lead becomes one of another. */
export async function rehangTasks(
  tx: CompanyTx,
  companyId: string,
  fromId: string,
  { leadId, customerId }: { readonly leadId: string; readonly customerId: string },
): Promise<void> {
  const ofLead = and(eq(task.tenantId, companyId), eq(task.leadId, fromId));
  await tx.update(task).set({ leadId, customerId }).where(ofLead);
  await tx
    .update(task)
    .set({ subjectId: leadId })
    .where(
      and(eq(task.tenantId, companyId), eq(task.subjectKind, 'lead'), eq(task.subjectId, fromId)),
    );
}

/** The open follow-ups and visits of a person, held. */
export async function lockLeadTasksOf(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<TaskRow[]> {
  return tx
    .select()
    .from(task)
    .where(and(isThere(companyId), isOpen, ne(task.kind, 'todo'), eq(task.assigneeId, memberId)))
    .for('update');
}
