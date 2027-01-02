# Raylinea

Multi-tenant SaaS for Indian solar EPC companies — CRM → survey (remote + physical) →
3D Design Studio → proposal → tokenised customer link → AI voice-agent follow-up →
project tracking → payments. India-first (GST, DISCOM, PM Surya Ghar, TRAI/DND, ₹
lakh/crore, EN/HI/MR), architected for global expansion. **The 3D Design Studio is the
flagship feature.** Light-only in v1.

This README is the map: how to get the repo running, how the pieces fit together, and —
critically — what you must do **by hand** after common changes (bump a dependency, add a
package, touch a shared schema) so the rest of the repo doesn't silently drift. It
deliberately does not repeat what's already documented elsewhere; it tells you where that is.

For the rules AI agents (and humans) follow when changing this codebase, see
[`CLAUDE.md`](CLAUDE.md) — read
those before your first non-trivial change, not after.

## Which folder answers which question

| Question | Folder |
|---|---|
| How is the repo built, and where does a new file go? | [Repo map](#repo-map), then that package's `CLAUDE.md` |
| What are the rules? | [`CLAUDE.md`](CLAUDE.md) |

## Contents

- [Repo map](#repo-map)
- [Prerequisites](#prerequisites)
- [First-time setup (cold start)](#first-time-setup-cold-start)
- [Running the apps](#running-the-apps)
- [Ports](#ports)
- [Environment variables](#environment-variables)
- [Commands reference](#commands-reference)
- [Working with packages](#working-with-packages-add--update--remove)
- [Code quality gates & pre-commit hook](#code-quality-gates--pre-commit-hook)
- [Schema, contract & cross-cutting changes](#schema-contract--cross-cutting-changes)
- [Git workflow](#git-workflow)
- [Where to find things](#where-to-find-things)
- [Per-package gotchas index](#per-package-gotchas-index)

## Repo map

A pnpm workspace (`pnpm-workspace.yaml`): `apps/*`, `packages/*`, `tests/*` are each their own
`@raylinea/<name>` package. Every package/app has its own `CLAUDE.md` — that is the
authoritative doc for that layer; this table is only the index.

| Path | What it is | Commands doc |
|---|---|---|
| `apps/api` | NestJS modular monolith — the product's only tenant-facing HTTP surface | [apps/api/CLAUDE.md](apps/api/CLAUDE.md) |
| `apps/web` | Next.js App Router — pure frontend/BFF, no domain logic | [apps/web/CLAUDE.md](apps/web/CLAUDE.md) |
| `apps/site` | Standalone public Next.js website with its own design and no backend | [apps/site/CLAUDE.md](apps/site/CLAUDE.md) |
| `apps/mobile` | Bare React Native (iOS + Android), no Expo — field-first app | [apps/mobile/CLAUDE.md](apps/mobile/CLAUDE.md) |
| `apps/worker` | The product's worker — durable orchestration (Temporal) + heavy compute | [apps/worker/CLAUDE.md](apps/worker/CLAUDE.md) |
| `apps/studio-api` | The separate studio's own server: the shared studio code, with a product's cards in place of the CRM | [apps/studio-api/CLAUDE.md](apps/studio-api/CLAUDE.md) |
| `apps/studio-web` | The separate studio's own pages: thin routes over `packages/studio`, a lent sign-in, and a test page that plays a product | [apps/studio-web/CLAUDE.md](apps/studio-web/CLAUDE.md) |
| `apps/studio-worker` | The separate studio's own worker, in its own Temporal namespace | [apps/studio-worker/CLAUDE.md](apps/studio-worker/CLAUDE.md) |
| `packages/contracts` | ts-rest + Zod API contracts — the single source of truth for the API surface | [packages/contracts/CLAUDE.md](packages/contracts/CLAUDE.md) |
| `packages/data` | Frontend SDK — the **only** data path for web + mobile: transport, ts-rest client, repositories, session, React Query adapter | [packages/data/CLAUDE.md](packages/data/CLAUDE.md) |
| `packages/db` | Drizzle schema + append-only SQL migrations + RLS/tenancy — `0001` is the market pack; the identity spine follows | [packages/db/CLAUDE.md](packages/db/CLAUDE.md) |
| `packages/domain` | Pure, isomorphic domain logic (formatters, policy, invariants) — bottom of the graph | [packages/domain/CLAUDE.md](packages/domain/CLAUDE.md) |
| `packages/env` | The **only** package allowed to read a raw environment source | [packages/env/CLAUDE.md](packages/env/CLAUDE.md) |
| `packages/i18n` | One Lingui catalog (EN/HI/MR) shared by web + mobile | [packages/i18n/CLAUDE.md](packages/i18n/CLAUDE.md) |
| `packages/jobs` | The studio's background work, and how a worker app starts — both workers run it | [packages/jobs/CLAUDE.md](packages/jobs/CLAUDE.md) |
| `packages/server` | What every Nest server stands on: session, database doors, errors, workflow steps, files, audit, market packs | [packages/server/CLAUDE.md](packages/server/CLAUDE.md) |
| `packages/studio` | The 3D design studio and the proposal flow — the web screens an app mounts, with no app in them | [packages/studio/CLAUDE.md](packages/studio/CLAUDE.md) |
| `packages/studio-connect` | The product's side of the studio's frame: a small package that shows the studio in another product's page | [packages/studio-connect/README.md](packages/studio-connect/README.md) |
| `packages/studio-server` | The server side of the studio and its proposals — the modules an app mounts, with no app in them | [packages/studio-server/CLAUDE.md](packages/studio-server/CLAUDE.md) |
| `packages/theme` | Tokens, semantic layer and the RN theme object — GENERATED from the live design system, never hand-edited | — |
| `packages/ui` | The design system, BOTH platforms: one folder per component as `<Name>.tsx` (web) + `<Name>.native.tsx` (RN) over one shared `<Name>.types.ts` | — |
| `tests/invariants` | Cross-cutting invariant checks (tenancy, enum parity, schema parity, format rendering) against real state | [tests/invariants/CLAUDE.md](tests/invariants/CLAUDE.md) |
| `tests/qa-seed` | Makes the QA companies live QA signs in as; how to run the app for QA | [tests/qa-seed/CLAUDE.md](tests/qa-seed/CLAUDE.md) |
| `<package>/tests` | Tests of the api, the worker, `domain` and `contracts`, frozen: kept, never run by a check, none added | [CLAUDE.md](CLAUDE.md) §3 |
| `.claude/` | The output hook, the settings and the dev-server launch file | [CLAUDE.md](CLAUDE.md) §6 |

## Prerequisites

- **Node 22** (`.nvmrc` pins `22`; `engines` in `package.json` enforces `>=22 <23` and
  `.npmrc` sets `engine-strict=true`, so a wrong Node version hard-fails install). Run `nvm use`.
- **pnpm** — pinned via `packageManager: pnpm@10.34.5` in root `package.json`; `.npmrc` sets
  `manage-package-manager-versions=true` so pnpm self-installs the pinned version. You don't
  need to install a specific pnpm globally, just have any recent pnpm/Corepack available.
- **Docker** (or a local Postgres 16) — for `DATABASE_URL`. The database invariants skip loudly
  without it; they never silently pass.
- **openssl** — `pnpm infra:up` mints the development PKI with it.
- **gitleaks** — installed in the cold start below; the pre-commit secret scan fails closed without
  it.
- **oasdiff 1.31.0, exactly** — the breaking-change judge in `pnpm check:openapi`, the build CI
  pins; any other version is refused, and Homebrew ships a newer one. Install the release tarball
  `oasdiff_1.31.0_darwin_all.tar.gz` from github.com/oasdiff/oasdiff/releases (check it against that
  release's `checksums.txt`) and put the `oasdiff` binary on your `PATH`.
- **Xcode + Android Studio** — only if you're running `apps/mobile` on a simulator/emulator. iOS
  also needs Ruby 3.1 with Bundler and CocoaPods: `bundle install` in `apps/mobile`, then
  `bundle exec pod install` in `apps/mobile/ios`, with a git-ignored `apps/mobile/.bundle/config`
  holding `BUNDLE_FORCE_RUBY_PLATFORM: "1"` (the lock resolves the `ruby` platform only). Android
  needs JDK 17.

## First-time setup (cold start)

Order matters. Steps 2–3 are not optional: workspace packages resolve through their `dist/`,
so anything before a build dies on `MODULE_NOT_FOUND` with nothing pointing at the cause.

```bash
nvm use
pnpm install --frozen-lockfile
pnpm turbo build                          # REQUIRED before anything below

pnpm infra:up                             # container + every database + roles —
                                          # see infra/README.md §"Local dev"

cp .env.example .env.local                # then fill in DATABASE_URL (app_runtime) and
                                          # DATABASE_ADMIN_URL (app_admin) — values in
                                          # infra/README.md §"Local dev"
sed -i '' "s|/ABSOLUTE/PATH/TO|$PWD|g" .env.local   # the four TEMPORAL_* paths MUST be absolute — the api
                                          # refuses to boot on the placeholders (GNU sed: drop the '')
set -a; . ./.env.local; set +a            # db migrate and the invariants read the URL from the
                                          # SHELL, not from the file — export it for this session

pnpm --filter @raylinea/db migrate       # schema: 0001 is the market pack
pnpm --filter @raylinea/api pack:publish # seeds the India pack as revision 1 and the India platform catalog
brew install gitleaks                      # the pre-commit secret scan needs it; the hook refuses to run without it
# Sign in locally with any +91 number: the code is in the api log (`Message for +91…`), no SMS.
pnpm check:all                            # build · lint · typecheck · duplication · freshness · invariants (needs oasdiff, Prerequisites)
```

This block is the full cold start; the header of `.env.example` is its short form.

`pnpm install` also installs this repo's git pre-commit hook automatically (via the root
`prepare` script — see [Code quality gates](#code-quality-gates--pre-commit-hook)).

## Running the apps

Each app has its own dev server; there is no single "start everything" command today (no
`apps/*` are wired into one `turbo run dev` invocation in this repo — run what you need):

```bash
pnpm infra:token                        # the Temporal token lives 12 hours — re-mint it when it runs out
                                        # api or worker (.claude/launch.json does this for you)
pnpm --filter @raylinea/api dev        # NestJS, tsx watch, http://localhost:8084
pnpm --filter @raylinea/web dev        # Next.js, http://localhost:3002
pnpm --filter @raylinea/site dev       # Public website, http://localhost:3003
pnpm --filter @raylinea/mobile start   # Metro bundler (default port 8081)
pnpm --filter @raylinea/mobile ios     # or: android — builds + launches on a simulator
pnpm --filter @raylinea/worker dev     # NestJS worker, no HTTP surface
pnpm --filter @raylinea/studio-api dev # the separate studio's own server, http://localhost:8085
pnpm --filter @raylinea/studio-worker dev # the separate studio's own worker
pnpm --filter @raylinea/studio-web dev # the separate studio's own pages, http://localhost:3004 · its test page: http://127.0.0.1:3004/test
# Local Temporal stack — decisions, runbooks and proofs: infra/temporal/README.md
pnpm infra:up
```

Or from inside the app's own directory, plain `pnpm dev`/`pnpm start` works the same way.

**A server never kills what is already on its port.** A running Raylinea server is reused as it
is. A launch configuration that finds its port busy refuses to start and says so — it never kills
the listener and never moves to another port (`next dev` would otherwise drift to 3003). A stale or
foreign listener on 3002, 3004, 8084, 8085 or 8081 is freed on purpose, by you, with the `clean-dev-ports`
launch configuration in `.claude/launch.json` — the one command allowed to stop them. The launch
configurations write their output to `.qa/<name>.log`, as `.qa/api.log` and `.qa/web.log`; each start
begins its file again.

`apps/web`'s dev-server port is a **literal** in `apps/web/package.json` (`next dev --port
3002`), not read from `.env` — Next.js's CLI has no environment-variable equivalent for its
own port, only a `--port` flag, so this is the standard convention almost every Next app uses.
`apps/api`'s port **is** env-driven (`ENV.API_PORT`, default `8084`) — see
[Environment variables](#environment-variables).

## Ports

**A port here is dedicated and never reassigned** (`CLAUDE.md` §5): a busy one is reused when it is
a healthy Raylinea service, else freed with `clean-dev-ports` — never a reason to move to another.
The full list, the object store `9000` included,
is `CLAUDE.md` §5. The table says where each is set, for when you are
chasing one down — not as an invitation to change it.

| App | Port | Where it's set |
|---|---|---|
| `apps/api` | `8084` | `packages/env/src/schema/api.ts` (`API_PORT`, default `8084`) |
| `apps/studio-web` | `3004` | `apps/studio-web/package.json` (`next dev/start --port 3004`) |
| `apps/studio-api` | `8085` | `.env.studio.local` (`API_PORT`) |
| `apps/web` | `3002` | `apps/web/package.json` (`next dev/start --port 3002`) |
| `apps/site` | `3003` | `apps/site/package.json` (`next dev --port 3003`) |
| `apps/mobile` | `8081` | Metro's default, through the React Native CLI |
| Postgres (local dev) | `5544` | `infra/compose.yaml` (`raylinea-pg-local`) |
| Temporal (local dev) | `7233` | `infra/temporal/compose.yaml`, bound to `127.0.0.1` |

`.claude/launch.json` mirrors the api/web ports for this repo's browser-preview tooling — if
you ever change either port, update that file too.

The production server's ports are in `infra/server/compose.yaml`. Only the public website is there.

## Environment variables

**`@raylinea/env` (`packages/env`) is the only package in this repo allowed to read a raw
`process.env`.** This is enforced by Biome's `noProcessEnv` rule, whose override in `biome.json`
names the few allowed paths, and by Turborepo's `boundaries` tags (the `env` tag is only
importable from the `app`, `server` and `studio-server` tags) — both run in `pnpm lint`, so you cannot accidentally read an env
var from the wrong place; lint fails naming exactly where.

**To add or change a variable:**
1. Edit the relevant schema in `packages/env/src/schema/` (`api.ts`, `web.ts`, `worker.ts`,
   `mobile.ts`, `invariants.ts`, or a shared fragment in `fragments.ts`). Non-secret defaults live **in the
   schema** (`.default(...)`) — never as a `??` fallback at the call site. Secrets never carry
   a default (a missing secret must fail loudly at startup, not silently ship a dev key).
2. Add it to `.env.example` with a comment.
3. Nothing else. `pnpm --filter @raylinea/env build` regenerates the typed loader; every
   consumer (`apps/api`, `apps/studio-api`, `apps/worker`, `apps/studio-worker`, `apps/web` and `apps/studio-web` via their `lib/env.ts`, `apps/mobile`
   via `apps/mobile/src/env.ts`, `tests/invariants`) picks it up automatically next time it
   imports `@raylinea/env/*`. **Rebuild `packages/env` (`pnpm turbo build` is safe and
   sufficient) whenever you touch its schema** — consumers resolve it through `dist/`, so a
   schema edit that isn't rebuilt is invisible to everything downstream. This bit us mid-work
   on the port migration in this repo's history — don't skip it.

**Where real values live:**
- Local dev: `.env.local` (git-ignored, never committed — copy from `.env.example`).
- Production: the host's secret store (Oracle Cloud, not set up yet).
- **Which commands actually load `.env.local`, and how**, is documented at the top of
  `.env.example` itself — read that comment block before assuming a value is picked up; a few
  commands (`db migrate`, the invariants runner) take the URL from the **shell environment**
  instead, because the value is needed before Node starts (`set -a; . ./.env.local; set +a`).

## Commands reference

All run from the repo root unless noted. Per-package equivalents: `pnpm --filter
@raylinea/<name> <script>`.

| Command | What it does |
|---|---|
| `pnpm install` | Install deps; also installs the git pre-commit hook |
| `pnpm turbo build` | Build every package (respects the dependency graph — safe to run anytime) |
| `pnpm typecheck` | `turbo run typecheck` across every package |
| `pnpm test` | `turbo run test` — runs `tests/invariants/` against real state |
| `pnpm test:unit` | vitest over the frozen `<package>/tests/**/*.test.ts` — no check runs it (`CLAUDE.md` §3) |
| `pnpm lint` | Biome with its plugins (zero warnings, zero errors), dependency-cruiser, sherif and `turbo boundaries` (the package-tag dependency allowlists) |
| `pnpm lint:fix` | `biome check --write .` — formats and auto-fixes what Biome can fix |
| `pnpm check` | **While building**, after each change — what it runs is `CLAUDE.md` §5. Fast, and never the proof |
| `pnpm check:all` | **CI's `quality` job** (locally only to reproduce a red `quality` job): build → lint → typecheck → `check:dupes` → `check:openapi` → `check:catalogs` → `test` (the invariants; the database ones skip loudly without `DATABASE_URL`). Build runs first — dependency-cruiser resolves workspace edges through `dist/`, so linting an unbuilt checkout is partially blind. |
| `pnpm precommit` | What the git hook runs automatically: Biome on the staged files (zero warnings), gitleaks on the staged change (fails closed without gitleaks), and a typecheck of the packages the commit changes |
| `pnpm check:openapi` | Re-emits the two specs in `packages/contracts/openapi/` and fails when one changed, then judges them with oasdiff (the version CI pins) against the branch's base on `origin/main` and fails on a breaking change — commit the fresh specs |
| `pnpm check:catalogs` | Re-extracts the i18n catalogs and fails when they changed — commit the fresh catalogs |
| `pnpm check:dupes` | `jscpd` — the duplicate-code ratchet (part of `pnpm check:all`) |

CI (`.github/workflows/ci.yml`) has one job that always runs, `quality`: a Gitleaks secret
scan, the append-only migration guard, the cluster roles and migrations applied to a real CI
Postgres, the pinned `oasdiff` (by version and sha256), then `pnpm check:all`, whose
`check:openapi` runs the breaking-change judge. A `changes` job switches the other lanes on by path:
`mobile-js` (the Metro bundle, whenever `apps/mobile` or a package mobile bundles
changes), `android` (the native build, whenever its native files, the mobile `package.json`, the
theme or the lockfile change) and `ios` (the native build on pull
requests, only when native files, the mobile `package.json` or the lockfile change). Markdown never counts. A skipped lane reports success, so
every lane is safe to require on `main`.

## Working with packages (add / update / remove)

This is the part most monorepos leave undocumented and it's the #1 source of "why isn't my
change showing up" confusion. Read it once.

### Adding a new package

1. Create `apps/<name>/` or `packages/<name>/` (workspace globs in `pnpm-workspace.yaml` are
   `apps/*`, `packages/*`, `tests/*` — any folder matching one of these with a `package.json`
   is automatically a workspace package, no registration step needed).
2. Copy the shape of an existing small package as a template, e.g. `packages/domain/package.json`:
   ```jsonc
   {
     "name": "@raylinea/<name>",
     "version": "0.0.1",
     "private": true,
     "scripts": { "build": "tsc -p tsconfig.json", "typecheck": "tsc -p tsconfig.json --noEmit" },
     "devDependencies": { "@raylinea/config": "workspace:*", "typescript": "5.8.3" }
   }
   ```
   `@raylinea/config` is the shared tsconfig presets package — every package needs it as a
   devDependency except the isolated `apps/site`, which owns its tsconfig.
   Use exact versions everywhere (`.npmrc` sets `save-prefix=`, so no `^`/`~`).
3. Add a `turbo.json` in the new package declaring its **boundaries tag**:
   ```jsonc
   { "$schema": "https://turborepo.com/schema.json", "extends": ["//"], "tags": ["<tag>"] }
   ```
   If it's a genuinely new tag (not reusing `domain`/`db`/`ui`/`contracts`/`env`/`i18n`/
   `tokens`/`app`), also add that tag's allowed-dependencies block to root `turbo.json`'s
   `boundaries.tags`, and add it to any other tag's `allow` array that should be permitted to
   depend on it. `pnpm lint` enforces this through `turbo boundaries` — it will tell you exactly
   what's missing.
4. Run `pnpm install` (links the new package into `node_modules`), then `pnpm turbo build`.
5. If the new package should be off-limits to `packages/domain` (pure, no workspace imports)
   or restricted to exports-only access from outside, check `.dependency-cruiser.cjs` — most
   rules are path-glob-based and apply automatically, but a few enumerate specific package
   names in a regex alternation (search for existing package names in that file) and may need
   your new package name added by hand.

### Updating a dependency

```bash
pnpm add <pkg>@<exact-version> --filter @raylinea/<name>      # add or bump
pnpm remove <pkg> --filter @raylinea/<name>                   # remove
```
Or hand-edit the `package.json` version and run `pnpm install` (no `^`/`~` — this repo pins
exact versions everywhere; `.npmrc`'s `save-prefix=` makes `pnpm add` do this automatically).

**After any dependency or source change: `pnpm turbo build` is always the safe, correct thing
to run from the repo root.** Turbo hashes file contents (including transitive workspace deps
via each task's `^build` dependency) and only rebuilds what actually changed — you never need
to manually clear a cache. The one gotcha: this only works if every file a package's build
actually reads is declared as a turbo `input` or a workspace dependency. If a package reads
files **outside** the workspace graph (e.g. `packages/theme/build.ts` reads generated token
sources that aren't a workspace dependency), its `turbo.json` must manually
restate `inputs` to cover them — otherwise `pnpm turbo build` can silently serve a stale cache
after you edit one of those untracked files. If you add a package that reads non-workspace
files, give it the same explicit `inputs` treatment (see `packages/theme/turbo.json` as the
reference example).

**Workspace-internal packages consuming another workspace package's changes:** since
everything resolves through `dist/` (not source), a package whose code changed needs
`pnpm turbo build` to actually run before anything that imports it sees the new behavior —
`tsx watch`/`next dev`'s hot-reload watches *your* app's own source, not an upstream
workspace package's source, so a change to e.g. `packages/domain` or `packages/env` needs an
explicit rebuild (`pnpm turbo build`, or scoped: `pnpm --filter @raylinea/domain build`)
before a running `pnpm --filter @raylinea/api dev` picks it up.

### Removing a package

Deleting the folder is enough for the workspace glob (automatic), but check these by hand —
none of them error on a dangling reference, they just silently rot:
- Its tag may still be referenced in other packages' `turbo.json boundaries.tags.<tag>.allow`
  arrays in root `turbo.json` — harmless but worth cleaning up.
- `.dependency-cruiser.cjs` may still name it in an enumerated regex alternation.
- `.github/workflows/ci.yml` has a few package-specific steps by name (`@raylinea/db migrate`,
  `@raylinea/i18n extract`) — only relevant if you're removing one of those two.

## Code quality gates & pre-commit hook

**Zero Biome warnings, zero Biome errors, zero typecheck errors — repo-wide, not just on
files you touch.** `pnpm lint` runs Biome with `--error-on-warnings`, so a warning fails the
gate exactly like an error (this repo runs Biome's `noExcessiveCognitiveComplexity` and every
other rule at zero tolerance).

A git pre-commit hook enforces the same bar automatically, scoped to whatever you're
committing:
- Installed via `simple-git-hooks` (a root devDependency), wired up by the root `prepare`
  script — so it's installed automatically the moment you run `pnpm install`, no manual step.
- Runs `pnpm precommit` → `biome check --error-on-warnings --no-errors-on-unmatched --staged .`
  (only the files you staged) + `gitleaks` on the staged change + `turbo typecheck` of the
  packages the commit changes (cached when nothing relevant changed).
- **Don't work around it** — not by narrowing what you stage, not by dropping
  `--error-on-warnings`, not by `git commit --no-verify`. Fix the diagnostic. If a check is
  wrong, that's a conversation to have explicitly, not a flag to quietly drop.

`pnpm check:all` is the full local check (build + lint + typecheck + duplication + freshness +
every test) — CI's `quality` job runs it. See
[Commands reference](#commands-reference).

## Schema, contract & cross-cutting changes

| You changed... | Do this |
|---|---|
| `packages/contracts` (any endpoint, schema, or type) | Run `pnpm check:openapi` and commit the fresh specs in `packages/contracts/openapi/`; CI refuses a breaking change |
| `packages/db` (new table, new/changed column, pgEnum) | `pnpm db:migration:new`, review the draft, `pnpm db:migrate`; never edit an applied migration. The invariants check it against a real database |
| A table of the studio (`packages/db/src/schema/studio.ts`) | The row above, and the same change in `packages/db/studio-migrations` (`packages/db/CLAUDE.md`) |
| A `z.enum` that's also a Postgres `pgEnum` | Both of the above, same slice — `tests/invariants/src/enum-parity.ts` catches drift |

## Git workflow

Work starts on a branch off `main` and ends with a PR. The owner approves the plan and every commit;
Claude then pushes and opens the PR; the owner merges. `main` is PR-only. A PR is one complete piece of work, never half of one. Full detail:
[`CLAUDE.md`](CLAUDE.md) §3, §4.

## Where to find things

| Doc | Covers |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | The constitution — rules governing every change in this repo |
| each package's `CLAUDE.md` → `## Traps` | **Troubleshooting** — the live traps where they bite, each with its fix |
| `packages/contracts/openapi/openapi.json` | The API surface as OpenAPI 3.0.2 — emitted from the contract and gate-checked; no Swagger UI is served |
| `packages/contracts/openapi/studio-product.json` | What another product's server calls of the studio, as OpenAPI — emitted and checked the same way |

## Per-package gotchas index

The single most load-bearing thing to know per package before you touch it. Each package's own
`CLAUDE.md` has the full list under `## Traps`, where it has any — this is only the one most
likely to bite a newcomer immediately.

| Package | Watch out for |
|---|---|
| `apps/api` | `pnpm dev` runs via `tsx` (esbuild) — **no decorator metadata**, so every constructor param needs an explicit `@Inject(Token)`, including framework types like `Reflector` |
| `apps/web` | Never author business logic here — shared decisions/formatters/policy import from `@raylinea/domain`; writing one inline is the defect |
| `apps/mobile` | Repository types are **inferred from contracts**, never hand-declared — a hand-written interface silently drifts when the contract changes |
| `apps/worker` | Orchestration is Temporal. `bullmq`/`@nestjs/bullmq` are **banned outright** (`no-bullmq`); a module never builds its own Temporal connection (`temporal-client-fenced`), and a workflow file must stay deterministic — no `node:*`, no db |
| `packages/contracts` | Zod is pinned to 3.25.x — `zod/v4` exists in the ecosystem but is banned here (ts-rest's Zod-4 support isn't stable yet) |
| `packages/db` | pgEnum values must hand-mirror `packages/contracts`' `z.enum`s — enforced only at runtime by `tests/invariants`, not by any import-time check |
| `packages/domain` | Zero workspace imports, by design — importing `packages/contracts` from here would create a cycle |
| `packages/env` | `process.env` may **only** be read inside this package — see [Environment variables](#environment-variables) |
| `packages/i18n` | Never mix macro `<Trans>` with explicit-`id` `<Trans>` for the same string — forks into duplicate catalog entries |
| `packages/studio` | A screen never writes a page's address: it asks the app's `StudioPaths` for it |
| `packages/theme` | Never hand-transcribe a token value; the theme is generated by its own `build.ts` |
| `packages/ui` | both platform files import one `<Name>.types.ts`, so a prop on one platform only is a type error|
