# Mail: Resend, or the company's own mail server (SMTP)

State: Resend **read in the official document** on 1 Jan 2027. SMTP is an open standard (RFC 5321, 6409, 8314): known, not read today. Serves INTEGRATION-4-016, SETTINGS-4-066.

## Which one
- Product mail (invites, resets): **one Resend account of ours**, domain of ours.
- Company mail (proposals, reminders): (1) their domain in our Resend account, or (2) their own SMTP server.
Both behind one port: `send(message) → id` and `event(id, state)`. SMTP has no delivery event, only "taken by the server" and bounce mails.

## Resend: how we get the key
1. Account at `resend.com` → **API Keys** → **Create API Key** (right "Sending access" is enough to send; for domains full access).
2. **Domains** → **Add Domain**, give the shown records to whoever keeps the domain.
3. **Webhooks** → **Add Webhook**: our address, events below, copy the **Signing Secret** (`whsec_…`).

## Resend: calls. Host `https://api.resend.com`, `Authorization: Bearer re_…`

| What | Call |
|---|---|
| Send | `POST /emails`: `from` ("Name <a@b.de>"), `to` (to 50), `cc`, `bcc`, `reply_to`, `subject`, `html`, `text`, `attachments[]` (`content` Base64, `filename`, `content_type`, `content_id`), `headers`, `tags[]` (`name`, `value`: a-z, A-Z, 0-9, _ -, to 256), `scheduled_at` (ISO). Header **`Idempotency-Key`** (to 256 signs, kept 24 h). Out: `id` |
| Many | batch call, up to 100 mails in one |
| Add a domain | `POST /domains` `{name, region}` → `id`, `status` ("not_started"…), `records[]` (`record`, `name`, `type` MX / TXT / CNAME, `value`, `priority`, `status`). Show them as a table with copy buttons |
| Check a domain | `POST /domains/{id}/verify`, then `GET /domains/{id}` |

Use the region in the EU for German companies.

## Resend: webhook
Events: `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained`, `email.failed`, `email.suppressed`, `email.opened`, `email.clicked`, `email.scheduled`, `email.received`.
Body: `type`, `created_at` (ISO), `data.email_id`, `data.from`, `data.to[]`, `data.subject`, `data.tags`, and for a bounce `data.bounce.message`, `.subType`, `.type`, `.diagnosticCode[]`.

Signature (Svix): headers `svix-id`, `svix-timestamp` (seconds), `svix-signature`.
Signed text: **`{svix-id}.{svix-timestamp}.{raw body}`**. HMAC-SHA256, key = the part of the secret after `whsec_`, **Base64-decoded**; result in Base64. The header holds one or more `v1,<signature>` with blanks between: one match is enough. Refuse a time more than 5 minutes away. Doubles: key `svix-id`.

Bounced (for good) or complained → stop sending to this address and show it on the customer.

## Resend: limits
10 calls a second per team (headers `ratelimit-remaining`, `retry-after`), day and month quota, attachments 40 MB per mail after Base64.

## Resend: errors
JSON with `name` and `message` (a field `statusCode` is commonly seen, not confirmed in the page); decide by the HTTP number and `name`. `missing_api_key` 401, `restricted_api_key`, `suspended_api_key` → key; `validation_error` → our data or domain not checked; `rate_limit_exceeded`, `daily_quota_exceeded`, `monthly_quota_exceeded` 429 → wait / plan; `concurrent_idempotent_requests`, `invalid_idempotent_request` 409 → same key twice; `application_error` 500 → again with the **same** idempotency key.

## Resend: test mode
Send to `delivered@resend.dev`, `bounced@resend.dev`, `complained@resend.dev`, `suppressed@resend.dev` (also `delivered+word@…`): real events, no harm to the good name of the domain.

## Resend: cost
Free 3,000 mails a month, at most 100 a day; then plans by month (50,000, 100,000 …).

## SMTP: what the company types in
Server name, port, user, password, sender name, sender address, reply address.
- Port **465** = encrypted from the start; port **587** = `STARTTLS` and we refuse to go on without it. Never port 25. Never turn the certificate check off.
- Test button: connect, sign in, `NOOP`, then one mail to the person's own address.
- Google Workspace and Microsoft 365 no longer take the plain account password for programs: Google needs an **app password** or OAuth, Microsoft OAuth or its own relay (known from practice, check before the help text is written).

| SMTP answer | Meaning |
|---|---|
| 250 | taken |
| 421, 450, 451, 452 | later: try again with longer gaps |
| 535 | name or password wrong |
| 550, 551, 553 | address does not exist or refused: mark it |
| 554, 5.7.x | refused as spam or domain not proven |

SPF, DKIM and DMARC records are the company's own work at its provider.
**Safety:** the server name is typed by a user. Resolve it and refuse private and local addresses, ports other than 465 and 587, and show only our own error text.

## Documents
- https://resend.com/docs/api-reference/emails/send-email · `/domains/create-domain` · `/errors` · `/rate-limit`
- https://resend.com/docs/webhooks/event-types · https://docs.svix.com/receiving/verifying-payloads/how-manual
- https://resend.com/pricing
- https://www.rfc-editor.org/rfc/rfc6409 · https://www.rfc-editor.org/rfc/rfc8314
