# Aroundhome: bought leads (Germany)

State: **read in the official document** on 1 Jan 2027 (open OpenAPI file, API 1.0, path version `v202604`). Serves LEAD-4-062 for Germany: **the best German lead source, open and with a test way**.

## What it gives us
Leads the company bought, solar among them, with answers, contact and appointment. We can write the state back.

## How a company gets its key
1. Sign in to the **Aroundhome Cockpit** as a partner.
2. **Mein Konto** → **Leads-API** (`https://cockpit.aroundhome.de/my-account/leads-api`).
3. Make the access data, copy client id and secret.
Firms in a group (mother and daughters) cannot do it there: they ask their partner manager.

## Sign-in
Two headers on each call: `X-CLIENT-ID`, `X-CLIENT-SECRET`. No token, no signature.

## Calls. Host `https://leads.around.technology`

| Call | In | Out |
|---|---|---|
| `GET /v202604/leads` | `page` (1), `per_page` (10, max 100), `from_id`, `from_timestamp` / `until_timestamp` (unix s), `from_datetime` / `until_datetime` ("2023-01-01T00:00:01Z") | `leads[]`, `links.next`, `links.prev`; newest first |
| `GET /v202604/leads/{id}` | | one lead |
| `PATCH /v202604/leads/{id}/seller_status` | `status` (needed), `note`, `note_date_time` | 204, worked later |

Lead: `lead_id` (number, key for duplicates), `product_name`, `product_uuid`, `bought_at` (ISO, UTC), `bought_at_unix`, `price` (number; the file gives no currency), `offer_contact` and `installation_contact` (`salutation` Frau/Herr, `first_name`, `last_name`, `company`, `address`, `zip_code`, `city`, `country_code`, `phone`, `mobil`, `email`, `fax`), `answered_questions[]` (`question`, `answers[].answer`), `special_fields[]` (`field`, `value`), `appointment`, `appointment_information` (`starts_at`, `ends_at`, `location`, `notes`), `reachability`, `talkability`, `calling_notes`, `status_id`, `status_name`, `seller_status`, `vendor_id`.
Note the spelling `mobil`.

States to write: `new`, `contact_trial`, `appointment_made`, `appointment_happened`, `appointment_did_not_happen`, `offer_sent`, `resubmission`, `deal`, `no_deal`, `sorted_out`.

Pull each 15 minutes: `from_datetime` = last run minus 20 minutes, `per_page=100`, go along `links.next`. No push in the document.

## Limits
60 calls per minute.

## Errors
400 body wrong · 401 id or secret wrong · 404 no such lead · 429 too many · 500 and 503 theirs, try again.

## Test mode
Same headers, made-up leads: `GET /v202604/test/leads` (no pages), `GET /v202604/test/leads/{id}`, `PATCH /v202604/test/leads/{id}/seller_status` (checks the body, stores nothing, 204). Use it for the **Test** button.

## Cost
No fee for the API named. The leads cost; price by contract.

## Documents
- https://docs.leads.around.technology/ (file: `/openapi.yaml`)
- https://www.aroundhome.de/partner-werden/solaranlage/
