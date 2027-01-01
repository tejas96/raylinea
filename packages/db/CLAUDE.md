# @raylinea/db — append-only, tenant-scoped, fail-closed

> Migration numbers go in LANDING order: a branch whose merge of `origin/main` brings a migration
> renumbers its own after it, fixes every pointer that names it, and rebuilds `raylinea_test`
> (`infra/README.md`).

## What lives here / what must never live here

- This package holds the schema: the migrations and `src/schema/` are the record.
- The `./uuid` subpath is backend-only; `node:crypto` cannot resolve in a browser or Metro bundle.

## Where files go

```
migrations/NNNN_<what>.sql  the product's database: four-digit, zero-padded, next free number
studio-migrations/NNNN_…    the studio's own database, with its own numbers
src/schema/<area>.ts        the Drizzle mirror of what the migrations built
src/schema/studio.ts        the list of the tables the studio's database holds
src/client.ts               connection factory + the tenant door (`tenantPool`)
src/migrate.ts              the sha256-locked runner
```

## Commands

```
pnpm --filter @raylinea/db build | migrate | migrate:studio
pnpm db:migration:new                # drizzle-kit DRAFT into the git-ignored drizzle-draft/
pnpm --filter @raylinea/db migration:new:studio   # the same for the studio, drizzle-draft-studio/
```

A draft takes drizzle's own number and a random name (`0011_pink_yellowjacket.sql`): review it,
then move it to `migrations/` as the next free `NNNN_<what>.sql`.

`pnpm db:migrate` migrates the database `$DATABASE_ADMIN_URL` (else `$DATABASE_URL`) names in the
shell. A session migrates only the two test databases: `raylinea_test`, with the test-database prefix
(`CLAUDE.md` §5), and `raylinea_test_studio`, with the studio's line in `infra/README.md`.
`raylinea_dev` is the owner's — tell them when it lags. It prints the database before it applies
anything, and refuses a URL typed after it.

## Rules

- **The studio's tables are in both databases until the studio leaves the product's**, all but the
  cards a product sends (`src/schema/studio-cards.ts`), which only the studio's has. A change to a
  shared one is a migration in each folder, in one change; the invariants, run on each database, fail on
  the one left out for a table, a column, an index or an enum value. They do not compare a type, a
  default, a foreign key or a CHECK's text: read both files side by side for those.
- `packages/server` and `packages/studio-server` import `@raylinea/db/studio`, never the root entry. A
  table joins `src/schema/studio.ts` only when the studio owns it.
- Migrations are append-only: add a new file; the runner refuses an edited applied one.
- A migration runs in one transaction. One that cannot (`CREATE INDEX CONCURRENTLY`) starts with
  `-- raylinea:no-transaction`, separates its statements with `--> statement-breakpoint` (the
  runner sends each on its own), and makes every one idempotent (`IF NOT EXISTS`): a crash mid-apply
  runs it again.
- `lock_timeout` is 3 s: a migration stuck behind a long query aborts. Run it again; never raise
  the value.
- **Every tenant-owned table needs all four**: a `tenant_id` column · a composite index leading
  with it · an RLS policy for `app_user` checking `app.tenant_id`, fail-closed via
  `nullif(current_setting('app.tenant_id', true), '')::uuid` — after a transaction-local
  `set_config` the setting reads `''`, and a bare `::uuid` throws 22P02 · explicit grants. On a
  partitioned table every unique key includes the partition key. There are no default privileges, so
  a forgotten grant fails closed. `app_admin` is BYPASSRLS and audited.
- A global table is listed with its reason in `tests/invariants/src/table-tenancy-scan.ts`:
  unreachable or ARMED (`GLOBAL_TABLES`), or readable reference data (`GLOBAL_READABLE_TABLES`).
- A `jsonb` payload column is typed as its ENVELOPE — key names, row identity, re-minted brands —
  never as the domain aggregate; the whole is parsed in `domain`, never here.
- A tenant repository is given `tenantPool(db)`, a `TenantPool` whose one method opens a tenant
  transaction. Take `TenantScopedDb` where a read must be a tenant's own, and `DbTransaction` where
  either pool's transaction will do.
- ids are UUIDv7 generated **app-side** via `$defaultFn`; tables carry no DB-side id default, so a
  raw SQL insert must supply ids.
- An append-only ledger gets no UPDATE, DELETE or TRUNCATE grant for any role under `app_user`, and
  joins `tests/invariants/src/append-only-ledgers.ts` in the migration that lands it (`tenancy-rls`
  asserts the list).
- An identity provider's own tables are owned by ITS migrator, never authored here.
- `tenant` INSERT is deliberately NOT granted to `app_user` — signup crosses tenancy and runs on
  the explicit admin path; so do every account, code and session write.

## Done means

`pnpm db:migrate` run twice on `raylinea_test` (the second applies nothing), then the invariants. A
change to a studio table: the same with `migrate:studio` on `raylinea_test_studio`.

## Traps

- A door opened INSIDE another door is a SEPARATE transaction, not a nested one: `withTenantTransaction` runs on the pool, so the inner call takes a second connection, its work COMMITS even when the outer rolls back, and a deep nest under load starves the pool → pass the `TenantScopedDb` you already hold down to the helper; open a second door only for a truly independent unit of work.
- A `TenantScopedDb` kept past its callback still runs and reads NOTHING: the transaction has ended, so `app.tenant_id` is gone and every tenant policy matches zero rows — an empty result, never an error → do the work inside the callback and return VALUES from it, never the `tx`.
