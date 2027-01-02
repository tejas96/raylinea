import { supportMessage } from '@raylinea/db';
import { and, desc, eq } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

/** More than anybody writes; the page shows them in one list. */
const SHOWN = 50;

export type MessageRow = typeof supportMessage.$inferSelect;

export function listMessages(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<MessageRow[]> {
  return tx
    .select()
    .from(supportMessage)
    .where(and(eq(supportMessage.tenantId, companyId), eq(supportMessage.memberId, memberId)))
    .orderBy(desc(supportMessage.sentAt), desc(supportMessage.id))
    .limit(SHOWN);
}

export async function addMessage(
  tx: CompanyTx,
  values: Omit<typeof supportMessage.$inferInsert, 'id' | 'sentAt'>,
): Promise<MessageRow> {
  const [row] = await tx
    .insert(supportMessage)
    .values({ ...values, sentAt: new Date() })
    .returning();
  if (row === undefined) throw new Error('a message was not written');
  return row;
}
