# SolisCloud (Ginlong Solis)

State: **read in the official document** "SolisCloud Platform API Document V2.0" (PDF) on 1 Jan 2027.

## What it gives us
All plants of an installer's account, with power, energy, state, inverters and alarms. Best documented of the Asian clouds.

## How a company gets its key
1. Log in at `www.soliscloud.com` with the **installer** account.
2. **Account** → **Basic Settings** → **API Management**.
3. Copy **API ID** and **API Secret** (and the API address shown there).
If "API Management" is missing, it must be switched on: ask Solis service (this last point is **only known from other sources**).

## Sign-in
Each call is signed; no token. All calls are `POST` with JSON. Base `https://www.soliscloud.com:13333` (**port 13333**: our firewall must allow it).

| Header | Value |
|---|---|
| `Content-MD5` | Base64 of the MD5 (16 raw bytes) of the body |
| `Content-Type` | `application/json;charset=UTF-8` |
| `Date` | GMT, form `EEE, d MMM yyyy HH:mm:ss 'GMT'`, e.g. `Fri, 26 Jul 2019 06:00:46 GMT`. More than 15 minutes off = refused |
| `Authorization` | `API {apiId}:{sign}` |

Signed text (`\n` = one line break):

```
POST\n{Content-MD5}\n{Content-Type}\n{Date}\n{path}
```
`sign` = Base64(HMAC-SHA1(API Secret, text)); path e.g. `/v1/api/userStationList`.
Trap: the text signed must hold the same `Content-Type` that is sent. Check for our tests: body `{"pageNo":1,"pageSize":10}` has MD5 `kxdxk7rbAsrzSIWgEwhH4w==`.

## Calls we need

| What | Path | Fields in | Fields out |
|---|---|---|---|
| Plants | `/v1/api/userStationList` | `pageNo`, `pageSize` (to 100) | `data.page.records[]`: `id`, `stationName`, `addr`, `capacity`+`capacityStr`, `power`+`powerStr`, `dayEnergy`+`dayEnergyStr`, `monthEnergy…`, `yearEnergy…`, `allEnergy…`, `state`, `dataTimestamp`, `timeZone`, `installerId`; counts in `data.stationStatusVo` |
| One plant | `/v1/api/stationDetail` | `id` | the same, more |
| Day curve | `/v1/api/stationDay` | `id`, `money` (EUR, INR …), `time` `yyyy-MM-dd`, `timeZone` (e.g. 8) | `data[]` `time`, `power`, `powerStr` |
| Days of a month | `/v1/api/stationMonth` | `id`, `money`, `month` `yyyy-MM`, `timeZone` | `data[]` `dateStr`, `energy`, `energyStr`, `gridPurchasedEnergy`, `gridSellEnergy` |
| **One day, all plants** | `/v1/api/stationDayEnergyList` | `pageNo`, `pageSize`, `time`, `stationIds` | `records[]` `id`, `energy`, `energyStr`, `dateStr`, `fullHour` |
| Inverters | `/v1/api/inverterList` | `pageNo`, `pageSize`, `stationId` | `sn`, `stationId`, `pac`+`pacStr`, `etoday`+`etodayStr`, `etotal`+`etotalStr`, `state`, `dataTimestamp`, `collectorSn` |
| Alarms | `/v1/api/alarmList` | `pageNo`, `pageSize`, `stationId`, `alarmDeviceSn`, begin, end `yyyy-MM-dd` | `alarmCode`, `alarmMsg`, `advice`, `alarmLevel`, `alarmBeginTime`, `alarmEndTime`, `state`, `alarmDeviceSn` |

- State of plant and inverter: **1 online, 2 offline, 3 alarm**. Alarm level: 1 tip, 2 general, 3 urgent. Alarm state: 0 open, 1 handled, 2 over.
- **Units change by size** (kW or MW, kWh or MWh): always read the `…Str` field beside the number.
- Time stamps are milliseconds; the document calls them "UTC+8". Treat as Unix time and test once with a real plant.
- The table in the document writes the begin field as `alarmBegIntegerime` (a slip of their search-and-replace); the sample has `alarmBeginTime`. Test which one the filter takes; without it all alarms come.
- There are also calls that **change** things (`addStation`, `stationUpdate`, `addDevice`, `delCollector`). We do not use them.

## Limits
Data is new every **5 minutes**. Each path: **2 calls a second**. 100 per page. Good plan: plants each 5 to 15 minutes, `stationDayEnergyList` once each night, alarms each 15 minutes.

## Errors
Answer `{success, code, msg, data}`; `code` `"0"` = fine. HTTP 200 can hold an error. Date off, wrong MD5 or wrong secret give a refusal: show "Key refused. Copy it again." Codes: `R0000` no right · `I0000` a needed field is empty · `I0003` serial missing · `I0012` account or password wrong · `B0011` user unknown · `B0049` logger unknown or not ours. All: Appendix 1 of the PDF.

## Test mode
None open (samples name a test server of their own). Test with a real account, reading only.

## Cost
No price in the document. Free for account holders as far as known.

## Documents
- https://oss.soliscloud.com/templet/SolisCloud%20Platform%20API%20Document%20V2.0.pdf
- Java sample of the maker: https://ginlong-product.oss-cn-shanghai.aliyuncs.com/templet/Authorization.java
