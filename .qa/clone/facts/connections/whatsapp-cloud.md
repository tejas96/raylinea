# WhatsApp Cloud API (Meta)

State: **read in the official document** on 1 Jan 2027 (pages of Oct to Dec 2026, Graph API **v27.0**). Serves INBOX-4-001 to -019.

## Three facts that change our plan
1. **Replies inside the 24 hours are no longer all free.** Since 1 Oct 2026 each number has **1,000 free service messages a month**, then each costs. Without a payment method Meta stops delivering them after the 1,000. INBOX-4-007 says "replies inside the window are free": wrong now.
2. **A customer may have no phone number.** With a username, `wa_id` and `from` can be missing. Key of a chat = business-scoped user id (`user_id`, `from_user_id`, like `US.1349…`), phone number beside it.
3. The account is being split into a WhatsApp account and a **Messaging account**. The old `waba_id` stays and now means the Messaging account.

## How a company gets it
A. Our sign-up button (Embedded Signup **v4**; v2 and v3 ended 15 Oct 2026). Gives `waba_id`, `phone_number_id` and a code that we change for a token. We must be Tech Provider or Solution Partner with App Review. Keeping the phone app on the same number (coexistence) needs WhatsApp Business app 2.24.17 or newer.
B. Own Meta app:
1. `developers.facebook.com` → **Create App** → use case **Connect with customers through WhatsApp** → choose the business portfolio.
2. **API Setup**: add the number, copy **Phone number ID** and **WhatsApp Business Account ID**.
3. Business settings → **System Users** → **+Add** → **Assign assets** (the app, and **both** the WhatsApp account and the Messaging account) → **Generate token** with `business_management`, `whatsapp_business_management`, `whatsapp_business_messaging`. Choose the life span.
4. App → **Configuration**: paste our callback address and verify token, subscribe `messages`, `message_template_status_update`, `account_update`.
5. App settings: copy the **App Secret**. Add a payment method in the Billing Hub.

## Sign-in
`Authorization: Bearer <token>`. Token = opaque text of any length. Host `https://graph.facebook.com/v27.0`.
Calls to us: `X-Hub-Signature-256: sha256=<hex>` = HMAC-SHA256 of the raw body, key = App Secret (of the app that gets the call). Address check: `GET` with `hub.mode`, `hub.verify_token`, `hub.challenge`: answer the challenge.

## Calls

| What | Call |
|---|---|
| Send | `POST /{phone_number_id}/messages` with `messaging_product:"whatsapp"`, `recipient_type:"individual"`, `to:"+4917…"` (or `recipient:"<user id>"`), `type`, and an object of that name. `biz_opaque_callback_data` = our own id, comes back in the states |
| Text | `text: {body, preview_url}` |
| Media | `image` / `video` / `document` / `audio`: `{id}` or `{link}`, `caption`, document `filename` |
| Template | `template: {name, language:{code}, components:[{type:"header"/"body", parameters:[{type:"text", parameter_name, text}]}]}` |
| Answer | `contacts[].input`, `.wa_id` or `.user_id`; `messages[].id` ("wamid…"). **Accepted, not delivered** |
| Upload | `POST /{phone_number_id}/media`, multipart `messaging_product`, `file` → `id` (30 days) |
| Media address | `GET /{media_id}` → `url` (**5 minutes**), `mime_type`, `sha256`, `file_size`; load `url` with the same Bearer |
| Templates | `GET`/`POST /{waba_id}/message_templates`: `name` (a-z, 0-9, _; max 512), `category` (`utility`, `marketing`, `authentication`), `language`, `parameter_format` (`named`/`positional`), `components` with `example` |
| Delete template | `DELETE /{waba_id}/message_templates?name=` (all languages) or `&hsm_id=` (one) |
| Own callback per company | `POST /{waba_id}/subscribed_apps` with `override_callback_uri` (max 200 signs), `verify_token`. Template and account events always go to the app's main address |
| Test the key | `GET /{phone_number_id}?fields=whatsapp_business_manager_messaging_limit` |

