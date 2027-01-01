import { schema as productSchema } from '@raylinea/db';
import * as studioSchema from '@raylinea/db/studio';
import { is, Table } from 'drizzle-orm';
import { getTableConfig, isPgEnum, PgArray, type PgTable } from 'drizzle-orm/pg-core';
import type postgres from 'postgres';

/** What the code says one of the two databases holds (`packages/db`). */
export interface ModelledDatabase {
  readonly name: 'product' | 'studio';
  readonly tables: readonly PgTable[];
  /** The names its tables' enums and CHECK constraints have in Postgres. */
  readonly enums: ReadonlySet<string>;
  readonly checks: ReadonlySet<string>;
}

function modelOf(name: ModelledDatabase['name'], exported: object): ModelledDatabase {
  const all: unknown[] = Object.values(exported);
  const tables = all.filter((one): one is PgTable => is(one, Table));
  const configs = tables.map((table) => getTableConfig(table));
  return {
    name,
    tables,
    enums: new Set(
      configs.flatMap(({ columns }) =>
        columns.flatMap((column) => {
          const one = is(column, PgArray) ? column.baseColumn : column;
          const given: unknown = 'enum' in one ? one.enum : undefined;
          return isPgEnum(given) ? [given.enumName] : [];
        }),
      ),
    ),
    checks: new Set(configs.flatMap(({ checks }) => checks.map((check) => check.name))),
  };
}

/** Which of the two a connection is on: the first line of its own migration history says so. */
export async function modelOfDatabase(sql: postgres.Sql): Promise<ModelledDatabase> {
  const studio =
    await sql`select 1 from schema_migrations where filename = '0001_studio.sql'`.catch(() => []);
  return studio.length > 0 ? modelOf('studio', studioSchema) : modelOf('product', productSchema);
}

/**
 * The listed names this database must hold. The product's must hold every one, so a name missing
 * from its own model is still reported; the studio's must hold the ones its tables use.
 */
export function expectedIn<T>(
  model: ModelledDatabase,
  held: ReadonlySet<string>,
  listed: Readonly<Record<string, T>>,
): [string, T][] {
  return Object.entries(listed).filter(([name]) => model.name === 'product' || held.has(name));
}
