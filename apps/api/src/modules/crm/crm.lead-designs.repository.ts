import { type DbTransaction, design } from '@raylinea/db';
import { and, count, eq } from 'drizzle-orm';

/**
 * How many designs a lead holds. The designs themselves are the 3D studio's, an app of its own, to
 * read and write; the lead only counts them.
 */
export async function designCountOf(
  tx: DbTransaction,
  tenantId: string,
  leadId: string,
): Promise<number> {
  const [row] = await tx
    .select({ designs: count() })
    .from(design)
    .where(and(eq(design.tenantId, tenantId), eq(design.leadId, leadId)));
  return row?.designs ?? 0;
}
