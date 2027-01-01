# @raylinea/contracts — the API contract: ts-rest and Zod 3

## Where files go

- `src/<area>.ts`, or a folder when the area has several: one router per area, mounted in `src/index.ts`.
- `src/common.ts`: shared sets and schemas. `src/error.ts`: the error envelope. `src/session.ts`: who is signed in.
- `src/workflows/`: the messages of background jobs. `src/ports/`: a provider's interface and its DI token.
- `openapi/openapi.json` is emitted by `pnpm check:openapi`. Never edit it by hand.
- No implementation, no NestJS import, no fetch client here.

## Rules

- A closed set is one `z.enum` with its type exported. A map over it is a `Record`, so a new value does not compile until it is handled.
- A set that grows with the modules (Law 9) is `extensibleEnum(...)` in a response, and its reader keeps a fallback. The closed `z.enum` stays for writes and the database.
- Every route declares its errors with `errorEnvelope(z.enum([...]))`, in UPPER_SNAKE.
- A route's own entry for 400, 403 or 500 replaces the shared one: name the shared code beside it.
- The tenant id is never in a request's body or query. Only a workflow message carries it.
- Money is a decimal string in the currency's minor unit, never a float, with `currencyCode` beside it.
- A constant that a screen needs lives in `domain`. A market fact lives in the market pack. A fact only the wire knows lives here.
- Languages come from `domain`. A guard, repository or screen never imports an identity provider's type.
- A list is offset plus `totalCount`. Another way is a decision for `.ops/redesign.md`.

## Done means

- It builds, `pnpm check:openapi` passes, and the code that uses it is in the same PR.

## Traps

- Add a new base error code to `baseErrorCodes` by hand: the OpenAPI file does not show a missing one.
- A `.refine` also runs on a value that already failed. Make it return false, never throw, or a 400 becomes a 500.
- `check:openapi` refuses a new value in a response enum, a response field that can be null, and a stricter request. Add a new field instead.
- A break the owner allows goes into `openapi/accepted-breaks.txt`. Once it is on `main`, the next change empties the file.
- A name in `src/workflows/` is permanent: a renamed workflow, queue or id loses the jobs that run.
