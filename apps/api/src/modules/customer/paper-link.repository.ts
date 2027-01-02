import { customer } from '@raylinea/db';
import { and, eq } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

/** Whom a secret address is for, whoever may see them inside. */
export async function customerOfLink(tx: CompanyTx, companyId: string, id: string) {
  const rows = await tx
    .select({
      id: customer.id,
      name: customer.name,
      language: customer.language,
      clearedAt: customer.clearedAt,
    })
    .from(customer)
    .where(and(eq(customer.tenantId, companyId), eq(customer.id, id)));
  return foundOne(rows);
}

export const cleared = ({ clearedAt }: { readonly clearedAt: Date | null }): boolean =>
  clearedAt !== null;
