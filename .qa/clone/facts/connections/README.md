# Connections: what each maker's document says

Read on 1 Jan 2027. One file for each connection. A builder needs the file, a test key and nothing else, where the state is **official**.

**State:** `official` = read in the maker's own document · `copy` = the maker's document, read from a public copy · `part` = way in is official, calls are not · `other` = only known from other sources · `closed` = no open document; the file says how to ask.

**Keys:** each company's own keys go into the **encrypted store**, never into the environment. The names below are for the owner's **test keys** and for **apps of ours** that serve all companies (marked ★).

## Leads

| File | State | Sign-in | Cost | Name in the environment |
|---|---|---|---|---|
| [indiamart](indiamart.md) | official | key in the address; push has none | paid add-on, price not open | `INDIAMART_PULL_KEY` |
| [justdial](justdial.md) | other | none known | paid plan | none |
| [tradeindia](tradeindia.md) | other | key in the address | not known | `TRADEINDIA_USER_ID`, `TRADEINDIA_PROFILE_ID`, `TRADEINDIA_KEY` |
| [meta-lead-ads](meta-lead-ads.md) | official | OAuth; webhook HMAC-SHA256 | free; App Review | ★ `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN` |
| [google-ads-lead-form](google-ads-lead-form.md) | official | our own key in the body, one a form | free | `GOOGLE_ADS_LEAD_KEY` |
| [aroundhome](aroundhome.md) (Germany) | official | two headers | leads by contract | `AROUNDHOME_CLIENT_ID`, `AROUNDHOME_CLIENT_SECRET` |
| [immoscout24-solar](immoscout24-solar.md) (Germany) | official, sign-in steps open | OAuth 1.0a | leads by contract | `IMMOSCOUT24_KEY`, `IMMOSCOUT24_SECRET` |
| [thumbtack](thumbtack.md) (USA) | official | word we choose | pro pays a lead | `THUMBTACK_WEBHOOK_SECRET` |

## Messages

