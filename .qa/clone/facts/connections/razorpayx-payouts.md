# RazorpayX: payouts to people and suppliers (India)

State: **read in the official document** on 1 Jan 2027. API `v1`.

**Real money leaves the account.** One person prepares, another releases (our own rule). No payout by a job alone.

## How a company gets it
1. RazorpayX account (business bank account) at `x.razorpay.com`.
2. Icon top right → **My Profile** → **My Accounts & Settings** → **Developer Controls** → generate API key. These are other keys than those for payments.
3. **Developer Controls** → **Share IP Addresses**: enter our fixed outgoing addresses (up to 20), confirm with the code by phone and mail. **Needed in Live**: calls from others are refused. So our server must have a fixed address.
4. Webhook there with a secret of its own.

## Sign-in
HTTP Basic with the RazorpayX key id and secret. Host `https://api.razorpay.com`.

## Calls in this order

| Step | Call | Fields |
|---|---|---|
| 1 Person | `POST /v1/contacts` | `name` (3 to 50), `email`, `contact`, `type` (employee, vendor, customer, self or own), `reference_id` (40), `notes` → `id` `cont_…` |
| 2 Bank account | `POST /v1/fund_accounts` | `contact_id`, `account_type:"bank_account"`, `bank_account{name (3 to 120), ifsc (11), account_number (5 to 35)}` → `id` `fa_…`. UPI: `account_type:"vpa"` |
| 3 Payout | `POST /v1/payouts` | below → `id` `pout_…` |
| 4 Look | `GET /v1/payouts/{id}` | |

Payout: `account_number` (the company's own RazorpayX account), `fund_account_id`, `amount` (paise, min 100), `currency:"INR"`, `mode` (`NEFT`, `RTGS`, `IMPS`; capital letters), `purpose` (`refund`, `cashback`, `payout`, `salary`, `utility bill`, `vendor bill`), `queue_if_low_balance`, `reference_id` (40), `narration` (30: a-z, A-Z, 0-9, blank), `notes`.

**Header `X-Payout-Idempotency`** (4 to 36 signs: letters, digits, `-`, `_`, blank): **must be there since 15 March 2025**. Make it once per payment in our database and use the same one for each new try, with exactly the same body. Never a new key while the first is `processing`: that pays twice.

## States
`queued` (not enough money), `pending` and `rejected` (only with approval at RazorpayX), `processing`, `processed` (done, `utr` = bank number), `reversed`, `failed`, `cancelled`. Reason in `status_details{description, source, reason}`. `fees` and `tax` (paise) come from `processing` on.

## Webhook
Same form and signature as Razorpay (`X-Razorpay-Signature`, HMAC-SHA256 of the raw body with the webhook secret). Events: `payout.pending`, `.rejected`, `.queued`, `.initiated`, `.processed`, `.updated`, `.reversed`, `.failed`. A payout can turn `reversed` **after** `processed`: then open the debt again.

## Limits
Figures not on the pages read; 429 exists.

## Errors
400 `BAD_REQUEST_ERROR` (also: other body with the same key) · 401 key wrong or **our address not on the list** · 5xx or no answer: **do not think it failed**. Ask again with the same key.

## Test mode
Yes: made-up money ("Add funds"), own keys, no address list. A test payout stays in `processing` until it is moved by hand in the Dashboard. So each state can be tried.

## Cost
Fee per payout plus tax, in `fees` and `tax`. Price list not read.

## Documents
- https://razorpay.com/docs/api/x/payouts/create/bank-account · `/api/x/contacts/create` · `/api/x/fund-accounts/create/bank-account`
- https://razorpay.com/docs/api/x/payout-idempotency/make-request
- https://razorpay.com/docs/x/dashboard/allowlist-ip · `/x/dashboard/test-mode`
- https://razorpay.com/docs/webhooks/payouts
