# @raylinea/data — the only way a screen reaches the api

- `.` has no framework. `./react` is the React Query adapter.
- A new repository is one edit: `createRepositoryRegistry` in `src/composition.ts`. An app builds only through `createDataLayer`, and passes `baseUrl`.
- Every failure leaves as a `DataError`. A screen never sees a `ZodError` or a ts-rest class.
- Retry is `DataError.retryable`: network, timeout and 5xx, at most twice, reads only. A write never retries.

## Traps

- A body that breaks the contract is a raw `ZodError` inside the fetcher. The transport throws it on untouched, or it looks like a network failure and retries.
- Keep `DOM` in this package's `lib`. Without it every fetch option becomes `undefined`, with no error.
- A browser slows the timers of a hidden tab: count a wait from the clock, never by steps.
