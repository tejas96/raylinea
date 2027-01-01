# @raylinea/jobs — the studio's background work, for any worker that runs it

Two apps stand on it: `apps/worker` (the product's) and `apps/studio-worker` (the studio's own).

## What lives here / what must never live here

- `catalog/`, `documents/` (a proposal's PDF, a design's papers and sheets, and the renderer),
  `outbox/`, `studio/` (the CAD reader and the weather), `usage/`, and `import/` (the phase sequence
  every spreadsheet import shares; no workflow of its own).
- `temporal/` and `start-worker.ts`: how a worker app starts, connects and stops.
- `scripts/build-workflow-bundle.mjs`: the last step of each worker app's `build`.
- NEVER an app, a lead, a project, a bill or a database (`studio-side-knows-no-host`, the `jobs` tag
  in `turbo.json`).

## Folder shape

```
src/index.ts                     `studioJobs`, `startWorker`
src/jobs.workflows.ts            `@raylinea/jobs/workflows`: every workflow here, for an app's bundle
src/<area>/<area>.workflows.ts   DETERMINISTIC. The sequence.
           <area>.public.ts      its registration; asserts the name match
           <area>.activities.ts  only where the steps run here: the side effects
```

## Local conventions

- A workflow's name, its queue and the order of its steps are kept in running histories: a change is
  made with `patched()` (`infra/temporal/README.md` §6).
- One registration for each queue. A product with jobs on a queue that is registered here adds its
  workflows to its bundle and no second registration.

## Traps

- A running worker reads this package's `dist` and its own BUILT bundle → after an edit, build the
  worker app with what it stands on (`pnpm turbo build --filter=@raylinea/worker`), then restart it.
