# @raylinea/api — NestJS modular monolith, the only tenant-facing HTTP surface

Controllers implement ts-rest contracts and hold no business logic: controller → service →
repository. Never a hand-rolled `@Get`/`@Post` outside a contract.

## Folder shape

```
src/app.ts · main.ts   createApp() is the ONE boot path; main.ts listens
src/config/env.ts      the app's typed env
src/common/            plumbing 2+ modules need: auth/ (guard, route-access and route-billing maps,
                       cookies, session, the print page's grant), db/ (the pools), temporal/, filters/, errors/, request-id.ts, logging.ts,
                       creation-key.ts, client-version.ts, file-names.ts
                       (what a saved file is called), pdf-pages.ts (puts a file behind the pages of a PDF)
src/modules/<m>/       <m>.module|public|controller|service|repository.ts · internal/
src/scripts/<verb>-<noun>.ts   boots the app context, calls the service of each thing it does, holds no logic, exits
                               · `redact-credentials.ts`: the scripts' shared helper, not a command
```

`internal/` holds what only the module's own service uses. A file Biome's 300-line cap stops
splits by subarea in the same folder: `settings.templates.service.ts`.

## Commands

```
pnpm --filter @raylinea/api dev | build | typecheck     # dev = tsx watch, API_PORT 8084
pnpm --filter @raylinea/api pack:publish                # the typed pack as its market's next revision, then the India platform catalog
pnpm --filter @raylinea/api billing:override --tenant <id> --staff <user id> --reason "<why>" (--credit <key>=<n> | --extend-trial)   # support's audited override
curl localhost:8084/health                               # liveness · /health/ready = readiness
```

## Local conventions

- A `src/scripts/` command calls a service, never a repository.
- **The audit module is a leaf:** other modules' repositories import `recordAuditEntry` from it.
  An entry records ids; whoever renders a name resolves it on the read side.
- **Tenancy is three layers:** the guard (session claims) → the repository filter (tenantId from
  context, never from client input) → RLS. Another tenant's row answers 404, never 403.
- **A body `details[]` path is the SCHEMA FIELD path** (`phone`, `profile.age` — never
  `body.phone`): clients feed it straight to `applyServerErrors`. A query, header or param path
  is prefixed with its source only when the bare name would be ambiguous.
- **A handler never returns the shared 400, 403 or 500:** its area router does not carry them, so
  it throws them, and the envelope filter (`common/filters/declared-statuses.ts`) answers any
  status the route does not declare as an opaque `INTERNAL`, naming the route in the log.
- `x-request-id` is assigned only in `common/request-id.ts`; name the header with
  `REQUEST_ID_HEADER` from `@raylinea/contracts`, never the literal.
- A redaction path is added only in `common/logging.ts`. Errors serialise through an ALLOWLIST
  (never turn it into a denylist), and the logged URL drops its query string, because `redact`
  reaches structured fields only.
- **A create route** takes `createHeadersSchema` (`@raylinea/contracts`) and resolves its retry
  through `creationKeyOf` (`common/creation-key.ts`), so the same idempotency key returns the first
  answer. Three kinds of row take no key: one that is unique by its own content (`design_paper`), where
  the same content returns the first row; a line of a log whose newest line decides (`design_sign`,
  `design_sign_ask`, `design_stage`), where the body names the newest line the person saw; and one that its parent holds
  once (the open draft of a lead, made from a design), found again under the parent's lock.
- **An audited `PUT` or `PATCH` sent again with what is stored** writes, records and moves nothing.
- **Start workflows through `TemporalGateway`** with the contract from
  `@raylinea/contracts/workflows`. The durable handoff is an outbox row in the SAME transaction:
  the repository calls `recordOutboxEvent(tx, …)` inside its tenant transaction, and the service
  hands the event id to `OutboxDispatcher.dispatchNow` after the commit; the sweep starts any it
  missed.
- Each controller has a `RouteAccessMap` entry for every route (`public` / `session-cookie` /
  `session` / `member` / `{ capability }`) and a `RouteBillingMap` row for every non-`GET` route (a
  `BillingCapability`, or `ungated` when it is in no paused matrix row); read the session with
  `sessionOf(req)`.
- In development the sign-in code and the invite link are written to the api log
  (`Message for +91…`). The invite's text leaves from the worker's `inviteMessage` run after the
  send commits, so its line appears only while the `worker` launch configuration and Temporal run.
- List endpoints: `orderBy(<sort key>, id)` — the id a unique tiebreak in the same direction —,
  `limit` and `page` from `paginationQuerySchema` (the service derives the offset), `totalCount`
  counted with the SAME `where` — never a divergent count query.

## Done means

Contract implemented AND checked against the running api · the FAILURE paths driven, not read:
a malformed request returns field-addressable `details[]`, a contract-violating response returns
opaque INTERNAL, and the response's request id matches the log with no PII.

## Traps

- `app_user` holds SELECT on `tenant` and a `FOR SELECT` policy, so an UPDATE to a tenant column neither errors nor happens: RLS matches no row and `returning()` comes back empty, which reads like "nothing to change", and a column-level GRANT does not fix it → a tenant-editable setting gets its own tenant-scoped table with a `FOR ALL` policy; the `tenant` row keeps the founding facts.
- `pnpm dev` runs tsx (esbuild), which emits no decorator metadata, so an implicit constructor parameter fails at boot while `tsc` stays green → explicit `@Inject(Token)` on EVERY parameter (`Reflector`, class providers and factory-built classes included), then boot it once (`curl localhost:8084/health`) before believing a service works.
- A route declaring a NON-base error code silently ships the wrong code: the envelope filter maps the status back to a code, and both sides compile → throw `ContractException` with that literal code AND an explicit `HttpStatus`.
- A local database left behind on migrations or on the market pack answers every new sign-in and every real number's code with an opaque `INTERNAL` (`RangeError: the stored IN pack … is malformed`), which reads like a bug in the screen → after pulling, run `pnpm db:migrate`, then `pnpm --filter @raylinea/api pack:publish`, on `raylinea_test` with the test-database prefix (`CLAUDE.md` §5); `raylinea_dev` is the owner's — tell them it lags.
- Two writes that take the same rows' locks in opposite orders deadlock, and the database kills one as an opaque 500 that no sequential test sees → a CRM write locks leads first, then customers, each in id order — `lockLead` (`crm.lead-lock.repository.ts`) or `lockCustomers` — and reads what it acts on after the lock.
- A condition on another table inside a `FOR UPDATE` statement is checked against the snapshot taken BEFORE the lock wait, so after a race it cannot see the winner's new row → lock first (`lockLead`, `lockLeads`), then read the scope in a separate statement.
- Deactivating a member leaves their name on the leads they owned, so work raised for "the lead's owner" lands on a person who can no longer open it, and no one sees it → a write that hands work to a stored person checks `activeMemberOf` first and falls back to the actor, as `crm.tasks.repository.ts` and `nextStepAfterReopen` do.
