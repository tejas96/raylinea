import { leadImport, leadImportRow } from '@raylinea/db';
import type { Cell } from '@raylinea/domain';
import { and, asc, count, desc, eq, gt, inArray, isNull, lt, type SQL, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type ImportRow = typeof leadImport.$inferSelect;
export type SheetRow = typeof leadImportRow.$inferSelect;
export type RowResult = NonNullable<SheetRow['result']>;

const isIt = (companyId: string, id: string) =>
  and(eq(leadImport.tenantId, companyId), eq(leadImport.id, id));
const rowsOf = (companyId: string, importId: string) =>
  and(eq(leadImportRow.tenantId, companyId), eq(leadImportRow.importId, importId));

export async function listImports(tx: CompanyTx, companyId: string, page: number, limit: number) {
  const mine = eq(leadImport.tenantId, companyId);
  return {
    rows: await tx
      .select()
      .from(leadImport)
      .where(mine)
      .orderBy(desc(leadImport.madeAt))
      .limit(limit)
      .offset((page - 1) * limit),
    totalCount: await tx.$count(leadImport, mine),
  };
}

export async function addImport(
  tx: CompanyTx,
  values: typeof leadImport.$inferInsert,
): Promise<ImportRow> {
  return foundOne(await tx.insert(leadImport).values(values).returning());
}

export async function readImport(tx: CompanyTx, companyId: string, id: string): Promise<ImportRow> {
  return foundOne(await tx.select().from(leadImport).where(isIt(companyId, id)));
}

export async function lockImport(tx: CompanyTx, companyId: string, id: string): Promise<ImportRow> {
  return foundOne(await tx.select().from(leadImport).where(isIt(companyId, id)).for('update'));
}

export async function changeImport(
  tx: CompanyTx,
  { tenantId, id, version }: ImportRow,
  values: Partial<ImportRow>,
): Promise<ImportRow> {
  const rows = await tx
    .update(leadImport)
    .set({ ...values, version: version + 1, updatedAt: new Date() })
    .where(isIt(tenantId, id))
    .returning();
  return foundOne(rows);
}

const AT_ONCE = 500;

export async function addRows(
  tx: CompanyTx,
  { tenantId, id: importId }: ImportRow,
  rows: readonly { readonly rowNumber: number; readonly cells: readonly Cell[] }[],
): Promise<void> {
  for (let at = 0; at < rows.length; at += AT_ONCE) {
    await tx
      .insert(leadImportRow)
      .values(
        rows
          .slice(at, at + AT_ONCE)
          .map((row) => ({ ...row, tenantId, importId, reasons: [], isNew: false })),
      )
      .onConflictDoNothing();
  }
}

/** The next rows after one, in the order of the sheet. */
export async function rowsAfter(
  tx: CompanyTx,
  { tenantId, id }: ImportRow,
  after: number,
  limit: number,
): Promise<SheetRow[]> {
  return tx
    .select()
    .from(leadImportRow)
    .where(and(rowsOf(tenantId, id), gt(leadImportRow.rowNumber, after)))
    .orderBy(asc(leadImportRow.rowNumber))
    .limit(limit);
}

/** Rows that are still to be saved, or taken back. */
export async function rowsToDo(
  tx: CompanyTx,
  { tenantId, id }: ImportRow,
  what: 'save' | 'undo',
  limit: number,
): Promise<SheetRow[]> {
  const open =
    what === 'save'
      ? and(inArray(leadImportRow.result, ['new', 'update']), isNull(leadImportRow.leadId))
      : and(sql`${leadImportRow.leadId} is not null`);
  return tx
    .select()
    .from(leadImportRow)
    .where(and(rowsOf(tenantId, id), open))
    .orderBy(asc(leadImportRow.rowNumber))
    .limit(limit);
}

export async function changeRow(
  tx: CompanyTx,
  { tenantId, id }: Pick<SheetRow, 'tenantId' | 'id'>,
  values: Partial<Pick<SheetRow, 'result' | 'reasons' | 'leadId' | 'isNew'>>,
): Promise<void> {
  await tx
    .update(leadImportRow)
    .set(values)
    .where(and(eq(leadImportRow.tenantId, tenantId), eq(leadImportRow.id, id)));
}

/** What the check found, for many rows in one write. */
export async function setResults(
  tx: CompanyTx,
  { tenantId, id }: ImportRow,
  results: readonly Pick<SheetRow, 'id' | 'result' | 'reasons'>[],
): Promise<void> {
  if (results.length === 0) return;
  await tx.execute(sql`
    update ${leadImportRow} as r set result = x.result, reasons = x.reasons
    from jsonb_to_recordset(${JSON.stringify(results)}::jsonb)
      as x(id uuid, result text, reasons jsonb)
    where r.tenant_id = ${tenantId} and r.import_id = ${id} and r.id = x.id`);
}

const asks = sql`jsonb_array_length(${leadImportRow.reasons}) > 0`;
export async function listRows(
  tx: CompanyTx,
  { tenantId, id }: ImportRow,
  result: RowResult | 'asks' | undefined,
  page: number,
  limit: number,
) {
  const narrowed: SQL | undefined =
    result === undefined
      ? undefined
      : result === 'asks'
        ? and(asks, inArray(leadImportRow.result, ['new', 'update']))
        : eq(leadImportRow.result, result);
  const where = and(rowsOf(tenantId, id), narrowed);
  return {
    rows: await tx
      .select()
      .from(leadImportRow)
      .where(where)
      .orderBy(asc(leadImportRow.rowNumber))
      .limit(limit)
      .offset((page - 1) * limit),
    totalCount: await tx.$count(leadImportRow, where),
  };
}

/** How many rows end how, and how many of them are done. */
export async function countRows(tx: CompanyTx, { tenantId, id }: ImportRow) {
  const found = await tx
    .select({
      result: leadImportRow.result,
      all: count(),
      done: sql<number>`count(${leadImportRow.leadId})`.mapWith(Number),
    })
    .from(leadImportRow)
    .where(rowsOf(tenantId, id))
    .groupBy(leadImportRow.result);
  const of = (result: RowResult) => found.find((each) => each.result === result)?.all ?? 0;
  return {
    rows: found.reduce((sum, { all }) => sum + all, 0),
    created: of('new'),
    updated: of('update'),
    skipped: of('skip'),
    failed: of('fail'),
    done: found.reduce((sum, { done }) => sum + done, 0),
  };
}

/** The rows of old imports: a day after the last act nobody needs them, and they are people. */
export async function dropOldRows(tx: CompanyTx, companyId: string, before: Date): Promise<void> {
  const old = tx
    .select({ id: leadImport.id })
    .from(leadImport)
    .where(and(eq(leadImport.tenantId, companyId), lt(leadImport.updatedAt, before)));
  await tx
    .delete(leadImportRow)
    .where(and(eq(leadImportRow.tenantId, companyId), inArray(leadImportRow.importId, old)));
}
