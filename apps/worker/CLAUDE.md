# @raylinea/worker — the background jobs, on Temporal

No HTTP. Temporal itself is in `infra/temporal/`.

## Where files go

- `src/worker.workflows.ts`: the one entry of the workflow bundle. It re-exports every area's workflows.
- `src/modules/<area>/<area>.workflows.ts`: the sequence.
- `<area>.public.ts`: what the root composes. It asserts that the names match.
- `<area>.activities.ts` and `<area>.activities.types.ts`: the side effects, only when they run here.
- The examples: `modules/platform/` when the steps run here, `modules/outbox/` when they run in the api.
- `modules/business-event/` runs the listeners of an event, `modules/clock/` the jobs of the clock. A new listener or clock job is a line in the api, never a workflow here.
- `modules/lead-import/`: long work that a person asked for, in rounds. Copy it for the next one: each round is one transaction in the api that goes on where the last one ended.

## Rules

- A job starts from an outbox row (`apps/api/CLAUDE.md`). Its workflow id comes from the row's event id, so it never runs twice.
- A payload carries ids, never a document or a person's data: the history keeps it for 30 days.
- A payload only grows. Never remove or retype a field.
- Put a changed workflow behind `patched(id)`. After 30 days ship `deprecatePatch(id)`, then remove the branch. Nothing checks this for you.
- A job on a clock is a Temporal schedule that the api makes.
- To see tonight's work now, for one company: `pnpm --filter @raylinea/worker nightly --company <id> --day <YYYY-MM-DD>`. In production it takes no day but today.

## Traps

- After a change in a `*.workflows.ts`, run `pnpm --filter @raylinea/worker build` and restart the worker: `dev` runs the built bundle.
- The local token lives 12 hours. `Request unauthorized` in the log: run `pnpm infra:token`, then restart the worker.
- Never `rm -rf` `infra/temporal/pki/` while the containers run. Use `infra/temporal/scripts/make-dev-pki.sh`.
- `temporal workflow list` can be empty right after a start. Ask for a run by its id.