| File | State | Sign-in | Cost | Name |
|---|---|---|---|---|
| [whatsapp-cloud](whatsapp-cloud.md) | official | Bearer; webhook HMAC-SHA256 | by message | ★ Meta names above; `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID` |
| [twilio-sms](twilio-sms.md) | official | Basic; webhook signature | by message | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_MESSAGING_SERVICE_SID` |
| [msg91-sms](msg91-sms.md) (India) | official | header `authkey` | ₹0.16 to 0.25 | `MSG91_AUTHKEY` |
| [mail-resend-smtp](mail-resend-smtp.md) | official (SMTP: standard) | Bearer; webhook Svix | 3,000 a month free | `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` |

## Payments

| File | State | Sign-in | Cost | Name |
|---|---|---|---|---|
| [razorpay](razorpay.md) | official, price in India: other | Basic; webhook HMAC | by payment | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| [razorpayx-payouts](razorpayx-payouts.md) | official | Basic + fixed IP of ours | by payout | `RAZORPAYX_KEY_ID`, `RAZORPAYX_KEY_SECRET`, `RAZORPAYX_WEBHOOK_SECRET` |
| [stripe](stripe.md) | official | Bearer; webhook signature | by payment | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |

## Inverter clouds

| File | State | Sign-in | Cost | Name |
|---|---|---|---|---|
| [soliscloud](soliscloud.md) | official | each call signed, HMAC-SHA1 | none named | `SOLISCLOUD_API_ID`, `SOLISCLOUD_API_SECRET` |
| [foxess](foxess.md) | official | MD5 signature, or OAuth | none named | `FOXESS_API_KEY` |
| [solarman](solarman.md) | official | token 60 days | paid stock for installers | `SOLARMAN_APP_ID`, `SOLARMAN_APP_SECRET` |
| [deye-cloud](deye-cloud.md) | official | token | free now, quota announced | `DEYE_APP_ID`, `DEYE_APP_SECRET` |
| [victron-vrm](victron-vrm.md) | official | token in a header | none named | `VICTRON_VRM_TOKEN` |
| [fronius-solarweb](fronius-solarweb.md) | official | two headers | contract, by data point | `FRONIUS_ACCESS_KEY_ID`, `FRONIUS_ACCESS_KEY_VALUE` |
| [enphase](enphase.md) | official | OAuth + API key | 1,000 a month free, then $249 | ★ `ENPHASE_API_KEY`, `ENPHASE_CLIENT_ID`, `ENPHASE_CLIENT_SECRET` |
| [sma](sma.md) | official; **fields of the answers not read** | OAuth, owner's yes by mail | from 12 € a plant a year | ★ `SMA_CLIENT_ID`, `SMA_CLIENT_SECRET` |
| [growatt](growatt.md) | official but of 2016 | header `token` | none named | `GROWATT_TOKEN` |
| [huawei-fusionsolar](huawei-fusionsolar.md) | copy, of 2021 | token 30 minutes | none named | `HUAWEI_FUSIONSOLAR_USER`, `HUAWEI_FUSIONSOLAR_PASSWORD` |
| [apsystems](apsystems.md) | copy, of 2024 | each call signed, HMAC-SHA256 | 1,000 a month free | `APSYSTEMS_APP_ID`, `APSYSTEMS_APP_SECRET` |
| [sungrow-isolarcloud](sungrow-isolarcloud.md) | part | OAuth 2 + access key | basic calls free | ★ `SUNGROW_APP_KEY`, `SUNGROW_SECRET_KEY`, `SUNGROW_APPLICATION_ID` |
| [solaredge](solaredge.md) | part, **calls not known** | key in a header | 2,000 credits a month free | `SOLAREDGE_API_KEY` |
| [solax](solax.md) | other | token | not known | `SOLAX_TOKEN_ID` |
| [goodwe-sems](goodwe-sems.md) | closed (overview official) | not known | not known | none yet |
| [solplanet](solplanet.md) | closed | AppKey, secret, plant key | not known | none yet |
| [hoymiles](hoymiles.md) | closed | not known | not known | none yet |
| [polycab](polycab.md) | closed | not known | not known | none yet |

## Weather and sun

| File | State | Sign-in | Cost | Name |
|---|---|---|---|---|
| [nasa-power](nasa-power.md) | official, tried | none | free | none |
| [pvgis](pvgis.md) | official; service down until 4 Jan | none | free | none |
| [pvwatts](pvwatts.md) (USA) | official | **free key needed** | free | ★ `NREL_API_KEY` |
| [open-meteo](open-meteo.md) | official | none, or key when paid | **free only for non-commercial use** | ★ `OPEN_METEO_API_KEY` |

## Bookkeeping files and attendance

| File | State | Cost |
|---|---|---|
| [datev-extf](datev-extf.md) (Germany) | official, all 125 fields | free |
| [tally-xml](tally-xml.md) (India) | official; GST fields not read | free |
| [quickbooks-csv](quickbooks-csv.md) | official | free |
| [xero-csv](xero-csv.md) | other: template only after login | free |
| [attendance-machines](attendance-machines.md) | closed | |

## What contradicts or sharpens our lines
1. **INBOX-4-007 is out of date:** since 1 Oct 2026 only 1,000 WhatsApp service messages a month for each number are free. Customers with a user name may have **no phone number**: key chats by the business-scoped user id.
2. **Open-Meteo:** our product is commercial, so the free address is not allowed. Use NASA POWER and PVGIS, or buy the plan (owner).
3. **PVWatts needs a key**, and the address is now `developer.nlr.gov`.
4. **NASA POWER is 3 to 5 days late** and writes `-999` for "no value": no check of yesterday with it (MONITORING-4-054).
5. **SolarEdge:** the old API was to end in Nov 2026 (two other sources). The new one gives 2,000 credits a month free: about 66 calls a day for the whole company (MONITORING-4-009).
6. **APsystems:** 1,000 calls a month for the whole account (MONITORING-4-017 is right).
7. **Azimuth:** PVWatts counts from north, PVGIS and Open-Meteo from south. One function must turn them.
8. **IndiaMART push has no secret:** our address must be long, random and replaceable. The pull key dies after 7 days without a call.
9. **RazorpayX** needs fixed outgoing addresses of our servers. **Stripe** in India only by invitation.
10. **DATEV:** write field 21 always; if it is empty, the batch is fixed and the adviser cannot correct it.

## What the owner must do (accounts, money, mail)
Meta app and App Review · Sungrow app · SMA contact form and contract · Enphase app · SolarEdge developer account · SolaX login to read the document · Hoymiles, GoodWe, Solplanet, Polycab: ask for the document · Xero template from a login · NLR key · Open-Meteo plan, yes or no.

## Best order for the inverter adapters
SolisCloud, Deye, SOLARMAN, Fox ESS, Victron (complete documents, a company can start alone) → Growatt, Huawei (test with one real account) → Enphase, Fronius, SMA (contract or plan) → Sungrow, SolarEdge, APsystems → the closed ones when a document comes.
