import { customer, lead } from '@raylinea/db';
import { and, asc, count, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import type { StageRow } from './lead-set-up.repository';

const isThere = (companyId: string) => and(eq(lead.tenantId, companyId), isNull(lead.archivedAt));

/** How many leads stand in each stage and came from each source or were lost for each reason. */
export async function countUses(tx: CompanyTx, companyId: string) {
  const by = async (
    column: typeof lead.stageId | typeof lead.source | typeof lead.lostReason,
  ): Promise<ReadonlyMap<string, number>> => {
    const rows = await tx
      .select({ key: sql<string | null>`${column}::text`, times: count() })
      .from(lead)
      .where(isThere(companyId))
      .groupBy(column);
    return new Map(rows.flatMap(({ key, times }) => (key === null ? [] : [[key, times]])));
  };
  return {
    stages: await by(lead.stageId),
    sources: await by(lead.source),
    lostReasons: await by(lead.lostReason),
  };
}

/** All leads of some stages go to another one, the deleted ones too: no lead is left without a stage. */
export async function moveAll(
  tx: CompanyTx,
  companyId: string,
  from: readonly string[],
  to: Pick<StageRow, 'id' | 'boardId'>,
): Promise<number> {
  const rows = await tx
    .update(lead)
    .set({ stageId: to.id, boardId: to.boardId })
    .where(and(eq(lead.tenantId, companyId), inArray(lead.stageId, [...from])))
    .returning({ id: lead.id });
  return rows.length;
}

/** Every lead with its board and its customer's type, or those of one customer. */
export async function placedLeads(tx: CompanyTx, companyId: string, customerId?: string) {
  return tx
    .select({
      id: lead.id,
      boardId: lead.boardId,
      stageId: lead.stageId,
      type: customer.type,
    })
    .from(lead)
    .innerJoin(
      customer,
      and(eq(customer.tenantId, lead.tenantId), eq(customer.id, lead.customerId)),
    )
    .where(
      and(
        eq(lead.tenantId, companyId),
        customerId === undefined ? undefined : eq(lead.customerId, customerId),
      ),
    )
    .orderBy(asc(lead.id));
}

/** Puts leads on another board without a word in their history: nobody moved them, their board changed. */
export async function placeLeads(
  tx: CompanyTx,
  companyId: string,
  ids: readonly string[],
  to: Pick<StageRow, 'id' | 'boardId'>,
): Promise<void> {
  await tx
    .update(lead)
    .set({ stageId: to.id, boardId: to.boardId })
    .where(and(eq(lead.tenantId, companyId), inArray(lead.id, [...ids])));
}
