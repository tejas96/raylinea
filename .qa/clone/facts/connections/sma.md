# SMA (Sunny Portal, ennexOS)

State: sign-in, permission, prices, sandbox: **read in the official document** on 1 Jan 2027. The machine-readable list of calls (`sandbox.smaapis.de/monitoring/index.html`) **did not open** (server error 500): paths below come from SMA's release notes; the fields inside are not known.

## What it gives us
Plants, devices, energy balance, log entries.

## The key belongs to **us**, not to each company
1. We (the software maker) write to SMA at `developer.sma.de` → **Contact**: name of our app, which API (**Monitoring**), which permission way, redirect address, logo, terms and privacy address.
2. SMA sends sandbox access (`client_id`, `client_secret`), free.
3. After tests: contract, then live access.
4. Each **plant owner** allows our app. SMA says that an installer can in most cases **not** allow it for the owner.

## Sign-in (OAuth 2)

| | Live | Sandbox |
|---|---|---|
| Permission page | `https://auth.smaapis.de/oauth2/auth` | `https://sandbox-auth.smaapis.de/oauth2/auth` |
| Token | `https://auth.smaapis.de/oauth2/token` | `https://sandbox-auth.smaapis.de/oauth2/token` |
| Permission by mail | `https://async-auth.smaapis.de/oauth2/v2/bc-authorize` | `https://sandbox.smaapis.de/oauth2/v2/bc-authorize` |

**Way for installers ("custom flow"):**
1. `POST …/token` with `grant_type=client_credentials`, `client_id`, `client_secret` → token.
2. Ask with the owner's mail as `loginHint`: SMA mails the owner.
3. `GET …/bc-authorize/{loginHint}` until `state` = `accepted` (others: `pending`, `rejected`, `expired` after **7 days**, `revoked`). `interval` in the answer says how long to wait (sample: 1,800 s).
4. Read plants with the same token.

**Way for an owner on screen ("code flow"):** `…/auth?client_id&response_type=code&redirect_uri&state` → `code` → `…/token`.
Token lives **300 s** (sample), refresh token 172,800 s. With `scope=offline_access` the refresh token does not end.
In Sunny Portal the owner's login must have the "system owner" mark (ennexOS: owner role), else no mail is sent.

## Calls (from the release notes, `GET`)
`/monitoring/v1/plants` · `/monitoring/v1/plants/{plantId}/installation` · `/monitoring/v1/plants/{plantId}/devices` · `/monitoring/v1/plants/{plantId}/logs` · `/monitoring/v1/plants/{plantId}/measurements/sets/EnergyBalance` · `/monitoring/v1/devices/{deviceId}/measurements/sets` · `/monitoring/v1/devices/{deviceId}/logs`.
A moved plant answers **308** with the new address in `Location`: store the new id.
Before building: open the live API description (link below) with our sandbox access and take fields, units and time zone from there.

## Limits
Since 1 July 2025 a limit for each key in a window of 5 minutes (figure not published). 429, **without** `Retry-After`: wait 5 minutes.

## Errors
Empty plant list = the owner has not allowed yet: show "Waiting for the owner", not "No plants".

## Test mode
Sandbox with sample plants. Test owner for the code way: `apiTestUser@apiSandbox.com` (password on SMA's public sandbox page). The owner's click can be played: `PUT …/bc-authorize/apiTestUser@apiSandbox.com/status` with `"accepted"`.

## Cost (Monitoring API, for each plant and **year**)
1 to 19 kW: **12 €** · 20 to 99 kW: 12 € + 0.09 € a kW · 100 to 499: 15 € + 0.06 € · 500 to 999: 25 € + 0.04 € · over 1,000: 65 €. Only plants used in a month count. Bill goes to us: **the owner of the product must agree first.**

## Documents
- https://developer.sma.de/sma-apis · `/api-access-control` · `/api-plans` · `/sma-sandbox-apis` · `/apis/monitoring/releasenotes` · `/announcements/ratelimit`
