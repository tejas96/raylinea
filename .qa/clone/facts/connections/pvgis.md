# PVGIS 5.3 (European Commission, yield of a planned plant)

State: **read in the official document** on 1 Jan 2027. A try of the live service sent us to a notice: **"This service is temporarily unavailable until 4 January."** So the names of the answer fields below marked (O) are **only known from other sources**; look at one real answer after 4 January.

## What it gives us
Yield a month and a year for a roof with tilt and direction, real horizon shading, best angle, hourly rows. Europe, Africa, Asia (**with India**), America.

## Key
None. No account.

## Sign-in
None. Base `https://re.jrc.ec.europa.eu/api/v5_3/{tool}`. Always write the version in the path (without it, old 5.2 answers for a limited time).
**Calls from a browser page are forbidden** (no CORS): only from our server.

## Calls we need (`GET` only)

**Yield: `PVcalc`**, e.g. `https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?lat=28.6&lon=77.2&peakpower=5&loss=14&angle=25&aspect=0&mountingplace=building&outputformat=json`

| In | Needed | Values |
|---|---|---|
| `lat`, `lon` | yes | degrees; south and west negative |
| `peakpower` | yes | **kWp** (in the off-grid tool `SHScalc` it is **Wp**) |
| `loss` | yes | %, usual 14 |
| `angle` | no, 0 | tilt |
| `aspect` | no, 0 | **0 = south, 90 = west, −90 = east** |
| `mountingplace` | no | `free` or `building` (roof, hotter) |
| `pvtechchoice` | no | `crystSi`, `crystSi2025`, `CIS`, `CdTe`, `Unknown` |
| `usehorizon` | no, 1 | with hills |
| `userhorizon` | no | own heights from north, clockwise: `0,10,20,…` |
| `raddatabase` | no | `PVGIS-SARAH3` (Europe, Africa, Asia), `PVGIS-ERA5` (also America). `PVGIS-NSRDB` only in version 5.2 |
| `optimalinclination`, `optimalangles` | no | 1 = find the best |
| `outputformat` | **`json`** | the standard is `csv` |

Out: `outputs.totals.fixed.E_y` = kWh a year (name from the official sample program). `outputs.monthly.fixed[]` with `month`, `E_d`, `E_m` (kWh a day, a month), `H(i)_m` (kWh/m² on the panel) (O).

**Hours: `seriescalc`** with `startyear`, `endyear`, `pvcalculation=1`, `peakpower`, `loss`, `angle`, `aspect`. Large answer: one year at a time, in a job.
**Horizon: `printhorizon`** with `lat`, `lon`.
**Typical year: `tmy`.** Off-grid with battery: `SHScalc` (`batterysize` Wh, `cutoff` %, `consumptionday` Wh).

## Several roof faces
One call for each face; add the months.

## Limits
**30 calls a second** by address. Too many at once: **529** = busy, try again after a while. Save the answer with the offer; the same roof gives the same answer.

## Errors
400 with JSON text that names the field and its range (number (O)) · 405 not `GET` · 429 above 30 a second · 529 busy.
**And: a 302 to a page "temporary unavailability".** Do not follow redirects; treat 302 as "service down". Then use month means of NASA POWER with a clear note "rough estimate", or ask for the number by hand. Never show a guess as PVGIS.

## Test mode, cost
No test mode. Free, also for companies as far as known (the terms page was not read). Name the source: "PVGIS © European Union".

## Documents
- https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en
