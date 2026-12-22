> **Fate:** each entity's rows move into the task that authors it, when that task is split to PR size; then this file is deleted. **A BUILT table is answered by `packages/db/src/schema/`, never here** — the identity, tenancy and settings sections already moved, so one of today's tables has a row below, and the naming here (`<entity>_id`, `_flag`) is design-time, which the schema does not follow.

# Raylinea — logical data model & ERD

Status: design-time deliverable · derived from `docs/prd/` · **not product truth** — where this
document and the code disagree, the code wins (`CLAUDE.md` Law 8).

**Logical model only — no SQL, no migrations, no ORM schema**, for an entity nobody has built yet.
Read it with [`forward-compat.md`](forward-compat.md), which states what each module's FIRST
MIGRATION must satisfy; this states what the entities and relationships ARE.

Source of truth: `docs/prd/` (suite of 2026-08; every owner ruling applied; **zero open questions** — the last, the IN messaging window, closed 2026-08-26 by `F1-62`).
Requirement IDs (`M02-31`, `F5-07`, `OV-xx`, `PS-xx`) cite the PRD rows that
justify each element.

**Read §2 with the `V`/`Block` columns beside it:** they say when each table may be authored under
Law 9 and flag the ⚠ cross-scope hazards. Everything stays logical: no SQL, no physical types, no
index implementations.

## 1. Domain Overview

Fifteen domains, four ownership boundaries. The entity list groups them into twelve sections — the §2 column is the mapping:

| # | Domain | §2 | What it holds | Boundary |
|---|---|---|---|---|
| 1 | Identity & tenancy | §2.1 | Global phone-keyed accounts, tenants, memberships, preset roles, invites, sessions, OTP | platform + tenant |
| 2 | Market framework | §2.2 | Versioned market packs — one payload of the eight keys (tax, subsidy, calling rules, payment rails, certification schemes, formats with the display labels and the utility directory, data rights, price book), DND scrub, demo content | market-pack |
| 3 | Platform billing & entitlements | §2.3 | Plans, plan prices mirrored from the pack's price book, subscription lifecycle, usage meters, entitlements, invoices, dunning, repricing | platform + tenant |
| 4 | Tenant configuration | §2.4 | Business profile, tax registrations, branding, templates, integrations, onboarding resume state | tenant |
| 5 | Catalog & rates | §2.4 | Pack BOM rates; the steel sections and their weight a metre are market facts in `pack.formats.steel` (market-pack), with no table — the platform catalog, tenant SKUs, overrides, rate history and price book moved to `docs/tasks/M01-onboarding.md` | platform + market-pack |
| 6 | CRM & marketing | §2.5 | Customers, contacts, leads, timeline, consent ledger, campaigns, capture, referrals | tenant |
| 7 | Site & survey | §2.6 | Sites; and the V2 (M04) **alternative** capture path — versioned-append surveys, visits, gaps, photographs, survey-side roof obstructions. Not the studio's upstream: the imagery tile lives in domain 8, because the V1 studio draws its own roof | tenant |
| 8 | Design studio | §2.7 | Designs, the pinned imagery tile the studio traces on, BOM, sign-off | tenant |
| 9 | Proposals | §2.8 | Proposal + immutable sent versions, component lines, payment-term tranche lines | tenant |
| 10 | Sales execution & voice | §2.8 | Tasks/My Day, voice agent config + calls + queue, IVR, telephony numbers, presence, routing | tenant |
| 11 | Customer link | §2.9 | Tokenised no-login links, per-scope tokens, open/accept events, questions, callbacks | tenant + customer |
| 12 | Projects | §2.10 | Project stages, blockers, document/installation checklists, handover artefacts | tenant |
| 13 | Field workforce | §2.11 | Visits, check-ins, attendance, tracking toggles, location stream, geofences | tenant |
| 14 | HR-lite | §2.11 | Employee records (same person as user), leave, documents | tenant |
| 15 | Platform services | §2.12 | Notifications, message templates, audit log, dashboards targets, global search (derived) | platform + tenant |

**Tenant boundary law.** Every entity marked `tenant` is scoped to exactly one tenant; one tenant
= one market = one currency (OV-23). `platform` rows are Raylinea-global; `market-pack`
rows are versioned platform-supplied market data every tenant of that market resolves against —
never copied into tenant rows, always referenced with a version pin where outputs depend on them.
`customer` rows are created or read by the no-login customer surface through a bearer link token —
the customer is never a user (OV-32).

## 2. Entity List

Owner column = data boundary: platform (Raylinea-global) · tenant (one tenant) · market-pack (versioned market data) · customer (created/read through the no-login link). Every tenant-owned entity is additionally scoped by its tenant; that scoping is implicit and not repeated per row.

**V and Block columns.** `V` is the V1/V2 scope lock carried from `docs/prd/registers/screens.md`. `Block` is the build block from `docs/build-order.md`: 0 Foundations · 1 Shell + entry & tenant · 2 Billing & plans · 3 CRM & leads · 4 Projects · 5 Payments & collections · 6 Sales exec + calling core + owner home · 7 3D Design Studio · 8 Proposals + customer link. **114 entities are V1; 33 are V2** (M03 marketing, M04 survey, M09 field workforce, M10 HR-lite and the four M01 V2 settings screens — the M07 voice-admin console leaves no V2 entity behind it: its tables are V1 block 6 carrying platform-seeded defaults, and only their editors wait, per the seeded-default law in §5.0). Per **Law 9** a table is authored only when its owning module's slice begins — the Block cell is what says when that is. A V2 entity's shape is owed to its own module's `docs/tasks/` file, and is never a blocker on V1 work.

**⚠ Cross-scope hazards.** A ⚠ on the Block cell means a V1 consumer depends on this entity across the V1/V2 line, or a V1 entity has a mandatory parent on the V2 side. These are sequencing traps: the table cannot simply wait for its own module. Each needs a decision before the consuming block starts.

