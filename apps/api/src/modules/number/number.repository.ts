import { numberFormat, numberSeries } from '@raylinea/db';
import type { NumberKind } from '@raylinea/domain';
import { and, eq, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

export type FormatRow = typeof numberFormat.$inferSelect;
export type SeriesRow = typeof numberSeries.$inferSelect;

export async function readFormats(tx: CompanyTx, companyId: string): Promise<FormatRow[]> {
  return tx.select().from(numberFormat).where(eq(numberFormat.tenantId, companyId));
}

export async function readSeries(tx: CompanyTx, companyId: string): Promise<SeriesRow[]> {
  return tx.select().from(numberSeries).where(eq(numberSeries.tenantId, companyId));
}

export async function readFormat(
  tx: CompanyTx,
  companyId: string,
  kind: NumberKind,
): Promise<FormatRow | null> {
  const [row] = await tx
    .select()
    .from(numberFormat)
    .where(and(eq(numberFormat.tenantId, companyId), eq(numberFormat.kind, kind)));
  return row ?? null;
}

/** Counts one on and says the number that a paper has now. */
export async function countOn(
  tx: CompanyTx,
  companyId: string,
  kind: NumberKind,
  period: string,
): Promise<number> {
  const [row] = await tx
    .insert(numberSeries)
    .values({ tenantId: companyId, kind, period, lastNumber: 1, givenNumber: 1 })
    .onConflictDoUpdate({
      target: [numberSeries.tenantId, numberSeries.kind, numberSeries.period],
      set: {
        lastNumber: sql`${numberSeries.lastNumber} + 1`,
        givenNumber: sql`${numberSeries.lastNumber} + 1`,
      },
    })
    .returning({ number: numberSeries.lastNumber });
  if (row === undefined) throw new Error('a number series gave no number');
  return row.number;
}

/** Sets where a period stands. */
export async function setSeries(tx: CompanyTx, row: SeriesRow): Promise<void> {
  const { lastNumber, givenNumber } = row;
  await tx
    .insert(numberSeries)
    .values(row)
    .onConflictDoUpdate({
      target: [numberSeries.tenantId, numberSeries.kind, numberSeries.period],
      set: { lastNumber, givenNumber },
    });
}

export async function saveFormat(tx: CompanyTx, row: FormatRow): Promise<void> {
  const { tenantId: _tenant, kind: _kind, ...values } = row;
  await tx
    .insert(numberFormat)
    .values(row)
    .onConflictDoUpdate({ target: [numberFormat.tenantId, numberFormat.kind], set: values });
}
