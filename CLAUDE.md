# Raylinea — constitution

Multi-tenant SaaS for solar EPC companies — India-first, global-capable: CRM → survey →
3D design → proposal → customer link → projects → payments; voice follow-up later. The 3D Design
Studio is the flagship. Light and dark · EN/HI/MR · tenant-currency money (INR v1).

## 1. Core principles

**The end-user law comes first.** Before a screen is built, say in one
line who uses it (owners, reps, surveyors, installers — often on a phone, outdoors, in a hurry, in
their own language), what they came to do and what could frustrate them. The main job is obvious in
two seconds and takes the fewest taps; nothing is hidden without a reason; a wait feels short
(skeletons, instant feedback); no words sit in images. A screen that is correct but leaves them
stuck, slow or unsure is not done.

**A better approach than the task's** is taken and written into the plan with one reason. Never switch silently.

**Verify reality.** A claim about this repo names the file and line that proves it. A bug is
reproduced on the RUNNING app, never a mock. Read failures, not exit codes, and call sites, not
declarations.

**A bug found in what this change touches is fixed in this change**, and listed in the PR body by
its kind; only what §4 keeps for the owner is raised to them. A behaviour fix is proven on the
running app.

**No new script.** A code fact goes into a type, Biome or dependency-cruiser. A script or
a `package.json` command is added only when none of those can hold the fact, and the PR says why.

## 2. The Laws

Law ids are stable — never reuse or renumber one.

3. **Contracts before code.** The contract comes before its implementation.
5. **Reuse before creation.** Search first; creating what exists is a defect.
7. **One prop contract per shared component.** Both platform files implement the one
   `<Name>.types.ts`; a prop belongs to that contract, never to a single platform.
8. **Fix the harness your change made wrong** — same commit: `CLAUDE.md`, `.claude/**`, a package
   `CLAUDE.md`, the configs and `.env.example`. Product docs (`docs/prd/`, `docs/tasks/`) are
   reference: where one disagrees with the code, the code wins and the doc is not rewritten to
   match. Cleaning up is always allowed — a change that DELETES or MOVES files removes every
   pointer to them anywhere, `docs/` included, and a dead doc is deleted.
9. **Incremental schema & API growth.** Tables, enums, contracts and endpoints are authored only
   when their owning module's slice begins.
11. **Flows are authored once.** Shared state vocabulary and view-model types live in a shared
    package before either screen consumes them. Screens render; they don't hold policy.

## 3. Workflow

Product work follows ONE order, `docs/build-order.md`: one block — a module and the tasks its row
names — or one fix series per PR.

A change that adds or reshapes a screen that no approved design draws starts with three strong
samples, at phone and desktop width. The owner picks one, the plan names the pick, and the build
follows it.

**Skills.** Web UI → `frontend-design`. A new phone screen → `mobile-taste`, then
`mobile-design-review`; a phone redesign → `mobile-redesign-screen`. A library's API, option or
version → Context7 first. Every change, before its PR →
`/pr-review-toolkit:review-pr code errors types comments` (never `tests`).

The plan names, for each new route, who may call it and what each other role gets; a tenant route
also names its other-company 404. Each is checked against the running api before a screen uses
the route.

**No tests are written or run.** No unit test, api test, web spec, component test or phone flow is
added, and no check runs the ones in the repo; a task line that asks for one is skipped, and the
PR's *Notes* says so. Test files are not type-checked either, so a change never edits one to keep
it working. Proof is the running app.

**A PR is complete:** every point of the approved plan is met and proven on the running app
before it opens; `/pr-review-toolkit:review-pr` has reviewed the change, and every finding is fixed
or closed with one reason in the PR's *Notes*; a later fix that touches money, tenancy or
permissions is reviewed again; and CI is green — its `quality` job is the full gate, with no
`SKIP ` line. Before the push the session runs `pnpm check`.

Stale build output keeps a check red on code that is gone after a delete or a branch switch →
delete the git-ignored `dist/` or `apps/web/.next`, then `pnpm turbo build --force`.

## 4. What the owner keeps

- **Every commit** waits for the owner's yes to its file list and message, and the staged list
  (`git diff --cached --name-only`) is exactly that list; one yes is one commit and its push. A
  branch behind `origin/main` merges it, never rebases.
