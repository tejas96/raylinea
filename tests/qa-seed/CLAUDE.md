# @raylinea/qa-seed — the QA companies

Makes the companies and people in `qa-accounts.ts` that live QA signs in as, through the api, on
`raylinea_test`. It is not a test: Playwright is only its runner, and no browser opens.

## Running the app for QA

The session runs the app on `raylinea_test` this way.

1. Stop an `api`, `worker` or web server started from `.claude/launch.json` by its preview id. A worker
   on `raylinea_dev` — a `pgrep -f 'src/main.ts|dist/main.js'` pid whose
   `lsof -a -p <pid> -d cwd -Fn` cwd is `apps/worker`, as the `worker` launch configuration
   checks; it has no port — would take the seed's workflow work into the owner's data; one
   started outside the preview tool is the owner's: ask them to stop it.
2. With 3002 and 8084 free — an `api` in watch mode reloads `.env.local` — point `.env.local` at the
   test database once, never over an existing copy:
   `[ -e .qa/env.local.dev ] || { cp .env.local .qa/env.local.dev && sed -i '' '/^DATABASE_/s/raylinea_dev/raylinea_test/' .env.local; }`,
   then `<prefix> pnpm db:migrate > .qa/migrate.log 2>&1 && pnpm --filter @raylinea/api pack:publish > .qa/pack.log 2>&1`
   (`<prefix>`: the test-database prefix, `CLAUDE.md` §5).
3. Start `worker`, then seed while 8084 is free (the seed starts its own api):
   `pnpm turbo build --filter=@raylinea/api > .qa/build-api.log 2>&1 && <prefix> pnpm --filter @raylinea/qa-seed seed > .qa/seed.log 2>&1`.
4. Start `api`, then the web app when the change needs it.
5. Check the api first when a route changed, then each screen. Rebuild a changed
   package before a re-check: an app reads it from `dist/`.
6. Once the session's last QA round is done — between fixes the app stays up, and a fix re-runs
   only the step it reaches (a migration or a pack: step 2; the seed or the api build: step 3),
   else a reload: stop what you started (never Docker),
   delete the logs, and `mv .qa/env.local.dev .env.local`. Ask the owner to restart what they
   stopped for you; a web dev server needs its app's `.next` removed first.

## Local conventions

- A new number's code is read from the api's log, `.qa/api.log`, which the `api` launch
  configurations write (`api-log.ts`).
