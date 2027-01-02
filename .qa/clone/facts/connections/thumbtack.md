# Thumbtack: leads (USA)

State: **read in the official document** on 1 Jan 2027 (pages of Oct to Dec 2026). Serves LEAD-4-062 for the USA. Open without partnership through "Manage Webhooks in Thumbtack".

## What it gives us
New leads, customer messages and reviews of a pro's own account, at once.

## How a company sets it up (self-serve, no developer)
1. Sign in to the Thumbtack pro account, open the webhook page (link **Get Started** on the document page; steps in the Help Center article "how to create a webhook").
2. Create a webhook: paste our address, choose **Leads** (messages and reviews as wished).
3. Under sign-in choose **Basic Auth** or a **custom header** and paste the word from our page.
One business per webhook.

## Sign-in
- Self-serve: **calls are not signed** and there is no list of addresses. Basic Auth or our own header is the only proof: refuse calls without it.
- Partner API (needs approval by Thumbtack): OAuth 2.0. `https://auth.thumbtack.com/oauth2/auth` and `/oauth2/token`, `audience=urn:partner-api`, `state` at least 8 signs. Access token 3,600 s; refresh token 180 days, used **once**. Scopes `supply::negotiations.read`, `supply::negotiations.write`, `offline_access`.

## The call (they call us)
HTTPS `POST`, event `NegotiationCreatedV4`, once per lead, with the full lead and its price. Later changes of state are **not** sent. Answer 2XX within **5 seconds**. 5XX or no answer: tried again a few times. 3XX and 4XX: not again. Doubles: key `data.negotiationID`.

Lead as in `GET /api/v4/negotiations/{negotiationID}`: `negotiationID`, `createdAt` (ISO, UTC), `status` (Open, Canceled, Picked), `customer` (`customerID`, `firstName`, `lastName`, `phone`), `business` (`businessID`, `name`), `request` (`requestID`, `description`, `category.name`, `location.city/state/zipCode`, `details[]` = `question`, `answer`, `attachments[]`), `estimate.type`, `leadPrice`, `chargeState`, `refundDetails`. **No mail address in the example.** Ids are long numbers sent as text: keep them as text.

## Partner API calls (only with approval)
`GET /api/v4/businesses/{businessID}/negotiations` · `GET /api/v4/negotiations/{negotiationID}` · `POST /api/v4/negotiations/{negotiationID}/job-status` with `status` (`not_scheduled`, `appt_scheduled`, `job_complete`, `invoice_paid`, `customer_cancel`, `pro_cancel`), `partnerStatusChangedAt`, `invoiceAmountInCents`.

## Limits, errors
No figure read for calls. Errors come in the "problem" form.

## Test mode
Self-serve: none named, a real lead is the test. Partner: own staging environment.

## Cost
No API fee named. The pro pays per lead (`leadPrice`).

## Not open in the USA
- **EnergySage**: no open API document. Its partner pages name only a Zapier app; ask the EnergySage partner contact.
- **Angi**: no open document found; ask the account contact.
For both our own "web address" source (INTEGRATION web form and webhook) takes what they can send.

## Documents
- https://developers.thumbtack.com/docs/pro-integrations/self-serve-webhooks (26 Oct 2026)
- https://developers.thumbtack.com/docs/pro-integrations/negotiations
- https://developers.thumbtack.com/docs/getting-started/authentication
- https://help.thumbtack.com/article/how-to-create-a-webhook (steps; the text did not open for our reader)
