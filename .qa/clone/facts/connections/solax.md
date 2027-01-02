# SolaX Cloud

State: **only known from other sources.** SolaX has a developer portal (`developer.solaxcloud.com`), but its documents open **only after a login** (1 Jan 2027). Old official PDF files answer 404.

## What the portal says (official, open part)
Live state, fault information, energy, control. Menus after login: Quick Start, Application, Authorization, Service API, Data Subscription, Package. So there are packages with limits or prices.

## How a company gets its key
**New portal:** log in at `developer.solaxcloud.com` with the SolaXCloud account → make an application → read its document there. Steps and names must be checked after login.

**Old token (other sources):**
1. Log in at `www.solaxcloud.com`.
2. **Service** → **API** (older site: **Support** → **Third-party Ecology**) → copy **tokenID**.
3. For each inverter: **Device** → **Inverter** → copy the **Registration No.** of the WiFi or LAN stick. **Not** the serial number of the inverter: this is the usual mistake.

## Sign-in and call (old way, other sources)
`GET https://{host}/proxy/api/getRealtimeInfo.do?tokenId={tokenID}&sn={registration number}`
- Host: the one that the company's SolaX page or app shows (`www.solaxcloud.com`, also regional ones).
- **The token stands in the address**: never write this address in a log.
- One call for **one** inverter. No list of plants, no history, no alarm list.
- There is also a version 2 (host `global.solaxcloud.com`). Its path and fields were **not** found in a source that we could read.

## What is not known
Fields and units of the answer, limits, error numbers, prices, all of the new portal. Another open project reads only each **150 seconds** and says that values can be 5 minutes old: a sign of a tight limit.

## What we build now
Nothing before one person with a SolaX account has read the new document. The new portal has an application and a permission step: if it lets **one app of ours** serve all companies, take that; the old token is only the second choice.

## Cost, test mode
Not known ("Package" in the menu).

## Documents
- https://developer.solaxcloud.com/ (login)
- Not by SolaX: https://docs.evcc.io/en/meters/solax-inverter-cloud · https://help.energyid.eu/en/integrations/solax/
