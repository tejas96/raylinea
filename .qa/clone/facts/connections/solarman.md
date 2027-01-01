# SOLARMAN (loggers of many makers)

State: **read in the official document** (doc.solarmanpv.com, last change noted 16 Apr 2023) on 1 Jan 2027. The free quota comes from the maker's help pages as shown in a web search, not read in full.

## What it gives us
One connection for the many inverter brands that use SOLARMAN loggers (also most small Indian brands). Plants, live power, history, alarms.

## How a company gets its key
1. Account in **SOLARMAN Smart** (owner) or **SOLARMAN Business** (installer). Installers need Business.
2. Mail to `service@solarmanpv.com` (or the `customerservice@` address) with: mail of the account, kind of customer (installer), what for.
3. SOLARMAN sends **APP_ID** and **APP_SECRET**.
4. At our side: App ID, App Secret, login mail and password of the account.
This is a request by mail, so say on screen "takes some days".

## Sign-in
Host: **`https://globalapi.solarmanpv.com`** for all outside China (`https://api.solarmanpv.com` is China; the samples show that one).

`POST /account/v1.0/token?appId={APP_ID}&language=en`
Body: `appSecret`, one of `email` / `username` / (`mobile` + `countryCode`), `password` = **SHA-256 in lower-case hex**, `orgId` for the Business account.
Out: `access_token`, lives **60 days** (also ends on a new password or role).
- Without `orgId` the token sees only the Smart account. Get the number first: token without `orgId` → interface 2.2 "Account Merchant Relationship" → field `companyId` → new token with `orgId`.
- Header on all calls: `Authorization: bearer {token}` (the word and a blank are needed).
- We store the **SHA-256** of the password, never the password.

## Calls we need (all `POST`, JSON, `?language=en`)

| What | Path | In | Out |
|---|---|---|---|
| Plants | `/station/v1.0/list` | `page`, `size` | `stationList[]` `id`, `name`, `installedCapacity`, `generationPower`, `networkStatus`, `lastUpdateTime`, `regionTimezone`, `locationLat`, `locationLng`, `ownerName`, `contactPhone`; `total` |
| Live | `/station/v1.0/realTime` | `stationId` | `generationPower`, `usePower`, `gridPower`, `purchasePower`, `batterySoc`, `lastUpdateTime` (W) |
| History | `/station/v1.0/history` | `stationId`, `timeType` (1 frames of a day, 2 days, 3 months, 4 years), `startTime`, `endTime` (`YYYY-MM-DD`, `YYYY-MM`, `YYYY`) | `stationDataItems[]` `generationValue`, `buyValue`, `gridValue`, `useValue`, `year`, `month`, `day` (type 1: only power) |
| Devices of a plant | `/station/v1.0/device` | `stationId`, `deviceType` (may be left out), `page`, `size` | `deviceSn`, `deviceId`, `deviceType` |
| Device live | `/device/v1.0/currentData` | `deviceSn` | `dataList[]` `key`, `value`, `unit`, `name`; `deviceState` **1 online, 2 alarm, 3 offline**; `collectionTime` (s) |
| Alarms | `/station/v1.0/alertV2` | `stationId`, `startTime`, `endTime`, `page`, `size` | `stationAlertItems[]` `alertName`, `code`, `level`, `alertStartTime`, `alertEndTime`, `status` 1 going on, 0 over, `deviceSn` |
| Calls left | `/account/v1.0/balance` | `appId` | `total` (this call costs one too) |

`alertV2` is **off** by default: ask SOLARMAN to open it (it is "S13" in their list). Days: 30 at most in one question; months: 12.

## Limits
**300 calls in 10 seconds** per account. Also a **stock of calls**: the help pages name 200,000 free calls a year for Smart users; Business users or more than 3 plants must buy. Read `balance` once a day and warn the owner at 10 %.

## Errors
`{success:false, code, msg}`: `2101010` calls used up · `2101019` token bad · `2101017` no `bearer ` · `2101021` wrong App ID **or wrong data center** · `2101025` login wrong or password not SHA-256 · `2101023` no right · `2101009` this call is not opened for you · `2101002` too often · `2101012` more than 30 days · `3501004` their service is down.

## Test mode
A test App ID exists on request; it does not work on the live host.

## Cost
Paid stock for installers, price on request.

## Documents
- https://doc.solarmanpv.com/en/Documentation%20and%20Quick%20Guide (each page also as `.md`)
- https://helpcenter.solarmanpv.com/portal/en/kb/articles/is-there-a-limit-to-the-frequency-of-api-calls
