# @raylinea/worker — the product's worker: durable orchestration and heavy compute

Orchestration is Temporal; the local stack, its runbooks and traps are in
`infra/temporal/README.md`. No HTTP surface. How it starts, and the studio's own work (PDFs, CAD,
weather, catalog, outbox, usage), are in `@raylinea/jobs`, which `apps/studio-worker` runs too.

## Folder shape

```
src/main.ts                                    the root: `studioJobs` and every area's registration
src/worker.workflows.ts                        the bundle's ONE entry: re-exports every area's workflows
src/modules/<area>/<area>.workflows.ts         DETERMINISTIC. The sequence.
                   <area>.public.ts            what the root composes; asserts the name match
                   <area>.activities.types.ts  only where the steps run here: their signatures
                   <area>.activities.ts        only where the steps run here: the side effects
```

Model a new area on `modules/platform/` when its steps run here, or on `modules/team/` when they
run in the api beside their data (no activity files, the workflow typed against the contract's
activity interface, the registration carrying no activities).

## Commands

```
pnpm --filter @raylinea/worker dev | build | typecheck
```

## Local conventions

- Every side effect is an activity; idempotent activities and `patched()` for a changed workflow:
  `infra/temporal/README.md` §5–6.
- The workflow type name must equal its exported function name — a mismatch starts, then fails
  every task. Modelling on `modules/platform/` carries the `satisfies` that asserts it.

## Done means

The workflow driven through the api route that starts it, against the local Temporal · idempotency
proven for anything that touches money.

## Traps

- The local Temporal token from `pnpm infra:token` lives 12 hours; the api and worker re-read its file every minute → re-mint it with `pnpm infra:token` when it runs out; a worker that already logged `Request unauthorized` is restarted.
- `dev` reloads the source but runs the BUILT `dist/workflow-bundle.js`, and the bundle reads the compiled `dist/`, so until it is built a workflow edit never runs and its handoff completes doing nothing → after any `*.workflows.ts` change, `pnpm --filter @raylinea/worker build` (it compiles, then emits the bundle), or `pnpm turbo build --filter=@raylinea/worker` when the change is in `packages/jobs`, then restart the worker; the `worker` launch configuration builds before it starts.
