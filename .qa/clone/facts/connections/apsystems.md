# APsystems (EMA OpenAPI)

State: **read in a copy of the maker's manual** ("APsystems OpenAPI User Manual – End User", V1.6 of 7 Feb 2024; the copy lies in a public user forum) on 1 Jan 2027. The maker's own file server did not answer us. The **installer's manual** (list of all plants) was not found.

## How a company gets its key
Mail to APsystems support of the country: who you are, why, what you do with the data. They answer with **App Id** and **App Secret** (32 signs each). Say "installer account", else only single plants can be read.
**Half a year without a call closes the access.**

## Sign-in
Host `https://api.apsystemsema.com:9282` (from a search result of the same manual; **port 9282** must be open in our firewall). Each call is signed:

| Header | Value |
|---|---|
| `X-CA-AppId` | App Id |
| `X-CA-Timestamp` | now (milliseconds as far as known; the manual does not say) |
| `X-CA-Nonce` | UUID of 32 signs without `-` |
| `X-CA-Signature-Method` | `HmacSHA256` |
| `X-CA-Signature` | Base64(HMAC-SHA256(App Secret, text)) |

Text: `{Timestamp}/{Nonce}/{AppId}/{RequestPath}/{HTTPMethod}/HmacSHA256`
**Trap:** `RequestPath` is only the **last part** of the path, e.g. the plant id in `/user/api/v2/systems/summary/{sid}`.

## Calls (`GET`, kWh, days in the plant's time zone)

| What | Path | In | Out |
|---|---|---|---|
| Plant | `/user/api/v2/systems/details/{sid}` | | `capacity` (kW), `type` (1 PV, 2 storage, 3 both), `timezone`, `ecu[]`, `create_date` |
| Sums | `/user/api/v2/systems/summary/{sid}` | | `today`, `month`, `year`, `lifetime` (kWh, **as text**) |
| Series | `/user/api/v2/systems/energy/{sid}` | `energy_level` (`hourly`, `daily`, `monthly`, `yearly`), `date_range` (`yyyy-MM-dd`, `yyyy-MM`, `yyyy`) | list of kWh: 24, days of the month, 12, years |
| Inverters | `/user/api/v2/systems/inverters/{sid}` | | `eid`, `inverter[]` `uid`, `type` |
| All inverters of a day | `/user/api/v2/systems/{sid}/devices/inverter/batch/energy/{eid}` | `energy_level` (`power`, `energy`), `date_range` | W or kWh for each channel |

No alarm call and no "now" state in this manual. We find trouble ourselves: no energy by noon on a bright day.

## Limits
**1,000 calls a month free** for the whole App Id. That is 33 a day: with 30 plants one `daily` call a plant each night, nothing else. Say this on screen.

## Errors
`code` 0 fine · 1001 no data · 2001 to 2004 App Id wrong or no right · **2005 month used up** · 4001 field wrong · 5000 theirs · 7002 and 7003 too many, later.

## Test mode, cost
None. More calls than 1,000: price on request.

## Documents
- https://file.apsystemsema.com:8083/apsystems/resource/openapi/Apsystems_OpenAPI_User_Manual_End_User_EN.pdf (official, open by hand)
- https://community.jeedom.com/uploads/short-url/lMME4rggVTJTgXkZ2vQ6qMFgZHn.pdf (copy)
