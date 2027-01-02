# Guide for a helper

Read, in this order: root `CLAUDE.md`, the `CLAUDE.md` of each package you touch, `.qa/clone/architecture.md`, your plan in `.qa/clone/journeys/`, then the code nearest to your work. Follow the patterns that are there. Do not read the whole repository.

## The machine
- Folder `/home/user/raylinea`, branch `build/product`. Scratch files only in `/tmp/claude-0/s/934884919360/scratchpad/` (make a folder of your own there). Never put a test, a script or a picture of yours in the repository.
- **The shell's `DATABASE_URL` points at `raylinea_test` and wins over `.env.local`.** Before each server or database command: `cd /home/user/raylinea && set -a && . ./.env.local && set +a`. Then you are on `raylinea_dev`, the one the running app uses.
- Migrate both: `pnpm db:migrate`, and then again with `DATABASE_URL="${DATABASE_URL/raylinea_dev/raylinea_test}" DATABASE_ADMIN_URL="${DATABASE_ADMIN_URL/raylinea_dev/raylinea_test}"` in front.
- A migration that is not committed yet may still change. To apply it again, drop and make `raylinea_dev` and `raylinea_test` new (the command is in `packages/db/CLAUDE.md`, for both names), migrate, and run `pnpm --filter @raylinea/api pack:publish`. All data on this machine is test data.
- Packages are read from `dist/`. After a change: `pnpm turbo build --filter=@raylinea/domain` (or contracts, db, data, i18n …). Order: domain → contracts → db → i18n → data.
- Servers (start them in the background, with the log in your scratch folder, if the port is free; reuse one that runs): api `pnpm --filter @raylinea/api dev` on 8084, web `pnpm --filter @raylinea/web dev` on 3002, worker `pnpm --filter @raylinea/worker build && pnpm --filter @raylinea/worker dev`. Stop only what you started, by its own process id.
- A process that runs is stopped with the TaskStop tool or by ending its own shell job. `pkill`, `killall` and `kill` are refused here.

## Look at the running app
Playwright and Chromium are there: `require('playwright')` works in any folder, `chromium.launch()` needs no option. Write a small script in your scratch folder, sign in, click, type, take a picture, and **open the picture with Read and judge it**. Office screens: 1440×900. Customer and crew pages: 390×844. Look at light and dark, and at one more language.

## Rules that are easy to break
- One file has at most 300 lines. Cognitive complexity at most 15. No `any`, no `!`, no `console.log`.
- Every `constructor` parameter in Nest carries `@Inject(Token)`.
- No English in code: `packages/i18n/words/en.json`, then `pnpm words`. Names of words by area: `lead.list.title`.
- No market fact in code. It comes from the pack.
- No size, colour, weight or time typed by hand in a screen: names of the theme.
- A screen calls no function of `domain`; its hook in `packages/data` does.
- No tests, no mocks, no fake data, no "coming soon", no button that leads nowhere.
- Comments: only the why that the code cannot say, one or two lines. Our long old comments are not a model.
- **The repository is public.** Never write the name of the reference product, a plan, or a secret in a file outside `.qa/` and `.claude/skills/`.
- No commit and no push: the lead does that. Do not run `pnpm check` or `pnpm check:all`, unless your order says so; run `pnpm --filter <package> typecheck` and `npx biome check <your files>` on what you changed.
- Front end: load the skill `frontend-design` before the first edit of a screen, a part, a style or a word.
- Blocked? Write it in your answer, do the rest. Never go round a refused step.

## Your last answer
Short: what works (seen in the running app or by a real request), what does not, files that matter, what the next helper must know. Say plainly what you did not check.

## How a new module plugs in (from step 1A)
1. **Names:** one line each in `packages/domain/src/rights/catalogue.ts` (and `pages.ts`, `roles.ts`), `events/<area>-events.ts` + `events/catalogue.ts`, `notices/index.ts`, `files/kinds.ts`.
2. **Table:** a migration with `SELECT arm_company_table('lead');` (or `arm_ledger_table`) and `SELECT link_company_rows('lead','owner_id','membership');`, plus `packages/db/src/schema/<area>.ts`.
3. **Contract:** `packages/contracts/src/<area>.ts` with `listQuerySchema`, `daySchema`, `recordRefusals`/`changeRefusals`, `refusal('CODE')`; mount it in `index.ts`, then run `openapi`. A collection under a prefix has `path: ''`, not `'/'`.
4. **Api:** `apps/api/src/modules/<area>/`, registered in `app.module.ts`; the controller has a `RouteAccessMap`.
5. **Read and write** through `CompanyDb`; lists with `listClauses`; versions with `refuseStale`/`nextVersion`; one-of-a-kind values with `unlessTaken` (all in `common/db/`).
6. **Each change:** `recordEvent(tx, actor, …)` in the same transaction, with `changesBetween`. A money field's name ends in `Amount`.
7. **Registries in `onModuleInit`:** `Subjects`, `SearchSources`, `NoticeRules`, `EventListeners`, `ClockJobs`, `OpenWork`, `FactSources` (names in `packages/domain/src/facts/`). Example: `modules/task/task.links.ts`. The worker needs no change.
8. **Ready helpers:** `makeTask` (`task.public.ts`), `hangFile` (`file.public.ts`), `NumberService.giver` (`modules/number/number.public.ts`: ask before the transaction, call inside), share links (`common/share-links/`).
9. **Words:** `event.*`, `field.*`, `notice.*`, `right.*` in `packages/i18n/words/en.json`, then `pnpm words`.
10. **Data:** `packages/data/src/<area>/repository.ts` with `answerOf`, a line in `composition.ts`, hooks in `src/react/<area>.ts` with `useCompanyRead`/`useCompanyList`/`useCompanyFeed`/`useWrite`. After a write everything of the company is read again.

