# Raylinea — the rules

Software for solar companies in any country, many companies on one system.
Only what the code cannot tell you is here. How to do the work well is your judgement.

## The product

- Build the whole product, better than the reference product. You decide the order, the plan and the look.
- Solve its bugs, weak screens and gaps. Carry none over.
- Never take its code, name, words or pictures. On its site use plain clicks only. At a bot check, stop and tell the owner.
- **A global product, not one for India.** Country, currency, tax, address, phone, units and subsidy come from the company's market.
- One market and one currency per company. Market facts come from versioned market packs, never from code.
- Money shows in the company's currency grouping in every language (INR: lakh/crore). kW, kWh and kWp are never translated.
- The 3D studio is another app in another repository. Build none of it here.

## The design

- **Every front-end task uses Anthropic's `frontend-design` skill. No exception.** Load `frontend-design:frontend-design` before the first edit of a page, a part, a style, a motion or a word on a screen: new work, a change, a fix or a review.
- Follow all of it: plan, check the plan against the task, build, then judge your own pictures of the running screen and take away what is not needed. A helper that does front-end work loads it too.
- The skill leads on layout, order, words and restraint. This file and `@raylinea/theme` lead on colours, fonts, sizes, corners and motion, and win where the two differ.
- If the skill is not there, stop the front-end work and tell the owner.
- Every part is animated, and calm for a person who asks for less motion. Every screen works in every language, in light and dark.
- An `llms.txt` is a library's short index for you.
- Parts: [shadcn/ui](https://ui.shadcn.com/docs/components) ([llms.txt](https://ui.shadcn.com/llms.txt)) on [Base UI](https://base-ui.com/react/overview/quick-start) ([llms.txt](https://base-ui.com/llms.txt)). Only for a part it lacks: [coss ui](https://coss.com/ui/docs) ([llms.txt](https://coss.com/ui/llms.txt)).
- Motion: [Animate UI](https://animate-ui.com/docs) ([llms.txt](https://animate-ui.com/llms.txt)). For a part it lacks: [its skill](https://github.com/imskyleen/animate-ui/tree/main/skills/animate-ui).
- Icons: [Lucide](https://lucide.dev/icons) only, in one ink, [animated](https://animate-ui.com/docs/icons).
- Looks: the fonts, sizes and colours of [Arc UI](https://uiarc.dev) ([llms.txt](https://uiarc.dev/llms.txt)). More ideas: [Collect UI](https://collectui.com/designs).
- Install no other UI, motion or icon library, except [`input-otp`](https://input-otp.rodz.dev) and [`react-day-picker`](https://daypicker.dev).

## How we work

- No half screen, and no button that leads nowhere.
- Blocked on the owner? Tell them and do other work. Never guess past it, never fake it.
- `chore/frontend-cleanup` is the master branch: branch from it and open PRs into it. Merge one when CI is green with no `SKIP ` line.
- PR #576 takes it into `main` when the whole new app is done. Until then, leave the 3D studio out when you merge `origin/main` in.
- Proof is the running app, never a mock. Write no tests.
- Before a PR, review the change and run `pnpm check`.
- Never weaken a check to pass it.
- A change that makes a `CLAUDE.md`, a config or `.env.example` wrong fixes it in the same commit.

## What the owner keeps

- Ask first before anything that costs money, touches an outside account, or reaches `main` or the live product.
- Ask first before you delete what the session did not make.
- Only the owner merges into `main`, which is the live product.
- Never write a database directly. Never touch a product volume.
- Leave the owner's servers, devices, tabs and uncommitted work as found.
- **This repository is public.** No secret, customer fact, plan or competitor's name in a tracked file, a commit or a PR.
- The owner's word is above this file; this file is above a package's `CLAUDE.md`.

## Code

- Each fact has one owner: money, policy and flow rules → `domain` · words → `i18n` · API shapes → `contracts` · visual values → `theme` · schema → `db` · wire calls → `data`.
- Running apps and jobs must still read what you store or send. If they cannot, ship two releases: expand, then contract.

## Commands and environment

- `pnpm infra:up` / `pnpm infra:down`: the containers. The servers start from `.claude/launch.json`.
- `pnpm check`: fast. `pnpm check:all`: CI's main gate. `pnpm lint:fix`: format.
- `pnpm --filter @raylinea/invariants exec tsx src/run.ts`: the static invariants, with no database.
- `pnpm words`: after a change to a word file (`packages/i18n`).
- `pnpm db:migration:new` drafts a migration. `pnpm db:migrate` runs it.
- Apps read a package from its `dist/`: rebuild a changed package before you look.
- Ports are fixed: web 3002 · site 3003 · api 8084 · Postgres 5544 · object store 9000 · Temporal 7233.
- Reuse a healthy server. Free a foreign port only with the `clean-dev-ports` launch configuration.
- QA and the database invariants run on `raylinea_test`, never the owner's `raylinea_dev`, one session at a time: ask the other session first.
- **The test-database prefix** goes in front of each of those commands:

```bash
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" DATABASE_ADMIN_URL="$(sed -n 's/^DATABASE_ADMIN_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" && [[ "$DATABASE_URL $DATABASE_ADMIN_URL" == *raylinea_test*raylinea_test* ]] &&
```

## Where things are

- Each app and package has its own `CLAUDE.md`: what goes in it, and its traps.
- The first start of a clean clone is at the top of `.env.example`.
- `.qa/` (git-ignored): the session's logs. A `.qa/env.local.dev` left there is the owner's `.env.local`: move it back first.
- `.ops/` (git-ignored): the owner's private notes on accounts and set-up.
