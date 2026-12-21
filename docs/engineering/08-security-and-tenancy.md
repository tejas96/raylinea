> **Fate:** what is still true moves into the package `CLAUDE.md` it binds as that module is built; the rest is deleted with this file.

# 08 — Security & Tenancy

The security and tenancy model: the threat table, the three-layer tenant-isolation defence, and
the constraints the identity spine was built to. Schemas referenced here are defined in the owning module's migration.

---

## 1. Threat model

Ranked by (impact × likelihood) for a multi-tenant Indian EPC SaaS holding phone PII, deal values to ₹92L+, and BYO payment credentials.

| # | Threat | Vector | Impact | Mitigation (all mandatory) |
|---|---|---|---|---|
| T1 | **Cross-tenant data leakage** | Missing `tenant_id` predicate in one query; IDOR on a numeric/uuid id | Another EPC's leads, prices, margins exposed — company-ending trust failure | Three-layer defence (§4): guard → tenant-scoped repo → RLS backstop. Locked invariant test: cross-tenant read AND write must fail (`tests/invariants/`).|
| T2 | **Customer-link abuse** | D5/D33: customer never logs in; one tokenised link per deal. Any link-holder can view — and **Accept** — a proposal, incl. a ₹92L C&I order (D33 accepted risk). Forwarded links, leaked WhatsApp chats, guessing | Fraudulent acceptance, competitor price scraping, PII exposure | HMAC tokens (§6): unguessable (256-bit MAC), scoped, expiring, revocable via DB row. Accept re-validates server state. Rate-limited public routes. **Ships in the 20-day build (Track B, R6-amended): named per-contact links + OTP challenge above tenant-set threshold (default ₹10L), live at launch** — `customer_links` carries `label` + `contact_id` (nullable) columns and the token payload reserves `otp_required`; per-contact rows arrive with the named-links feature |
| T3 | **Webhook forgery / replay** | Attacker posts fake `subscription.charged` to grant themselves entitlements, or fake Exotel call events | Free service, poisoned ledgers | Razorpay: HMAC-SHA256 signature verify → dedupe on `x-razorpay-event-id` → reconcile-by-poll backstop. Exotel/MSG91 callbacks: per-tenant/per-integration shared-secret verification + source allowlist + timestamp freshness ≤5 min + event-id dedupe. All webhook endpoints excluded from session auth, included in rate limits |
| T4 | **OTP abuse** | SMS pumping (premium-rate number farms burn our MSG91 balance), OTP brute force, invite spam | Direct money loss, account takeover | §7: per-phone/per-IP/per-tenant rate limits, 5-attempt verify lockout, +91 default allowlist, spend-velocity alarms, DLT-registered templates only |
| T5 | **Voice-agent social misuse** | Caller impersonates a customer to extract another customer's deal data; prompt injection via utterances or tenant knowledge base; agent used to harass (DND/hours violations); vishing our tenants ("Raylinea support, read me your OTP") | PII leakage, TRAI penalties, brand damage | Agent context is scoped to the **single lead matched by verified caller number** — no cross-customer retrieval tool exists in the agent's toolset. Knowledge base is per-tenant, injected read-only; agent has no DB write tools beyond the call-outcome record. `ComplianceGate` (non-swappable, BLUEPRINT §Voice): DND scrub, 9am–9pm + holiday calendar, AI disclosure ≤30s, keypress opt-out. Recording retention 90 days. Support never asks for OTP — stated in every OTP SMS template |
| T6 | **Stolen device / session theft** | A field phone is lost while its activity-rolling mobile session remains valid | Tenant data exposure from one rep's scope | Sessions are server-side and revocable from the Team screen; seven full days without foreground authenticated use expires mobile access, while background work cannot extend it (owner ruling). Session material stays device-bound in the hardware keystore, never AsyncStorage. Product API tokens live ≤10 minutes, limiting replay of intercepted traffic; deactivation and “sign out everywhere” end access within that same bound. |
| T7 | **Per-tenant credential theft** | BYO Razorpay keys / WABA tokens (v2) exfiltrated from DB backup or logs | Attacker drains tenant's payment flows | AES-256-GCM app-layer encryption with per-tenant DEK envelope (§8): ciphertext-only at rest, master key exists solely in the host's secret store for `api`, decrypt-in-memory at call site, never logged, access audit-logged |
| T8 | **SSRF via imagery proxies** | PVGIS and map-tile relays coerced to fetch internal URLs | Internal network probe, metadata theft | Hostname allowlist per provider, no redirects across hosts, deny private IP ranges, response-type validation. All third-party calls are server-proxied — API keys never reach clients |