The download of a company and its erasure walk all tables with `tenant_id`: a new table is in both without work.
Never print the values of `.env.local` (no `cat`, no `grep` without `-o` of the name): your output is kept.

## How a page plugs into the web app (from step 1C)
1. **Page:** `apps/web/app/(app)/<name>/page.tsx` only takes the address apart and draws a part of `features/<name>/index.ts`. The part wraps itself in `<Page>` from `features/shell`: title, way back, acts. Example: `features/me/MePage.tsx`.
2. **Menu:** one line in `menuGroups` (groups `day`, `sell`, `build`, `money`, `care`) or `menuFoot` in `features/shell/menu/entries.ts`, with `page` or `right` from the roles. Who may not see it gets no line. The search finds the page from the same line.
3. **"New":** one line in `makeEntries` in the same file. The button is drawn when the first line is there.
4. **Search and notices:** one line in `recordPlaces` (`features/shared/records/places.ts`) says where a record opens. The api's side is its `SearchSources` entry. Until the line is there, a notice about that record opens nothing.
5. **`/` is home** (`features/home`). See the part of step 1D below.
6. **List:** `useRecords` and `RecordList` from `features/shared`. Search, filters, order and page stand in the address.
7. **Form:** `useDraft` and `SaveFailure` (somebody else changed it), `useCheck` for what is missing, `useHold` while something is not saved.
8. **Files and history:** `FileSend`, `RecordHistory`. **Links:** `AppLink` or `useGo`, never the router: they ask before typed text is lost.
9. **A refusal of the server in words:** `useRefusal` or `<Failure>`. A new code needs its word.
10. **Look first at** `packages/ui/CLAUDE.md` for the part. No `<button>`, `<input>` or `<a>` in the app, and no size typed by hand.
11. **After a build of `i18n`** start `next dev` again, or the page reports a hydration error that is not there.
12. **Side effects:** the packages now say they have none, so a build leaves out what a page does not use. A file that does something as it is imported goes in `sideEffects` of its `package.json` (contracts has one).
13. **Door tries:** 40 from one address in 15 minutes. Keep the session in a file (`storageState`) in place of signing in again.
14. **Two windows, one session:** a part where somebody types holds its text with `useHold`, or another window takes the page away under it. Try each new form with a second window that changes the company.
15. **Links with a secret:** `secretLink` in the api, `useHash` in the door. The address is `/<page>#<secret>`.

## What step 1D adds to plug into
1. **Home, api:** names in `packages/domain/src/home/` (`HOME_STEPS`, `HOME_LINES`), then `HomeSteps`, `HomeLines`, `WaitingCounts` (`apps/api/src/common/home/home-sources.ts`) in `onModuleInit`. Examples: `task.home.ts`, `team.home.ts` (its queries in `team.home.repository.ts`), `company.home.ts`. A step is done when the data says so; nobody ticks it.
2. **Home, web:** `stepFaces` (`features/home/steps.ts`), `useDayLines` (`use-day-lines.ts`: what the line says, its one act), `homeTiles` (`tiles.tsx`). One thing is first and large, the rest are lines, at most ten.
3. **Menu:** `waiting` on a menu entry shows its count, `letter` is the key after `G`. Keys: `T` a to-do, `?` the list, `Ctrl K` the search.
4. **Settings:** one line in `settingsParts` (`features/settings/parts.ts`), with `group`, `right` and `shape`. Props in `part-props.ts`.
5. **To-dos:** `features/tasks`: `QuickLine` reads a typed line ("tomorrow at 10") through the reader in `packages/data/src/react/task.ts`, in each language; the days and parts of the day come from `packages/domain/src/format/day-words.ts`, never from a list of ours. Small words beside a day are `task.line.before` and `task.line.after`.
6. **Typed text:** `useDraft` keeps what is typed apart from what is saved (`features/shared/draft`). Two people in two places: both stay. In one place: the second is asked. `useAutosave` saves as one types. `keepAs` keeps it on the device; each password goes in `secret`.
7. **Rights:** `useAccess().can('…')`. While somebody looks or works as a teammate the server answers for the teammate; a write while only looking is refused with `right: 'looking'`.
8. **Notices:** three ways per kind: bell, browser (only while a tab is open), mail (only with a mail service; else the page says "Not connected"). A new kind is in the table by itself.
9. **A mail or a file writes a day** with `formatDate` and the company's pack. A second `Intl.DateTimeFormat` outside `packages/domain/src/format/` stops the invariants.
10. **Database calls only in `*.repository.ts`**, also for the first page: dependency-cruiser stops the rest.
11. **Checks that take a minute and find much:** `pnpm exec depcruise --config .dependency-cruiser.cjs apps packages tests`, the static invariants, `pnpm check:dupes`, `pnpm words check`.
12. **`pnpm words`** says which translations to look at again after the English changed: `pnpm words checked all <name>`.

