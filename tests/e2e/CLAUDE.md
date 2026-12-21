# @raylinea/e2e — frozen suite, live QA seed

The web specs, component tests and phone flows here are frozen (`CLAUDE.md` §3). What still runs
is the QA seed, `web/qa-seed.setup.ts`, which makes the QA companies in `support/qa-accounts.ts`
that live QA signs in as:

```
pnpm --filter @raylinea/e2e test:web --project qa-seed  # off CI, with the worker and Temporal up
```

## Running the app for QA

The session runs the app on `raylinea_test` this way.

1. Stop an `api`, `web` or `worker` started from `.claude/launch.json` by its preview id. A worker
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
   `pnpm turbo build --filter=@raylinea/api > .qa/build-api.log 2>&1 && <prefix> pnpm --filter @raylinea/e2e test:web --project qa-seed > .qa/seed.log 2>&1`.
4. Start `api`, then what the change needs: `web`, `mobile-metro`, an iPhone simulator holding
   `com.raylinea.app`, and `android-emulator` only when Android is in scope. Rebuild the phone app
   when the device lacks it, the change touches `apps/mobile/ios`, `apps/mobile/android` or a native
   dependency, or it opens on a red error naming a `NativeModule` (`apps/mobile/CLAUDE.md`
   Traps: `pod install`).
5. Check the api first when a route changed, then each screen surface: web for a web change, iOS for
   any phone change, Android for native code or dependency, an `.android.*` file, a `Platform.OS`
   branch, the keyboard, Back, insets, a system picker or a permission. A change to one half of a
   twinned screen brings the other platform in. Rebuild a changed
   package before a re-check (`apps/web/CLAUDE.md` Traps).
6. Once the session's last QA round is done — between fixes the app stays up, and a fix re-runs
   only the step it reaches (a migration or a pack: step 2; the seed or the api build: step 3; a
   native file: step 4's rebuild), else a reload: stop what you started (never Docker),
   delete the logs, and `mv .qa/env.local.dev .env.local`. Ask the owner to restart what they
   stopped for you; a web dev server needs `rm -rf apps/web/.next` first.

## Local conventions

- A new number's code is read from the api's log, `.qa/api.log`, which the `api` launch
  configurations write (`support/api-log.ts`).
