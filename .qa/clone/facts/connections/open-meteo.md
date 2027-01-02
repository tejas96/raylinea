# Open-Meteo (weather forecast and past weather)

State: **read in the official document** (forecast, historical, pricing, terms) on 1 Jan 2027. Prices: from the maker's own announcement, seen only in a web search.

## Important: free is **not for us**
The free address needs no key, but the terms say **non-commercial use only**; "commercial products" are named as not allowed. Raylinea is a paid product. So: buy the plan before live use, or use NASA POWER and PVGIS. **The owner must decide this** (it costs money). For a look on our own machine the free address is fine.

## What it gives us
Forecast to 16 days, sun on a tilted roof, rain, wind, heat: for "expected today", visit planning, storm warnings. Past weather since 1940.

## Key
None for the free address. Paid: `https://open-meteo.com/en/pricing` → choose a plan → pay by Stripe → key comes at once. **One key for our whole product**, not per company.

## Sign-in

| | Address |
|---|---|
| Free | `https://api.open-meteo.com/v1/forecast` |
| Paid | `https://customer-api.open-meteo.com/v1/forecast` with `&apikey=…` |
| Past | host and path: `https://archive-api.open-meteo.com/v1/archive` (paid: Professional plan) |

## Calls we need (`GET`)
**Forecast:** `latitude`, `longitude` (several with comma: then the answer is a list), `hourly=…`, `daily=…` (then `timezone` is needed), `timezone=Asia/Kolkata` or `auto`, `forecast_days` (0 to 16, standard 7), `past_days` (0 to 92), `tilt`, `azimuth`.

| Variable | Unit | |
|---|---|---|
| `shortwave_radiation` | W/m², mean of the hour **before** | sun on flat ground |
| `global_tilted_irradiance` | W/m², mean of the hour before | needs `tilt` (0 to 90) and `azimuth` (**0 south, −90 east, 90 west**) |
| `shortwave_radiation_sum` (daily) | **MJ/m²**; divide by 3.6 for kWh/m² | day sum |
| `precipitation_sum`, `wind_speed_10m_max`, `temperature_2m_max` (daily) | mm, km/h, °C | visit planning |

Out: `{latitude, longitude, elevation, utc_offset_seconds, timezone, hourly_units, hourly:{time[], …[]}, daily_units, daily:{time[], …[]}}`.
Times are local ISO text **without zone**, with one fixed offset for the whole answer. **Trap:** a change to summer time inside the range is ignored. For exact hours ask `timeformat=unixtime`.
**Past:** the same with `start_date`, `end_date`. ERA5 comes 5 days late, ECMWF IFS (from 2017) without delay.

## Limits
Free: 600 a minute, 5,000 an hour, 10,000 a day, 300,000 a month. Paid Standard: 1 million a month; Professional: 5 million. A call with more than 10 variables or more than 2 weeks counts as several.
One forecast per place and 3 hours is enough; keep it for all plants in the same small area.

## Errors
400 `{"error":true,"reason":"…"}` question wrong. 429 `{"reason":"Daily API request limit exceeded. Please try again tomorrow.","error":true}` (seen by us today).

## Cost
Standard $29 a month, Professional $99 a month (maker's announcement, **check on the pricing page**). Past weather and satellite sun need **Professional**.

## Licence
Data CC BY 4.0: show "Weather data by Open-Meteo.com" with a link.

## Documents
- https://open-meteo.com/en/docs · https://open-meteo.com/en/docs/historical-weather-api · https://open-meteo.com/en/pricing · https://open-meteo.com/en/terms