## What the repairs of journey 1 add
1. **Addresses:** every route stands under `/v2`, written once in `packages/contracts/src/index.ts` (`pathPrefix`). A module mounts its router there and writes its path without `/v2`. By hand: `curl localhost:8084/v2/…`, in the browser `/api/v2/…`. `pnpm check:openapi` must stay green without a new line in `accepted-breaks.txt`.
2. **Text that two people write:** the rule stands in `apps/web/CLAUDE.md`. A new form takes `useDraft`, or `useDraft` with `useAutosave`; a list of ticks sends "on" and "off" (`roles`, `useTurnRight`). Try each new form as two people at once: two fields, the same field, without a net, after a reload.
3. **Official numbers:** `identity` in the pack. A customer's GSTIN goes through the same `toldByNumbers` and `numberDoubts` as the company's. On the web see `features/settings/company/use-told-numbers.ts`: it fills only what is empty, and never changes silently what stood there.
4. **The company on paper:** `printedOn` says head, foot or invoice only; `CompanyPaper.tsx` with `Letterhead` draws it. Licences with an end: `registration` in the contract. A licence that is over stands on no paper.
5. **The bank account on an invoice:** `GET /v2/company/accounts` gives it masked. The one with `isOnInvoices` is for part 4. Each change tells the owners.
6. **Files on a record:** `TaskFiles` in the api and `features/tasks/panel/TaskFiles.tsx` with `FileSend` and `FileList` are the example: several at once, each with who sent it, removed by that person or who looks after the record.
7. **The giver hears:** a notice goes to who gave the work, never to who did the act. One act on many records is one notice.
8. **Window steps** are 768 (`md:`), 968 (`lg:`) and 1280 (`xl:`). `sm:` does nothing. What stands beside a form goes under it below 1280.
9. **Somebody without the rights for a page** gets no button for it. Look at home as a channel partner after each new act there.

## What the second repairs of journey 1 add (fixes-1e)
1. **The log in words:** `packages/i18n/src/log/` writes each line for the log, a record's history and the export; on the web `useLogWords`. A new event needs its word, and a line in `DETAILS` when its facts say more. A line must read by itself: look at it on `/settings/log`.
2. **Which notice reaches whom:** `reaches` in `NOTICE_KINDS` names the rights; a person sees no switch for a notice that cannot come.
3. **Which right needs which:** `lockOf`, `PAGE_OF` in `packages/domain/src/rights/catalogue.ts`. The role page asks for what a tick needs and says what goes with it.
4. **Search by other names:** `finds` and the `find.*` words: what people call a page, in each language.
5. **To see a nightly job:** `pnpm --filter @raylinea/worker nightly --company <id> --day <YYYY-MM-DD>` with `.env.local` loaded, or it runs on the test database.
6. **Container classes (`@3xl:`) do nothing:** the theme takes their sizes away. Use `xl:`.
7. **A toast and a panel:** beside an open side panel the toast stands at the other side. Do not place one by hand.

- **Token of the job server**: lives 12 hours. `pnpm -s infra:token` makes a new one (last: 2 January, 06:34 UTC). "Unauthorized" in the worker or api log = run it, then start api and worker again.

## The frozen copy (for checkers, while somebody builds)
The last saved version runs beside the work, with its own folder, database (`raylinea_check`), job space and files: web http://localhost:3202 (production build), api http://localhost:8284. Folder: `/tmp/claude-0/s/934884919360/scratchpad/frozen`. Nobody edits there. The lead brings it to the newest version (`frozen-tools/prepare.sh`, then `run.sh api | worker | web`). A checker uses only these addresses, and reads the code in that folder, not in the working tree.