- **The merge.** Every PR is merged by the owner.
- **The plan:** a block is built only after the owner's yes to its plan.
- **The look:** the owner picks one of the three samples (§3).
- **Anything billable or external-account-shaped** (cloud, store accounts, paid APIs): stop and ask.
- **Their data and machines:** never write the database directly (only the disposable
  `raylinea_test` is rebuilt, §5), never touch a product volume, and leave what they left as found
  — their dev servers, devices, browser tabs, and a dirty tree on another branch (never switch it)
  — except an `api`, `web` or `worker` started from `.claude/launch.json`, stopped as
  `tests/e2e/CLAUDE.md` *Running the app for QA* says.

Everything else is decided in the session, with one reason written in the plan. Schema or API work
a later module owns (Law 9) is written into that module's task in `docs/tasks/`, never built here.

## 5. Commands

- `pnpm infra:up` · `pnpm infra:down` — the local Docker stack.
- `pnpm check` — the fast check on what differs from `origin/main`; never the proof.
- `pnpm check:all` — the full gate. CI's `quality` job runs it; run
  it here only to reproduce a red `quality` job, on the test database, with 3002 and 8084 free and
  no worker on `raylinea_dev`.
- `pnpm lint:fix` — format and auto-fix.
- `pnpm db:migration:new` · `pnpm db:migrate` — every migration starts here; never hand-author one.

The invariants and QA run on `raylinea_test`, never the owner's `raylinea_dev`: put **the
test-database prefix** in front of the command — it stops when it cannot point both URLs there:

```bash
export DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" DATABASE_ADMIN_URL="$(sed -n 's/^DATABASE_ADMIN_URL=//p' .env.local | sed 's/raylinea_dev/raylinea_test/')" && [[ "$DATABASE_URL $DATABASE_ADMIN_URL" == *raylinea_test*raylinea_test* ]] &&
```

Rebuild it as `infra/README.md` says.

The invariants and the QA seed refuse `raylinea_dev`. An invariant that SKIPs (no
database) or reports VACUOUS (empty schema) has not passed. Never weaken a check to make a change
pass. One session at a time uses the test database, the ports, `.qa/` and `.env.local`.

**Ports are dedicated:** web 3002 · api 8084 · Metro 8081 · Postgres 5544 · object store 9000 ·
Temporal 7233. Reuse a healthy Raylinea service; free a foreign listener
only through the `clean-dev-ports` launch configuration, never by port or process name.

## 6. Where everything lives

`docs/engineering/architecture.md` is the authority: §2 says what each package owns and may import,
§4 where a new file goes — run §4 before creating one. Import a package only through its
`package.json` `exports`. Never invent a folder; a new category is a plan-time decision.
`docs/README.md` maps every document.

- `.qa/` (git-ignored) — the session's logs and the PR draft, deleted once the PR is ready. A
  `.qa/env.local.dev` left behind is the owner's `.env.local`: move it back before anything else.
- `.ops/` (git-ignored) — the owner's private record of external accounts and each environment's
  values; a console change updates it the same day.

## 7. When rules conflict

Higher wins: **the owner's word → `docs/engineering/architecture.md` → this file → a package
`CLAUDE.md` → the code.** The PRD and the tasks are reference only (Law 8).

## 8. Coding standards

- **A shared fact is unspeakable outside its owner.** If a consumer could type the value itself,
  make it a branded type in its owner so importing is the only way to get one. Owners: money and policy numbers → `domain` ·
  user-visible copy → `i18n` · vocabularies → `domain`, derived in `contracts` · visual values →
  `theme` · schema and pools → `db`, queries → the api's `*.repository.ts` files · wire calls →
  `data`.
- **Zero duplication.** A second copy of a definition, formula or shape is a defect even when both
  are correct — they will diverge.
- **The simplest code for today's problem.** No speculative abstraction and no config for one
  caller. A package typechecks with `tsc -p`, never `tsc -b`.
- **Every boundary has a contract.** Nothing crosses a package or process edge on an inferred or
  `any` shape; where two sides must agree, the agreement is a type in `packages/contracts`.
- **A release is safe at every step of its roll.** Old app versions, old machines and running
  workflows outlive a release. A change to anything stored or sent between runtimes (row, column,
  enum value, response, workflow message, queued job, cached payload, pack) names its readers and
  proves both ways: old readers read the new shape, new code reads what the old wrote. If it can't,
  ship two releases: expand, then contract.
- **Dependencies change only through `pnpm add`/`pnpm remove`** — never a hand-edited dependency
  block or lockfile.

## 9. Product law

- One market and one currency per tenant; market facts (tax, stages, checklists, rails, phone spec)
  resolve from versioned market packs, never hard-coded.
- Money renders in the tenant currency's grouping in every locale (INR: lakh/crore); kW/kWh/kWp are
  never translated.
