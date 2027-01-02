# Razorpay: orders, payment links, subscriptions (India)

State: **read in the official document** on 1 Jan 2027, save for the prices in India. API `v1`. Serves INTEGRATION-4-008.

## What it gives us
Pay links on invoices (UPI, card, net banking, wallet, bank transfer), payments booked by themselves, subscriptions.

## How a company gets its key
1. Account at `razorpay.com`, identity check done (else only Test works).
2. Dashboard: choose **Test** or **Live** → **Account & Settings** → **API Keys** (below "Website and app settings") → **Generate Key**. Copy **Key Id** (`rzp_test_…` / `rzp_live_…`) and **Key Secret** at once: the secret is shown only now. One set of keys per mode.
3. **Account & Settings** → **Webhooks** → **+ Add New Webhook**: our address, a **Secret** that we make, **Alert Email**, events below → **Create Webhook**. In Test the code asked for is `754081`.

## Sign-in
HTTP Basic: `Authorization: Basic base64(KEY_ID:KEY_SECRET)`, written exactly `Basic`. Host `https://api.razorpay.com`.

## Signatures (all HMAC-SHA256, lower-case hex)

| Where | Signed text | Key |
|---|---|---|
| Webhook, header `X-Razorpay-Signature` | raw body | webhook secret |
| Checkout of an order, `razorpay_signature` | `order_id + "\|" + razorpay_payment_id` | Key Secret |
| Subscription checkout | `payment_id + "\|" + subscription_id` | Key Secret |
| Return from a payment link | `payment_link_id + "\|" + payment_link_reference_id + "\|" + payment_link_status + "\|" + razorpay_payment_id` | Key Secret |

(The last two are read in the maker's own Node library, `razorpay-utils.js`.)

## Calls. Money = whole paise. Times = unix seconds

| What | Call and fields |
|---|---|
| Payment link | `POST /v1/payment_links` `amount` (min 100), `currency`, `accept_partial`, `first_min_partial_amount`, `description` (2,048), **`reference_id`** (40, one time only), `customer{name,email,contact}` (contact 8 to 14 signs), `expire_by` (15 minutes ahead at least; standard life 6 months), `notify{sms,email}`, `reminder_enable`, `notes` (15 pairs of 256), `callback_url` + `callback_method:"get"`, `upi_link` (live only, no part payment) → `id` (`plink_…`), `short_url`, `status` |
| Link later | `GET`, `PATCH /v1/payment_links/{id}`, `POST …/{id}/cancel`, `POST …/{id}/notify_by/{sms or email}` |
| Order | `POST /v1/orders` `amount`, `currency`, `receipt` (40), `notes` → `id` (`order_…`) for the checkout window |
| Plan | `POST /v1/plans` `period`, `interval`, `item{name,amount,currency}` |
| Subscription | `POST /v1/subscriptions` `plan_id`, `total_count`, `quantity`, `start_at`, `expire_by`, `customer_notify`, `addons`, `notes` → `id` (`sub_…`), `short_url`, `status` |
| Subscription later | `GET`, `PATCH /v1/subscriptions/{id}`, `POST …/cancel`, `/pause`, `/resume` |

Link states: `created`, `partially_paid`, `paid`, `expired`, `cancelled`.
No unknown fields: "extra fields sent" is a 400. Set `notify` to false: we send the message ourselves.
Test button: `GET /v1/payment_links` with the key → 200.

## Webhook
Body: `event`, `account_id`, `contains[]`, `created_at`, `payload.{payment_link, order, payment}.entity`.
- Links: `payment_link.paid`, `.partially_paid`, `.cancelled`, `.expired`.
- Subscriptions: `subscription.authenticated`, `.activated`, `.charged`, `.pending` (charge failed, tries on), `.halted` (gave up), `.cancelled`, `.completed`, `.paused`, `.resumed`, `.updated`.
- Book from `payload.payment.entity`: `id` (`pay_…`, **key against double booking**), `amount`, `fee` and `tax` (paise, fee with its GST), `method`, `acquirer_data.rrn`, `created_at`; find the invoice by `payment_link.reference_id`.
- Header **`x-razorpay-event-id`**: one per event, key for doubles.
- Answer 2XX within **5 seconds**, else they try again for **24 hours**; after that the webhook is **switched off** and must be switched on by hand. Order not promised.
- Secret changed: old events are still signed with the old one. Keep both for a day.
- Addresses with `localhost`, `ngrok.io`, `webhook.site` and others are refused.

## Limits
A limiter exists, no figure given. 429 → wait longer each time.

## Errors
JSON `error{code, description, field, source, step, reason}`: `BAD_REQUEST_ERROR` 400 (description says which field), 401 key wrong, 5xx theirs.
"live mode is disabled for merchant" → identity check not done. "reference ID already attempted" → the link exists, read it instead.

## Test mode
Own keys and own webhooks. UPI addresses `success@razorpay` and `failure@razorpay`; test cards on the page below. UPI-only links do not work in Test.

## Cost
No fee for the API. The price page opened only in its US form for us (2.70 % + $0.30). For India 2 % plus GST is widely named (**only known from other sources**). `fee` and `tax` in the webhook are the truth.

## Documents (add `.md` for plain text)
- https://razorpay.com/docs/api/authentication · `/api/payments/payment-links/create-standard` · `/api/orders/create` · `/api/payments/subscriptions`
- https://razorpay.com/docs/webhooks/validate-test · `/webhooks/best-practices` · `/webhooks/payment-links` · `/webhooks/subscriptions`
- https://razorpay.com/docs/payments/payment-links/apis · `/payments/payments/test-card-details`
- https://github.com/razorpay/razorpay-node/blob/master/lib/utils/razorpay-utils.js
