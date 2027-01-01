import { membership } from '@raylinea/db';
import { and, eq } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

/** The person's own line in the company they work in now. */
export async function lockOwn(tx: CompanyTx, companyId: string, memberId: string) {
  const rows = await tx
    .select()
    .from(membership)
    .where(and(eq(membership.tenantId, companyId), eq(membership.id, memberId)))
    .for('update');
  return foundOne(rows);
}

export async function changeOwn(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
  values: Partial<Pick<typeof membership.$inferSelect, 'mutedNotices' | 'photoFileId' | 'version'>>,
): Promise<void> {
  await tx
    .update(membership)
    .set(values)
    .where(and(eq(membership.tenantId, companyId), eq(membership.id, memberId)));
}
