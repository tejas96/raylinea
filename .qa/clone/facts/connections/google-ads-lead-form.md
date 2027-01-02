# Google Ads lead forms (webhook)

State: **read in the official document** on 1 Jan 2027 (schema page of 5 May 2026, testing page of 7 July 2026). Serves LEAD-4-061.

## What it gives us
Google calls us at once when someone sends a lead form. No Google account of ours, no sign-in, no approval.

## How a company sets it up
New form: **Campaigns** → plus → **New campaign** → goal **Leads** → type Search, Video, Performance Max or Display → **Create lead form**. Form that exists: **Campaigns** menu → **Assets** → the lead form. Then:
1. Open **Export leads from Google Ads** → **Other data integration options**.
2. Under **Webhook integration (optional)** paste our address (**webhook URL**) and our key (**webhook key**).
3. Press **Send test data**. Green = we answered 200.
4. **Save**.
Each form holds its own copy of the key: after "replace key" the company must change **every** form. Say so on the screen.

## Sign-in
None but `google_key` in the JSON body. Compare it in constant time with the key of the company. No signature, no header. Wrong key → 4XX. We make the key; take letters and digits only. The longest key allowed was not found in the pages read.

## The call (they call us)
`POST`, JSON:

| Field | Type, meaning |
|---|---|
| `lead_id` | text, unique over all forms: **key for duplicates** |
| `user_column_data[]` | `column_id`, `string_value`, `column_name` (old, may be missing: use `column_id`) |
| `api_version` | "1.0" |
| `form_id`, `campaign_id`, `adgroup_id`, `creative_id`, `asset_group_id` | 64-bit numbers: **read as text or BigInt**, JavaScript numbers can lose digits |
| `google_key` | our key |
| `is_test` | true = test lead; missing = real |
| `gcl_id` | click id |
| `lead_stage` | stage at delivery |
| `lead_submit_time` | ISO 8601, "2024-09-26T12:30:00Z" (UTC) |
| `lead_source` | `LEAD_FORM` or `CONVERSATIONAL_AGENT` |

`column_id` that we need: `FULL_NAME`, `FIRST_NAME`, `LAST_NAME`, `EMAIL`, `PHONE_NUMBER` (E.164), `PHONE_NUMBER_VERIFIED`, `POSTAL_CODE`, `STREET_ADDRESS`, `CITY`, `REGION`, `COUNTRY`, `COMPANY_NAME`, `WORK_EMAIL`, `WORK_PHONE`, `JOB_TITLE`, `PROPERTY_TYPE`, `PURCHASE_TIMELINE`, `PREFERRED_CONTACT_METHOD`, `PREFERRED_CONTACT_TIME`, `PRODUCT`, `SERVICE`. Others exist: keep each unknown one as question and answer. The test sends the phone as "1-650-555-0123", not E.164: our phone reader must not fail on it.

## Our answer

| Code | Body | Google tries again |
|---|---|---|
| 200 | `{}` | no |
| 4XX | `{"message": "…"}` | no: the lead is lost for us |
| 5XX | `{"message": "…"}` | yes |

So answer 4XX only for a wrong key or a broken body. For a fault of ours answer 5XX.

## Limits
No limit published. Can come more than once. New fields may be added: ignore unknown ones. Google keeps leads 60 days; the company can load a CSV of the last 30 days by hand, which is the way back after a gap.

## Errors a company sees
Red message after **Send test data** = we did not answer 200: wrong key or address. Show the time of the last test lead and of the last real lead (the line asks for it).

## Test mode
**Send test data** sends a full lead with `is_test: true`, `campaign_id` 123456. For a form not yet saved `form_id` is made up. Never add it to the lead list.

## Cost
Free. The adverts cost.

## Documents
- https://developers.google.com/google-ads/webhook/docs/implementation
- https://developers.google.com/google-ads/webhook/docs/testing
- https://support.google.com/google-ads/answer/16729613 (steps in Google Ads)
- https://support.google.com/google-ads/answer/9423234 (60 and 30 days)
