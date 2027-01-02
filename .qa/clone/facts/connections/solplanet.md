# Solplanet (AISWEI)

State: **no open document of the maker found.** Known only from the help page of another product (help.energyid.eu) on 1 Jan 2027.

## What is known (other sources)
- There is an API. It must be **switched on by Solplanet** for each account.
- Three values are needed:

| Value | Where |
|---|---|
| **AppKey** (9 digits) | `cloud.solplanet.net` → picture top right → **account and security** → **Account settings** |
| **API Key (Secret)** | the same page, beside it |
| **Plant API Key** | **Plant** → choose the plant → plant information → **Api Key** (one for each plant) |

## How a company asks for access
1. Mail to `service.nl@solplanet.net` (Netherlands) or `service.EMEA@solplanet.net`, in other countries the local service: "Please activate the API for our account {mail} and send the API document."
2. After the yes the values show as above.

## What is not known
Official address, how calls are signed, paths, fields, units, limits, cost. Open projects name a host at `aisweicloud.com`; not confirmed by the maker, so not written here as a fact.

## What we build now
No adapter yet. Show "Access from the maker needed" with the mail text. With the document from Solplanet the adapter is small: the form then needs AppKey, Secret and one key for each plant.
