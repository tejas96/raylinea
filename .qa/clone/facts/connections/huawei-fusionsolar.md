# Huawei FusionSolar (SmartPVMS northbound interface)

State: **read in an older document of the maker, from a copy** ("SmartPVMS V500R007C00 NBI Reference", 27 July 2021, found inside the open package `huawei_client`) on 1 Jan 2027. The current one (25.2.0) is public, but Huawei's site answered **403** to us; not gone round. A person should open it in a browser and check the points marked **(check)**.

## What it gives us
Plants, live values, day, month and year energy, devices, alarms with advice.

## How a company gets its key
1. Log in to FusionSolar as the **installer's administrator**.
2. **System** → **Company Management** → **Northbound Management** (menu from the help page of another monitoring maker).
3. Make an API user for the plants; note user name and password.
4. At our side: address (the host in the browser after login, e.g. `https://eu5.fusionsolar.huawei.com`), user name, password.
An owner's login cannot do this. Older way: mail to `eu_inverter_support@huawei.com`. Make **a user only for us**: limits count by user.

## Sign-in
`POST /thirdData/login` `{"userName":…, "systemCode": password}` → the answer **header** holds `XSRF-TOKEN`. Send header `XSRF-TOKEN` on each call. It lives **30 minutes**. Login only **once a minute**, better each 30 minutes. `POST /thirdData/logout` ends it.
Newer versions also offer OAuth **(check)**.

## Calls (all `POST`, JSON)

| What | Path | In | Out | Limit a user |
|---|---|---|---|---|
| Plants | `/thirdData/getStationList` | `{}` | `data[]` `stationCode`, `stationName`, `stationAddr`, `capacity` (**MW**), `stationLinkman`, `linkmanPho` | 1 a minute, best 1 an hour |
| Live | `/thirdData/getStationRealKpi` | `stationCodes` (comma, **100** at most) | `stationCode`, `dataItemMap`: `day_power`, `month_power`, `total_power` (all **kWh**, in spite of the name), `real_health_state` **1 no contact, 2 fault, 3 healthy** | 10 a minute, new each 5 minutes |
| Days of a month | `/thirdData/getKpiStationDay` | `stationCodes`, `collectTime` (ms; any time in the month) | `inverter_power`, `ongrid_power`, `use_power` (kWh), `perpower_ratio` (h), `installed_capacity` (kW), `radiation_intensity` | 1 a minute, new each hour |
| Months, years | `/thirdData/getKpiStationMonth`, `/thirdData/getKpiStationYear` | the same | the same | 1 a minute |
| Devices | `/thirdData/getDevList` | `stationCodes` | `id`, `devName`, `esnCode` (serial), `devTypeId` (1 string inverter, 38 home inverter, 39 battery, 62 dongle …), `invType` | 10 a minute |
| Device live | `/thirdData/getDevRealKpi` | `devIds`, `devTypeId` (100 of one kind) | `dataItemMap` by kind | 10 a minute |
| **Alarms** | `/thirdData/getAlarmList` | `stationCodes`, `beginTime`, `endTime` (ms), `language` (`en_UK`, `de_DE`, …), if wanted `status`, `levels` | `alarmName`, `alarmCause`, `repairSuggestion`, `lev`, `status`, `raiseTime` (ms), `esnCode`, `devName`, `alarmId` | 1 a minute, new each 5 minutes |

- Alarm `lev`: 1 critical, 2 major, 3 minor, 4 warning. `status`: 1 active, 2 seen, 3 in work, 4 handled, 5 cleared by user, 6 cleared by the device.
- Day borders follow the **plant's own time zone**; all times are milliseconds.
- There is **no power now** in `getStationRealKpi`: it comes from `getDevRealKpi`.

**What is newer (check):** users report that `getStationList` is being replaced by `/thirdData/stations` with `pageNo`, and plant codes now look like `NE=…`. Limits in new versions depend on the number of plants. Do not build the plant list before this is read.

## Limits
See the table. Too often = `failCode` **407**: wait, never repeat at once. Plan: live each 15 minutes with 100 plants in one call, days once a night, alarms each 15 minutes.

## Errors
`{success, failCode, message, params, data}`; 0 = fine.
**305** not logged in, log in again · **401** no right to this call · **407** too often · 20001 user unknown · 20002 user blocked · 20003 user has ended · 20004 their server · 20007 no such plant · 20010 plant list empty · 20012 time missing · 20014, 20015 more than 100 plants · 20016, 20017 more than 100 devices. Full list: chapter 7 of the document.

## Test mode, cost
None named. No price named.

## Documents
- https://support.huawei.com/enterprise/en/doc/EDOC1100492747 (official, 25.2.0; open by hand)
- Copy of the 2021 document: https://docs.rs/crate/huawei_client/latest/source/docs/
- https://help-center.meteocontrol.com/en/vcom-cloud/latest/huawei-fusionsolar-api-1 (not by Huawei)
