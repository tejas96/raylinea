> **Fate:** what is still true moves into the package `CLAUDE.md` it binds as that module is built; the rest is deleted with this file.

# 03 — Tech Stack: Choices, Pins, Rejections

**Status:** MIXED. The version pins were checked against the manifests, but the rows do not mark
"installed" apart from "chosen": a library named here with no `package.json` entry is a decision
that has not landed, not a fact about the tree. Check the manifest before citing a row; a row
found wrong is corrected in place.

Every technology in Raylinea, one decision per layer. Each table row records the choice, the
version pin, why it won, and what lost. Where a user directive overrode a research
recommendation, the row says so — the directive wins, the research stays cited.

**Pin policy.** pnpm with `save-prefix=''` — exact versions in every `package.json`; the
lockfile is the single authority. Pins below are the July-2026-verified baselines; the
scaffold PR locks the exact patch; a later major bump is a plan-time decision, logged in
`docs/engineering/adr/` once taken.
`sherif` fails CI on cross-package version drift, so one version of everything, everywhere.

Binding context: BLUEPRINT.md final-review directives — NestJS backend; bare React Native (no Expo); billing IS in v1 (D38 superseded); no feature
flags; the 3D studio is the flagship and is never compromised.

---

## 1. Runtime

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Server runtime | **Node.js 22 LTS** (22.x, `.nvmrc` + `engines` enforced) | BLUEPRINT directive; the ecosystem-validated baseline for every native dependency we carry (Playwright, op-sqlite toolchain, OTel, BullMQ); maintenance LTS into 2027 | Bun (BullMQ/NestJS/OTel edge cases unproven for a next-month launch) · Deno (ecosystem gaps for Nest/Drizzle tooling) · Node 24 (newer LTS but 22 is the validated baseline across our toolchain; revisit at first post-launch runtime bump) |


## 2. Monorepo

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Package manager | **pnpm** 10.x workspaces | Strict node_modules, fast, standard | npm/yarn (weaker workspace hygiene) |
| Task runner | **Turborepo** 2.x (≥2.4 for Boundaries) | Truth lives in plain `package.json` + `turbo.json` — deterministic and legible for AI agents; free/self-hostable remote cache | Nx (project.json/executors/inferred graph = magic agents must reverse-engineer; Nx Cloud is credit-metered) · moon (~50k weekly downloads — too thin an ecosystem/training corpus) |
| Type graph | **TypeScript** 5.8.x, `tsc -p` per package — never `tsc -b`, which skips a package whose imports changed (ADR-0001); consumers resolve a workspace package through its built `dist/` (cross-package project references were removed — ADR-0001) | Hard type boundaries between `domain`/`contracts`/`db`/`ui`, held by the build graph rather than by references; `packages/ui` alone ships source and is transpiled by Next and Metro | Single bundler-mode graph (no enforced boundaries) · project references (ordering that Turbo already owns) |