| Entity | Block | Hazard |
|---|---|---|
| `message_template` | V1 | 1 | **Stays V1 — the copy-paste path still needs the text to copy.** The M01 *message templates* SETTINGS SCREEN is one of the four M01 V2 screens, but the table and its platform-seeded keys are read by V1 blocks 3 (`M02-33`/`M02-47`/`M02-48`), 5 (`M11` payment reminder), 6 (follow-up nudge) and 8 (`F5` pre-link messages, `M06-53`/`M06-54`). Block 1 authors the table and seeds the keys; the tenant-facing editor waits for V2. |
| `integration_credential` | V2 — M01 settings | M03's channel_connection carries the write-only encrypted-secret + last-4 + probe + audited-decrypt shape. M11 needs none — no payment gateway (owner ruling 2026-11-11): `collections_settings` holds only the company's UPI ID and payee name, nothing secret. |
| `consent_record` | 6 | Its leading PRD refs are M03-34/M03-46 and it sits in the marketing sub-domain, but M03 is entirely V2. A naive 'M03 → V2' mapping defers the ledger that the V1 calling gate (block 6, M07-28/31/40) and the V1 callback_request consent evidence (F5-54, block 8) both require. Author the calling/DND classes in block 6; only the per-contact messaging-class rows wait for M03. |
| `channel_connection` | V2 — M03 | **SETTLED — V1 ships no connected channel.** The transactional-lane ruling specifies automatic transactional sending *"with composed copy-paste as the fallback where no channel is connected (no delivery ever claimed there)"*. V1 connects none, so every transactional moment takes that already-specified fallback branch: the product composes the text and a person sends it. This is not a reversal of that ruling — it is the ruling's own no-channel path being the only path in V1. The table stays V2 with M03. **What V1 loses:** the three *time-triggered pushes* that have no pull equivalent — `F5-68` evening-before crew message, `M02-47` visit confirmation, `M02-48` the single no-show reminder — become a person's task. Everything else the customer *pulls* from the customer link (`F5`), which carries proposal, money status and progress. |
| `site` | 4 | **site does not move.** It sits in §2.6 but carries no survey dependency of its own: its only required parent is `lead` (§3.6, V1), and `survey` requires `site` rather than the reverse — so it is authorable in block 4 with M04 still V2. The second consumer this row used to claim is gone: the studio no longer reaches site through the survey chain, because the tile parents on `design`. What that leaves is an authorship gap, not a placement one — the only writers the model gives site are M04's address capture and correction (M04-12/57/59), both V2, while project (block 4, M08-04) and geofence (M09, V2) reference it. Author site with the projects slice and settle who writes it (§8.1). |
| `roof_obstruction` | V2 — M04 | SETTLED by the ruling that the studio draws its own roof, recorded rather than merged — kept here so nobody re-opens it. The picture moved to the studio; roof_obstruction did NOT. Nothing in V1 reads roof_obstruction: it stays the survey-side capture under `survey_version`, V2 with M04. |
| `handoff_record` | 6 | **SETTLED — resolved by `routing_policy_version` below; the entity never needed a scope change.** A V1 handoff always resolves a target because block 6 seeds the policy (§5.8): the chain's single level, and where nobody answers the mandatory terminal fallback — which is a handoff *outcome with no human target*, not a missing one. The target descriptor's vocabulary and the seeded chain's composition are block-6 decisions, and the ring-group question stays open at §8. |
| `routing_policy_version` | 6 | **SETTLED — the table is V1 block 6; only the editor is V2.** The *Routing Rules Editor* (`SCR-M07-15`) is one of the nine V2 console screens, but the screen register already splits the requirement itself: it classifies M07-44 as `mixed | SCR-M07-15 · +non-UI: chains ring level-by-level with timeouts, mandatory terminal fallback` — the chain, the timeouts and the fallback are the non-UI half, and the V1 escalations surface (`SCR-M07-14`, whose states include terminal-fallback entries) runs on them. §M07.8 settles the direction in its own words: *"The default hand-over set (§M07.3, M07-11) is the routing layer's seed; the condition→action editor is the grown-up form of the same list, and both edit the same tenant data. Launch scope is deliberately modest: single-level escalation chains as data."* So block 6 writes v1 of the policy as a platform-seeded default (§5.0's seeded-default law; contents in §5.8), exactly as block 1 seeds `message_template`'s keys, and the editor is the second writer, never the first. **What genuinely waits for V2:** the wider condition vocabulary (confidence, intent, priority, VIP/existing-project), multi-level chains, and tenant-authored rule ordering. |
| `ivr_flow_version` | 6 | **SETTLED — the table is V1 block 6; only the editor is V2.** Same resolution as `routing_policy_version` above, and the screen register draws the same line here too: M07-47 is classified `mixed | SCR-M07-16 · +non-UI: flows versioned and published whole; in-flight calls keep their version` — the versioning half is not the editor's. V1 owns a platform-provisioned number that rings and an agent that answers inbound and captures the enquiry (M07-48), and §M07.9's edge case forbids a hang-up by omission — so block 6 seeds a default flow (§5.8). The seed's chosen shape is a greeting, **no menu keys**, and a fallback route ending in voicemail; that shape is block 6's decision, not something M07-47's acceptance compels, and the missed-call log's own shape is still open (§8). **What waits for V2:** the *IVR Flow Editor* (`SCR-M07-16`) and everything only it can author — tenant menu items, per-language greeting edits, business-hours branches, spoken preview. |
| `telephony_number` | 6 | **SETTLED — the table and the platform row are V1; the BYO half is V2.** V1 runs outbound agent calling and the platform-provisioned number is *"the only outbound origin"*, so the row cannot wait for the V2 wizard; M07-51's acceptance is that a new tenant opening voice settings finds a platform number available instantly. Block 6 therefore provisions the `kind = platform` row server-side. *(at tenant creation, or when voice is provisioned? — M07-51 vs M12 entitlement, M07-27/F1-16; §8)* **What waits for the *Number Provisioning Wizard* (`SCR-M07-17`):** the whole BYO half — `kind = byo_forwarding`, the requested → verifying → active → failed status machine, its failure reason and retry. Those columns exist from block 6 and stay null in V1. |
| `payment_link` | — | **None — no payment gateway (owner ruling 2026-11-11).** The customer pays the company directly (an exact-amount `upi://pay` request, or bank transfer); the pay message leaves through the person's own share sheet or clipboard, and `tranche_request_share` records the tap, never a delivery. `message_template`'s `payment_reminder` key is seeded in block 1. |

### 2.2 Market framework & localization

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| dnd_scrub_entry | V1 | 6 | Cached DND-registry scrub verdict per phone number, refreshed daily before the calling window; consumed by the pre-dial compliance gate. *(platform-wide or per-tenant; per-number cache or batch verdicts — F1-36/15)*  | platform | phone_e164; dnd_registered_status; scrubbed_at (24 h freshness threshold) | fresh (<24 h) → stale (promotional dialing pauses fail-closed) | F1-36, F1-15, F1-17 |

### 2.3 Platform billing & entitlements

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| plan | V1 | 2 | Tier definition as stored entitlement source; entitlement truth lives in platform tables, money truth at the gateway | platform | tier_name (Starter/Growth/Pro/Enterprise); trial_days; included_bundles per meter (voice, OTP fair-use, storage, V2 slots); capacity_ceilings (design-kW, proposals/month, Starter active projects); gateway_plan_refs (exactly two: monthly + yearly) | — | — |
| plan_price | V1 | 2 | Per-currency tier × cycle price row mirrored 1:1 to a gateway plan object; the row a subscription bills against  | market-pack | tier; cycle (monthly/yearly); currency; amount_ex_tax; market_key; pack_version pin (the market_pack_version whose priceBook it mirrors); gateway_plan_object_ref | — (immutable book rows; retained indefinitely: invoices name the row they billed) | F1-27 |
| subscription | V1 | 2 | The tenant's single billing-lifecycle machine: tier, cycle, six-state relationship with the platform; runtime gating source with entitlements. *Built by `T-M12-005` (migration 0034) with `state`, `state_entered_at`, `trial_ends_at`, `paid_period_end` and `created_at`; tier, cycle, the billed `plan_price`, the gateway reference, the billing anchor and the pending plan change land with the tasks that write them; `cancellation_reason` (the `cancellation_reason` enum, null when skipped) by `T-M12-002` (migration 0047). `entitled_until` is not stored: it is `entitledUntil(paid_period_end)` in domain, a derived value. One live row per tenant is a partial unique key over `trialing`, `active`, `past_due`.*  | tenant | state (six names); tier; cycle; billed plan_price ref; gateway_subscription_ref (conversion onward); paid_period_start/end; entitled_until (period end + 3-day buffer); billing_anchor; trial_start/expiry; cancellation_reason; pending_plan_change (target tier/cycle, applied at the next cycle boundary) | trialing → active → past_due (grace d0–3/d4–7) → halted; active → cancelled (runs to period end); trialing → expired; reactivation = new row | — |
| subscription_state_history | V1 | 2 | Append-only record of every subscription state entered — when, why, tenant- or time-caused; readable on billing screen. *Built by `T-M12-005` (migration 0034). `actor_class` is not stored: tenant- or time-caused follows from the cause.* | tenant | state_entered; entered_at; cause (pay/cancel/reactivate/charge failure/timer/trial expiry); actor_class (tenant-caused vs time-caused) | append-only | — |
| payment_mandate | V1 | 2 | The tenant's live gateway payment authorization — reference only; instrument data exists solely at the gateway | tenant | gateway_mandate_ref (no instrument data); rail (pack F1-40/41 ladder); live_status (one live at a time); established_at (conversion, never signup) | established → live → superseded/ended | — |
| entitlement | V1 | 2 | Current effective limit per key per tenant — the product's only runtime gate, read on every gated mutation; `entitlement_key` is an open string keyed per tenant, never a closed enum, and tracked seats are both a limit here and a metered fact on the usage ledger. *Built by `T-M12-008` (migration 0037): primary key `tenant_id, entitlement_key`; the limit is `limit_kind` (count / unlimited / custom) and `limit_value` (a count's number); a meter the book does not sell gets 0.* | tenant | entitlement_key (capacity/boolean/bundle keys only); effective_value; source (plan / trial / manual grant); recomputed_at | — (recomputed in place on charge/plan change) | OV-27 |
| entitlement_override | V1 | 2 | Audited support-issued goodwill credits and the single 7-day trial extension — never manual edits. *Built by `T-M12-008` (migration 0037) with `subscription_id`, `kind`, `entitlement_key` + `credit` (a credit's), `reason`, `issued_by` (a staff `user_account`), `issued_at`; a credit lasts the life of its subscription; one trial extension per tenant is a partial unique key.* | tenant | issued_by; key/credit granted; reason; issued_at; kind (goodwill credit / trial extension — once only) | append-only | — |
| usage_event | V1 | 2 | One row of the append-only usage ledger — "the ledger is the bill"; every rollup reproducible from it. *Built by `T-M12-010` (migration 0038): `meter` is the `usage_meter` enum (`LEDGER_METERS`: the billed meters but storage, then the never-billed cost lines); `quantity` whole, in the meter's unit (`METER_UNITS`); `billable` (a CHECK refuses a billable cost line); provenance is `subject_kind` + `subject_ref`; unique `(tenant_id, idempotency_key, period_key)`, `period_key` the UTC month of `occurred_at`; written only by the `usageRecord` outbox step. Rollups are derived queries, never stored rows.* | tenant | meter (voice_minutes/otp/tracked_seat_month/marketing_send); quantity + unit (incl. seat month-fractions); provenance_ref (originating call/send/document/toggle); idempotency_key; billable_flag (OTP tracked not billed v1); occurred_at; billing_period attribution | append-only | — |
| storage_gauge_snapshot | V1 | 2 | Nightly storage gauge — storage is a snapshot measurement, never a counter; feeds gate (ceiling × 1.1) and usage screen. *Built by `T-M12-010` (migration 0038): primary key `tenant_id, snapshot_date` (UTC night); `gauge_bytes` (bytes, not GB) and `taken_at`; written by the `storageGauge` schedule.* | tenant | snapshot_date (nightly); gauge_value_gb | append-only nightly | — |
| subscription_invoice | V1 | 2 | Scheme-neutral tax-compliant invoice per cycle (plus upgrade proration); platform is supplier of record; PDF immutable at issue *Built by `T-M12-012a` (migration 0040) with `kind` `cycle` and `status` `paid` only, issued in the payment's transaction and naming it; its number is `<fiscal year>/<sequence>` from `invoice_sequence`; the registrations, places and service code are copied at issue (all null on the plain invoice of a platform that holds no registration, `F1-29`); subtotal, tax and total are not stored — they are sums of `invoice_line` and `invoice_line_tax`. Overage lines followed with `T-M12-012b` and the renewal's `issued`/`failed` with `T-M12-012c`. Its PDF is `pdf_file_id` (`T-M12-012d`, migration 0044): a `file` row with no uploader (`uploaded_by` null — the platform made it), kept once after issue and never made again; the storage gauge skips such files. `refunded` and `proration` land with the tasks that write them.* | tenant | status (issued/paid/failed/refunded); kind (cycle / one-time proration); currency; subtotal; tax_breakdown (pack.tax scheme); total; supplier_registration_ids (e.g. platform GSTIN); tenant_tax_registration rendered; place_of_supply; scheme_tagged_statutory_extras (e.g. IRN from threshold); pdf_ref (attached at issue, never regenerated); cycle_covered | issued → paid \| failed; paid → refunded | F1-30 |
| invoice_line | V1 | 2 | Line items of a subscription invoice: plan line, proration lines, ledger-derived overage add-ons, scheme tax lines *Built by `T-M12-012a` (migration 0040) with the plan line alone: `position`, the `plan_price` it sells, `taxable_minor` and `rate_basis_points` (null on a plain invoice); each line's tax components are `invoice_line_tax` rows (`code`, `amount_minor`), not tax lines; `invoice_sequence` (market, fiscal year, last number) is the global gapless counter. `T-M12-012b` (migration 0041) adds the overage add-on line: a line sells a plan (`plan_price_id`) or one `overage_addon` (`overage_addon_id`), never both, and the add-on row holds its meter, units and book rate.* | tenant | line_type (plan/proration/overage/tax); amount; meter (overage lines); ledgered_units; per_unit_book_rate (published) | — (immutable with issued invoice) | — |
| subscription_payment | V1 | 2 | The recorded platform charge — a successful charge is entitlement truth: extends window, triggers invoice, clears dunning, atomically  | tenant | amount_minor; currency_code; gateway_charge_ref (unique — the one idempotency key: a duplicate charge is a no-op); pays_through; occurred_at (gateway time — out-of-order events are judged by it, never by arrival); recorded_at; overage_reckoned_at (`T-M12-012b`: set once the overage of the period it pays for is reckoned) | — (append) | — |
| overage_addon | V1 | 2 | One meter's overage in one closed paid period, billed as an add-on on a later mandate debit *Built by `T-M12-012b` (migration 0041): reckoned from the usage ledger past the company's allowance at the book's published rate, one row per subscription × meter × period start, so a period bills once; added to the mandate at the gateway, then listed on the invoice of the debit that collected it.* | tenant | payment_id (the period's payment); meter; window_from/window_to; used; allowance; quantity; unit_rate_minor; amount_minor (ex-tax); gateway_ref, gateway_amount_minor, added_at (set when claimed), gateway_addon_ref (set when the gateway answers); tried_at (a run left it pending: the queue's turn); invoice_id | pending → adding → added → invoiced; adding → pending (refused); pending → over_cap; added → pending (a new mandate) | — |
| credit_note | V1 | 2 | Market scheme's credit-note artefact auto-issued against the first-cycle invoice on 7-day money-back refund; refund-to-source *Built by `T-M12-002` (migration 0047): `artefact` (`plain_credit_note` · `tax_credit_note`), `number` in its own series (`credit_note_sequence`, `CN-<fy>/<seq>`), `amount_minor` (the invoice's total), `gateway_refund_ref`, `pdf_file_id` set once; one per invoice.* | tenant | scheme_artefact_type (pack.tax; IN: GST credit note); amount; currency; invoice ref; refund_to_source_ref; issued_at | — (issued, immutable) | — |
| dunning_event | V1 | 2 | A told notice of the dunning ladder or a trial nudge, one row per notice per moment it fell due; the subject its owners' notifications name, the SMS leg leaving after its commit, and what a payment clears. *Built by `T-M12-011` (migration 0039): its own record, not a view over F6's notification log; trial nudges parent on the subscription row.* | tenant | notice (billing_notice: payment_failed d0 / payment_reminder d2 / metered_paused d4 / final_warning d6 / halted d7 / win_back weekly ×4 then every 30 days / trial_half_way, trial_ending, trial_ended); due_at; fired_at; forfeiture_disclosed (always false since owner ruling 2026-10-31; dropped by a later release, deferred.md); next_due_at (the sweep's next look); cleared_at / cleared_by_payment | told → cleared-by-payment | — |

### 2.4 Tenant configuration, catalog & rates

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| message_template | V1 | 1 ⚠ | One key × language registry: platform-seeded exhaustive key list plus tenant-authored keys; variables resolved or safely omitted; never translation-catalog strings  | tenant | template_key (7 seeded keys: proposal_share, follow_up_nudge, payment_reminder, visit_confirmation, survey_complete, handover, crew_arrival; plus tenant keys); language; body_with_variables; origin (seeded/tenant-authored) | — | M01-55, F6-26 |
| integration_credential | V2 | V2 — M01 settings ⚠ | Tenant-supplied write-only credential (messaging/voice): last-4 display, scheduled probes, every decrypt audit-logged, tenant-rotatable | tenant | kind/owning_module (M07 messaging/voice); encrypted_secret (write-only, no read-back); last4_display; probe_status; last_probe_result | stored → probe_ok \| probe_failed → rotated | M01-60 |
| lead_channel_setting | V2 | V2 — M01 settings | Per-tenant capture state for each lead source: live channels toggleable; not-yet channels rendered as toggle-less "later" cards | tenant | channel_key (set owned by M02); availability (live/not_yet); enabled (live channels only) | not_yet → live | M01-58 |
| pack_rate_entry | V1 | 7 | Pack-supplied BOM base rate for non-component (BOS) lines, which the six emitters resolve through per derivation — never a component's rate; size-stepped for cables (round-up lookup); tenant overrides win via catalog resolution  | market-pack | item_key; size_step (cables); unit_rate (pack currency) | — | — |

### 2.5 CRM & marketing

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| customer | V1 | 3 | Phone-identified person/organisation; the dedupe anchor carrying calling-compliance state read per dial; object of merge with survivor/tombstone semantics | tenant | phone_e164 (pack-normalised; the dedupe lookup key, NOT an enforced unique key — M02-12 create-anyway deliberately lands a second row with the same number in one tenant, carried by duplicate_link); name; city; preferred_language; do_not_call_flag (voice_consent, dnd_status and complaint_quiet_flag join with voice calling — M02-37); merged_into (tombstone pointer); merge_status | active → merged (tombstone, never deleted) | M02-02, M02-37, M02-59..63, M03-34 |
| contact | V1 | 3 | Additional person on a customer (decision-maker, landlord, spouse); phones join dedupe; messaging consent ledger hangs per contact | tenant | name; phone_e164 (dedupe-matched); role_label ref; is_primary (exactly one per customer) | — | M02-34, M02-02, M03-34 |
| contact_role_label | V1 | 3 | Tenant-extendable set of contact role labels, seeded with decision-maker/landlord/spouse-style values *(label vocabulary table shape: one value as written (F3-10), retirement, rename behaviour unspecified — F3-10)*  | tenant | label (canonical identity, fixed regardless of display language) | — | M02-34 |
| referral | V1 | 3 | Attribution-only link from a referring customer to the referred lead, visible on both records; no credit, redemption or balance *(non-customer 'came from' free-text storage shape unstated — M02-16) · (handover referral-ask outcome: here, on project, or analytics-only? — M08-47)*  | tenant | referring_customer ref; referred_lead ref; created_at; explicitly no money fields | — | M02-16, F5-72 |
| duplicate_link | V1 | 3 | Pairwise duplicate linkage: create-anyway links the two records; each shows the other until resolved  | tenant | record refs (pair — grain follows the open customer-vs-lead ambiguity); resolution_state | open → resolved (merge) | M02-12, M02-09 |
| lead | V1 | 3 | An enquiry/deal: source-badged, segment-carrying, rep-owned, moving the eight-stage funnel with the orthogonal R9 parking/terminal machine  | tenant | source (closed set, immutable); segment; stage; lifecycle_state (R9); owner_ref; estimated_value (provenance + provisional, tenant currency); monthly_bill (tenant currency); snooze_wake_date / postponed_resurface_date; disqualify_reason / lost_reason (closed sets); no_call_suppress_until; reopen_count | new → contacted → qualified → survey → design → proposal → negotiating → won; orthogonal: unassigned · snoozed · dormant · disqualified · lost · junk | M02-01, M02-03, M02-05, M02-13, M02-38..42, M02-49..57 |
| lead_stage_transition | V1 | 3 | Append-only funnel-history event, the CRM mirror of project_stage_transition: every move of the eight-stage funnel and every orthogonal R9 parking/terminal change, with actor, moment and cause. Without it M13-22 time-in-stage and M13-24 cycle duration have only the free-text timeline to reconstruct from, and lead carries a single scalar prior_stage. | tenant | lead_ref; move_kind (funnel_stage \| lifecycle_state — an R9 parking/terminal change is orthogonal to the funnel and MUST be distinguishable from a stage change, or per-stage duration double-counts); from_value; to_value; moved_at; moved_by; cause (manual \| import \| automation \| wake \| reopen \| system) | — (append-only) | M02-49, M02-51..56, M13-22, M13-24 |
| activity | V1 | 3 | Append-only timeline entry per lead/customer/project; every module writes into it; the audit-usable account including overwritten concurrent edits *(anchors on lead, customer, or both; post-merge stream composition unstated — M02-35/60) · (field timeline: dedicated stream or derived view? no entity modeled — M09-54/56)*  | tenant | kind (closed vocabulary); actor_type (person\|agent\|system\|customer); actor_ref (survives deactivation); capture_time; server_apply_order; body | — (append-only) | M02-35, M02-36, M02-11, M03-31, M08-16 |
| lead_assignment | V1 | 3 | Append-only assignment history entry with the assignee's open-load snapshot at that moment; reassignments record why | tenant | assigned_by; assigned_to; assigned_at; assignee_open_lead_count_snapshot; reason (mandatory on bulk reassignment) | — (append-only) | M02-30, M02-29 |
| lead_import | V1 | 3 | Bulk-import job record on tenant history: file, runner, and full report so "where did 300 leads come from" always answers | tenant | file_name; run_by; run_at; total_rows; duplicate_count; created/skipped/failed counts; per_row_rejection_reasons; unmapped_columns; duplicate_resolution_chosen; progress_state | running → completed (partial success kept) | M02-18..21 |
| consent_record | V1 | 6 | Consent-ledger entry: opt-in source + timestamp per channel class (messaging, per contact) and calling/recording/DND classes (per customer); campaign filter reads it *(two grains: messaging per contact, calling per customer — one entity or two? M03-34, F1-58) · (operator consent-registration record for lane 3 unmodeled — M07-33)*  | tenant | contact_ref; customer_ref; channel_class / consent_type (pack classes); state; opt_in_source; recorded_at; consent_statement_shown; tenant_declaration (who attested, when); evidence_ref | — (append-only ledger) | M03-34, M03-46, M02-37, F1-58, F1-39 |
| suppression_entry | V2 | V2 — M03 | Suppression-list entry (opt-out, complaint, repeated undeliverable) per customer per channel class; auto-applied to every future audience, permanent  | tenant | customer_ref; channel_class; reason (opted_out \| complained \| repeatedly_undeliverable); recorded_at | — (permanent until customer reverses) | M03-47, M03-11, M03-20 |
| campaign | V2 | V2 — M03 | One named marketing send: channel + audience + content + schedule + owner + state; its reports are permanent compliance records; archive only  | tenant | name (never translated); channel_connection ref; owner_ref; state; pause_reason; audience_definition; scheduled_time (tenant tz); resolved_audience_summary; send_time_delta_reasons; completion_report; projected/actual_meter_burn; archived_flag | draft → scheduled → sending → paused → completed → cancelled | M03-08, M03-09, M03-11..14, M03-44, M03-49 |
| campaign_template | V2 | V2 — M03 | Campaign content extending the M01-55 message-template class with channel binding and registration state; per-language versions; tokens with declared fallbacks  | tenant | channel_binding; registration_state (with channel's rejection reason); per_language_content_versions (tenant-authored); personalisation_tokens_with_fallbacks | draft → submitted → approved → rejected | M03-38..41, M03-21 |
| campaign_send | V2 | V2 — M03 | Per-recipient send record with state drawn only from the channel's own reporting; carries token-resolution and opt-out-before-send exclusions  | tenant | campaign ref; recipient ref (grain open); state (channel-reported only); failure_reason (channel's own); excluded_reason; open/click events | queued → sent → delivered → failed → opted-out-before-send | M03-04, M03-26, M03-41, M03-47, M03-55 |
| campaign_link | V2 | V2 — M03 | Opaque campaign-tagged link token read back on capture for attribution; carries no personal data; may carry tenant's external tag as data | tenant | opaque_token (natural key; identifies a campaign, never a person); campaign ref; tenant_external_tag | — | M03-35 |
| lead_capture_record | V2 | V2 — M03 | Campaign-side record of one capture hung off the lead it produced (or existing lead on log-enquiry): how the enquiry arrived, which campaign *(unverified-identity flag and optional campaign reference unsettled — M03-31/33)*  | tenant | lead ref; campaign ref; channel; arrival_time; raw_fields_supplied; consent_statement_shown; dedupe_outcome | — | M03-31, M03-32, M03-30 |
| capture_failure | V2 | V2 — M03 | Capture-failure log entry on campaign and channel: what arrived and why it could not become a lead; no enquiry dropped without trace | tenant | campaign ref; channel_connection ref; payload; failure_reason (malformed \| no usable field \| after disconnection); received_at | — | M03-36, M03-29 |
| lead_capture_form | V2 | V2 — M03 | Connectable capture-only form (website embed or social lead form): phone field required on every embed, per-language authored, tenant-branded | tenant | channel_connection ref; field_definitions (phone required); per_language_authored_versions; tenant_branding | — | M03-24, M03-23, M03-33, M03-19 |
| channel_connection | V2 | V2 — M03 ⚠ | Tenant-owned channel identity (email, WhatsApp, SMS, social page, website form) with honest connection and registration state; carries transactional sends too | tenant | channel_type; tenant_owned_identity (address/number/page); connection_state; action_needed_reason; registration_state (pack-required, gates activation); credential (masked, decrypts audited); market_availability | not connected → connecting → connected → action needed → disconnected | M03-18..24, M03-27..29, M03-03 |

### 2.6 Site & survey

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| site | V1 | 4 ⚠ | The roof/premises anchor: survey identity is per-site; projects and geofences reference it; address corrections propagate here. *(site-level sanctioned-load source of record when versions disagree — M04-45/57)*  | tenant | address; dropped-pin coordinates; utility_key (a value validated against pack.formats.utilities, not a foreign key); lead ref | — | M04-57, M04-59, M04-12, F1-53, M08-04, M09-49, 03 §2 |
| survey | V2 | V2 — M04 | Per-site survey identity header under which immutable versions accumulate; carries the version-kept notice and latest-version pointer.  | tenant | site ref (unique — one per site); latest version number; version-kept notice ("v2 — v1 kept") | — | M04-01, M04-57, F4-14, F4-25 |
| survey_version | V2 | V2 — M04 | One immutable capture of the site (remote or physical) — the designer's brief and evidence of the site that day. *(draft storage locus device, server, or both? — M04-48/55) · (immutability trigger: explicit close action or next version appended? — F4-14)*  | tenant | mode (remote\|physical); status; version number + supersedes ref; roof geometry/type/pitch/azimuth/area with per-field provenance tiers; roof origin path; confirmed building pick; remote-unreliable mark + imagery-age ack; known-distance calibration; meter reading + sanctioned load (person-entered); access constraints + structural observations; skipped-but-flagged markers + open-gap count; captured-by/submitted-by/-at; optional pinned_tile reference (§3.7, never required) | draft → in progress → submitted → superseded | M04-01..03, M04-28, M04-34/35, M04-42..45, M04-51/52, M04-57, M04-62/63 |
| survey_visit | V2 | V2 — M04 | Scheduled on-site assignment (Mode B) with forward-only states, reschedule chain and could-not-complete handling. *(one-customer-message fact may move to a unified transactional_send — 8.1, M02-48)*  | tenant | site/lead ref; assigned surveyor; scheduled time (tenant tz); status; could-not-complete reason; reschedule successor ref; produced survey version ref; cancelled/rescheduled-by; one customer message record | scheduled → in progress → done \| cancelled (forward-only) | M04-32, M04-38, M04-58, M04-60, F4-17 |
| survey_gap | V2 | V2 — M04 | First-class record of what a remote survey could not establish — state, owner and history, visible until closed. *(state vocabulary and gap taxonomy both unpinned — M04-30/31)*  | tenant | survey version ref; gap type (the source's five); resolution (ask_customer\|capture_on_site\|resolved\|waived); owner; resolution actor + time; what-was-established; waive reason (required); pre-resolved-from-lead marker; composed customer question | open → ask_customer / capture_on_site → resolved \| waived | M04-29..33, §M04.5 |
| visit_gap_agenda_entry | V2 | V2 — M04 | Junction: one open capture_on_site gap pulled onto one visit's guided-flow agenda; a reschedule re-pulls onto the successor visit  | tenant | survey_visit ref; survey_gap ref | — | M04-32, M04-58 |
| survey_photograph | V2 | V2 — M04 | Reference imagery attached to a version, any source — a phone's photograph is never measurement; governed by the product's one device-held upload queue. | tenant | survey version ref; tag (closed 7-value set); source (on_site\|customer_sent\|drone); obstruction pin (optional); capture group; capture time; upload/acknowledgement status | captured_on_device → upload_queued → uploaded → acknowledged | M04-53..56, §M04.10, F4-21 |
| roof_obstruction | V2 | V2 — M04 | Individually identifiable roof obstruction captured SURVEY-SIDE by a person, with person-entered height and sketch/overlay position. Nothing in V1 reads this row. | tenant | survey version ref; description/type (market-neutral); height with provenance tier (person-entered, never photo-derived); position/geometry | — (removable before submit; immutable after) | M04-46, M04-53/54, §M04.8 |
| quarantined_submission | V2 | V2 — M04 | Failed-validation or server-refused submission preserved and badged for attention — nothing a field user captured is ever unrecoverable.  | tenant | author ref; badged-for-attention flag; preserved captured payload; refusal reason | — (preserved until recovered) | F4-21 |
*(Sequencing hazard RESOLVED by owner ruling 2026-08-16 — the studio never waits on a survey, so shape (b) was taken. `design_picture` is not modelled here: it is a studio entity (§2.7), V1, build block 9, parented on `design`. The reasoning is the ruling's own: survey went to V2 precisely because the studio draws its own roof in Step 2, so gating the studio on the thing it replaces inverts that — the V1 studio draws its own roof — by hand, or set up by AI and checked by a person — with no survey in existence (owner ruling 2026-11-19). When M04 lands, `survey_version` REFERENCES the design's picture (§3.7, Required? = no) rather than owning it, and M04-09/10/13/22 remain its detailed specification. `roof_obstruction` deliberately did NOT move: the survey-side capture stays here, V2 with M04.)*

### 2.7 Design studio

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| design | V1 | 7 | Central studio record: one editor document per lead variant turning a lead's premises into a buildable, sellable design — the studio draws its own roof, so a survey is a V2 alternative capture path and never a prerequisite; pins all inputs; carries honesty markers *(replayable version snapshots or counters only? no design_version entity) · (status vocabulary unenumerated; soft-vs-hard delete and retention unspecified) · (per-step states stored or derived from payload completeness?) · (Design Health: stamped per-save snapshot or recomputed on demand?) · (step-1 customer name/phone/address: local copies or references to lead?)*  | tenant | lead ref; duplicated_from; is_recommended; customer name+phone; address+pin coords; confirmed_location flag + site-insights status (loading \; sanctioned_load_kw (captured on Step 1; read by the overrun warning) | unavailable \| unreachable \| ok) with built-in vs measured irradiance/PSH values, per-figure source provenance ("±10% — verify" until real data) and the 0.11 m pin-move discard guard; server_version; five-layer fingerprint; pinned catalog_release/price_book_version/pack_rules/engine versions; optional survey_version pin (null in V1 — no survey exists); regime; target_capacity_kwp; bom_margin_pct+discount(kind,value); status+per-step states | draft → awaiting sign-off → returned with comments → engineer approved → draft (on post-approval edit) | F4-15 |
| design_picture | V1 | 7 | A picture the company or the customer owns — a photo, a drone map or a plan — kept with the design and pinned: it never changes, and the roof drawn on it keeps its place. Google's sky picture is never stored: it is fetched again each time the design opens (owner ruling 2026-11-19). | tenant | design ref; file (object store); kind (photo\|drone map\|plan); name; north; scale (from one typed length, or the file's own); placement in the site's ground coordinates; capture date where the file has one; added by, at | — (immutable once pinned) | M04-10, M04-13, M04-53 |
| bom_line | V1 | 7 | Derived BOM line re-emitted by six emitters over one shared context — merge candidate: PRD stores only overrides + custom lines *(battery selection persistence in v1 payload and BOM unresolved)*  | tenant | line key (stable semantic); category; quantity; unit; rate; tax %; confidence tier; source attribution | — (re-derived, not stored) | — |
| design_signoff | V1 | 7 | Append-only human engineer review decision (approve/return), pinned to exactly the version + fingerprint reviewed  | tenant | decision (approve\|return_with_comments); decided_by (never the author, F2-04); decided_at; pinned design version; pinned fingerprint; queued_at | pending → approved \| returned_with_comments (append-only history) | F8-26/27 |
| signoff_comment | V1 | 7 | Reviewer comment on a return, pinned to an object or step — never a loose note; renders as locating marker | tenant | signoff decision ref; pinned target (object id\|step id, mandatory); comment text; author; resolution state | open → resolved | SC.10-11.17 |

*(The studio digests' `user_preference` is deliberately NOT a separate entity: interface language and unit preference have exactly one home — `user_account` (F3-02, F3-03). Any studio-local UI state beyond those two fields is tracked in §8.)*

### 2.8 Proposals, sales execution & voice

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| proposal | V1 | 8 | The single commercial object per lead — eleven-step builder output, two entry paths, duplicated, shared, accepted; no separate quote exists. *(ruled: status on the proposal only — draft · shared · accepted · declined · superseded · withdrawn; Quick mode is one boolean on the proposal — T-M06-025, T-M06-001)*  | tenant | proposal_number (server-assigned); type (capex\|opex_ppa); path (with_design\|without_design\|duplicate); segment; status; currency_code (stamped at creation); system_capacity_kw + system_type; money block (cost, taxes[], incentive_amount, discount value+entered mode, client_payable); battery block (capacity_kwh, cost, chemistry); emi_enabled + emi_interest_rate; per-figure provenance tier (derived\|estimated\|assumed); marked_shared_at | draft → shared → accepted \| declined \| superseded | M06-01, M06-02, M06-06, M06-09, M06-25, M06-34, M06-44, M06-45 |
| proposal_version | V1 | 8 | Immutable, append-only, server-numbered snapshot per successful Generate; the unit of share, tracking, acceptance and tranche schedule downstream.  | tenant | version_number (server-numbered); full eleven-step field-set snapshot; computed money-block snapshot; pinned catalog_release; pinned price_book_version; pinned market_pack_version; pinned design fingerprint; change_note (mandatory at regenerate); creation_trigger (generate\|regenerate\|upgrade); indicative-disclaimer/honesty labels; PDF artifact | — (append-only, immutable) | M06-42, M06-43, M06-46, M06-47, M06-51 |
| proposal_component_line | V1 | 8 | A selected component per category on a proposal — mandatory, no lump-sum quotes; frozen immutably with each generated version.  | tenant | category (panel\|inverter\|cable\|electrical\|structure\|battery); brand (locked); model; count; per-type spec fields (warranties, capacities, types); description (≤110 chars); resolution provenance (tenant_override\|tenant_item\|platform_item\|custom); provenance tier; certification-scheme compliance; frozen version ref | draft-editable → version-frozen | M06-27, M06-29, M06-30, M06-31, M06-23 |
| proposal_tranche | V1 | 8 | Payment-term row (label + percentage + due-on stage) totalling 100% at Generate; the accepted version's rows become the project's collection schedule. *(ruled: each version copies its tranche rows at Generate, each with its due stage — T-M06-025, T-M06-009)*  | tenant | label; percentage; order; due_on_stage (version-frozen — the row's own copy of the canonical stage, mandatory before the Generate Σ=100.00 check passes); source_template_ref (provenance only — records which tranche_template_line seeded the row; never read to resolve due-ness, since the template is tenant-mutable and archivable); frozen version ref | draft-editable → version-frozen | M06-13, M06-23, M07-62, M11-09, M11-11 |
| task | V1 | 6 | The follow-up task every module's automation feeds; fills My Day; overdue derived from due date, never stored. *(status vocabulary and transitions never enumerated — M07-05)*  | tenant | assignee (named person, never a pool); kind (follow_up\|site_visit\|call\|custom); due_date; status (set unenumerated); provenance_rule (on auto-created); lead ref | — (status vocabulary unenumerated; overdue derived) | M07-05, M07-06, M07-07, M06-55 |
| agent_config_version | V1 | 6 | Versioned-append voice-agent configuration; publishing creates a new version; queued calls and call records pin the version that governed them. | tenant | version id; name/voice/tone; offered agent languages (subset of six); opening_line + fallback_line; hand-over rules ('asks to stop' non-removable); calling window (narrower than pack floor only); max_attempts; enabled + live triggers; discount_enable; negotiation_enable | draft → published (append-only) | M07-09..M07-15, M07-22, M07-23, M07-34 |
| knowledge_base_section | V1 | 6 | One of eight fixed structured sections of owner-authored agent knowledge; seeded at tenant creation; mutable with its own change history. *(change-history granularity unstated; calls pin config version only — §M07.4, M07-26)*  | tenant | section_key (closed set of eight); content per agent language; seeded-from-market-default marker; change history | — (mutable, historized) | M07-16, M07-17, M07-19, M07-20, M07-26 |
| unanswered_question | V1 | 6 | Question the agent could not answer, captured as a pattern with asked-count; owner's one-tap answer writes into the named section. *(pattern-normalization identity for asked_count matching unspecified — M07-18)*  | tenant | question pattern; asked_count; section guess; answer + answering owner; answer_path (one_tap\|edited) | captured → answered | M07-18, M07-20, M07-58 |
| call_queue_entry | V1 | 6 | The one visible place scheduled voice automation lives — nothing dials that was never queued; pins config version, persists gate verdicts. *(uniqueness per lead or per lead+number; post-dial states unstated — M07-35)*  | tenant | lead ref (one entry per lead across triggers); trigger reasons[]; scheduled not-before (window-shifted); callback consent evidence (timestamped); pinned agent_config_version; attempt count vs configured max; persisted gate verdict when blocked; allowance-blocked marker; cancellation record (actor, cancelled-by-off) | queued → blocked \| cancelled \| dialed (post-dial states unstated) | M07-30, M07-33..M07-37 |
| call_record | V1 | 6 | The call ledger — every call, human and agent, inbound and outbound, always written; lands on the lead's single timeline. *(missed-call log: distinct record type or a view over this ledger? — M07-38/50) · (does it pin routing-policy and IVR-flow versions, or only agent config? — M07-44/47)*  | tenant | direction + actor; typed outcome; interest signal; summary (original agent read retained); transcript (hard floor); recording + consent flag; language; opener version + AI-question answer; agent_config_version ref; IVR-traversal markers; duration; metered minutes | — (written once: completed \| dropped \| failed) | M07-24, M07-25, M07-32, M07-38, M07-39, M07-49, M07-57 |
| agent_review_item | V1 | 6 | Owner review-queue item emitted by a rep's correction of an agent call; only explicit owner promotion reaches the knowledge base. | tenant | source call ref; corrected outcome/summary; correcting actor; KB promotion (owner-only explicit act) | emitted → owner-reviewed (promotion explicit) | M07-25, M07-26 |
| handoff_record | V1 | 6 | Pinned context written once at every agent-to-human handoff; records reason, target, outcome and which delivery path ran. | tenant | pinned context (summary, intent, sentiment, collected fields); transcript pointer; handoff reason; target descriptor (kind + ref, plus the user actually resolved at ring time where one answered; kind vocabulary open — §8 ring groups); outcome; path_run (warm\|cold_push\|fallback) | — (pinned once at handoff) | M07-42, M07-43, M07-44, M07-45 |
| routing_policy_version | V1 | 6 | Routing and escalation rules as versioned-append tenant data — ordered condition→action rules, chains with timeouts, mandatory terminal fallback. Block 6 writes v1 as the platform-seeded default (§5.0 seeded-default law; contents in §5.8); the *Routing Rules Editor* is the second writer, V2, and is what widens the condition vocabulary and allows multi-level chains and tenant ordering. *(one home for the M07-11 hand-over set — agent_config_version or routing_policy_version; §M07.8 says both edit the same tenant data) · (the seeded chain's per-level ring timeout has no PRD value — §8)*  | tenant | version (append-only); origin (platform_seed \| tenant_edit); ordered rules (condition → action); escalation chains (levels, per-level timeouts; single-level at launch per §M07.8); level target descriptor (kind + ref, resolved through user_presence at ring time; kind vocabulary open — §8); mandatory terminal fallback (callback queue \| voicemail) | — (append-only versions) | M07-11, M07-44, M07-46, §M07.8 |
| user_presence | V1 | 6 | Per-user routing availability is a manual toggle in v1: available · busy · off, with an optional until-time. Ring groups and chains read it (M07-46's own wording). The toggle lives on the V1 shell (`SCR-SHELL-01`), so this row's V1 status never depended on how a ring destination is modelled — and how one is modelled is open at §8. | tenant | user ref; state (available\|busy\|off); optional until-time | — | M07-44, M07-46, M07-47 |
| ivr_flow_version | V1 | 6 | The tenant's inbound call flow as versioned configuration — greeting, menu, business-hours branches; published whole; in-flight calls keep their version. Block 6 writes v1 as the platform-seeded default — greeting, no menu keys, fallback route only (§5.8); the *IVR Flow Editor* is V2 and is what makes the menu, greeting text and business-hours branches tenant-authored. *(the seeded greeting's source — a market-pack key or the published agent_config_version's opening_line — is undecided; §8)*  | tenant | version; status; origin (platform_seed \| tenant_edit); ordered menu items (key → destination; empty in the seeded default, which is block 6's choice); destination kind (ai_agent \| human \| voicemail — M07-47's own three; how *human* resolves is open at §8); business-hours switch (within pack floor); per-language greeting text; fallback route (mandatory — never hang-up by omission, §M07.9) | draft → published | M07-47, M07-50, §M07.9 |
| telephony_number | V1 | 6 | The tenant's voice identity: platform-provisioned outbound origin plus optional BYO inbound forwarding with provisioning status machine. The `platform` row is provisioned server-side — instant, no screen, the only outbound origin; the `byo_forwarding` kind and its status machine are written only by the *Number Provisioning Wizard*, V2, and stay null until it ships.  | tenant | kind (platform\|byo_forwarding); number; BYO status (BYO rows only); failure reason + retry (BYO rows only) | active on provisioning (platform); requested → verifying → active \| failed (BYO, V2) | M07-51, M07-52, M07-53 |

### 2.9 Customer link

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| customer_link | V1 | 8 | Named, tokenised, per-contact customer-facing link — the deal's customer identity across proposal, progress and handover phases; holds no phase state itself. *(deal reference: lead only, or also a project reference? — F5-19, M08-46) · (design share identity vs per-recipient links: one root or replacement?)*  | tenant | label (tenant-authored, never translated); lead ref (the deal); contact ref (optional, where known); status; scope set (view proposal; respond; view progress; view handover pack); server-assigned unguessable URL identity; mint/re-mint/revoke attribution (who, when) | active → revoked ('expired' survives only for tokens minted before links became permanent) | F5-19, F5-20, F5-21, F5-22, F5-26, F5-30, F5-75, F5-76, F5 §F5.3 |
| link_token | V1 | 8 | Individually revocable token instance serving a customer_link; re-mint issues a fresh token, both may serve concurrently unless regenerate-with-revoke. *(whether tokens minted since links became permanent carry any expiry field is open; link-vs-token split declared engineering — F5-22/75)*  | tenant | owning link ref; scopes carried; per-scope lifetime (view: permanent-until-revoked; respond: ends with phase); legacy expiry horizon (tokens minted before links became permanent only); revoked flag; revoked-at moment | active → revoked \| expired (legacy only) | F5-22, F5-75, F5-76, F5 §F5.11 |
| link_event | V1 | 8 | Append-only event stream on a link: opened / section viewed / accepted / negotiate requested / declined; deliberately PII-thin while reading. *(stored business events vs analytics-only boundary unresolved — F5-27, F5 §F5.1)*  | customer | link ref; event type (opened / section viewed / accepted / negotiate requested / declined); moment; device class (opens only — the sole device data allowed); section (section-viewed only); duration (section-viewed only) | — (append-only) | F5-27, F5-28, F5-29, F5-31, DOC04.link-events |
| acceptance_record | V1 | 8 | One-time attribution snapshot written the moment the customer taps Accept — the sole acceptance evidence of record; server re-validates before writing. *(proposal_version and contact references in the attribution snapshot unsettled — F5-26/46/47)*  | customer | link ref; contact ref; accepted proposal-version pin (storage open — F5-46 omits, F5-47 validates); challenge outcome incl. the tenant's OTP-at-accept setting state; network address of accepting session; user agent; accepted-at moment | — (written once, never a running collection) | F5-43, F5-44, F5-46, F5-47 |
| customer_question | V1 | 8 | Customer question asked via the link's every-phase Ask affordance; becomes tenant notification + lead timeline entry; the reply is a call. | customer | link ref; lead ref (timeline target); question text (customer-authored, never translated or altered); phase asked in; moment; acknowledgement state | submitted → received/acknowledged (state persists on the page) | F5-52, F5-53, F5-56, F5 §F5.7 |
| callback_request | V1 | 8 | Customer-requested callback from the link — the recorded, timestamped consent the requested-callback calling lane requires; in V1 it raises a call task for the named person (owner ruling 2026-11-13) and feeds M07's queue once voice returns. | customer | link ref; request moment (the timestamped consent); customer-named time (optional, may sit outside lawful window); phase requested from; window-shift outcome (scheduled lawful moment the page states) | requested → scheduled (window-shifted where no time named) | F5-54, F5-11, M07-33 |

### 2.10 Projects, payments & collections

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| project | V1 | 4 | Post-Won status/documents/money tracker, created atomically by the won transition; supplies facts to customer link, M11, M12, M13. *(per-phase 'named person with a phone number' has no source field — F5-55/73) · (demo-instance marker unmodeled on instantiated rows — 8.1, M01-27)*  | tenant | project_number (server-assigned, natural key); stage; stage_entered_at; segment; cancellation_reason; market_pack_version_pin; proposal_version_in_force_ref; system_size_kw; system_value (tenant currency — the M07-62 typed final value captured at Won); expected_install_date (required at Won — M07-62); commissioning_artifact_refs | WON → MATERIAL_ORDERED → DISPATCHED → INSTALLATION → ELECTRICAL_METERING → UTILITY_INSPECTION → COMMISSIONED → INCENTIVE_CLAIMED → HANDED_OVER; CANCELLED terminal from any stage | M08-02..05, M08-07, M08-08, M08-48, M08-51, M08-52 |
| project_blocker | V1 | 4 | Wait-attribution sub-state riding any stage: who is waited on, why, since when; feeds F5 and M13.  | tenant | party (closed set utility\|customer\|material\|company); reason (internal); reason_class (published); wait_start_date; expected_until; cleared_by; cleared_at; attributed_utility_key (a value from pack.formats.utilities) | active → cleared (explicit act only) | M08-20..25, M08-28, M08-29 |
| document_checklist_item | V1 | 4 | One document-checklist row seeded at creation from the pack per segment; the rows collectively define handover. | tenant | pack_row_key (pack label ref); status; verified_by; verified_at | pending → uploaded → verified | M08-05, M08-30..32, M08-34 |
| project_document_file | V1 | 4 | A file attached to a checklist row; replace retains history; verified files form the handover pack.  | tenant | checklist_item_ref; uploaded_by; uploaded_at; replaced_retained_flag | current → replaced (retained, never deleted) | M08-31, M08-46, M08 §M08.5 |
| installation_checklist_step | V1 | 4 | Execution state of the design's derived work order plus marked manual additions: tick, evidence, attribution; no commercial figure.  | tenant | derived_step_ref (design phase/step/build order); manual_flag; title (manual only); ticked_by; ticked_at; done_by_text (free text); evidence_photo_refs | unticked → ticked (ticks survive design changes) | M08-41..43, M08-45 |
| project_stage_transition | V1 | 4 | Append-only stage-history event: forward and backward moves with dates; the basis of days-in-stage and the customer link's stage history  | tenant | project ref; from_stage; to_stage; moved_at; moved_by; backward_flag | — (append-only) | M08-11, M08-14, M08-29 |
| project_assignment | V1 | 4 | Names a person on a project — the only row F2.M08.project-visibility's Own-projects and Assigned-job-only cells can resolve over; without it the crew preset whose whole premise is reaching exactly one job resolves to the whole tenant. | tenant | project_ref; person_ref (user_account); role_on_project (coordinator \| crew_member); assigned_at; assigned_by | — (append-only, per the suite's attribution posture: an ended assignment is a new row, never an edit or a delete) | M08-18, M08-41..43, M08-45, F2 §F2.5-M08, F2-20 |
| commissioning_artifact | V1 | 4 | Commissioning fact retained as data at handover (certificates, as-built references, system facts) so future O&M attaches without re-collection  | tenant | project ref; artifact_kind; file/document ref; system_facts | — (retained at handover) | M08-48 |
| project_tranche | V1 | 5 | One part of a project's price, made once at Mark won from the accepted proposal version's payment plan (else the company's default payment terms, `tranche_template_line`) and never re-typed; a later version put in force replaces the unpaid parts (§4.10); state and what is still owed are read from the ledger and the stage history, never stored. | tenant | project_id; position (unique per project); label; share_basis_points (0–10000); amount_minor; due_on_stage (never `cancelled`); source (`payment_terms` \| `proposal_version`); created_at; waived_at + waived_by + waive_reason (all or none) | upcoming → due → part_received → received (derived); waived terminal (the one UPDATE) | M11-08..14, M11-49, M08-35, M08-36 |
| project_payment | V1 | 5 | Append-only ledger, one per project: every payment a person recorded and every reversal of one; the receipt is this entry rendered. Its receipt photo (stored after the save) and its receipt PDF (made on first ask) are `file` rows whose subject is the payment — no entry ever points at one. *(Finance 'receipts waiting to be recorded' queue has no backing entity — M11-54)* | tenant | project_id; tranche_id; kind (`payment` \| `reversal`); amount_minor (> 0 on a payment, < 0 on a reversal); mode (market pack's rails); reference + reference_key (spaces and dashes gone — one UTR typed two ways is one payment; checked for reuse); received_on; receipt_number (server-assigned from the tenant counter, payments only); reverses_id + reason (reversals only, at most one per payment); recorded_at; recorded_by; creation_key + creation_fingerprint | — (append-only: SELECT + INSERT only for `app_user`) | M11-34, M11-36..42, M11-46 |
| tranche_request_share | V1 | 5 | Each hand-off of a part's pay message — the customer's chat, the share sheet, the clipboard — that the person then said went out (*Yes, sent*): "Shared by <name> · <date>"; never a delivery. | tenant | tranche_id; shared_at; shared_by | — (append-only) | M11-24, M11-26 |
| collections_settings | V1 | 5 | How the company's customers pay it: its own UPI ID and the payee name a UPI app shows, from which the domain builds an exact-amount `upi://pay` request (not offered above the pack's `upiRequestLimit`; bank transfer to the business profile's account instead — never a second copy). One row per company, owner-edited. | tenant | tenant_id (PK); upi_id; payee_name; updated_at; updated_by | — (upserted; every change audited) | M11-17, SCR-M11-04 |

### 2.11 Field workforce & HR-lite

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| field_visit | V2 | V2 — M09 | A planned stop — place, window, assignee, reason — plus unplanned stops; distinct from M04's survey visit.  | tenant | employee_ref; origin_ref (lead/survey_visit/project); planned_place_anchor; planned_window; reason; status; outcome; could_not_complete_reason; unplanned_flag; rescheduled_to_ref; actual_arrival_at; actual_departure_at | planned → completed \| could_not_complete \| rescheduled (forward-only) | M09-26..32 |
| check_in_record | V2 | V2 — M09 | The presence record ("I am here / I am done here"), for every employee on every tier; retained as a business record. *(anchor polymorphism unenumerated; unplanned stops may need site rows — M09-19/32/49)*  | tenant | employee_ref; anchor_ref (site-or-visit); check_in_at; check_in_position; accuracy_radius; provenance_tier=measured; check_out_at; check_out_position; elapsed (derived); closed_by; note; prompted_origin (geofence/unprompted) | checked_in → checked_out | M09-18, M09-19, M09-21..24, M09-57 |
| attendance_record | V2 | V2 — M09 | One self-marked day start and day end per person per tenant-timezone day; the field half of the M10 register. | tenant | employee_ref; day (tenant-tz); day_start_at (server, untiered); day_end_at (server); marked_by (self) | — | M09-35, M09-37, M09-39, M09-40, M09-71 |
| attendance_correction | V2 | V2 — M09 | Append-only correction to an attendance record; original stays readable, visible to the subject. | tenant | attendance_record_ref; corrected_value; reason (mandatory); author_ref; corrected_at | — | M09-38, M09-70 |
| employee_tracking_state | V2 | V2 — M09 | Per-employee tracked-seat toggle — the one seat-counting exception (DD7); default off, EPC-Owner-only, metered by M12.  | tenant | employee_ref (unique); tracked (default off); toggle_event_history (actor, subject, at, direction); employee_notified_state | untracked → tracked (Owner toggle only, reversible) | M09-04, M09-10..15, M09-65 |
| location_position | V2 | V2 — M09 | One point of a tracked seat's GPS stream inside the tracking window; sole basis of live map, route, playback. | tenant | employee_ref; captured_at; position; accuracy_radius; provenance_tier=measured; age_of_fix (derived) | — | M09-42, M09-44..46, M09-48, M09-55, M09-57 |
| geofence | V2 | V2 — M09 | A radius around a place the product already holds; prompts, never acts, never creates a place. *(anchors wider than site — confirmed addresses and corrected sites may not materialise — M09-49)*  | tenant | site_ref (anchor); radius (per-site override of tenant default); created_by | — | M09-49, M09-50, M09-53, M09-70 |
| geofence_crossing_event | V2 | V2 — M09 | Server-evaluated fence crossing by a tracked employee, recorded as an event of the fence, distinct from person acts. | tenant | geofence_ref; employee_ref; direction (enter/exit); evaluated_at (server) | — | M09-51..53, M09-56 |
| employee_record | V2 | V2 — M10 | The people-side view of the M01 user: one record per employee, created at invite, persisting after deactivation; SME-weight facts only. *(manager/team mapping home undecided — employee_record vs tenant_membership; M10-32, F2 §F2.5-M10) · (parent is user_account or tenant_membership? multi-tenant case unaddressed — M10-03, M01-18) · (prepared-offboard and offboard-sweep records: stored or ephemeral? — M10-18/19/22)*  | tenant | phone_e164 (natural key, mirrors M01); user_account_ref; status (invited/active/deactivated); job_title; date_joined; work_city_location; emergency_contact_name; emergency_contact_phone; manager_ref | invited → active → deactivated | M10-03, M10-06..08, M10-10, M10-31 |
| leave_request | V2 | V2 — M10 | Request-and-decision record: any employee requests own leave; HR/Admin or Owner decides; terminal per request. *(whole-vs-part days and overlapping approved requests unstated — M10-27, M10.5)*  | tenant | employee_ref; date_range; leave_type_ref; note (optional); status; decider_ref (named — self-approval visible); decided_at | requested → approved \| declined (terminal) | M10-27 |
| leave_type | V2 | V2 — M10 | Tenant-configured leave labels, market-neutral; one default label until configured; tenant data, one value as written (F3-10). *(vocabulary table shape: retirement, rename behaviour unspecified — M10-27, F3-10)*  | tenant | label (per-language, F3-10) | — | M10-27 |
| employee_document | V2 | V2 — M10 | Per-employee document (contract, certification, identity doc): type-labelled, optional expiry; replace retains prior file; narrowest-read object in M10. *(expiry lead-time setting's owning module unstated — M01 settings vs M10-local)*  | tenant | employee_ref; type_label_ref; file_ref (prior-file trail); upload_date; uploader_ref; expiry_date (attention, never enforcement) | — | M10-35, M10-36, M10-38, M10-39 |
| employee_document_type | V2 | V2 — M10 | Tenant-configurable document type label vocabulary; tenant data, one value as written (F3-10). *(vocabulary table shape: retirement, rename behaviour unspecified — M10-35, F3-10)*  | tenant | label (per-language, F3-10) | — | M10-35 |
| register_holiday | V2 | V2 — M10 | Tenant-declared holiday rendered on the HR attendance register; separate data with separate consequences from the calling-window holiday calendar (tenant_holiday, F1-50) | tenant | holiday_date; label (per language) | — | M10-28, M10-23 |

### 2.12 Platform services

| Entity | V | Block | Purpose | Owner | Key fields | Lifecycle | PRD refs |
|---|---|---|---|---|---|---|---|
| audit_log_entry | V1 | 0 | Append-only tenant audit record — who, what, when — written with the causing change, covering the F2-22 checklist including blocked attempts and platform-staff reads. *Built by `T-FPLAT-004` (migration 0004), which settled the three that were open: the platform-staff actor is `actor_kind` beside a `user_account` `actor_ref`; the polymorphic subject is the `subject_kind` + `subject_ref` pair `notification` and `file` share; analytics events are never rows here (`T-M13-011` owns their store). No `retention_tier` column — every entry stays in this one table and the archive move is its own task. Not partitioned. (data-rights request records: stored entity or support tooling plus audit? — F1-24/56)*  | tenant | event_type (F2-22 checklist, a pgEnum grown module-wise); actor_kind (tenant_user \| platform_staff) + actor_ref (a user_account id for both, no FK); occurred_at; subject_kind + subject_ref (the suite's one polymorphic pointer, no FK); change_payload (old→new; discount amount + who; agent-config version id); blocked; sender_name (connected-channel payment-request sends, T-M11-009's) | written, then never changed — no UPDATE or DELETE grant exists | F2-22, F2-23, F2-24, F2-19, M11-07 |
| notification_type | V1 | 0 | One row of the product-wide notification registry — complete day one, extended only by registration; no unregistered notification can exist. Product data, never tenant settings. *Settled by `T-FPLAT-018`: ONE taxonomy, five members — `sales`, `delivery`, `payments`, `team`, `billing` — derived from what raises a type, so mutes and centre filters read the same set and `F6-12`'s grouping is not a vocabulary at all (records group by type and subject within a day; whether a type groups is its urgency).*  | platform | type_key (natural key: proposal_opened, agent_escalation, follow_up_due, payment_due, lead_unassigned_24h, dashboard/agent monthly summaries, …); raising_module; recipient_rule (persona + scope, or self); channel_set (in-app always; push flag; dunning family + pack stack); grouping_class; urgency_class (immediate \| standard) | — | F6-05, F6-10, F6-11, F6-12, F6-13, M13-21, M13-45 |
| notification | V1 | 0 | The per-recipient notification record — source of truth for inbox and badge (push best-effort); a pointer to a real subject record with monotonic read state. *(polymorphic subject_ref representation and merge re-pointing open — F6-02/16) · held delivery is settled by `T-FPLAT-018` (migration 0009): `push_due_at` beside `push_sent_at`, a due TIME rather than a state, set at emit and never moved · (per-device push tokens still unmodeled — `T-FPLAT-067`)*  | tenant | type_key; recipient_user_ref; subject_ref (polymorphic deep link); title + body (materialized in recipient language at emit, never re-translated); read_state; push_sent_marker; emitted_at; batch_summary_count | unread → read (up only; nothing un-reads) | F6-02, F6-06, F6-07, F6-08, F6-12, F6-16, F6-19 |
| notification_preference | V1 | 0 | A per-user push mute for one notification type-group. Push only — never the in-app record, never Owner billing/compliance events. *Built by `T-FPLAT-018` (migration 0009). The un-mutable set is the `billing` GROUP for a holder of the EPC Owner preset, refused at write and disregarded at push — `F6-15` names a class and not its members, and every M12 row addresses the Owner, so the group is the list. Its sibling `notification_settings` (migration 0010) holds the company's quiet window — its own table, because `tenant` is SELECT-only to `app_user`; no row means the market's default, derived from the pack, so no number is stored. Both tables are specified in full on that ticket, which is where an entity's fields now live.*  | tenant | user_ref; type_group; push_muted (boolean); natural key user × type_group | — | F6-15 |
| target | V1 | 6 | The optional monthly dashboard goal — the one sanctioned dashboard write. Goal only; actuals derive from proposals/payments at read time. *(goal unit/metric never declared — money implied by 'signed value vs target' — M13-17/14)*  | tenant | scope (tenant \| per-user); scope_user_ref (when per-user); month; goal_value (unit unstated — money implied, tenant currency); natural key scope + month | — | M13-02, M13-17, M13-31 |
| home_preset_ladder | V1 | 6 | The fixed preset-precedence ladder ordering the twelve persona presets for home-screen composition — a product constant whose order is data, never tenant configuration. *(table-vs-constant open — M13-10)*  | platform | preset_ref (one of twelve, unique); ladder_position (unique, per M13-10 order EPC Owner … Installation Team Member) | — | M13-09, M13-10 |

## 3. Relationship Matrix

A relationship appears once, in the domain of its child (reference-holding) entity. Required? = the child needs the parent. N:M rows name their junction entity in the Relationship column. Tenant scoping rows are omitted unless the tenant is the true business parent.

### 3.2 Market framework & localization

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|

(dnd_scrub_entry has no PRD-grounded business parent: it is a per-phone-number platform cache; its platform-wide vs per-tenant/market boundary is an open question below.)

### 3.3 Platform billing & entitlements

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| tenant | holds | subscription | 1:N | yes | Never deleted — every state retains all data indefinitely; reactivation creates a NEW row, so history accumulates | — |
| subscription | logs transitions as | subscription_state_history | 1:N | yes | Append-only; never deleted | — |
| plan | is priced per currency and cycle by | plan_price | 1:N | yes | PRD silent; old rows stay resolvable for the invoices that billed them | — |
| market_pack_version | publishes its priceBook rows as (pack.priceBook) | plan_price | 1:N | yes | The book rides the pack version; repricing reaches a company at its next paid period, never retroactively | F1-27 |
| plan_price | bills | subscription | 1:N | no (trialing has no billed row until conversion) | PRD silent | — |
| tenant | carries current effective limits as | entitlement | 1:N | yes | Recomputed in place; PRD silent on deletion | — |
| tenant | receives audited grants as | entitlement_override | 1:N | yes | PRD silent; audit coverage implies retention | — |
| tenant | meters billable usage in | usage_event | 1:N | yes | Append-only ledger; no purge rule stated | — |
| tenant | records nightly storage gauge as | storage_gauge_snapshot | 1:N | yes | PRD silent | — |
| subscription | is invoiced per cycle by | subscription_invoice | 1:N | yes | Issued invoices immutable, never regenerated, exportable in every billing state | — |
| subscription_invoice | itemizes | invoice_line | 1:N | yes | Immutable with the issued invoice | — |
| subscription | collects charges as | subscription_payment | 1:N | yes | PRD silent; money-path discipline implies retention | — |
| subscription_payment | triggers issue of | subscription_invoice | 1:1 | no (failed-charge invoice shape open — see open questions) | PRD silent | — |
| subscription_invoice | is refunded via | credit_note | 1:1 | yes (a credit note always names its invoice) | Statutory artefact; immutability implied by document posture | — |
| tenant | authorizes platform charging via | payment_mandate | 1:N | yes | PRD silent; only gateway references exist locally | — |
| market_pack | supplies collection rails for | payment_mandate | 1:N | yes | PRD silent | F1-40, F1-41 |
| subscription | escalates non-payment / trial nudges through | dunning_event | 1:N | yes | History retained and readable on the billing screen | — |
| market_pack | parameterizes tax scheme of | subscription_invoice | 1:N | yes | Pack updates never change already-issued invoices | — |

### 3.4 Tenant configuration, catalog & rates

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| market_pack | supplies base BOM rates | pack_rate_entry | 1:N | yes | Pack content is versioned (F1-11); never deleted from under a tenant | — |
| tenant_membership | shows its person by | member_photo | 1:0..1 | no (initials when absent) | One photo per company membership (`SCR-M01-09` ruling 16), a pointer at a confirmed file of that company stored against the person's own `user_account`; clearing it deletes the pointer, never the file row | M01-14 |

### 3.5 CRM & marketing

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| customer | raises | lead | 1:N | yes | No lifecycle state deletes a lead; sole removal is the F2 delete capability; erasure = anonymisation preserving dedupe (F1-57); merge re-points to survivor | M02-02, M02-07, M02-60 |
| customer | carries additional contacts | contact | 1:N | yes | Merge re-points contacts to survivor; otherwise PRD silent | M02-34, M02-60 |
| contact_role_label | labels | contact | 1:N | yes | PRD silent | M02-34 |
| customer | refers new business via | referral | 1:N | yes (only an existing customer produces a linked row) | PRD silent; rows retained as the base a future credits ledger would reference | M02-16, F5-72 |
| lead | is attributed as referred by | referral | 1:1 | yes | PRD silent | M02-16, F5-72 |
| lead | has timeline entries | activity | 1:N | optional (anchoring lead-vs-customer open) | Append-only: nothing edits or deletes an entry; correction is a new entry | M02-35, M02-11 |
| customer | anchors timeline stream | activity | 1:N | optional | Append-only, never deleted; merge re-points to survivor; tombstone keeps the trail | M02-35, M02-60, M02-61 |
| project | anchors the one polymorphic project timeline | activity | 1:N | no | Append-only, never deleted | M08-16, M08-17 |
| lead | has assignment history | lead_assignment | 1:N | yes | Append-only; attribution survives user deactivation (F2-20) | M02-30 |
| lead | logs funnel and R9 moves as | lead_stage_transition | 1:N | yes | Append-only; a reopen is a new row, never a rewrite of the close; no lead state ever deletes, and merge re-points rows to the survivor so cycle-time reads never drift | M02-49, M02-56, M02-60, M13-24 |
| user_account | named as assigner/assignee in | lead_assignment | 1:N | yes | Attribution preserved after deactivation (F2-20) | M02-30 |
| user_account | currently owns | lead | 1:N | no (unassigned is an R9 state) | Deactivated assignee's leads reassigned via M01 guard-rail; history stays attributed | M02-28, M02-30, M02-50 |
| lead_import | created | lead | 1:N | no | Imported rows never rolled back for other rows' failures; PRD silent on import-record removal | M02-21, M02-18 |
| customer | absorbs merged tombstones (survivor ← losers) | customer | 1:N | no | Tombstone never deleted; merge irreversible; provably touches no money | M02-59..63 |
| customer | duplicate_link (pairwise duplicate linkage; grain follows the open customer-vs-lead ambiguity) | customer | N:M | no | Resolved only by merge; never auto-merged | M02-12, M02-66 |
| message_template | is content-class parent of (no second template system) | campaign_template | 1:N | no | PRD silent | M03-40, M01-55 |
| user_account | owns/authored | campaign | 1:N | yes | PRD silent | M03-08, M03-28 |
| channel_connection | carries sends of | campaign | 1:N | yes | Disconnection stops new sends only; never rewrites a completed campaign's report | M03-08, M03-27, M03-28 |
| campaign_template | provides content for | campaign | 1:N | no (only where the channel requires a registered template) | Edit re-enters draft/submitted while approved version stays usable; campaign never loses ability to send | M03-39, M03-40, M03-21 |
| campaign | produces per-recipient sends | campaign_send | 1:N | yes | Nothing sent is ever un-sent; completed report permanent, survives archival | M03-04, M03-13 |
| customer | targeted as recipient by | campaign_send | 1:N | yes (grain customer-vs-contact-vs-lead open) | Opt-out never deletes the record or changes stage/owner/pipeline position | M03-04, M03-10, M03-47 |
| contact | holds messaging consent ledger | consent_record | 1:N | optional (messaging-class rows) | Compliance trail; opt-outs honored suite-wide permanently; PRD gives no deletion path | M03-34, M03-46 |
| customer | carries calling-consent state | consent_record | 1:N | optional (voice/DND-class rows) | Do-not-call irreversible without the customer's say-so; erasure anonymises PII, ledger retained | F1-58, F1-36, M02-37 |
| customer | suppressed for channel class | suppression_entry | 1:N | yes | Permanent until customer reverses; no campaign-level override; never deletes the record | M03-47, M03-11 |
| campaign | produced capture | lead_capture_record | 1:N | no (open Q: organic/standing-form captures may lack a campaign) | Campaigns that sent are archived never deleted, so attribution never dangles | M03-31, M03-08 |
| lead | carries capture records | lead_capture_record | 1:N | yes | Merge re-points captures to survivor so campaign counts never drift | M03-32, M03-30 |
| channel_connection | connects | lead_capture_form | 1:N | yes | Permission revoked while live: capture stops, received submissions kept, channel shows action needed | M03-23, M03-24, M03-33 |
| lead_capture_form | submissions arrive as | lead_capture_record | 1:N | no | PRD silent beyond never-drop-without-trace (failures go to capture_failure) | M03-24, M03-32, M03-36 |
| campaign | logs failed captures | capture_failure | 1:N | no | PRD silent; posture is nothing captured is discarded | M03-36 |
| channel_connection | logs failed captures | capture_failure | 1:N | yes | Post-disconnection arrivals recorded with that reason, never dropped | M03-36, M03-29 |
| campaign | tags links with | campaign_link | 1:N | yes | PRD silent; campaign archival (never deletion) keeps attribution resolvable | M03-35, M03-08 |

### 3.6 Site & survey

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| lead | acquires | site | 1:N | yes | No lead state ever deletes; PRD silent on site deletion — survey history hangs off it forever | 03 §2, M04-61, M09-49 |
| market_pack_version | supplies the utility a site selects (a value validated against pack.formats.utilities) | site | 1:N | no | A value, not a foreign key; packs are versioned, directory entries never hard-coded; PRD silent otherwise | F1-53 |
| site | has survey identity | survey | 1:1 | yes | Never deleted — versions under it are immutable and readable forever | M04-01, M04-57, F4-14 |
| lead | originates and scopes | survey | 1:N | no | PRD silent; visibility follows the lead/site scope, no separate visibility domain | M04-61, F2-12–F2-14, §M04.1 |
| survey | has versions | survey_version | 1:N | yes | Versioned-append: never overwritten, never deleted; prior versions readable forever | F4-14, F4-25, M04-57 |
| survey_version | supersedes | survey_version | 1:1 | no | Immutable chain; superseded version keeps tile, result, photographs as evidence | M04-37, M04-57, F4-25 |
| site | is visited by | survey_visit | 1:N | yes | PRD silent; cancellation is a forward-only state, never a deletion | M04-32, M04-59, M04-60, F4-17 |
| user_account | is assigned | survey_visit | 1:N | yes | Reassignment supported; users deactivated never deleted so attribution survives | M04-38, M04-60, OV-31 |
| survey_visit | reschedules into successor | survey_visit | 1:1 | no | Both visits retained; could-not-complete reason stays on the earlier visit | M04-58 |
| survey_visit | produces | survey_version | 1:1 | no | PRD silent; the produced version follows versioned-append retention | M04-60 |
| survey_version | carries | survey_gap | 1:N | yes | Waived gap keeps waiver, author and reason forever; a later visit makes a new version, never edits the gap | M04-30, M04-31 |
| user_account | owns (responsible person) | survey_gap | 1:N | yes | Users deactivated never deleted; gap history stays attributable | M04-31, OV-31 |
| survey_visit | visit_gap_agenda_entry (pulls open gaps onto the visit agenda) | survey_gap | N:M | no | PRD silent; re-pull history on reschedule not pinned | M04-32, M04-58 |
| survey_version | attaches | survey_photograph | 1:N | yes | Never moved between versions; earlier versions keep photographs forever; device eviction never touches the server copy | M04-54, M04-55, M04-56 |
| file | holds the bytes of | survey_photograph | 1:1 | yes | The photograph row keeps tag, source, capture group and obstruction pin; the file row keeps bytes, size, checksum and store reference. Device eviction never touches either server row; the local original is never pruned before server confirmation | M04-54, M04-55, F4-21 |
| roof_obstruction | is pinned by | survey_photograph | 1:N | no | PRD silent (obstructions removable only before submit) | M04-46, M04-54 |
| survey_version | records | roof_obstruction | 1:N | yes | Removable before submit ("editor, not a log"); immutable after submit | M04-46 |
| user_account | authored | quarantined_submission | 1:N | yes | Preserved for recovery and badged, never discarded | F4-21, M04-62 |

### 3.7 Design studio

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| lead | holds design variants of | design | 1:N | yes | Design delete confirms and states what is removed; retention PRD silent | — |
| design | duplicated_from (variant lineage) | design | 1:N | no | Lineage kept and visible; copy fully independent: it starts with the source's drawing — roofs, things, panels, the site's answers — and takes no approval, no ticks, and not the company's own photo or plan (`T-M05-004`) | — |
| survey_version | is pinned survey input of | design | 1:N | no — V2-onward: no survey exists in V1, so the pin is null, and a null pin is neither staleness nor a block | Superseding never rewrites the design; nothing auto-applied. The review-needed marker and draft-send block stay live, but they can only fire for a design that actually pinned a version | M04-63/64, M04-66 |
| catalog_release | is pinned by | design | 1:N | yes | Archived items never break references; releases stay resolvable | M01-42/43, F8-14 |
| price_book_version | is pinned by | design | 1:N | yes | Versions kept forever — sent outputs keep their rate version (F8-15) | F8-14/15 |
| market_pack_version | supplies pinned rules to | design | 1:N | yes | Packs versioned, never removed (F1-11); PRD silent otherwise | F8-14 |
| design | pins | design_picture | 1:N | no | Immutable once pinned, kept with the design. A design drawn on Google's picture or a blank grid has none | M04-10, M04-53, DOC07.map-tile-pinned |
| design_picture | is imagery reference of (V2 — when M04 lands) | survey_version | 1:N | no | Optional forward reference: a survey version REFERENCES the design's picture instead of owning it. Required? = no, so it never gates V1 — a picture with no survey behind it is the normal V1 case, and a survey version with no picture is legal | M04-10 |
| catalog_item | is selected component of (panels / inverters / batteries / small inverters and optimisers) | design | 1:N | no | Any number of inverters, and more than one model, in one design (owner, 2026-12-22, `T-M05-006`); each model's facts are copied in; discontinued/out-of-stock flags in design; nothing silently swaps; archived refs never break | — |
| design | derives (re-emitted, not stored) | bom_line | 1:N | yes | Re-derived on every emit; excluded lines kept visible priced zero, never deleted | — |
| design | receives (append-only) | design_signoff | 1:N | yes | Append-only — never deleted or rewritten (F8-26/27) | — |
| design_signoff | return carries | signoff_comment | 1:N | yes | PRD silent; ≥1 comment required per return, zero-comment returns refused | — |

### 3.8 Proposals, sales execution & voice

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| lead | is quoted by | proposal | 1:N | yes | PRD silent — leads are flagged/lost, never deleted; drafts resumable from the lead | M06-05, M06-25, M06-58 |
| design | pre-fills and prices (Path A) | proposal | 1:N | no | Never cascades — a design edit flags staleness by fingerprint comparison, never mutates versions | M06-02, M06-03, M06-46, M06-47 |
| bom_line | feeds computed money (Path A; value flow snapshotted into version money block, no stored line ref) | proposal | 1:N | no | PRD silent; BOM detail internal, never customer-facing; BOM ↔ proposal figures reconcile | M06-01, M06-39 |
| proposal | generates | proposal_version | 1:N | yes | Versions never deleted or edited — sent prices kept forever; changes append a new version | M06-42, M06-43, M06-45 |
| proposal | duplicated from (self) | proposal | 1:N | no | PRD silent; duplicate never copies number, version history, share state or source client details | M06-05, M06-48 |
| proposal | selects | proposal_component_line | 1:N | yes | Battery removal removes its section stated, never silent; archived products never break references | M06-27, M06-30, M06-31 |
| proposal_version | freezes at generation | proposal_component_line | 1:N | no | Immutable with the version — never changed or deleted | M06-31, M06-42 |
| catalog_item | resolves to | proposal_component_line | 1:N | no | Archive affects pickers, never history; picker flags an archived source on next edit | M06-28, M06-31, M01-42 via M06 §4 |
| proposal | schedules payment in | proposal_tranche | 1:N | yes | PRD silent for draft rows; version-frozen rows immutable | M06-13, M06-23 |
| proposal_version | freezes at generation | proposal_tranche | 1:N | no | Immutable snapshot; accepted version's rows become the project's collection schedule (M11) | M06-13, M06-42, M07-62 |
| market_pack_version | is pinned by | proposal_version | 1:N | yes | Pack revisions never change existing versions; drafts recompute on the live pack | M06-38, M06-42, §M06.6 |
| price_book_version | is pinned by | proposal_version | 1:N | yes | Pinned, immutable; a price-book update creates a new version, never an edit (R13) | M06-42, M06-43 |
| catalog_release | is pinned by | proposal_version | 1:N | yes | Releases append-only; staleness derived by comparing pins against live | M06-42, M06-46 |
| lead | carries | task | 1:N | yes | PRD silent — tasks hide/return with the lead's snooze/wake, no deletion stated | M07-04, §M07.2 |
| user_account | is assignee of | task | 1:N | yes | PRD silent (offboarding reassigns open work) | M07-05, M07-06 |
| proposal | share auto-creates follow-up | task | 1:N | no | PRD silent | M06-55, M07-06 |
| lead | is queued for | call_queue_entry | 1:N | yes | Never silently dropped — cancellations marked and logged to the lead timeline with actor | M07-33, M07-34, M07-35 |
| agent_config_version | is pinned at queue time by | call_queue_entry | 1:N | yes | Config versions append-only, retained; queue names divergence from current | M07-14, M07-36 |
| call_queue_entry | produces dial attempts as | call_record | 1:N | no | Record always written for any completed/dropped/failed dial; blocked entries produce no call | M07-35, M07-38, M07-39 |
| lead | timelines | call_record | 1:N | yes | Recording purged at pack retention bound; transcript retained | M07-20, M07-38 |
| customer | is dialed under compliance gate; write-backs land on the record | call_record | 1:N | yes | Do-not-call irreversible without customer say-so; complaint quiet flag permanent | M07-28, M07-31, M07-40 |
| agent_config_version | answered under | call_record | 1:N | no | PRD silent (human manual calls carry no config) | M07-14, M07-38, M07-57 |
| routing_policy_version | routes (in-flight keeps starting version) | call_record | 1:N | no | Versioned-append; v1 is the platform seed, so a policy always exists and this edge is never unresolvable — whether the ref is *stored* on the record is still open (§8) | M07-44 |
| ivr_flow_version | routes inbound (in-flight finishes on starting version) | call_record | 1:N | no | Versioned-append; v1 is the platform seed, so every inbound call resolves a flow that carries a fallback route; whether the ref is stored on the record is still open (§8) | M07-47, M07-49 |
| telephony_number | carries | call_record | 1:N | no | PRD silent (per-tenant number named as a call field) | OV-37 glossary voice fields, M07-51 |
| call_record | correction emits | agent_review_item | 1:N | yes | PRD silent | M07-25, M07-26 |
| call_record | hands to human via | handoff_record | 1:N | yes | PRD silent; pinned once at handoff time | M07-42, M07-45 |
| user_account | is target of | handoff_record | 1:N | no | Optional by construction: the handoff stores a target *descriptor* (kind + ref) and the terminal fallback has no human target (how a group destination is modelled is open — §8) | M07-44, M07-45, M07-46 |
| knowledge_base_section | collects and receives answers for | unanswered_question | 1:N | no | PRD silent (section is a guess until answered into the named section) | M07-18 |
| user_account | declares availability via | user_presence | 1:1 | yes | PRD silent | M07-46 |

### 3.9 Customer link

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| lead | carries named links for its contacts (the "deal reference") | customer_link | 1:N | yes | Never deleted or silently revoked: a cancelled deal's link keeps serving the honest state (§F5.3, M08-51); never revoked over money or billing state (F5-23, F5-24); PRD silent on hard deletion | F5-19, F5-20, F5-26 |
| contact | is the named recipient of | customer_link | 1:N | no (only where the contact is known) | Contact departure: that link is revoked and a new named link minted for the successor; other links untouched (§F5.4); PRD silent on contact deletion | F5-26, F5-27, F5 §F5.4 |
| customer_link | is served by tokens | link_token | 1:N | yes | Revocation instant and absolute regardless of expiry, no propagation window (F5-76); PRD silent on removal of dead token rows | F5-22, F5-75, F5-76, F5 §F5.11 |
| customer_link | accrues append-only events | link_event | 1:N | yes | Append-only, never mutated; retention beyond the tenant-exportable audit log PRD silent (F5-79) | F5-27, F5-29, F5-31 |
| customer_link | records acceptance via | acceptance_record | 1:N | yes | One per version answered through the link — each written once, never a running collection (F5-46; owner ruling 2026-11-13: one answer per version, a newer shared version answers again); the sale's evidence — PRD silent on any deletion | F5-43, F5-46, F5-47 |
| proposal_version | is the version accepted by | acceptance_record | 1:1 | yes (stored: `proposal_version_id`, unique per version) | Sent versions pinned forever — a price change is a new version, never an edit (F5-40); PRD silent on record deletion | F5-40, F5-47 |
| contact | attributes the accepter of | acceptance_record | 1:N | yes per F5-46 attribution (unresolved for contact-less links — see open questions) | PRD silent; attribution must remain readable (append-only audit posture, F5-31) | F5-46, F5-26 |
| customer_link | receives questions via | customer_question | 1:N | yes | PRD silent | F5-52, F5-53 |
| lead | receives as timeline entry | customer_question | 1:N | yes | PRD silent (no lead state ever deletes) | F5-53, F5 §4 provides (M02) |
| customer_link | receives call requests via | callback_request | 1:N | yes | A single 'stop' ends the requested-callback lane, recorded — the row itself persists as consent evidence; PRD silent on deletion | F5-54, F5-11 |

### 3.10 Projects, payments & collections

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| lead | won transition creates | project | 1:1 | yes | Never deleted; mistaken Won corrected by cancellation with mandatory reason | M08-02, M08-03, M08-52 |
| customer | is customer of | project | 1:N | yes | PRD silent; suite never-delete posture (inherit by reference, never copy) | M08-04 |
| site | is site of | project | 1:N | no | PRD silent; empty reference stated honestly when won without survey | M08-04, M08-28 |
| design | approved design of | project | 1:1 | no | PRD silent; project may exist with no design and says so | M08-04 |
| survey | designed from | project | 1:1 | no | PRD silent; empty when won without a survey, nothing fabricated | M08-04 |
| proposal_version | accepted version in force | project | 1:1 | yes | Versions immutable; supersession moves the reference explicitly, originals stay readable | M08-04, M08-50 |
| market_pack_version | pinned at project seeding | project | 1:N | yes | Later pack version never rewrites a live project (F8 staleness law) | M08-05, M08-09, M08-30 |
| project | carries wait sub-states | project_blocker | 1:N | yes | Never expires alone; cleared explicitly; repeat blocks are separate measured waits, history retained | M08-21, M08-22 |
| project | logs stage moves as | project_stage_transition | 1:N | yes | Append-only; backward moves first-class, never rewritten | M08-11, M08-14 |
| project | is staffed by | project_assignment | 1:N | yes | Append-only; a person leaving the job is a new row, never a deletion; projects are never deleted so the staffing history stays readable | M08-18, F2 §F2.5-M08 |
| project | retains at handover | commissioning_artifact | 1:N | yes | Retained as data for future O&M attach; never deleted | M08-48 |
| market_pack_version | supplies the utility a blocker attributes (a value from pack.formats.utilities, via the site's selection) | project_blocker | 1:N | no | A value, not a foreign key; PRD silent; pack directory data (F1-53) | M08-28, F1-53 |
| project | seeds checklist rows at creation | document_checklist_item | 1:N | yes | Rows never disappear when complete; seeded once, pack-version pinned | M08-05, M08-30 |
| document_checklist_item | holds | project_document_file | 1:N | yes | Replace keeps both acts; nothing deleted; verified files form handover pack | M08-31, M08-46 |
| file | holds the bytes of | project_document_file | 1:1 | yes | Replace retains both rows on both sides; nothing deleted. The document row keeps checklist linkage, uploader and verification; the file row keeps bytes, size, checksum and store reference | M08-31, M08-46 |
| project | executes derived work order via | installation_checklist_step | 1:N | yes | Ticks and attribution survive design changes; divergence visible, never reconciled silently | M08-41, M08 §M08.7 |
| design | derives step definition of | installation_checklist_step | 1:N | no | PRD silent; manual steps carry no design reference, marked manual | M08-41 (cited) |
| project | collects on (inherited schedule) | project_tranche | 1:N | yes | Cancellation never unwinds money; receipts stay readable; refunds are reversing entries | M11-09, M11-50, M08-35, M08-53 |
| user_account | is named on jobs via | project_assignment | 1:N | yes | Users are deactivated, never deleted; attribution survives deactivation (F2-20); a deactivated person's rows stay readable and stop granting scope | F2-20, M08-18 |
| proposal_version | sets pinned terms of (the version in force, `project.proposal_version_id`) | project_tranche | 1:N | no | `source = proposal_version` marks parts copied from the version's plan; a deal won with no accepted version takes the company's payment terms (`source = payment_terms`); a later version put in force replaces only the unpaid parts, whose rows stay (`replaced_at`, `replaced_by`, `replaced_version_id`); receipts never rewritten | M11-09, M11-13, M11-14 |
| proposal_tranche | is inherited as ("same rows, never re-entered") | project_tranche | 1:1 | no | Term rows immutable per sent version (inside `proposal_version.snapshot`, no table of their own); copied (label, share, due_on_stage) at Mark won or put in force | M11-09, M08-35, M11.2 behavior |
| project_tranche | receives entries against | project_payment | 1:N | yes | Append-only: never edited, never deleted; no correction path removes an entry | M11-10, M11-36, M11-40 |
| project | owns the one ledger of | project_payment | 1:N | yes | Ledger permanent; readable on cancelled projects in every billing state | M11-40, M11-50 |
| project_payment | reverses (negative amount + `reverses_id`) | project_payment | 1:1 | no | At most one reversal per payment (unique index); both rows remain visible as a pair; totals reflect the reversal | M11-38, M11-46, M11-47 |
| file | holds the receipt photo and the receipt PDF of (subject `project_payment`) | project_payment | 1:N | no | Nothing on the payment changes: the photo is stored after the save, the PDF on the first ask; both optional | M11-37, M11-41 |
| project_tranche | records each share of its pay message in | tranche_request_share | 1:N | no | Append-only; a tap, never a delivery | M11-24, M11-26 |
| tenant | takes payments to (its own UPI ID; bank account from the business profile) | collections_settings | 1:1 | no | Owner-edited, audited; receipts unchanged by a change. No gateway connection — owner ruling 2026-11-11 | M11-17 |

### 3.11 Field workforce & HR-lite

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| user_account | is the people-side view of | employee_record | 1:N (one per tenant the person joined) | yes | Deactivate, never delete; record/documents/history persist; erasure = anonymisation with statutory carve-outs; re-invite of same phone resolves to same record | M10-03, M10-06, M10-10, M10-12 |
| employee_record | manages (flat manager mapping) | employee_record | 1:N | no | Mapping cleared at offboard; reports become unmapped and fail closed (empty team, never widening) | M10-31..34 |
| employee_record | requests | leave_request | 1:N | yes | PRD silent on deletion; suite append posture — decisions terminal per request, persist after deactivation | M10-27, M10-10 |
| leave_type | labels | leave_request | 1:N | yes | PRD silent | M10-27 |
| employee_record | holds | employee_document | 1:N | yes | Nothing deleted; replace retains prior file in trail; erasure per pack.data-rights (anonymisation, carve-outs) | M10-35, M10-38, M10-12 |
| file | holds the bytes of | employee_document | 1:1 | yes | Prior file retained in the trail as its own pair of rows; erasure anonymises per pack.data-rights and never silently deletes a file row. The document row keeps type label, uploader and expiry; the file row keeps bytes, size and checksum | M10-35, M10-38, M10-12 |
| employee_document_type | labels | employee_document | 1:N | yes | PRD silent | M10-35 |
| employee_record | assigned to | field_visit | 1:N | yes | Never deleted; reschedule closes original with history and creates the next | M09-26, M09-31 |
| lead | booked site visit becomes stop | field_visit | 1:N | no | PRD silent; visit facts travel back readable on the lead | M09-28, M02-46 (cited) |
| survey_visit | renders as surveyor's field stop | field_visit | 1:1 | no | PRD silent (adopted reading: every survey visit is a field stop, not vice versa) | M09-26, M09-29 |
| project | project site visited by | field_visit | 1:N | no | PRD silent; no project state written by field module | M09-30, M09-08 |
| field_visit | reschedule creates next | field_visit | 1:1 | no | Original closed with history, never deleted | M09-31 |
| employee_record | performs | check_in_record | 1:N | yes | Wrong-site records survive — a record of a mistake is still a record; retained beyond trail purge | M09-19, M09-57 |
| field_visit | has presence record | check_in_record | 1:N | no | Never deleted; twice-in-one-day = two records, neither overwritten | M09-19, M09-27 |
| site | checked into (site-anchored form) | check_in_record | 1:N | no | PRD silent | M09-19, M09-32 |
| employee_record | marks own day | attendance_record | 1:N | yes | Corrected by appending only; originals readable; absence never inferred from a missing row | M09-35, M09-38, M09-39 |
| attendance_record | corrected by appending | attendance_correction | 1:N | yes | Append-only; nothing edited away | M09-38 |
| employee_record | has tracking toggle | employee_tracking_state | 1:1 | yes | Toggle-off stops collection at once but never deletes what was collected | M09-10, M09-14, M09-15 |
| employee_record | produces trail while tracked in window | location_position | 1:N | yes | 90-day rolling auto-delete; stricter pack.data-rights period wins; erasure = anonymisation, never row deletion | M09-42, M09-57, M09-69 |
| site | anchors | geofence | 1:1 | yes | PRD silent; a fence never creates a place — wrong fence is an address problem in the owning module | M09-49, M09-50 |
| geofence | raises | geofence_crossing_event | 1:N | yes | PRD silent — retention bucket unstated (neither trail nor business-record list) | M09-51, M09-57 |
| employee_record | crossed by (tracked seats only) | geofence_crossing_event | 1:N | yes | PRD silent | M09-53 |

### 3.12 Platform services

| From (parent) | Relationship | To (child) | Cardinality | Required? | Delete behavior | PRD refs |
|---|---|---|---|---|---|---|
| user_account | performed (attributed actor) | audit_log_entry | 1:N | No (actor may be platform staff, F2-24) | Never deleted — append-only; attribution survives deactivation forever (users deactivated, never deleted) | F2-22, F2-24, F2-20, F2-23 |
| notification_type | classifies | notification | 1:N | Yes (no unregistered notification can exist) | PRD silent — registry is extend-only-by-registration; nothing on retiring a type | F6-05, F6-10 |
| user_account | receives | notification | 1:N | Yes (every recipient is a tenant user) | Centre keeps a bounded "practical horizon"; mark-all-read deletes nothing; facts persist on record timelines forever | F6-04, F6-16, F6-19 |
| (polymorphic subject — any module record: lead, design, tranche, invitation, project, …) | is subject of (deep link) | notification | 1:N | Yes (a notification is a pointer to a real record, never a dead announcement) | Never a dangling pointer: merge re-points to the survivor; closed/out-of-scope renders an honest landing; scope re-checked at open | F6-02, F6-16, F6 §F6.1 edge cases |
| user_account | configures push mutes as | notification_preference | 1:N | Yes | PRD silent | F6-15 |
| user_account | is the per-user scope of | target | 1:N | No (tenant-scope targets carry no user) | PRD silent | M13-17, M13-31 |
| role_preset | takes home-screen precedence via | home_preset_ladder | 1:1 | Yes (each of the twelve presets holds exactly one ladder position) | Presets can never be deleted (F2-02); ladder is fixed platform data — a re-order is a product release ("one-table change") | M13-09, M13-10, F2-02 |

## 4. ERD

The complete ERD is the set of twelve domain diagrams (4.1–4.12): every entity appears there
exactly once, and every relationship-matrix row is drawn once, in the domain of its child
entity. The 4.0 context diagram is an illustrative overlay of the spine — it repeats a subset
of those relationships (plus the implicit tenant scoping of leads) and matches the domain
diagrams edge for edge. One matrix row is not drawable as a single edge and is carried as a
footnote instead: notification's polymorphic subject (3.12).

### 4.0 Context — the spine

```mermaid
erDiagram
    TENANT ||--o{ SUBSCRIPTION : "is billed through"
    TENANT ||--o{ LEAD : "captures"
    CUSTOMER ||--o{ LEAD : "is person behind"
    LEAD ||--o{ SITE : "acquires"
    SITE ||--|| SURVEY : "is captured by"
    SURVEY ||--o{ SURVEY_VERSION : "grows versions"
    LEAD ||--o{ DESIGN : "holds design variants of"
    SURVEY_VERSION |o--o{ DESIGN : "optionally pins as survey input (V2 path)"
    DESIGN ||--o{ BOM_LINE : "derives"
    DESIGN |o--o{ PROPOSAL : "prices"
    LEAD ||--o{ PROPOSAL : "is priced by"
    PROPOSAL ||--o{ PROPOSAL_VERSION : "freezes as"
    LEAD ||--o{ CUSTOMER_LINK : "is reached through"
    PROPOSAL_VERSION ||--o| ACCEPTANCE_RECORD : "is accepted as"
    LEAD ||--o| PROJECT : "is won into"
    PROJECT ||--o{ PROJECT_TRANCHE : "collects through"
    PROJECT_TRANCHE ||--o{ PROJECT_PAYMENT : "is settled by"
    PROJECT ||--o{ PROJECT_BLOCKER : "attributes waits via"
```

### 4.2 Market framework & localization

```mermaid
erDiagram
  DND_SCRUB_ENTRY {
    string phone_e164 PK
    string dnd_registered_status
    datetime scrubbed_at
  }
```

### 4.3 Platform billing & entitlements

```mermaid
erDiagram
  PLAN {
    string tier_name PK
    int trial_days
    string included_bundles
    string capacity_ceilings
    string gateway_plan_refs
  }
  PLAN_PRICE {
    string id PK
    string plan_tier FK
    string pack_version_pin FK
    string cycle
    string currency
    decimal amount_ex_tax
    string gateway_plan_object_ref
  }
  SUBSCRIPTION {
    string id PK
    string tenant_id FK
    string plan_price_id FK
    string state
    string tier
    string cycle
    datetime entitled_until
    date billing_anchor
  }
  SUBSCRIPTION_STATE_HISTORY {
    string id PK
    string subscription_id FK
    string state_entered
    datetime entered_at
    string cause
    string actor_class
  }
  PAYMENT_MANDATE {
    string id PK
    string tenant_id FK
    string gateway_mandate_ref
    string rail
    boolean live
    datetime established_at
  }
  ENTITLEMENT {
    string tenant_id FK
    string entitlement_key
    string effective_value
    string source
    datetime recomputed_at
  }
  ENTITLEMENT_OVERRIDE {
    string id PK
    string tenant_id FK
    string kind
    string issued_by
    string reason
    datetime issued_at
  }
  USAGE_EVENT {
    string id PK
    string tenant_id FK
    string meter
    decimal quantity
    string provenance_ref
    string idempotency_key UK
    boolean billable
    datetime occurred_at
  }
  STORAGE_GAUGE_SNAPSHOT {
    string tenant_id FK
    date snapshot_date
    decimal gauge_gb
  }
  SUBSCRIPTION_INVOICE {
    string id PK
    string subscription_id FK
    string status
    string kind
    string currency
    decimal total
    string tax_breakdown
    string pdf_ref
  }
  INVOICE_LINE {
    string id PK
    string invoice_id FK
    string line_type
    decimal amount
    string meter
    decimal ledgered_units
  }
  SUBSCRIPTION_PAYMENT {
    string id PK
    string subscription_id FK
    decimal amount
    string currency
    string gateway_charge_ref
    string idempotency_key UK
    datetime occurred_at
  }
  CREDIT_NOTE {
    string id PK
    string invoice_id FK
    string scheme_artefact_type
    decimal amount
    string refund_to_source_ref
    datetime issued_at
  }
  DUNNING_EVENT {
    string id PK
    string subscription_id FK
    string rung
    string channels_used
    datetime fired_at
    datetime cleared_at
    boolean forfeiture_disclosed
  }

  TENANT ||--o{ SUBSCRIPTION : "holds"
  SUBSCRIPTION ||--o{ SUBSCRIPTION_STATE_HISTORY : "logs transitions as"
  PLAN ||--o{ PLAN_PRICE : "is priced per currency-cycle by"
  MARKET_PACK_VERSION ||--o{ PLAN_PRICE : "publishes priceBook rows as"
  PLAN_PRICE |o--o{ SUBSCRIPTION : "bills"
  TENANT ||--o{ ENTITLEMENT : "carries current limits as"
  TENANT ||--o{ ENTITLEMENT_OVERRIDE : "receives audited grants as"
  TENANT ||--o{ USAGE_EVENT : "meters usage in"
  TENANT ||--o{ STORAGE_GAUGE_SNAPSHOT : "gauges storage nightly in"
  SUBSCRIPTION ||--o{ SUBSCRIPTION_INVOICE : "is invoiced by"
  SUBSCRIPTION_INVOICE ||--o{ INVOICE_LINE : "itemizes"
  SUBSCRIPTION ||--o{ SUBSCRIPTION_PAYMENT : "collects charges as"
  SUBSCRIPTION_PAYMENT |o--o| SUBSCRIPTION_INVOICE : "triggers issue of"
  SUBSCRIPTION_INVOICE ||--o| CREDIT_NOTE : "is refunded via"
  TENANT ||--o{ PAYMENT_MANDATE : "authorizes charging via"
  MARKET_PACK ||--o{ PAYMENT_MANDATE : "supplies rails for"
  SUBSCRIPTION ||--o{ DUNNING_EVENT : "escalates non-payment through"
  MARKET_PACK ||--o{ SUBSCRIPTION_INVOICE : "parameterizes tax scheme of"
```

### 4.4 Tenant configuration, catalog & rates

```mermaid
erDiagram
  MARKET_PACK ||--o{ PACK_RATE_ENTRY : "supplies base rates"

  MESSAGE_TEMPLATE {
    string template_key
    string language
    string body_with_variables
    string origin
  }
  INTEGRATION_CREDENTIAL {
    string kind
    string encrypted_secret
    string last4_display
    string probe_status
  }
  LEAD_CHANNEL_SETTING {
    string channel_key
    string availability
    boolean enabled
  }
  PACK_RATE_ENTRY {
    string item_key
    string size_step
    decimal unit_rate
  }
```

### 4.5 CRM & marketing

```mermaid
erDiagram
  CUSTOMER {
    string phone_e164 "dedupe path, NOT unique - M02-12"
    string name
    string preferred_language
    boolean do_not_call_flag
    string merge_status
    string merged_into FK
  }
  CONTACT {
    string name
    string phone_e164
    string role_label FK
    boolean is_primary
  }
  CONTACT_ROLE_LABEL {
    string label UK
  }
  REFERRAL {
    string referring_customer FK
    string referred_lead FK
    datetime created_at
  }
  LEAD {
    string source
    string segment
    string stage
    string lifecycle_state
    string prior_stage
    string owner_ref FK
    money estimated_value
    date snooze_wake_date
  }
  ACTIVITY {
    string kind
    string actor_type
    string actor_ref
    datetime capture_time
    int server_apply_order
    text body
  }
  LEAD_ASSIGNMENT {
    string assigned_by FK
    string assigned_to FK
    datetime assigned_at
    int open_lead_count_snapshot
    string reason
  }
  LEAD_IMPORT {
    string file_name
    string run_by FK
    datetime run_at
    int total_rows
    int duplicate_count
    string progress_state
  }
  CONSENT_RECORD {
    string contact_ref FK
    string customer_ref FK
    string channel_class
    string consent_type
    string state
    string opt_in_source
    datetime recorded_at
  }
  SUPPRESSION_ENTRY {
    string customer_ref FK
    string channel_class
    string reason
    datetime recorded_at
  }
  CAMPAIGN {
    string name
    string channel_connection FK
    string owner_ref FK
    string state
    datetime scheduled_time
    string pause_reason
    boolean archived_flag
  }
  CAMPAIGN_TEMPLATE {
    string channel_binding
    string registration_state
    string rejection_reason
  }
  CAMPAIGN_SEND {
    string campaign FK
    string recipient_customer FK
    string state
    string failure_reason
    string excluded_reason
  }
  CAMPAIGN_LINK {
    string opaque_token UK
    string campaign FK
    string tenant_external_tag
  }
  LEAD_CAPTURE_RECORD {
    string lead FK
    string campaign FK
    string channel
    datetime arrival_time
    string dedupe_outcome
  }
  CAPTURE_FAILURE {
    string campaign FK
    string channel_connection FK
    text payload
    string failure_reason
    datetime received_at
  }
  LEAD_CAPTURE_FORM {
    string channel_connection FK
    string field_definitions
    string branding
  }
  CHANNEL_CONNECTION {
    string channel_type
    string identity
    string connection_state
    string registration_state
    string action_needed_reason
    string credential_masked
  }
  CUSTOMER ||--o{ LEAD : "raises"
  CUSTOMER ||--o{ CONTACT : "carries contacts"
  CONTACT_ROLE_LABEL ||--o{ CONTACT : "labels"
  CUSTOMER ||--o{ REFERRAL : "refers via"
  LEAD ||--o| REFERRAL : "attributed as referred by"
  LEAD |o--o{ ACTIVITY : "timeline entries"
  CUSTOMER |o--o{ ACTIVITY : "anchors stream"
  PROJECT |o--o{ ACTIVITY : "anchors timeline stream"
  LEAD ||--o{ LEAD_ASSIGNMENT : "assignment history"
  LEAD_STAGE_TRANSITION {
    string lead_ref FK
    string move_kind
    string from_value
    string to_value
    datetime moved_at
    string moved_by
    string cause
  }
  LEAD ||--o{ LEAD_STAGE_TRANSITION : "logs funnel and R9 moves as"
  USER_ACCOUNT ||--o{ LEAD_ASSIGNMENT : "assigner and assignee"
  USER_ACCOUNT |o--o{ LEAD : "currently owns"
  LEAD_IMPORT |o--o{ LEAD : "created"
  CUSTOMER |o--o{ CUSTOMER : "merged into survivor"
  DUPLICATE_LINK {
    string record_a_ref FK
    string record_b_ref FK
    string origin
    string resolution_state
  }
  CUSTOMER ||--o{ DUPLICATE_LINK : "is linked duplicate via"
  MESSAGE_TEMPLATE |o--o{ CAMPAIGN_TEMPLATE : "is content-class parent of"
  USER_ACCOUNT ||--o{ CAMPAIGN : "owns"
  CHANNEL_CONNECTION ||--o{ CAMPAIGN : "carries sends of"
  CAMPAIGN_TEMPLATE |o--o{ CAMPAIGN : "provides content for"
  CAMPAIGN ||--o{ CAMPAIGN_SEND : "produces"
  CUSTOMER ||--o{ CAMPAIGN_SEND : "targeted recipient"
  CONTACT |o--o{ CONSENT_RECORD : "messaging consent ledger"
  CUSTOMER |o--o{ CONSENT_RECORD : "calling consent state"
  CUSTOMER ||--o{ SUPPRESSION_ENTRY : "suppressed for class"
  CAMPAIGN |o--o{ LEAD_CAPTURE_RECORD : "produced capture"
  LEAD ||--o{ LEAD_CAPTURE_RECORD : "carries captures"
  CHANNEL_CONNECTION ||--o{ LEAD_CAPTURE_FORM : "connects"
  LEAD_CAPTURE_FORM |o--o{ LEAD_CAPTURE_RECORD : "submissions arrive as"
  CAMPAIGN |o--o{ CAPTURE_FAILURE : "logs failures"
  CHANNEL_CONNECTION ||--o{ CAPTURE_FAILURE : "logs failures"
  CAMPAIGN ||--o{ CAMPAIGN_LINK : "tags links with"
```

### 4.6 Site & survey

```mermaid
erDiagram
    LEAD ||--o{ SITE : "acquires"
    SITE ||--|| SURVEY : "has survey identity"
    LEAD |o--o{ SURVEY : "originates and scopes"
    SURVEY ||--|{ SURVEY_VERSION : "has versions"
    SURVEY_VERSION |o--o| SURVEY_VERSION : "supersedes"
    SITE ||--o{ SURVEY_VISIT : "is visited by"
    USER_ACCOUNT ||--o{ SURVEY_VISIT : "is assigned"
    SURVEY_VISIT |o--o| SURVEY_VISIT : "reschedules into"
    SURVEY_VISIT |o--o| SURVEY_VERSION : "produces"
    SURVEY_VERSION ||--o{ SURVEY_GAP : "carries"
    USER_ACCOUNT ||--o{ SURVEY_GAP : "owns"
    VISIT_GAP_AGENDA_ENTRY {
        string survey_visit_ref FK
        string survey_gap_ref FK
    }
    SURVEY_VISIT ||--o{ VISIT_GAP_AGENDA_ENTRY : "builds agenda via"
    SURVEY_GAP ||--o{ VISIT_GAP_AGENDA_ENTRY : "is pulled via"
    SURVEY_VERSION ||--o{ SURVEY_PHOTOGRAPH : "attaches"
    ROOF_OBSTRUCTION |o--o{ SURVEY_PHOTOGRAPH : "is pinned by"
    SURVEY_VERSION ||--o{ ROOF_OBSTRUCTION : "records"
    USER_ACCOUNT ||--o{ QUARANTINED_SUBMISSION : "authored"

    SITE {
        string address
        string location_pin
        string lead_ref FK
        string utility_key
    }
    SURVEY {
        string site_ref FK
        int latest_version_no
        string version_kept_notice
    }
    SURVEY_VERSION {
        string survey_ref FK
        int version_no
        string supersedes_ref FK
        string mode
        string status
        string roof_origin_path
        string remote_unreliable_mark
        int open_gap_count
    }
    SURVEY_VISIT {
        string site_ref FK
        string assigned_surveyor_ref FK
        datetime scheduled_at
        string status
        string could_not_complete_reason
        string reschedule_successor_ref FK
        string produced_version_ref FK
    }
    SURVEY_GAP {
        string survey_version_ref FK
        string gap_type
        string resolution_state
        string owner_ref FK
        string waive_reason
        string what_was_established
    }
    SURVEY_PHOTOGRAPH {
        string survey_version_ref FK
        string tag
        string source
        string obstruction_pin_ref FK
        string capture_group
        string upload_status
    }
    ROOF_OBSTRUCTION {
        string survey_version_ref FK
        string obstruction_type
        string height_provenance_tier
    }
    QUARANTINED_SUBMISSION {
        string author_ref FK
        boolean badged_for_attention
        string preserved_payload
    }
```

### 4.7 Design studio

```mermaid
erDiagram
  DESIGN {
    string design_id PK
    string lead_ref FK
    string duplicated_from FK
    string status
    int server_version
    string fingerprint_5layer
    string pinned_versions_set
    boolean is_recommended
  }
  PINNED_TILE {
    string tile_id PK
    string design_ref FK
    date imagery_capture_date
    string coordinate_mapping
    string provider_ref
  }
  BOM_LINE {
    string line_key PK
    string design_ref FK
    string category
    string confidence_tier
  }
  DESIGN_SIGNOFF {
    string signoff_id PK
    string design_ref FK
    string decision
    string decided_by
    string pinned_design_version
    string pinned_fingerprint
  }
  SIGNOFF_COMMENT {
    string comment_id PK
    string signoff_ref FK
    string pinned_target
    string resolution_state
  }
  LEAD ||--o{ DESIGN : "holds design variants of"
  DESIGN |o--o{ DESIGN : "duplicated from"
  SURVEY_VERSION |o--o{ DESIGN : "is pinned survey input of"
  CATALOG_RELEASE ||--o{ DESIGN : "is pinned by"
  PRICE_BOOK_VERSION ||--o{ DESIGN : "is pinned by"
  MARKET_PACK_VERSION ||--o{ DESIGN : "supplies pinned rules to"
  DESIGN ||--o{ PINNED_TILE : "pins"
  PINNED_TILE |o--o{ SURVEY_VERSION : "is imagery reference of (V2)"
  CATALOG_ITEM |o--o{ DESIGN : "is selected component of"
  DESIGN ||--o{ BOM_LINE : "derives re-emitted"
  DESIGN ||--o{ DESIGN_SIGNOFF : "receives append-only"
  DESIGN_SIGNOFF ||--o{ SIGNOFF_COMMENT : "return carries"
```

The drawing is one stored document per design, `design_document` (`0072`), saved whole on each change
and counted by its version: the roofs, the things on and round them, and the panels on them. Its shape
is `packages/domain/src/studio/document.ts`, read by `packages/contracts/src/studio/document.ts`; a
part a release adds is read one release before any studio writes it. Panels are kept as rows, never one
by one, with each panel model's facts copied in, so a design never changes when the catalog does.
The steel under them is the document's optional `steel` key (`T-M05-005`): the frames a person chose,
with every number the maker used copied in, what a hand changed on each row (leg lines in metres along
the row, so they ride with it), and what a person said of each roof's floor, its walkways and its
pergolas. The steel itself is worked out each time and never stored. Its sections and their weight a
metre are market facts (`pack.formats.steel`), so there is no profile table: no company edits them, and
the studio reads them without a call. A company's own frames are the tenant table `steel_frame` (`0078`):
the frame as `jsonb` (its limits inside it, once), its name, a `version` a change names (`If-Match`), who
signed it, their number, the day and the member who typed them (all or none, never blank, `0079`), and
`archived_at` — never deleted. A design copies a frame whole, so nothing done to the row moves a design
that took it. The steel's price is the price book's one `per_kg_steel` rate of a version.
The wiring is the document's optional `wiring` key (`T-M05-006`): the models of its inverters, batteries,
small inverters and optimisers with the facts the maker used copied in, each box with its place, and each
string as runs of panels by the row's id and the panels' numbers in it. An id is given once (`lastBox`,
`lastString`), so a deleted string's id never comes back (a person reads its place in the list, 1 to n). The
cable's way, the fuses, the breakers and the earth are worked out each time and never stored; only what a
person changed is: a bent cable or its size (`bends`), a moved board (`boards`), a moved earth pit (`pits`).
What stands on the ground keeps its own place on each picture (`shiftBy`). Every act on a row brings the strings along in the same change (`packages/domain/src/studio/wiring-follow.ts`), whichever step
it comes from. The rules it is checked by are market facts (`pack.formats.wiring`).

### 4.8 Proposals, sales execution & voice

**As built (migrations `0065`, `0069`; `packages/db/src/schema/proposal.ts`).** The diagram below
is the logical model; the store differs in these places. A proposal's component lines, payment
parts and timeline are not tables: they live inside the proposal's one field set (`proposal.field_set`)
and are frozen whole inside `proposal_version.snapshot` — so `PROPOSAL_COMPONENT_LINE` and
`PROPOSAL_TRANCHE` have no table, and a project's schedule is copied from the accepted version's
snapshot. Both jsonb values are versioned envelopes (`FieldSetEnvelope`, `VersionSnapshotEnvelope`),
read only through `fieldSetOf` / `versionSnapshotOf` in `@raylinea/domain`: a key a later build
added reads with its default, and a schema version newer than the build is refused. The proposal's
type and path are fields of that set, not columns; a draft is edited on `revision`. A version's four
pins are one `pins` value (`InputPins`). `proposal_version` and `proposal_share` are append-only
ledgers (SELECT and INSERT for `app_user`); `proposal` takes DELETE only for a draft discarded before
its first Generate. The proposal number is the company counter's integer (`PRP-0042` is its
rendering), null until the first Generate. `proposal` also carries the position its lists read —
latest and shared version, the answer, the first open, the payable — each written by the act that
appends its record. `proposal_share`, `saved_part` (the company's cable, electrical and structure
parts; each change an audit entry, `saved_parts.*`, `0069`) and the global `energy_estimate` (the
energy source's twelve monthly yields per kWp for a point) and `energy_plane_yield` (its year for one
tilt and direction at a point, `0076`), both readable reference data, are tables the diagram does not
draw; nor are the studio's weather tables (`0077`, readable reference data): `site_weather` (what an
outside source answered for a place, the pin rounded to 0.1°, kept a year), `storm_point` (IBTrACS's
cyclone tracks since 1980, by one-degree cell), `coastline` (OpenStreetMap's coast in cells at two
levels) and `weather_table_load` (when each of those two was last loaded, `0079`). The lead gains its
site (address, area, district), its sanctioned load and its supply phase; the proposal template gains
its cover picture.

```mermaid
erDiagram
  PROPOSAL {
    string proposal_number PK
    string lead_ref FK
    string design_ref FK
    string type
    string path
    string status
    string currency_code
    datetime marked_shared_at
  }
  PROPOSAL_VERSION {
    int version_number PK
    string proposal_ref FK
    string catalog_release_pin FK
    string price_book_version_pin FK
    string market_pack_version_pin FK
    string design_fingerprint_pin
    string change_note
    string creation_trigger
  }
  PROPOSAL_COMPONENT_LINE {
    string proposal_ref FK
    string frozen_version_ref FK
    string catalog_item_ref FK
    string category
    string brand_model
    int count
    string resolution_provenance
    string provenance_tier
  }
  PROPOSAL_TRANCHE {
    string proposal_ref FK
    string frozen_version_ref FK
    string label
    decimal percentage
    int order_index
    string due_on_stage
    string source_template_ref
  }
  TASK {
    string lead_ref FK
    string assignee_ref FK
    string kind
    date due_date
    string status
    string provenance_rule
  }
  AGENT_CONFIG_VERSION {
    int version PK
    string status
    string offered_languages
    string opening_line
    string handover_rules
    string calling_window
    int max_attempts
  }
  KNOWLEDGE_BASE_SECTION {
    string section_key PK
    string content_per_language
    bool seeded_from_default
  }
  UNANSWERED_QUESTION {
    string question_pattern
    int asked_count
    string section_guess FK
    string answer
    string answer_path
  }
  CALL_QUEUE_ENTRY {
    string lead_ref FK
    string trigger_reasons
    datetime scheduled_not_before
    int pinned_config_version FK
    int attempt_count
    string gate_verdict
    string cancellation_record
  }
  CALL_RECORD {
    string lead_ref FK
    string customer_ref FK
    string direction_actor
    string outcome
    string transcript
    string language
    int config_version_ref FK
    decimal metered_minutes
  }
  AGENT_REVIEW_ITEM {
    string call_ref FK
    string corrected_outcome
    string correcting_actor
    bool promoted_to_kb
  }
  HANDOFF_RECORD {
    string call_ref FK
    string target_kind
    string target_user_ref FK
    string reason
    string pinned_context
    string outcome
    string path_run
  }
  ROUTING_POLICY_VERSION {
    int version PK
    string origin
    string ordered_rules
    string escalation_chains
    string level_target_kind
    string terminal_fallback
  }
  USER_PRESENCE {
    string user_ref FK
    string state
    datetime until_time
  }
  IVR_FLOW_VERSION {
    int version PK
    string status
    string origin
    string menu_items
    string destination_kind
    string greetings_per_language
    string fallback_route
  }
  TELEPHONY_NUMBER {
    string number PK
    string kind
    string byo_status
    string failure_reason
  }
  LEAD ||--o{ PROPOSAL : "is quoted by"
  DESIGN |o--o{ PROPOSAL : "pre-fills and prices Path A"
  BOM_LINE |o..o{ PROPOSAL : "feeds computed money snapshot"
  PROPOSAL ||--o{ PROPOSAL_VERSION : "generates"
  PROPOSAL |o--o{ PROPOSAL : "duplicated from"
  PROPOSAL ||--o{ PROPOSAL_COMPONENT_LINE : "selects"
  PROPOSAL_VERSION |o--o{ PROPOSAL_COMPONENT_LINE : "freezes at generation"
  CATALOG_ITEM |o--o{ PROPOSAL_COMPONENT_LINE : "resolves to"
  PROPOSAL ||--o{ PROPOSAL_TRANCHE : "schedules payment in"
  PROPOSAL_VERSION |o--o{ PROPOSAL_TRANCHE : "freezes at generation"
  MARKET_PACK_VERSION ||--o{ PROPOSAL_VERSION : "is pinned by"
  PRICE_BOOK_VERSION ||--o{ PROPOSAL_VERSION : "is pinned by"
  CATALOG_RELEASE ||--o{ PROPOSAL_VERSION : "is pinned by"
  LEAD ||--o{ TASK : "carries"
  USER_ACCOUNT ||--o{ TASK : "is assignee of"
  PROPOSAL |o--o{ TASK : "share auto-creates follow-up"
  LEAD ||--o{ CALL_QUEUE_ENTRY : "is queued for"
  AGENT_CONFIG_VERSION ||--o{ CALL_QUEUE_ENTRY : "pinned at queue time"
  CALL_QUEUE_ENTRY |o--o{ CALL_RECORD : "produces dial attempts"
  LEAD ||--o{ CALL_RECORD : "timelines"
  CUSTOMER ||--o{ CALL_RECORD : "dialed under compliance gate"
  AGENT_CONFIG_VERSION |o--o{ CALL_RECORD : "answered under"
  ROUTING_POLICY_VERSION |o--o{ CALL_RECORD : "routes"
  IVR_FLOW_VERSION |o--o{ CALL_RECORD : "routes inbound"
  TELEPHONY_NUMBER |o--o{ CALL_RECORD : "carries"
  CALL_RECORD ||--o{ AGENT_REVIEW_ITEM : "correction emits"
  CALL_RECORD ||--o{ HANDOFF_RECORD : "hands to human via"
  USER_ACCOUNT |o--o{ HANDOFF_RECORD : "is target of"
  KNOWLEDGE_BASE_SECTION |o--o{ UNANSWERED_QUESTION : "collects and answers"
  USER_ACCOUNT ||--o| USER_PRESENCE : "declares availability via"
```

### 4.9 Customer link

**As built (migrations `0066`, `0068`; `packages/db/src/schema/customer-link.ts`).** A link's address is a
`link_token` row holding the hash of its secret; the link itself holds no `url_identity`. The
customer's own link is named by `customer_link.for_customer`, never by a missing contact — a link
named for someone the customer record does not hold carries no contact either; one active link per
deal is the customer's, and one per contact. `link_event`, `acceptance_record`, `customer_question`
and `callback_request` are append-only ledgers. Neither
carries an expiry or a per-scope lifetime: a respond scope's life is read from the deal's phase.
`link_event` also names the version the page was serving and the customer's words on a change
request or a decline. `acceptance_record` is one per VERSION (`T-F5-008`), and names its token and
proposal. A stored `customer_question` is a received one, so it holds no state column;
`callback_request` holds the time named and the moment the call falls due.

```mermaid
erDiagram
    LEAD ||--o{ CUSTOMER_LINK : "carries named links"
    CONTACT |o--o{ CUSTOMER_LINK : "named recipient of"
    CUSTOMER_LINK ||--|{ LINK_TOKEN : "is served by"
    CUSTOMER_LINK ||--o{ LINK_EVENT : "accrues append-only events"
    CUSTOMER_LINK ||--o{ ACCEPTANCE_RECORD : "records acceptance via"
    PROPOSAL_VERSION ||--o| ACCEPTANCE_RECORD : "is version accepted by"
    CONTACT |o--o{ ACCEPTANCE_RECORD : "attributes accepter of"
    CUSTOMER_LINK ||--o{ CUSTOMER_QUESTION : "receives questions via"
    LEAD ||--o{ CUSTOMER_QUESTION : "timeline entry on"
    CUSTOMER_LINK ||--o{ CALLBACK_REQUEST : "receives call requests via"

    CUSTOMER_LINK {
        string link_id PK
        string url_identity UK "server-assigned, unguessable"
        string label "tenant-authored, customer never sees"
        string lead_id FK
        string contact_id FK "optional"
        string status "active | revoked | expired-legacy"
        string scope_set "closed 4-scope vocabulary"
        string mint_attribution "who, when; re-mint and revoke too"
    }
    LINK_TOKEN {
        string token_id PK
        string link_id FK
        string scopes
        string per_scope_lifetime "view permanent; respond ends with phase"
        datetime legacy_expiry "tokens minted before links became permanent"
        boolean revoked
        datetime revoked_at
    }
    LINK_EVENT {
        string event_id PK
        string link_id FK
        string event_type "opened | section_viewed | accepted | negotiate_requested | declined"
        datetime moment
        string device_class "opens only"
        string section "section_viewed only"
        int duration "section_viewed only"
    }
    ACCEPTANCE_RECORD {
        string acceptance_id PK
        string link_id FK
        string contact_id FK
        string proposal_version_id FK "storage open F5-46 vs F5-47"
        string challenge_outcome "incl. tenant OTP setting state"
        string network_address
        string user_agent
        datetime accepted_at
    }
    CUSTOMER_QUESTION {
        string question_id PK
        string link_id FK
        string lead_id FK
        string question_text "untranslated, unaltered"
        string phase_asked_in
        datetime moment
        string acknowledgement_state
    }
    CALLBACK_REQUEST {
        string request_id PK
        string link_id FK
        datetime requested_at "timestamped consent"
        datetime customer_named_time "optional"
        string phase_requested_from
        datetime scheduled_lawful_moment "window-shift outcome"
    }
```

### 4.10 Projects, payments & collections

**As built, from block 8 (migrations `0065`–`0067`, `0070`).** `project.proposal_version_id` names
the version in force — the accepted one at Mark won, or a later accepted one a person puts in force.
Putting a later version in force keeps every paid part and replaces the unpaid ones: a replaced
`project_tranche` keeps its row, marked `replaced_at`, with who put the new version in force
(`replaced_by`) and the version its plan belonged to (`replaced_version_id`), so the earlier plan
stays readable; every reader of the schedule takes the parts whose mark is null. The project gains
the installation day's facts the customer is told (start time, duration, disturbance), and its crew
one lead (`project_crew_member.is_lead`).

```mermaid
erDiagram
  PROJECT {
    string project_number PK
    string customer_ref FK
    string proposal_version_in_force_ref FK
    string market_pack_version_pin FK
    string stage
    datetime stage_entered_at
    string segment
    string cancellation_reason
  }
  PROJECT_BLOCKER {
    string project_ref FK
    string party
    string reason_class
    date wait_start_date
    date expected_until
    datetime cleared_at
    string attributed_utility_key
  }
  DOCUMENT_CHECKLIST_ITEM {
    string project_ref FK
    string pack_row_key
    string status
    string verified_by
    datetime verified_at
  }
  PROJECT_DOCUMENT_FILE {
    string checklist_item_ref FK
    string uploaded_by
    datetime uploaded_at
    boolean replaced_retained
  }
  INSTALLATION_CHECKLIST_STEP {
    string project_ref FK
    string derived_step_ref FK
    boolean manual_flag
    string title
    string ticked_by
    string done_by_text
  }
  PROJECT_TRANCHE {
    string project_id FK
    int position
    string label
    int share_basis_points
    money amount_minor
    string due_on_stage
    string source
    datetime waived_at
    string waive_reason
  }
  PROJECT_PAYMENT {
    string project_id FK
    string tranche_id FK
    string kind
    money amount_minor
    string mode
    string reference_key
    date received_on
    string file_id FK
    int receipt_number
    string reverses_id FK
    string recorded_by
  }
  TRANCHE_REQUEST_SHARE {
    string tranche_id FK
    datetime shared_at
    string shared_by
  }
  COLLECTIONS_SETTINGS {
    string tenant_id PK
    string upi_id
    string payee_name
    string updated_by
  }
  PROJECT_STAGE_TRANSITION {
    string project_ref FK
    string from_stage
    string to_stage
    datetime moved_at
    boolean backward_flag
  }
  COMMISSIONING_ARTIFACT {
    string project_ref FK
    string artifact_kind
    string file_ref
  }
  LEAD ||--o| PROJECT : "won transition creates"
  PROJECT ||--o{ PROJECT_STAGE_TRANSITION : "logs stage moves as"
  PROJECT_ASSIGNMENT {
    string project_ref FK
    string person_ref FK
    string role_on_project
    datetime assigned_at
    string assigned_by
  }
  PROJECT ||--o{ PROJECT_ASSIGNMENT : "is staffed by"
  USER_ACCOUNT ||--o{ PROJECT_ASSIGNMENT : "is named on jobs via"
  PROJECT ||--o{ COMMISSIONING_ARTIFACT : "retains at handover"
  CUSTOMER ||--o{ PROJECT : "is customer of"
  SITE |o--o{ PROJECT : "is site of"
  DESIGN |o--o| PROJECT : "approved design of"
  SURVEY |o--o| PROJECT : "designed from"
  PROPOSAL_VERSION ||--o| PROJECT : "accepted version in force"
  MARKET_PACK_VERSION ||--o{ PROJECT : "pinned at seeding"
  PROJECT ||--o{ PROJECT_BLOCKER : "carries wait sub-states"
  PROJECT ||--o{ DOCUMENT_CHECKLIST_ITEM : "seeds checklist rows"
  DOCUMENT_CHECKLIST_ITEM ||--o{ PROJECT_DOCUMENT_FILE : "holds"
  PROJECT ||--o{ INSTALLATION_CHECKLIST_STEP : "executes work order via"
  DESIGN |o--o{ INSTALLATION_CHECKLIST_STEP : "derives step definition of"
  PROJECT ||--o{ PROJECT_TRANCHE : "collects on"
  PROPOSAL_TRANCHE ||--o| PROJECT_TRANCHE : "is inherited as"
  PROJECT_TRANCHE ||--o{ PROJECT_PAYMENT : "receives entries against"
  PROJECT ||--o{ PROJECT_PAYMENT : "owns ledger of"
  PROJECT_PAYMENT |o--o| PROJECT_PAYMENT : "reverses"
  PROJECT_TRANCHE ||--o{ TRANCHE_REQUEST_SHARE : "records shares in"
  TENANT ||--o| COLLECTIONS_SETTINGS : "takes payments to"
```

### 4.11 Field workforce & HR-lite

```mermaid
erDiagram
  EMPLOYEE_RECORD {
    string phone_e164 PK
    string user_account_ref FK
    string status
    string job_title
    date date_joined
    string work_city_location
    string emergency_contact_phone
    string manager_ref FK
  }
  LEAVE_REQUEST {
    string id PK
    string employee_ref FK
    string leave_type_ref FK
    string date_range
    string status
    string decider_ref
    datetime decided_at
  }
  LEAVE_TYPE {
    string id PK
    string label
  }
  EMPLOYEE_DOCUMENT {
    string id PK
    string employee_ref FK
    string type_label_ref FK
    string file_ref
    date upload_date
    string uploader_ref
    date expiry_date
  }
  EMPLOYEE_DOCUMENT_TYPE {
    string id PK
    string label
  }
  FIELD_VISIT {
    string id PK
    string employee_ref FK
    string origin_ref
    string planned_window
    string status
    boolean unplanned
    string rescheduled_to_ref FK
  }
  CHECK_IN_RECORD {
    string id PK
    string employee_ref FK
    string anchor_ref
    datetime check_in_at
    string check_in_position
    number accuracy_radius_m
    datetime check_out_at
    string status
  }
  ATTENDANCE_RECORD {
    string id PK
    string employee_ref FK
    date day
    datetime day_start_at
    datetime day_end_at
    string marked_by
  }
  ATTENDANCE_CORRECTION {
    string id PK
    string attendance_record_ref FK
    string corrected_value
    string reason
    string author_ref
    datetime corrected_at
  }
  EMPLOYEE_TRACKING_STATE {
    string id PK
    string employee_ref FK
    boolean tracked
    string last_toggle_actor
    datetime last_toggle_at
  }
  LOCATION_POSITION {
    string id PK
    string employee_ref FK
    datetime captured_at
    string position
    number accuracy_radius_m
    string provenance_tier
  }
  GEOFENCE {
    string id PK
    string site_ref FK
    number radius_m
    string created_by
  }
  GEOFENCE_CROSSING_EVENT {
    string id PK
    string geofence_ref FK
    string employee_ref FK
    string direction
    datetime evaluated_at
  }
  REGISTER_HOLIDAY {
    date holiday_date
    string label
  }

  USER_ACCOUNT ||--o{ EMPLOYEE_RECORD : "people-side view of"
  EMPLOYEE_RECORD |o--o{ EMPLOYEE_RECORD : "manages"
  EMPLOYEE_RECORD ||--o{ LEAVE_REQUEST : "requests"
  LEAVE_TYPE ||--o{ LEAVE_REQUEST : "labels"
  EMPLOYEE_RECORD ||--o{ EMPLOYEE_DOCUMENT : "holds"
  EMPLOYEE_DOCUMENT_TYPE ||--o{ EMPLOYEE_DOCUMENT : "labels"
  EMPLOYEE_RECORD ||--o{ FIELD_VISIT : "assigned to"
  LEAD |o--o{ FIELD_VISIT : "booked visit becomes stop"
  SURVEY_VISIT |o--o| FIELD_VISIT : "renders as field stop"
  PROJECT |o--o{ FIELD_VISIT : "site visited via"
  FIELD_VISIT |o--o| FIELD_VISIT : "reschedule creates next"
  EMPLOYEE_RECORD ||--o{ CHECK_IN_RECORD : "performs"
  FIELD_VISIT |o--o{ CHECK_IN_RECORD : "has presence record"
  SITE |o--o{ CHECK_IN_RECORD : "checked into"
  EMPLOYEE_RECORD ||--o{ ATTENDANCE_RECORD : "marks own day"
  ATTENDANCE_RECORD ||--o{ ATTENDANCE_CORRECTION : "corrected by append"
  EMPLOYEE_RECORD ||--|| EMPLOYEE_TRACKING_STATE : "has tracking toggle"
  EMPLOYEE_RECORD ||--o{ LOCATION_POSITION : "produces trail"
  SITE ||--o| GEOFENCE : "anchors"
  GEOFENCE ||--o{ GEOFENCE_CROSSING_EVENT : "raises"
  EMPLOYEE_RECORD ||--o{ GEOFENCE_CROSSING_EVENT : "crossed by"
```

### 4.12 Platform services

```mermaid
erDiagram
  AUDIT_LOG_ENTRY {
    string audit_log_entry_id PK
    string event_type
    string actor_ref
    string actor_kind
    string subject_ref
    string change_payload
    boolean blocked_attempt_flag
    datetime occurred_at
  }
  NOTIFICATION_TYPE {
    string type_key PK
    string raising_module
    string recipient_rule
    string channel_set
    string grouping_class
    string urgency_class
  }
  NOTIFICATION {
    string notification_id PK
    string type_key FK
    string recipient_user_ref FK
    string subject_ref
    string read_state
    boolean push_sent_marker
    datetime emitted_at
    int batch_summary_count
  }
  NOTIFICATION_PREFERENCE {
    string notification_preference_id PK
    string user_ref FK
    string type_group
    boolean push_muted
  }
  TARGET {
    string target_id PK
    string scope
    string scope_user_ref FK
    string month
    decimal goal_value
  }
  HOME_PRESET_LADDER {
    string preset_ref PK
    int ladder_position
  }
  USER_ACCOUNT |o--o{ AUDIT_LOG_ENTRY : "performed (attributed actor)"
  NOTIFICATION_TYPE ||--o{ NOTIFICATION : "classifies"
  USER_ACCOUNT ||--o{ NOTIFICATION : "receives"
  USER_ACCOUNT ||--o{ NOTIFICATION_PREFERENCE : "configures push mutes"
  USER_ACCOUNT |o--o{ TARGET : "per-user scope of"
  ROLE_PRESET ||--|| HOME_PRESET_LADDER : "takes precedence via"
  FILE {
    string file_id PK
    string subject_kind
    string subject_ref FK
    string provider
    string external_id
    string content_type
    int byte_size
    string checksum
    string uploaded_by
    datetime uploaded_at
  }
  FILE ||--|| SURVEY_PHOTOGRAPH : "holds the bytes of"
  FILE ||--|| IMAGE_BLOB : "holds the bytes of"
  FILE ||--|| PROJECT_DOCUMENT_FILE : "holds the bytes of"
  FILE ||--|| EMPLOYEE_DOCUMENT : "holds the bytes of"
```

*(Matrix 3.12's polymorphic-subject row — any module record is the subject of a notification, deep-linked and never dangling — is not drawable as one edge; this footnote carries it.)*

## 5. Business Rules & Constraints

### 5.0 Cross-cutting laws (bind every domain)

- **One tenant, one market, one currency.** Market facts (tax, stages, checklists, rails, phone
  spec, calling rules) resolve from versioned market packs, never from constants (OV-23, F1).
- **Phone is the identity anchor on both sides**: globally unique E.164 login identity for
  `user_account` (M01-18); capture-time dedupe key for customers/leads on every channel (M02-07).
- **Deactivate, never delete.** Users, employees, catalog items, leads: terminal states, archival
  flags, merges — never row deletion. The single lawful deletion path is the data-rights erasure
  workflow (F1-24, OV-31).
- **The server owns truth**: server-assigned business identifiers and timestamps; client capture
  times are display/audit only and order nothing (F4, M08 project numbers, M09-71, M02-67).
- **Money**: every money-bearing document root stamps the tenant currency; BOM ↔ proposal ↔
  tranches ↔ payments reconcile to the currency's minor unit; a figure whose inputs moved renders
  provisional (money-never-stale, F8; 01 §9).
- **Provenance is a four-value enum** — measured / derived / estimated / assumed — carried per
  user-visible number; recorded values are untiered; energy figures also carry a source
  label (F8-01/02, OV-22).
- **Sent things never mutate.** Sent proposal versions, survey versions, sign-off records,
  catalog releases, audit entries, usage events are append-only/immutable; a change is a new
  version that may mark older outputs stale, never a rewrite (OV-41, M04-57, F8-13..15).
- **Soft-block law**: in every billing state, reads, search, dashboards, export, and customer
  links keep working; only new creations pause at caps/halted.
- **Entitlements are the only gating** — no feature flags anywhere (OV-27/28).
- **Every automated act is attributable**: audit log from the first mutation; automation lands as
  owned, dated tasks; toggle/send/override events carry actor + timestamp (F2-22, OV-13).
- **Structural adequacy is never computed** — engineer sign-off is a human, append-only record,
  and the disclaimer travels with every structure-bearing output (OV-22, M05).
- **V1 sends nothing; V1 composes.** No tenant has a connected messaging channel in V1, so every
  transactional moment takes the transactional lane's composed copy-paste fallback and no surface claims delivery.
  A time-triggered push with no pull equivalent (`F5-68`, `M02-47`, `M02-48`) is a person's task in
  V1, never an automated send. `channel_connection` and the campaign lane arrive with M03 (V2).
- **No second seat count.** `employee_tracking_state` is the only place the product counts people
  (DD7, M09).
- **Survey is an alternative capture path, never the studio's input.** The V1 studio draws its own
  roof in Step 2 — which is precisely why M04 went V2 (owner ruling). No V1 capability may
  require a survey entity; every reference from a V1 entity into the survey domain is optional and
  null until M04 lands, and an absent survey is never staleness, never a gate and never a gap
  (M04-04/05).
- **Configuration a V1 path reads is platform-seeded, never assumed.** Where the surface that
  authors a piece of tenant configuration is a V2 screen but a V1 path reads the data, the TABLE is
  V1 and the block that provisions the tenant writes a platform-seeded default row of the same shape
  a tenant would author; the V2 editor is the second writer, never the first. `message_template`
  (block 1 seeds the key list; the M01 editor is V2) and the voice trio — default routing policy,
  default IVR flow, platform telephony number (§5.8) — both take this path. A V1 read of a row that
  nothing authors is the defect this law exists to prevent (§M07.8 "the routing layer's seed",
  M07-11, M07-47, M07-51).

### 5.2 Market framework & localization

- Packs are platform-authored, never tenant-editable; statutory-floor items can only be narrowed by tenant config (shorter window, extra holidays), never widened — no override flag, no support-side bypass. (F1-12, F1-17, F1-36)
- An absent voice ruleset hard-disables outbound voice — never a permissive default. pack.subsidy may be `none`; an empty certification-scheme set means no badges and no gates — never an error. (F1-16, F1-14, F1-19)
- Pack internal consistency is validated at authoring (a subsidy requiring a scheme the scheme set lacks makes the pack invalid); pack validation is a platform-ops duty, never resolved locally by a module. (F1 §F1.2)
- No market fact is ever a module-level constant; every market fact resolves from the versioned pack through the eight keys. (F1-01, F1-04, OV-23)
- Market vocabularies (payment modes, mandate types, checklists) are open sets validated against the tenant market's pack — never closed product enumerations. (F1-09, F1-18, F1-41, F1-42)
- State machines store market-neutral value names; what users read is the pack's display label; historical records render the current label, already-generated documents keep the label they were generated with. (F1-09, F1-22, F1-51)
- Every ruleset item carries an explicit floor-or-default classification; clock-time floors are measured on the tenant's timezone — one clock, never per-recipient or per-market. (F1-17, F1-10, F1-15)
- DND scrub is refreshed daily before the calling window opens; entries older than 24 h pause promotional dialing fail-closed while transactional calls continue. (F1-36, F1-15)
- The AI-disclosure flag ships OFF for IN and auto-flips ON with owner notification when TRAI's rule binds — a dated, notified pack-data change. (F1-36)
- The IN pack declares an empty messaging window and a 19:00 tenant-local send-hour default; transactional sends — the evening-before crew message, every dunning rung and trial nudge — are never held for the hour. (F1-62, F1-15, F5-68)
- Certification schemes key the scheme-keyed certifications on catalog items; subsidy-path money gates fail non-conforming outputs at Generate time (IN: DCR). (F1-19, F1-34, F1-44)
- Utility/DISCOM names and the scheme keys are proper nouns, never translated — stored and rendered byte-identical in every language. (F1-53, F3-08)
- Format values (currency symbol/grouping/minor unit, digit rules, date style, default timezone, holiday calendar, phone spec, OTP allowlist, unit defaults) live only in pack.formats — stated once, never duplicated, never role/plan/tenant-configurable. (F1-21, F3 §5, F1-12)
- The OTP-destination allowlist is pack data (+91 default); enabling another country code is a data switch, not a code change. (F1-49, F1-21)
- The pack supplies only the market default timezone; the tenant's actual timezone is tenant data. (F1-10, F1-21)

### 5.3 Platform billing & entitlements

- Two money systems never mix: platform billing entities are fully disjoint from tenant collections (M11 tranches/payments); no surface or total combines them.
- Exactly one non-terminal subscription per tenant; state is always one of the six subscription state names; no pause state; reactivation always creates a NEW subscription and NEW mandate, never resumes a halted one.
- A successful charge is entitlement truth and is atomic from the tenant's view: extends entitled window (period end + 3-day buffer), writes subscription_payment, triggers the tax invoice, clears all pending dunning rungs; idempotent — stale/out-of-order gateway events never regress state or double-extend.
- No payment instrument (card, mandate, bank) is ever stored on the platform — hosted gateway checkout only; only gateway references exist locally; one live mandate at a time, established at conversion never signup.
- Each tier has exactly two gateway plan objects (monthly + yearly) mirrored 1:1 by per-currency plan_price rows; platform tables are entitlement truth, the gateway's are money truth.
- One entitlement row per tenant + key (current effective limit); recomputed in the same act as the charge/plan change; entitlements are the ONLY runtime gating — no feature flags, no studio key beyond design-kW, no proposal-type key ever; no entitlement gates read or export. (OV-27)
- Entitlement changes outside plan/trial derivation exist only as audited entitlement_override records (who/what/why/when); at most one 7-day trial extension per tenant.
- Subscription state history and the usage ledger are append-only; every usage_event carries a provenance reference and an idempotency key; the ledger is the bill and the only counter — rollups always reproducible from it.
- Usage screen, gate enforcement and invoice overage lines must read the same rollup of the same ledger; overage add-on lines equal ledgered units × the book's published per-unit rate — a discrepancy is a defect by definition. (F8-33)
- Issued invoices are immutable: PDF attached at issue, never regenerated; pack tax updates never change issued invoices; platform is supplier of record with its registration identifiers on every invoice.
- Refunds: 7-day money-back on the first paid cycle only, refund-to-source, exactly one credit note auto-issued against that cycle invoice; renewal cycles have no refund path; an unconverted trial refunds nothing.
- Repricing: a new book reaches every company at its next paid period — a renewal, a reactivation, an upgrade and a new purchase bill the current book's plan_price row; repricing never mid-cycle or retroactive; no company keeps a signed-up price (owner ruling 2026-10-31).
- Trial is modelled in-app only: 14 days, no gateway subscription, mandate or plan_price link until conversion; trial remainder never extends the first paid period.
- Meters are a closed set; OTP tracked not billed v1; storage is a nightly gauge snapshot, never a counter; tracked-seat-months derive from M09 toggle history with month-fraction arithmetic.
- Caps are plain counts over the tenant's cycle window, reset on the billing anchor; 80% pre-warning must precede any gate; 100% starts 7-day grace, then only NEW creations pause.
- Metering writes never fail or delay the request they record; gaps repaired by reconciliation (6-hour gateway poll), never user-facing.
- Dunning ladder runs per subscription from the first failed charge (day 0/2/4/6/7, post-halt weekly ×4 then monthly indefinitely); trial nudges (day 7/12/14) reuse the same pipeline; a successful payment clears all pending rungs.
- Cancellation captures a reason as product signal, never a gate; service runs to paid period end; all data retained; reactivation always offered.
- Every billing act requires F2.M12.manage-billing (Owner only); employees see billing state but never amounts, prices, invoices or usage figures; no billing state, surface or dunning message ever reaches a customer link.
- Billing schema is per-currency and provider-neutral behind billing ports; one market and one currency per tenant; no FX-derived pricing; a market without an authored book cannot sell. (F1-07, F1-26)
- Tier and state vocabulary resolve verbatim from `packages/domain` — this domain stores no constant of its own; a second definition is a defect. (M13-49)
- Audit coverage (F2-22): plan changes, subscription transitions, entitlement overrides, mandate changes and every reactivation write audit_log_entry rows.
- Nothing is deleted for non-payment; deletion only via data-rights erasure, and financial/tax records outlive erasure under the pack's statutory retention (IN: GST 6+ years). (F1-24, F1-32)
- Draft add-on book rates (V2 meters) are unsellable until rate cards verify; benchmarks are recorded with provenance (page, date, currency).

### 5.4 Tenant configuration, catalog & rates

- Message templates are tenant-authored content per key × language; a missing language falls back to the original language with a note; the seeded key list is exhaustive and platform-owned (M01-55, F6-26).
- Integration credentials are write-only: last-4 display only, no read-back; scheduled probes; every platform decrypt audit-logged; invalid credential raises alert plus persistent nag — never silent failure (M01-60).
- Pack rate resolution rounds cable rates UP to the next priced size — never understating; all commercial market data is pack-driven with tenant overrides winning via catalog resolution.
- Credential changes are audit events (M01-60, F2-22).

### 5.5 CRM & marketing

- The pack-normalised E.164 phone is the customer's dedupe key, not an enforced unique key: (tenant_id, phone_e164) is a NON-unique lookup path, run on every capture before save across customers' AND contacts' numbers; no other field is an identity. M02-12 create-anyway (mandatory reason, both timelines, audit log) deliberately produces a second customer row with the same number inside one tenant; a same-moment capture never does, because the server takes same-number saves one at a time and the second meets the sheet (M02-66), and duplicate_link is what carries the pair until a sheet choice or merge resolves it. Any hard uniqueness is therefore at most PARTIAL — over active, unlinked rows — and cannot be authored until the duplicate_link grain question in §8 (customer-level, lead-level, or both) is ruled. (M02-02, M02-07, M02-12, M02-66, M02-34)
- The timeline is append-only — no entry edited or deleted; corrections are new entries; lead field edits resolve per-field LWW by server apply order with an activity per applied change; capture_time preserved separately. (M02-35, M02-36)
- Merge: survivor chosen, every reference re-pointed (contacts, leads, proposals, links, activities, tasks, files), loser tombstoned never deleted, irreversible, both records in actor's visibility scope, provably touches no money. (M02-60..63)
- No lead state ever deletes; R9 is the single definition of parking/terminal states; wake-ups land at 09:00 tenant-local; reopen restores prior stage; reopens counted; closed period stays on the record. (M02-49, M02-51..56)
- Lead source is a closed vocabulary set by the creating path and never editable afterwards. (M02-13, M02-17, M03-31)
- Exactly one primary contact per customer; changing it is audited; merge requires a single primary chosen. (M02-34, M02-60)
- Assignment is manual (no routing engine); history is append-only with open-load snapshot; current owner is a separate fact from the trail; overdue is derived, never stored. (M02-27, M02-28, M02-30)
- Create-anyway requires a mandatory reason recorded on both timelines and the audit log and links the two records; of two same-moment captures the second meets the sheet — never auto-merged, never silently discarded. (M02-09, M02-12, M02-66)
- Disqualify/lost reasons are mandatory from fixed sets (six/seven); postponed auto-resurfaces on its date; lost=not-interested suppresses calls six months; reason never edited away — correction is reopen + new close. (M02-42, M02-54)
- Reaching won creates the project in the same transaction — atomic, no re-entry of the customer. (M02-57)
- Customer carries do-not-call and preferred language from day one; consent, DND and the quiet flag join with voice calling, whose gate reads one row per dial; stop-calling is irreversible without the customer's say-so; wrong-number flags the number against any dialling. (M02-37, M02-44)
- Referral is attribution only — no monetary credit, redemption or balance exists in v1; future credits would reference these rows. (M02-16, F5-72)
- A campaign is never deleted once it sent anything — archive only; its completion report is a permanent compliance record surviving archival and disconnection. (M03-08, M03-27)
- Campaign state is a closed six; editing a scheduled campaign returns it to draft; a sending campaign is frozen (pause/cancel only); nothing sent is ever un-sent. (M03-09, M03-13)
- One send moment per campaign in the tenant timezone; out-of-window scheduling refused never shifted; window close pauses, reopening resumes. (M03-12, M03-48)
- Audience resolves to matched / itemised exclusions / sendable count before scheduling; re-resolved at send with delta by grouped reason; zero audience unschedulable; builder is aggregate-only — never record reads. (M03-10, M03-11, M03-14)
- Per-recipient send state comes only from the channel's own reporting; unreported states render "not reported", never zero or inferred. (M03-04, M03-26, M03-55)
- Promotional sends are gated on the consent ledger per the pack's regime; stale consent fails closed; no consent override exists anywhere. (M03-46, M03-34)
- Suppression is auto-applied to every future audience with no campaign-level override, permanent until the customer reverses, and never deletes or repositions the record. (M03-47)
- Every channel is a tenant-owned identity — the platform never sends from its own; connection is EPC-Owner-only; credentials masked with every decrypt audited. (M03-18, F2-22)
- Only an approved registered template is schedulable where the channel requires one; rejection blocks with the channel's reason; an edit keeps the approved version usable; one template system extending M01-55. (M03-39, M03-40, M03-21)
- Every personalisation token declares a fallback; an unresolvable no-fallback token excludes that recipient and the exclusion is reported. (M03-41)
- A form without a required phone field cannot connect; every M03 capture enters M02's inbox through the same dedupe sheet; system-created collisions resolve as log-enquiry-on-existing. (M03-33, M03-30, M03-32)
- Metered sends burn the marketing meter; the campaign's counts equal the usage ledger's billed counts; overage needs EPC-Owner approval; test sends burn the real meter; capture never silently fails — failures logged with payload and reason; campaign links are opaque, no customer data in any URL. (M03-44, M03-45, M03-49, M03-15, M03-36, M03-35)
- Market facts (phone spec, calling windows, consent classes, registration duties, send windows) resolve only from versioned market packs; a missing ruleset is a hard disable; records read/export in every billing state. (M02-02, M03-06, M03-58)

### 5.6 Site & survey

- Versioned-append: a revisit inserts a new immutable version, never overwrites; earlier versions readable forever with their photographs and the picture their roof was drawn on (M04-57, F4-14, F4-25).
- One survey identity per site; mode is a property of a version, not the site; a survey started in one mode may complete in the other (M04-01, M04-57).
- Nothing is fetched before the operator confirms the building; the pick is recorded on the survey (M04-08).
- Provenance is per field, from F8's four tiers only: remote=derived, physical=measured; typed values re-tier (assumed, except surveyor-typed instrument readings in physical capture = measured) (M04-34, M04-35, F8-21).
- No measurement is derived from a phone's photograph. A figure read from the sky picture, a drone map or a height map carries `derived` until a person changes it; every other dimension and obstruction height is person-entered or person-estimated (M04-46, M04-53).
- Structural capture is observations plus photographs only — no adequacy score, flag or verdict exists anywhere (M04-43, F8-25).
- Every photograph carries a tag and source from closed sets before save, and belongs to its capture version forever — never moved to make a later survey look complete (M04-54, M04-56).
- The photograph queue is the product's one device-held queue: acknowledged originals evicted first, unacknowledged never; the local original never pruned before server confirmation (M04-55).
- Submit is never blocked and is idempotent: skipped/missing items travel as named absences; a retry never creates a second record and notifies the designer exactly once (M04-51, M04-52, F4-07).
- All five gaps are present on every remote survey; exactly four resolutions; resolve records what/who; waive requires actor and reason; gap 5 pre-resolves from the lead's roof-ownership answer, never asked twice (M04-30, M04-31, M02-39).
- Visit status only moves forward; could-not-complete requires a reason and exactly one customer message via the transactional lane (M04-58, M04-60, F4-17).
- A superseding version never rewrites a design or sent document: review-needed marker set, designer notified, draft proposals blocked from sending, sent proposals pinned. This whole machinery is V2-onward — it fires only for a design that pinned a survey version, and in V1 none does, so no V1 design is review-needed or send-blocked by this path (M04-66, F8-15).
- Address correction — remote re-point or on-site — updates the survey and propagates to the site record (M04-12, M04-59).
- Survey/visit visibility follows the lead/site scope (F2-12–F2-15); no separate visibility domain, no per-person exceptions (M04-61).
- Concurrency resolves by server apply order only; capture time is display/audit only and orders nothing (M04-62, F4-19).
- Nothing a field user captured is ever unrecoverable: drafts restore fully; failed-validation and refused submissions are preserved and badged — the one carve-out is a user switch on a shared device, which discards the previous user's held work after telling them what is lost and offering an upload first (F4-21, F4-37, M04-48).
- Capture and photograph upload are never held hostage to billing state (§M04.7).
- Sanctioned load is person-entered per site from the meter photograph and carried as a soft cap — warns, never clamps (M04-45).
- No design, proposal or price is gated on a physical visit having happened; mode rules are guidance, never locks — and the studio goes further than M04-04/05: it does not wait on a survey at all, because it draws its own roof, which is the reason survey went V2 (M04-04, M04-05).

### 5.7 Design studio

- Every design pins at save: catalog release, price-book version, market-pack rules version, engine versions, the imagery tile, and — only from V2, where one exists — a survey version (a null survey pin is not staleness); staleness is always DERIVED by comparing pins against current publishes — never a stored flag. (F8-13/14)
- The studio draws its OWN roof in V1, with no survey in existence (owner ruling 2026-08-16): by hand, or set up by AI and checked by a person (owner ruling 2026-11-19). `design_picture` is a design-parented table, and a survey version references it when M04 lands rather than owning it. (M04-22)
- Nothing is fetched before the operator confirms the location and building; the confirmed pick is recorded on the design. (M04-08)
- The roof keeps its place: it is stored in the site's ground coordinates, so a newer picture lies under the same roof. Google's picture is fetched again each time and never stored; a picture the company owns is pinned and never changes (owner ruling 2026-11-19). (M04-10)
- Optimistic concurrency: every save carries the server version it was based on; mismatch refused, reload and re-apply; no merge ever; nothing durable until a save succeeds. (F4-15)
- Sign-off decisions are append-only, pinned to design version + fingerprint; any post-approval edit (fingerprint mismatch) drops the design back to draft; approval never survives duplication. (F8-26/27)
- Approver ≠ author (F2-04), with the recorded one-person-tenant exception; only F2.M05.approve-designs records a sign-off. (F8 §F8.5)
- An unapproved or returned design is never rendered on any customer-facing surface; readiness gates issuance, sign-off gates customer surfaces. (F8-29)
- Structural adequacy is NEVER computed; verification is a two-state human record; the disclaimer travels with every structure-bearing output at every scale. (F8-25/28)
- Exactly one design per lead carries is_recommended; setting it moves the mark atomically, never duplicates it. (D16)
- Provenance is exactly four tiers (measured/derived/estimated/assumed), no fifth; override = measured; aggregates (blocks) inherit the weakest member tier; AI confidence sits beside the tier, never replaces it. (F8-01..04)
- Money never renders stale: provisional through the whole recompute window, issue blocked until shading and money reconcile — no express lane at any scale. (F8-12/17)
- Read and export work regardless of billing state.

### 5.8 Proposals, sales execution & voice

- Proposal numbers are server-assigned from tenant counters, never client-generated; collision-free under concurrent Generates. (M06-44, DOC02 via M06-44)
- proposal_version is immutable, append-only and server-numbered; drafts have no version — the first successful Generate creates v1; change_note mandatory at regenerate. (M06-42, §M06.7)
- Sent prices never move: any input change produces a new version, never an edit; the customer's copy and the tenant's copy always agree. (M06-43, R13, F8-15 via M06-43)
- Every version pins catalog_release, price_book_version, market_pack_version and the design fingerprint; drafts are unpinned and recompute on the live pack. (M06-42, M06-46, §M06.6)
- Staleness is derived by comparing pins against live values, never stored; stale money never renders as final; Regenerate runs the full Generate gate. (M06-41, M06-46, F8-13)
- Component lines are immutable with their version and carry catalog-resolution provenance plus provenance tier; archive/reprice never mutates or breaks existing lines. (M06-31, M01-42/43 via M06-31)
- Components are mandatory across all categories before Generate (Battery joins the denominator when a battery exists); no lump-sum quotes. (M06-23, M06-27, D22)
- OFFGRID/HYBRID with no battery is a hard block at Generate. (M06-23, M06-30)
- client_payable ≤ 0 blocks Generate — the only hard discount guard; below-cost pricing warns with the loss stated, never blocks; no approval flow, status or per-rep ceiling exists. (M06-36, M06-37, D34)
- Tranche percentages total exactly 100% at Generate; the accepted version's rows become the project's collection schedule at Won — same rows. (M06-13, M07-62)
- Every proposal_tranche row carries its own version-frozen due_on_stage, and the Generate-time Σ=100.00 check passes only when every row has one — a percentage with no stage mapping is not a payment term. project_tranche.due_on_stage is copied from proposal_tranche, never resolved through source_template_ref: the template is tenant-mutable and archivable, so reaching back through it would let a later template edit move a schedule that the accepted version froze. source_template_ref is provenance only. (M06-13, M06-23, M11-09, M11-11)
- One currency per tenant, stamped at creation; sums reconcile to the currency's minor unit; tax strategy, labels and the incentive computation come from the versioned market pack, never tenant-configured. (M06-34, M06-38, F1-07/13/14 via M06-34)
- Money is server-computed only; one computed value set feeds builder, document, link, exports and the agent's speech — divergence between renderings is a defect. (M06-41, M06-51, M07-41)
- Every figure carries one of the closed four provenance tiers; Path B is never presented as derived — a Path B typed figure carries `assumed` — and always renders the verbatim indicative disclaimer; a tier change at upgrade is shown before commit. (M06-03, M06-04, M06-47, F8-02/05/20)
- Status moves by acts: shared by explicit mark or connected-channel send; accepted only by the customer tapping Accept on the link — never by the agent, never verbally; superseded when a newer proposal takes over; the link always serves the latest version. (M06-45, M06-53, M07-23)
- Duplicate never copies the proposal number, version history, share state, or the source customer's client details. (M06-48)
- Entitlement checkpoint at new-proposal creation only; editing, sharing, duplicating, reads and exports never pause in any billing state. (M06-26)
- Bank details persist even when the include toggle is off — saved but not printed. (M06-17)
- Task overdue is derived from due_date, never stored — the agent's overdue-2d trigger reads task dates directly; every auto-created task records its provenance rule and lands on a named person. (M07-05, M07-06, M07-07, M06-55)
- agent_config_version, routing_policy_version and ivr_flow_version are versioned-append; queued and in-flight calls keep the version they started with; each call records the config version that answered it. (M07-14, M07-36, M07-44, M07-47)
- The voice defaults are seeded in block 6, and what they contain is law. V1 has no rules editor, no IVR editor and no provisioning wizard, so the block that provisions voice writes v1 of each (§5.0's seeded-default law). The routing policy carries the M07-11 hand-over set as its conditions; ONE escalation level — the lead's current owner, filtered to `available` by user_presence and rung with a per-level timeout — and then the mandatory terminal fallback. The seeded fallback is voicemail, not the callback queue: M07-44 offers either, and voicemail is the branch that carries no consent duty of its own; a tenant that wants the callback queue configures it when the Routing Rules Editor ships. The IVR flow carries a per-language greeting, no menu keys, and a fallback route of AI agent → that same available human → voicemail, so a hang-up by omission is impossible by construction (§M07.9). The telephony_number row of kind `platform` is provisioned server-side as the only outbound origin. The V2 editors change these rows; they never author the first one. *(open before block 6's migration: the seeded greeting's source, and the per-level ring timeout's value — §8)* (M07-11, M07-44, M07-46, M07-47, M07-51, §M07.8, §M07.9)
- A routing target is stored as a descriptor rather than as a group reference — the recommended shape, and still open at §8. An escalation chain level, a handoff target and an IVR human destination each store a target kind plus a ref, and user_presence resolves it to the people actually reachable at ring time. The PRD names ring groups in four P0 rows but defines no surface that authors one, so whether a `ring_group` entity exists is an owner decision this model does not make; the descriptor column is the seam either way — V2 can add a kind without migrating stored targets. (M07-44, M07-46, M07-47, M07-50, §M07.9)
- Four non-removable disclosure floors (never claims human, honest AI answer, instant handoff, full transcription); 'asks to stop' is a non-removable statutory hand-over rule; calling windows may only narrow the pack floor. (M07-10, M07-11, M07-12, M07-24, M07-32)
- The compliance gate runs before every dial on every leg; blocked entries persist their verdict on queue and lead; stale registry scrub fail-closes promotional dialing while transactional continues. (M07-27..M07-30)
- 'Stop calling' sets do-not-call instantly, irreversible without the customer's own say-so; a complaint sets a permanent quiet flag; the requested-callback lane requires stored, timestamped consent evidence; wrong/reassigned numbers mark unverified and halt automation. (M07-31, M07-33, M07-40)
- One queue entry per lead across simultaneous triggers, attempts count once against the configured max; cancellations are actor-logged, never silent — owner-off marks entries cancelled-by-off. (M07-34, M07-35)
- The call record is always written — completed, dropped or failed; the transcript is a hard floor retained past recording purge; corrections keep the original agent read; nothing trains the agent without explicit owner promotion (review queue only, R10). (M07-25, M07-26, M07-38, M07-39)
- Authorization as data: create/edit and send are separate grants; proposal visibility follows lead visibility; agent config, KB answers and promotions are Owner-only; queue visibility is Owner-all / Manager-team / Exec-own. (§M06.1, §M06.2, §M07.3, §M07.7)

### 5.9 Customer link

- No customer account, credential, password, session or portal exists anywhere; the token is the customer's entire authority, and the acceptance challenge creates no credential or persistent session. (F5-01, F5-45)
- One link per named recipient per deal; one URL for life — phase changes and proposal-version supersession never re-issue the URL or mint a second link; no second URL family, portal or app may exist. (F5-02, F5-19, F5-40)
- A customer_link comes into existence only from the explicit share act (M06-53); nothing else creates a customer-facing URL; the URL/token is server-assigned and unguessable. (F5-20, F5-75)
- Closed scope vocabulary (view proposal · respond · view progress · view handover pack); effective rights = token scopes ∩ current phase; the link stores no phase state machine — phase derives from the deal's/project's state (M02-57/M07-62 won; M08-46 terminal). (F5-21, F5 §F5.3)
- View scopes are permanent-until-revoked; respond scopes end with their phase; 'expired' exists only for pre-ruling tokens; neither expiry nor revocation may ever result from billing state or arrears. (F5-22, F5-75, F5-23, F5-24)
- Revocation is immediate and absolute — a revoked token dies instantly regardless of its own expiry, no propagation window; revoking one named link never affects another on the same deal; regenerate-without-revoke deliberately leaves both tokens serving. (F5-76, F5-26, F5-22, F5 §F5.11)
- Links serve fully (view AND respond) in all six tenant billing states; nothing on the page is withheld, degraded or annotated over money in either direction, ever. (F5-23, F5-24, F5-60)
- Acceptance is recorded only by the customer tapping Accept on their link; the server re-validates first (current non-stale version, deal not already won/lost, challenge satisfied where required); no partial acceptance; first accept wins — at most one acceptance_record per deal. (F5-43, F5-47)
- The acceptance_record is written once at commitment with full attribution — link, contact, challenge outcome plus the tenant's OTP-at-accept setting state, network address, user agent — never a running collection. (F5-46, F5-44)
- Accept does not create the project: it raises a notification and timeline entry; a person marks the deal Won, and that act creates the project row. (F5-49)
- OTP-at-accept ships default OFF; per-tenant enable; any threshold is tenant configuration in the tenant's currency; no product default, no pack key. (F5-44)
- Deliberate attribution asymmetry: link_event rows store link, moment, device class only — no network address persisted while reading; rich PII exists only on the acceptance_record at commitment. (F5-29, F5-46)
- No customer personal data in any URL or log line; public pages load zero third-party scripts, fonts or analytics. (F5-77)
- Rate ceilings are product law: 60 views/hour and 5 respond-actions/hour per link plus a global public ceiling with backoff; a ceiling met shows the honest failure page, never silence. (F5-78, F5-25)
- Every act on a link — mint, re-mint, revoke, open, accept, negotiate, decline — is append-only audit-covered with attribution; the log is tenant-scoped and tenant-exportable; customer acts attribute to the link and its contact, never a user. (F5-31, F5-79)
- A question becomes a notification and a lead timeline entry; no reply thread, chat or message history exists — the reply is a call; question text is never translated or altered; acknowledgement state persists on the page. (F5-52, F5-53)
- A callback_request is recorded, timestamped consent for the requested-callback calling lane; a customer-named time outside the lawful window may be honoured at that time; no named time → window-shifted to the next lawful moment, which the page states; a single 'stop' ends the lane. (F5-54, F5-11)
- The customer writes nothing except respond actions, a question, a callback request and a referral; no customer write scope exists for surveys, designs or figures ('not my roof' travels as a question; only an operator corrects an outline). (F5-56, F5-21)
- The page renders only published facts — never re-derives, re-rounds or re-computes anything M05/M06/M08/M11 published; an unapproved design never reaches it (gate on M05's recorded sign-off state). (F5-38, F5-59, F5-34)
- Shared-version figures are pinned forever; the page always renders the latest version at the same URL; negotiation is a revised version re-shared at the same URL with no approval hop. (F5-40, F5-50)
- Delivery states exist only where the connected channel sent and reported them; the copy-paste fallback stores NO delivered state anywhere; opens (link_event) are the product's own evidence. (F5-28)
- A link that cannot serve (revoked, rate-limited, cancelled deal, legacy-expired) shows an honest failure page naming a contact person and number, disclosing no customer data. (F5-25)
- Decline requires a mandatory reason; 'not interested' carries the six-month suppression (stored CRM-side); postponed resurfaces on the named date. (F5-51)
- No branding or white-label arrangement (Enterprise custom domain included) removes a provenance tier, disclosure, wait attribution, named contact or changes any link property. (F5-81, F5-82, F5-83)
- One customer-link framework: every customer-facing share surface is a tokenised link under these laws; the 3D view ships inside the proposal link — no separate share path exists. (F5-80, F5-33)

### 5.10 Projects, payments & collections

- A project is created only by the won transition, atomically; no create form; concurrent Mark-wons yield exactly one project. (M08-02, M08-03)
- project_number is server-assigned from tenant counters, unique per tenant, never client-generated. (M08-03)
- Projects are never deleted: CANCELLED is terminal, reachable from any stage, reason mandatory; cancellation preserves timeline, documents, checklist and receipts. (M08-51..53)
- Inheritance is by reference, never copy; exactly one proposal_version in force at a time; supersession moves the reference explicitly with originals readable. (M08-04, M08-50)
- Market-pack seeding happens once at creation with the pack version pinned; a later pack version never silently rewrites a live project. (M08-05, M08-09)
- The stage set is closed: nine canonical market-neutral values plus CANCELLED; labels and the skippable set are pack data; a skipped stage is never removed from the chain. (M08-08, M08-09)
- Blocker party is mandatory from the closed 4-set; blockers never change stage; the internal reason is never published — F5 receives only party, reason_class, start date, expected_until. (M08-20..25, M08-29)
- Checklist rows have exactly three states; verification is a separate attributed act; handover requires every row past pending; no other stage move is document-gated. (M08-31, M08-32, M08-34)
- Document files are append-only: replace retains the prior file; verified files form the handover pack served by the link after handover. (M08-31, M08-46, M08-49)
- No commercial figure ever reaches the installation surface or any surface the Installation Team Member preset reaches. (M08-43, M08-45, M11-56)
- Person-scoped project visibility resolves over project_assignment: "Own projects" (Project Manager) and "Assigned job only" (Installation Team Member) are exactly the rows naming that person on that project — absent a row, a crew-preset user reaches no project at all, never the whole tenant. "Team" (Sales Manager) does NOT read project_assignment: it resolves over the M10-31 flat manager mapping applied to the source lead's owner, and fails closed to an empty team when the mapping is unset. (F2 §F2.5-M08, M08-18, M10-31..34)
- Active project = neither HANDED_OVER nor CANCELLED; entitlement limits gate creating one, never working one. (M08-07)
- Tranche rows ARE the terms they were made from — the accepted version's payment plan at Mark won or put in force, else the company's payment terms: Σshare_basis_points = 10000, Σamounts = the payable to the minor unit, the rounding remainder on the last part; a person never types an amount; one arithmetic everywhere (`splitSchedule`). (M11-08, M11-09, M11-13)
- Tranche state is derived from the ledger and can never be typed; a reversal restates it automatically. (M11-10, M11-48)
- Stage completion is the only event making a tranche due; a tranche mapped to a skipped stage becomes due when the project passes that point (disclosed reading, owner-overturnable). (M11-11, M11-12, M08-36)
- The ledger (`project_payment`) is append-only, one per project; entries are never edited or deleted; negatives exist only as reversal rows with `reverses_id`, mandatory reason and actor, at most one per payment. (M11-38, M11-40, M11-46)
- Only a person-recorded entry moves state — there is no gateway confirmation, webhook or reconciliation sweep (owner ruling 2026-11-11). A recording carries its creation key, so a retried send finds the entry the first one made; a reference (UTR, cheque number) already on a standing receipt is refused, compared by its normalised `reference_key`. (M11-36, M11-39)
- The pay request is built, never stored: an exact-amount `upi://pay` request to `collections_settings.upi_id` for the part's outstanding, offered only up to the market pack's `upiRequestLimit`; above it, bank transfer to the business profile's account. Sharing it records a `tranche_request_share` row — a tap, never a delivery. (M11-24, M11-25, M11-26)
- Manual recording is always available on every tranche; nothing is conditional on a payment setting. (M11-33)
- Waiving is terminal, mandatory-reasoned, audited, never counts as collected, deletes nothing and alters no other row. (M11-49)
- Unpaid money never gates the customer link, a stage, a document or handover. (M08-39, M11-32)
- Collected-against-due is one computed figure rendered identically everywhere; no money figure renders final while stale. (M08-37, M11-43, M11-44)
- Every money mutation is online-only, server-owned, and an immutable audit entry with actor, time, before/after. (M11-06, M11-07)
- Two money systems never mix: collections entities share no surface, total, export or vocabulary with subscription billing. (M11-02)

### 5.11 Field workforce & HR-lite

- Attendance uniqueness: one day start + one day end per person per tenant-timezone day, marked by that person; server-confirmed only (pending never shown as recorded); a first check-in may propose the day start, never write it. (M09-35, M09-37, M09-71)
- Absence is never inferred: a day with no marks is "no record"/"unmarked" — never absent, off, on-leave or scored; leave/holiday facts are M10's; no punctuality, hours-worked or productivity figure is computed. (M09-39, M09-40, M10-24, M10-25)
- Attendance corrections are append-only with mandatory reason, author and time; original stays readable; non-subject corrections audited and visible to the subject. (M09-38, M09-70)
- Tracking is default-off, moved only by the EPC Owner, per person, never bulk or derived from preset/team/job/plan; the seat belongs to a person, never a device; toggle-off stops collection at once without deleting collected data. (M09-10, M09-11, M09-14, M09-15, M09-65)
- Exactly one employee_tracking_state per employee; toggle events (who, whom, when) are audited, metered by M12 as tracked-seat-months, and the subject is notified on every move with their state always self-visible. (M09-04, M09-11, M09-13, M09-70)
- Location is collected only for a tracked seat AND inside the day-start→day-end window bounded by the tenant force-stop hour (default 20:00); both conditions necessary; no attendance = no tracking; no exception or override (Privacy Law 1). (M09-42, M09-44, M09-64)
- GPS trail retention: 90 days rolling, auto-deleted; attendance, visits and check-ins (with positions) retained as business records; a stricter pack.data-rights period wins; erasure is anonymisation, never row deletion. (M09-57, M09-69)
- A market with no pack.data-rights determination cannot enable tracking at all — absence is a disable; stricter pack rules win and are never tenant-editable. (M09-67, M09-68)
- Position honesty: every position is provenance-tier measured with accuracy radius; no fix → "location unavailable", never fabricated; gaps never interpolated; stale renders "last known" with its time; no score, distance total or ranking derived. (M09-21, M09-22, M09-45, M09-46, M09-48, M09-09)
- Check-in/out, visit logging, attendance, team visibility and the activity timeline are included for every employee on every tier — never gated by plan, entitlement or billing state; read and export always work. (M09-02, M09-05, M09-17, M09-18)
- An open check-in is never closed with a product-invented time: a human (self or coordinator) closes it with attributed correction; capture submission is idempotent. (M09-24)
- Visit status is forward-only (server refuses regressions); could-not-complete requires a reason; reschedule creates the next visit and closes the original; unplanned stops are marked unplanned forever and create no lead, project or survey. (M09-31, M09-32)
- The field module writes only field records — no act in it moves lead, project, survey or employee state. (M09-08)
- Geofences anchor only to places the product already holds and never create one; radius per site over a tenant default, refused below typical fix accuracy; crossings are server-evaluated, prompt-only — an ignored prompt writes nothing; no tracked seat → no fences, prompts or events. (M09-49..53)
- Crossing events are recorded as events of the fence, distinct from acts the person performed; late positions are never evaluated as live crossings. (M09-51, M09-52, M09-56)
- Every read of another person's live position, route or playback is an audited event (viewer, subject, when); the log is tenant-scoped, retained and exportable. (M09-70)
- Field work is its own visibility domain (Own ⊂ Team ⊂ All), never widened cross-domain; visit facts ride the lead's/project's own scope; HR/Admin reads attendance only — no location, route or geofence fact reachable from any register surface. (M09-60, M09-41, M10-30)
- One employee_record per person, keyed by the M01 E.164 phone identity; inviting is creating; re-invite of the same phone resolves to the same record; no parallel account exists. (M10-03, M10-06)
- The same fact is never stored twice: name/phone/photo mirror the M01 profile, preset chips mirror F2 live; only employment facts are edited in M10; no grade, band, salary or cost-centre field exists; all employment facts optional. (M10-07, M10-08, M10-17)
- Deactivate, never delete: the record, documents and history persist after deactivation; user deletion does not exist; PII erasure = anonymisation with statutory carve-outs per pack.data-rights. (M10-10, M10-12, M10-20)
- Manager mapping: at most one manager per employee, flat (direct reports only), acyclic (cycles blocked at save); changes are Owner-only, audited old→new, applied from the next action; unmapped fails closed; the mapping carries no authority of its own. (M10-31..34)
- Leave decisions are terminal per request (a changed plan is a new request); the decision names the decider so self-approval is visible; no accrual, balance or quota arithmetic exists; approved leave never overrides a recorded day start — both facts render. (M10-27)
- Employee documents are readable only by EPC Owner, HR/Admin and the employee — never through team scope; replace is append-never-overwrite with the prior file in the trail; expiry is an attention item, never an enforcement; uploads count against the storage meter, reads never pause. (M10-35..39)
- Offboard = access revocation + reassignment of open work via each owning module's own act, together; explicit leave-unassigned is allowed but visible; last-Owner/last-manage-team offboards are blocked with audit; Owner-gated (HR/Admin prepares read-only). (M10-18..22)
- Location ingestion carries no second meter: covered by the tracked seat or absorbed — no usage counter, allowance or overage for location anywhere. (M09-47)

### 5.12 Platform services

- The audit log is append-only, entries written with the change that caused them, never reconstructed, never edited or deleted — covering the fixed F2-22 checklist product-wide; modules inherit, never restate divergent lists. (F2-22)
- Audit retention: 24 months hot, then archived; a tenant exports only its own entries, and export works regardless of billing state. (F2-23)
- Blocked guard-rail attempts (removing the last EPC Owner / last Manage-team holder) are themselves audit entries. (F2-19, F2-22)
- Platform-staff access to tenant data is read-only and every such access is an entry in the tenant's own log — the actor reference is wider than the tenant user set. (F2-24)
- Sharing a part's payment request records the tap — one `tranche_request_share` row and a `payments.request_shared` audit entry under the sharer's name — and never claims a delivery; no other copy-paste message writes a compose/copy/send record. (F2-22, M11-07)
- Billing events are audit-covered: plan changes, subscription transitions, entitlement overrides, mandate changes, every reactivation; credential lifecycle and every decrypt likewise. (F2-22)
- The audit log is not an analytics stream — named analytics events (notification emitted/pushed/read, search performed, template copied, …) are explicitly a separate, unspecified store. (F2 §F2.4, F6 §F6.1–F6.6 analytics)
- No unregistered notification can exist; a type's registration fixes name, raising module, recipient rule, channel set, grouping class and urgency class — never a per-tenant setting. (F6-05, F6-10, F6 §5)
- The notification record is the source of truth; push is best-effort — a dropped push loses nothing; badge counts derive from records, never push state, and must match the list. (F6-06, F6-17)
- Read state is set once and travels up only, syncing across devices; nothing un-reads. (F6-07)
- Title/body are frozen in the recipient's language at emit time and never re-translated; the deep-linked subject renders in open-time language. (F6-08)
- One notification per person per event regardless of how many held presets qualify; recipients resolve through F2 scope at emit AND at open; content never exceeds recipient scope; events matching nobody escalate to the EPC Owner. (F6-16, F2-19)
- Bulk acts emit one grouped summary notification per recipient (batch count); grouping is presentation only — every underlying record still exists individually; immediate-class types are never grouped. (F6-12, F6-13)
- Urgency class is fixed per type — immediate (pushed at once, never held by quiet hours in the working day) vs standard (groupable, quiet-hours-held); quiet hours apply to push only, the in-app record is always immediate. (F6-13, F6-14)
- Mutes are push-only, per user per type-group; the in-app record is never mutable, and Owner billing/compliance events can never be muted; no per-event snooze. (F6-15)
- Notifications, badge, history and global search are never billing-gated. (F6-09, F6-24)
- Channels are in-app + push only, with a single exception: the M12 dunning family additionally rides the market pack's platform-to-tenant channel stack. (F6-11)
- A notification's deep link never dangles: a merged subject re-points to the survivor; a closed or out-of-scope subject renders an honest landing. (F6-16, F6 §F6.1 edge cases)
- One target per scope + month (tenant or per-user); only the goal is stored — actuals derive from proposals/payments at read time; it is the sole write any dashboard performs; never a nag. (M13-02, M13-17)
- The home-screen ladder holds exactly the twelve presets, each once, with a total order; the home is derived from held presets via this ladder — never a tenant setting or user preference. (M13-09, M13-10)
- Uniqueness: notification_preference is unique per user × type-group; home_preset_ladder unique per preset and per position; target unique per scope + month. (F6-15, M13-10, M13-17)
- Search is scope-filtered per F2 domain and never a side door; junk leads and merged customers surface honestly (junk plain, merged resolves to survivor) — a query law over other domains' entities, storing nothing here. (F6-21, F6-23)

### 5.13 Sensitive data register

#### Market framework & localization

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| dnd_scrub_entry.phone_e164, dnd_registered_status | PII | Regulated third-party compliance data with a 24 h freshness duty; staleness fail-closes promotional dialing; read pre-dial | 

#### Platform billing & entitlements

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| payment_mandate.gateway_mandate_ref; subscription.gateway_subscription_ref; subscription_payment.gateway_charge_ref | financial | References only — instruments exist exclusively at the gateway (hosted checkout); RBI payment-data localisation satisfied by construction (F1-43) |
| subscription_invoice.supplier_registration_ids, tenant tax registration rendered, place_of_supply | PII / financial | Statutory identity on invoices; supplier of record; statutory retention (IN GST 6+ years) outlives erasure (F1-32) |
| plan_price.amount; market_pack_version.pack.priceBook prices/benchmarks (owner-only interior, never served by the tenant-facing pack read); subscription_invoice, invoice_line, credit_note, subscription_payment amounts | financial | Owner-only (F2.M12.manage-billing); no employee surface shows amounts; never mixed with M11 collections figures |
| subscription.state; dunning_event history | financial | Confidential toward EPC customers — never reaches a customer link; employees see state, never amounts; inbound callers never told of billing |
| dunning_event delivery contacts (owner/manager phones via pack channel stack) | PII | Platform→tenant messaging over registered SMS templates and opted-in business messaging (F1-38) |
| usage_event.provenance_ref (links to calls, sends, documents, seat toggles) | financial | Behavioral trace of tenant activity; internal per-tenant cost estimates never customer-facing |
| entitlement_override.issued_by, reason | PII | Attributed audit records (who/what/why/when), surfaced in the audit log |

#### Tenant configuration, catalog & rates

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| integration_credential.encrypted_secret, last4_display | credential-secret | Write-only, encrypted, last-4 display only, no read-back; every platform decrypt audit-logged; tenant-rotated (M01-60) |

#### CRM & marketing

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| customer.phone_e164, contact.phone_e164 | PII | Identity key itself; cross-scope disclosure limited to three-fact dedupe sheet; erasure replaces with keyed hash preserving dedupe integrity (M02-02, M02-08, F1-57) |
| customer.name, customer.city; contact.name; lead address facts | PII | Never translated; cross-scope disclosure limited to owner/stage/last-contact only (M02-01, M02-08, F3-08) |
| customer do_not_call/preferred_language (consent/DND/complaint_quiet_flag with voice) | PII | Regulated compliance data read per dial; stop-calling irreversible without customer's say-so (M02-37, M02-44) |
| consent_record.*, suppression_entry.* | PII | Legal-proof data: one-tap provable, honored suite-wide within pack deadlines; no deletion path (M03-34, M03-46, M03-47) |
| channel_connection.credential | credential-secret | M01 discipline: masked/last-4 display only, every decrypt audited (F2-22), never displayed back (M03-18) |
| lead.monthly_bill, lead.estimated_value | financial | Tenant-currency; value carries provenance + provisional state, forecast-only, never revenue; merge provably touches no money (M02-38, M02-40, M02-62) |
| lead_import file rows; lead_capture_record.raw_fields; capture_failure.payload | PII | Raw customer PII in bulk/channel form; failures retain "what arrived" by law (M02-18, M03-36) |
| campaign_link.opaque_token | PII (negative constraint) | Must carry no customer data in any URL; no third-party scripts on customer-facing pages (M03-35, F5-77) |

#### Site & survey

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| site.address, location pin; survey_version.confirmed building pick | location / PII | Precise home location; corrections propagate to site; retained immutably per version (M04-08, M04-12) |
| survey_photograph (all tags: meter, structure, access; incl. customer_sent/drone) | imagery / PII | Images of private premises and electrical installation; source labelled; device-held until server-acknowledged (M04-53, M04-54, F4-21) |
| survey_version.meter reading, sanctioned/existing load, structural observations | PII | Utility-relationship facts about an identified customer, person-entered from the meter photo (M04-45) |
| survey_gap gap-5 roof-ownership; composed ask-the-customer question | PII | Property-ownership fact linked to lead qualification; question rides M02's transactional lane (M04-30, M02-39) |
| survey_visit customer message record (and customer name/phone via lead join) | PII | Sent via the connected channel or composed with no delivery claimed; written to lead timeline (M04-58) |
| quarantined_submission.preserved_payload | PII / imagery | Full captured payload retained for recovery even when the server refused it (F4-21) |

#### Design studio

| Entity.field(s) | Class | Handling noted in PRD |
|---|---|---|
| design.customer_name, customer_phone | PII | Printed on proposals; phone validated per market pack; visibility follows lead visibility (F2) | 
| design.address, pin coordinates, pinned imagery tile | location / imagery | Precise premises location; tile pinned and retained with the design; satellite thumbnail on cards |
| design_picture (stored picture, placement, capture date) | imagery / location | A photo, drone map or plan of a private residence that the company or the customer gave, kept immutably with the design (M04-10) |
| design.margin, discount, cost-before-margin, BOM rates/totals, subsidy | financial | Crew outputs carry no money ever (R16); buy-side never leaks to customer surfaces; one reconciled money path |
| design_signoff.decided_by, decided_at | PII | Attribution bound to a safety-relevant decision; name displayed as entered (F8 §F8.5) |
| design.avg_monthly_bill | financial | Customer financial data feeding sizing suggestion; stored null-not-zero |
| design company logo override | imagery | Tenant branding asset, 5 MB PNG/JPG, per M01 branding rules |

#### Proposals, sales execution & voice

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| proposal.prepared_for, client_address, client_phone | PII | Pack-format phone validation; embedded in drafts, versions, documents and customer links (M06-16, M06-50) |
| proposal_version.bank_details (bank name, account name, account number, pack routing id) | financial | Read live from the business profile until Generate and frozen into the version; saved even when the include toggle is off — 'details save but will not print' (M06-17) |
| proposal / proposal_version money block (costs, taxes, discount, payable, margin, incentive, EMI) | financial | Server-computed only; BOM line pricing internal, never customer-facing; strict reconciliation (M06-34, M06-39, M06-41) |
| call_record.recording (+ consent flag) | PII | Consent may be declined and the customer still served; purged at the pack's retention bound (M07-38, F1-36(e)) |
| call_record.transcript, summary | PII | Full transcription is a hard floor; retained past recording purge; corrections keep original read (M07-24, M07-25, M07-38) |
| call_record.metered_minutes + per-call cost composition | financial | Internal only, never customer-facing; per-call provenance to the usage ledger (M07-37) |
| call_queue_entry.callback_consent_evidence | PII | Timestamped customer request (transcript/message/rep note) stored as statutory lane-3 evidence trail (M07-33) |
| handoff_record.pinned_context (summary, intent, sentiment, collected fields) | PII | Derived behavioural data about the customer, generated once at handoff (M07-45) |
| customer compliance fields written back by sales flows (do_not_call, quiet_flag, wrong-number/unverified) | PII | Edited only by their own flows; do-not-call irreversible without customer say-so; quiet flag permanent; audited (M07-31, M07-40, §M07.6) |

#### Customer link

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| link_token.token value; customer_link.url_identity | credential-secret | The bearer URL IS the customer's entire authority — unguessable, scoped, revocable; leaked token is the threat model, answered by instant revocation + acceptance challenge; construction/signing/storage deliberately excluded as engineering (F5-75, F5-76, F5 §1 not-in-scope) |
| acceptance_record.network_address, user_agent | PII | Captured deliberately and only at the moment of commitment to protect both parties; forbidden while merely reading (F5-46, F5-29) |
| link_event (whole row — negative constraint) | PII (deliberately none) | Link, moment, device class only; no persisted network address; no customer data in URLs or logs; zero third-party code on public pages (F5-29, F5-77) |
| customer_link.contact ref (and event/acceptance attribution through it) | PII | Each link carries the contact it was minted for; opens and acceptance attribute to that person (F5-26, F5-27) |
| customer_question.question_text | PII | Customer-authored free text landing on the tenant timeline; never translated or altered by the product (F5-53) |
| callback_request.requested_at, customer_named_time | PII | Recorded, timestamped consent — the requested-callback lane's statutory evidence; a single 'stop' is recorded and ends the lane (F5-54, F5-11) |
| customer_link page payload (proposal money, tranches, receipts — rendered, not stored here) | financial | Renders to a no-login surface via token; page never recomputes money; instruments are the tenant's own — platform never in the money path (F5-32, F5-57, F5-58, F5-59) |

#### Projects, payments & collections

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| collections_settings.upi_id, payee_name | financial | The company's own payee address — not secret; owner-edited, every change audited (a changed UPI ID sends every later payment somewhere new). No collections credential exists — no payment gateway (owner ruling 2026-11-11) |
| project_payment.amount_minor / mode / reference / recorded_by | financial | Server owns every figure; append-only; never on Installation Team Member surfaces (M11-34, M11-40, M11-56) |
| file with subject `project_payment` (receipt photo, receipt PDF) | financial / imagery | May contain bank/UPI and customer details; device-held until upload (F4-21 carve-out) (M11-37) |
| project_tranche.amount_minor / waive_reason; derived state | financial | Reads ride project visibility; customer sees only due label + amount via F5 (M11-55, M11-56) |
| project.system_value, collected-vs-due facts | financial | One reconciled figure everywhere; absent from every installation surface (M08-10, M08-37, M08-43) |
| project_blocker.reason (internal) | financial (internal commercial detail) | Never published to the customer link; only party/reason_class/start/expected_until go out (M08-25, M08-29) |
| project_document_file (files, handover pack, commissioning artefacts) | PII / imagery | Customer paperwork and certificates retained permanently; served through the link token after handover (M08-30, M08-46, M08-48, M08-49) |
| installation_checklist_step.done_by_text | PII | Free-text personal names of non-account crew members (M08-42) |
| UPI pay request + customer-facing money facts | financial | Built on read, never stored; published to F5's no-login token surface; may never gate the page (M11-55, M11-32) |

#### Field workforce & HR-lite

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| location_position.position, captured_at, accuracy_radius | location | Collected only in the work window for tracked seats; 90-day rolling purge; every non-self read audited; pack.data-rights compliance floor; erasure = anonymisation (M09-42/44/57/64/69/70) |
| check_in_record.check_in_position, check_out_position, note, photo attachments | location / PII / imagery | Retained as business records beyond the trail purge; positions measured-tier with radius, never fabricated (M09-19/21/22/57) |
| attendance_record.*, attendance_correction.* | PII | Worker-monitoring data read as judgements about a person; server-confirmed-only; append-only corrections visible to the subject; absence never inferred; fed to M10's register (M09-35/38/39/71) |
| employee_tracking_state.tracked + toggle event history | PII | Both a privacy fact (who is located) and a commercial fact (billed seat); subject notified on every toggle, state always self-visible; audited (M09-11/13/70) |
| geofence_crossing_event.direction, evaluated_at | location | Location-derived personal events tied to a named person and place; kept distinct from acts the person performed; retention bucket unstated (M09-51/56/57) |
| employee_record.phone_e164, emergency_contact_name/phone, work_city_location (+ mirrored name/photo) | PII | Rides pack.data-rights export/erasure determinations; erasure = anonymisation with statutory carve-outs (M10-07, M10-12) |
| employee_document.file (identity documents, contracts, certifications), expiry_date | PII / imagery | Narrowest-read object in M10: Owner, HR/Admin and the employee only, never team scope; replace retains trail; statutory retention carve-outs on erasure (M10-35/38/39, M10-12) |
| leave_request.note | PII | Optional note may carry personal/health-adjacent content; people-records domain scope; decisions attributed (M10-27) |
| audit entries recording who viewed whose location | PII | Sensitive meta-record of surveillance acts; tenant-scoped, retained, exportable (M09-70; stored in audit_log_entry) |

#### Platform services

| Entity.field(s) | Class (PII / credential-secret / financial / location / biometric-none / imagery) | Handling noted in PRD |
|---|---|---|
| audit_log_entry.actor_ref, sender_name | PII | Attribution is permanent and survives deactivation; entries render in viewer language, record language-independent (F2-20, F2 §F2.4) |
| audit_log_entry.change_payload (discount amounts, tranche edits, payments, credential decrypt events, data-rights requests) | financial | Tenant-exportable own-entries-only, 24 months hot; a breach target and compliance artifact; log records only what the product performed (F2-22, F2-23) |
| notification.title, body (materialized) | PII + financial | May carry customer names and money facts pushed to devices; content must never exceed recipient's readable scope; Owner billing/compliance pushes unmutable (F6-16, F6-15) |
| notification.subject_ref (deep link) | PII | Scope re-checked at open; honest "no longer in your scope" landing rather than disclosure (F6-16) |
| target.goal_value | financial | Per-user target visible only own-scoped on the rep's step-back; tenant money data (M13-31, M13-17) |

## 6. Index Recommendations

Logical level only — access paths the PRD itself evidences. Every tenant-owned path is implicitly prefixed by the tenant scope.

### 6.2 Market framework & localization

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| dnd_scrub_entry | phone_e164 (unique) | Pre-dial gate reads the scrub verdict for the number about to be dialed, before every dial | F1-36, F1-39 |
| dnd_scrub_entry | (scrubbed_at) | Daily refresh sweep before the calling window opens; freshness check (age < 24 h) pauses promotional dialing fail-closed | F1-36, F1-15 |

### 6.3 Platform billing & entitlements

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| subscription | tenant + state (unique partial on non-terminal states) | Hot-path billing-state gate on every gated mutation; one non-terminal subscription per tenant | — |
| entitlement | tenant + entitlement_key (unique) | Hot-path entitlement read before every gated action | — |
| usage_event | tenant + meter + billing_period / occurred_at | One rollup query serving usage screen, gates, and invoice overage lines; 80% warning per cap | — |
| usage_event | idempotency_key (unique) | Duplicate/out-of-order metering writes are no-ops | — |
| usage_event | provenance_ref | Usage-screen drill-down deep links from rollup figures to ledger event detail | — |
| subscription_payment | gateway_charge_ref (unique); tenant + subscription + occurred_at | Gateway webhook ingestion — duplicate/out-of-order charge events are no-ops; the latest charge of a subscription | — |
| subscription | trial_expiry; entitled_until | Trial-expiry sweep; 6-hour reconcile-by-poll against the gateway | — |
| subscription | state + last-rung timing (with dunning_event) | Dunning scheduler: find past_due/halted subscriptions due a rung and trials due a nudge | — |
| dunning_event | tenant + subscription + due_at; next_due_at (partial, set) | Billing screen renders dunning state and history; the sweep reads the last notice told and the ladders whose next look has come | — |
| subscription_state_history | subscription + entered_at | Subscription history readable on the billing screen | — |
| subscription_invoice | subscription/tenant + cycle_covered | Invoice list with PDFs on the billing screen; export in every billing state | — |
| storage_gauge_snapshot | tenant + snapshot_date (latest) | Storage gate at upload issuance reads gauge vs ceiling × 1.1; usage screen | — |
| plan_price | market + tier + cycle + currency; pack_version_pin | Price resolution only from the tenant market's book; every billing reads the current book's row | F1-27 |

### 6.4 Tenant configuration, catalog & rates

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| message_template | (tenant, template_key, language) | Lookup by transactional moment + recipient-appropriate language with fallback to original language | M01-55 |
| integration_credential | (probe_status, last_probe_at) per tenant | Scheduled credential probe sweep; surface failing credentials as alert + persistent settings nag | M01-60 |
| pack_rate_entry | (market_pack, item_key, size_step) | Per-derived-line price resolution; cable lookup = smallest priced size ≥ required (round up) | — |
| lead_channel_setting | (tenant, channel_key) | Capture-settings render: every lead source with real live/not-yet status and toggle state | M01-58 |

### 6.5 CRM & marketing

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| customer | (tenant, phone_e164) NON-unique; post-erasure keyed phone hash | Dedupe lookup — the product's hottest query: live as typed, on server apply, in bulk for import preview; must survive anonymisation. Deliberately not unique: M02-12 create-anyway sanctions duplicate rows in one tenant (duplicate_link carries them); same-number saves are taken one at a time (M02-66). A partial unique index over active, unlinked rows is the only uniqueness available, and waits on the duplicate_link grain ruling (§8) | M02-02, M02-07, M02-19, M02-12, M02-66, F1-57 |
| contact | (tenant, phone_e164) | Dedupe match set includes contacts' numbers | M02-02, M02-34 |
| lead | (tenant, lifecycle_state, created_at desc) | Unassigned inbox newest-first; >24h escalation sweep; owner dashboard "needs you" | M02-23, M02-50 |
| lead | (tenant, snooze_wake_date) and (tenant, postponed_resurface_date) | 09:00 tenant-local wake sweep for snoozed and lost=postponed leads | M02-49, M02-51, M02-54 |
| lead | (tenant, stage, last-activity date) | Nightly dormancy sweep: open stages with 30 days zero activity | M02-52 |
| lead | (tenant, owner_ref, stage) | Assign-picker open-lead/overdue counts computed at open; visibility-scoped lists | M02-28, M02 §2 |
| lead | (tenant, monthly_bill); filters on source, stage, city, qualification facts | Leads list sort/filter; aggregate-only audience resolution with running counts | M02-40, M03-10, M03-11 |
| activity | (lead_ref, server_apply_order) and (customer_ref, server_apply_order); filter by kind | Chronological single-stream timeline read per lead/customer, filterable by kind; the failed call-attempt count shown on the lead | M02-35, M02-43 |
| campaign_send | (campaign, state) | Campaign report per-recipient state counts; running count while sending; honest partials | M03-04, M03-49, M03-50 |
| consent_record | (contact_ref, channel_class, recorded_at desc) | Per-recipient consent check at audience resolution and again at send time (fail closed on staleness) | M03-46, M03-34 |
| suppression_entry | (customer_ref, channel_class) | Auto-applied suppression filter on every audience resolution | M03-47, M03-11 |
| campaign_link | opaque_token unique | Inbound attribution: resolve token (or tenant external tag) back to its campaign on capture | M03-35 |
| lead_capture_record | (campaign) | Captures produced per campaign; campaign→pipeline view of captured leads and terminal counts | M03-50, M03-56 |
| capture_failure | (channel_connection, received_at desc) | Channel-health surface listing failures per channel | M03-29, M03-36 |

### 6.6 Site & survey

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| survey_visit | (assigned_surveyor_ref, scheduled_date) ordered by time | Surveyor's home: today's visits by assignee and date, joined to lead/site for address/phone | M04-38 |
| survey | site_ref (unique) | Current survey per site; opening a site with a survey offers "revisit", never "edit" | M04-57 |
| survey_version | (survey_ref, version_no desc); supersedes chain | Latest submitted version; prior versions reachable in full from the current one | M04-57, F4-25 |
| survey_version | status + superseded lookup | Freshness sweep: find designs built on a now-superseded version to set review-needed and block drafts — V2-onward, since no V1 design pins a survey version; the sweep is authored with M04, not with block 9 | M04-66 |
| survey_gap | (survey_version_ref, resolution_state); open-state by lead/site | Open gaps shown on survey, lead and designer hand-off until closed; agenda build fetches open capture_on_site gaps at visit booking | M04-31, M04-32, M04-33 |
| survey_photograph | (survey_version_ref, capture_group); upload status per capture session | Hand-off renders photographs inline by group with tag/source/pin; queue status on SCR-M04-07 only, failed uploads listed with retry-or-discard | M04-63, M04-55 |
| survey / survey_visit | lead/site visibility scope | Every list/search filters by reader's lead/site scope; out-of-scope search returns nothing | M04-61 |
| quarantined_submission | badged_for_attention flag | Surface records failing validation, badged for attention, not hidden | F4-21 |

### 6.7 Design studio

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| design | (tenant, lead_ref, updated_at) | Lead-scoped design list, live counts, sort by recency | — |
| design | (tenant, status); search over name/customer/address | List status filters and search | — |
| design | (pinned_catalog_release), (pinned_price_book_version), (pinned_pack_rules_version) | Self-stale sweep on publishing a newer release/revision | M01-43 |
| design | (pinned_survey_version) | Survey-superseded sweep → review-needed + block draft proposal sending. V2-onward: in V1 the column is null on every row and nothing sweeps — index it with the pin's first real writer, not with block 9 | — |
| design | (tenant, status=awaiting, queued_at ASC) | Sign-off queue oldest-first with waiting time; feeds M13 role-home | — |
| design | (lead_ref, is_recommended) partial-unique path | Exactly one recommended variant per lead; compare grouping | — |
| design_picture | (design_ref) | Read on every canvas load | — |

### 6.8 Proposals, sales execution & voice

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| proposal | lead_ref + status (find open draft) | Resume a draft from the lead — 'Proposal draft — 7/11' | M06-25 |
| proposal | lead_ref; customer (via lead) listing | Proposals listed per lead and per customer; two proposals on one customer render together with withdraw actions | M06-48, M06-58 |
| proposal | marked_shared_at + open-state | Safety-net scan: proposals marked shared and unopened 3 days (agent trigger) | M06-55, M07-33 |
| proposal_version | proposal_ref + version_number desc | Customer link serves the latest generated version; versions screen ordered with change notes | M06-42, M06-45 |
| proposal_version | pin columns (catalog_release, price_book_version, pack_version, design_fingerprint) | Staleness derivation on list, detail and customer rendering — compare pins against live | M06-41, M06-46 |
| task | assignee + due_date + status | My Day: OVERDUE first (due_date < today AND open), then TODAY/UPCOMING; agent task-overdue-2d trigger reads directly | M07-01, M07-05, M07-07 |
| task | lead_ref | Tasks hide with a snoozed lead and return with the wake task | M07-04, §M07.2 |
| call_queue_entry | scheduled_not_before + state | Queue view (who/when/why), window-shifted dial sweep, blocked entries with persisted verdicts | M07-30, M07-35 |
| call_queue_entry | lead_ref (one open entry per lead) | Simultaneous triggers merge into one entry with both reasons; attempts count once | M07-34, §M07.7 |
| call_record | lead_ref + occurred-at | The lead's single timeline; My Day agent-activity block (overnight outcomes on viewer's leads) | M07-01, M07-03, M07-38 |
| call_record | filter axes: customer, outcome, language, config_version, duration | Filterable call log with transcript/recording on tap | M07-57 |
| call_record | period (month) aggregates | Monthly agent performance this-month-vs-last; 'deals it touched' correlation (agent call + response within 3 days) | M07-55, M07-56 |
| call_record | metered_minutes per billing cycle | Usage view reads the real ledger — same numbers as billed | M07-37, M07-59 |
| unanswered_question | asked_count + capture period | Grouped/ordered list — '3 customers asked about hail damage this week' | M07-18, M07-58 |
| handoff_record | created-at + reason | Escalations surface: every handoff with its visible reason | M07-42 |
| routing_policy_version | tenant + latest version | Every escalation resolves the live policy at call start, and in-flight calls keep the version they started with | M07-44 |
| ivr_flow_version | tenant + latest published version | Every inbound call resolves the live flow at answer; in-flight calls finish on their starting version | M07-47, M07-50 |
| user_presence | tenant + state (available) | Ring-time target resolution — the chain level and the IVR's human destination both filter a descriptor's people down to those available | M07-46 |
| telephony_number | byo_status | BYO provisioning status tracking (requested → verifying → active/failed) with notifications | M07-52 |

### 6.9 Customer link

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| link_token | unique token value → owning link | Public open resolution: token → validate (revoked? legacy-expired? ceiling?) → resolve deal/project state → render phase | F5-19, F5-75, F5-76, F5-25 |
| customer_link | by lead ref (the deal) | Deal-side link manager: list a deal's links with labels, contacts, open history and state; mint/re-mint/revoke from there | F5-30, F5-26 |
| link_event | (link ref, moment) ordered | Per-link open history attributed to contact, ordered by moment — 'who opened, when' on the deal | F5-27, F5-31 |
| link_event | (link ref, event class, hour window) | Rate-limit counting per link: 60 views/hour, 5 respond-actions/hour | F5-78 |
| acceptance_record | unique by link ref (and by deal via link) | First-accept-wins re-validation and already-won re-check before recording | F5-47, F5 §F5.6 |
| customer_question | (lead ref, moment) | Question fan-out: notification + timeline entry on the lead | F5-53 |
| customer_question | by link ref | Acknowledgement state re-read on subsequent page opens | F5-53, F5 §F5.7 |
| callback_request | by scheduled lawful moment | Callback scheduling: queue entry at the customer's named time or window-shifted next lawful moment | F5-54 |
| customer_link | by contact ref | Support lookup of a customer's link on the tenant's own record (never via anything in a URL); successor re-mint on contact departure | F5-77, F5 §F5.4/§F5.11 |

### 6.10 Projects, payments & collections

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| project | (tenant, project_number) unique | Server-assigned number from tenant counters; lookup by business identifier | M08-03 |
| project | (tenant, stage, stage_entered_at) | Stage board columned by stage, oldest-first (days-in-stage descending); aged-project surfacing | M08-10..12 |
| project | (tenant, active-flag path: stage ∉ {HANDED_OVER, CANCELLED}) | Active-project count for M12's entitlement gate | M08-07 |
| project | (tenant, source-lead owner) | Sales Executive read-only list of their own won deals (own-scope filter) | M08-18 |
| project_blocker | (tenant, cleared_at IS NULL, party, wait_start_date) | Operations view: active blockers grouped by party, company first, oldest first | M08-23, PS-34 (cited) |
| document_checklist_item | (project, status) | Handover attempt queries and names pending rows; "n of m verified" count | M08-32, M08 §M08.5 |
| project_tranche | (tenant, project, position) unique | Payments screen: schedule rows in order; a project's parts read by project, state and due-ness derived per read (no stored state to index) | M11-52, M11-53, M11-54, M08-39 |
| project_payment | (tenant, project, recorded_at) | Per-project ledger read including reversal pairs; tranche state and outstanding derived from the project's entries | M11-10, M11-36, M11-40, M11-47 |
| project_payment | (tenant, reference_key), partial where reference_key IS NOT NULL | A UTR or cheque number already on a standing receipt is refused | M11-36 |
| project_payment | (tenant, reverses_id) unique, partial where reverses_id IS NOT NULL | At most one reversal per payment | M11-46 |
| project_payment | (tenant, receipt_number) unique, partial where receipt_number IS NOT NULL | Server-assigned receipt number per company | M11-41 |
| project_payment | (tenant, creation_key) unique, partial where creation_key IS NOT NULL | A retried recording finds the entry the first one made | M11-39, F4-07 |
| tranche_request_share | (tenant, tranche, shared_at) | "Shared by <name> · <date>" — the latest share of each part | M11-26 |

### 6.11 Field workforce & HR-lite

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| field_visit | (employee_ref, planned window/day, status) | Technician route today: a person's assigned stops in order, current stop carrying check-in control | M09-33, M09 §M09.3 |
| field_visit | open visits past planned window, per team scope | Team view ordered by what needs attention: visits past window | M09-59 |
| check_in_record | (status = checked_in, check_in_at) per person/coordinator | Open check-ins past the work-hours window surfaced for human close-out | M09-24 |
| check_in_record | (employee_ref, day of check_in_at) | First-check-in-of-day lookup to propose (never write) the day start | M09-37 |
| attendance_record | unique (employee_ref, day) | One start/end per person per day; register per-person per-day calendar | M09-35, M10-25 |
| attendance_record | (tenant, day) | Attendance exceptions: yesterday's unmarked days, start-without-end; HR tenant-wide visibility | M10-26, M09-41 |
| location_position | (employee_ref, captured_at) | Day playback in time order with gaps preserved; route timeline | M09-55 |
| location_position | latest position per tracked employee | Live map: current stop, next stop, time of last position; last-known labelling | M09-43, M09-48 |
| location_position | (captured_at) age scan | 90-day rolling retention purge (or stricter pack period) | M09-57 |
| geofence | by anchor site for incoming-position matching | Server-side crossing evaluation of tracked positions against fences of anchored sites | M09-52 |
| geofence_crossing_event | (geofence_ref, evaluated_at); (employee_ref, evaluated_at) | Crossing recorded on the timeline as an event of the fence; per-person day timeline | M09-51, M09-56 |
| employee_tracking_state | unique (employee_ref); tracked = true subset | Tracked-seat set driving live map, window evaluation and seat-count display before/after toggle | M09-42, M09-12 |
| employee_record | unique (phone_e164) per tenant | Dedupe by phone: re-invite resolves to the same record ("already a member") | M10-03, M10.2 edge cases |
| employee_record | (manager_ref) | Team = direct reports of a manager; every F2 Team-visibility cell resolves over this mapping | M10-31, M10-32 |
| employee_record | (status) | People list filterable by status; "all" includes deactivated with status shown | M10-10, M10-11 |
| leave_request | (status = requested) | People-today queue: leave awaiting a decision | M10-14 |
| leave_request | (employee_ref, date_range) | Register paints approved leave (with type) per person per day | M10-25, M10-28 |
| employee_document | (expiry_date) within tenant lead window | Document-expiry attention items in people-today and on the record | M10-36 |

### 6.12 Platform services

| Entity | Suggested index / access path | Justifying access pattern (from the PRD) | PRD refs |
|---|---|---|---|
| audit_log_entry | (tenant, occurred_at) | Tenant-scoped audit listing and self-export of the 24-month hot window, in every billing state | F2-23 |
| notification | (recipient_user, read_state) | Badge = count of the user's unread records; must match the list and derive from records only | F6-17 |
| notification | (recipient_user, emitted_at desc) with type-group and read-state filters | Centre list newest-first, filterable by type-group and read state; grouped by type + subject class | F6-17, F6-12 |
| notification | (push_sent_marker = false, urgency_class = standard, tenant quiet-hours window) | Held-push queue: standard pushes emitted during quiet hours deliver at the window's end | F6-14 |
| notification_preference | (user, type_group) point lookup | Consulted at push emit to decide whether to push a type-group to this user | F6-15 |
| target | (scope, scope_user, month) point lookup | Dashboard reads "target if set" for this period per tenant/per user, comparing derived actuals | M13-17, M13-14, M13-31 |
| home_preset_ladder | Ordered scan by ladder_position | At sign-in: highest-ladder preset among held presets wins the home; others compose as blocks | M13-10 |



## 7. PRD Traceability

Grain: one row per PRD feature area (not per requirement ID). Covered? = yes / partial / gap / n-a (no stored data).

### 7.1 Identity & tenancy

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| F2 | Sign-off capability and record (F2-03/04) | design_signoff (studio domain) via F2.M05 capability rows | yes |
| F2 | Checklist tick attribution incl. no-login crew (F2-07, PS-28) | installation_checklist_step (projects domain) | yes |
| F2 | Audience law: customer never a user (F2-18) | user_account vs customer_link (customer-link domain) separation | yes |
| F2 | Owner/Manage-team guard rails (F2-19) | membership_role guarded transitions + audit_log_entry | yes |
| F2 §F2.4 | Append-only audit log, covered events, retention, export (F2-22/23) | audit_log_entry (platform-services domain) | yes |
| F2 | Platform-staff read-only, always audited (F2-24) | audit_log_entry actor reference | partial (the ENTRY is built by `T-FPLAT-004`; the read-only back-office surface exists in no task — `docs/tasks/deferred.md`) |
| 02-personas | Persona home-screen queries (PS-07/11/13/16/18/21/26/30/32/34/36) | n/a (no stored data — query compositions over other domains' entities) | n/a (no stored data) |
| 02-personas | Phone as identity and dedupe key (PS-37) | user_account.phone_e164; customer/lead phone (crm domain) | yes |

### 7.2 Market framework & localization

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| F1 pack.tax | Scheme-neutral tax + IN GST/IRN/retention (F1-08, F1-13, F1-28..32) | market_pack_version.pack.tax; tax_registration [config]; subscription_invoice [billing] | yes |
| F1 pack.subsidy | Versioned subsidy model, DCR gate, incentive stage (F1-14, F1-33..35) | market_pack_version.pack.subsidy; pack.certificationSchemes | yes |
| F1 pack.calling-rules | Voice/messaging floors, DND scrub, consent, AI disclosure (F1-15..17, F1-36..39) | market_pack_version.pack.callingRules; dnd_scrub_entry; consent_record [crm] | yes |
| F1 pack.payment-rails | Mandate ladder/caps, payment-mode open sets, localisation (F1-18, F1-40..43) | market_pack_version.pack.paymentRails; payment_mandate [billing] | yes |
| F1 pack.certification-schemes + standards | Scheme set, catalog badging, engineering-standards labels (F1-19, F1-20, F1-44, F1-45) | market_pack_version.pack.certificationSchemes; scheme-keyed certifications as values on catalog items (`T-M01-027`) | yes |
| F1 pack.formats | Currency/digits/date/timezone/holidays/phone/OTP/units (F1-21, F1-46..50) | market_pack_version.pack.formats | yes |
| F1 pack.display-labels | Stage/blocker labels, skippable set, document checklist (F1-22, F1-51, F1-52) | market_pack_version.pack.formats (display labels) | yes |
| F1 | Utility directory and wait attribution (F1-53) | market_pack_version.pack.formats (utility directory); site [survey] holds the selected utility as a value | yes |
| F1 pack.data-rights | DPDP roles, residency, rights map, erasure/retention (F1-23, F1-24, F1-54..59) | market_pack_version.pack.dataRights; consent_record [crm]; erasure = anonymisation on owning entities | partial — whether rights requests (export/erasure/correction) are tracked as stored records is open |
| F1 price book | Per-market book, per-currency plan rows, draft add-on rates (F1-25..27, F1-60, F1-61) | market_pack_version.pack.priceBook, plan_price [billing] | yes |
| F3 | Product-level language set + readiness gate (F3-01, F3-25..27) | no entity: the set is `UI_LANGUAGES` in domain, consumed by contracts; readiness is a build fact — fonts, plurals, catalogs — that no stored flag can make true (owner ruling 2026-09-07) | n/a (no stored data) |
| F3 | Runtime English fallback, reader-language render, translated catalog content (F3-05..07) | product translation catalog is shipped content, not tenant-stored data | n/a (no stored data) |
| F3 | Never-translated set, naming law, closed vocabularies (F3-08, F3-11, F3-12) | storage constraints across all entities (byte-identical values, neutral machine values) | n/a (no stored data) |
| F3 | Tenant-authored content (F3-10): document copy one value, message templates per language | message_template [config]; price-book rate names, document templates (`T-FPLAT-089`) | yes |
| F3 | Formatted values carry provenance/staleness/disclosures everywhere (F3-24) | rendering duty; provenance fields live on owning domain entities | n/a (no stored data) |
| F3 | Voice-agent language set independent of interface set (F3-29) | agent_config_version [sales]; where the per-customer language is captured is open (M02/F5/M07) | partial |

### 7.3 Platform billing & entitlements

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| 01 | One subscription per tenant, unlimited seats, org-level billing (OV-29, OV-42) | subscription, plan; no seat entity by design | yes |

The billing PRD is being redesigned, so no other row traces here; the built tables are answered by `packages/db/src/schema/`.

### 7.4 Tenant configuration, catalog & rates

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| M01 §M01.8 | Message templates (M01-55) | message_template (key × language, seeded + tenant-authored) | yes |
| M01 §M01.9 | Agent & voice config with versioned history (M01-56, -57) | agent_config_version (sales domain); statutory floor from market_pack | yes |
| M01 §M01.10 | Capture channel settings (M01-58) | lead_channel_setting | yes |
| M01 §M01.10 | Integration credentials (M01-60) | integration_credential; decrypt events in audit_log_entry | yes |

### 7.5 CRM & marketing

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| M02 capture | Quick add, phone-only save, segment, source badges, inbound voice (M02-01, 03, 05, 13, 14, 15) | lead, customer, lead_capture_record | yes |
| M02 dedupe | On-capture dedupe, three-fact sheet, three choices, create-anyway, same-moment collision (M02-02, 07..12, 66) | customer, contact, activity, customer↔customer duplicate link | partial (no junction entity; grain open) |
| M02 referral | Bidirectional attribution, no credit ledger (M02-16) | referral (customer→referral, lead→referral) | yes |
| M02 channel toggles | Toggle governs new capture only; manual always on (M02-17, 64, 65) | lead_channel_setting (config domain) | yes |
| M02 import | Wizard, preview counts, async job + full report (M02-18..21) | lead_import, lead_import→lead | yes |
| M02 inbox & triage | Single unassigned queue, server-completed triage (M02-23, 67) | lead (lifecycle_state), activity | yes |
| M02 assignment | Manual assign, picker counts, append-only history, owner notification (M02-27..31) | lead_assignment, lead.owner_ref, notification (platform-services) | yes |
| M02 messaging action | Transactional message, visit confirmation, one reminder per visit (M02-33, 47, 48) | channel_connection, message_template (config), activity | partial (no transactional-send record entity — tracked in §8.1) |
| M02 contacts | Name/phone/role, tenant-extendable labels, one primary (M02-34) | contact, contact_role_label | yes |
| M02 timeline | Append-only stream, per-field LWW with activity per change (M02-35, 36) | activity | yes |
| M02 compliance flags | Do-not-call and preferred language from day one, the voice-only flags with voice; wrong-number flag (M02-37, 44) | customer, consent_record | yes |
| M02 qualification & value | Six inline facts, estimated value provenance, monthly bill (M02-38..40) | lead | yes |
| M02 funnel & R9 | Eight stages, closed reason sets, snooze/dormant/junk/reopen, surfacing law (M02-41, 42, 49..56, 58) | lead (stage, lifecycle_state, prior_stage, reasons, dates) | yes |
| M02 call attempts | Retry logging and the failed-attempt count; the agent handoff returns with voice (M02-43) | activity / call_record (sales); count derived, never stored | yes |
| M02 visit booking | Booking creates M04-owned visit (M02-46, 48) | survey_visit (survey domain owns relationship) — V2, M04, while lead-side booking is V1 block 3 | partial (what a V1 booking writes is unsettled — §8.1) |
| M02 won→project | Atomic project creation (M02-57) | project (projects domain owns relationship) | yes |
| M02 merge | Survivor/tombstone, re-point, full audit, no-money proof (M02-59..63) | customer.merged_into/merge_status, activity | yes |
| M03 lanes & pack law | Campaign vs transactional lanes; pack compliance data; inbound voice is M07's (M03-03, 06, 25) | channel_connection, market_pack_version (market) | yes |
| M03 campaigns | Six parts, six states, single send moment, freeze rules (M03-08, 09, 12, 13) | campaign | yes |
| M03 audience | Aggregate-only builder, resolution + exclusions, send-time delta (M03-10, 11, 14) | campaign (audience_definition, resolved summaries, delta) | yes |
| M03 send reporting | Channel-reported states only, honest partials, throughput ceilings (M03-04, 26, 49, 50, 55) | campaign_send | yes |
| M03 test send | Nominated recipient, sample tokens, real meter burn (M03-15) | campaign_send, usage_event (billing) | yes |
| M03 channel connections | Tenant-owned identities, state machines, per-channel rules, health surface (M03-18..24, 27..29) | channel_connection, lead_capture_form | yes |
| M03 capture funnel | Into M02 inbox via dedupe, attribution, failure log, opaque links (M03-07, 30..33, 35, 36) | lead_capture_record, capture_failure, campaign_link | yes |
| M03 templates | Registration lifecycle, per-language content, token fallbacks (M03-38..41) | campaign_template | partial (channel-binding grain open) |
| M03 consent & suppression | Ledger per contact per class, fail-closed gating, permanent suppression (M03-34, 46, 47) | consent_record, suppression_entry | yes |
| M03 metering & spend | Meter burn = billed counts, overage approval, draft rates not sellable (M03-44, 45, 52) | campaign meter fields, usage_event, entitlement (billing) | yes |
| M03 send windows | Out-of-window refusal, pause/resume at window edges (M03-48) | campaign + market_pack_version calling-rules data | yes |
| M03 paid social | Spend settles tenant-direct, never platform money path (M03-51) | — | n/a (no stored data) |
| M03 analytics & export | Correlation-only reporting, campaign→pipeline view, export in every billing state (M03-53, 56, 57, 58) | reads over campaign, campaign_send, lead_capture_record | yes |

### 7.6 Site & survey

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| M04 §M04.1 | Two modes, one record kind; mode rules as guidance (M04-01..06) | survey, survey_version (mode, provenance, remote-unreliable mark) | yes |
| M04 §M04.2 | Address entry, building confirmation, the picture, calibration, imagery age (M04-08..13) | site, survey_version (building pick, calibration, remote-unreliable); design_picture is studio-owned (§2.7, design-parented) and referenced from here, never owned | yes |
| M04 §M04.3 | The roof drawn by hand or set up by AI on the picture (M04-22) | design_picture — studio-owned (§2.7/§3.7, design-parented); M04 references it when it lands | yes (entity lives in §2.7) |
| M04 §M04.4 | Imagery coverage failure and the blank-canvas fallback (M04-25..28) | survey_version records the outline's basis (M04-28) | yes |
| M04 §M04.5 | Gap register: five gaps, four resolutions, visit agenda (M04-29..33) | survey_gap; visit_gap_agenda_entry junction | yes |
| M04 §M04.6–.8 | Five capture groups: electrical, shading, access, structure; sanctioned load (M04-42..46) | survey_version fields; roof_obstruction | yes |
| M04 provenance | Per-field tiers, re-tiering, upgrade shown before commit (M04-34, 35, 37) | survey_version per-field tiers; roof_obstruction height tier | yes |
| M04 §M04.7/.11 visits | Surveyor home, visit lifecycle, could-not-complete + one message (M04-38, 58, 60) | survey_visit (incl. reschedule chain, produced version) | yes |
| M04 §M04.9 | Draft restore, quarantine, submit never blocked, idempotent (M04-48, 51, 52) | quarantined_submission; survey_version status/flags | partial (draft locus open) |
| M04 §M04.10 | Photographs: reference-only, tag+source, one device queue, version-bound (M04-53..56) | survey_photograph; roof_obstruction pin | yes |
| M04 §M04.11 | Versioned-append, supersession, version-kept notice (M04-57, M04-37) | survey, survey_version supersedes self-ref | yes |
| M04 address correction | On-site/remote correction propagates to site (M04-12, M04-59) | site ← survey_version correction path | yes |
| M04 visibility/permissions | Capability-gated capture; lead/site scope (M04-06, M04-61) | F2 matrix (capability/role_capability, identity domain); lead → survey scoping | n/a (no stored data of its own) |
| M04 attribution | Every consequential act attributed; capture time display-only (M04-62) | captured/submitted/resolved/cancelled-by fields; audit_log_entry | yes |
| M04 §M04.12 hand-off | Complete named designer brief (M04-63, M04-64) | derived read over survey_version + photographs + gaps + tile | yes |
| M04 supersession reconciliation | Review-needed marker, drafts blocked, sent pinned (M04-66) | survey_version supersedes; design's **optional** survey-version pin (studio domain) — reachable only from V2, since no V1 design carries the pin | yes |
| M04 vendor neutrality | Imagery as a port; energy never depends on it (M04-09, M04-27) | no stored provider data — Google's picture is fetched each time; energy is F8/M05's | n/a (no stored data) |
| M04 no-gating | No physical-visit gate on design/proposal/price (M04-04, M04-05) | guidance only; rule-4 mark stored on survey_version (see §M04.1 row) | n/a (no stored data) |

### 7.7 Design studio

The studio is rebuilt from scratch (`docs/build-order.md`); its PRD rows are not written yet, so this domain traces to none.

### 7.8 Proposals, sales execution & voice

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| M06 | One proposal object / naming law (M06-01) | proposal; 'quote' as search-alias only (no entity) | yes |
| M06 | Entry paths & provenance (M06-02..05) | proposal.path, provenance tiers; design→proposal; lead→proposal | yes (a Path B typed figure carries the assumed tier) |
| M06 | Proposal type (M06-06) | proposal.type (capex\|opex_ppa), document-only branching | yes |
| M06 | Builder step field sets (M06-07..12, M06-15..17) | proposal field blocks (company, achievements, performance, financial, timeline phases, T&C, client details, bank details) | yes |
| M06 | Payment terms step (M06-13) | proposal_tranche; proposal→proposal_tranche | yes |
| M06 | Quick mode & loss-free expansion (M06-18..20) | same proposal object; defaults at fill time | partial — quick-mode state persistence open |
| M06 | Generate gate (M06-23, M06-27, M06-30, M06-36, M06-37) | validations over proposal_component_line, proposal_tranche, money fields; certification-compliance field | yes |
| M06 | Draft persistence / commit-on-blur (M06-25) | proposal draft status + step-completion metadata | yes |
| M06 | Entitlement checkpoint (M06-26) | entitlement (billing domain), creation-time only | yes |
| M06 | Components & catalog resolution (M06-27..31) | proposal_component_line; catalog_item→proposal_component_line | yes |
| M06 | Money block & pack incentive (M06-34, M06-35, M06-38) | proposal money fields; market_pack_version→proposal_version pin | yes |
| M06 | BOM detail & margin (M06-39) | bom_line (studio domain) feeding proposal money | partial — edit locus open |
| M06 | EMI (M06-40) | proposal.emi_enabled + emi_interest_rate | yes |
| M06 | Server money & staleness (M06-41, M06-46) | proposal_version pins; staleness derived, never stored | yes |
| M06 | Versioning & server identifiers (M06-42..44) | proposal_version + four pins + change_note; server counters | yes |
| M06 | Status machine, share & tracking (M06-45, M06-53, M06-54, M06-57) | proposal.status, marked_shared_at; customer_link/link_event (customer-link domain) | partial — status locus ambiguity |
| M06 | Path B→A upgrade (M06-47) | proposal_version.creation_trigger = upgrade | yes |
| M06 | Duplicate (M06-48) | proposal self-relationship (duplicated from) | yes |
| M06 | Tenant document defaults (M06-49) | proposal_template_settings, timeline_template, message_template (config domain) | yes |
| M06 | Rendering honesty, PDF, fact-traceability (M06-50..52) | proposal_version disclaimer labels + PDF artifact | partial — claim→fact mapping persistence open |
| M06 | Recommended system / variants (M06-56) | design recommended flag (studio domain) | yes |
| M06 | Share auto-task (M06-55) | proposal→task with provenance_rule | yes |
| M06 | Two proposals / withdraw (M06-58) | proposal.status (superseded/declined-by-tenant) | partial — status value open |
| M07 | My Day assembly (M07-01..04) | read surface over task, call_queue_entry, call_record, lead states | n/a (no stored data) |
| M07 | Task system (M07-05..07) | task; lead→task; user_account→task | partial — status vocabulary unenumerated |
| M07 | Agent configuration (M07-09..15, M07-22, M07-23, M07-34) | agent_config_version (floors, window, switches) | yes |
| M07 | Knowledge base & learning loop (M07-16..20, M07-25, M07-26) | knowledge_base_section, unanswered_question, agent_review_item | partial — KB change-history granularity open |
| M07 | Compliance gate & consent (M07-27..32, M07-40) | customer compliance fields (crm), call_queue_entry.gate_verdict, call_record write-backs | yes |
| M07 | Triggers & call queue (M07-33..37) | call_queue_entry; agent_config_version pin; consent evidence | partial — post-dial states / uniqueness scope open |
| M07 | Call ledger (M07-38, M07-39, M07-41, M07-57) | call_record (full field set, always written) | yes |
| M07 | Handoff, routing, presence (M07-42..46) | handoff_record, routing_policy_version (V1, platform-seeded default), user_presence | partial — per-call policy/IVR pins open; ring-group destination modelling open (§8) |
| M07 | IVR & inbound degradation (M07-47..50) | ivr_flow_version (V1, platform-seeded default with a mandatory fallback route); call_record IVR markers | partial — missed-call-log shape open |
| M07 | Telephony numbers & adapters (M07-51..54) | telephony_number — the platform row server-provisioned in V1 because outbound calling needs its only lawful origin; the BYO kind and its status machine with the V2 wizard (M07-52) | partial — adapter capability declarations live outside the tenant model (platform integration config); platform-number provisioning trigger open (§8) |
| M07 | Agent analytics (M07-55, M07-56, M07-58) | derived aggregates over call_record, unanswered_question | n/a (no stored data) |
| M07 | Voice usage metering (M07-37, M07-59) | call_record.metered_minutes → usage_event (billing domain owns that edge) | yes |
| M07 | Close-out: won/lost/reopen (M07-62..65) | lead reasons (crm), proposal_version→project (projects domain), acceptance_record (customer-link domain) | yes |
| M07 | Agent inbound capture (M07-48) | lead_capture_record / dedupe flow (crm domain) | yes |

### 7.9 Customer link

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| F5 §F5.1 | Pre-link deal-moment messages: visit confirmation, survey close-out promise, day-two design-wait, accept confirmation auto-send (F5-13, F5-14, F5-16, F5-48) | message_template, channel_connection, task (other domains) | yes |
| F5 §F5.2 | Statutory calling floor, opt-out with timestamp and source, three-lane law (F5-11) | consent_record, suppression_entry (crm); callback_request consent timestamp | yes |
| F5 §F5.3 | Link identity, minting, one-URL-for-life, one framework (F5-02, F5-19, F5-20, F5-80) | customer_link; lead→customer_link | yes |
| F5 §F5.3 | Scopes, token properties, permanence, revocation (F5-21, F5-22, F5-75, F5-76) | link_token; customer_link→link_token | yes |
| F5 §F5.3 | Billing-state immunity — never gated over money either direction (F5-23, F5-24, F5-60) | n/a (negative constraint: link state never couples to subscription state) | n/a (no stored data) |
| F5 §F5.4 | Named per-contact links, open attribution, deal-side link manager (F5-26, F5-27, F5-30) | customer_link, link_event; contact→customer_link | yes |
| F5 §F5.4 | Delivery states only where channel reported; opens as own evidence (F5-28) | link_event; delivery states on sending-channel records (crm/platform-services); fallback stores none | yes |
| F5 §F5.5 | Page rendering: language, provenance tiers, disclosures, one computed set, pinned versions (F5-05, F5-08, F5-32–F5-40) | customer language (crm customer), proposal_version (proposals), design_signoff gate (studio) — read-only rendering | yes |
| F5 §F5.6 | Acceptance: sole path, OTP setting, one-time attributed record, server re-validation (F5-43–F5-49) | acceptance_record; customer_link→acceptance_record; proposal_version→acceptance_record | partial (version-ref storage open) |
| F5 §F5.6 | Negotiation and decline (F5-50, F5-51) | proposal_version new version (proposals); link_event declined/negotiate; lost reason + suppression_entry (crm) | yes |
| F5 §F5.7 | Ask-a-question path (F5-52, F5-53, F5-56) | customer_question; customer_link→customer_question; lead→customer_question | yes |
| F5 §F5.7 | Requested-callback path (F5-54) | callback_request; call_queue_entry (sales) | yes |
| F5 §F5.8 | Progress phase: stages, blockers, no invented facts (F5-61–F5-67) | project, project_blocker (projects) — rendered as published, no customer-link storage | yes |
| F5 §F5.3–.10 | Named person with phone number on the page every phase, surviving close (F5-55, F5-73) | no entity/field carries the source — open question | gap |
| F5 §F5.9 | Payment surface: due tranche, instrument, receipts as published (F5-57–F5-59) | project_tranche, project_payment, collections_settings (UPI request built on read; bank details from the business profile) — read-only | yes |
| F5 §F5.10 | Handover pack, permanence, respond-scope death (F5-70, F5-71, F5-74) | project_document_file, document_checklist_item (projects); link_token per-scope lifetime | yes |
| F5 §F5.10 | Referral ask at handover, attribution only (F5-72) | referral (crm) with customer/lead attribution | yes |
| F5 §F5.10 | Evening-before crew message: template row, pack send hour, statutory window (F5-68) | message_template crew_arrival (config); market_pack send-hour default (market) | yes (IN values authored 2026-08-26 at F1-62: empty window, 19:00 tenant-local send hour) |
| F5 §F5.11 | Rate ceilings and honest failure page (F5-25, F5-78) | link_event as counting basis; counter persistence explicitly engineering | partial |
| F5 §F5.11 | Audit: every act append-only, tenant-scoped, exportable (F5-31, F5-79) | audit_log_entry (platform-services); link_event | yes |
| F5 §2 | No-account law; challenge is not a credential (F5-01, F5-45) | n/a (negative constraint — no stored data may exist) | n/a (no stored data) |
| F5 §F5.11 | PII minimisation, no third-party code, no PII in URLs (F5-29, F5-77) | link_event restricted fields; acceptance_record commitment-only PII | yes |
| F5 §F5.10 | Branding and white-label: same pages, same properties, unremovable content (F5-81–F5-83) | branding_settings (config) | partial (custom-domain forward-compat open, F5-82) |

### 7.10 Projects, payments & collections

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| M08 §M08.1 | Project creation, numbering, inheritance by reference (M08-02..05, 07) | project; lead/customer/site/design/survey/proposal_version/market_pack_version → project | yes |
| M08 §M08.2 | Stage machine, board, days-in-stage, stage events (M08-08..15) | project.stage/stage_entered_at; due-trigger via due_on_stage; stage-history storage shape open | partial |
| M08 §M08.3 | Project detail + one polymorphic timeline (M08-16, 17) | activity (crm-owned, anchored on lead/customer/project — 3.5); project→activity | yes |
| M08 permissions | Sales Executive read-only own won deals (M08-18) | authorization over project via own-scope; no new stored data | n/a (no stored data) |
| M08 §M08.4 | Blockers and wait attribution (M08-20..29) | project_blocker; utility → project_blocker; F5 facts (party/reason_class/start/expected_until) | yes |
| M08 §M08.5 | Document checklist and files (M08-30, 31, 32, 34) | document_checklist_item; project_document_file | yes |
| M08 §M08.6 | Collection schedule and money surface (M08-35..39) | project_tranche; project_payment; one-figure collected-vs-due derived | yes |
| M08 §M08.7 | Installation checklist execution (M08-41..43, 45) | installation_checklist_step; design → step derivation | yes |
| M08 §M08.8 | Handover, pack, referral ask (M08-46, 47, 49) | document_checklist_item verified rows; customer_link phase; referral (crm); pack snapshot + ask-outcome storage open | partial |
| M08 commissioning | Commissioning artefacts retained (M08-48) | project.commissioning_artifact_refs; distinct-object shape open | partial |
| M08 §M08.9 | Cancellation, never delete (M08-51..53) | project.cancellation_reason, terminal CANCELLED; ledger/receipts unaffected | yes |
| M08 scope laws | Closed surface set; OPEX/PPA never branches (M08-01, 06) | no project-side data (proposal type is M06's) | n/a (no stored data) |
| M11 posture | Platform never touches funds; two money systems never mix (M11-01..03) | separate collections entities vs billing-domain entities/vocabulary | yes |
| M11 rails | Pack payment-rails vocabulary (M11-05, 35) | project_payment.mode validated against market-pack vocabulary | yes |
| M11 engine | Online-only mutations, idempotent retry (M11-06, 39) | server-write behaviour only | n/a (no stored data) |
| M11 audit | Every money event audited, the payment-request share included (M11-07) | audit_log_entry (platform-services); tranche_request_share | yes |
| M11 §M11.2 | Schedule inheritance and arithmetic (M11-08, 09, 13..16) | project_tranche (from the version in force's plan, else payment terms, at Mark won) | yes |
| M11 tranche states | Derived state and stage-driven due-ness (M11-10..12) | project_tranche state derived from project_payment and stage history; due_on_stage mapping | yes |
| M11 §M11.3 | Gateway connection and credentials (M11-17..23) | none — no payment gateway (owner ruling 2026-11-11); collections_settings holds the company's UPI ID | n/a |
| M11 §M11.4 | Payment links and supersession (M11-24..26, 30, 31) | none — no payment link (owner ruling 2026-11-11); UPI request built on read; tranche_request_share records each share | n/a |
| M11 confirmation | Confirmation and reconciliation healing (M11-27..29) | none — no gateway confirmation, webhook or sweep (owner ruling 2026-11-11) | n/a |
| M11 §M11.5 | Manual recording, append-only ledger (M11-33, 34, 36..40) | project_payment; project ledger relationship | yes |
| M11 receipts | Receipt is the rendered entry, instant publish (M11-41, 45) | project_payment (receipt_number; no separate receipt entity); facts to customer_link | yes |
| M11 §M11.6/7 | Reversal, waiver, cancellation money (M11-46..51) | project_payment self-reversal; project_tranche waive fields | yes |
| M11 honesty | Provenance qualifiers, one figure, never stale (M11-42..44) | every entry person-recorded (no account-confirmed tier); collected-vs-due derived once | yes |
| M11 surfaces | Payments screen, finance home, overdue surfacing, ITM exclusion (M11-52..54, 56) | derived reads over project_tranche/project_payment; "receipts waiting to be recorded" queue has no backing object | partial |
| M11 customer | Customer-surface money facts, never a gate (M11-32, 55) | project_tranche/project_payment facts and the UPI request via customer_link (F5) | yes |

### 7.11 Field workforce & HR-lite

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| M09 | Included-tier field basics — check-in/out and visit logging free for all (M09-02/05/17/18) | check_in_record, field_visit, attendance_record | yes |
| M09 | Tracked bundle & per-employee toggle (M09-03/04/10..15/65/66) | employee_tracking_state (+ toggle events metered to usage_event, billing domain) | yes |
| M09 | Tracked-seat pricing display (M09-16) | market_pack_version.pack.priceBook / plan_price (billing domain) | yes |
| M09 | Field-record write boundary and no-scoring laws (M09-08/09) | — (behavioural constraints only) | n/a (no stored data) |
| M09 | Check-in/out capture semantics (M09-19/21/22/23/24) | check_in_record; employee_record→check_in_record; field_visit/site anchors | yes |
| M09 | Visit model, outcomes, reschedule, unplanned stops (M09-26..32) | field_visit; lead/survey_visit/project→field_visit; self-reschedule relation | yes |
| M09 | Attendance capture & corrections (M09-35/37/38/39/40/41/71) | attendance_record, attendance_correction | yes |
| M09 | Live location, trail, playback (M09-42..48, M09-55) | location_position | yes |
| M09 | Geofencing (M09-49..53) | geofence, geofence_crossing_event; site→geofence | yes |
| M09 | Activity timeline & team visibility (M09-54/56/58..62) | derived over check_in_record, field_visit, location_position, geofence_crossing_event, attendance_record + employee_record.manager_ref | partial (storage shape of typed timeline open — see open questions) |
| M09 | Privacy laws, retention & data-rights (M09-57/64/67/68/69) | location_position retention policy; market_pack_version (pack.data-rights) | yes |
| M09 | Audit incl. reads of location (M09-70) | audit_log_entry (platform-services domain) | yes |
| M10 | Employee record identity & lifecycle (M10-03/06/07/08/10/17) | employee_record; user_account→employee_record | yes |
| M10 | Role display and people-records visibility domain (M10-04/05/09) | — (mirrors F2 role_capability matrix, identity domain; no M10 storage) | n/a (no stored data) |
| M10 | People list & people-today queue (M10-11/13/14/15) | derived over employee_record, invitation, leave_request, employee_document, attendance_record | yes |
| M10 | PII export & erasure (M10-12) | policy over employee_record, employee_document | yes |
| M10 | Offboard flow (M10-18..22) | employee_record status; reassignment via owning modules; audit_log_entry for blocked attempts | partial (prepared-offboard persistence open — see open questions) |
| M10 | Attendance register split & exceptions (M10-23..26, M10-29, M10-30) | attendance_record, attendance_correction (field domain), leave_request, register_holiday | yes |
| M10 | Leave request-and-decision (M10-27) | leave_request, leave_type | yes |
| M10 | Tenant holiday calendar on the attendance register (M10-28) | register_holiday (hr domain) — separate data from the calling-window tenant_holiday (F1-50) | yes |
| M10 | Flat manager mapping (M10-31..34) | employee_record self-relation (manager_ref) | yes |
| M10 | Employee documents (M10-35..39) | employee_document, employee_document_type (+ storage meter via usage_event / storage_gauge_snapshot, billing domain) | yes |

### 7.12 Platform services

| PRD area | Requirement cluster | Entities / relationships | Covered? |
|---|---|---|---|
| F4 | Server truth: identifiers and money server-assigned; server apply order, capture time display-only (F4-04, F4-19) | server-assigned ids on all entities; activity (capture_time + apply order), survey_version | yes |
| F4 | Survey versioned-append + idempotent submissions (F4-07, F4-14, F4-25) | survey → survey_version (immutable chain, version-kept notice); `creation_key` + `creation_fingerprint` on every row a create route writes — tenant, invitation, tranche_template (migration 0012, T-FPLAT-011), project_payment (migration 0062) | yes |
| F4 | Design optimistic version check, no merge (F4-15) | design (server version basis) | yes |
| F4 | Lead per-field LWW + mandatory activity entry + stage machine (F4-16) | lead → activity (kind, actor_type, actor_ref, capture_time, server_apply_order, body) — activity defines NO field/old/new columns, so the changed-field triple is carried only inside free-text body; lead → lead_stage_transition covers the stage machine | partial (per-field LWW's changed-field record is unmodeled; audit_log_entry.change_payload carries old→new for audited events only) |
| F4 | Visit status forward-only (F4-17) | field_visit / survey_visit status | yes |
| F4 | Field capture never unrecoverable (F4-21) | survey_photograph (device-held upload queue), quarantined_submission | yes |
| F6 | Notification type registry — day-one enum, channels, grouping, urgency (F6-05, F6-10..13) | notification_type | yes |
| F6 | Notification record: deep link, read state, emit-language freeze, scope, horizon (F6-02, F6-06..08, F6-16, F6-19) | notification; user_account → notification; polymorphic subject → notification | yes |
| F6 | Quiet hours + per-user push mutes (F6-14, F6-15) | notification_preference; tenant quiet-hours setting (tenant/config field); held-push state unmodeled | partial |
| F6 | Notifications/search never billing-gated (F6-09, F6-24) | — | n/a (no stored data) |
| F6 | Global search: scope-filtered, identifier-first, alias, junk/merged honesty (F6-20..25) | query surface over lead, customer, site, proposal, project, catalog_item; junk/merged state on lead/customer | n/a (no stored data) |
| F6 | Message templates: seeded keys × language, tenant-extendable (F6-26, F6-27) | message_template (config domain) | yes |
| F8 | Four-tier provenance on every user-visible number; weakest-wins aggregation (F8-01..06) | tier fields on survey_version, design, bom_line, proposal_version, proposal_component_line | yes |
| F8 | Energy source labels + fallback provenance chain (F8-08..11) | design per-figure source label; proposal_version figure payloads | yes |
| F8 | Staleness derived from pinned inputs, never stored (F8-12..14, F8-17..19) | design / proposal_version pins → catalog_release, price_book_version, market_pack_version | yes |
| F8 | Sent-document immutability; one figure one source (F8-15, F8-24) | proposal_version (immutable, pinned; per-figure payload storage shape open) | yes |
| F8 | Indicative documents, survey basis, projection assumptions (F8-20..23) | proposal / proposal_version (indicative flag, basis line, assumptions block); survey_version basis is the V2 path only — in V1 a document has no survey behind it and what its basis line states is unmodeled | partial (V1 basis line owed — §8.1) |
| F8 | Structural adequacy never computed; append-only human sign-off (F8-25..29) | design_signoff, signoff_comment; design.signoff_status | yes |
| F8 | Honest reporting semantics: correlation, won-means-signed, cancelled stops counting (F8-30, F8-32) | derived at read over lead/project/call_record states | n/a (no stored data) |
| F8 | Usage honesty: billed = enforced = shown, 80% disclosure (F8-33) | usage_event ledger, storage_gauge_snapshot, entitlement | yes |
| F8 | Declared degradation + fail-fast (F8-35, F8-36) | outcome recorded on owning records (e.g. call_record flags); no dedicated entity | partial |
| M13 | Dashboards store nothing; inline monthly target the sole write (M13-02, M13-17, M13-31) | target; user_account → target | yes |
| M13 | Role-decided home via fixed preset ladder (M13-09, M13-10, M13-13) | home_preset_ladder; role_preset; membership_role (held presets) | yes |
| M13 | Owner/manager dashboards, attention list, cash, pipeline, win/loss, cycle time (M13-14..16, M13-22..27) | derived reads over lead, lead_stage_transition, proposal, project, project_stage_transition, tranche, referral, task | partial (M13-22 time-in-stage and M13-24 lead-created-to-won/lost duration, per-funnel-stage duration and per-segment medians are only derivable because lead_stage_transition was added for exactly this; before it the funnel had no stage history at all — lead carried one scalar prior_stage and the rest lived in free-text activity rows) |
| M13 | Agent & campaign reporting with correlation caveats (M13-28, M13-41..46) | derived reads over call_record, unanswered_question, campaign, usage_event rollups | n/a (no stored data) |
| M13 | Field/people rollups — facts and gaps only, no scores (M13-47, M13-48) | derived reads over M09/M10 records (tracked seats only for live/playback) | n/a (no stored data) |
| M13 | Exports: every read exportable, qualifiers travel, scope-exact, every billing state (M13-08, M13-52..54) | derived snapshots at export time; no stored export entity (PRD silent) | n/a (no stored data) |
| M13 | Pushed monthly summaries + trial-to-paid launch metric (M13-21, M13-45, M13-51) | notification_type rows (dashboard/agent summary); conversion event taxonomy storage unspecified | partial |
| 01/03 | One tenant = one market = one currency; new market = rows not schema (OV-19) | tenant (market_key, currency); market_pack; plan_price | yes |
| 01/03 | Phone as identity anchor both sides; dedupe before save (OV-31, PS-37) | user_account.phone (unique); customer/lead phone dedupe key | yes |
| 01/03 | Customer never a user — tokenised link only (OV-32) | customer_link, link_token, link_event, acceptance_record | yes |
| 01/03 | One record travels; mark-won creates the project atomically (03 §2, M07-62) | lead → project (1:1); customer/site/design/proposal chain, with survey an optional V2 link inside it and never a step the chain waits on | yes |
| 01/03 | Money-never-stale + four-tier provenance law (OV-22) | pins + tier fields on design, proposal_version, bom_line | yes |
| 01/03 | Soft-block: reads/search/export/links work in every billing state; nothing deleted for non-payment (OV-26) | subscription state machine, entitlement; never-delete posture across all entities | yes |
| 01/03 | Fixed preset roles, union evaluation, no per-person exceptions (D28, D29) | role_preset, capability, role_capability, membership_role; absence of any override entity | yes |
| 01/03 | Naming law: 'quote'/'quotation' banned; search alias only (OV-35) | — | n/a (no stored data) |
