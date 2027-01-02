# TradeIndia: leads (India)

State: **only known from other sources.** No open document of the maker was found. Serves LEAD-4-062, third portal: build after IndiaMART and JustDial.

## What is known
- Pull only, as far as known. Other CRMs ask for three values: **User ID, Profile ID, API key** (LeadSquared, Kylas, Pabbly).
- Where a company finds them, according to those firms: sign in at TradeIndia → **My Profile** → **Inquiries and Contacts** → **My Inquiry API**.
- LeadSquared fetches every 15 minutes.
- The address `https://www.tradeindia.com/utils/my_inquiry.html` is on the maker's own host. Opened with no values on 1 Jan 2027 it answered 429 with
  `{"status": "error", "message": "Sorry! Please provide all the required parameters."}`. So it lives, but the names of its parameters were **not** read in any document of the maker.

## Not known
Names of the query parameters, date format and zone, longest time span, fields of the answer, limits, errors, push, cost.

## How a company asks
In the TradeIndia account, page **My Inquiry API**: it is said to show a ready address with the company's values. Ask the company to send us **the page's text and one answer with the personal data blacked out**. Else write to `helpdesk@tradeindia.com` (address seen in the maker's public replies).

## Decision for the builder
Do not build from guesses. Leave it out of the market pack's list until one real page is here. The mapping layer of IndiaMART pull can then be used again.

## Sources (none is TradeIndia)
- https://help.leadsquared.com/integrate-tradeindia-with-leadsquared/
- https://docs.neodove.com/admin-portal/integrations/trade-india-integration
