# Architecture of the product

Written 1 Jan 2027 by the lead. Every helper follows it. A change goes in here first.
`CLAUDE.md` (root and package) stays the law; this file says what we build on top of it.

## The idea
**One customer, one line.** A person types a fact once. Lead, quote, proposal, project, papers, money, portal and service all read that same fact. Three things make it true, and each is built once:

1. **Event spine.** Each change writes one row in `event` in the same transaction. Log of changes, timelines, notices, automations, task rules, dashboard and AI all read it.
2. **Fact book.** A flat dictionary of everything known about one customer's chain (`customer.name`, `site.gridCompany`, `quote.sizeW`, `job.serials` …). Each value carries its source. Papers, messages, conditions and AI read it. Nobody asks a person for a fact that is in it.
3. **Conditions.** One small language "if this is true" over those facts. Automations, task rules, "show only if" blocks of papers and saved filters use the same one, with the same words on screen.

## Records (shared base)
| Record | Holds | Table |
|---|---|---|
| Person | one login: name, email, phone, password, language, look | `person`, `session`, `password_reset` (admin pool only) |
| Company | market, currency, name, logo, colour, address, tax number, zone | `tenant`, `company_profile` |
| Membership | person + company + role, on or off, owner mark | `membership` |
| Role | name, rights, hidden pages, which ready role it came from | `role` |
| Invitation | link, 7 days, once | `invitation` |
| Event | what happened, to what, by whom, old and new values | `event` (only added to) |
| File | bytes in the object store, kind, subject | `file` |
| Notice | one line for one person, read or not | `notice` |
| Task | to-do and project task in ONE table: title, who, due, subject, stage, waits for, proof, where it came from | `task` |
| Customer | person or organisation; phone, email, language, tax number, consent | `customer` |
| Site | address, place, roof, meter, grid company, load, tariff | `site` |
| Lead | the sales case of a customer and a site: stage, source, campaign, owner, next step | `lead` |
| Quote | sizes, lines, prices, tax, incentive, saving; versions | `quote`, `quote_line` |
| Proposal | what the customer sees and signs; versions | `proposal` |
| Project | the job after the yes; stage, dates, crew | `project` |
| Link | a secret address for a customer: proposal, survey, invoice, portal, status | `share_link` |
| Number series | quote, proposal, project, invoice numbers, by money year | `number_series` |
| Own field | fields that a company adds; values sit in `custom` of customer, site, lead, project | `custom_field` |

Part plans add the rest (stock, money, HR …).

## Back end
- **Who calls.** The session cookie gives the `Actor`: person id, membership id, company id, role, rights, language, market. `actorOf(req)`/`@CurrentActor()` hands it to the handler. Every service method takes the actor first.
- **Access.** `RouteAccess` is `'public' | 'signed-in' | 'member' | Right`. A right is a name of `RIGHTS` in `domain`. "Only own" scopes (leads, tasks) are applied in the repository from the actor.
- **Write.** One service method = one tenant transaction = the change + `recordEvent(tx, actor, {...})`. `recordEvent` writes the `event` row and the outbox row. After the commit the service calls the dispatcher. Nothing else may write to another module's table: a module acts on another by its public service or by listening to an event.
- **Listen.** A module registers `EventListener { types, handle(event) }`. The `businessEvent` workflow runs every listener as its own retried step, in the api process. A listener must be safe to run twice.
- **Clock.** `ClockJob { name, every, run(companyId, now) }` registers the same way; one Temporal schedule walks the companies.
- **Facts.** `FactSource { prefix, load(subject) }` registers the same way.
- **Search, export, AI tools, home tiles.** Same pattern: a small registry, a module adds its entry. So part N never edits the code of part N-1, it registers.
- **Money** is `MinorUnits` in `domain`, `bigint` in the database, a decimal string on the wire. Power is whole watts, energy whole watt-hours or kWh as named, a rate is basis points. A quantity is `numeric(14,3)`.
- **Tables** are armed with the SQL helpers of migration 0004 (`arm_company_table`, `arm_ledger_table`), so a migration stays short.
- **Delete** = `archived_at`, except for things that nobody used yet.
- **Concurrency.** An editable record carries `version`; a write with an old one answers 409 and the screen says who changed it.
- **Outside services** sit behind a port. Absent key = the absent port, which says so. Never a fake.

## Market packs
`MarketPack` keys: `formats`, `tax` (there) + `address`, `identity` (papers that prove who one is), `energy` (grid companies, tariffs, yield, CO2), `incentives`, `process` (project stages and their steps), `papers`, `products` (approved lists), `payments`, `pay` (salary rules), `channels` (lead sources, message rules), `terms` (words that differ by market: DISCOM / Netzbetreiber / utility). IN, DE and US are authored. A screen shows a field only when the pack has it. A fact without an official source is marked `unproven: true` in its source note and listed for the owner.

## Front end
- `apps/web`, Next.js App Router, port 3002. `app/` only routes; `features/<area>/<screen>/` holds the screen. Parts come from `packages/ui`; a missing part is built there.
- Hooks live in `packages/data/src/react/<area>.ts` and hand a screen a `Read<T>` and `Action`s. **After any write every query of the company is read again** (`invalidate company`): so every link shows at once, with no list of keys to forget.
- Words: `packages/i18n/words/en.json` first. The other languages are filled by one helper after each part.
- Routes: signed in `/…`, door `/sign-in`, `/sign-up`, customer pages `/c/<token>` (phone first), crew pages `/crew/…` (phone first).

## Look: what makes it ours
Calm graphite, Arc sizes, Geist titles. Colour only where it has a job.
- **The line.** Each customer page, in every part, opens with the same thin track: Lead, Quote, Proposal, Project, Power on, Service. Done parts are filled, the present one is open, and each part opens its page. It is the one memorable element. Nothing else on the page competes with it.
- **One next step.** Below it stands one sentence with one button: "Call Asha today", "Send the proposal". `domain` decides it. All other acts are in a menu.
- **Show, then ask.** A picture, a bar or a plain sentence before a form. Forms ask only what is missing, in the order a person knows it, and save as they go.
- **Lists** have few columns, and a board view where there are stages. Filters hide behind one button. Empty pages say how to begin, with the one button that does it.
- No cards inside cards, no grey boxes round everything, no row of four equal figures on each page, no icon in front of each label, no all-caps label, no "·" chains.

## Chain of events (who listens to what)
Written by each part in its plan, collected in `links.jsonl`.
