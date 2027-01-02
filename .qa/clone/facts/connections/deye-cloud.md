# Deye Cloud

State: **read in the official document** (the live API description of the maker, v1.0) on 1 Jan 2027.

## What it gives us
Plants, live power, energy by day, month, year, devices, alarms. Deye uses SOLARMAN technology, so both APIs look alike.

## How a company gets its key
1. Account at `www.deyecloud.com`. Pick the right **data center**: EU, America or **India**.
2. Log in at `developer.deyecloud.com` with the same account → **Application** → **Create Application**.
3. Copy **AppId** and **AppSecret**. No mail needed.
4. At our side: data center, AppId, AppSecret, login mail and password. The AppId lives in **one** data center only.

## Sign-in

| Data center | Host |
|---|---|
| EU | `https://eu1-developer.deyecloud.com` |
| America | `https://us1-developer.deyecloud.com` |
| India | `https://india-developer.deyecloud.com` |

`POST /v1.0/account/token?appId={AppId}` with `appSecret`, `password` (**SHA-256**, lower-case hex), one of `email` / `username` / (`mobile` + `countryCode`), and `companyId` for an installer's company.
Out: `accessToken`, `refreshToken`, `expiresIn`, `tokenType`, `uid`. Header then: `Authorization: Bearer {accessToken}`.
`companyId`: first a token without it → `POST /v1.0/account/info` → take the company → new token with `companyId`. Without it only the person's own plants come. We store the SHA-256, not the password.

## Calls we need (all `POST`, JSON)

| What | Path | In | Out |
|---|---|---|---|
| Plants | `/v1.0/station/list` | `page`, `size` | `stationList[]` `id`, `name`, `installedCapacity`, `generationPower`, `connectionStatus`, `lastUpdateTime`, `regionTimezone`, `locationAddress`, `locationLat`, `locationLng`, `ownerName`, `contactPhone`; `total` |
| Plants with devices | `/v1.0/station/listWithDevice` | `page`, `size`, `deviceType` (`INVERTER`, `MICRO_INVERTER`, …) | the same + `deviceListItems[]` |
| Live | `/v1.0/station/latest` | `stationId` | `generationPower`, `consumptionPower`, `gridPower`, `purchasePower`, `batterySOC`, `lastUpdateTime` |
| History | `/v1.0/station/history` | `stationId`, `granularity` (1 frames of a day, 2 days, 3 months, 4 years), `startAt`, `endAt` (end not included; 31 days at most) | `stationDataItems[]` `generationValue`, `consumptionValue`, `gridValue`, `purchaseValue`, `fullPowerHours`, `year`, `month`, `day` |
| Devices | `/v1.0/station/device` | `stationIds` (up to 10), `page`, `size` | `deviceSn`, `deviceType`, `connectStatus`, `collectionTime` |
| Device live | `/v1.0/device/latest` | `deviceList` (up to **10** serials) | `deviceDataList[]` `deviceSn`, `deviceState`, `dataList[]` `key`, `value`, `unit` |
| Alarms | `/v1.0/station/alertList` | `stationId`, `startTimestamp`, `endTimestamp` (seconds, 180 days at most), `page`, `size` | `stationAlertItems[]` `alertName`, `alertCode`, `level`, `impact`, `alertStartTime`, `alertEndTime`, `status`, `deviceSn` |

Paths below `/v1.0/order/…` and `/v1.0/strategy/…` **control** the inverter. We do not use them.

## Limits
Today counted, not yet blocked. The maker says that a **free quota per month and a limit per minute (QPM)** will come "at a later date", with paid packs on top. The **Usage** page of the developer site shows our use. So: read no more often than each 5 minutes, and read lists instead of single plants.

## Errors
`{success:false, code, msg, requestId}`. `2101021`: AppId is not in this data center. The other `2101…` codes look like those of SOLARMAN (see `solarman.md`); Deye's own list was not read.

## Test mode
None.

## Cost
Free now. Paid packs are announced, price on request.

## Documents
- https://developer.deyecloud.com/api · https://developer.deyecloud.com/start
- Machine-readable: https://eu1-developer.deyecloud.com/v2/api-docs (two quotation marks in it are not escaped: repair before parsing)
- https://github.com/DeyeCloudDevelopers/deye-openapi-client-sample-code
