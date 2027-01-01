# @raylinea/worker — the background jobs, on Temporal

No HTTP. Temporal itself is in `infra/temporal/`.

## Where files go

- `src/worker.workflows.ts`: the one entry of the workflow bundle. It re-exports every area's workflows.
- `src/modules/<area>/<area>.workflows.ts`: the sequence. Deterministic: no clock, no I/O.
- `<area>.public.ts`: what the root composes. It asserts that the names match.
- `<area>.activities.ts` and `<area>.activities.types.ts`: the side effects, only when they run here.
- Copy `modules/platform/` when the steps run here, `modules/outbox/` when they run in the api.

## Rules

- A job starts from an outbox row (`apps/api/CLAUDE.md`). Its workflow id comes from the row's event id, so it never runs twice.
- Every side effect is an activity, and every activity is safe to run again.
- A payload carries ids, never a document or a person's data: the history keeps it for 30 days.
- A payload only grows. Never remove or retype a field.
- Put a changed workflow behind `patched(id)`. After 30 days ship `deprecatePatch(id)`, then remove the branch. Nothing checks this for you.
- A job on a clock is a Temporal schedule that the api makes, never a timer in a process.
- A workflow's type name equals its exported function name.

## Done means

- The workflow ran through the api route that starts it, and a second run changed nothing.

## Traps

- After a change in a `*.workflows.ts`, run `pnpm --filter @raylinea/worker build` and restart the worker: `dev` runs the built bundle.
- The local token lives 12 hours. `Request unauthorized` in the log: run `pnpm infra:token`, then restart the worker.
- Never `rm -rf` `infra/temporal/pki/` while the containers run. Use `infra/temporal/scripts/make-dev-pki.sh`.
- `temporal workflow list` can be empty right after a start. Ask for a run by its id.
