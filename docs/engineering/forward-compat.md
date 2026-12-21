> **Fate:** each row moves into its module's first-migration task when that task is split to PR size; then this file is deleted.

# Forward-compatibility register

> **Mandatory reading before any module's first migration or contract.** Each row states what
> a module must build in NOW so that a later module is not forced into a refactor.
>
> This is the anti-collision device that makes **Law 9** safe: a module may author only its
> own tables precisely because this register tells it which future needs its first migration
> must already satisfy. Without it, module-by-module growth becomes short-sighted rather than
> incremental.
>
> Re-read the relevant row before a module's first migration.

Each row below is satisfied by its owning module's FIRST migration. Migration 0001 is the
market pack (`T-FCORE-016`); the identity/platform spine follows it, because `tenant` carries the
market foreign key and the pack carries none out.

| Module | Build in NOW |
|---|---|
| voice/telephony | ADR-0019 seams honoured by earlier tracks: users carry presence-compatible identity (user_presence keys on users), notifications enum already includes agent_escalation, call_handoffs summaries deep-link into the Track A timeline; Track C's first migration owns ring_groups/routing_policies/call_handoffs/user_presence + call_queue callback fields + `transferred` outcome. |
| billing | `usage_event`'s full meter enum (`LEDGER_METERS`, V2 meters included) from day 1; entitlement guard is a decorator; proposal/project caps read COUNT over cycle window; read+export exemption in the guard. |
| crm/leads | consent/dnd/do_not_call/preferred_language on customers from day 1 (ComplianceGate reads them); `lead_source` is a closed enum (`quick_add`, `import`, `referral` in V1) that grows by `ADD VALUE` — `inbound_call` next — so every reader reads a new value; snooze/dormant timestamps; multi-contact; merge-ready (survivor re-pointing touches no money tables). |
| survey | Versioned-append writes; a submission applied twice never produces a second record; photos = `file` rows with object-store keys (provider + external_id). |
| design | designs table lands with Track B's survey/design migration (Day 6–7); segments[] + projection persisted; fingerprints + structuralVerification columns; rules injected. Lead detail shows "Create design" disabled until Track D lands (day ~16), then enables — the flow slot exists from Day 6. |
| proposal/tranches | ONE tranches table = project collection schedule; Path A columns from Day 6; versions immutable; server numbers. |
| customer_links | Full A–F lifecycle + label + contact_id + otp_required from Day 7 (named links now in scope, used at launch). |
| marketing | Per-contact, per-channel consent ledger + suppression list from the first migration (`M03-34`) — never a single consent flag on `customers`. The marketing channel set is `text` validated against the market pack, never a closed enum, and never provider-named (`whatsapp` is a provider, not a channel); the CRM's `lead_source` is not this set (crm/leads row). Send runs, audiences and templates are tenant data, not code. |
| field workforce | Check-in/out, visits, attendance and geofence events are online-first — there is no queue and no device grace. Location rows carry `tenant_id` and a server-assigned timestamp; a day mark reads as recorded only once the server has it. Tracked-seat counting is a metered fact from day one. |
| hr-lite | Employee records are tenant-scoped and deactivate-never-delete, matching the users rule. Leave and attendance reference the same `employee` row, never a duplicated person. Employee documents use the one `files` table. |
| notifications | Full type enum seeded Day 3 incl. agent_escalation, design_returned. |
| mobile | ALL data access behind repository interfaces, both platforms. **Satisfied since 2026-08-01**: the interfaces live in `@raylinea/data` (ADR-0023), so swapping the data layer is one change, not one per platform. |
| domain subset | Pure TS + injected contexts from the first module; kernels dual-runtime (browser Worker + node worker_thread). |
| audit/jobs | audit_log from first mutation; orchestration names namespaced. Since ADR-0025 those are TEMPORAL names — task queue `raylinea-<area>`, workflow id `<area>-<stable-domain-id>` — and they are chosen ONCE: a workflow id is the dedupe key the outbox retries against, and a task queue is a scaling boundary. Renaming either after the first durable history is a migration, not a rename. |
| orchestration handoff | **A product mutation NEVER dual-writes to Temporal.** The event is written in the SAME transaction as the product change, and a dispatcher starts the workflow with an id derived from the event id — so a crashed dispatcher retries into the same workflow instead of a second one. The outbox table is therefore part of the FIRST migration that has anything to hand off, not a later addition (ADR-0025, `infra/temporal/README.md` §5). Activities stay idempotent regardless: Temporal retries them. |
| HTTP edge (`apps/api` + `packages/data`) | **Satisfied 2026-08-25.** Response validation is global, so a handler that violates its own contract is a 500 rather than a lie on the wire; every response carries a bounded `x-request-id`; `details[]` is field-addressable from the first validating endpoint; the body limit and its 413 are explicit. A module adding a route inherits all of it and adds nothing — but a route-specific error code still needs `ContractException` with that literal. |
| webhooks (Razorpay · Exotel · MSG91) | A signed webhook needs the RAW body to verify its HMAC, which the parsed-body edge destroys. Its slice adds a raw-body branch scoped to those routes ONLY (never a global `bodyParser: false`, which strips the parsed body from every other route), and those routes are exempt from browser CSRF while keeping their own signature + event-id dedupe controls, and a timestamp window only where the provider signs a timestamp — a gateway that re-sends for a day would have collected money dropped by one (docs/engineering/08 T3). The billing gateway's is `billingContract.gatewayEvents` (T-M12-007). |
| SSE / streaming | The current edge assumes one JSON response per request: response validation, the envelope filter and the client's `validateResponse` all operate on a complete body. A streaming route is a DIFFERENT contract shape, not a variant of an existing one — it declares its own, opts out of response validation explicitly, and carries its own heartbeat/timeout rules. The data-layer transport's 10 s default timeout would kill a stream; a streaming repository must set its own. |
| customer links (public, unauthenticated) | These routes are reached by people with no session, so they are excluded from the deny-by-default `SessionGuard` the same way health is, and they carry their own named controls (link token + optional OTP, `M07`). They must NOT be reachable through `@raylinea/data/server`'s header allowlist by accident: a customer-link render forwards no `cookie` and no `authorization`, because there is no tenant user in that request. |

