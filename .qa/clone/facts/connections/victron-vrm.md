# Victron VRM

State: **read in the official document** (VRM API v2, machine-readable files) on 1 Jan 2027.

## What it gives us
Off-grid and battery plants: list, energy, state of charge, alarm log.

## How a company gets its key
1. Log in at `vrm.victronenergy.com`.
2. **Preferences** → **Integrations** → **Access tokens** → **Add** (menu names are **only known from other sources**; the API itself can also make a token).
3. Name "Raylinea", scope only **`sites`**, copy the token. It is shown once.

## Sign-in
Base `https://vrmapi.victronenergy.com/v2`. Header **`x-authorization: Token {token}`**.
The old `Bearer` way (login by password) is **deprecated since 1 June 2026**: do not use it. A token can carry an end date. With a scope, a call outside it gives 403 `insufficient_scope`.

## Calls we need (`GET`)

| What | Path | In | Out |
|---|---|---|---|
| Who am I, test button | `/users/me` | | user id |
| Plants | `/users/{idUser}/installations` | `extended=1` | `records[]` `idSite`, `name`, `identifier`, `pvMax`, `timezone`, `alarmMonitoring`, `noDataAlarmTimeout`, `syscreated`; more with `extended` |
| Energy | `/installations/{idSite}/stats` | `type` (`kwh`, `solar_yield`, `consumption`, `venus`, `live_feed`, `forecast`), `interval` (`15mins`, `hours`, `days`, `weeks`, `months`, `years`), `start`, `end` (s) | `records` and `totals`, one list for each value code; each point is `[time, mean, min, max]` (min and max may be missing); `false` = no data |
| Sums | `/installations/{idSite}/overallstats` | `type` | `records` by time frame (week, month, year, …) |
| **Errors that happened** | `/installations/{idSite}/alarm-log` | `start`, `end` (s), `page`, `count` | `records[]` `description`, `type`, `started`, `cleared` (empty = still on), `instance`; `num_records` |
| Devices | `/installations/{idSite}/system-overview` | | devices |

- **Not** `/alarms`: that gives the **rules** for alarms, not what happened.
- Longest time per question: 15 minutes and hours 31 days · days 180 days · weeks 140 days · months 24 months · years 5 years.
- "No entry" in the alarm log comes as `success:false`, `error_code:"no_results_found"`: that is **not** an error.
- Times are Unix seconds (UTC); the plant's `timezone` is in the list.

## Limits
Rolling window of 200 calls, one free again each 0.33 s (so **3 a second**). 429: wait as `Retry-After` says.

## Errors
`{success:false, errors, error_code}`. 401 token gone, 403 no right, 404 unknown plant.

## Test mode
No test mode in the document. VRM has a demo login on its site (**only known from other sources**); not tried.

## Cost
No price named. Victron gives **no support** for the API.

## Documents
- https://vrm-api-docs.victronenergy.com/ · file: https://vrm-api-docs.victronenergy.com/docs/docs/openapi.yaml
