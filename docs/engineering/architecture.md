> **Status:** canonical. Sections 1–4 remain the one cross-package architecture and placement
> authority. A later approved consolidation may replace it; no deletion is currently planned.

# Raylinea architecture — the spine

The single canonical home for inter-package facts: what each package owns, what it may
depend on, its platform scope, and where new code goes. Other documents POINT here; none
restates it.
This file states POLICY. The current dependency graph lives in package.json files;
enforcement lives in .dependency-cruiser.cjs (import rules and cycles) and Turbo
Boundaries (package declarations and role tags) — each authoritative within its own
concern. Anything describing unbuilt design carries a STATUS banner.

## §1 Module map & dependency direction

Layers, top to bottom — imports point strictly downward:

    apps (web · mobile · api · worker)  +  tests/invariants  +  tests/e2e
      ↓
    feature-facing packages: data · forms · i18n · ui
      ↓
    foundation packages: contracts · domain · theme · db · env
      ↓
    config

- Packages NEVER import apps. Imports point downward, or WITHIN a layer where a §2 block
  declares the edge (contracts → domain is legal and intra-layer).
- The only wire path for frontend apps is @raylinea/data (ADR-0023) — the sole
  initClient call in the repo lives there.
- db is backend-only. The uuid subpath is consumed by the backend (repositories, common/db);
  the Node-only frontend exemption is retired — no app ever imported it.
- **A §2 block is the policy; it is not a claim that something enforces it.** dep-cruiser
  holds import rules and cycles; Turbo Boundaries holds package declarations and role tags.
  Each gate is authoritative within its own scope, not across both. A passing gate proves
  nothing outside its concern.

## §2 Package registry

Every block carries seven fields: **purpose** (the heading) · **owns** · **allowed deps**
(policy — the workspace packages it MAY import) · **never** · **platform scope** ·
**belongs/never here** · **extension point**. A block missing one is incomplete. Anything
not built yet carries a STATUS line, per this file's header.

**When a NEW package is justified — the four triggers.** Splitting is not free: every package
is a build edge, a `dist/` to rebuild, an `exports` map to keep honest, and one more hop
between a reader and the code. Split ONLY for:

1. **Incompatible runtime dependencies** — the halves cannot share one dependency set (a
   Node-only server entry beside a bundle that must never see `node:*`).
2. **Independent bundling or deployment** — one half must be reachable without pulling the
   other in (why `@raylinea/i18n` publishes `./rn` separately: importing it installs global
   Intl polyfills that must never enter a web bundle).
3. **Measured build cost** — a rebuild time you have actually recorded, not one you expect.
4. **Stable independent ownership** — a different team or release cadence, sustained, not
   anticipated.

**Folder size is NOT a trigger.** A large package with a coherent purpose is healthier than
two packages joined by a cycle. If a split would need both halves to import each other, the
boundary is in the wrong place — move the shared fact down a layer instead (§1).

### config — shared build config: tsconfig presets and Biome plugins
Owns: the shared compiler options (`tsconfig/base.json`), the presets that extend them
(node-package, nest-app), and the Biome lint plugins (`biome/*.grit`), which the root
`biome.json` registers with the files each one reads — nothing else. The repo-root `tsconfig.base.json` extends this
package's `base.json`, not the other way round: **every `extends` inside this package must be
package-relative.** A consumer reads these files through `node_modules/@raylinea/config/`, a
pnpm symlink, so a path climbing out of the package resolves to
`packages/<consumer>/node_modules/` for any tool that does not realpath first. `tsc` does
realpath, which hid this for months; Vite's transform does not, and no unit test in the repo
could compile until it was fixed (2026-09-03). Allowed deps: none.
Platform scope: all. Belongs: a new compiler preset, a new lint plugin. Never: a comment in a
JSON preset — Biome parses these as strict JSON, so the reason lives here; runtime code; the Biome
configuration itself (biome.json is root-owned). Extension point: a new preset per new runtime class. A package with no matching preset
extends `tsconfig.base.json` directly; apps/mobile extends this package's `base.json` and then
`@react-native/typescript-config`, in that order (`apps/mobile/tsconfig.json`).

