> **Fate:** what is still true moves into the package `CLAUDE.md` it binds as that module is built; the rest is deleted with this file.

# 07 — Integrations: Ports & Adapters

Every external system sits behind a **port** — a plain TS interface owned by us — with one
production **adapter** bound per environment. Domain code (`packages/domain`) never sees a
port; orchestration code in `apps/api` and `apps/worker` calls the port and feeds results
into pure domain functions.

> **Orchestration is Temporal (ADR-0025).** The five BullMQ references below describe
> per-integration job usage — a retry backoff, a metering enqueue, a nightly sweep, a
> webhook handoff. Each is superseded in shape, not in intent: the same work becomes a
> Temporal activity or a scheduled workflow **when its owning module lands** — Track 7 cut
> over the mechanism, not these five, because no product module exists to convert yet.
> They are left as written rather than half-translated, because a converted description
> with no converted code is the worse of the two lies. Read "BullMQ job" below as "durable
> work"; the library named is gone.

## Package layout (ruling)

- **Port interfaces + envelope types**: `packages/contracts/src/ports/` — pure types, zero
  runtime deps, importable everywhere.
- **Adapter implementations**: a server-only adapters package, created with the first module
  that needs one; it may import `contracts`, `domain`, `db` and never `apps/*`. One
  implementation shared by every service — no copy-paste adapters per app. dependency-cruiser
  gets a rule for this layer when it lands.
- **Binding**: NestJS custom providers per app module, e.g.
  `{ provide: SOLAR_DATA_PORT, useClass: PvgisAdapter }`. Swapping an adapter is a one-line
  provider change plus config.

## Global rules (apply to every port)

