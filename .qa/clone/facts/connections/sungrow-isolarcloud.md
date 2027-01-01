# Sungrow iSolarCloud

State: how to get access: **read in the official document** (developer portal) on 1 Jan 2027. The portal shows the list of calls **only after a login**: sign-in and calls below are **only known from other sources**, mainly the open Python package `pysolarcloud` 0.5.0, which runs against the real service.

## What it gives us
Plants, live values, history, devices with their fault state. The portal also names MQTT live data, control and forecast.

## How a company gets its key (steps 1 to 3 official)
1. Open `https://developer-api.isolarcloud.com` → register. Sungrow **checks** the account.
2. **Applications** → create an app: what it is, which calls. Say **Yes** to "authorize with OAuth2.0", enter our redirect address. Sungrow checks again (users: some days).
3. After the yes an **AppKey** is made. It opens the "basic free APIs".
4. Copy **Appkey**, **Secret Key**, **Application Id** (in the Authorize URL).

**One app of ours can serve all companies:** each company only clicks "allow" and chooses its plants. So the owner of the product registers it, not each company.

## Sign-in (from the package)

| Region | API host | Page where the customer allows | cloudId |
|---|---|---|---|
| **India** | `https://gateway.isolarcloud.in` | `web3.isolarcloud.in` | 9 |
| Europe | `https://gateway.isolarcloud.eu` | `web3.isolarcloud.eu` | 3 |
| International | `https://gateway.isolarcloud.com.hk` | `web3.isolarcloud.com.hk` | 2 |
| Australia | `https://augateway.isolarcloud.com` | `auweb3.isolarcloud.com` | 7 |
| China | `https://gateway.isolarcloud.com` | `web3.isolarcloud.com` | 1 |

Which host serves the USA is not known.

1. Send the customer to `https://{page}?state={state}#/authorized-app?cloudId={id}&applicationId={Application Id}&redirectUrl={our address}`. **Trap:** `state` must stand before the `#`, else it does not come back.
2. We get `code`. `POST /openapi/apiManage/token` with `{appkey, code, grant_type:"authorization_code", redirect_uri}` → `access_token`, `refresh_token`, `expires_in`.
3. Renew: `POST /openapi/apiManage/refreshToken` `{appkey, refresh_token}`; store the new pair.
4. Each call: headers `x-access-key: {Secret Key}` and `Authorization: Bearer {access_token}`; body always holds `appkey` and `lang` (`_en_US`, `_de_DE`, …).

## Calls (from the package, all `POST`, JSON)

| What | Path | In | Out (in `result_data`) |
|---|---|---|---|
| Plants | `/openapi/platform/queryPowerStationList` | `page`, `size` (100) | plants with `ps_id`, `ps_name`, … |
| One or more plants | `/openapi/platform/getPowerStationDetail` | `ps_ids` | details |
| Devices | `/openapi/platform/getDeviceListByPsId` | `ps_id`, `page`, `size` | devices with `dev_fault_status`: **1 fault, 2 alarm, 4 normal** |
| Live | `/openapi/platform/getPowerStationRealTimeData` | `ps_id_list`, `point_id_list`, `is_get_point_dict: "1"` | `device_point_list[]` with `p{point}`; `point_dict[]` `point_id`, `point_name`, `point_unit` |
| History | `/openapi/platform/getPowerStationPointMinuteDataList` | `ps_id_list`, `points` (`p83033,…`), `start_time_stamp`, `end_time_stamp`, `minute_interval`, `is_get_point_dict` | by plant, with `time_stamp` |

Points: `83033` power (W) · `83022` yield today (Wh) · `83024` yield total (Wh) · `83072` fed in today · `83102` bought today · `83118` used today (Wh) · `83129` battery %.
Always read `point_unit`. Data is new every 5 minutes.
The answer can be in Chinese although English was asked: show our own words, keyed by point number.

## What is not known
Limits, error numbers, a call for the list of fault messages, time zone of `time_stamp`, life of the refresh token.

## Limits, cost
"Basic free APIs" are free. More **API packages are sold** (the portal has a refund policy for them). Figures only after login.

## Test mode
None known.

## What to do now
Owner registers the app. When the yes comes, compare each line above with the portal's own pages, then build.

## Documents
- https://developer-api.isolarcloud.com/#/home · https://developer-api.isolarcloud.com/#/doc (login) · Help: `service@sungrowpower.com`
- Not by Sungrow: https://github.com/bugjam/pysolarcloud · https://jsanchezdelvillar.github.io/Sungrow-API/
