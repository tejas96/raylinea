# @raylinea/contracts — the API contract: ts-rest and Zod 3

## Where files go

- `src/<area>.ts`, or a folder when the area has several: one router per area, mounted in `Areas` and `v2` in `src/index.ts`, whose types are written by name (inferred, they are too long to store). That one place puts `/v2` before every route: the live app answers in another shape at addresses that we need. Only the health routes and `GET /market-packs/{marketCode}` stand outside it.
- `src/common.ts`: shared sets and schemas. `src/error.ts`: the error envelope.
- `src/workflows/`: the messages of background jobs. `src/ports/`: a provider's interface and its DI token.
- `openapi/openapi.json` is emitted by `pnpm check:openapi`. Never edit it by hand.

## Rules

- A set that grows with the modules is `extensibleEnum(...)` in a response, and its reader keeps a fallback. The closed `z.enum` stays for writes and the database.
- Every route declares its errors: `signedInRefusals`, `recordRefusals` (one record) or `changeRefusals` (one with a version), and its own codes with `refusal('NOT_ACTIVE')`, in UPPER_SNAKE. What the words need (a time, a name) goes into `facts`.
- A list takes `listQuerySchema([...])`. A day is `daySchema`.
- A route's own entry for 400, 403, 409 or 500 replaces the shared one: name the shared code beside it (`SEAT_MOVED` for a 409 behind the door).
- The tenant id is never in a request's body or query. Only a workflow message carries it.
- Money is a decimal string in the currency's minor unit, never a float, with `currencyCode` beside it.

## Traps

- Add a new base error code to `baseErrorCodes` by hand: the OpenAPI file does not show a missing one.
- A `.refine` also runs on a value that already failed. Make it return false, never throw, or a 400 becomes a 500.
- `check:openapi` refuses a new value in a response enum, a response field that can be null, and a stricter request. Add a new field instead.
- A break the owner allows goes into `openapi/accepted-breaks.txt`. Once it is on `main`, the next change empties the file.
- A name in `src/workflows/` is permanent: a renamed workflow, queue or id loses the jobs that run.