1. **Server-side only.** No third-party call from a browser or the RN app, with one
   exception: the Google Maps JS key (intentionally public, HTTP-referrer-locked). All keys
   live in the host's secret store; per-tenant BYO credentials (Razorpay, WABA) are AES-256-GCM
   app-layer encrypted at rest with a per-tenant DEK envelope (master key in the host's secret store)
   in `tenant_integration_credentials`, authored by the module that first needs it.
2. **Status envelope, never throw across the port.**

   ```ts
   type PortResult<T> =
     | { status: 'ok'; data: T; meta?: { cached?: boolean; provider: string; version?: string } }
     | { status: 'unavailable'; reason: string; retryAfterS?: number }  // upstream down / out of coverage
     | { status: 'unconfigured'; reason: string }                       // key/creds missing (graceful)
     | { status: 'error'; reason: string; providerCode?: string };
   ```

   HTTP relays return 200 with the envelope. Streaming/telephony ports use handles +
   typed events instead (they are session-shaped, not request-shaped).
3. **Timeouts are mandatory** (stated per port below). Idempotent GETs get exactly one
   transient retry; nothing else retries inside the adapter — retry policy belongs to the
   caller (BullMQ backoff for jobs, user-visible retry for interactive calls).
4. **Circuit breaker**: after 5 consecutive adapter failures, open for 60 s (return
   `unavailable` immediately), then half-open. Implemented once in the adapters package.
5. **Per-tenant metering**: the producer that calls a metered adapter meters its unit with
   `meterUsage(tx, unit)` (`apps/api/src/modules/billing/usage-meter.repository.ts`) inside its own
   transaction. That writes one outbox event; the `usageRecord` workflow then writes the
   append-only `usage_event` row (`tenant_id, meter, quantity, billable, subject_kind,
   subject_ref, idempotency_key, period_key, occurred_at`), retried until it lands — metering
   never blocks or fails the request. The meters are domain's `LEDGER_METERS`: the
   billed `voice_minutes`, `marketing_sends`, `tracked_field_seats` (a
   billed meter checks its entitlement BEFORE the call), and the cost lines `otp_delivery`,
   `field_location_ingestion`, `solar_imagery`, `ai_extraction`, `speech`, which never bill and
   feed the per-tenant quotas. Storage is not a ledger row: it is the nightly
   `storage_gauge_snapshot`.

## Port census

| Port | v1 adapter | Later adapters | Billable meter |
|---|---|---|---|
| EnergySourceOfRecord | PVGIS (the answer names SARAH3 or ERA5), called by the api | NSRDB, Solcast | no |
| TelephonyProvider | Exotel | Bolna (Plan B), LiveKit SIP (v2) | **voice_minutes** |
| SpeechProvider / LanguageModel | Sarvam | AI4Bharat self-host, Chirp (global) | rolled into voice_minutes |
| ComplianceGate | ours — **non-swappable** | never | no |
| MessagingPort | ManualCopyAdapter | BYO-WABA (Embedded Signup) | v2: messages_sent |
| SubscriptionBillingPort | Razorpay Subscriptions | Stripe (overseas tenants) | n/a (it IS billing) |
| DocumentRenderPort | Playwright/Chromium | Typst | no (capacity metric) |
| PushPort | FCM HTTP v1 (+APNs via FCM) | — | no |
| OtpPort | MSG91 SMS → WhatsApp fallback | — | otp_sms (fair-use, not billed v1) |
| MapsPort | Google Maps Static (satellite), Street View, Maps JS | Esri, Mapbox, Apple | no (quota only) |
| RoofDataPort | Google Solar API (quality BASE) | a drone map's own heights | no (cost line `solar_imagery`) |
| RoofModelPort | Claude (Anthropic API) | another model, after the 10-roof test | **ai_roof_detections** |
| DemPort | Copernicus GLO-30 | SRTM, drone DTM import | no |
| PlaceSource | Google Places (New) + Geocoding, called by the api | — | no |
| WeatherSource | NASA POWER (wind rose only), NOAA GSOD + GHCN-Daily, Meteostat, USGS, Copernicus GLO-30 (heights), called by the api | — | no |

---

## 1. EnergySourceOfRecord — the energy source of record

```ts
// packages/contracts/src/ports/energy-source.ts
interface EnergySourceOfRecord {
  monthlyYield(point: Coordinate): Promise<EnergyAnswer>; // 12 months, kWh per 1 kWp at zero loss
  planeYield(point: Coordinate, plane: EnergyPlane): Promise<PlaneAnswer>; // a year of one tilt and direction, no far hills
}
```

**v1: PVGIS, called by `apps/api`** (`modules/proposals/internal/energy-source.pvgis.ts`) inside
the request that fills the proposal's energy step — one HTTP call whose answer the same request
needs is not a durable job. A fixed 6 s timeout and no retry; the answer names its database
(`SARAH3` or `ERA5` — PVGIS answers India from ERA5) and the label prints it. A memory binding
stands in for it in tests. Each answer is kept in the global `energy_estimate` table per point (two
decimal places) and database, so a point is asked once and a proposal scales it by its size. The
question always names the direction of the equator — south above it, north below it: left to itself
PVGIS answers south everywhere, and its own search for both angles cannot be trusted below the
equator (Sydney gets a tilt of −1°, where 34° to the north makes 16 % more).

**Its second question** (`T-M05-004`): what one plane of panels makes in a year, asked for 42 planes
of a place — its best tilt, a level one, and five tilts in eight directions, upright among them — so the studio says what
a tilt and a direction cost. The place is the pin rounded to 0.01°, about a kilometre; the exact pin is
not sent for it. `GET /designs/:id/sun-yield` never waits for the planes: the asks go on after its
answer, one run for a place and at most five at a time for the process, each place's best plane ahead
of the line. Each answer is kept in the global `energy_plane_yield` as it comes; a plane that got no
answer is asked again at once, up to three times in all, and ten asks in a row with none end the run. A place PVGIS holds nothing for
(at sea, at a pole: it answers 400) is not asked again by that process. It is no durable job: a run
lost with its process costs a later ask and nothing else. The far hills are left out (`usehorizon=0`),
because the studio counts the site's own in its shade.

**Scope binding:** PVGIS is the ONLY energy source. Google Solar flux
layers are never requested; no adapter may introduce a second irradiance path without an ADR.

**Failure/degradation:** a source that is down, slow or has no data for the point → the built-in
estimate: a recorded PVGIS answer per district of the market (IN's is
`packages/domain/src/proposals/built-in-yield-in.json`), looked up by the lead's district and
labelled `estimated` (`F8-10`). A market with no recorded table gets no built-in estimate and the
step is filled by hand. The step never waits on a third party.

## 2. RoofDataPort — heights and roof faces

**Status: built (part g).** The port is `packages/contracts/src/ports/roof-data.ts`; its
adapters are `apps/api/src/modules/studio/internal/roof-data.*.ts`, read by the studio module's
site data route (`GET /designs/:id/site-data`).

```ts
interface RoofDataPort {
  readonly setUp: boolean;
  buildingAt(point: Coordinate, billed: Billed): Promise<BuildingAnswer | null>;   // faces, slopes, facing, date, the whole reply
  heightMapAt(point: Coordinate, radiusM: number, sharpest: boolean, billed: Billed): Promise<HeightMapAnswer | null>; // GeoTIFFs
}
```

Like the energy source it REJECTS when the service does not answer and answers `null` when it
holds nothing for the place; the caller says which in the answer's gaps and never waits. `billed`
is called for each call the service bills, so the cost line counts what the bill counts.

**v1: `GoogleRoofData`, on the server key, called by `apps/api` inside the request that opens
the design** (an answer the same request needs is not a durable job, §1). The Solar API's
`buildingInsights` and its `dataLayers` height map, roof mask and straight-down picture
(`view=IMAGERY_LAYERS`), at quality BASE; `experiments=EXPANDED_COVERAGE` only as one retry after a
not-found. The flux layers are never asked for (§1): the studio's sunlight view is its own shade
share. Google's answer is kept in the object store for up to 30 days, then deleted (owner ruling
2026-11-26; Solar terms §21.2); the values made from it stay with the design. Every figure it gives
is `derived`. The far horizon beyond the height map is PVGIS's `printhorizon` (the §1 service; its
credit line shows with it).

