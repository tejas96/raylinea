# @raylinea/db — the schema, the migrations and the door to one company's rows

## Where files go

- `migrations/NNNN_<what>.sql`: the next free number, in the order they land on the base branch.
- `src/schema/<area>.ts`: the Drizzle mirror. `src/client.ts`: the connections and `tenantPool`. `src/migrate.ts`: the runner.
- `./uuid` is for the backend only.

## Migrations

- `pnpm db:migration:new` writes a draft into `drizzle-draft/`. Review it, then move it to `migrations/` under its number.
- `pnpm db:migrate` changes the database that the shell names. Use it only on `raylinea_test`, with the test-database prefix (`CLAUDE.md` §5).
- Never edit a migration that ran somewhere: add a new one. The runner refuses an edited one.
- If a merge brings a new migration, number yours after it, fix what names the old number, and rebuild `raylinea_test`.
- `0001_base.sql` starts the history. An older database is refused, unchanged: give the app a new empty one, and a new Temporal namespace.
- A migration runs in one transaction. One that cannot starts with `-- raylinea:no-transaction`, splits with `--> statement-breakpoint`, and uses `IF NOT EXISTS`.
- `lock_timeout` is 3 s. If a migration stops on it, run it again; never raise it.
- To rebuild `raylinea_test` empty, ask any other session that uses it, run this, then migrate and publish the pack:

```bash
docker exec raylinea-pg-local psql -U raylinea -d raylinea_dev -v ON_ERROR_STOP=1 -c 'DROP DATABASE IF EXISTS raylinea_test WITH (FORCE)' && docker exec -i raylinea-pg-local psql -U raylinea -d raylinea_dev -v ON_ERROR_STOP=1 -f - < infra/postgres/init/03-test-database.sql
```

## Tables

- **A company's table needs all four:** a `tenant_id`, an index that starts with it, an RLS policy for `app_user`, and explicit grants.
- The policy reads `nullif(current_setting('app.tenant_id', true), '')::uuid`. Without the `nullif` it throws.
- On a partitioned table every unique key includes the partition key.
- A table with no company is listed, with its reason, in `tests/invariants/src/table-tenancy-scan.ts`.
- A table that is only added to has no UPDATE, DELETE or TRUNCATE grant, and joins `tests/invariants/src/append-only-ledgers.ts`.
- Ids are UUIDv7 made in the app. A raw SQL insert must bring its own.
- A `jsonb` column is typed by its key names and ids only. `domain` parses the whole.
- A repository gets `tenantPool(db)`. Take `TenantScopedDb` for a company's own read, `DbTransaction` where either pool will do.
- `app_user` cannot insert a `tenant`. Sign-up, accounts, codes and sessions run on the admin pool.
- An identity provider's own tables belong to its migrator.

## Done means

- `pnpm db:migrate` ran twice on `raylinea_test`, the second run applied nothing, and the invariants pass.

## Traps

- A tenant transaction inside another is a separate one: its work stays when the outer one rolls back. Pass the `TenantScopedDb` you hold.
- A `TenantScopedDb` used after its callback reads nothing, with no error. Return values from the callback, never the `tx`.
- `qa_readonly` sees empty tables until you run `SET LOCAL app.tenant_id = '<uuid>'` in a transaction.
