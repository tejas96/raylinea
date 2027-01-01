import { sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

/** The product's own plumbing: it says nothing of the company. */
const OURS = ['orchestration_outbox'];
/** A hash of a secret and the mark of a repeated send help nobody who reads their data. */
const LEFT_OUT = '(_hash|^creation_key|^creation_fingerprint)$';

interface TableData {
  readonly table: string;
  readonly columns: readonly string[];
  readonly rows: readonly Readonly<Record<string, unknown>>[];
}

/**
 * Every row of the company, table by table, read from the database's own list: a later table is in it
 * without a word here. The pinned transaction sees no other company, and the filter says it again.
 */
export async function* readAllData(tx: CompanyTx, companyId: string): AsyncGenerator<TableData> {
  const tables = (await tx.execute(sql`
    select c.table_name as "table",
      array_agg(c.column_name::text order by c.ordinal_position)
        filter (where c.column_name <> 'tenant_id' and c.column_name !~ ${LEFT_OUT}) as columns
    from information_schema.columns c
    join information_schema.tables t
      on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
    group by c.table_name
    having bool_or(c.column_name = 'tenant_id')
    order by 1
  `)) as unknown as { table: string; columns: string[] }[];
  for (const { table, columns } of tables.filter((each) => !OURS.includes(each.table))) {
    const names = sql.join(
      columns.map((name) => sql.identifier(name)),
      sql`, `,
    );
    const rows = (await tx.execute(
      sql`select ${names} from ${sql.identifier(table)} where tenant_id = ${companyId} order by 1`,
    )) as unknown as Record<string, unknown>[];
    yield { table, columns, rows };
  }
}
