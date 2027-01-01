# @raylinea/api — NestJS, the only HTTP surface for companies

Controller → service → repository. A controller implements a ts-rest contract and holds no business logic.

## Where files go

- `src/app.ts`: `createApp()` is the one boot path. `src/config/env.ts`: the typed env.
- `src/common/`: plumbing that two or more modules need.
- `src/modules/<m>/`: `<m>.module|public|controller|service|repository.ts`. `internal/` holds what only its own service uses.
- A file over 300 lines splits by subarea in the same folder: `invitation.answers.service.ts`.
- `src/scripts/<verb>-<noun>.ts`: boots the app, calls a service, exits. Never a repository, no logic.

## Commands

- `pnpm --filter @raylinea/api dev | build | typecheck`
- `pnpm --filter @raylinea/api pack:publish`: stores the market pack as its next revision.
- `curl localhost:8084/health`: alive. `/health/ready`: ready.

## Local conventions

- Never write a route outside a contract.
- Every route has an entry in its controller's `RouteAccessMap`: `public`, `session-cookie`, `session`, `member` or `owner`. Read the session with `sessionOf(req)`.
- Tenancy has three layers: the guard, the repository filter, RLS. The tenant id comes from the session, never from the client.
- Another company's row answers 404, never 403.
- Throw the shared 400, 403 and 500; never return them. A status the route does not declare leaves as an opaque `INTERNAL`.
- A `details[]` path is the schema field (`phone`), never `body.phone`.
- A route's own error code: throw `ContractException` with that code and an explicit `HttpStatus`, or the wrong code ships with no error.
- A list orders by its sort key, then `id` in the same direction. It takes `paginationQuerySchema` and counts `totalCount` with the same `where`.
- A create route takes `createHeadersSchema` and answers a retry through `creationKeyOf`. A row unique by its content needs no key.
- An audited `PUT` or `PATCH` that changes nothing writes and records nothing.
- Write the log entry with `recordAuditEntry` in the same transaction. It holds ids, never names. The audit module imports no other module.
- A background job starts from an outbox row: `recordOutboxEvent(tx, …)` in the same transaction, then `OutboxDispatcher.dispatchNow` after the commit.
- Start a workflow only through `TemporalGateway`, with its contract from `@raylinea/contracts/workflows`.
- `x-request-id` is set only in `common/request-id.ts`. Name it with `REQUEST_ID_HEADER`.
- Add a redaction path only in `common/logging.ts`. Errors are logged through an allowlist; never make it a denylist.
- In development the sign-in code and the invite link are in the api log (`Message for +91…`). The invite's line needs the worker and Temporal.

## Done means

- The route is checked on the running api, its failures too: a bad request names its field, and a broken response answers an opaque `INTERNAL`.
- The response's request id is in the log, with no personal data.

## Traps

- `dev` runs tsx, which emits no decorator metadata: put `@Inject(Token)` on every constructor parameter, then boot once. `tsc` does not see a missing one.
- `app_user` cannot change the `tenant` row: the update answers empty, with no error. A setting a company edits gets its own table with a `FOR ALL` policy.
- An opaque `INTERNAL` at every sign-in means an old local database: run `pnpm db:migrate`, then `pack:publish`, on `raylinea_test` (`CLAUDE.md` §5). If `raylinea_dev` lags, tell the owner.
- Two writes that lock the same rows in opposite orders deadlock: lock the tables in one fixed order, each in id order, and read after the lock.
- A `FOR UPDATE` checks its other tables as they were before the wait: lock first, then read them in a second statement.
