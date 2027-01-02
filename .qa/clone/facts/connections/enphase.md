# Enphase (Enlighten Systems API v4)

State: **read in the official document** (quick start, plans, machine-readable Monitoring API) on 1 Jan 2027.

## What it gives us
Plants with Enphase micro-inverters (mostly USA, Germany): state, energy, events, alarms.

## The key
The app belongs to **us** or to the company:
1. Account at `developer-v4.enphase.com` → **Applications** → new application: name, description, **Plan**, **Access Control** (System Details, Site level Production Monitoring, Site level Consumption Monitoring).
2. Copy **API Key**, **Client ID**, **Client Secret**, **Auth URL**.
3. Each **system owner** opens the Auth URL and allows.
For installers there is a **Partner** plan (sign-in with the installer's Enlighten login, no click by each owner): ask Enphase; details in the quick start under "partner application".

## Sign-in
1. `https://api.enphaseenergy.com/oauth/authorize?response_type=code&client_id=…&redirect_uri=…&state=…`
2. `POST https://api.enphaseenergy.com/oauth/token?grant_type=authorization_code&redirect_uri=…&code=…` with `Authorization: Basic base64(client_id:client_secret)` → `access_token` (**1 day**), `refresh_token` (**1 month**).
3. Renew: same address with `grant_type=refresh_token&refresh_token=…`. A **new refresh token** comes each time: store it at once.
4. Each call: `Authorization: Bearer {access_token}` **and** the API key (header `key`; the samples also show `?key=`).

If nobody renews for a month, the owner must allow again. So our job renews weekly.

## Calls we need (`GET`, base `https://api.enphaseenergy.com`)

| What | Path | In | Out |
|---|---|---|---|
| Plants | `/api/v4/systems` | `page`, `size` (to 100) | `systems[]` `system_id`, `name`, `timezone`, `address`, `status`, `energy_today`, `energy_lifetime` (Wh), `system_size`, `last_report_at`, `reference` |
| One day | `/api/v4/systems/{id}/summary` | `summary_date` | `current_power` (W), `energy_today` (Wh), `size_w`, `modules`, `status`, `last_report_at` |
| Days | `/api/v4/systems/{id}/energy_lifetime` | `start_date`, `end_date` | `production[]` Wh a day without gaps, first = `start_date` |
| Curve | `/api/v4/systems/{id}/telemetry/production_meter` or `…/production_micro` | `start_at` (s), `granularity` (`5mins`, `15mins`, `day`, `week`) | `intervals[]` `end_at`, `wh_del` (meter) or `powr`, `enwh` (micro) |
| Open events | `/api/v4/systems/{id}/open_events` | | `events` |
| Alarms | `/api/v4/systems/{id}/alarms` | `start_time` (not older than 9 months, 1 week a call), `cleared` | `alarms` |
| Event kinds | `/api/v4/systems/event_types` | | text and advised step |

**One call to `/systems` gives energy of today and state for 100 plants.** Use that as the base.
`status`: `normal` · `comm` gateway silent · `micro` micro-inverter silent · `power` production problem · `meter` · `battery` · `storage_idle` · `encharge` … (full list in the document).
Times are Unix seconds; days are in the plant's own `timezone`.

## Limits and cost

| Plan | Calls | Price |
|---|---|---|
| Watt | 10 a minute, **1,000 a month** | free |
| Kilowatt | 50 a minute, 50,000 a month | **$249 a month** |
| Megawatt | 100 a minute, 300,000 a month | $999 a month |

More calls: $0.005 each. Live Status: $0.10 each, we do not use it. Micro-inverter values need Kilowatt.
Free plan: 1,000 calls = one `/systems` call an hour (720) and a few others. With own app per company, each has its own 1,000.

## Errors
401 token old → renew; 403 not allowed by this owner or not in the plan; 404 unknown system; 422 date wrong; 429 minute or month used up; 5xx theirs.

## Test mode
None named.

## Documents
- https://developer-v4.enphase.com/docs/quickstart.html · `/docs/monitoring_api` · `/developer-plans`
- https://developer-v4.enphase.com/swagger/spec/System_API.json
