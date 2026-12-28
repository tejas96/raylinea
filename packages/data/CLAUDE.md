# @raylinea/data — the frontend SDK, the ONLY data path for the frontends

## What lives here / what must never live here

- NEVER: UI, navigation or business logic (that is `@raylinea/domain`); `baseUrl` is passed in.
  Entries: `.` (framework-free), `./react` (React Query adapter), `./react/studio` (the design
  studio's canvas hook, which asks `@raylinea/domain/studio-kernel`).

## Local conventions

- **Repositories are interfaces with factories, and their types are INFERRED from the contract,**
  never hand-written. That is what makes a data-source swap one change for every app.
- **A new repository is one edit**: add it to `createRepositoryRegistry` (`src/composition.ts`);
  apps construct only through `createDataLayer`.
- **Every failure leaves this package as a `DataError`.** A repository normalises in its own
  `catch`; raw `ZodError`s and ts-rest classes never reach a screen.
- **Retry is `DataError.retryable`, not a count**, set where the failure is classified:
  network, timeout and 5xx yes (max 2, reads only); cancellation, a declared 4xx and the timeout of a
  route whose body grows (`bodyGrows`: it already waited a minute) no. Mutations never retry. Never
  re-add a bare `retry: N`.
- **Read methods take an `AbortSignal` and forward it.** A repository that ignores it makes
  cancellation a lie all the way up.
- **`session/store.ts` is the one session store**: a `subscribe`/`getSnapshot`
  store read via `useSyncExternalStore`. It never holds a credential (the transport carries the
  cookies), and every move goes through domain's `sessionAfter`, which the store only calls. A
  device changing hands consults `HeldWork` before the new user's data loads.

## Done means

Consumed by the studio; transport, error and retry behaviour checked on the running app
(malformed body, unknown status, non-envelope, timeout, cancellation, refused connection).

## Traps

- ts-rest runs client response validation INSIDE the fetcher, so a contract mismatch reaches the transport's own `catch` as a raw `ZodError` that looks exactly like a failed request, and classified as network it becomes retryable → the transport rethrows `ZodError` untouched.
- `lib: ["ES2023", "DOM"]` in this package's tsconfig is load-bearing: without DOM, `Headers` is unknown and ts-rest's `FetchOptions` collapses to `never`, typing every fetch option `undefined` → keep the lib entry.
- A browser slows or stops the timers of a hidden tab → a countdown or elapsed time is wall-clock timestamp maths, never an interval decrement.
- iOS CFNetwork merges its own cookie copy into our header and the server answers 401 → React Native sends `credentials: 'omit'`, set in the transport, never per client.
