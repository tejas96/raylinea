# PVWatts V8 (USA)

State: **read in the official document** on 1 Jan 2027.

## Two corrections
1. **It needs a key.** It is not a service "without a key". The key is free and comes at once. `DEMO_KEY` works for first tries only.
2. **The laboratory changed its name**: NREL is now NLR (National Laboratory of the Rockies). The address is **`https://developer.nlr.gov`**. The old `developer.nrel.gov` **did not answer** to us.

## What it gives us
Yearly and monthly yield of a planned plant. The figure that banks and customers in the USA know.

## Key
`https://developer.nlr.gov` → sign up → name and mail → the key comes by mail. **One key for our product.** Secret: only from our server.

## Call
`GET https://developer.nlr.gov/api/pvwatts/v8.json?api_key=…&…` (the key may also go in a header; not read).

| In | Needed | Values |
|---|---|---|
| `system_capacity` | yes | kW (DC), 0.05 to 500000 |
| `module_type` | yes | 0 standard, 1 premium, 2 thin film |
| `losses` | yes | %, −5 to 99; 14 is usual |
| `array_type` | yes | 0 open rack, **1 roof**, 2 one axis, 3 one axis with backtracking, 4 two axes |
| `tilt` | yes | 0 to 90 |
| `azimuth` | yes | 0 to 359, **180 = south** |
| `lat`, `lon` | yes | degrees |
| `dataset` | no | `nsrdb` (standard), `tmy2`, `tmy3`, `intl` (stations outside the USA) |
| `radius` | no | miles, standard 100; `0` = nearest at any distance |
| `timeframe` | no | `monthly` or `hourly` |
| `dc_ac_ratio`, `inv_eff`, `gcr` | no | 1.2, 96, 0.4 |
| `soiling` | no | 12 values with `\|` |

| Out | Unit |
|---|---|
| `outputs.ac_monthly[12]`, `outputs.ac_annual` | **kWh AC** |
| `outputs.dc_monthly[12]` | kWh DC |
| `outputs.poa_monthly[12]` | kWh/m² on the panel |
| `outputs.solrad_monthly[12]`, `outputs.solrad_annual` | kWh/m² a day |
| `outputs.capacity_factor` | % |
| `outputs.ac[8760]` (hourly) | **W**, not kW |
| `station_info.distance`, `weather_data_source` | metres; show both below the figure |
| `errors[]`, `warnings[]` | text; **read them also with 200** |

**Trap:** PVWatts counts from north (180 = south), PVGIS and Open-Meteo from south (0 = south). One function in `domain` must turn them.

## For which countries
Made for the USA. For India and Germany use PVGIS. `intl` has single stations only.

## Limits
**1,000 calls an hour** for each key, over all their services; then blocked for an hour. `DEMO_KEY`: 30 an hour and 50 a day by address. Headers `X-RateLimit-Limit`, `X-RateLimit-Remaining`. Save the answer with the offer.

## Errors
422 a field is wrong (**number only known from other sources**), text in `errors[]` · 403 key wrong (**the same**) · 429 too many.

## Test mode, cost
`DEMO_KEY`. Free.

## Documents
- https://developer.nlr.gov/docs/solar/pvwatts/v8/ · https://developer.nlr.gov/docs/rate-limits/
