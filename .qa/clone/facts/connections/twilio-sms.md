# Twilio: SMS (USA and Germany first)

State: **read in the official document** on 1 Jan 2027. API version in the path: `2010-04-01`. Serves SETTINGS-4-067, INBOX-4-038.

## What it gives us
Send and receive texts, state of each, stop words handled by Twilio.

## How a company gets its key
1. Open an account at `twilio.com`, add a payment method (a trial account sends only to numbers checked before, **Verified Caller IDs**).
2. **Admin** → **Account management** → **API keys & tokens**: copy **Account SID** (starts `AC`) and **Auth Token**, or make an **API key**.
3. Buy a number: USA a Local (10DLC) or toll-free number. Germany: a mobile number, or a name as sender (**Alphanumeric Sender ID**: one way, nobody can answer, so no STOP by text).
4. **USA only, before the first text: A2P 10DLC.** In the Console register the **Brand** (firm with tax number EIN: Low-Volume Standard or Standard), then a **Campaign** (purpose, samples, how people agreed), then put the number in a **Messaging Service** (SID `MG…`). Keep our channel off until the campaign is approved.
5. Paste Account SID, key or token and the Messaging Service SID on our page.

## Sign-in
HTTP Basic: Account SID + Auth Token, or API key SID (`SK…`) + its secret. Body is form-encoded, not JSON.

## Calls

| What | Call |
|---|---|
| Send | `POST https://api.twilio.com/2010-04-01/Accounts/{AccountSid}/Messages.json`; form fields `To` (E.164), `MessagingServiceSid` **or** `From`, `Body`, `StatusCallback` (our address; no underscore in the host name) |
| Answer | JSON: `sid` (`SM…`), `status`, `num_segments`, `error_code`, `error_message`, `date_created` |
| Read one | `GET …/Messages/{Sid}.json` |
| Test key | `GET https://api.twilio.com/2010-04-01/Accounts/{AccountSid}.json` |

States: `accepted`, `scheduled`, `queued`, `sending`, `sent`, `delivered`, `undelivered`, `failed`, `canceled`, `receiving`, `received`, `read` (other channels).

**State call to us**: form POST with `MessageSid`, `MessageStatus`, `ErrorCode` (failed, undelivered), `RawDlrDoneDate` (`YYMMDDhhmm`).
**Incoming text**: form POST with `MessageSid`, `AccountSid`, `From`, `To`, `Body` (to 1,600 signs), `NumMedia`, `MediaUrl0`…, `FromCity`, `FromState`, `FromZip`; `OptOutType` when a stop word was seen and Twilio has answered already: store "no consent", do not answer again.

## Check of calls to us
Header `X-Twilio-Signature`, Base64.
- Signed text: full address as set at Twilio (https, host, path, query) + every form field sorted by name, each **name then value joined with nothing between**.
- HMAC-**SHA1**, key = Auth Token (Twilio's start setting). A **shared key** with HMAC-SHA256 can be set: then a token change does not break us.
- JSON calls: `bodySHA256` in the address = SHA-256 of the raw body; check both.
Take **all** fields received, new ones come without notice. Twilio says: use `validateRequest` of its library. Behind our proxy, build the address from the public one.

## Limits
Length: 160 signs (GSM-7) or 70 (any letter outside it: Hindi, Marathi, some signs) per part; each part costs. Speed per number: too many wait in Twilio's queue. T-Mobile day limit for low-volume brands: under 2,000 parts.

## Errors

| Code | Meaning | We say |
|---|---|---|
| 21610 | person sent STOP | No consent: do not send until START |
| 20003 | sign-in wrong (general knowledge, not read today) | Check the key |
| 21211 | number not valid (general knowledge) | Check the number |
| 30034 | US number not registered (general knowledge) | Finish the registration |

Full list: https://www.twilio.com/docs/api/errors

## STOP
For long codes Twilio itself handles STOP, UNSUBSCRIBE, END, QUIT, STOPALL, REVOKE, OPTOUT, CANCEL. German words (STOPP) need **Advanced Opt-Out** on the Messaging Service.

## Test mode
Separate **test credentials** (same page). No cost, nothing is sent, **no state calls**. `From` must be the magic number `+15005550006`; magic `To` numbers give set errors. Other resources answer 403.

## Cost (list, 1 Jan 2027, per part)
USA out and in $0.0093 on a long code **plus** carrier fee (about $0.0045 and more), registration and monthly campaign fee on top. Germany out $0.112, in $0.0075. $0.001 for a failed one. India: Twilio works only with DLT registration too; take MSG91 there.

## Documents
- https://www.twilio.com/docs/messaging/api/message-resource
- https://www.twilio.com/docs/usage/webhooks/webhooks-security
- https://www.twilio.com/docs/messaging/guides/webhook-request
- https://www.twilio.com/docs/messaging/compliance/a2p-10dlc
- https://www.twilio.com/docs/messaging/tutorials/advanced-opt-out
- https://www.twilio.com/docs/iam/test-credentials
- https://www.twilio.com/en-us/sms/pricing/us and `/de`
