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
