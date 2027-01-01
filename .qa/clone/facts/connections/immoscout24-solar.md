# ImmoScout24: solar leads (Germany)

State: **read in the official document** on 1 Jan 2027, save for the exact sign-in steps (see "Open"). Second German source after Aroundhome. Serves LEAD-4-062.

## What it gives us
Solar leads of a company that has a lead contract with ImmoScout24. Mail is the normal way; API or webhook instead.

## How a company gets it
1. Contract for solar leads with ImmoScout24.
2. We (the software firm) make a developer account at `api.immobilienscout24.de` and get a **system key and secret**.
3. The company presses **Connect** and allows us in its ImmoScout24 account (OAuth 1.0a, three steps).

## Sign-in
OAuth **1.0a**, three-legged. Each call is signed (`Authorization: OAuth …`). Scope `S_READ_ESG_LEAD`. Needs the system key and secret and the company's token and token secret.

## Calls. Host `https://rest.immobilienscout24.de/restapi`, test `https://rest.sandbox-immobilienscout24.de/restapi`

| Call | In | Out |
|---|---|---|
| `GET /api/esg/v2.0/leads/solar` | `from`, `to` (date-time, both needed) | `leadDtoList[]` |
| `GET /api/esg/v2.0/leads/solar/{leadId}` | | `leadDto` |

The public path is the one above ("Publicly available at /restapi/api/esg/v2.0/leads/solar"). The single-lead path is written in the file only as `/api/v2.0/leads/solar/{leadId}`; the public form here follows the same rule and is **to be tested**. Also `heating`, `energyAdvisor`, `roofWindow`, `wallWindow`.

Lead: `id`, `alternativeId`, `type` (`SOLAR`…), `assignedAt`, `ownership` (YES, NO, CO_OWNER…), `purchaseTimeHorizon` (IMMEDIATELY, NEXT_SIX_MONTHS…), `constructionYear`, `placement` (SINGLE_FAMILY_HOME…), `requester` (`salutation`, `firstName`, `lastName`, `email`, `phoneNumber`, `contactAvailabilityText`), `realEstateAddress` (`postalCode`, `city`, `street`, `houseNumber`), `solarLeadData` (`userIntent` RENT/BUY/BOTH/NOT_SURE, `batteryStorage`, `wallBox`, `energyConsumption` (number, unit not stated, surely kWh a year: ask), `householdSize`).
Almost each field can be null. New fields may come.

Webhook: after a subscription we get a POST, then read the lead by GET. At most 3 tries with 5 seconds between them, **delivery not promised**: fetch at least once a day as well. The pages read show only an example webhook, not the one for solar leads.

## Limits, errors
No limit published. 400 and 401 give `errorMessage`; 403 no right; 404 none.

## Test mode
Sandbox host above, with its own account.

## Cost
No API fee named. Leads by contract.

## Open
Path of the subscription for solar leads, request and access token addresses: on the maker's pages "Authentication" and with the partner support. Read them before building.

## Documents
- https://api.immobilienscout24.de/api-docs/esg-leads-delivery/overview/
- https://api.immobilienscout24.de/api-docs/webhook-example/webhook-overview/
- https://api.immobilienscout24.de/api-docs/get-started/introduction/
