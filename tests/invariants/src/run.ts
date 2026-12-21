import { loadInvariantsEnv } from '@raylinea/env/server';
import { runBannedWordOtherFiles } from './banned-word-other-files';
import { runBiomePluginScopes } from './biome-plugin-scopes';
import { runBrandRegistry } from './brand-registry';
import { runBuildOrderHolds } from './build-order-holds';
import { runDockerfileUnprivileged } from './dockerfile-unprivileged';
import { runEnumParity } from './enum-parity';
import { runEnvExampleComplete } from './env-example-complete';
import { runFormatInvariants } from './format-rendering';
import { runLanguageFonts } from './language-fonts';
import { runMatrixMirrorsF2 } from './matrix-mirrors-f2';
import { REPO_ROOT } from './repo-root';
import { runSchemaParity } from './schema-parity';
import { runTableTenancyScan } from './table-tenancy-scan';
import { runTemplateKeysMirrorF6 } from './template-keys-mirror-f6';
import { runTenancyInvariants } from './tenancy-rls';
import { runTenantIdOnTheWire } from './tenant-id-on-the-wire';
import { runTenantPin, runTenantPinCallSites } from './tenant-pin';
import { runUiColourPairs } from './ui-colour-pairs';
import { runUiHalvesShareParts } from './ui-halves-share-parts';
import { runVocabularyCopies } from './vocabulary-copies';

/**
 * Locked invariant runner. Sets: tenancy (live), table scoping (live), enum parity (live),
 * schema parity (live), tenant-pin (live, and static over its call sites), tenant-id-on-the-wire
 * (static), format rendering (static, F3-19…F3-24), matrix-mirrors-f2 (static, F2-25),
 * brand-registry (static), template-keys-mirror-f6 (static, F6-26), and the static repo
 * checks: vocabulary-copies, dockerfile-unprivileged,
 * banned-word-other-files, env-example-complete, language-fonts,
 * biome-plugin-scopes, build-order-holds, ui-colour-pairs.
 * Requires a migrated database via DATABASE_URL/DATABASE_ADMIN_URL; skips LOUDLY when
 * absent (CI always provides one — see .github/workflows/ci.yml).
 */
