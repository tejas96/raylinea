# Meta lead ads: Facebook and Instagram forms

State: **read in the official document** on 1 Jan 2027. Graph API **v27.0** (4 Nov 2026). Serves LEAD-4-060, INTEGRATION-4-006.

## What it gives us
A call to us within minutes of a form being sent (only ids), then we read the answers with the page's token.

## How a company gets it
A. Our shared app (best): press **Connect**, sign in with Facebook, choose the page. We need App Review for the permissions first (see Cost).
B. Own app:
1. `developers.facebook.com` → **My Apps** → create an app of the business kind.
2. Add the product **Webhooks**, choose the object **Page**, paste our **Callback URL** and our **Verify Token**, press verify, subscribe to the field **leadgen**.
3. App settings → Basic: copy **App ID** and **App Secret**.
4. Make a long-lived page token (below). The person must be able to advertise on the page.
5. Paste the page id, token and app secret on our page.
If **Leads Access Manager** is set for the page, the app or person must be allowed there as well, else reading fails.

## Permissions
Webhook: `leads_retrieval`, `pages_manage_metadata`, `pages_show_list`, `pages_read_engagement`, `ads_management`. Reading all fields of a lead adds `pages_manage_ads`.

## Sign-in
- Token in the query `access_token` (the examples); for page calls use the **page** token.
- Long-lived user token: `GET https://graph.facebook.com/v27.0/oauth/access_token?grant_type=fb_exchange_token&client_id={app-id}&client_secret={app-secret}&fb_exchange_token={token}` → `access_token`, `expires_in` (about 60 days).
- Long-lived page token: `GET /v27.0/{user-id}/accounts?access_token={long user token}` → `data[].access_token`, `name`, `id`, `tasks`. **No end date**, but it dies on a password change, lost role and the like.
- Check of calls to us: header `X-Hub-Signature-256: sha256=<hex>` = HMAC-SHA256 of the **raw body bytes**, key = **App Secret**. Compare in constant time, before parsing.

## Calls

| What | Call |
|---|---|
| Check of our address | `GET` to us with `hub.mode=subscribe`, `hub.challenge`, `hub.verify_token`. Right word → answer the challenge as plain text, 200 |
| Switch on for a page | `POST https://graph.facebook.com/v27.0/{page-id}/subscribed_apps?subscribed_fields=leadgen&access_token={page token}` → `{"success": "true"}` |
| Is it on? | `GET /v27.0/{page-id}/subscribed_apps` → `data[]`, empty = not installed |
| New lead (to us) | `POST`: `object:"page"`, `entry[].id`, `entry[].time`, `entry[].changes[].field:"leadgen"`, `.value`: `leadgen_id`, `page_id`, `form_id`, `adgroup_id`, `ad_id`, `created_time` (unix seconds) |
| Read a lead | `GET /v27.0/{leadgen_id}` → `id`, `created_time` ("2015-02-28T08:49:14+0000"), `ad_id`, `form_id`, `field_data[]` = `name`, `values[]` |
| Catch up | `GET /v27.0/{form-id}/leads?fields=created_time,id,ad_id,form_id,field_data` with `paging.cursors.after`; also `/{ad-id}/leads` |
| Test lead | `POST /v27.0/{form-id}/test_leads` (also `field_data`, `custom_disclaimer_responses`), `GET` the same path, `DELETE /v27.0/{lead-id}` |

`is_organic` and campaign names are extra fields; ad fields are missing for leads with no ad. The names in `field_data` are set by the form: `full_name`, `email` and own questions.

## Rules of the webhook
- Several changes can come in one call (up to 1,000): go through `entry` and `changes` one by one.
- Failed call: again at once, then fewer and fewer times for **36 hours**, then lost. So run the catch-up once a day.
- Doubles happen: key = `leadgen_id`.
- A test lead has no ad. The page does not name a field that marks it: compare with `GET /{form-id}/test_leads`, and do not add it to the lead list.

## Limits
Reads per 24 hours and page: 200 × 24 × number of leads made in the last 90 days. Over it: an error. One test lead per form at a time.

## Errors
Body `error` with `code`, `type`, `message`, `error_subcode`, `fbtrace_id` (the Graph API's general shape). Code 190 = token dead → "Reconnect". Code 200 or 10 = permission missing. Code 4, 17, 32 = too many calls. These codes are general Graph knowledge, **not read today**: check at https://developers.facebook.com/docs/graph-api/guides/error-handling

## Test mode
**Lead Ads Testing Tool** (`developers.facebook.com/tools/lead-ads-testing`): **Create Lead**, **Track Status** shows the answer of our server. It does not work while the app is in developer mode.

## Cost
API free. To serve other firms' pages our app needs App Review for `leads_retrieval` (needs Ads Management Standard Access; "CRM platforms" are an allowed use) with a screen film. Owner's step: account and business check.

## Versions
v25.0 ends 29 July 2028, v24.0 18 Feb 2028; v26.0 and v27.0 have no end date. Keep the version in one place.

## Documents
- https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-leadgen
- https://developers.facebook.com/docs/graph-api/webhooks/getting-started
- https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/retrieving (21 May 2026)
- https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/testing-troubleshooting
- https://developers.facebook.com/documentation/facebook-login/guides/access-tokens/get-long-lived (30 June 2026)
- https://developers.facebook.com/documentation/development/graph-api/changelog
