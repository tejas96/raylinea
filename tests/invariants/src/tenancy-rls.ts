import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { APPEND_ONLY_LEDGERS } from './append-only-ledgers';
import {
  assertNoRlsBypassingRoutes,
  assertPartitionChildrenUngranted,
  assertRlsArmed,
} from './rls-armed';
import { assert, expectFail } from './tenancy-write-paths';

/**
 * Tenancy invariant: with RLS on, tenant A's session cannot
 * read or write any tenant B row — generated over the schema (every table carrying
 * tenant_id), not hand-listed. Uses SET ROLE app_user to run under the RLS-subject role.
 */

export async function runTenancyInvariants(adminUrl: string) {
  const sql = postgres(adminUrl, { max: 1, onnotice: () => {} });
  const tenantA = randomUUID();
  const tenantB = randomUUID();
  const eventA = randomUUID();
  const eventB = randomUUID();

  try {
    // TENANT tables — those carrying tenant_id — identified from the catalog, never by name.
    // Partition children are excluded STRUCTURALLY via pg_inherits: a filter by name is a guess,
    // and a real tenant table that matched it would escape BOTH the arming check and the leak loop
    // below while table-tenancy-scan vouched for it as tenant-scoped. relkind
    // ('r','p') also keeps views out, which information_schema.columns did not.
    //
    // This count, not the count of every public table, is what the greenfield guards below
    // read: global reference data (the market pack) is migrated before any tenant table, and
    // proving nothing about it here is correct — table-tenancy-scan holds its grants.
    const tenantTables = (
      await sql`select c.relname as table_name
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        join pg_attribute a on a.attrelid = c.oid and a.attname = 'tenant_id' and a.attnum > 0
        where n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')
          and n.nspname not like 'pg\\_temp%' and n.nspname not like 'pg\\_toast%'
          and c.relkind in ('r', 'p')
          and not exists (select 1 from pg_inherits i where i.inhrelid = c.oid)
        order by c.relname`
    ).map((r) => r.table_name as string);

    const roleRow =
      await sql`select rolbypassrls, rolsuper from pg_roles where rolname = 'app_user'`;

    /*
     * Fires when NO `app_user` role exists. Every db-backed check below names that role, so
     * postgres raises 42704 and they cannot run at all rather than running vacuously. Roles are
     * cluster objects from `infra/postgres/init/01-roles.sql`, which CI runs before it
     * migrates and `pnpm infra:up` runs on first boot.
     *
     * Fail CLOSED where it still means something: tenant tables without the role is a broken
     * database, not an unprovisioned one.
     */
    if (roleRow.length === 0) {
      assert(
        tenantTables.length === 0,
        'app_user role exists (tenant tables are present, so the role must be too)',
      );
      console.warn(
        'tenancy invariants VACUOUS — no tenant table and no app_user role: the database was ' +
          'never provisioned. NOTHING about tenancy is proven.',
      );
      return;
    }

    // The role exists, so its properties are still worth proving.
    assert(
      !roleRow[0]?.rolbypassrls && !roleRow[0]?.rolsuper,
      'app_user has no BYPASSRLS/superuser',
    );

    /*
     * The role the application actually CONNECTS as, proven here and not only where the api
     * boots. `assertRuntimeRoleIsNotPrivileged` runs at that boot, and nothing in the gate lane
     * boots the api — so a runtime role granted BYPASSRLS would leave every check green and RLS
     * a silent no-op in production. Absent is not a failure: a database provisioned without it
     * cannot be the one the application connects to, and `01-roles.sql` creates it.
     */
    const runtimeRow =
      await sql`select rolbypassrls, rolsuper from pg_roles where rolname = 'app_runtime'`;
    if (runtimeRow.length > 0) {
      assert(
        !runtimeRow[0]?.rolbypassrls && !runtimeRow[0]?.rolsuper,
        'app_runtime has no BYPASSRLS/superuser (it is the role the api connects as)',
      );
    }

    // This whole suite proves RLS by BECOMING app_user, so the connecting role must be able to
    // `set local role app_user`. app_admin — which .env.example mandates for
    // DATABASE_ADMIN_URL — gets that membership from infra/postgres/init/01-roles.sql. Any other role
    // still cannot, and without this preflight the failure surfaces as a raw 42501 from deep
    // inside the run with nothing pointing at the cause.
    await sql
      .begin(async (tx) => {
        await tx`set local role app_user`;
      })
      .catch(() => {
        throw new Error(
          'tenancy: the connecting role cannot SET ROLE app_user, so RLS cannot be proven. ' +
            'Use a member of app_user, or the owner/superuser. app_admin and app_runtime both ' +
            'qualify (infra/postgres/init/01-roles.sql); a role created outside that file ' +
            'will not.',
        );
      });

    /*
     * Nothing below can seed or exercise isolation with no table that carries tenant_id, and the
     * catalog half would still "pass" over zero of them. The outbox is the first, so zero means its
     * migration did not run.
     */
    assert(
      tenantTables.includes('orchestration_outbox'),
      `the scan found the outbox, the first tenant table (got: ${tenantTables.join(', ') || 'none'})`,
    );

    /*
     * Seed two tenants and one outbox event each, in the admin context, so the leak loop below reads
     * real rows rather than a table that is empty whatever RLS does. The market row the tenant
     * references is the real market code; a bare registry row is harmless reference data.
     */
    await sql`insert into market_pack (market_code) values ('IN') on conflict do nothing`;
    await sql`insert into tenant (id, market_code, currency_code, created_at) values
      (${tenantA}, 'IN', 'INR', now()),
      (${tenantB}, 'IN', 'INR', now())`;
    // Dispatched already, so a running dispatcher's sweep never starts a workflow from a seed row.
    await sql`insert into orchestration_outbox
        (id, tenant_id, workflow, payload, created_at, dispatched_at) values
      (${eventA}, ${tenantA}, 'invariant', '{}', now(), now()),
      (${eventB}, ${tenantB}, 'invariant', '{}', now(), now())`;

    // `tenant` carries no tenant_id, so the scan above never returns it — but it is ARMED and must
    // prove it like the rest: enabled, forced, a canonical policy.
    const armed = [...tenantTables, 'tenant'];
    await assertRlsArmed(sql, armed);
    await assertPartitionChildrenUngranted(sql);
    await assertNoRlsBypassingRoutes(sql);

    // ── As tenant A (RLS-subject role) ──
    await sql.begin(async (tx) => {
      await tx`select set_config('app.tenant_id', ${tenantA}, true)`;
      await tx`set local role app_user`;

      for (const table of tenantTables) {
        const leaked = await tx`select count(*)::int as n from ${tx(table)}
          where tenant_id = ${tenantB}`;
        assert(leaked[0]?.n === 0, `${table}: tenant A session sees zero tenant B rows`);
      }
      const own = await tx`select id from orchestration_outbox`;
      assert(
        own.length === 1 && own[0]?.id === eventA,
        'orchestration_outbox: only own rows visible',
      );
      const tenantsVisible = await tx`select id from tenant`;
      assert(
        tenantsVisible.length === 1 && tenantsVisible[0]?.id === tenantA,
        'tenant: only own row visible',
      );
    });

    // The write path: under tenant A's pin a row of its own is accepted, and the SAME insert pointed
    // at tenant B is refused by WITH CHECK. The acceptance is proven first, so the refusal can only
    // be the policy.
    const insertFor = (tenantId: string) =>
      sql.begin(async (tx) => {
        await tx`select set_config('app.tenant_id', ${tenantA}, true)`;
        await tx`set local role app_user`;
        return await tx`insert into orchestration_outbox
            (id, tenant_id, workflow, payload, created_at, dispatched_at) values
          (${randomUUID()}, ${tenantId}, 'invariant', '{}', now(), now()) returning id`;
      });
    const written = await insertFor(tenantA);
    assert(written.length === 1, 'orchestration_outbox: own-tenant insert accepted under RLS');
    await expectFail(
      insertFor(tenantB),
      'writing a tenant B row from a tenant A session must fail',
    );

    // Fail closed: no app.tenant_id set → zero rows everywhere, the armed tables included
    await sql.begin(async (tx) => {
      await tx`set local role app_user`;
      for (const table of armed) {
        const rows = await tx`select count(*)::int as n from ${tx(table)}`;
        assert(rows[0]?.n === 0, `${table}: no tenant context → zero rows (fail closed)`);
      }
    });

    // Append-only ledgers: asserted from the CATALOG, over every mutating privilege and every
    // RLS-subject role (why a privilege question, and which ledgers: `append-only-ledgers.ts`).
    const ledgerNames = Object.keys(APPEND_ONLY_LEDGERS);
    const ledgerGrants = await sql<{ ledger: string; privilege: string; grantee: string }[]>`
      select c.relname as ledger, priv.privilege, sub.rolname as grantee
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      cross join lateral (values ('UPDATE'), ('DELETE'), ('TRUNCATE')) as priv(privilege)
      cross join lateral (
        select r.rolname from pg_roles r
        where pg_has_role(r.rolname, 'app_user', 'MEMBER')
          and not r.rolbypassrls and not r.rolsuper and r.rolname not like 'pg\\_%'
      ) as sub
      where c.relname in ${sql(ledgerNames)}
        and case when priv.privilege in ('DELETE', 'TRUNCATE')
                 then has_table_privilege(sub.rolname, c.oid, priv.privilege)
                 else has_any_column_privilege(sub.rolname, c.oid, priv.privilege) end`;
    // Two questions, two messages: a check over an empty list reports "0 grants", which reads
    // exactly like a pass, and that is how the previous list of tables nobody built survived.
    assert(
      ledgerNames.length > 0,
      'the append-only ledger list is EMPTY, so this check proved nothing. Name every ledger ' +
        'that exists; a table nobody built matches no catalog row and passes silently.',
    );
    assert(
      ledgerGrants.length === 0,
      `append-only ledgers hold ${ledgerGrants.length} mutating grant(s):\n` +
        ledgerGrants.map((g) => `      ${g.privilege} on ${g.ledger} to ${g.grantee}`).join('\n') +
        '\n      A ledger row is evidence. Revoke it — corrections are new rows, never edits.',
    );

    // Say which half proved what, and claim no more than that. "Scanned" must never again
    // read as "isolation proven", and the arming half proves a CATALOG SHAPE — enabled,
    // forced, policies matching a canonical expression — not that the policy is semantically
    // right for a schema nobody has written yet.
    console.log(
      `tenancy invariants OK — RLS armed (enabled+forced+canonical policy expression) on ` +
        `${armed.length} tables: ${armed.join(', ')}; ` +
        `no partition-child grants; no RLS-bypassing views or SECURITY DEFINER functions; ` +
        `append-only proven on ${ledgerNames.join(', ')}; ` +
        'isolation behaviourally exercised on tenant, orchestration_outbox',
    );
  } finally {
    // The seed rows go, in dependency order, on the admin path; a failure mid-run leaves nothing.
    const tenants = [tenantA, tenantB];
    await sql`delete from orchestration_outbox where tenant_id in ${sql(tenants)}`.catch(() => {});
    await sql`delete from tenant where id in ${sql(tenants)}`.catch(() => {});
    await sql.end();
  }
}
