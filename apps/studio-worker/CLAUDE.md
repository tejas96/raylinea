# @raylinea/studio-worker — the separate studio's own worker

It runs `@raylinea/jobs` and nothing else: the PDFs, the CAD reader, the weather, the catalog import,
the outbox and the usage ledger. All the code is there (`packages/jobs/CLAUDE.md`). No HTTP surface.

- It runs in the Temporal namespace `raylinea-studio`. The names of its queues are the product's too,
  so it refuses to start in `raylinea`, where it would take the product's work.
- It reads `.env.local`, then `.env.studio.local`, which holds only what differs (`.env.example`).
- Its steps reach no database, so it asks for no address of one.
- Its image is `apps/worker/Dockerfile` with `--build-arg APP=studio-worker`.

```
pnpm --filter @raylinea/studio-worker dev | build | typecheck
```
