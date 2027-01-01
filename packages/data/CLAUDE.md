# @raylinea/data — the only way a screen reaches the api

- `.` has no framework. `./react` is the React Query adapter. No UI, navigation or business logic.
- A repository is an interface with a factory. Its types are inferred from the contract, never written by hand.
- A new repository is one edit: `createRepositoryRegistry` in `src/composition.ts`. An app builds only through `createDataLayer`, and passes `baseUrl`.
- Every failure leaves as a `DataError`. A screen never sees a `ZodError` or a ts-rest class.
- Retry is `DataError.retryable`: network, timeout and 5xx, at most twice, reads only. Never a bare `retry: N`. A write never retries.
- A read takes an `AbortSignal` and passes it on.
- `session/store.ts` is the one session store. It holds no credential, and domain's `sessionAfter` decides every move.

## Done means

- Checked on a running app with a bad body, an unknown status, a timeout, a cancel and a refused connection.

## Traps

- A body that breaks the contract is a raw `ZodError` inside the fetcher. The transport throws it on untouched, or it looks like a network failure and retries.
- Keep `DOM` in this package's `lib`. Without it every fetch option becomes `undefined`, with no error.
- A browser slows the timers of a hidden tab: count a wait from the clock, never by steps.