## Market & money — binding on EVERY module's first migration (2026-08-02)

The backend is global-capable with India the only launch market
(global-backend ruling, 2026-08-02). Unlike the per-module rows
above, this block applies to every module. Each first migration and contract must satisfy:

- **Money**: columns are `numeric(14,3)` named `*_amount` — never `*_inr`/`*_paise`; the
  money-bearing document root stamps `currency_code` at creation; sums reconcile to the
  currency's minor unit. Wire money is `amountSchema` + a document-level `currency_code`.
- **Tax**: fields are scheme-generic (`tax_pct`, `taxes[]`/`tax_breakdown`,
  `tax_registrations`) — never GST-named columns; statutory extras (IRN/SAC) live in
  scheme-tagged JSONB (`e_invoicing`).
- **Market vocabularies**: paperwork sets (document checklists, payment modes, mandate
  types) are `text` + Zod validated against the tenant market's pack — never closed pg
  enums. Canonical state machines stay pg enums with market-neutral value names; labels
  come from the pack.
- **Providers**: gateway/vendor refs are `provider` + `external_id` column pairs — never
  provider-named columns.
- **Scheduling**: user-facing repeatable jobs are tenant-timezone-aware, never fixed IST
  (platform-internal sweeps may stay fixed-clock).
- **New market onboarding** requires a privacy/residency determination for that
  jurisdiction BEFORE tenants are created there (docs/engineering/08 §9 is the IN determination), and
  selling subscriptions there needs a supplier-of-record decision (owner-blocked).
