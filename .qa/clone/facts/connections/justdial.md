# JustDial: leads (India)

State: **only known from other sources.** JustDial has no open document. Its site refused our reader (403) on 1 Jan 2027 and we did not go round that. Serves LEAD-4-062.

## What is known, and from whom

| Point | Source |
|---|---|
| JustDial calls an address of ours for each new lead | LeadSquared, Brixi |
| The company cannot set it itself. It sends our address to its **JustDial account manager**, who switches it on | LeadSquared ("contact your Justdial account manager"), Brixi |
| The call is a **GET** | LeadSquared ("Configure the API in Justdial using the GET method") |
| Brixi's page speaks of "posting to the webhook" | so the method is not sure: accept GET **and** POST |
| Fields named by a search summary of one seller's page: `leadid`, `name`, `mobile`, `category`, `area`, `city`, `dncmobile` | weak: we did not read them in a JustDial paper |

## Not known
Full field list, time format and zone, field for a second phone or mail, the answer JustDial wants (code and text), if it tries again, its addresses, any secret or signature, a pull API, cost.

## How to build it safely
1. Address with a long random identifier per company, replaceable: most likely the only secret.
2. Accept GET query, form POST and JSON POST. Keep the raw record (it is personal data: same life span as the lead).
3. Map names without regard to upper or lower case. **Show fields we do not know on the connection card** so that the mapping can be set from the first real lead, as LeadSquared lets its users do.
4. Duplicates by `leadid` when there, else mobile + day.
5. Answer 200 with a short text. Which text JustDial expects is not known.
6. Connection says "not tested" until the first real lead is there.

## How a company asks
1. Copy the address from our page.
2. Send it to the JustDial account manager (name is in the JustDial business account) with the words: "Please send my leads to this address, and send one test lead. Please also send me the list of the fields."
3. When the test lead is here, check the fields on our page.

## Limits, errors, test mode, cost
None published. Test = ask the account manager for a test lead. A paid JustDial plan is needed according to sellers of CRMs.

## Sources (none is JustDial)
- https://help.leadsquared.com/integrate-justdial-with-leadsquared/ (updated 23 Dec 2026)
- https://brixi-docs.pages.dev/integrations/lead-providers/justdial
