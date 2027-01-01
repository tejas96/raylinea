import { numberSeries } from '@raylinea/db';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { AnyTx, CompanyTx } from './company-db';

/**
 * The next number of a kind of paper, from 1 in each period. It waits for another one being given, and
 * a paper that is not written after all gives its number back with the transaction: no gap, no double.
 */
export async function nextNumber(
  tx: CompanyTx,
  companyId: string,
  series: { readonly kind: string; readonly period: string },
): Promise<number> {
  const [row] = await tx
    .insert(numberSeries)
    .values({ tenantId: companyId, ...series, lastNumber: 1 })
    .onConflictDoUpdate({
      target: [numberSeries.tenantId, numberSeries.kind, numberSeries.period],
      set: { lastNumber: sql`${numberSeries.lastNumber} + 1` },
    })
    .returning({ number: numberSeries.lastNumber });
  if (row === undefined) throw new Error('a number series gave no number');
  return row.number;
}

/** Whether the company has given any paper a number. */
export async function hasNumbers(tx: AnyTx, companyId: string): Promise<boolean> {
  const given = await tx
    .select({ kind: numberSeries.kind })
    .from(numberSeries)
    .where(and(eq(numberSeries.tenantId, companyId), gt(numberSeries.lastNumber, 0)))
    .limit(1);
  return given.length > 0;
}