Sources: [Turborepo Boundaries](https://turborepo.com/docs/reference/boundaries) · [TS monorepo 2026](https://hsb.horse/en/blog/typescript-monorepo-best-practice-2026/).

## 3. Lint, format, boundaries

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Lint + format | **Biome v2.5** (one binary, one `biome.json`) | 20–100× faster than ESLint+Prettier, import sorting built in, 500 stable rules, `noRestrictedImports` (used to ban `zod/v4` imports — see §4) | ESLint v9 + Prettier (flat-config + FlatCompat + two-tool coordination = non-determinism agents trip on) |
| Layer rules | **dependency-cruiser** ^16 (`.dependency-cruiser.cjs`) | Encodes the sacred rules as config-as-code: `domain` never imports `db`/`api`/`ui`; no cycles; no orphans. One CI command | eslint-plugin-boundaries, Nx enforce-module-boundaries, Sheriff (@softarc) — all drag the ESLint runtime back in |
| Version drift | **sherif** (QuiiBz) latest | Zero-config Rust binary; catches a dep bumped in one package but not others | syncpack (config burden). NB naming trap: **sherif** = version linter (ours); **Sheriff** = ESLint boundary tool (not ours) |
| Package encapsulation | **Turborepo Boundaries** | Flags imports outside package dirs and undeclared deps; tag rules for who-may-depend-on-whom | Covered above — no extra tool |

Together: Biome (style/correctness) + dependency-cruiser (semantic layers) + sherif (versions) + Boundaries (physical encapsulation), all without an ESLint runtime.

Sources: [Biome v2.5](https://biomejs.dev/blog/biome-v2-5/) · [sherif](https://github.com/QuiiBz/sherif/blob/main/README.md).

## 4. Backend framework & API contracts

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Framework | **NestJS** 11.x — `apps/api` (modular monolith) and `apps/worker` (standalone app) | **User directive** (BLUEPRINT final review). Modular-monolith module layout maps 1:1 to product domains; mature guards/pipes/interceptors carry authz, validation, rate limiting | Hono (research's original pick — overridden by directive) · Fastify-bare (no module system for a 13-module monolith) · Next.js-only API (RN cannot call server actions; webhooks/public links/workers need a real HTTP surface) |
| Contract layer | **ts-rest** — `@ts-rest/core` + `@ts-rest/nest` + `@ts-rest/open-api` **3.52.1** | The one Nest-native contract-first option giving BOTH end-to-end typed clients (Next.js + bare RN, no codegen drift) AND an emitted OpenAPI document (customer links, webhooks, future public API). CommonJS-friendly — no ESM migration tax. **Version reality (checked 2026-08-25): `@ts-rest/open-api` 3.52.1 emits `"openapi": "3.0.2"`, not 3.1** — the 3.1 figure in earlier docs was never true of the artifact. 3.0.2 costs us nothing today (no route uses a 3.1-only construct); a consumer needing 3.1 is a generator change with its own decision, not a silent bump | **@orpc/nest** (official but beta: ESM-only, Fastify path-param bugs, no one-command client emit; re-check in 6 months) · tRPC v11 (cannot emit OpenAPI) · nestjs-zod+openapi-ts alone (generated clients drift from source) |
| Validation | **Zod pinned 3.25.x** (v3 API only) + **nestjs-zod 3.x** for DTO pipes | ts-rest Zod-4 support is `3.53.0-rc.1` — still RC. We pin Zod 3 until 3.53 is stable; Biome `noRestrictedImports` bans `zod/v4` subpath imports so nobody drifts early | Zod 4 now (contract layer would sit on an RC) · class-validator (decorator duplication of the contract schemas) |
| Client binding | **@raylinea/data** wrapping `@ts-rest/core` + TanStack Query (ADR-0023) — `@ts-rest/react-query` is not installed | One typed client from the same contract on both surfaces, behind one package | Hand-rolled fetch wrappers (untyped drift); per-app clients (the ADR-0023 deletion) |
| Realtime | **SSE** (Nest-native) for notifications + design-staleness push | HTTP-native, auto-reconnect, no sticky sessions, passes a reverse proxy cleanly | WebSockets (only if collaborative editing lands — not v1) |

Ruling: the contract package (`packages/contracts`) is edited BEFORE any endpoint or client —
the contract diff is the API review surface (see CLAUDE.md hard rules).

Sources: [ts-rest Nest](https://ts-rest.com/server/nest) · [ts-rest changelog](https://ts-rest.com/changelog) · [nestjs-zod](https://github.com/BenLorantfy/nestjs-zod).

## 5. ORM

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| ORM | **Drizzle ORM** 0.44.x + drizzle-kit 0.31.x (lock exact at scaffold) | SQL-first: Postgres RLS (`SET LOCAL app.tenant_id`) is natural, the emitted SQL is inspectable by agents, and `drizzle-zod` bridges tables straight into the Zod contract schemas — one schema powering DB, validation, types, OpenAPI | Prisma 7 (much improved — rust-free, 3× faster — but RLS is still a session-variable bolt-on and migrations are a black box; explicit multi-tenant SQL wins) · Kysely (query builder only; no schema/migration story to match) |

Migrations are append-only (`packages/db`); never edit an applied migration.

Sources: [drizzle-zod](https://orm.drizzle.team/docs/zod) · [Drizzle RLS multitenancy](https://ecosire.com/blog/drizzle-orm-postgres-rls-multitenancy).

## 6. Database

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Database | **PostgreSQL 16** | Plain Postgres = zero lock-in; RLS carries tenancy | Neon (cold starts) |

Where it runs, its backups and restore drills are the hosting task's. Hosting runbooks come
with the Oracle hosting task (`docs/tasks/deferred.md` D50).

## 7. Queue & background jobs

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Orchestration | **Temporal 1.30.6 + TypeScript SDK 1.22.0** (ADR-0025, pinned by digest — `infra/temporal/README.md` §1) | Multi-step business processes that outlive a request (proposal→link→OTP→acceptance→tranches; survey→design→sign-off), day-scale durable timers, and exactly-once effects on money. A queue gives at-least-once delivery of one unit of work; everything above it would be hand-rolled per module | BullMQ (the superseded scaffold — see the row below) · Graphile Worker / pg-boss (good for the cron sweeps, same gap on multi-step) · Temporal Cloud (per-action pricing + an account decision; revisit when volume makes the operational cost real) |
| Queue — **REMOVED 2026-08-26 (Track 7 cutover)** | ~~BullMQ 5.x + @nestjs/bullmq 11.x~~ | NestJS-idiomatic processors in `apps/worker`; repeatable jobs cover all cron sweeps (proposal-unopened-3d, task-overdue-2d, snooze wake-ups, dormant sweep) | Graphile Worker (research's pre-NestJS pick — Postgres-native, but @nestjs/bullmq integration integration won after the NestJS override) · pg-boss (same reasoning) |
| Redis — **kept**, no longer for queues | **Redis**, on the private network | Rate limiting and SSE fan-out for `apps/api` | — |
| Config (binding) | TCP/RESP endpoint (not REST) · **eviction OFF** (`noeviction`) | An evicted rate-limit key turns into an allow — never enable eviction | — |
| Heavy CPU | **worker_threads** inside `apps/worker` | Shading sims at scale and Playwright PDF renders are compute-bound, not queue-bound; scale the worker group independently | Serverless/lambda-style burst (cold Chromium) |

**Reading the two rows above.** Orchestration moved to Temporal (ADR-0025) after a
production-like spike, and the cutover landed 2026-08-26: `bullmq` and `@nestjs/bullmq` are
uninstalled, `apps/worker` runs a Temporal worker, and `no-bullmq` in `.dependency-cruiser.cjs`
makes re-adding either a build failure. **Redis stays** — `docs/engineering/08` §7 needs it for
rate limiting and SSE — but the WORKER no longer reads `REDIS_URL`; those are API concerns.
No BullMQ residue remains: `@raylinea/contracts/jobs` was deleted in the Track 9 sweep (2026-08-26).

Sources: [Temporal self-hosted](https://docs.temporal.io/self-hosted-guide) · the measured spike at `infra/temporal/README.md`.

## 8. Object storage

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Storage | **Any S3 API** behind the `ObjectStore` port — the vendor is settings, never code. Buckets: survey photos, proposal PDFs, DEM tiles, DB backups | SigV4, presigned URLs and multipart serve the presigned uploads and backup targets | — |

Compliance ruling: RBI payment-data localisation is satisfied because Razorpay (an Indian,
RBI-licensed PA) holds payment instruments — we never do. Which vendor and region production
uses is the hosting task's (`docs/tasks/deferred.md` D50).

Sources: [DPDP Rule 15](https://www.dpdpa.com/dpdprules/rule15.html).

## 10. Auth

**Auth is our own code** (`T-M01-025`): sessions are rows, `jose` signs the ten-minute token,
no identity library. The constraints that bound the choice:

| Constraint | Why |
|---|---|
| Phone PII stays on the primary Indian database | DPDP — a provider that stores phone numbers abroad is disqualified |
| Sessions are server-side rows | deactivating a user must kill every device immediately |
| Customer links never touch it | separate stateless HMAC-signed tokens (scope + expiry); the customer never logs in (product law) |

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| OTP delivery | **MSG91** (SMS primary ~₹0.15/OTP; WhatsApp-OTP fallback ~₹0.115, same vendor) | Direct Airtel/Jio/VI/BSNL binds, 99%+ delivery <5 s, built-in DLT/TRAI handling; WhatsApp channel sits outside DLT scope for retries | Twilio Verify (~3× cost, self-managed DLT, 92–95% India delivery, data leaves India) · AWS SNS (no-AWS directive + weak OTP tooling) · Exotel OTP (pricier, thinner API than MSG91 — Exotel stays voice-only) |

**Critical path: DLT registration (principal entity + headers + templates) takes 1–2 weeks —
file it in week 1 or OTP SMS is blocked at launch.**

## 11. Web & mobile clients

### Web

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Framework | **Next.js 15.x** (App Router) — `apps/web`, pure frontend/BFF, **no domain logic** | Route handlers only for cookie/session BFF glue; everything domain-shaped calls `apps/api` through the ts-rest client | Remix/TanStack Start (no advantage worth retraining the corpus) · SPA-only Vite (lose streaming/SSR for the customer link, which must open fast on a stranger's phone) |
| Styling | **Tailwind v4** (4.x), full `@import "tailwindcss"` — fresh repo, no legacy cascade layer | Utilities read from `packages/theme` CSS variables via `@theme` **Light-only v1** (owner ruling 2026-07-24) — no dark variants shipped; semantic aliases keep a dark value-set droppable later | CSS-in-JS (runtime cost, token bypass risk) |
| Design tokens | **`packages/theme`** — generated by its own `build.ts` from the live design system; emits `tokens.css` (web), the RN theme object, and `tokens.json` (tooling) | The design system IS the spec. **Never hand-transcribe a value** — re-transcription provably drifts | Hand-authored DTCG JSON (drifts) |
| Fonts | **Geist + Geist Mono** — the two variable woff2 (weight 100–900) bundled in `packages/theme/assets` — plus **Noto Sans Devanagari** for HI/MR | Geist is the DS default sans; Geist Mono carries IDs/kWh/₹/coordinates (564 mono uses across mockups). Geist has no Devanagari glyphs, so the chain is **Geist → Noto Sans Devanagari** (web `next/font`; RN explicit run-splitting) | Inter (unloaded stack fallback only — shipping it means a "declared, never shipped" font bug in reverse) · OS Devanagari fallback (Kohinoor/Nirmala — unacceptable for pixel-perfect commercial documents) |
| Components | **`packages/ui` — one package, both platforms.** `<Name>.types.ts` is the shared prop contract; `<Name>.tsx` is web (plain CSS + token `var()`), `<Name>.native.tsx` is React Native (`StyleSheet`). No Radix and no CSS-in-JS; Tailwind is layout only. ADR-0026, `docs/engineering/17` §3. |
| Icons | **Lucide** — `lucide-react` 1.60.0 on the web, `lucide-react-native` 1.60.0 on the phone, imported only by `packages/ui`'s `AppShell/ShellGlyph.lucide` halves; outlined, Lucide's **2 stroke** at every size, round caps/joins; sizes 12 · 14 · 16 · 18 (the sidebar row, `nav`) · 20 · 24 · 32 (OneOhm web); the item in view changes ink, never fills | Owner ruling (OneOhm web alignment); one family on both platforms, every icon a named entry of `SHELL_GLYPHS` (`AppShell/ShellGlyph.icons.ts`) drawn by name with `ShellGlyph`, the two Lucide lacks drawn there in its style; icons in cards/rows sit in the circular 6%-tint container (40px expressive / 32px functional) | another icon package, or Lucide imported outside the icon module · icon fonts / emoji / unicode-as-icon (banned by the DS) |

### Mobile (bare React Native — NO Expo, iOS + Android from day one)

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Framework | **bare React Native**, latest stable 0.8x at scaffold (New Architecture default since 0.76) | **User directive** (no Expo). Field-first app: My Day, leads, quick-add, offline surveys, visits, notifications; the studio opens as an authenticated WebView at full parity (D2: responsive web at 375px) — native canvas editing is NOT rebuilt | Expo (excluded by directive) · Flutter/native (splits the TS domain) |
| Local DB | **@op-engineering/op-sqlite** ≥17 (New-Arch line) | Local SQLite for the mobile app; Fabric/TurboModule support on iOS+Android | react-native-quick-sqlite (superseded by op-sqlite) |
| Metro config (binding) | Lingui `@lingui/metro-transformer` with `po`/`pot` in `sourceExts`; async-iterator polyfills as needed | All three are verified bare-RN requirements — skipping any one produces runtime breakage, not build errors | — |
| Push client | **Notifee (@notifee/react-native 9.x) + react-native-firebase** (`@react-native-firebase/app` + `messaging`, current major) | FCM/APNs direct (§18); Notifee owns rich local display/channels; Crashlytics rides the same Firebase dependency | Expo Push (research's original pick — requires Expo, excluded by directive) · OneSignal (third-party data path + cost) |
| Secrets | **react-native-keychain** 10.x | Secure enclave/Keystore-backed | AsyncStorage (plaintext) |
| Ship | TestFlight + Play internal → stores; store-review lead time on the roadmap critical path; public store listing may trail the review clock — TestFlight/Play-internal distribution is the Day-20 reality (lockstep directive — mobile is never a follow-up) | — | — |

### Motion (`F7-51`)

A library here is added with `pnpm add`, pinned then, by the first task whose approved plan needs it —
never ahead of that task.

| Job | Choice | Why | Rejected (reason) |
|---|---|---|---|
| Web UI motion | **CSS transitions and keyframes on the motion tokens** first; **Motion** (`motion`, motion.dev) only for what CSS cannot do — a shared-element or layout move, a gesture-driven spring | CSS `transform`/`opacity` runs on the compositor and costs no bundle; Motion is the smallest React library that does layout moves well | GSAP (a second animation model beside CSS) · Lottie as UI motion (a second vector format beside the drawn glyphs; a moment that matters plays once through `LottieMoment`) |
| Phone UI motion | **`Animated` with `useNativeDriver: true`** for fades and moves; **react-native-reanimated** 4.x (with react-native-worklets, New Architecture only) when a motion follows a gesture or a layout change | Both run every frame on the UI thread, so a busy JS thread never drops one; Reanimated adds what `Animated` cannot — gesture-driven and layout motion | JS-driven `Animated` (drops frames under load) · Moti (a wrapper over Reanimated, one more layer) |
| Phone keyboard | **react-native-keyboard-controller** 1.22.x, behind `packages/ui`'s `KeyboardFrame` | One measure of the keyboard on iOS and on Android edge to edge: the focused field, its line and an act bar stay above it, which hand-written `KeyboardAvoidingView` and listener code got wrong on one phone or the other again and again | React Native's `KeyboardAvoidingView` with per-surface listeners (behaves differently per platform; Android stops resizing the window edge to edge) |
| Shaders, web | **One WebGL2 fragment shader on one `<canvas>`** | A full-screen quad needs no engine | three.js outside the studio (an engine shipped for one quad) |
| Shaders, phone | **@shopify/react-native-skia** (`RuntimeEffect`) | The one GPU shader path in React Native | Its native code adds several MB to the app, so the plan that adds it states the size it adds |
| Rendered video | **Remotion** — only for a video FILE the product plays (an explainer), rendered ahead of time | It renders React to a video file | Live UI (it is not a runtime animation library and has no React Native renderer) · its company licence is paid above a small team, so first use waits for the owner (`CLAUDE.md` §4) |

## 12. 3D studio (the flagship — nothing is compromised against it)

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Engine | **three.js** 0.18x (≥r171) + **@react-three/fiber 9.x** + drei 10.x | React-19-compatible stack; `packages/domain` imports three only as math | Babylon (smaller React ecosystem) · custom WebGL (no) |
| Renderer | **WebGPURenderer** with automatic WebGL2 fallback | WebGPU is baseline across Chrome/Edge/Firefox/Safari in 2026 (~95% coverage); near one-line swap; 2–10× on complex scenes; TSL compute shaders power the GPU shadow-map shading path (288 sun-sample depth maps) — primary shading for the 1 kW→100 MW range | Staying on WebGLRenderer (leaves compute shading + 2–10× on the table for zero benefit given auto-fallback) |
| CPU fallback / near-field | **three-mesh-bvh** 0.9.x (lock at scaffold) | Order-of-magnitude raycast gains for the CPU/worker shading fallback and precise rooftop obstruction raycasts; caveat honoured: centre geometry to dodge float-precision loss at km scale | Scaling per-panel CPU raycast alone (wrong abstraction above ~10k modules — editable unit is block/table/zone, panels are derived instances) |
| Projection | **proj4** 2.x — per-site UTM/ENU origin | A single equirectangular origin breaks at scale; per-site origins are the float-precision fix | Keeping one global origin (known scale cliff) |
| Server sims | Same pure-TS kernels in Node worker_threads (`apps/worker`) | One codebase browser Worker pool ↔ server jobs | Headless-gl three.js on Node (fragile, unmaintained) · Rust/WASM kernel (violates TS-domain rule) |

Sources: [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) · [WebGPU baseline 2026](https://vr.org/articles/webgpu-baseline-2026-three-js-webxr-default) · [GPU solar shading, Appl. Sci. 2020](https://doi.org/10.3390/app10155361).

## 13. i18n

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| i18n | **Lingui v5** (5.x: `@lingui/core`, `@lingui/react`, `@lingui/metro-transformer`) — one catalog (EN/HI/MR) in `packages/i18n` for Next.js App Router AND bare RN | The only compile-based option covering both surfaces from one catalog; ICU MessageFormat native; verified on bare RN ≥0.73 without Expo; per-user runtime language switch | Paraglide (best type-safety, but no first-class RN support — dealbreaker) · i18next (runtime-heavy; declaration-merging boilerplate agents get wrong) · FormatJS/react-intl (heavier, weaker RN DX) |

Product law travels with the tokens, not the library: ₹ uses Indian grouping (lakh/crore) in
every locale; kW/kWh/kWp are never translated; **Geist → Noto Sans Devanagari** chain (Geist
has no Devanagari glyphs) with explicit RN run-splitting — never OS fallback. Intl polyfills
(`@formatjs/intl-locale`, `@formatjs/intl-pluralrules`) on RN.

Sources: [Lingui RN tutorial](https://lingui.dev/tutorials/react-native).

## 14. Voice agent

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Telephony | **Exotel** behind the capability-negotiated port family of **ADR-0019** (not a direct integration): Exophones, DLT/TRAI ops, **AgentStream bidirectional WS** (<20 ms media), IVR applets. **Corrected by spike S5:** BYO = **inbound forwarding to the platform ExoPhone only — outbound CLI is NOT portable**; **DTMF-send is a declared capability Exotel AgentStream does NOT provide** (IVR traversal degrades honestly until a capable adapter exists); the **1600-series is closed to non-BFSI**, so promotional outbound uses the **140-series RTM** route | Strongest India carrier compliance (UL-VNO licensed); audio/PII stays in India; AgentStream is the seam that keeps STT/LLM/TTS swappable. Per-tenant numbers: platform Exophone is the default and the only outbound origin | Twilio (2–3× cost, thinnest India DLT) · Plivo (less India-native compliance tooling) · Knowlarity/Ozonetel (weaker dev/streaming APIs) |
| Speech + LLM | **Sarvam AI**: Saarika STT / Bulbul TTS / Sarvam LLM | Lowest WER in 13/15 Indian languages (ahead of Gemini 3 Pro); Bulbul beats ElevenLabs on Hindi prosody; sovereign India compute — DPDP-clean; covers HI/MR/GU/TA/TE/EN | Google Chirp/Gemini (close #2, US residency) · ElevenLabs (loses on Hindi, US) · AI4Bharat open models (kept as self-host cost floor, not v1 SLA) |
| Orchestrator | Thin **NestJS voice service** (not yet built) `CallSession`: turn-taking, barge-in, AI-disclosure ≤30 s, escalate-to-human, outcome classification. **DTMF IVR traversal is a DECLARED CAPABILITY, not a built feature** — the interface exists in the ADR-0019 port family, no current adapter provides it (S5), and the call degrades honestly when it is absent | Owning the thin glue keeps every vendor swappable; every call ledgered per tenant with cost breakdown (≈₹2.5–4/min outbound all-in) | Vapi/Retell/Bland (US audio transit fails DPDP; ₹3+/min + fees) · Sarvam Samvaad (managed runtime weakens the swap boundary) · Pipecat (Python breaks TS-everywhere) |
| Plan B | **Bolna** (~₹6/min India-native all-in-one) behind the SAME ports | Documented single-vendor shortcut if orchestration slips; config swap, not rewrite | LiveKit self-host = v2 at volume, the reference target the ports are designed for |

**`ComplianceGate` is ours and non-swappable**: daily DND scrub, consent, 9am–9pm window +
holiday calendar, **140-series RTM routing for promotional outbound** (the 1600-series is
closed to non-BFSI — S5), keypress opt-out ≤24 h, 90-day recording retention.
Penalty (₹25,000/upheld complaint) lands on the tenant — so we gate it in our code.

Sources: [Exotel AgentStream](https://docs.exotel.com/exotel-agentstream/bidirectional-streaming) · [Sarvam pricing](https://www.sarvam.ai/api-pricing) · [Indic ASR benchmarks](https://huggingface.co/datasets/ai4bharat/SpeechArenaBench).

## 15. Billing (IN v1 — D38 superseded by product owner, 2026-07-24)

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Subscriptions | **Razorpay Subscriptions** (razorpay Node SDK 2.x): UPI AutoPay primary (₹15k/debit cap fits tier prices), card e-mandate fallback; **native trial support** → trial-only, no free tier; Razorpay handles pre-debit notifications | One India-licensed PA (PA-Online + Cross-Border + Physical) covering mandates, trials and invoices; cheapest recurring rail (UPI AutoPay ~0.5%+GST vs cards ~2%+0.99%+GST) | Stripe (still not a general domestic India acquirer in 2026) · Chargebee ($7,188/yr Performance tier, sits on top of Razorpay anyway) · Zoho Billing (weak usage-based billing) |
| Invoicing | **Razorpay Invoices** — GST-compliant invoice per cycle (our GSTIN/SAC); we are supplier of record; e-invoicing IRN validation is ours; Razorpay's 18% GST on fees tracked separately | Native pairing with Subscriptions; no second billing system | Separate invoicing SaaS (second source of truth) |
| Webhooks (binding) | HMAC verify → dedupe on `x-razorpay-event-id` → fast-2xx → queue; `subscription.charged` grants entitlement; API-polling reconciliation backstop | Razorpay delivery is at-least-once with reordering — these patterns are mandatory, not optional | Trusting webhook ordering (guaranteed incident) |
| Entitlements | **In-house on Postgres**: `plans`, `subscriptions`, `subscription_events`, `entitlements`, append-only `usage_events` (voice minutes, OTP, storage) with period rollups; soft-block UX; **read + export always work regardless of billing state** | A few days' work, one source of truth, maps cleanly to webhooks; the ONLY runtime gating in the product (no feature flags) | Chargebee/Zoho as entitlement layer (verified rejection for a next-month launch) |
| Tenant collections | **No gateway** (owner ruling 2026-11-11): an exact-amount `upi://pay` request to the EPC's own UPI ID, or a bank transfer to its own account, recorded by hand — funds flow customer → EPC's own account; platform never touches money → no RBI PA licence | No gateway sign-up, KYC wait or fee for any EPC | BYO-Razorpay payment links per tenant; Razorpay Route (master merchant with KYC burden) |

Sources: [Razorpay subscriptions webhooks](https://razorpay.com/docs/webhooks/subscriptions/) · [UPI AutoPay guide](https://razorpay.com/blog/master-recurring-payments-upi-autopay-guide/).

## 16. PDF rendering

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| PDF | **Playwright 1.x headless Chromium** in `apps/worker` (`DocumentRenderPort`); Noto Sans Devanagari bundled in the worker image (`fonts-noto`); 300–500 MB RAM budget/instance, pooled processes; a proposal prints the web's own print page, its fonts served by the web (`07-integrations.md` §10) | Chromium's HarfBuzz is the only path that shapes Devanagari correctly — proposals in Hindi/Marathi are commercial documents, broken conjuncts are not acceptable; HTML/CSS templates reuse web skills | react-pdf (fontkit does not fully shape Devanagari — long-standing broken conjuncts/matras, issues #454/#856 — disqualified) · Typst (genuine Indic shaping, far lighter — documented swap behind the port if Chromium RAM bites, but a new template language for agents now) |

Sources: [react-pdf #454](https://github.com/diegomura/react-pdf/issues/454) · [State of Text Rendering](https://behdad.org/text2024/).

## 17. Push notifications

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Push | **FCM + APNs direct** via `PushPort` in `apps/api`; client = Notifee + react-native-firebase (§11) | Bare-RN directive removes the Expo Push wrapper; direct FCM/APNs gives delivery receipts and data-only messages with zero third-party data path | Expo Push (research's pick pre-directive — Expo-only) · OneSignal/Courier (extra vendor, extra data path, no need) |


## 18. Observability

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| Logging | **pino 9.x** via nestjs-pino (api/worker/voice) — structured JSON, redaction paths for phone numbers/tokens | Fastest Node structured logger; Nest-idiomatic; redaction is DPDP hygiene (no PII in logs) | winston (slower, unstructured drift) |
| Traces/metrics | **OpenTelemetry** (`@opentelemetry/sdk-node` + auto-instrumentations, OTLP export) | Vendor-neutral pipes; instruments Nest/HTTP/Drizzle-pg/BullMQ out of the box | Vendor SDKs (lock-in for nothing) |
| Backend | **Grafana Cloud** (decisive pick — not self-host): OTLP-native endpoint; alert rules carry the MANDATORY DB alerts (disk/replication lag/OOM) | Launch is next month with zero ops headcount — running a self-hosted LGTM stack is exactly the "unnecessary complexity" the directives forbid; generous free tier, pay as telemetry grows. Telemetry is not customer PII (redaction enforced), so US/EU-region Grafana is DPDP-fine | Self-hosted LGTM (ops burden now, revisit at scale) · Datadog (cost curve) · Sentry-only (no metrics/alerting story) |
| Mobile crashes | **Firebase Crashlytics** (rides the react-native-firebase dependency already in the app) | Zero new vendors for RN crash triage | Sentry RN (fine tool, second vendor for the same job) |

## 19. CI/CD

| Component | Choice & pin | Why | Rejected (reason) |
|---|---|---|---|
| CI | **GitHub Actions**: `quality` lane on ubuntu-24.04 — `pnpm lint` (Biome + dependency-cruiser + sherif) → `typecheck` → `test` (domain tests + locked invariants only) → `build`, with Turborepo remote cache | Repo lives on GitHub; Turborepo cache is free/self-hostable (no Nx Cloud credit metering); one YAML surface agents can read and edit | CircleCI/Buildkite (second vendor, no gain) · self-hosted runners (a cost optimisation for later, not launch) |
| Deploy | One deploy per service (api, worker, web) from main — no feature flags, so trunk stays releasable by discipline: small complete slices only | Matches the no-flags directive; incomplete work simply doesn't merge | Preview-env sprawl (not needed at this team size) |

**Deployment images** — one service per process: each app builds its own Dockerfile — `node:22-slim` base,
`pnpm deploy` pruning for a minimal per-app `node_modules`; the worker image additionally
installs Chromium + Noto Sans Devanagari fonts (Playwright PDF rendering with correct
Devanagari shaping).
(no build).
| Android lane | ubuntu-24.04 + JDK 17 + Gradle → Play internal track | Standard bare-RN pipeline | Bitrise (second CI for one lane) |
| **iOS lane** | **macos-15 runner + Xcode 16.x**: pod install → `xcodebuild archive` → fastlane pilot → TestFlight | Bare RN (no Expo) means we own signing and archives — **EAS Build is unavailable by directive**, so the macOS lane is mandatory, not optional; macOS runner minutes are the priced-in cost of the no-Expo choice | EAS Build (Expo — excluded) · Xcode Cloud (splits CI across two systems) |


---

## Week-1 verification spikes (run before the stack is considered locked)

1. **ts-rest 3.53 / Zod-4 status check** — if 3.53 has left RC, decide the Zod-4 migration
   window; until then the Zod 3.25.x pin stands.
2. ~~**Exotel BYO-number porting mechanics + AgentStream DTMF**~~ — **RESOLVED**; binding form
   is ADR-0019. Findings: BYO is inbound forwarding to the platform ExoPhone only (outbound
   CLI is not portable), AgentStream does not provide DTMF-send, and the 1600-series is closed
   to non-BFSI. Nothing left to verify.

Plus the standing critical-path item: **file DLT registration (entity + headers + templates)
in week 1** — 1–2 weeks approval lead time gates OTP SMS and voice-agent launch.
