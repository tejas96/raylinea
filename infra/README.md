# Raylinea infrastructure — state & one-command provisioning

The api and worker run against local Docker Postgres; deploys come later.

## Temporal

The local orchestration stack, its decisions and its runbooks: `infra/temporal/README.md`.

## Hosting

One Oracle Cloud server, `raylinea-prod-01` (ARM, Ubuntu 24.04), runs `infra/server/compose.yaml`
from `/opt/raylinea`. Only the public website is on it; the api, web and worker come later.

- **One Caddy owns ports 80 and 443.** It holds the certificates and passes each domain to its own
  container. The product joins as another container and another block in `server/caddy/Caddyfile`.
- **The website goes live on a merge to `main`.** `.github/workflows/deploy-site.yml` pushes
  `ghcr.io/tejas96/raylinea-site:live`. The server's `raylinea-site.timer` pulls it within a
  minute. SSH stays closed and GitHub holds no server key.
- **To go back,** revert the commit on `main`. In a hurry, re-run the last good run of that
  workflow (GitHub keeps it for 30 days), then revert, or the next merge brings the fault back.
- **`infra/server` does not deploy itself.** After a change there, copy it to the server.

First set-up, in this order:

1. Merge. The workflow makes the image, then its live check fails: no server answers yet.
2. Point `raylinea.com` at the server. Let's Encrypt limits failed tries, so DNS comes first.
3. Copy and start, as below.
4. Re-run the workflow. Its live check must pass.

Open an Oracle Bastion session that forwards port 2222 to the server. From the repository root,
copy what is inside the folder. `deploy` owns `/opt/raylinea`:

```bash
rsync -a -e 'ssh -p 2222 -i ~/.ssh/raylinea_oracle' infra/server/ deploy@localhost:/opt/raylinea/
```

Then on the server, as `ubuntu`:

```bash
sudo cp /opt/raylinea/raylinea-site.* /etc/systemd/system/ && sudo systemctl daemon-reload
sudo docker compose --project-directory /opt/raylinea up --detach
sudo docker compose --project-directory /opt/raylinea exec caddy caddy reload --config /etc/caddy/Caddyfile
sudo systemctl enable --now raylinea-site.timer
```

## Local dev

```bash
pnpm infra:up      # from a clean clone: mints dev PKI, starts everything, bootstraps Temporal
pnpm infra:token   # re-mint the Temporal token (12-hour TTL)
pnpm infra:down    # stop, keep the data
pnpm infra:reset   # down -v — destroys the volume
```

