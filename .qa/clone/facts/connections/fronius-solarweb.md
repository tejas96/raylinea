# Fronius Solar.web Query API

State: **read in the official document** (live API description and product page) on 1 Jan 2027.

## What it gives us
Plants, live flow, 5-minute history, sums, devices, messages (errors), forecast. Very clean. Germany and USA matter most here.

## How a company gets its key
Only **business customers**.
1. Open `https://www.fronius.com/de/solarweb-query-api` → choose the country → load the **order form** ("Bestellblatt") → fill in → mail it to the address on the form.
2. After the contract: log in at Solar.web → API key management → make a key. It has two parts: **AccessKeyId** and **AccessKeyValue**.
3. Paste both at our side.
To try first: ask for the **free demo key** (Fronius' own sample plants, for a limited time).

## Sign-in
Base `https://api.solarweb.com/swqapi`. Two headers on each call: `AccessKeyId`, `AccessKeyValue`. No signature.
To see plants of another Solar.web user there is also a login token: `GET /iam/jwt/authorize` (PKCE) → `POST /iam/jwt/token` `{code, codeVerifier}` → `jwtToken`, `refreshToken`; header `Authorization: Bearer …`. The old way with user and password (`POST /iam/jwt`) is **marked as ending**: do not use it.

## Calls we need (all `GET`)

| What | Path | In | Out |
|---|---|---|---|
| Count, ids (**free**) | `/pvsystems-count`, `/pvsystems-list` | | |
| Plants | `/pvsystems` | `offset`, `limit` | `pvSystems[]` `pvSystemId`, `name`, `address`, `peakPower`, `installationDate`, `lastImport`, `timeZone`; `links.totalItemsCount` |
| Live | `/pvsystems/{id}/flowdata` | `Timezone` (`local` or `zulu`), `Channel` | `status.isOnline`, `data.logDateTime`, `data.channels[]` (`PowerPV`, `PowerFeedIn`, `PowerLoad`, `PowerBattCharge`, `BattSOC`, …) |
| Sums | `/pvsystems/{id}/aggrdata` | `From`, `To`, or `Period` (`total`, `years`, …), or `Duration`, `Channel` | `data[]` `logDateTime`, `channels[]` `channelName`, `unit`, `value` |
| 5-minute history | `/pvsystems/{id}/histdata` | `From`, `To`, `Timezone`, `Channel` | the same |
| Devices | `/pvsystems/{id}/devices` | `type`, `isActive` | `deviceId`, `deviceType`, `serialNumber`, `isOnline`, `nominalAcPower`, … |
| Messages | `/pvsystems/{id}/messages/{languageCode}` | `From`, `To`, `StateSeverity` (`error`, `warning`, `information`), `StateType` | `messages[]` `deviceId`, `stateCode`, `stateSeverity`, `logDateTime`, `text` |
| Expected energy | `/pvsystems/{id}/weather/energyforecast` | | |
| Test button | `/info/user` | | |

Channels for energy: `EnergyProductionTotal`, `EnergyFeedIn`, `EnergyPurchased`, `EnergyConsumptionTotal`, `EnergySelfConsumption`. Each value carries its `unit`. Times: with `Z` = UTC, without = local; UTC is the standard.

## Limits
429 exists; figures not in the description.

## Errors
400 question wrong · 401 key missing (`responseError` 1101: "AccessKeyId and Value not sent") · 403 no right to this plant · 404 unknown · 429 too many · 500 theirs.

## Cost: each **data point** counts, not each call
Counting: one channel × one time stamp = 1 point; live flow = 1 point a call; 5-minute history = 12 points an hour for each channel. Packs a month: Basic to 500,000 · Small to 2.5 million · Medium to 10 million · Large to 30 million · Advanced to 60 million · Pro above. Prices are on the order form (not read).
So: **always send `Channel`**, take live flow each 15 minutes, `aggrdata` of one day once a night, and no 5-minute history in the background. A plant then needs about 3,000 points a month.

## Test mode
Demo key, see above.

## Documents
- https://api.solarweb.com/swqapi/index.html · https://api.solarweb.com/swqapi/swagger/v1/swagger.json
- https://www.fronius.com/de/solarweb-query-api
