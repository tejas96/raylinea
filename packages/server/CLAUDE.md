# @raylinea/server — what every Nest server of this repo stands on

## What lives here / what must never live here

- `auth/` (the guard, route-access and route-billing maps, cookies, session, the print page's grant),
  `db/` (the pools, and who of a company may do what: `company-people.ts`), `temporal/`, `filters/`,
  `errors/`, `env.ts`, `server-app.ts` (boots a Nest server), `run-command.ts` (boots a command and
  exits), `redact-credentials.ts`, `request-id.ts`, `logging.ts`, `creation-key.ts`,
  `client-version.ts`, `wire-parts.ts`, `file-names.ts` (what a saved file is called), `pdf-pages.ts`
  (puts a file behind the pages of a PDF).
- `audit/`, `company/`, `file/`, `health/`, `market/`: the five modules that every server mounts.
  Another package takes one through its public file: `@raylinea/server/file`.
- `usage-meter.repository.ts`, `usage-ledger.admin.repository.ts`: a unit of use, metered in its
  producer's transaction, then written to the ledger one time.
- `plan-limits.ts`: what a file or a proposal asks of the company's plan. The product that sells the
  plans answers it in one global module (`apps/api/src/modules/billing/plan-limits.module.ts`).
- NEVER an app, the studio, a lead, a project or a price (`studio-side-knows-no-host`,
  `server-base-knows-no-studio`).

How a route, a service and a repository are written is in `apps/api/CLAUDE.md` *Local conventions*;
it holds here too.

## Traps

- The servers read this package's `dist`: an edit here changes nothing in a running one until
  `pnpm --filter @raylinea/server build`; its watch then restarts by itself.
- `.` has no entry: a file is imported by its own path (`@raylinea/server/db/tenant.token`), so a
  command that needs one door does not load every other.
