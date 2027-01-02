# GoodWe SEMS

State: **no open document of the calls.** Read today: GoodWe's public overview "GOODWE API" (SA-B-20240814-001), which says what exists and who may use it.

## What exists (official)

| Kind | For whom | What |
|---|---|---|
| **OpenAPI** (HTTPS) | **only SEMS organization accounts** (installer, dealer) | plant list, plant details, energy by day, month, year, devices, data logger, remote control |
| Real-time Data Monitoring API (HTTPS) | third parties with a contract; each inverter must be on a white list and the owner must allow it | raw values, alarms |
| Batch Remote Control (Kafka) | grid companies and the like | control |

We want the **OpenAPI**. Limit: **3,600 calls an hour**; above it an error comes.

## How a company asks for access
1. It needs a SEMS **organization account** (installer), not an owner's login.
2. Write to the GoodWe service team of the country (the paper names the "GoodWe SEMS team"; general mail of the academy: `academy@goodwe.com`): "Please open OpenAPI for our organization account … and send the document and the key. Reading only."
3. GoodWe sends the document and the access data.

## What is not known
Address, sign-in, paths, fields, units, time zone, error codes, price.

Home users' projects use an unofficial login of the app (`semsportal.com/api/…`). **We do not build on that**: it is not allowed by any document, and it can stop each day.

## What we do until then
Show GoodWe in the list as "Access from the maker needed" with the three steps above and a ready text to copy. Do not offer fields for a key that we cannot use. Loggers of other makers (SOLARMAN) may already cover some plants.

## Cost, test mode
Not named.

## Documents
- https://community.goodwe.com/static/images/2024-08-20597794.pdf
