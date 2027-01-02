import { companyAccount } from '@raylinea/db';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type AccountRow = typeof companyAccount.$inferSelect;

const rowOf = (companyId: string, id: string) =>
  and(
    eq(companyAccount.tenantId, companyId),
    eq(companyAccount.id, id),
    isNull(companyAccount.archivedAt),
  );

/** The open ones, held until the transaction ends when they are to change. */
export function listAccounts(tx: CompanyTx, companyId: string): Promise<AccountRow[]> {
  return tx
    .select()
    .from(companyAccount)
    .where(and(eq(companyAccount.tenantId, companyId), isNull(companyAccount.archivedAt)))
    .orderBy(asc(companyAccount.id));
}

export async function lockAccount(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<AccountRow> {
  return foundOne(await tx.select().from(companyAccount).where(rowOf(companyId, id)).for('update'));
}

export async function addAccount(
  tx: CompanyTx,
  values: typeof companyAccount.$inferInsert,
): Promise<AccountRow> {
  return foundOne(await tx.insert(companyAccount).values(values).returning());
}

export async function changeAccount(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<AccountRow>,
): Promise<AccountRow> {
  return foundOne(
    await tx.update(companyAccount).set(values).where(rowOf(companyId, id)).returning(),
  );
}

/** No account stands on invoices until the next one is put there. */
export async function clearOnInvoices(tx: CompanyTx, companyId: string): Promise<void> {
  await tx
    .update(companyAccount)
    .set({ isOnInvoices: false })
    .where(and(eq(companyAccount.tenantId, companyId), eq(companyAccount.isOnInvoices, true)));
}