Always send `to` with plus sign and country code: without the plus, the business's own country code is put in front.

## Webhook (to us, up to 3 MB)
`entry[].changes[].value.metadata.phone_number_id` tells the company.
- In: `messages[]` = `from`, `from_user_id`, `id`, `timestamp` (unix s), `type`, object of that type; `contacts[].profile.name`, `.wa_id`, `.user_id`. Media ids from a webhook live **7 days**: fetch the file at once.
- State: `statuses[]` = `id`, `status` (`sent`, `delivered`, `read`, `failed`, also `played`), `timestamp`, `recipient_id`, `recipient_user_id`, `pricing` (`type`, `category`, `subtype:"free_tier"`), `errors[]` (`code`, `title`, `error_data.details`).
- `read` can come without `delivered`. Out of order and double: key `id` + `status`, sort by `timestamp`. Not 200: tried again for up to **7 days**. Answer within 250 ms (median), under 1 s.
- `message_template_status_update`: `event` = APPROVED, REJECTED, PENDING, PAUSED, DISABLED, FLAGGED, IN_APPEAL, REINSTATED.

## The window
24 hours from the customer's last message or call; each new one starts it again. Inside: anything. Outside: only approved templates. In coexistence, messages sent from the phone app are free and do not open or lengthen our window.

## Templates: rules
100 new ones per hour. Edit only APPROVED, REJECTED or PAUSED. Approved: 1 edit in 24 hours, 10 in 30 days; the whole `components` list is replaced; category cannot change. Deleted name blocked for 30 days.

## Limits
- New business: **250** different people in 24 hours outside the window; 2,000 after business check; then 10,000, 100,000, no limit by itself. Counted for the whole portfolio.
- 80 messages a second per number (20 with the phone app on the same number).
- Files: image 5 MB (JPEG, PNG, still WebP), video and audio 16 MB, **document 100 MB** (our line says 25 MB: our own choice), sticker 100 KB / 500 KB.

## Errors

| Code | Meaning | Say to the person |
|---|---|---|
| 190 | token dead | Reconnect |
| 200 | system user has no right on the account | Assign both accounts |
| 131026 | cannot be delivered | Number not on WhatsApp, or old app |
| 131047 | over 24 hours | Send a template |
| 131049 | Meta held it back (too many adverts) | Do not send again at once |
| 131050 | person stopped adverts | Respect it, mark consent |
| 131042 | payment problem | Add a payment method at Meta |
| 130429, 131056, 131048, 80007 | too fast, too many to one person, spam limit, account limit | wait, then again |
| 132000, 132001 | fill-ins do not match; template missing in this language or not approved | Check the mapping |
| 131030 | test number: receiver not on the list | Add the number |
| 131031 | account locked | Meta support |
| 131052, 131053 | file could not be fetched / sent | Other file |

## Test mode
Meta gives a test number with the app; it sends only to people on its list (131030 otherwise). Test button on the webhook page.

## Cost (Meta's list, from 1 Jan 2027, for each **delivered** message)

| To | Marketing | Utility and sign-in | Service after 1,000 a month |
|---|---|---|---|
| India, INR list | ₹0.8631 | ₹0.115 | ₹0.115 |
| Germany, EUR list | €0.1131 | €0.0456 | €0.0456 |
| USA (North America), USD list | $0.025 | $0.0034 | $0.0034 |

Prices change on 1 Jan, 1 Apr, 1 Jul, 1 Oct: versioned market data, not code. Incoming messages are free. After a click on a WhatsApp advert, our first answer inside the window opens a free window of up to 7 days ("free entry point"). The company pays Meta itself.

## Documents (all below `https://developers.facebook.com/documentation/business-messaging/whatsapp/`)
`messages/send-messages` · `templates/overview` · `templates/template-management` · `webhooks/overview` · `webhooks/reference/messages/status` · `webhooks/override` · `business-phone-numbers/media` · `support/error-codes` · `messaging-limits` · `throughput` · `pricing` · `access-tokens` · `embedded-signup/overview` · `embedded-signup/onboarding-business-app-users` · `business-scoped-user-ids`
