# Journey 2: sell

Lines: `node .qa/clone/tools/lines.mjs --part 2 --module <module>`. Pains: section 2 of `pains.md`, and 1.2, 1.5, 7.7, 7.8.

One sentence: **a person types a name and a phone number, and a minute later the customer has a price; a day later a signed proposal.**

## Pains this part ends
- Leads get no answer (2.2): no lead without an owner and a next date. A clock on each new lead; days of silence on each card.
- The offer takes weeks (2.7): a price range in the first call, from the bill alone. The full quote says what is still missing.
- Old rules in offers (2.1): each quote keeps the version of every rule that it used. State money is its own line, "only if approved", never taken off the price.
- False promises, hidden fees (2.4, 2.5): a page "What we assume", and cash price beside financed price with the fee line.
- Names differ (3.5): the check is at the lead, long before the first paper.
- Nobody knows which source pays (7.8): source and campaign stay with the customer to the end.
- Signed customers cancel (2.3): the time to withdraw, finance and deposit are seen in one line after the yes.

## Steps, one helper each: back end and screens together
**2.1 Customers and leads** (`lead`, without capture 059–065; `settings` 027, 039–043, 046, 049, 060, 061; `platform` 046; `inbox` 035, 036, 041–043)
Customer, site, connection (meter; several for one site), lead, note, call, follow-up (= a `task` with the kind `follow_up`), own fields, boards and stages, territories, consent for each channel and purpose. Screens: leads (board, list, map), new lead, customer page with "the line" and one next step, import, merge, settings of stages, fields and areas.
**2.2 Catalogue and tariffs** (`catalog`; `settings` 044, 045; `partner` none)
Items of seven kinds with typed facts, ready library, import, prices with history, approved lists, tariffs (own and from the pack), loan offers, rounding and quote life.
**2.3 Quote** (`quote`; `approval`; `settings` 026, 029, 048, 050, 053)
Energy and money rules in `domain/energy` and `domain/quote`, pure and shown with their steps. Quick quote in one screen with a live result; the full quote as a page of short sections; options; versions; discount approval; the studio's placeholder.
**2.4 Proposal: the paper** (`proposal` 051–173; `settings` 051)
One page model (`packages/papers`): sections as data, drawn once for web, PDF and preview. Company template, looks, letterheads, one proposal's own changes, 4 languages, A4 and Letter.
**2.5 Proposal: to the customer and back** (`proposal` 001–050; `approval` 012–014; `platform` 039, 042; `ai` 028 without the key)
Customer link `/c/<token>`, options, questions, sign, versions, follow, decline, send, the events that start everything after the yes.
**2.6 Messages and connections** (`inbox` of part 2; `settings` 062–068; `lead` 059–065; `integration` of capture)
The one frame for connections (choose, key or sign-in, test, green, last sync, repair), the channels (WhatsApp, mail, SMS) behind one port with "send it from my own app" as the way without a key, ready messages with fill-ins, consent and hours, the way in for leads (website form, webhook, portals, lead ads).
**2.7 Partners** (`partner` of part 2)
Partner records, terms, their own small app in the same frame, customer papers, blocked states.
**2.8 Automations** (`automation`; `todo` of part 2 if any)
The drawing board, recipes, plain sentence, dry run, runs with reasons, history for each customer. The same builder is used in part 3 for task rules.
**2.9 AI** (`ai`; `platform` 064)
One gateway with cost log and company switch, tools registry with rights, assistant panel, bill reading, texts. Without a key it says "Not connected".
**2.10 Home and figures of sales** (`platform` 023–031, 040, 044)
Home tiles registry, sales figures with "what is missing", filters.

Order: 2.1 → 2.2 → 2.3 → 2.4 → 2.5 → 2.6 → 2.8 → 2.7 → 2.9 → 2.10. After 2.3, 2.5 and at the end: a check by a new helper.

## Rules that hold all steps together
- **The customer page** is the home of everything about a person: `/customers/<id>`. Tabs are few: Overview, Timeline, Papers. Quote, proposal and project open from "the line". A lead is the sales state of this page, not another page.
- **Next step** (`domain/next-step`): given the facts of the chain, one sentence and one act. Order: late follow-up, missing contact, no bill or use, no visit date, no quote, quote waits for a yes, not sent, opened and no answer, runs out soon, accepted → book the survey.
- **Money of a quote**: cost, price, discount, tax and incentive are separate numbers. Tax on the whole price by the rule of the market and its date. The incentive is below the total and named with its condition.
- **Energy**: bill → units through the real tariff steps → size (least of need, roof, allowed load) → output by month (yield table of the pack by place, tilt, side, shade) → month-by-month bill with export rule → saving → payback, return. Every result carries its steps, so a person (and the AI) can ask "why?".
- **A sent quote or proposal never changes.** A change makes the next version; the link stays the same.
- **The studio**: one card "Roof design" in the quote: what it will bring (size, output by month, losses, parts, picture), typed by hand now. The plug is `DesignResult` in `contracts`, shaped as section 5 of `outside/studio-app-plan.md`. No dead button: the card says plainly that drawing the roof comes with the design app, and offers the fields by hand.
- **Nothing is sent without a person or a flow that a person switched on.** Every message goes through one `send` service: consent, hours, once a day, log on the timeline.

## Chain of events of this part
`lead.created` → owner's notice, clock, automations · `lead.stage_changed` → board, home · `quote.shared` → lead stage "proposal sent" · `proposal.opened` → notice (first time, and after quiet days) · `proposal.accepted` → lead won; part 3 listens and makes the project, part 4 the payment plan · `proposal.declined` → to-do for the owner · `approval.decided` → banner gone, sharing free · `message.received` → lead's timeline, flow stops, notice.