async function main() {
  const env = loadInvariantsEnv();
  runTenantIdOnTheWire(); // static — needs no database, must never be skipped
  runFormatInvariants(); // static — the format layer needs no database either
  runMatrixMirrorsF2(); // static — the permission matrices equal the PRD, cell for cell
  runBrandRegistry(REPO_ROOT); // static — every brand is enrolled with the cast check
  runTemplateKeysMirrorF6(); // static — the message-template keys equal F6-26's exhaustive list
  runTenantPinCallSites(REPO_ROOT); // static — every tenant pin call is transaction-local
  runVocabularyCopies(REPO_ROOT); // static — no package copies an owner's vocabulary
  runDockerfileUnprivileged(REPO_ROOT); // static — every server image drops root
  runBannedWordOtherFiles(REPO_ROOT); // static — no "quote" in catalogs, SQL or markup
  runEnvExampleComplete(REPO_ROOT); // static — .env.example names every schema variable
  await runLanguageFonts(REPO_ROOT); // static — reads the BUILT i18n and theme packages
  runBiomePluginScopes(REPO_ROOT); // static — every lint plugin covers a place that exists
  runBuildOrderHolds(REPO_ROOT); // static — every file placed, no loop, later-block waits recorded
  runUiColourPairs(REPO_ROOT); // static — every colour ui sets on a background is a declared pair
  runUiHalvesShareParts(REPO_ROOT); // static — a phone half draws the shared parts its web half does
  const url = env.DATABASE_ADMIN_URL ?? env.DATABASE_URL;
  if (!url) {
    // Fail CLOSED in CI: a skipped invariant that reports success is worse than no
    // invariant at all — that is exactly how the tenancy gate went unexecuted for the
    // whole of the foundation phase, and again because nothing loaded .env.local.
    if (env.CI) {
      throw new Error(
        'INVARIANTS NOT RUN: DATABASE_URL/DATABASE_ADMIN_URL missing under CI. ' +
          'Check the `env` list on turbo.json’s test task — Turborepo strict env mode ' +
          'strips undeclared variables.',
      );
    }
    console.warn('SKIP invariants: DATABASE_URL/DATABASE_ADMIN_URL not set (local run only)');
    return;
  }
  // The database checks write seed rows, so the owner's development data is never their target.
  if ([env.DATABASE_ADMIN_URL, env.DATABASE_URL].some((each) => each?.includes('/raylinea_dev'))) {
    throw new Error(
      'INVARIANTS NOT RUN: a database URL names raylinea_dev. Put the test-database prefix (CLAUDE.md §5) in front.',
    );
  }
  const { tables, tenantTables, hasRlsSubjectRole } = await inspectDatabase(url);

  /*
   * NEVER PROVISIONED — no application table AND no `app_user`. Every db-backed invariant below
   * reaches for that role by name (`pg_has_role(…, 'app_user', …)`), and postgres raises 42704
   * when it does not exist, so they cannot run at all rather than running vacuously.
   *
   * Roles are CLUSTER objects from infra/postgres/init/01-roles.sql: a local database has them
   * from its first boot, and CI runs that file before it migrates. Tables WITHOUT the role is a
   * different thing entirely — a broken database, not an unprovisioned one — and the scan below
   * fails on it rather than skipping.
   */
  if (tables === 0 && !hasRlsSubjectRole) {
    console.warn(
      '\n  INVARIANTS NOT RUN: the database was never provisioned or migrated — 0 application\n' +
        '  tables and no app_user role. NOTHING is proven here: not tenancy, not table\n' +
        '  scoping, not enum or schema parity. Run infra/postgres/init/01-roles.sql, then\n' +
        '  migrate.\n',
    );
    return;
  }

  if (tenantTables === 0) {
    // A tenant table is one that carries tenant_id. Global reference data (the market pack)
    // is migrated before any tenant table exists, and it IS inspected below — but a green
    // tenancy run over zero tenant tables must never read as "isolation is proven".
    console.warn(
      '\n  TENANCY VACUOUS: no table carries tenant_id yet, so cross-tenant isolation has\n' +
        '  nothing to compare and its passing below means NOTHING. The global reference\n' +
        '  tables ARE inspected — readable-global grants and the schema mirror are proven,\n' +
        "  tenancy is not. Isolation coverage returns with the identity spine's migration.\n",
    );
  }
  await runTenancyInvariants(url);
  await runTableTenancyScan(url);
  await runEnumParity(url);
  await runSchemaParity(url);
  await runTenantPin(url);
  console.log(
    tenantTables === 0
      ? 'invariants green — tenancy vacuously (see the banner above)'
      : 'invariants green',
  );
}

/**
 * What this database actually has, before anything assumes it: application tables (the
 * migration ledger is bookkeeping, not schema), how many of them are tenant tables, and whether
 * the RLS-subject role the invariants query by name exists at all.
 */
async function inspectDatabase(
  url: string,
): Promise<{ tables: number; tenantTables: number; hasRlsSubjectRole: boolean }> {
  const sql = (await import('postgres')).default(url, { max: 1, onnotice: () => {} });
  try {
    const [row] = await sql<{ tables: number; tenant_tables: number }[]>`
      select count(*)::int as tables,
             count(*) filter (where exists (
               select 1 from pg_attribute a
               where a.attrelid = c.oid and a.attname = 'tenant_id'
                 and a.attnum > 0 and not a.attisdropped))::int as tenant_tables
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'p')
        and c.relname <> 'schema_migrations'`;
    const [role] = await sql<{ n: number }[]>`
      select count(*)::int as n from pg_roles where rolname = 'app_user'`;
    return {
      tables: row?.tables ?? 0,
      tenantTables: row?.tenant_tables ?? 0,
      hasRlsSubjectRole: (role?.n ?? 0) > 0,
    };
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error('INVARIANT FAILURE');
  console.error(err);
  process.exit(1);
});
