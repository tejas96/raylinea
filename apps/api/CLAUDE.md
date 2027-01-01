# @raylinea/api — NestJS, the only HTTP surface for companies

Controller → service → repository. A controller implements a ts-rest contract and holds no business logic.

## Where files go

- `src/app.ts`: `createApp()` is the one boot path. `src/config/env.ts`: the typed env.
- `src/common/`: plumbing that two or more modules need.
- `src/modules/<m>/`: `<m>.module|public|controller|service|repository.ts`. `internal/` holds what only its own service uses.
- `src/scripts/<verb>-<noun>.ts`: boots the app, calls a service, exits.

## Commands

- `pnpm --filter @raylinea/api dev | build | typecheck`
- `pnpm --filter @raylinea/api pack:publish`: stores the market pack as its next revision.
- `curl localhost:8084/health`: alive. `/health/ready`: ready.

## Local conventions

- Every route has an entry in its controller's `RouteAccessMap`, or the guard refuses it.
- Tenancy has three layers: the guard, the repository filter, RLS. The tenant id comes from the session, never from the client.
- Another company's row answers 404, never 403.
- Throw the shared 400, 403 and 500; never return them. A status the route does not declare leaves as an opaque `INTERNAL`.
- A `details[]` path is the schema field (`phone`), never `body.phone`.
- A route's own error code: throw `ContractException` with that code and an explicit `HttpStatus`, or the wrong code ships with no error.
- A list orders by its sort key, then `id` in the same direction. It takes `paginationQuerySchema` and counts `totalCount` with the same `where`.
- A create route takes `createHeadersSchema` and answers a retry through `creationKeyOf`. A row unique by its content needs no key.
- A background job starts from an outbox row: `recordOutboxEvent(tx, …)` in the same transaction, then `OutboxDispatcher.dispatchNow` after the commit.
- No personal data in the log: `common/logging.ts` logs an error through an allowlist. Never make it a denylist.

## Traps

- `dev` runs tsx, which emits no decorator metadata: put `@Inject(Token)` on every constructor parameter, then boot once. `tsc` does not see a missing one.
- `app_user` can only read the `tenant` row. A setting a company edits gets its own table with a `FOR ALL` policy.
- Lock the tables in one fixed order, each in id order, then read in a second statement: a `FOR UPDATE` checks its other tables as they were before the wait.
