# @raylinea/api — NestJS, the only HTTP surface for companies

Controller → service → repository. A controller implements a ts-rest contract and holds no business logic.

## Where files go

- `src/app.ts`: `createApp()` is the one boot path. `src/config/env.ts`: the typed env.
- `src/common/`: plumbing that two or more modules need.
- `src/modules/<m>/`: `<m>.module|public|controller|service|repository.ts`. `internal/` holds what only its own service uses.
- `src/scripts/<verb>-<noun>.ts`: boots the app, calls a service, exits.

## What a module plugs into

A module adds itself in `onModuleInit`, and `common/` never names one. `modules/task/task.links.ts` shows all of it.

- `recordEvent(tx, actor, …)` (`common/events`): one for each change, in its transaction. Old and new values come from `changesBetween`. Its type is a line in `packages/domain/src/events/` and a word `event.<type>`.
- `EventListeners`: what follows from an event, later and with retries. It can run twice.
- `NoticeRules`: which event puts a line in whose bell. Its kind is a line in `packages/domain/src/notices/`. Who did it gets none, unless the rule says `reachesDoer`.
- `ClockJobs`: work that comes due by time, per company (`due`, `run`) or for the product (`sweep`, and `sweepOne` for the same work in one company, which the `nightly` command runs).
- `Subjects`: how another module reads your record's name, and whether the actor may see it. To-dos, files and histories ask it.
- `SearchSources`: the search box. `OpenWork`: what is handed over when a person leaves.
- `makeTask` (`modules/task/task.public.ts`): a to-do that a rule writes, once for each `sourceKey`.
- `hangFile` (`modules/file/file.public.ts`): ties an uploaded file to your record. Only the person who sent it can hang it (`by`). A kind with `lifeMs` is taken away by itself.
- `HomeSteps`, `HomeLines`, `WaitingCounts` (`common/home`): a step of the first days, what a person has to do today, and the count behind a page's line in the menu. Their names are lines in `packages/domain/src/home/`.
- `FactSources` (`common/facts`): what is known of your record, for conditions, prices and templates. The names are lines in `packages/domain/src/facts/`; `GET /facts/…` shows them, without those of a right the reader lacks.
- `DealSources` (`common/deal`): what your part knows of each sale, for the line and the next step of the customer page, the board and the first page. `read` answers for hundreds at once.
- `moveLead(tx, actor, leadId, meaning)` and `setFollowUpBy` (`modules/customer/customer.public.ts`): your part takes the lead to its stage, only forwards, and sets when to call again.
- `TaskKinds` (`modules/task`): a to-do that is really a step of your record (a next call, a visit). It is told when somebody ticks or moves it in the list.
- `Subjects.seenBy`: with it your record takes notes (`modules/note`) and @names, and a to-do about it warns whoever gives it to somebody who cannot open it.
- `PersonalData` (`common/personal-data`): what you keep of a customer as a person, to show, to hand out and to end. A table with a customer in it needs one.
- `PlaceService` (`modules/place`): an address looked up, and a pin for one. Without `GEOCODER_URL` it finds nothing and says so.
- `NumberService.giver` (`modules/number/number.public.ts`): the next number of a paper, without a gap. Ask for it before the transaction, call it inside, before you lock a row. Your table has a unique key of company, kind and number.

## Commands

- `pnpm --filter @raylinea/api dev | build | typecheck`
- `pnpm --filter @raylinea/api pack:publish`: stores each market's pack as its next revision.
- `pnpm --filter @raylinea/api support`: what people wrote to us. `--answer <id> --text "…"` answers, as a notice.
- `curl localhost:8084/health`: alive. `/health/ready`: ready.

## Local conventions

- Every route has an entry in its controller's `RouteAccessMap`, or the guard refuses it.
- Tenancy has three layers: the guard, the repository filter, RLS. The tenant id comes from the session, never from the client.
- A company's market comes from `MarketPackService.packFor`, never from the pack's code: under the general rules (`ZZ`) the company's own country, currency and tax are laid over the pack there.
- Another company's row answers 404, never 403.
- Throw the shared 400, 403, 409 and 500; never return them. A status the route does not declare leaves as an opaque `INTERNAL`.
- A `details[]` path is the schema field (`phone`), never `body.phone`.
- A route's own error code: throw `ContractException` with that code and an explicit `HttpStatus`, or the wrong code ships with no error.
- A list takes `listQuerySchema([...])` and builds its select from `listClauses`: search, filters, order with `id` last, page. It counts `totalCount` with the same `where`. A column of phone numbers is `as: 'phone'`, or a number typed with spaces finds nothing.
- A record that people edit has a `version`: `refuseStale` answers 409 with who changed it, `nextVersion` and `firstVersion` write it.
- One value for one row (a name, a login): look first, and wrap the write in `unlessTaken`.
- A create route takes `createHeadersSchema` and answers a retry through `creationKeyOf`. A row unique by its content needs no key.
- Read and write a company through `CompanyDb`. `write` starts the jobs that its events ask for after the commit; a write on the admin path calls `start(outboxIds)` itself.
- Long work that a person asked for (a list of thousands of rows) goes in rounds: `modules/customer/import` with `apps/worker/src/modules/lead-import`.
- A job that is no event's: `recordOutboxEvent(tx, …)` in the same transaction.
- One browser has one session and many windows. The caller says in `x-member-id` whom its window shows, and the guard answers 409 `SEAT_MOVED` when that is not the session's member. `any-seat` is only for a route that moves the session.
- The secret of a link goes through `secretLink` (`common/web-links.ts`), behind the `#`: never in a path or a query.
- `RouteAccessMap` takes `public`, `own-password`, `any-seat`, `signed-in`, `member`, `owner`, a right, `anyOf` some rights, or a page with a right. Who holds a right now: `rightHolders` (`common/db`). A refusal is an event too.
- Which leads and customers somebody sees is `sightOf` and `sightsOf` (`common/deal/lead-sight.repository.ts`), the SQL of `maySeeLead` in `domain`. A record of a sale asks there, and answers 404 to the rest.
- What an actor does is checked with `actor.rights`, what they hand on to anybody (a role, an invite, a way into a login) with `actor.grants`. They differ while somebody works as a teammate. Who stands for a thing later (who sent it, who set it) is `ownIdOf(actor)`.
- What changes a person's login, companies or role ends the ways into that login: `endOpenings` (`modules/auth/auth.public.ts`).
- A field of `changes` or `facts` that holds money ends in `Amount`. Whatever shows `changes` or `facts` passes them through `withoutMoney` (`domain`) first. A password or a token in one stops the write.
- No personal data in the log: `common/logging.ts` logs an error through an allowlist. Never make it a denylist.

## Traps

- `dev` runs tsx, which emits no decorator metadata: put `@Inject(Token)` on every constructor parameter, then boot once. `tsc` does not see a missing one.
- `app_user` can only read the `tenant` row. A setting a company edits gets its own table with a `FOR ALL` policy.
- Lock the tables in one fixed order, each in id order, then read in a second statement: a `FOR UPDATE` checks its other tables as they were before the wait.
