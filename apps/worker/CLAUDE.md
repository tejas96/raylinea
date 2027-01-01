# @raylinea/worker — NestJS standalone: durable background jobs

Orchestration is Temporal, in `infra/temporal/`. No HTTP surface.

## Folder shape

```
src/{config,common,modules}
src/worker.workflows.ts                        the bundle's ONE entry: re-exports every area's workflows
src/modules/<area>/<area>.workflows.ts         DETERMINISTIC. The sequence.
                   <area>.public.ts            what the root composes; asserts the name match
                   <area>.activities.types.ts  only where the steps run here: their signatures
                   <area>.activities.ts        only where the steps run here: the side effects
```

Model a new area on `modules/platform/` when its steps run here, or on `modules/outbox/` when they
run in the api beside their data (no activity files, the workflow typed against the contract's
activity interface, the registration carrying no activities).

## Commands

```
pnpm --filter @raylinea/worker dev | build | typecheck
```

## Local conventions

- **A job starts from an outbox row**, written in the SAME transaction as the change it follows
  (`apps/api/CLAUDE.md`). Its workflow id is made from the row's event id, never generated: the id is
  what stops a second run.
- **Every side effect is an activity, and every activity is idempotent**: Temporal runs it again after
  a failure.
- **A payload carries ids, never a document and never a person's data.** History keeps it for 30 days
  and any operator can read it; the activity reads the row.
- **A changed workflow must replay the runs already in flight.** Put the change behind `patched(id)`,
  wait 30 days until every older run has closed, deploy `deprecatePatch(id)`, then remove the branch.
  Nothing checks this for you. A payload only grows; a field in it is never removed or retyped.
- A job that runs on a clock is a Temporal schedule the api's step host makes, never a timer in a
  process that every machine runs.
- The workflow type name must equal its exported function name — a mismatch starts, then fails
  every task. Modelling on `modules/platform/` carries the `satisfies` that asserts it.

## Done means

The workflow driven through the api route that starts it, against the local Temporal · idempotency
proven by running it twice.

## Traps

- The local Temporal token from `pnpm infra:token` lives 12 hours; the api and worker re-read its file every minute → re-mint it with `pnpm infra:token` when it runs out; a worker that already logged `Request unauthorized` is restarted.
- `dev` reloads the source but runs the BUILT `dist/workflow-bundle.js`, and the bundle reads the compiled `dist/`, so until it is built a workflow edit never runs and its handoff completes doing nothing → after any `*.workflows.ts` change, `pnpm --filter @raylinea/worker build` (it compiles, then emits the bundle; `build:workflows` alone is not enough), then restart the worker; the `worker` launch configuration builds before it starts.
- `rm -rf` on `infra/temporal/pki/` while the containers run leaves their mount on the old folder, so every certificate reads "no such file" inside while `ls` shows it → run `infra/temporal/scripts/make-dev-pki.sh`, which clears the contents.
- `temporal workflow list` right after a start can come back empty, since visibility lags → never read a run back by `list` in product code; ask for it by its id.