Non-threats we explicitly do not engineer for in v1: nation-state actors, malicious tenant *insiders* beyond role scoping (D28 forbids per-user exceptions; audit log is the compensating control), and DDoS beyond the host's edge and our Redis rate limiting.

---

## 2. Authentication

> Built by `T-M01-025` (`docs/tasks/M01-onboarding.md`): server-side session rows, a ten-minute
> HS256 token, phone-OTP, and the deny-by-default guard. That task's docs describe the running
> system; this section states only the constraints that bound it.

### Constraints on the auth rebuild

- **Phone PII stays on the primary Indian database.** A provider that stores phone numbers
  outside India is disqualified (DPDP).
- **Sessions are server-side rows**, so deactivating a user — or "sign out everywhere" — kills
  every device within one token TTL rather than waiting out a stateless expiry.
- **API calls carry a short-lived token** (target ≤10 min) whose claims are the entire authz
  payload and nothing more:

```json
{ "sub": "<user_id>", "sid": "<session_id>", "membership": { "tenantId": "<uuid>", "roles": ["sales_rep","surveyor"], "authorizationVersion": 3 }, "exp": ... }
```

- **Customer links never touch it.** They are separate stateless HMAC-signed grants; the
  customer never logs in (product law).

### Phone-OTP flow (web and RN — one server flow)

1. User enters phone → server checks rate limits (§7) → MSG91 sends 6-digit OTP (SMS primary,
   ~₹0.15; WhatsApp-OTP retry channel).
2. Verify (single-use, 5-min TTL, constant-time compare) → session created → active
   organisation resolved → `tenant_id` established.
3. Invited employee: invite row keyed by phone — OTP verify attaches membership + roles
   atomically.

DLT registration (principal entity + headers + templates) is a critical-path item: 1–2 weeks
lead time gates OTP SMS at launch.


---

## 3. Authorisation

**TWELVE** fixed stackable preset roles, 16 capabilities. **Manage billing is a live
capability** — D38 is superseded; billing is v1.

> The matrix is NOT reproduced here. It is authored ONCE, in code, as
> `CAPABILITY_MATRIX` in [`packages/domain/src/authz/`](../../packages/domain/src/authz)
> (re-exported from the package index), with every cell stated rather than defaulted.
> Product law is [`docs/prd/foundations/F2-roles-and-permissions.md`](../prd/foundations/F2-roles-and-permissions.md).
>
> The six-role table that stood here until 2026-08-26 was a hand-copy that had already gone
> stale — it still showed the v1 preset count after F2 widened it to twelve (§F2.5 records
> the carry: superseded in count, carried in content). A second copy of a permission matrix
> is the Law 5 defect that produces exactly this drift, so it is a pointer now, permanently.

Rules (all product law, enforced in code):

- **OR across roles**: permission granted if any held role grants it. **Visibility = widest** scope among held roles.
- **No per-user exceptions, ever** (D28). Permissions derive purely from roles — there is no per-user override table in the schema, deliberately.
- **Deactivate, never delete** users. Deactivation revokes sessions and hides from assignment pickers; history keeps attribution.
- **Always ≥1 Owner**; always ≥1 person with Manage team. Both enforced as guarded transitions, not UI-only.
- Mid-task permission loss: current in-flight action completes; restriction applies from the next action (no mid-flight 403 storms).

Implementation: the controller's `RouteAccessMap` names the capability — `{ capability: 'proposals.edit' }` — and the `SessionGuard` (`APP_GUARD`) evaluates it through `can` in `packages/domain` (pure TS — testable without Nest). Lead-visibility scoping is applied in the repository layer as a mandatory query predicate (`All`/`Team`/`Own`/`Assigned`), never in the client.

---

## 4. Tenancy — the three-layer defence

Single DB, shared schema, `tenant_id` on every tenant-owned row (BLUEPRINT §Data layer). No layer trusts the one above it.

