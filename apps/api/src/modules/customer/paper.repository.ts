import { customerPaper } from '@raylinea/db';
import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type PaperRow = typeof customerPaper.$inferSelect;

export async function papersOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<PaperRow[]> {
  return tx
    .select()
    .from(customerPaper)
    .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.customerId, customerId)))
    .orderBy(asc(customerPaper.createdAt), asc(customerPaper.id));
}

/** Those that were asked for and that nobody has checked. */
export async function askedPapersOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<PaperRow[]> {
  return tx
    .select()
    .from(customerPaper)
    .where(
      and(
        eq(customerPaper.tenantId, companyId),
        eq(customerPaper.customerId, customerId),
        isNotNull(customerPaper.askedAt),
        isNull(customerPaper.checkedAt),
      ),
    )
    .orderBy(asc(customerPaper.createdAt), asc(customerPaper.id));
}

export async function lockPaper(tx: CompanyTx, companyId: string, id: string): Promise<PaperRow> {
  const rows = await tx
    .select()
    .from(customerPaper)
    .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.id, id)))
    .for('update');
  return foundOne(rows);
}

export async function addPaper(
  tx: CompanyTx,
  values: typeof customerPaper.$inferInsert,
): Promise<PaperRow> {
  return foundOne(await tx.insert(customerPaper).values(values).returning());
}

export async function changePaper(
  tx: CompanyTx,
  { tenantId, id }: PaperRow,
  values: Partial<PaperRow>,
): Promise<PaperRow> {
  const rows = await tx
    .update(customerPaper)
    .set(values)
    .where(and(eq(customerPaper.tenantId, tenantId), eq(customerPaper.id, id)))
    .returning();
  return foundOne(rows);
}