### env — the only raw environment reader
Owns: env schemas + loaders (server/web/native); the .env.example contract. Allowed deps:
config. Platform scope: shared (per-runtime entry points). Belongs: every new variable, as
a schema edit + .env.example line. Never: business logic; a raw process.env read outside the
audited allowlist — the `noProcessEnv` override in `biome.json` is the authority (do not "fix"
an entry you find there). Extension point: a new loader per new runtime.

### contracts — the wire truth
Owns: ts-rest routers, request/response Zod schemas, wire enums, the error envelope, the
UI language identity (locale.ts — uiLanguageSchema over domain's UI_LANGUAGES, re-exported
with UI_SOURCE_LOCALE; its own file because packages/i18n and the Lingui CLI config read it,
and a locale list reached for through a grab-bag of pagination schemas is how a second list
gets written), and
Temporal workflow messages (`workflows/`, published as the `./workflows` subpath — a
process-to-process contract that must never reach the OpenAPI artifact or a frontend
bundle). Emits the committed
openapi/openapi.json, kept fresh and judged for breaking changes (oasdiff) by
`pnpm check:openapi`. Also owns the Raylinea
SESSION PROJECTION (session.ts — actor, membership with its held roles and authorization
version, expiry) so replacing the identity provider changes no guard, repository, screen or
contract. Allowed deps: domain (LIVE since 2026-08-25 — rolePresetSchema is
z.enum(ROLE_PRESETS) built from domain's tuple), config. Platform
scope: shared. Belongs: anything crossing HTTP. Never: tenant identity on the wire
(`packages/contracts/CLAUDE.md` carries the rule and its invariant);
implementation; storage shapes. Extension points: a feature module mounts its router into
apiContract (Law 3: contract before implementation); ports/<capability>.ts lands with its
consumer, EXCEPT where the port is the thing its consumer must be BUILT AGAINST —
ports/session.ts was authored ahead of its guard (Track 5a, 2026-08-25) because a session
projection invented alongside its first handler is a projection shaped by that handler, and
because a guard depending on an interface rather than a service class is what stops it
failing at boot in the declaring module's injector.

### domain — pure business truth
Owns: business logic, policy numbers, protocol constants, formatters, flow view-model
types shared by platforms (Law 11), and the AUTHORIZATION POLICY — the twelve preset roles,
the capability matrix, and the OR-across-roles / widest-wins-per-domain resolution
(`src/authz/`, F2). Allowed deps: config, and `polygon-clipping` (pure JS, behind the studio kernel alone). Platform scope: shared, pure TS
— no react, no node builtins, no clock/randomness/I-O (domain-purity gates). Belongs: a
constant two screens read; a flow state machine; a permission rule. Never: fetch, storage,
rendering; a session, a tenant or a request (the API resolves those and passes roles IN).
THREE entry points: `.` for everyone, `./server` (`src/server.ts`) for `apps/api` and `apps/worker`
alone — the functions that compute a money figure or a verdict about one (`F4-04`), the
business-identifier formatters (project, proposal, receipt, invoice and credit-note numbers), the
readers of import rows, and what the api alone reads of an outside source: the district code
tables (wind bands, quake-zone shares, station records) and the yield grids. No package a device
bundles imports `./server` (dependency-cruiser `devices-never-compute-money`). A third entry,
`./studio-kernel` (`src/studio-kernel.ts`), holds the design studio's heavy maths, run by the
server and the studio's Web Worker: the roof geometry — faces on any outline, roofs joined and
cut, outlines moved in —; the site maths — the height map read onto the site, the roof fit,
outlines and eaves, the picture line-up, the skyline and the sunlight —; the objects finder and
their shade; the Panels step's fill, checker and what a hand does to a row; the Structure step's
steel maker — every bar, foot and bolt, the sloped roofs' frames and kits, the roof's wind zones
(`roof-zones`) — with its cut plan, the weight on each foot, the checker, the parts list and the
holes, and the walkways it offers and the panels each brings in reach (`steel-walks-offers`,
`steel-walks-reach`) — what they are asked with and what comes back stay on the index
(`steel-walks-asked`), as do the lanes a walkway drawn by hand snaps to; the Wiring step's maker — the
strings of a roof on any number of inverters, where those stand and the ways of the cables
(`wiring-kernel`) —, while what a hand does to a string, its faults and its checks stay on the index;
and the one shape library it hides. The index never reaches it and the phone app never imports it
(`roof-kernel-has-its-own-entry`), since the phone opens the studio as a page of the web app.
Extension point: one folder per module slice (audit/, auth/, authz/, branding/, calling/, catalog/, certification/, commerce/, crm/, customer-link/, dashboards/, files/, format/, import/, market/, messaging/, money/, notifications/, payments/, pricing/, projects/, proposals/, rails/, search/, shell/, subject/, subsidy/, tasks/, tax/, tenancy/ today); each
module appends its own capability rows when its slice begins.

### db — schema mirror, migrations, backend client
Owns: append-only migrations (0001 is the market pack; the identity spine follows it) and the
Drizzle schema mirror in `src/schema/`, the migrate runner (sha256-locked, advisory-locked),
the pool factory `createDb` plus RLS plumbing (the tenant door `tenantPool`, the runtime-role
assertion, ping), and the uuid subpath.
The admin/runtime pool PAIR is not here — apps/api constructs it (admin-pool-fenced).
Allowed deps: config, domain (a jsonb column is typed as domain's envelope, never as the
aggregate). Platform scope: backend only. The ./uuid subpath is for backend use
(repositories, common/db); the Node-only frontend exemption is retired — no app ever
imported it and node:crypto cannot resolve in a browser or Metro bundle.
Belongs: DDL for the current module's slice (Law 9).
Never: contracts imports (db-no-upward — the enum-parity invariant is the seam that keeps
pgEnum ↔ z.enum honest); business logic. Extension point: `pnpm db:migration:new` starts the
next numbered file.

### data — the ONLY frontend wire path (ADR-0023)
Owns: the typed client (sole initClient, response-validating and unknown-status-rejecting),
the one cross-platform transport and its three modes (browser · mobile · request-scoped
server), the stable DataError taxonomy, the internal repository registry (src/composition.ts),
repositories, session store, and the react-query adapters under src/react/. Allowed deps:
contracts, domain, config. Platform scope: shared frontend (core framework-free; react
confined to src/react/ and src/server/). FOUR entry points, all declared in package.json
exports and all named in package-index-only: `.` framework-free · `./react` the React Query
adapter · `./react/studio` the design studio's canvas hook, the one hook that asks domain's roof
kernel, kept off the two entries the phone bundles (`roof-kernel-has-its-own-entry`) · `./server`
one request-scoped context for a Next server render. Belongs: every new
endpoint's repository + hook; a view model two screens draw from either of two sources is one hook
(`src/react/use-proposal-reader-document.ts`: a version's document as the server sent it, or a
sample). Never (all held by data-lean): db (the uuid subpath included), ui, theme, i18n,
adapters, and any app; a second client; platform APIs; a process-global holding credentials
or a QueryClient. Extension point: one repository per contract router, registered in
src/composition.ts.

### forms — the fenced form layer
Owns: useZodForm, applyServerErrors (server VALIDATION_FAILED → field errors), fieldBinder
(one binding per field, for a component that draws fields but may not import this package), the
translated zod error map (installFormsErrorMap), and the re-exports apps must use instead
of the raw libraries — `z`, Controller/useFieldArray/useWatch and the react-hook-form
types. Allowed deps: config (react-hook-form/zod are its third-party internals).
Platform scope: shared frontend. Belongs: form-state wiring. Never: schemas themselves
(contracts) or copy (i18n). Extension point: new form primitives, exported through the
index only.

### i18n — catalogs, language metadata and the provider
Owns: Lingui catalogs (compiled messages committed) and the catalog loaders
(`satisfies Record<UiLanguage, …>` over domain's `LANGUAGES`, re-exported by contracts —
never a second list), the per-mount/per-request runtime and translator factories, the ONE
React provider both platforms use, the Hermes Intl polyfills, and src/copy/ shared-copy
modules (React-free /*i18n*/ descriptors — JSX is banned there for the dual-instance
ESM/CJS hazard). It also owns the @lingui and @formatjs DEPENDENCIES: neither app declares
them. THREE entry points: `.` React-free (createTranslator for a server render or a job) ·
`./react` the provider and hooks · `./rn` the Hermes polyfills, separate because importing
them has global side effects a web bundle must never take. Allowed deps:
contracts, domain (the money/format helpers), config; react is a PEER. Platform scope: shared
frontend, plus the React-free root on the server, where the api renders a notification's words in
its reader's language when it is written (`F6-08`). Belongs: copy both platforms render (Law 11),
and the words of a notification the server writes. Never: macro imports (lint-banned);
a module-scope i18n instance (one shared mutable locale across concurrent server renders);
locale-default number formats for money
(CLAUDE.md §9: tenant-currency grouping — UI LANGUAGE never selects a money format; the
tenant's MARKET does). Extension point: new copy modules keyed by
contract enums where applicable.

### theme — tokens, the semantic layer and the provider
Owns: the typed tokens in `src/tokens/` — colours in light, dark and field mode, type, spacing,
radius, elevation, motion — and the build that emits tokens.css, base.css, print.css, the phone
theme object and Android's light and night colour resources; the WCAG `DECLARED_PAIRS` measured in
every mode. Allowed deps: none at runtime (config dev-only). Platform scope: shared. Belongs: every
visual value. Never: a value typed anywhere else; workspace imports. Extension point: emit targets
grow here.

### ui — the design system, BOTH platforms  (built ahead of its screens — docs/engineering/17)
Owns: `primitives/` (the 10 atoms, two of which hold product law — 44px targets and
status-never-by-colour-alone) and `components/<Name>/` where `<Name>.types.ts` is the one
prop contract, `<Name>.tsx` is web and `<Name>.native.tsx` is RN. Allowed deps: contracts,
domain, theme, config. Platform scope: BOTH. TWO entry points: `.` for both platforms, and `./print` (`src/print.ts`) — the
print surfaces with no native half (`PagedDocument`, `ProposalPrint`), imported by the web alone.
Belongs: a new shared visual component — one folder, three files, one change (Law 7); a picture a
component draws, bundled once in that component's folder and chosen by name
(`components/ProposalPicture/pictures/`). Never: screens/routes; data access; navigation;
raw colour (Biome plugins `raw-colour`, `raw-colour-css`). Extension point: a folder under `src/components/`.

Replaces the v1 split of `packages/ui` (web) + `apps/mobile/src/ui` (RN) +
a separate types package. That arrangement stated one prop list
three times and needed `check-ui-parity.mjs` to compare them; the shared `.types.ts` makes
divergence a type error instead.

### apps/web — Next.js
Owns: routes (app/ — routing only), features/ (capability owners), web screens, and lib/
(app infrastructure: env.ts — the allowlisted literal
NEXT_PUBLIC_* read; see §2 env). Allowed deps: contracts, data, domain, env, forms, i18n,
theme, ui, config. Platform scope: web (browser + Next server runtime). Belongs: screen
composition, web-only hooks (DOM APIs) under features/*/shared/. A FOCUS screen — one job, drawn
without the sidebar, the settings side list or the bottom pill — joins by its path pattern in
`lib/focus-screen.tsx` and nowhere else. `(open)/p/[token]` is the customer's page (the token is
the grant); `(open)/print/proposal/[versionId]` is the PDF renderer's alone, read through a
short-lived signed grant. Never: db (web-no-db — uuid subpath included), @ts-rest/* or any HTTP client (apps-never-touch-the-wire,
no-raw-http-clients), react-hook-form/zod directly (forms is the fence), RN imports.
Extension point: a new capability is a new features/<capability>/ folder with an index
barrel — app/ may import it only through that barrel
(web-app-imports-feature-barrel-only). Platform rules: §3.

### apps/mobile — React Native
Owns: screens, navigation, native
adapters, and app-level helpers. `src/` is a CLOSED set of folder categories, enumerated in
`apps/mobile/CLAUDE.md`; a new one is a plan-time call. Allowed
deps: contracts, data, domain, env, forms, i18n, theme, ui. Deliberately NOT config
(extends @react-native/typescript-config; hand-mirrors base strictness flags — a new base
flag must be copied here). Note: `config` appears in the Turbo `app-mobile` boundary
allowlist because Turbo traverses transitive workspace devDependencies — env (a direct dep)
declares config as a devDep. No mobile source file may import from config; dep-cruiser
enforces this and config has no runtime exports to import. Platform scope: native only (iOS + Android, bare React Native —
no Expo, no DOM). Belongs: screen composition and the native adapters the screens consume;
anything both platforms need belongs in a package instead (Law 11). Never: a local
component mirror (the RN half lives in @raylinea/ui as `.native.tsx`), db (mobile-no-db — uuid subpath included),
wire/form internals (same fences as web), expo/EAS/
AsyncStorage (owner rulings). Extension point: a new screen is a new src/screens/<screen>/
folder. Platform rules: §3.

### apps/api — NestJS BFF
Owns: API modules (one per contract router), the session guard and the typed route-access
map (common/auth — every route declares its access, deny by default), the Temporal seam
(common/temporal — the ONE place workflows are started, signalled, queried and scheduled, every
payload validated against its contract; the outbox's dispatcher; and the step host, which runs
the activities of the workflows whose data this app owns, beside their repositories, started by
`main.ts` alone so a test or a script never polls a queue), the ContractException
error envelope, global ts-rest response validation, the request-id seam (common/request-id.ts
— assign before CORS and body parsing, echo on every response, expose through CORS), the
log shape and its redaction (common/logging.ts — the ONE authoring; there is no shared
packages/config/logging.ts), the explicit body limit and its canonical 413, the tenancy
runtime precondition, and the TENANT_DB, REFERENCE_DB and ADMIN_DB pools in
common/db (fenced by admin-pool-fenced and reference-pool-fenced — db provides the factory,
this app builds the pools). Allowed deps: contracts, domain, db, env, i18n (its React-free `.` entry only — a
notification's words are rendered in the reader's language when it is written, `F6-08`), config.
Platform scope: backend only (Node). Belongs: the HTTP edge, its repositories, and `src/scripts/`
commands that drive a service. Never: ui/theme/data (frontend layers — held by the `app-api`
Turbo boundary tag); i18n's `./react` or `./rn` (dependency-cruiser `server-no-i18n-frontend-entries`); raw
process.env (env owns it); a periodic job — every api instance would run it, so it is a Temporal
Schedule whose workflow lives in apps/worker (the step host's reconnect timer is per process by
design, not a job). A public route (the customer link) declares `public` access: the token is the grant, and the
token never reaches a log line (a credential-bearing path joins `SECRET_IN_PATH`, common/logging.ts). A query fragment two modules
must share where one may not import the other lives in common/db
(`proposal-on-link.repository.ts`, the SQL mirror of a domain rule: the domain function changes
first). Extension point: one Nest module per contract router,
repositories fenced by db-access-in-repositories-only.

### apps/worker — Temporal workflows and activities
**STATUS: Temporal worker (ADR-0025).** BullMQ was removed in the Track 7 cutover and its
contract export deleted in Track 9; `no-bullmq` makes re-adding it a build failure. One area per
business area under `modules/`; `modules/platform/` is deliberately not a product module, and
`modules/outbox/` is the sweep that starts what the api's fast dispatch missed. `modules/documents/`
is the one renderer: a small document's HTML page in and its PDF back, or a web page printed and
its bytes PUT to a signed object-store address — a proposal's PDF never rides a payload
(`docs/engineering/07-integrations.md` §10).
Owns: the single Temporal connection and worker lifecycle (common/temporal — graceful drain on
SIGTERM), and one folder per business area under src/modules/<area>/ holding
`<area>.workflows.ts` (DETERMINISTIC — imports nothing from Node, Nest, db, HTTP or env),
`<area>.activities.types.ts` (the seam the workflow types against), `<area>.activities.ts`
(idempotent side effects) and `<area>.public.ts` — or no activity files at all, when the area's
steps run in apps/api beside their data (the outbox, the catalog and lead imports): the workflow then types
its steps against the activity interface in `@raylinea/contracts/workflows`, and its registration
carries no activities. The workflow BUNDLE is a build artifact, built from `src/worker.workflows.ts`,
which re-exports every area; the worker refuses to boot without it. Held by: workflows-are-deterministic ·
workflows-take-no-core-modules · temporal-client-fenced · no-bullmq. Allowed deps: contracts, domain,
db, env, config, adapters. Platform scope: backend only (Node, no HTTP surface). Belongs: work that must
outlive a request, and every periodic job — each one a Temporal Schedule, because Temporal
starts a schedule once for the whole cluster however many machines run. Never: HTTP handlers (api owns the edge); frontend layers (held by
the `app-worker` Turbo boundary tag — allows contracts/domain/db/env/config/adapters).
Extension point: one folder per business area under `src/modules/<area>/`, exporting a
`TemporalWorkerRegistration` that `worker.module.ts` composes — a new area is its own folder,
one line in `worker.module.ts` and one in `worker.workflows.ts`, with no framework edit. A module NEVER constructs its own
connection to the orchestrator (`temporal-client-fenced`); `common/` owns the single one and
must not import a module (`common-imports-no-modules`), which is why the host depends on the
registration INTERFACE and the root does the composing.

### infra — deployment and local-stack material (not a package)
Owns: `infra/temporal/` — the production-like local Temporal stack (compose, pinned digests,
development PKI, bootstrap and the probe scripts that prove identity, durability, rotation and
upgrades) — and `infra/temporal/deploy/` — the reviewed, UNDEPLOYED production candidate
(image, rendered config, runbooks, alerts). Allowed deps: none — it is NOT a
workspace package (`pnpm-workspace.yaml` covers apps/packages/tests only), so it is outside the
build graph, the lockfile and dep-cruiser. Platform scope: operator tooling. Belongs:
anything needed to RUN or DEPLOY a dependency that is not application code. Never: product
code, a workspace dependency, or a real credential — `pki/` is gitignored development material.
Extension point: one folder per deployed dependency.

### tests/invariants — the proof layer
Owns: executable invariants — the locked set `tests/invariants/src/run.ts` runs — run by pnpm turbo test; fail-closed under CI, loud-skip
locally without DATABASE_URL. Allowed deps: contracts, domain, db, env, config — importing both
the wire and the schema is the POINT: an invariant proves the seam between them. Platform
scope: backend only (a Node tsx runner). Belongs: a new invariant when a rule can be proven
mechanically against the live schema or contracts. Never: a unit test, or anything needing a
mock. Extension point: one file per invariant + a run.ts call.

### tests/e2e and `<package>/tests/` — frozen
The web specs, component tests and phone flows in `tests/e2e/`, and the unit tests in each
`<package>/tests/`, stay in the repo, but no check runs or type-checks them and no new one is
written (`CLAUDE.md` §3). `tests/e2e/web/qa-seed.setup.ts` still seeds the QA companies
(`tests/e2e/CLAUDE.md`).

## §3 Platform rules — React Native · Next.js · shared

### React Native (apps/mobile)
- UI composes from @raylinea/ui ONLY — its RN half is the `.native.tsx` file in each
  component folder (docs/engineering/17 §2). Interactive RN primitives (Text, Pressable, TextInput…)
  are lint-banned in screens; layout primitives (View, ScrollView) allowed.
- No web-only dependencies, no DOM APIs. No expo, no EAS, no AsyncStorage (owner rulings;
  apps/mobile/CLAUDE.md states them).
- Platform APIs (camera, storage, notifications, keychain) stay isolated in dedicated
  modules under apps/mobile/src/ (today: auth/ and push/; adapter packages land with their
  modules).
- Host lifecycle belongs to ONE root adapter, not to screens: src/react-query-host.tsx
  bridges AppState → React Query focus and NetInfo → its online state, refcounted so a
  Strict-Mode double mount installs one listener set and a remount leaks none. It is NOT
  offline support — there is no persistence and no queue.
- Navigation is React Navigation static config; navigation state derives from shared
  session/domain state, never duplicated into screens.
- Metro is the bundler: RN debug builds serve JS lazily — a screen "running" on a
  loading view proves nothing (QA lore, measured property of Metro).

### Next.js (apps/web)
- UI composes from @raylinea/ui ONLY (raw elements lint-banned across app/ and
  features/). app/ routes, a page in one session group ((door) (open) (inside)) whose layout gates it; features/ own capability; page.tsx never holds logic.
- Server/Client boundary: product screens are client components ("use client" at the
  screen/feature level, not sprinkled per-widget); server components are the default only
  for pure-render routes. DOM-only APIs (window, navigator) live in
  hooks under features/*/hooks/, never in shared packages, never at module top level
  (SSR executes it).
- No React Native imports of any kind. Web-specific optimization (SSR/RSC/caching)
  never leaks into shared packages.

### Shared (packages/*)
- Platform-agnostic: no DOM, no react-native, no Node-only APIs outside
  declared server entries (env/server, db, data's client is isomorphic-fetch). The
  @raylinea/db/uuid subpath imports node:crypto and is backend-only; the former frontend
  exemption is retired (web-no-db/mobile-no-db now cover the full db package).
- Business logic, policy numbers, protocol constants → domain. Flow view-model TYPES and
  policy shared by both platforms → domain, authored once BEFORE either screen consumes
  them (Law 11); the store or repository that fills them → data. Copy both platforms need
  → packages/i18n/src/copy. Visual values → tokens. Wire shapes → contracts. Form state →
  forms.
- Platform-specific implementations are injected via app-side modules (adapter packages
  land per-module; the fences for them already exist in dep-cruiser and turbo tags —
  deliberate pre-landing, per admin-pool-fenced's pattern).

## §4 Placement procedure — run BEFORE writing any new file

Walk top-down; first match wins. The plan records the answer for each new file.

1. Is it a wire shape (request/response/enum crossing HTTP)? → packages/contracts.
2. Is it stored schema? → packages/db via a migration, in the owning module's slice (Law 9).
3. Is it business logic, a policy number, a protocol constant, a permission rule, or a flow
   view-model both platforms read? → packages/domain (pure TS only). A capability or a
   visibility scope is ALWAYS domain — never an `if role === …` in a handler, which is the
   repo-wide sweep `T-M01-025`'s one deny-by-default guard exists to prevent.
4. Is it data access (fetch, cache, session store)? → packages/data (react only under
   src/react/ and src/server/; a new repository is registered in src/composition.ts, and
   nothing else may build a client or a transport).
5. Is it form state/validation wiring? → packages/forms.
6. Is it user-visible copy needed by both platforms? → packages/i18n/src/copy. Is it the
   SET of languages? → packages/domain/src/format/languages.ts, and nowhere else — a pack
   declares a label per language, and domain imports nothing. contracts derives the
   z.enum and re-exports, so i18n, the Lingui CLI and the apps still import from contracts.
7. Is it a visual value (color, spacing, type scale)? → packages/theme/src/tokens/, in light and
   dark — never a literal in a screen.
8. Is it a reusable visual component? → packages/ui/src/components/<Name>/ — the shared
   `<Name>.types.ts` plus `<Name>.tsx` (web) and `<Name>.native.tsx` (RN), one change
   (Law 7).
9. Is it screen composition/rendering for one platform? → that app's screens/features
   tree, composing the layers above. Screens hold rendering, not policy. A static file a web
   screen loads at run time (a 3D look's texture maps) → `apps/web/public/<feature>/`, which
   Next serves from the site's root.
10. Is it environment/config? → a schema in packages/env + .env.example. A raw process.env
    read anywhere else needs an entry in biome.json's `noProcessEnv` override (§2 env).
11. Is it the agent's own instruction or a check — a rule, a lint plugin, an invariant, a CI
    lane, a check on a tool call? → `.claude/hooks/`,
    `packages/config/biome/`, `tests/invariants/`, `.github/workflows/`. Closed sets. There is no `scripts/`: a new script or
    command follows CLAUDE.md §1.
12. None of the above fits → STOP. Name the mismatch to the owner before creating a new
    package or directory (CLAUDE.md §4 stop-and-ask).

**Branding a shared fact** (CLAUDE.md §8). The symbol stays unexported, so the owner's constructor
is the only door in, and `as <Brand>` outside the owner is the cast the Biome plugins
`brand-cast-domain` and `brand-cast-db` refuse:

```ts
declare const MONEY: unique symbol;                    // not exported
export type Money = number & { readonly [MONEY]: 'INR' };
export function money(minorUnits: number): Money { … } // the only door in
```
