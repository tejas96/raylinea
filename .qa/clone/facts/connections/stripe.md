# Stripe: Checkout, subscriptions, webhooks (Germany, USA)

State: **read in the official document** on 1 Jan 2027. API version **`2026-12-16.endive`**: send it in each call. Serves INTEGRATION-4-008. In India Stripe takes new firms **by invitation only**: use Razorpay there.

## What it gives us
A pay page for an invoice (card, SEPA debit, ACH, wallets), payments booked by themselves, subscriptions (also for our own plans).

## How a company gets its key
1. Account at `stripe.com`, business details done.
2. Dashboard → **Developers** → **API keys** → create a secret key with few rights (`rk_live_…`): Checkout Sessions write, Payment Intents, Charges and Invoices read, Customers write. A full key (`sk_live_…`) works but can do all.
3. **Developers** → **Webhooks** → add a destination: our address, events below, copy the **signing secret** (`whsec_…`).
Connect (the company signs in at Stripe instead of pasting a key) is possible; Stripe advises **Connect Onboarding**, not OAuth, for new platforms. Later step.

## Sign-in
`Authorization: Bearer <key>` (or Basic with the key as name). Host `https://api.stripe.com`. Body **form-encoded**, not JSON. Header `Stripe-Version`. Header `Idempotency-Key` (to 255 signs, kept at least 24 h) on each POST.

## Calls. Money = smallest unit (cents). Times = unix seconds

| What | Call and fields |
|---|---|
| Pay page | `POST /v1/checkout/sessions` `mode` (`payment`, `subscription`, `setup`), `line_items[0][price_data][currency]`, `[unit_amount]`, `[product_data][name]`, `[quantity]` (or `[price]`), `success_url`, `cancel_url`, `client_reference_id` (200), `customer` or `customer_email`, `metadata[…]`, `payment_intent_data[metadata][…]`, `locale`, `expires_at` → `id` (`cs_…`), `url`, `payment_status`, `status` |
| Read it | `GET /v1/checkout/sessions/{id}` |
| Close it | `POST /v1/checkout/sessions/{id}/expire` |
| Subscription | the same with `mode=subscription` and a repeating `price`; then `GET`, `POST`, `DELETE /v1/subscriptions/{id}` |
| Customer's own page | `POST /v1/billing_portal/sessions` `customer`, `return_url` → `url` |
| Refund | `POST /v1/refunds` `payment_intent`, `amount` |
| Test button | `GET /v1/checkout/sessions?limit=1` |

**A session lives 24 hours** (the example shows it: made + 86,400 s). So never mail its address. Mail our own pay link; it makes a new session when opened. Close the old one first, so nobody pays twice.

## Webhook
Header `Stripe-Signature: t=1798765432,v1=…,v1=…`.
Signed text: **`{t}.{raw body}`**, HMAC-SHA256, key = the whole `whsec_…` text, hex. One fitting `v1` is enough (two after a change of secret). Pass over `v0` and all other parts. Refuse if `t` is more than 5 minutes off. Each new try is signed anew.

| Event | What we do |
|---|---|
| `checkout.session.completed` | `payment_status` = `paid` → book. `unpaid` → "on its way" (SEPA, ACH) |
| `checkout.session.async_payment_succeeded` | book now |
| `checkout.session.async_payment_failed` | open again, tell the customer |
| `checkout.session.expired` | nothing |
| `charge.refunded`, `charge.dispute.created` | take back, tell the owner |
| `invoice.paid`, `invoice.payment_failed`, `invoice.payment_action_required` | subscription paid / failed / customer must confirm |
| `customer.subscription.updated`, `.deleted`, `.paused`, `.resumed`, `.trial_will_end` | state of the plan |

(`charge.*` names are general Stripe knowledge, the others read today.)
Body: `id` (`evt_…`, key for doubles), `type`, `created`, `livemode`, `data.object`. Answer 2XX at once, work afterwards. Tried again for **3 days** (test: 3 times). Order not promised. New kind "thin events" holds only ids; we take the snapshot kind.

## SEPA debit
Money is sure only after at least **6 business days**; the customer can take it back later. Do not start work on "submitted".

## Limits
100 calls a second live, 25 per single path. 429 → wait longer each time.

## Errors
JSON `error{type, code, decline_code, message, param}`. 400 our data · 401 key · 402 payment refused · 403 key lacks a right (say which) · 409 same key twice · 424 and 5xx theirs, again with the same key. Types: `api_error`, `card_error`, `idempotency_error`, `invalid_request_error`.

## Test mode
**Sandbox** with `sk_test_…` and its own `whsec_…`. Cards `4242 4242 4242 4242` (fine), `4000 0000 0000 9995` (no money), `4000 0027 6000 3184` (always asks the bank). SEPA `DE89370400440532013000` (works), `DE62370400440532013001` (fails). Local: `stripe listen`.

## Cost (list, 1 Jan 2027)
Germany: 1.5 % + 0.25 € for normal EEA cards, 2.8 % + 0.25 € premium, **SEPA debit 0.35 €**, bank transfer 0.5 %. USA: 2.9 % + $0.30, ACH debit 0.8 %. Subscriptions 0.7 % on top. ACH and SEPA are far cheaper for large solar invoices: offer them first.

## Documents (add `.md`)
- https://docs.stripe.com/api/checkout/sessions/create · `/checkout/fulfillment` · `/webhooks` · `/billing/subscriptions/webhooks`
- https://docs.stripe.com/keys · `/rate-limits` · `/api/errors` · `/api/idempotent_requests` · `/testing` · `/payments/sepa-debit`
- https://stripe.com/de/pricing · https://stripe.com/us/pricing
