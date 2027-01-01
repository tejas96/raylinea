# SolarEdge Monitoring API V2

State on 1 Jan 2027: the maker's **start page** (`developers.solaredge.com`) is open and was read. The **reference of the calls is closed**: its page says "Project not found. Are you a member of the workspace? Sign in". The help site refused (403). The rest comes from the open document of the openHAB project (tested in August 2026), so it is **only known from other sources**.

## Changed in 2026: important
**V1 (`?api_key=…`, 300 calls a day) was to end at the start of Nov 2026** (other sources say 1 or 3 Nov; not seen on a page of SolarEdge). Do not take old keys. Build **V2 only**.

## How a company gets its key
1. Make a developer account at **`developer.solaredge.com`** (official; by oneself, no mail to SolarEdge) → **Set up my company's developer account** (letters without accents).
2. Register an application:
   - **Fleet Access** = for installers: one **App API Key** for all plants of the company. **We want this.**
   - **Site Access (OAuth)** = one owner allows one plant; needs `SITE_DATA` and `DEVICE_DATA`, and a redirect address.
3. Copy the App API Key to our side.

## Sign-in
- Host `https://monitoringapi.solaredge.com`, version path `/v2` (path: a user's report). Without a key the host answers **401** `{"title":"Unauthorized - Authentication Failed","detail":"API key missing in the request","traceId":…}` (seen by us).
- Key in the header **`X-API-Key`** (from a user's report; some texts also name a second header `X-Account-Key`: **check**).
- OAuth: access token 2 hours; each renewal gives a **new refresh token**: store it at once.

## Calls we need
Exact paths and fields are **not known to us**: somebody with a developer account must read the reference first. SolarEdge itself names: production, consumption, storage, **alerts** and inverter data. From the openHAB text the API has:
- power of a site,
- meter telemetry, storage telemetry,
- production, meter and storage series by day and month.
Weather sensors are no longer devices in V2 (another maker's help page).
If no consumption is given: consumption = production + import + battery out − export − battery in, all from the same moment.

## Limits
- Calls a minute **and credits a month**, by tier; **shared by all apps** of the developer account. **Free tier: 2,000 credits a month** (1 call = about 1 credit).
- 2,000 a month is **66 calls a day for the whole company**. With 50 plants: each plant once a day. So: one night run for energy, live only when somebody opens the plant.
- 429 with a waiting time; answers carry the limit by minute and what is left.
- In the test of August 2026 the free credits were not enforced strictly. Do not count on that.

## Errors
Problem form `{type, title, status, detail, traceId}`. 401 key missing or old · 403 plant not in this account · 429 too many.

## Test mode, cost
Five tiers (official): **Free, Business Starter, Business Growth, Business Pro, Enterprise**, each with credits a month and a limit a minute; more use can be bought, with a hard upper limit. Prices: in the console after login (not read).

## Documents
- https://developers.solaredge.com/ (official start page) · https://developer.solaredge.com/ (account, keys, reference after login)
- https://next.openhab.org/addons/bindings/solaredge/ · https://help-center.meteocontrol.com/en/vcom-cloud/latest/solaredge-api-1 (not by SolarEdge)
