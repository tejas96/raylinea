# MSG91: SMS in India (with DLT)

State: **read in the official document** on 1 Jan 2027 (API v5; overview page of 11 Dec 2026). Serves SETTINGS-4-067 for India.

## What it gives us
Texts to Indian numbers from approved templates, with delivery reports.

## How a company gets it
First the law (DLT, needed for every business text in India):
1. Sign up as an **entity** on one operator portal: Airtel, Vi (vilpower.in), BSNL, SmartPing (smartping.live) or Tata. Hand in the papers, get the **Entity ID (PE ID)**.
2. There register the **Header** (sender name, like `RAYLIN`).
3. There get each text approved as a **template** → **DLT Template ID**. Places for values are marked in the template.
Then MSG91:
4. Account at `msg91.com`. Add the header under Sender ID and **map the Entity ID**.
5. **SMS** → templates: add the same text with its DLT Template ID → MSG91's own `template_id`.
6. Make an **Authkey** in the panel, copy it to our page.
7. **SMS** → **Webhook (New)** → **Create Webhook**: our address, event **On Report Received**, all fields.

## Sign-in
Header `authkey: <key>` on each call. No token.

## Calls. Host `https://control.msg91.com`

| What | Call |
|---|---|
| Send | `POST /api/v5/flow`, JSON: `template_id`, `recipients: [{mobiles:"919XXXXXXXXX", VAR1:"…", VAR2:"…"}]`, `short_url` ("1"/"0"), `short_url_expiry` (s), `realTimeResponse` ("1"), `schtime` ("2025-01-31 14:30:00", zone not stated) |
| Answer | `{"message":"5e1e93cad6fc054d8e759a5b","type":"success"}`: `message` is the **request id** |
| Add template | `POST /api/v5/sms/addTemplate`, multipart: `template`, `sender_id`, `template_name`, `dlt_template_id`, `smsType` (`NORMAL`, `UNICODE`) → `data.template_id` |
| List templates | `/api/v5/flows` (see `sms/list-sms-templates.openapi.yml`) |
| Report by hand | `POST /api/v5/report/logs/p/sms?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`, last 3 days only, filter `requestId` |

`mobiles` with country code and **no plus sign**. Names of the values (VAR1…) are those in the MSG91 template. Put our own id in `CRQID` per receiver: it comes back in the report.

## Delivery report (to us, JSON, one call per number)
We choose the fields. Take: `requestId`, `CRQID`, `telNum`, `status`, `requestedAt`, `deliveryTime` ("2025-07-09 11:29:46", zone not stated: surely India time, check with the first one), `credit`, `senderId`, `DLT_TE_ID`, `eventName`, `failureReason`.

| `status` | Meaning |
|---|---|
| 0 | sent |
| 1 | delivered |
| 2 | failed |
| 9 | person is on the no-advert list |
| 16, 25 | rejected |
| 17 | blocked number |
| 20 | country blocked |

Some fields are JSON text inside JSON. **No signature is described**: the address needs a long random part, and a report only changes a message whose `requestId` we know.

## Limits
Panel: limit per second, 429. "API integrations remain unaffected, unless specified otherwise". Report: 3 days, 1,000 numbers each.

## Errors
Without a key: 401 `{"status":"fail","hasError":true,"errors":"Unauthorized","code":"401"}`. Some errors come as **200 with `type:"error"` or `error`**: read the body, not only the code. Typical reason in a report: "Template Id not found on DLT". An open list of all codes was not found.

## Test mode
None described. Test = one text to the owner's own number (it costs).

## Cost
₹0.25 a text at the smallest pack down to ₹0.16 at large ones on the price page (1 Jan 2027; tax not stated there). DLT registration costs extra at the operator.

## Not in the document
Zone of the times, full error list, signature of reports, sandbox.

## Documents
- https://docs.msg91.com/sms/send-sms (`.openapi.yml` beside it), `sms-logs`, `add-flow`
- https://msg91.com/help/webhook-new/how-to-receive-sms-delivery-reports-via-webhook-new
- https://msg91.com/help/dlt-registration-in-india and `/step-by-step-guide-to-implement-dlt-in-sms`
- https://msg91.com/in/pricing/sms
