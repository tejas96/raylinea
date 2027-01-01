# Raylinea — constitution

Software for solar companies, many on one system. **It is a global product, not one for India:** weigh
every decision for a company in any country.

This file holds only what you cannot know from the code. How to do the work well is your judgement.

## 1. The new app

- **The whole product, built new and better.** The reference product is named in
  `.ops/redesign.md`. Before a module, walk its whole flow there and understand who does what and why;
  the flow and the users are learned that way, never assumed here.
- **Nothing bad is carried over.** List that screen's bugs, weak UI, and gaps in flow and features,
  and solve them. Take ideas from Collect UI too. Where a smarter, easier way exists, build that.
- **Ours, not theirs:** never their code, name, words or pictures. If their site shows a bot check,
  stop there and note it for the owner (§3). Never pass it by script or pose as a person.
- **Rich and alive.** Every component is animated, and calm for a person who asks for less motion. A
  screen works in every language, in light and dark.
- **One set of parts, and no other UI, motion or icon library is installed**, but for what a shadcn part
  itself stands on (`input-otp`, `react-day-picker`) and `lottie-web`, for `LottieMoment` alone. Base:
  shadcn/ui on Base UI (coss ui only for a part it lacks). Motion: Animate UI, or its skill for a part
  it lacks. Icons: Lucide only, animated, in one ink. Arc UI and Collect UI show how a part can look.
  Check these first.
- **Global.** No field, word, rule or format assumes India: country, currency, tax, address, phone,
  units and subsidy come from the company's market (§9).
- **The 3D studio is its own app, in its own repository.** None of it is built here.
- **What is here now is the base:** sign-in, companies and their people, market facts, files, notices,
  background jobs (Temporal), the design system and the website. A module brings its own tables,
  contracts, jobs and rights when it begins (Law 9).
- **The feature list** is `.ops/redesign.md`. What is not on it goes under *Waiting for the owner*
  there and is not built.

## 2. The Laws

Code comments name these ids and this file's section numbers; never renumber one.

- **3.** The API contract comes before the code that serves or reads it.
- **7.** A shared component has one prop contract, its `<Name>.types.ts`.
- **9.** Tables, enums, contracts and endpoints are added only when their module begins.
- **11.** Shared states and flow rules live in a shared package. Screens render; they hold no policy.

## 3. How we work

- **Module by module, and the session drives.** The owner is away while the app is built: plan the
  module, pick its look from three samples, build, prove, review, commit, push, open the PR and
  merge it into `chore/frontend-cleanup` when CI is green, without waiting for a yes. Write
  each choice and its reason in `.ops/redesign.md`.
- One module per PR, finished before the next: no half screen, no button that leads nowhere. It is
  finished when its whole flow works on the running app, each feature on its list is there, every bug
  and gap found is fixed, and the modules before it still work.
- After the last module, walk the whole product from the first screen to the last against the feature
  list, and fix what is missing or broken.
- **Blocked on the owner?** Write it under *Waiting for the owner* in `.ops/redesign.md` and go on with
  work that does not need it. Never guess past it and never fake it.
- Until PR #576 is merged, `chore/frontend-cleanup` is the master branch: branch from it and open PRs
  into it, never `main`. #576 is merged when the whole new app is done.
- `main` is the live product. When a change there touches what is still here, merge `origin/main` and push
  that merge commit itself: a squashed PR would bring the same conflicts back. The studio stays out.
- **Proof is the running app**, never a mock. No tests are written or run; the old ones stay
  untouched.
- Before a PR: `/pr-review-toolkit:review-pr code errors types comments`, `pnpm check` and the static
  invariants. It is complete when CI is green with no `SKIP ` line. Never weaken a check to pass it.
- A change that makes a `CLAUDE.md`, a config or `.env.example` wrong fixes it in the same commit.

## 4. What the owner keeps

- **Yes first:** to anything that costs money or touches an outside account, to anything that reaches
  `main` or the live product, and to deleting what the session did not make. Only the
  owner merges into `main`.
- **Their data and machines:** never write a database directly, never touch a product volume, and
  leave their servers, devices, tabs and uncommitted work as found.
- **This repository is public.** No secret, customer fact, plan or competitor's name in a tracked
  file, a commit or a PR.
- The owner's word is above this file; this file is above a package's `CLAUDE.md`.

## 5. Commands and environment

- `pnpm infra:up` / `infra:down` · `pnpm check` (fast) · `pnpm check:all` (CI's full gate) ·
  `pnpm lint:fix` · `pnpm db:migration:new`, then `pnpm db:migrate` (never a hand-made migration).
- Static invariants, in seconds and with no database: `pnpm --filter @raylinea/invariants exec tsx src/run.ts`.
- Ports are fixed: web 3002 · site 3003 · api 8084 · Postgres 5544 · object store 9000 · Temporal
  7233. Reuse a healthy one; free a foreign one only with the `clean-dev-ports` launch configuration.
- QA and the database invariants run on `raylinea_test`, never the owner's `raylinea_dev`, one session
  at a time (`tests/qa-seed/CLAUDE.md`). Put **the test-database prefix** in front of the command:

```bash
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" DATABASE_ADMIN_URL="$(sed -n 's/^DATABASE_ADMIN_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" && [[ "$DATABASE_URL $DATABASE_ADMIN_URL" == *raylinea_test*raylinea_test* ]] &&
```

## 6. Where everything lives

- Each app's and package's `CLAUDE.md` says what lives in it and its traps. The first start of a clean
  clone is at the top of `.env.example`.
- `.qa/` (git-ignored): the session's logs. A `.qa/env.local.dev` left behind is the owner's
  `.env.local`: move it back first.
- `.ops/` (git-ignored): the owner's private record of accounts, plans and the feature list.

## 8. Code

- Search before you create: one definition of each part, formula and shape. The simplest code for
  today's problem.
- Each fact has one owner: money and policy → `domain` · words → `i18n` · API shapes → `contracts` ·
  visual values → `theme` · schema → `db` · wire calls → `data`. A fact a consumer could mistype is a
  branded type in its owner, never cast elsewhere. Nothing crosses a package or process on an `any`
  or guessed shape.
- **A release is safe while it rolls.** Old apps, servers and running workflows, and the live product
  on `main`, must still read what you store or send. If they can't, ship two releases: expand, then
  contract.
- Dependencies change only through `pnpm add` and `pnpm remove`.

## 9. Product law

- One market and one currency per company. Market facts (tax, stages, checklists, phone rules) come
  from versioned market packs, never from code.
- Money shows in the company's currency grouping in every language (INR: lakh/crore); kW, kWh and kWp
  are never translated.