**One Postgres container, five databases** (owner ruling 2026-08-27; the fourth 2026-10-05).
`raylinea-pg-local` on port `5544` holds `raylinea_dev` (the owner's development data) and
`raylinea_test` (live QA with its seeded QA companies, the local api tests
and the invariants — disposable, but reseed the QA companies after a reset), both on the
Drizzle migrations, `raylinea_test_studio` (the studio's own tables, from
`packages/db/studio-migrations`; disposable), plus `temporal` and `temporal_visibility` (owned by `temporal-sql-tool`). Two
migration tools, separate databases, so neither can reach the other's tables — and the tenancy
invariant scans the one database its URL names, because `pg_class` is per-database.

A branch's first build rebuilds `raylinea_test` empty, so no other branch's migration is left in
it (`pnpm infra:up` first when `docker ps` does not list `raylinea-pg-local`), then migrates it
with the test-database prefix (`CLAUDE.md` §5):

```bash
docker exec raylinea-pg-local psql -U raylinea -d raylinea_dev -v ON_ERROR_STOP=1 -c 'DROP DATABASE IF EXISTS raylinea_test WITH (FORCE)' && docker exec -i raylinea-pg-local psql -U raylinea -d raylinea_dev -v ON_ERROR_STOP=1 -f - < infra/postgres/init/03-test-database.sql
```

`raylinea_test_studio` is rebuilt the same way, with its own name and `04-studio-test-database.sql`. Its
URLs are the test ones with `_studio` behind them, so after the test-database prefix:

```bash
DATABASE_URL="${DATABASE_URL}_studio" DATABASE_ADMIN_URL="${DATABASE_ADMIN_URL}_studio" pnpm --filter @raylinea/db migrate:studio
```

The invariants run on it with the same two values in front.

Roles and databases are provisioned by `infra/postgres/init/*.sql`, which Postgres runs once on
an empty volume. Nothing is created by hand any more. Put these in `.env.local`:

```
DATABASE_URL=postgres://app_runtime:app_runtime@localhost:5544/raylinea_dev
DATABASE_ADMIN_URL=postgres://app_admin:app_admin@localhost:5544/raylinea_dev
```

Switching to the test database is the database name in both lines, then `pnpm db:migrate` with
the file exported (`set -a; . ./.env.local; set +a` — the command reads the shell, not the file)
and a restart of the api alone; web, Metro and the phones keep talking to the api. A fresh test
database holds no market pack, so before the first sign-in there run
`pnpm --filter @raylinea/api pack:publish` (it reads `.env.local` itself). `vitest.config.mts`
collects `apps/api/tests` only while both lines name `raylinea_test`, and skips them with a
warning otherwise. A volume created before
`03-test-database.sql` or `04-studio-test-database.sql` existed receives each database once:

```
docker exec -i raylinea-pg-local psql -U raylinea -d raylinea_dev -v ON_ERROR_STOP=1 -f - < infra/postgres/init/03-test-database.sql
docker exec -i raylinea-pg-local psql -U raylinea -d raylinea_dev -v ON_ERROR_STOP=1 -f - < infra/postgres/init/04-studio-test-database.sql
```

The four `TEMPORAL_TLS_*`/`TEMPORAL_AUTH_TOKEN_FILE` values ship as `/ABSOLUTE/PATH/TO/…`
placeholders. They must be ABSOLUTE: `apps/api`, the worker apps and `tests/invariants` each run
from their own directory, so no one relative value is right for all three. Run this from the repo
root and it fills them for you:

```bash
sed -i '' "s|/ABSOLUTE/PATH/TO|$PWD|g" .env.local   # GNU sed: drop the ''
```

**One object store**. `raylinea-object-store-local` is RustFS on loopback port
`9000`, speaking the S3 API the servers' one storage adapter speaks; `object-store-bucket` creates
`raylinea-files-local` for the product and `raylinea-studio-files-local` for the separate studio, and exits. `.env.example`'s `OBJECT_STORE_*` block holds the matching
local values. Without them the api keeps files in memory and no client can upload one.

Redis is not started. `REDIS_URL` is declared in `.env.example` but no service reads it
(`packages/env/src/schema/api.ts` does not list it) — Law 9, it returns with its module.

**Migrating from the old `raylinea-temporal` compose project?** Its leftover Docker network
still holds subnet `172.29.0.0/24`, and `pnpm infra:up` fails with a pool-overlap error until
it's removed — a one-time step, not an ongoing one:

```bash
docker network rm raylinea-temporal_default
```

### QA read-only role

`qa_readonly` is created by `infra/postgres/init/01-roles.sql` — no longer by hand. It can
connect and holds no write grants. Its `SELECT` grants come from the migrations, through its
`app_user` membership — `0001` grants the market pack tables.

**`qa_readonly`'s membership in `app_user` is load-bearing, and the reason is a trap worth
understanding.** Every tenant table is RLS ENABLED and FORCEd
(`tests/invariants/src/tenancy-rls.ts` asserts it), and the policies are written for
`app_user`. A read-only role with no applicable policy therefore reads **zero rows from
every tenant table** — a confident empty answer that proves nothing. That is exactly the
vacuous-pass failure this repo's invariants exist to prevent.

So `qa_readonly` inherits `app_user`'s policies but holds no write grants of its own, and a
tenant-scoped query must set the tenant first:

```sql
SET LOCAL app.tenant_id = '<uuid>';   -- inside a transaction; without it, fail-closed = 0 rows
```

## Secrets wiring (when deploys start)

The full variable census lives in [.env.example](../.env.example). Never commit values.
