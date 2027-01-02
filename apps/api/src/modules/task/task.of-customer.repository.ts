import { file, task } from '@raylinea/db';
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

const ofCustomer = (companyId: string, customerId: string) =>
  and(eq(task.tenantId, companyId), eq(task.customerId, customerId));

export async function countTasksOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<number> {
  return tx.$count(task, ofCustomer(companyId, customerId));
}

export async function tasksOf(tx: CompanyTx, companyId: string, customerId: string) {
  return tx
    .select({
      title: task.title,
      note: task.note,
      kind: task.kind,
      dueOn: task.dueOn,
      doneAt: task.doneAt,
    })
    .from(task)
    .where(ofCustomer(companyId, customerId))
    .orderBy(asc(task.createdAt));
}

/** The work about a person who is cleared has no words any more, and its files go. */
export async function clearTasksOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<string[]> {
  const files = await tx
    .select({ id: file.id })
    .from(file)
    .where(
      and(
        eq(file.tenantId, companyId),
        eq(file.subjectKind, 'task'),
        inArray(
          file.subjectId,
          tx.select({ id: task.id }).from(task).where(ofCustomer(companyId, customerId)),
        ),
      ),
    );
  await tx
    .update(task)
    .set({ title: '', note: null, archivedAt: new Date() })
    .where(ofCustomer(companyId, customerId));
  return files.map(({ id }) => id);
}
