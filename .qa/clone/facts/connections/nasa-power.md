# NASA POWER (sun and weather, whole world)

State: **read in the official document** and **tried** (two calls, both 200) on 1 Jan 2027. Answer says API v2.10.6.

## What it gives us
Sun and temperature for each day since 1981, for every place on earth, and long-time month means. Good for "was it a dark day or a fault?" and for yield in countries that others do not cover. No key, no account.

## Sign-in
None. Base `https://power.larc.nasa.gov`.

## Calls we need (`GET`)

**Days:** `/api/temporal/daily/point?parameters=ALLSKY_SFC_SW_DWN,T2M&community=RE&longitude=77.2&latitude=28.6&start=20261215&end=20261231&format=JSON`

| Field | Meaning |
|---|---|
| `parameters` | up to **20**, with comma |
| `community` | `RE` (renewable energy), `SB`, `AG`; it changes the **unit** of sun |
| `start`, `end` | `YYYYMMDD` |
| `format` | `JSON`, `CSV`, … |
| `time-standard` | `LST` (local solar time, the standard) or `UTC` |

Out: `properties.parameter.{NAME}.{YYYYMMDD}` = number; `header.fill_value`; `parameters.{NAME}.units`.
With `community=RE`: `ALLSKY_SFC_SW_DWN` in **kW-hr/m^2/day** (flat ground), `T2M` in °C (mean of the day).

**Month means over many years:** `/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&longitude=…&latitude=…&format=JSON` → keys `JAN` … `DEC`, `ANN` (mean **a day**; times the days of the month = month). Period in the answer: January 2001 to December 2025.
Delhi, seen today: `ANN` 4.89, `JUN` 6.09, `DEC` 3.03.

## Traps
- **`-999.0` means "no value".** Never add it up. Seen today: sun was there up to **5 days ago**, temperature up to 3 days ago. So no check of today or yesterday with NASA.
- The grid is coarse (0.5° × 0.5° named in the document, about 50 km; sun may be coarser): fine for a region, not for a valley.
- A "day" is solar time of a 15° strip, not the legal day. For day sums the gap is small.
- Values are for **flat ground**. For a tilted roof use PVGIS, or compare only relations ("60 % of a normal day").

## Limits
No figure. They ask **not to ask for the same place again and again**, else the address can be blocked. So: keep each answer; one call per grid cell and day; all plants in one cell share it. 429 = too many.

## Errors
200 fine · 422 a field is wrong, all faults are in the answer · 429 too many · 5xx theirs.

## Test mode, cost
No test mode. Free.

## Documents
- https://power.larc.nasa.gov/docs/services/api/temporal/daily/ · `/docs/services/api/temporal/climatology/` · https://power.larc.nasa.gov/docs/services/api/