**Under test:** a memory binding; a suite reaches no third party.

**Failure/degradation:** no data → OpenStreetMap building outlines (a paid Overpass host or
Overture's files in production; the public server is not for commercial use) with `estimated`
heights, and the studio asks how many floors (owner ruling 2026-11-26: no site visit); with
neither, the roof is drawn or typed by hand. Never blocks.

**Metering:** the cost line `solar_imagery`, never billable. The key goes live only after the
owner's yes and a budget alert, because it bills us.

## 3. RoofModelPort — the AI setup's reader

**Status: not built; the roof step builds it** (`docs/tasks/M05-design-studio.md`).

```ts
interface RoofModelPort {
  read(input: RoofReadInput): Promise<PortResult<RoofReading>>; // the building, what was found, at most three questions
}
```

**v1: `ClaudeRoofModel`, on the server** (the Anthropic API). The model never draws: §2's faces and
height map give the geometry; the model picks the building, names what was found and asks at most
three questions, each answered by a tap (owner ruling 2026-11-19). About ₹16 and 30 to 50 seconds a
roof. The answer's shape is the studio's contract, never the provider's, so a switch of model or
provider changes only the adapter — and first passes the 10-roof test and its scorer.

**Under test:** a memory binding; a suite reaches no third party.

**Failure/degradation:** no answer → the studio says so, and Draw myself is the main button. Never
blocks.

**Metering:** the company's AI allowance, `ai_roof_detections`, checked before the call — an
entitlement, never a feature flag. The key goes live only after the owner's yes and a budget.

## 4. Telephony — a capability-negotiated port FAMILY (ADR-0019)

Telephony is a PLATFORM capability, never one vendor-shaped interface. A small REQUIRED
core plus OPTIONAL capability interfaces; every adapter declares what it truly supports
via `getCapabilities`, and business logic branches on the declaration — never on the
vendor name. Full rationale + interfaces: [ADR-0019](./adr/0019-telephony-platform-capability-framework.md).

```ts
interface TelephonyCorePort {                       // REQUIRED of every adapter
  placeOutbound(to: E164, from: TenantNumberRef, opts: CallOpts): Promise<CallLeg>;
  onInbound(handler: (call: InboundLeg) => void): void;
  mediaStream(leg: CallLeg): DuplexAudio;
  hangup(leg: CallLeg): Promise<void>;
  getCapabilities: TelephonyCapabilities;   // dtmfSend/Receive, transferWarm/Cold,
}                                             // conference, recording, monitoring,
                                              // voicemail, queueing, provisioning, ivr
// Optional: DtmfCapable · TransferCapable (consult/bridge/redirect) · ConferenceCapable ·
// RecordingCapable · MonitoringCapable (listen/whisper/barge) · VoicemailCapable
```

**Two planes in the voice service:** the media/AI plane (`CallSession` — STT→LLM→TTS,
barge-in, disclosure) and the provider-agnostic **call-control plane**
(`CallOrchestrator` — call-leg FSM, routing-plan execution, ComplianceGate before every
leg incl. consult legs, ledger writes). Transfers, escalation chains, callbacks and
conferences are control-plane plans; adapters only move legs.

**Routing/escalation are tenant DATA:** `routing_policies` (versioned-append JSONB) —
conditions (AI confidence, customer-requests-human, intent/department, priority,
business hours, VIP) → actions (`continue_ai`, `warm_transfer`, `cold_transfer`,
`escalate(chain)`, `enqueue_callback`, `voicemail`). Targets: user, `ring_group`, or
external number. Escalation chains ring level-by-level with timeouts; the final
fallback (callback queue / voicemail) is always reachable. Every handoff writes
`call_handoffs` with the pinned AI summary/context; warm transfers deliver a TTS
whisper summary before bridging, cold transfers push summary + deep-link.

**Capability degradation ladder (binding):** a feature needing a missing capability
degrades on a defined path — never throws, never silently no-ops. Warm transfer w/o
`transferWarm` → cold transfer + push. IVR traversal w/o `dtmfSend` → step skipped,
call flagged `ivr_blocked` for human follow-up. No agent available → callback queue →
voicemail. Conference/monitoring/voicemail/provider-queues are declared, not built, v1.

**v1: `ExotelAdapter`** (spike S5).
AgentStream gives <20 ms media over WS so the voice service owns STT→LLM→TTS itself.
Honest capability declaration per S5: `dtmfReceive: true` (verified event shape);
**`dtmfSend: false`** (undocumented on AgentStream — in-band synthesis is a sandbox
experiment, not a plan); `transferCold: true` (leg redirect via applet/API);
`transferWarm:` **sandbox-verify by Day 11**, else auto-degrade. Outbound promotional
uses the **140-series RTM route** — 1600 is closed to non-BFSI (TRAI, S5).

**Number provisioning (per-tenant, BLUEPRINT directive 7 as amended by ADR-0019/S5):**
default = platform-provisioned Exophone; **BYO = the tenant's existing number
forwarding inbound to their ExoPhone — outbound identity remains the ExoPhone. There is
no porting/hosting of outbound CLI (TRAI; Exotel numbers are not transferable) and
product copy must say "forwarding".** Backed by `tenant_phone_numbers`. **Inbound IVR**
is a per-tenant flow config (greeting → menu → AI agent / ring group / voicemail,
business-hours aware) compiled to provider applets; the `IvrFlow` JSON is ours, so a
provider swap re-compiles rather than rebuilds.

**Later adapters:** `BolnaAdapter` = documented Plan B (all-in-one runtime; coarser
control, same ports — S5 verdict gates the Day-5 go/no-go). `LiveKitSipAdapter` /
`TwilioAdapter` = future; each maps a `phone_provider` enum value and declares its own
capability matrix. Adding one is an adapter + enum value — zero business-logic change.

**Failure/degradation:** call-setup failure → 2 retries with backoff, then the attempt is
marked failed and rescheduled per campaign rules; media drop mid-call → attempt one apology
TTS, else hangup, outcome `dropped` (call record always written); Exotel API down → outbound
queues pause (breaker), inbound falls to Exotel-side voicemail applet; alert on >5 % call
error rate (`09-observability-and-ops.md`).

**Metering:** every leg natively metered — telephony seconds, STT seconds, TTS chars, LLM
tokens — ledgered per call in `calls.cost_breakdown` and rolled into billable
`voice_minutes`. ≈₹2.5–4/min outbound all-in .

## 5. SpeechProvider + LanguageModel — Sarvam

```ts
interface SpeechProvider {
  stt(audio: AudioStream, lang: Lang): AsyncIterable<Transcript>;   // Saarika, streaming
  tts(text: string, voice: VoiceId, lang: Lang): AudioStream;       // Bulbul
}
interface LanguageModel {
  complete(persona: AgentPersonaVersion, kb: KnowledgeRef, turns: Turn[]): AsyncIterable<Token>;
}
```

**v1: `SarvamAdapter`** — lowest Indic WER (13/15 languages), Bulbul beats ElevenLabs on
Hindi prosody, sovereign India compute (DPDP-clean); covers Hindi/Marathi/Gujarati/Tamil/
Telugu/English ([Sarvam pricing](https://www.sarvam.ai/api-pricing)). Agent config is versioned; queued
calls use the queue-time version (D36).

**Later adapters:** AI4Bharat self-host (cost floor / SLA fallback), Google Chirp or
equivalent for non-Indic markets when global expansion needs it.

**Failure/degradation:** STT stall >3 s mid-call → play filler, retry once, then
escalate-to-human or voicemail per tenant IVR config; LLM timeout → same ladder. The
orchestrator (`CallSession` in the voice service) owns turn-taking, barge-in, AI-disclosure ≤30 s,
escalation and outcome classification — never vendor code.

**Metering:** STT seconds, TTS characters, LLM tokens per call → `cost_breakdown`; surfaced
in the tenant's per-call cost ledger.

## 6. ComplianceGate — ours, non-swappable

```ts
interface ComplianceGate {
  canDial(tenantId: string, number: E164, callType: 'transactional' | 'promotional')
    : Promise<{ ok: true } | { ok: false; reason: 'dnd' | 'opt_out' | 'window' | 'series' | 'scrub_stale' }>;
  recordOptOut(tenantId: string, number: E164, source: 'keypress' | 'agent' | 'manual'): Promise<void>;
  retentionSweep: Promise<void>;   // nightly BullMQ repeatable job
}
```

**One concrete implementation, no alternate adapter, ever.** TRAI penalties (₹25,000 per
upheld complaint) land on the tenant as Principal Entity, so the gate lives in OUR code, not
the vendor's ([TRAI/DLT compliance](https://www.caller.digital/blog/trai-dnd-compliance-ai-outbound-calling-india)).
Enforces, before **every** dial: daily-refreshed DND scrub (category-level) + tenant opt-out
list; 9 am–9 pm promotional window + holiday calendar; 1600 (transactional) vs 140x
(promotional) series routing; keypress opt-out honoured ≤24 h; 90-day recording retention
via `retentionSweep` (delete from the object store + tombstone the ledger row).

**AMENDED 2026-08-02 (global-backend ruling):** the MECHANISM above is what is
non-swappable — every outbound dial passes this gate, no override flag, no alternate adapter.
The statutory RULESET the gate enforces is per-market data from the market pack; everything
in this section (DND scrub, 9am–9pm window, 1600/140x series, ≤24 h opt-out, 90-day
retention) is the IN ruleset (TRAI/DLT). A market with no voice ruleset in its pack cannot
enable outbound voice. This resolves the prior tension with docs/engineering/02 §10, which places the
compliance calendar in RulesContext.

**Fail-closed:** DND scrub data older than 24 h → promotional dialing pauses (reason
`scrub_stale`, alert fires); transactional continues. There is no override flag.

## 7. MessagingPort — manual v1, BYO-WABA v2

```ts
interface MessagingPort {
  renderTemplate(tenantId: string, key: TemplateKey, vars: Vars): RenderedMessage; // always works
  send?(tenantId: string, to: E164, msg: RenderedMessage): Promise<PortResult<SendRef>>; // v2
}
```

**v1: `ManualCopyAdapter`** — D32 stands: renders the message (Lingui-localised), the rep
copies it into their own WhatsApp. `send` is absent; UI shows copy-to-clipboard + wa.me
deep link. Zero regulatory surface, zero cost, ships day one.

**v2: BYO-WABA.** Each tenant connects **their own WABA** via Meta Embedded Signup (default
onboarding since April 2026; we register as Tech Provider). Tenant owns the WABA, number and
Business Portfolio — assets survive a provider switch; deliverability reputation is isolated
per tenant. BSP shortlist behind the port: AiSensy / Interakt (India SMB) or 360dialog
(flat pass-through) ([Meta Embedded Signup](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview),
[Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)).
India per-message: marketing ≈₹0.88, utility/auth ≈₹0.13; utility inside the 24 h service
window is free — design follow-ups to ride that window.

**Failure/degradation:** v2 send failure → fall back to ManualCopy rendering (the v1 path
never leaves the codebase). WABA disconnect (tenant revokes) → `unconfigured`, settings nag.

**Metering:** v2 `messages_sent{category}` per tenant — cost pass-through is on the
tenant's own WABA billing; we meter counts for dashboards and fair-use only.

## 8. Collections — no port

Collecting a project's money needs no integration (owner ruling 2026-11-11): the customer pays
the company directly — an exact-amount `upi://pay` request built in `domain` from the company's
UPI ID, or a bank transfer to the business profile's account — and a person records each payment.
There is no payment gateway, link, webhook or sweep. The section number stays for citations.

## 9. SubscriptionBillingPort — Razorpay Subscriptions

```ts
interface SubscriptionBillingPort {
  createSubscription(tenantId: string, planRef: string, opts: TrialOpts): Promise<PortResult<SubRef>>;
  cancel(tenantId: string, subRef: string, at: 'cycle_end' | 'now'): Promise<PortResult<void>>;
  handleWebhook(payload: unknown, sig: string): BillingEvent;
}
```

**v1: `RazorpaySubscriptionsAdapter`** — platform SaaS billing, INR, UPI AutoPay primary
(₹15k/debit cap fits tier prices) + card e-mandate fallback; native trial support carries
the trial-only/no-free-tier model; pre-debit notifications are Razorpay's job. Webhooks:
HMAC verify → dedupe on `x-razorpay-event-id` → fast-2xx → BullMQ queue;
`subscription.charged` grants the entitlement period; API-polling reconciliation backstop.
The full state machine, GST/e-invoicing and entitlement tables are authored by the billing
module — this port is deliberately thin.

**Later adapters:** Stripe for overseas tenants in USD (Stripe still isn't a general
domestic India acquirer).

**Failure/degradation:** webhook pipeline down → entitlements keep their last granted
period; reconciliation catches up. Enforcement is soft-block UX and **read + export always
work regardless of billing state** (product law).

## 10. DocumentRenderPort — Playwright now, Typst swap

```ts
// packages/contracts/src/workflows/invoice-document.ts — steps on the `raylinea-documents` queue
interface DocumentRenderActivities {
  renderPdf(input: { html: string }): Promise<RenderedDocument>;      // a small document, base64
  renderPagePdf(input: PageToPrint): Promise<PrintedDocument>;       // a web page, PUT to the store
}
```

A document is its page, printed as it is, in two forms. A small one (an invoice, a credit note, a
receipt) is a whole HTML page the api writes in the reader's language (the worker may not import
`i18n`), and its PDF comes back to the api step that stores it. A proposal version's PDF
(`proposalDocument`) is the web's own print page (`/print/proposal/<versionId>`, read through a
short-lived signed grant), drawn from the same `packages/ui` parts as the preview and the customer's
link so the three cannot differ (`F5-38`); the page may load only the web and api origins, and the
renderer PUTs the bytes to a signed object-store address from its own process — the PDF never rides
a Temporal payload (`infra/temporal/README.md` §4).

**v1: Playwright Chromium** in `apps/worker` (`modules/documents/`) — headless Chromium is the only
renderer that shapes Devanagari correctly (HarfBuzz); react-pdf is disqualified on broken
conjuncts/matras ([react-pdf #454](https://github.com/diegomura/react-pdf/issues/454)). Noto Sans,
Noto Sans Devanagari and Noto Sans Mono in the worker image; one browser per process, a fresh
context per render, no network; concurrency 2 per machine; budget 300–500 MB RAM per render
(worker sizing comes with the hosting task, `docs/tasks/deferred.md` D50).

**Later adapter:** Typst (rustybuzz shaping, far lower memory) if Chromium RAM cost bites — the
step takes a page and returns a PDF either way, so the swap is invisible to its callers.

**Failure/degradation:** a render that fails is retried by Temporal with backoff up to ten minutes
until it lands; the record it belongs to is already committed, so a failure only delays the PDF. A proposal's render is tried twice, then its run fails and the operator is told
(`F5-39`); the next ask prints anew.
The customer link always renders the proposal as web — PDF is an artifact, never the only path to
the number.

**Metering:** `document_rendered`, non-billable; drives worker capacity planning.

## 11. PushPort — FCM/APNs

```ts
interface PushPort {
  registerToken(userId: string, token: string, platform: 'ios' | 'android'): Promise<void>;
  send(userId: string, n: { title: string; body: string; data?: Data }): Promise<PortResult<void>>;
}
```

**v1: `FcmAdapter`** (`firebase-admin`, FCM HTTP v1; APNs rides FCM). Client side is Notifee
+ react-native-firebase per the bare-RN decision (BLUEPRINT §Mobile — the research's Expo
Push suggestion is superseded by the no-Expo directive). Invalid-token responses prune the
token row.

**Failure/degradation:** push is best-effort by contract. The `notifications` table row is
the source of truth; the in-app inbox and badge derive from it, so a dropped push never
loses information.

**Metering:** `push_sent`, non-billable.

## 12. OtpPort — MSG91 SMS + WhatsApp fallback

```ts
interface OtpPort {
  send(to: E164, code: string, locale: Locale)
    : Promise<PortResult<{ providerRef: string; channel: 'sms' | 'whatsapp' }>>;
}
```

**v1: `Msg91Adapter`.** This port only DELIVERS the code; generating and verifying it is the
auth module's job. SMS via DLT-registered template (~₹0.15/SMS; **DLT registration
lead time 1–2 weeks is on the critical path**); WhatsApp-OTP
(same MSG91 account) as automatic fallback on SMS delivery failure or 30 s timeout.

**Rate limits (ours, in front of the port):** 3 sends/number/15 min, 8/number/day, per-IP
throttle — enforced in the auth module, not the adapter.

**Failure/degradation:** SMS fails → WhatsApp channel; both fail → login fails loudly with
a retry-later message and an ops alert (OTP delivery failure rate is an alerting metric).
No silent degradation on the front door.

**Metering:** `otp_sms`, non-billable — fair-use capped (rate limits above), never billed in v1.

## 13. MapsPort — the sky picture and the road view

**Status: the ground plan is built** (`T-M05-002`, the owner's plan of 2026-12-11): the studio
module's `SkyGroundSource` port answers `GET /designs/:id/sky-ground` with addresses the BROWSER
loads from Google itself — one wide Static picture sized by the design's mount (zoom 18, 366 m, for
a roof design; zoom 16, 1.46 km, for ground; never sharper than Google's sharpest at the pin) and
one two zooms coarser for zooming out, written with the browser key's value
(`GOOGLE_MAPS_BROWSER_KEY`) and signed when `GOOGLE_MAPS_SIGNING_SECRET` is set; and a Map Tiles
session made with the server key and kept by the api until a day before it ends, with Google's
sharpest-zoom areas and its credit line per zoom (viewport asks). The browser loads 512 px JPEG
tiles only where a person zooms in (`packages/domain` `sky-ground-tiles.ts`) and keeps pictures and
tiles the 24 hours Google allows (owner ruling 2026-12-11). Both keys are needed; without either,
or where the plan fails, the studio falls back to the **sky picture** route: the `SkyPictureSource`
port, two Static pictures on the server key (zoom 20, about ±46 m, and zoom 18, ±183 m; zoom 19,
then coarser, where Google answers its grey no-imagery picture), fetched for the one opening and
never stored. Both routes share the per-person cap, and each has a memory source under test.
**The road view is built on the web** (`T-M05-002i`): Google's own
street viewer runs in the browser on the browser key (`NEXT_PUBLIC_GOOGLE_MAPS_KEY`, the Maps
JavaScript API), so it has no server port and no route. The studio asks Google which of its own
photos stand round the roofs (metadata asks, which cost nothing, and never a passer-by's upload),
picks the photo for each side that sees the roof over the height map, and opens ONE viewer while
the road view is open — the one billed call, a Dynamic Street View load. No key: the tool is not
shown. The person's line-up is saved with the design as `site.roadLineUp`. The map under the pin
is §15's page.

```ts
interface MapsPort {
  skyPicture(pin: LatLng, sizeM: number): Promise<PortResult<SkyPicture>>; // picture, ground bounds, date, credit line
  jsApiKey: string;   // the one intentionally-public key (referrer-locked)
}
```

**v1: `GoogleMapsAdapter`.** Google's satellite pictures (the Maps Static API and Map Tiles) and
its Street View photos are loaded again each time a design opens, with the provider's credit line;
we store none of them (owner ruling 2026-11-19), and the browser keeps what it loads from Google
for the 24 hours Google's own answers allow (owner ruling 2026-12-11). The roof is stored in the
site's ground coordinates, so it keeps its place on every fetch (`M04-10`). A picture the company
or the customer owns is stored with the design in the object store (`design_picture` in
`data-model.md`). Interactive map picking uses Maps JS with the public key.

**Later adapters:** Esri World Imagery (needs an ArcGIS account: the keyless service is not for
commercial products), Mapbox, Apple — global expansion or cost lever.

**Failure/degradation:** no picture → the studio opens on a 1 m grid and says why; drawing and
typing the size still work. No street photo, or one that did not load → the road view says so and
offers to try again; the design is never blocked. The person's own street photo comes with a later
part of `T-M05-002i`.

**Metering:** the cost line `solar_imagery`, non-billable, per-tenant daily quota.

## 14. DemPort — Copernicus GLO-30

```ts
interface DemPort {
  elevationGrid(bbox: BBox, resolutionM: 30): Promise<PortResult<ElevationGrid>>;
}
```

**v1: `CopernicusGlo30Adapter`.** Reads GLO-30 COG tiles from the public AWS Open Data
bucket (`copernicus-dem-30m`, no credentials), caches fetched tiles in the object store so each tile
is fetched from origin once ever. Serves the scale program: terrain
awareness for ground-mount siting and the tracker/terrain phases; per-site UTM/ENU origin
conversion happens in domain code, not here.

**Later adapters:** SRTM fallback; drone-survey DTM import (survey photos remain reference
only — D35 — but a proper photogrammetric DTM upload is a legitimate future input).

**Failure/degradation:** `unavailable` → flat-terrain assumption with provenance `assumed`
and a visible warning on ground-mount outputs. Rooftop work never touches this port.

**Metering:** `dem_tile_fetch`, non-billable.

---

## 15. PlaceSource — the studio's place search

```ts
interface PlaceSource {
  suggest(query: string, session: string, market: MarketCode): Promise<readonly SourceSuggestion[]>;
  place(placeId: string, session: string): Promise<SourcePlace | null>;
  at(point: Coordinate): Promise<SourcePlace | null>;
}
```

Site details (`SCR-M05-01`) finds a site's place through three api routes
(`apps/api/src/modules/studio/internal/place-source.ts`); the browser and the phone never call
the map service for it.

**v1: `GooglePlaceSource`.** Places API (New) for suggestions and a suggestion's place, the
Geocoding API for a typed point. The key is the server's (`GOOGLE_MAPS_API_KEY`), sent in a
header, never in an address. One search runs under one session token, from its first letter to
the picked place.

**Under test: `MemoryPlaceSource`.** A suite reaches no third party.

**Failure/degradation:** with no key (`AbsentPlaceSource`), or when the service does not answer,
a route answers `available: false` — a state, never an error. The form says the search is not
available, and typed coordinates still set the place.

**The map under the pin** is §13's Maps JS with the public key. It is one page of apps/web,
`/embed/site-map`: the web draws its tiles in place, and the phone app shows that page in a web
view, so web, iOS and Android draw one map and hold one key. The page and the app speak the
versioned messages of `packages/contracts/src/studio/site-map-bridge.ts`.

---

## 16. WeatherSource — the weather at a site

```ts
// apps/api/src/modules/studio/internal/weather-source.ts
interface WeatherSource {
  // Place: the pin rounded to 0.1°, made by placeOf alone. `stations`: whose heights are wanted.
  ask(place: Place, now: Date, stations: readonly Coordinate[]): Promise<KeptAnswer>;
}
```

`GET /designs/:id/weather` (`T-M05-005`) follows §1's keyless, no-durable-job pattern for five
outside services, each a `WeatherSource` adapter in `modules/studio/internal/weather-source.*.ts`:
NASA POWER (`power.larc.nasa.gov`), asked for its wind rose alone, never for sunlight — §1's scope
binding stands, PVGIS is the only energy source; NOAA's GSOD and GHCN-Daily station records
(`ncei.noaa.gov/access/services`, the station search read page by page); Meteostat's measured hours
(`bulk.meteostat.net`, CC BY, unpacked as they arrive); USGS's past quakes
(`earthquake.usgs.gov/fdsnws`); and the Copernicus height map GLO-30 (AWS open data,
`copernicus-dem-30m.s3.amazonaws.com`). The first four are asked for the pin rounded to 0.1°,
the finest point that leaves us, and the height map for whole degrees; at most five asks run at a time for the
process, and each answer is checked and kept a year by place
and source in the global `site_weather`. A station a source lists but holds no file for is left out and
logged; a timeout or any other failure keeps nothing, and the source is asked again ten minutes later.

Two are asked after the others, for the coldest dawn a string is cut for (`T-M05-006`). NOAA's far stations
(`noaa_far`) only where NOAA answered and none within 60 km kept the air: the 3 nearest within 600 km. The
heights (`copernicus`) last, once the stations are known: a grid over the place, a point each 100 m, from
which the exact pin's height is read here, and one height for each of those stations. The map is asked for one
whole degree of the earth at a time, through its smaller copy, so it is never told where in it the site is.

The cyclones (IBTrACS, NOAA) and the coast (OpenStreetMap's coast file, ODbL 1.0) are loaded into
`storm_point` and `coastline` by Temporal steps in the api (`studio.weather.activities.ts`), so those
facts are read from the exact pin on our own server and nothing of the site is sent for them. Each load
keeps its day in `weather_table_load`, which the facts name; a load that would write nothing fails and
leaves the table as it was. The weekly refresh of the last three years refuses until the history since
1980 is loaded.

**Failure/degradation:** a source that is down leaves its fact not known — or shows what was kept, with
its day — and the answer says `asking` while a source or a table load is still running. No key is
needed; a service that later asks for an account is the owner's question.

**Under test:** no source is asked; every outside fact is not known.

---

## Cross-references

- SSRF guard, credential encryption, webhook verification: `08-security-and-tenancy.md`.
- Alerting on port failure rates, breaker states and quota burn: `09-observability-and-ops.md`.
- Entities and entitlement enforcement: authored with each module's first migration; the
  forward-compat register states what that migration must already satisfy.
