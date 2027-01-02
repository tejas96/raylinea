# Growatt (ShineServer OpenAPI v1)

State: **read in an official but old document** (Growatt "API Interface Documentation" 1.0.1 of 20 Dec 2016, on Growatt's Polish site) on 1 Jan 2027. The newer one (showdoc, "ShineServer_English version") shows its list of pages, but **refused to give the page text**: not gone round. Points marked (O) are **only known from other sources** (the open Python library `growattServer`).

## What it gives us
Plants of an installer, power, energy by day, month, year, devices, alarms of each inverter.

## How a company gets its key
1. Log in with the installer (OSS) account at Growatt.
2. The 2016 document says: **ask Growatt for the token** (by your service contact). Users report that the ShinePhone app now shows a token in the account page; we have not read this anywhere official.
3. At our side: token and region.

## Sign-in
Header **`token: {32 signs or longer}`** on each call. No signature, no end date named.

| Region | Base (O) |
|---|---|
| Europe and other regions. **India: not known, try this one** | `https://openapi.growatt.com/v1/` |
| North America | `https://openapi-us.growatt.com/v1/` |
| China | `https://openapi-cn.growatt.com/v1/` |

The document itself names only the test address `http://test.growatt.com/v1/`.

## Calls we need (paths and fields from the document)

| What | Call | In | Out (in `data`) |
|---|---|---|---|
| Plants | `GET plant/list` | `page`, `perpage`, `C_user_id`, `search_type`, `search_keyword` | `count`, `plants[]` `plant_id`, `name`, `user_id`, … |
| One plant | `GET plant/details` | `plant_id` | `name`, `locale`, `arrays[]`, `inverters[]`, … |
| Now | `GET plant/data` | `plant_id` | `current_power`, `today_energy`, `peak_power`, `efficiency`, … |
| Energy | `GET plant/energy` | `plant_id`, `start_date`, `end_date` (`yyyy-MM-dd`), `time_unit` (`day`, `month`, `year`), `page`, `perpage` | `energys[]` `date`, `energy` (spelled so) |
| Day curve | `GET plant/power` | `plant_id`, `date`, `timezone_id` | `powers[]` `time`, `power` (5 minutes) |
| Devices | `GET device/list` | `plant_id`, `page`, `perpage` | `devices[]` `device_id`, `device_sn`, `type`, `model`, `datalogger_sn`, `last_update_time` |
| Inverter alarms | `GET device/inverter/alarm` | `device_sn`, `page`, `perpage` | `alarms[]` `alarm_code`, `alarm_message`, `start_time`, `end_time`, `status` |
| End users | `GET user/c_user_list` | `page`, `perpage` | `c_user[]` |

- **Units are not printed** beside the fields. Energy is kWh and power W as far as known: compare one plant with the app before we trust them.
- Times end in `Z` in the samples, though `timezone_id` is asked for. Test with a real plant which zone comes.
- The new document has separate calls for each device kind (Inverter, Max, Min, SPH, SPA, Storage, PCS, HPS). Energy per plant works for all kinds, so we start with plants.

## Limits
Not in the document. (O): one call each **5 minutes for each device**; faster gives error `10012`. Not more than 100 a page (`10013`) and 250 pages (`10014`).

## Errors
`{error_code, error_msg, data}`; `error_code` 0 = fine. `10012` too often (O); `10011` no right (O) · `-1` wrong host, use the new one (O). Full list: page "Global error code" of the new document, not open to us.

## Test mode
The 2016 document names a test host and a public test token. Not tried.

## Cost
Not named. Free as far as known.

## What is not known
Real limits, full error list, time zone, fields of the "…" parts. One test with an owner's token answers all.

## Documents
- https://growatt.pl/wp-content/uploads/2020/01/Growatt-Server-API-Guide.pdf
- https://www.showdoc.com.cn/262556420217021/0 (new; open it in a browser)
- https://github.com/indykoning/pypi_growattserver (not by Growatt)