**Layer 1 — request guard.** `SessionGuard` verifies the token, checks the session row is live, and attaches the admitted session to the request; the tenant is the membership's. No handler ever reads tenant from params/body.

**Layer 2 — tenant-scoped repositories (primary).** All data access goes through the repositories in `apps/api` (`modules/<m>/*.repository.ts`), which run inside `withTenantTransaction` with the admitted session's tenant and append `WHERE tenant_id = $ctx` to every read and stamp it on every write. Raw `db.select` outside a repository is a lint violation (dependency-cruiser `db-access-in-repositories-only`).

**Layer 3 — Postgres RLS (backstop).** Every tenant-owned table:

```sql
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads FORCE ROW LEVEL SECURITY;   -- table owner does NOT bypass

CREATE POLICY tenant_isolation ON leads
  USING      (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
```

Per request, inside the transaction the repository layer opens:

```sql
SET LOCAL app.tenant_id = '<uuid from verified JWT claim>';
```

`SET LOCAL` scopes to the transaction — pool-safe. Unset GUC → `current_setting` errors → query fails closed.

**BYPASSRLS warning (verified the hard way in research — [RLS multi-tenant](https://dev.to/josh_blair/multi-tenant-auth-with-cognito-and-postgresql-row-level-security-part-2-5d30)):** RLS silently no-ops for superusers and roles with `BYPASSRLS`. Therefore: the app connects as `app_runtime` (a member of `app_user`: `NOSUPERUSER NOBYPASSRLS`, no DDL — `infra/postgres/init/01-roles.sql`); migrations run under `app_admin` (`BYPASSRLS`, the migrator) only; the `postgres` superuser is never a connection string in any app. `FORCE ROW LEVEL SECURITY` is mandatory because the table owner otherwise bypasses its own policies. A startup assertion queries `pg_roles` and refuses to boot if the runtime role has `rolsuper` or `rolbypassrls`.

Exception: `platform_catalog_*` tables (shared, read-only to tenants) carry no tenant RLS; admin/back-office paths use a separate service with its own role and explicit audit.

Locked invariant tests (thin-net exception, always green): cross-tenant SELECT returns zero rows even with a deliberately unscoped repo call; cross-tenant INSERT/UPDATE fails on `WITH CHECK`.

---

## 5. Customer links (no-login access, D5)

Entirely separate from auth — public routes never touch sessions or the RLS user context (§Customer links).

**Token format — stateless HMAC:**

```
https://<app>/c/<base64url(payload)>.<base64url(HMAC-SHA256(secret, payload))>
payload = { lid: link_id, tid: tenant_id, sc: ["proposal.view"], cid: contact_id|null, exp, kid }
```

- Secret: 256-bit, in the host's secret store, keyring with `kid` for rotation — new tokens sign with the newest key; verification accepts any unexpired key; old keys retired after max token lifetime.
- Verification: recompute MAC (constant-time) → check `exp` → **then load the `customer_links` row** for revocation status and lifecycle stage. Stateless validity, stateful authority: a revoked/regenerated link dies instantly regardless of `exp`.
- Scopes: `proposal.view`, `proposal.respond` (Accept / Negotiate / Decline), `progress.view`, `handover.view`. One link per deal migrates through the lifecycle (journey C1–C13); effective rights = token scopes ∩ current link-row stage.
- Expiry: 12 months on view scopes; re-minting from the Share screen issues a fresh token for the same `link_id` (old token keeps working until its own `exp` unless regenerate-with-revoke is chosen).
- **Accept is never trusted from the token alone**: the server re-checks proposal is latest version, not stale (money-never-stale), lead not Won/Lost, and runs OTP-at-accept for deals above the tenant threshold (live at launch — Track B, R6-amended; T2). Acceptance writes an audit row with link_id + contact_id.

**Open tracking without PII leakage** (Stage 6 link tracking): opens logged server-side as `{link_id, ts, device_class}`; raw IP used only transiently for rate limiting, never persisted on the open event; public pages carry `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex`, zero third-party scripts/fonts/analytics; the token never appears in server logs (path scrubbing) and no customer PII appears in any URL. There is no "delivered" state — D32 honesty stands.

**Rate limits** (Redis, per link_id and per IP): 60 views/hr per link; 5 respond-actions/hr; global public-route ceiling with 429 + backoff.

**Never block the customer link over the tenant's unpaid platform bill** — links stay live in every billing state (journey rule "chase the person, don't punish the view").

---

## 6. OTP anti-abuse

| Control | Value |
|---|---|
| Request rate — per phone | 3 / 15 min, 8 / day |
| Request rate — per IP | 10 / hour |
| Resend cooldown | 45 s |
| Invite sends — per tenant | 50 / day |
| Verify attempts | 5 per OTP, then OTP invalidated; 3 consecutive invalidations → 15-min lock on the phone |
| OTP shape | 6 digits, 5-min TTL, single-use, constant-time compare, hashed at rest |
| Destination | +91 allowlist by default; other country codes enabled per market rollout (global-ready switch, not a code change) |
| SMS pumping | Velocity alarm on MSG91 spend (>3× trailing-7-day hourly baseline pages on-call, see [`./09`](./09-observability-and-ops.md)); block known virtual-number prefixes |
| DLT | Only DLT-registered entity/header/templates — unregistered traffic is carrier-blocked anyway; MSG91 manages registration |
| Content | Every OTP SMS states the app name and "we never call to ask for this code" (T5 vishing) |

All limits live in Redis (eviction OFF — a rate-limit key must never be evicted into an allow).

---

## 7. Secrets management

- **Platform secrets**: the host's secret store, per service (`api`, `worker`) — DB URLs, JWT signing key, link-token keyring, MSG91/Exotel/Sarvam/Razorpay platform keys, object-store credentials. Never in the repo; `.env.example` documents every var name (CLAUDE.md rule). Rotation: staged dual-read (new+old) → flip → retire, per keyring pattern above.
- **Per-tenant credentials** (BYO Razorpay key/secret + webhook secret now; WABA tokens in v2): **AES-256-GCM app-layer encryption with a per-tenant DEK envelope**. Ciphertext in Postgres (`tenant_integration_credentials` table: tenant_id, kind, ciphertext, key_fingerprint, created_by, rotated_at); each tenant's DEK is wrapped by a **master key that exists only in the host's secret store for the service that must decrypt** (api for payment-link minting; never web, never mobile). Decrypt in memory at the call site, zero after use, never logged, never returned by any API (write-only from the tenant's side — UI shows last-4 only). Every decrypt emits an audit event. Key rotation: re-wrap the per-tenant DEKs under the new master key in one migration job, then retire the old master key.
- Log hygiene: structured logger redacts `phone`, `otp`, `token`, `authorization`, `x-razorpay-signature`, credential ciphertext keys at the serialiser level.

---

## 8. OWASP Top-10 mapping

| OWASP 2021 | Raylinea control |
|---|---|
| A01 Broken access control | Capability guards + tenant-scoped repos + RLS (§3–4); locked cross-tenant invariant tests; lead-visibility predicates in repo layer; no client-trusted ids |
| A02 Cryptographic failures | TLS everywhere; HS256 session tokens over server-side session rows (an asymmetric algorithm is a later decision); HMAC-SHA256 link tokens; AES-256-GCM envelope-encrypted tenant credentials; OTPs hashed; no passwords exist at all (phone-OTP only) |
| A03 Injection | Drizzle parameterised queries only; Zod validation on every ts-rest boundary; no string-built SQL (lint-banned); Devanagari-safe output encoding via framework defaults |
| A04 Insecure design | This threat model; honesty/provenance rules as product law; ComplianceGate non-swappable; designed-for D33 mitigation pre-wired |
| A05 Security misconfiguration | Secrets in the host's secret store; `NOBYPASSRLS` boot assertion; `FORCE RLS`; helmet defaults on Nest; separate migrator role; no debug endpoints in prod |
| A06 Vulnerable components | pnpm lockfile + dependabot + sherif (§10); Biome; minimal dependency policy |
| A07 Identification & auth failures | OTP rate limits + lockouts (§6); server-side revocable sessions; 10-min JWTs; keychain storage on RN |
| A08 Software & data integrity | Frozen lockfile in CI; **postinstall scripts disabled**; webhook HMAC + event-id dedupe + reconcile-by-poll; append-only migrations and usage ledger |
| A09 Logging & monitoring failures | Audit log (§11); structured logs with redaction; spend-velocity + webhook-failure alerts ([`./09`](./09-observability-and-ops.md)) |
| A10 SSRF | The SSRF guard: per-provider host allowlists, private-range deny, no cross-host redirects; all third-party calls server-proxied |

---

## 9. DPDP compliance posture

DPDP Act 2023 + DPDP Rules 2025 — **the IN market's determination**; onboarding any new market requires that jurisdiction's own privacy/residency determination BEFORE tenants exist there (forward-compat "Market & money"). Position: **we are Data Fiduciary for tenant users' PII** (phones, names) and **Data Processor for the EPC's customer data** (the tenant is the fiduciary for their customers) — the DPA terms ride in our subscription agreement.

- **Residency**: the database (all PII, phone numbers) and the object store run in the region the hosting task fixes (`docs/tasks/deferred.md` D50 — Mumbai or Hyderabad). Payment instruments never touch us (Razorpay, an Indian PA, holds them → RBI localisation satisfied). DPDP Rules 2025 use a **negative-list model** for cross-border transfer — permitted unless the destination is blocklisted.
- **Consent records**: per-customer voice-call consent, recording consent, DND/do-not-call flags with timestamps and source (D36 companion rules) — stored, surfaced pre-dial, exported on request. OTP SMS is transactional authentication traffic under DLT.
- **Data-principal rights**:
  - *Access/export*: tenant-level export always works regardless of billing state (product law). Individual data-principal export: support-backed workflow, JSON/CSV of all rows keyed to the principal, 30-day SLA.
  - *Correction*: in-app (lead/customer edit).
  - *Erasure*: verified request → **anonymisation, not row deletion** — PII fields overwritten (name → "Erased", phone → keyed hash for dedupe integrity), while financial/tax records (proposals, invoices, payments) are retained for the market pack's statutory period (IN: GST, 6+ years). User accounts follow deactivate-never-delete; erasure applies the same anonymisation.
- **Breach duty**: notify the Data Protection Board and affected principals; runbook in [`./09`](./09-observability-and-ops.md). Grievance contact published in-app.
- Voice recordings: 90-day retention then hard delete (ComplianceGate), transcript retained on the timeline.

---

## 10. Supply chain

- **pnpm** with committed lockfile; CI installs `--frozen-lockfile` only.
- **Postinstall scripts disabled** (`pnpm.onlyBuiltDependencies` allowlist — empty until a package proves it needs one); no `curl | bash` anywhere in tooling.
- **sherif** in `pnpm lint` — version drift across the workspace fails the build.
- **dependabot** weekly, security updates auto-PR'd; upgrades land only with green typecheck+lint+test.
- **dependency-cruiser** boundaries double as anti-exfiltration: `packages/domain` cannot import network/storage modules, so a compromised transitive dep in domain code has no I/O path.
- New runtime dependencies require justification in the PR body (consistency-over-cleverness rule).

---

## 11. Audit log coverage

Append-only `audit_log` (tenant_id, actor {user|agent|system|customer-link}, action, entity ref, before/after summary, ts). Written server-side in the same transaction as the mutation. Covered events — this list is the acceptance checklist:

1. Auth: OTP request/verify fail streaks, session revocations, user deactivation/reactivation.
2. Team: invite sent/accepted, role assignment changes (old→new set), last-Owner/last-Manage-team blocked attempts.
3. Tenancy: tenant settings, branding, catalog and price-book changes (price-book changes also create versions — versioning ≠ audit).
4. Money: proposal generate/send/version, discount applied (amount + who), tranche edits, payment recorded, mark Won/Lost/Cancelled-after-Won.
5. Customer links: mint, re-mint, revoke, open (coarse), Accept/Negotiate/Decline with link_id+contact_id.
6. Design: sign-off approve/return (who + when — this is the engineer-led structural safety record).
7. Agent: config changes (version id), knowledge-base edits, queue add/remove, DND/do-not-call/consent changes, escalations.
8. Billing: plan change, subscription state transitions, webhook events applied, entitlement overrides by support.
9. Credentials: tenant credential create/rotate/delete + every decrypt (§7).
10. Data rights: export requests, erasure requests and completions.
11. Admin/back-office access to any tenant's data (impersonation is read-only and always audited).

Retention: 24 months hot, then archived to the object store (backup layer). The audit log is itself tenant-scoped and RLS-protected; tenants can export their own.
