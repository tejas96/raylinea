# @raylinea/data — the only way a screen reaches the api

- `.` has no framework. `./react` is the React Query adapter.
- A new area is `src/<area>/repository.ts` (one line for each route: `answerOf(api.task.read({ … }), 200)`), its line in `src/composition.ts`, a line for each read in `src/cache/keys.ts` (what is kept, and every value the answer depends on), and `src/react/<area>.ts`, exported by `src/react/index.ts`. An app builds only through `createDataLayer`, and passes `baseUrl`.
- A hook reads with `useCompanyRead`, `useCompanyList` (pages, with `useListState`) or `useCompanyFeed` (grows downwards). They key by company and person and wait for both.
- A hook writes with `useWrite`. After it **everything of the company is read again**: never keep a list of keys. `useMeWrite` takes over an answered `Me`; `useEntry` also drops what was read before, for another person or company, and tells the other windows.
- `src/react/window-seat.ts` is the one place that changes who a window shows. Each call carries that member (`x-member-id`), and the api refuses it with 409 `SEAT_MOVED` when the session is another's by now. An answer about another seat waits in `useElsewhere` until the app follows it.
- A change goes with the version on which the typing began, and holds only what the person turned: never the whole record, never a whole list of rights. On 409 `CONFLICT` nothing is sent again by itself.
- What a person sets for themselves with one press goes through the queue in `src/react/choices.ts`: at once on the screen, one call after another, the last press wins.
- Every failure leaves as a `DataError`. A screen never sees a `ZodError` or a ts-rest class.
- Retry is `DataError.retryable`: network, timeout and 5xx, at most twice, reads only. A write never retries.

## Traps

- A body that breaks the contract is a raw `ZodError` inside the fetcher. The transport throws it on untouched, or it looks like a network failure and retries.
- Keep `DOM` in this package's `lib`. Without it every fetch option becomes `undefined`, with no error.
- A browser slows the timers of a hidden tab: count a wait from the clock, never by steps.
