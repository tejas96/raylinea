# IndiaMART: leads, push and pull (India)

State: **read in the official document** on 1 Jan 2027 (push page updated 1 June 2026, pull page 11 Dec 2025, overview 3 June 2026). Serves LEAD-4-062.

## What it gives us
Each enquiry a seller gets on the portal, as JSON. Push = at once. Pull = backup and history (365 days back). Build push first, pull as the backup.

## How a company gets it (paid sellers only)
Push:
1. Sign in at `seller.indiamart.com`, open **Lead Manager**.
2. Three dots menu (⋮) → **Import/Export Leads** → **Push API**.
3. In the list of CRM platforms choose **Other**, type the platform name and paste our address (**Webhook Listener URL**).
4. Confirm the code sent to the main mobile number. It is active now.
5. **view sample webhook listener** opens the test window: put in our address, press **Test**.
Pull:
1. Same menu → **Pull API** (direct: `https://seller.indiamart.com/leadmanager/crmapi`).
2. **Generate Key**, copy it. A new key stops the old one.

## Sign-in
- Push: **no signature and no secret at all**. The maker's own shape of the address is `https://abc.com/indiamart/{Identifier}`. So our identifier must be long and random, and must be replaceable.
- Pull: key in the query, `glusr_crm_key`. The address holds the secret: never log it.

## Call 1: push (they call us)
`POST` to our address, `Content-Type: application/json`, https only, their time-out 10,000 ms (in the example). Body: `CODE` (200), `STATUS` ("SUCCESS"), `RESPONSE` = one object:

| Field | Meaning |
|---|---|
| `UNIQUE_QUERY_ID` | key for duplicates |
| `QUERY_TYPE` | `W` direct enquiry, `B` buy-lead, `P` phone call, `BIZ` catalogue view, `WA` WhatsApp |
| `QUERY_TIME` | "2024-04-10 11:17:14", no zone given in the field. The pull page says times are India time (IST) |
| `SENDER_NAME` | "IndiaMART Buyer" when unknown |
| `SENDER_MOBILE`, `SENDER_EMAIL` | at least one of the two; mobile as "+91-9999999999" |
| `SENDER_COUNTRY_ISO` | "IN" |
| `SUBJECT`, `SENDER_COMPANY`, `SENDER_ADDRESS`, `SENDER_CITY`, `SENDER_STATE`, `SENDER_PINCODE` | may be empty |
| `SENDER_MOBILE_ALT`, `SENDER_PHONE`, `SENDER_PHONE_ALT`, `SENDER_EMAIL_ALT` | may be empty |
| `QUERY_PRODUCT_NAME`, `QUERY_MCAT_NAME`, `QUERY_MESSAGE` | message can hold `\n \t \r \b \\` and Indian scripts |
| `CALL_DURATION`, `RECEIVER_MOBILE` | only for calls; text |

Always there: `UNIQUE_QUERY_ID`, `QUERY_TYPE`, `QUERY_TIME`, `SENDER_NAME`, one of mobile or mail, `SENDER_COUNTRY_ISO`.
Answer **200**. Any other code counts as failed; they try again and show the count in their log.

## Call 2: pull (we call them)
`GET https://mapi.indiamart.com/wservce/crm/crmListing/v2/` (the path is spelled `wservce`)

| Query | |
|---|---|
| `glusr_crm_key` | the key, needed |
| `start_time`, `end_time` | India time. Date `01-Jan-2022`, or date and time **without a space**: `01-Jan-202209:00:00`. Send both or none |

With no dates: leads since the last call, at most 24 hours back. Out: `CODE`, `STATUS`, `MESSAGE`, `TOTAL_RECORDS`, `RESPONSE` (list with the fields above).
The maker's own advice: call every 5 minutes with a 5 minute overlap, drop doubles by `UNIQUE_QUERY_ID`. Our 15 minutes with a 20 minute window fits.

Document quarrels with itself: the text says `DD-MM-YYYYHH:MM:SS`, every example uses the month name. Use the form of the examples.

## Limits
- One call per 5 minutes. More than 5 calls in one minute: key blocked for 15 minutes.
- `start_time` to `end_time` at most 7 days. At most 365 days back.
- Leads from before the key was made come only 24 hours later.
- **The pull key dies after 7 days without a call.** The push stops after 48 hours in a row without a 200.
- Push has no leads from before it was switched on: fetch those by pull.

## Errors (pull; in `CODE` of the body)

| Code | Meaning | What we do |
|---|---|---|
| 204 | no leads in this time, or older leads not ready yet | not an error |
| 400 | over 365 days or 7 days, or one date missing | our fault, log it |
| 401 | key wrong, expired or replaced | connection "error", ask for a new key |
| 429 | called within 5 minutes, or over 5 a minute | wait 5 or 15 minutes |
| 500 | their fault | try again later |

## Not in the data
Tender data, tax number and trust marks, missed call tries, replies in the chat, repeat catalogue views within 7 days.

## Test mode
Push: test window with a made-up lead. The document names no field that marks it as a test. Pull: none, only the real account.

## Cost
Nothing per call is published. The overview page calls it a **paid add-on** ("IndiaMART LMS Leads API"), not sold alone. The seller asks their account manager. Price: **not open**.

## Documents
- https://help.indiamart.com/knowledge-base/integration-of-indiamarts-lead-manager-crm-push-api-with-third-party-crms-real-time-push-of-leads
- https://help.indiamart.com/knowledge-base/lms-crm-integration-v2
- https://help.indiamart.com/knowledge-base/im-lms-leads-api
