# Raylinea — the rules

Software for solar companies in any country, many companies on one system.
Only what the code cannot tell you is here. How to do the work well is your judgement.
Code comments name the Laws and sections below: never renumber one.

## 1. The new app

- Build the whole product new, and better than the reference product named in `.ops/redesign.md`.
- The feature list and every decision are in `.ops/redesign.md`. What is not on the list is not built.
- Before a module, walk its whole flow in the reference product: who does what, and why. Never assume it.
- List its bugs, weak screens and gaps, and solve each one. Carry none over.
- Never take their code, name, words or pictures. On their site use plain clicks only; at a bot check, stop and note it for the owner.
- The old code is at `f6cf94f09`: read its maths and edge cases with `git show f6cf94f09:<path>`. Copy no old screen.
- **A global product, not one for India.** Country, currency, tax, address, phone, units and subsidy come from the company's market (§9).
- Every part is animated, and calm for a person who asks for less motion. Every screen works in every language, in light and dark.
- Parts: shadcn/ui on Base UI; coss ui only for a part it lacks.
- Motion: Animate UI; its skill for a part it lacks.
- Icons: Lucide only, animated, in one ink.
- Looks: ideas from Arc UI and Collect UI, in our sizes and colours.
- Install no other UI, motion or icon library, except `input-otp`, `react-day-picker`, and `lottie-web` for `LottieMoment`.
- The 3D studio is another app in another repository. Build none of it here.
- Here now is only the base: sign-in, companies and their people, market facts, files, notices, background jobs (Temporal), the design system, the website.

## 2. The Laws

- **3.** Write the API contract before the code that serves or reads it.
- **7.** A shared component has one prop contract, its `<Name>.types.ts`.
- **9.** Add a table, enum, contract or endpoint only when its module begins.
- **11.** Shared states and flow rules live in a shared package. A screen renders; it holds no policy.

## 3. How we work

- **No module starts before the owner says "start".** After that, do not wait for a yes.
- For each module: plan, pick the look from three samples, build, prove, review, commit, push, open the PR, merge.
- One module per PR, finished before the next: its whole flow works on the running app, each feature on its list is there, each bug and gap found is fixed, and the modules before it still work.
- No half screen, and no button that leads nowhere.
- After the last module, walk the whole product against the feature list and fix what is missing.
- Write each choice and its reason in `.ops/redesign.md`.
- Blocked on the owner? Write it there under *Waiting for the owner* and do other work. Never guess past it, never fake it.
- `chore/frontend-cleanup` is the master branch until PR #576 is merged: branch from it, open PRs into it, never into `main`.
- Merge a PR into `chore/frontend-cleanup` when CI is green with no `SKIP ` line. Never merge one into `main`. #576 waits until the whole new app is done.
- To take a change from `main`, merge `origin/main` and push that merge commit, never a squashed PR. The studio stays out.
- Proof is the running app, never a mock. Write no tests.
- Before a PR: `/pr-review-toolkit:review-pr code errors types comments`, `pnpm check` and the static invariants.
- Never weaken a check to pass it.
- A change that makes a `CLAUDE.md`, a config or `.env.example` wrong fixes it in the same commit.

## 4. What the owner keeps

- Ask first before anything that costs money, touches an outside account, or reaches `main` or the live product.
- Ask first before you delete what the session did not make.
- Only the owner merges into `main`, which is the live product.
- Never write a database directly. Never touch a product volume.
- Leave the owner's servers, devices, tabs and uncommitted work as found.
- **This repository is public.** No secret, customer fact, plan or competitor's name in a tracked file, a commit or a PR.
- The owner's word is above this file; this file is above a package's `CLAUDE.md`.

## 5. Commands and environment

- `pnpm infra:up` / `pnpm infra:down`: the containers. The servers start from `.claude/launch.json`.
- `pnpm check`: fast. `pnpm check:all`: CI's main gate. `pnpm lint:fix`: format.
- `pnpm --filter @raylinea/invariants exec tsx src/run.ts`: the static invariants, with no database.
- `pnpm db:migration:new`, then `pnpm db:migrate`. Never make a migration by hand.
- Apps read a package from its `dist/`: rebuild a changed package before you look.
- Ports are fixed: web 3002 · site 3003 · api 8084 · Postgres 5544 · object store 9000 · Temporal 7233.
- Reuse a healthy server. Free a foreign port only with the `clean-dev-ports` launch configuration.
- QA and the database invariants run on `raylinea_test`, never the owner's `raylinea_dev`, one session at a time (`tests/qa-seed/CLAUDE.md`).
- **The test-database prefix** goes in front of each of those commands:

```bash
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" DATABASE_ADMIN_URL="$(sed -n 's/^DATABASE_ADMIN_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" && [[ "$DATABASE_URL $DATABASE_ADMIN_URL" == *raylinea_test*raylinea_test* ]] &&
```

## 6. Where everything lives

- Each app and package has its own `CLAUDE.md`: what goes in it, and its traps.
- The first start of a clean clone is at the top of `.env.example`.
- `.qa/` (git-ignored): the session's logs. A `.qa/env.local.dev` left there is the owner's `.env.local`: move it back first.
- `.ops/` (git-ignored): the owner's private record of accounts, plans and the feature list.

## 8. Code

- Search before you create: one definition of each part, formula and shape.
- Write the simplest code for today's problem.
- Each fact has one owner: money and policy → `domain` · words → `i18n` · API shapes → `contracts` · visual values → `theme` · schema → `db` · wire calls → `data`.
- A fact that is easy to mistype is a branded type in its owner, never cast elsewhere.
- Nothing crosses a package or a process on an `any` or a guessed shape.
- Old apps, servers, running jobs and the live product must still read what you store or send. If they cannot, ship two releases: expand, then contract.
- Dependencies change only through `pnpm add` and `pnpm remove`.

## 9. Product law

- One market and one currency per company.
- Market facts (tax, stages, checklists, phone rules) come from versioned market packs, never from code.
- Money shows in the company's currency grouping in every language (INR: lakh/crore).
- kW, kWh and kWp are never translated.
