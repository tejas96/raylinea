# @raylinea/qa-seed — the companies that live QA signs in as

It makes the people in `qa-accounts.ts` through the api, on `raylinea_test`. It is not a test: Playwright only runs it.
`<prefix>` is the test-database prefix (`CLAUDE.md` §5).

## Run the app for QA, in this order

1. Stop your own `api`, `worker` and web server by their preview ids. A worker has no port: one left on `raylinea_dev` writes QA work into the owner's data.
2. Look for another worker: `pgrep -f 'src/main.ts|dist/main.js'`, then `lsof -a -p <pid> -d cwd -Fn`. Only a folder that ends in `apps/worker` is a worker.
3. A server that you did not start is the owner's: ask them to stop it.
4. Point `.env.local` at the test database, once: `[ -e .qa/env.local.dev ] || { cp .env.local .qa/env.local.dev && sed -i '' '/^DATABASE_/s/raylinea_dev/raylinea_test/' .env.local; }`
5. Migrate and publish: `<prefix> pnpm db:migrate > .qa/migrate.log 2>&1 && pnpm --filter @raylinea/api pack:publish > .qa/pack.log 2>&1`
6. Start `worker`. Keep 8084 free: the seed starts its own api.
7. Seed: `pnpm turbo build --filter=@raylinea/api > .qa/build-api.log 2>&1 && <prefix> pnpm --filter @raylinea/qa-seed seed > .qa/seed.log 2>&1`
8. Start `api`, then the web app. Check the api first, then the screens.
9. After a fix, run only what it touches: step 5 for a migration or a pack, step 7 for the seed or the api.

## When QA is done

1. Stop what you started, never Docker. Delete the logs.
2. Give the owner's file back: `mv .qa/env.local.dev .env.local`
3. Ask the owner to start again what they stopped for you.

## Good to know

- The seed reads a new number's code from `.qa/api.log`, which the `api` launch configurations write.
