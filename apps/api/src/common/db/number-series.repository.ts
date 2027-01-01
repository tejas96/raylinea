import { numberSeries } from '@raylinea/db';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { AnyTx } from './company-db';

/**
 * Held until the transaction ends. A number given, a change of a format or of the next number, and a change
 * of the country wait for each other, so that no number comes twice and none is left out. Take it before
 * any row, or two of them wait for each other for ever.
 */
export async function lockNumbers(tx: AnyTx, companyId: string): Promise<void> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`numbers:${companyId}`}, 0))`,
  );
}

/** Whether the company has given any paper a number: its country is fixed from then on. */
export async function hasNumbers(tx: AnyTx, companyId: string): Promise<boolean> {
  const given = await tx
    .select({ kind: numberSeries.kind })
    .from(numberSeries)
    .where(and(eq(numberSeries.tenantId, companyId), gt(numberSeries.givenNumber, 0)))
    .limit(1);
  return given.length > 0;
}
