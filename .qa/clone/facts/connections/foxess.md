# Fox ESS Cloud

State: **read in the official document** (Open API, change log up to v1.1.18 of 29 May 2026) on 1 Jan 2027.

## What it gives us
Plants, inverters, live values, day, month and year energy, faults.

## How a company gets its key
**Way A, own key (simple):** log in at `www.foxesscloud.com` → picture top right → **User Profile** → **API Management** → generate the API key. Paste it at our side.
**Way B, OAuth (customer allows our app):** the same page → **Authorization Token** → **Create Client Side** → **Client Name**, **Redirect Address**, **Scopes** `data_access` → **Save**. Secret is shown once. One client serves all our companies.

## Sign-in
Base `https://www.foxesscloud.com`. Headers on each call:

| Header | Value |
|---|---|
| `token` | the API key (Way A) **or** `Authorization: Bearer …` (Way B), never both |
| `timestamp` | now in milliseconds |
| `signature` | MD5, lower-case hex, of `{path}\r\n{token}\r\n{timestamp}` |
| `lang` | `en` |
| `Content-Type` | `application/json` |

**Trap:** in the maker's sample `\r\n` are the **four visible signs** backslash r backslash n (a Python raw string), not a line break. `{path}` is the path without the host, e.g. `/op/v0/plant/list`.

Way B: `https://www.foxesscloud.com/h5/auth/foxessIndex?response_type=code&client_id=…&redirect_uri=…&scope=data_access` → our address gets `code` and `deviceSn` → `POST /oauth2/token` (form: `grant_type=authorization_code`, `client_id`, `client_secret`, `code`, `redirect_uri`) → `access_token` (**24 h**) and `refresh_token`; renew with `POST /oauth2/refresh`.

## Calls we need

| What | Call | In | Out (`errno` 0 = fine, data in `result`) |
|---|---|---|---|
| Plants | `POST /op/v0/plant/list` | `currentPage`, `pageSize` (from 10) | `data[]` `stationID`, `name`, `ianaTimezone`; `total` |
| One plant | `GET /op/v0/plant/detail?id=` | | `stationName`, `address`, `capacity` (kW), `timezone`, `modules[]` `deviceSN`, `moduleSN` |
| Inverters | `POST /op/v0/device/list` | `currentPage`, `pageSize` | `deviceSN`, `stationID`, `status` **1 online, 2 fault, 3 offline**, `hasBattery`, `deviceType` |
| Live | `POST /op/v1/device/real/query` | `sns` (**up to 50**), `variables` | per inverter `datas[]` `variable`, `unit`, `value`, `time` (inverter's local time with zone) |
| Curve | `POST /op/v0/device/history/query` | `sn`, `variables`, `begin`, `end` (ms, at most 24 h) | `data[]` `time`, `value` |
| Energy | `POST /op/v0/device/report/query` | `sn`, `year`, `month`, `day`, `dimension` (`day`, `month`, `year`), `variables` | `values[]` per hour, day or month, in the plant's time zone |
| Sums | `GET /op/v0/device/generation?sn=` | | `today`, `month`, … in kWh |
| Faults | `POST /op/v0/device/fault/history` | `sn`, `date` `YYYY-MM-DD` | `faults[]` `faultCode`, `faultMessage`, `timestamp` (ms) |

Variables we use: `pvPower`, `generationPower`, `feedinPower`, `gridConsumptionPower` (kW), `todayYield`, `generation`, `feedin`, `gridConsumption` (kWh), `runningState`, `currentFault`. The table prints `todayYield` as kW; it is energy: trust the `unit` in the answer.

## Limits
**1,440 calls a day for each inverter** of the account; reading 1 call a second per path; writing 1 per 2 seconds. Live data for 50 inverters in one call keeps us far below.

## Errors
`40256` header missing or wrong · `40257` body wrong · `40400` too many calls. Show our own words, keep the number in the log.

## Test mode
None. Calls that change settings (battery, schedule, work mode) exist: we do not use them.

## Cost
No price in the document.

## Documents
- https://www.foxesscloud.com/public/i18n/en/OpenApiDocument.html
