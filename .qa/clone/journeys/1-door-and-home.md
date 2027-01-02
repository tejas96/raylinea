# Journey 1: door and home

Lines: the ones with `"part":1` in `features/platform.jsonl`, `settings.jsonl`, `todo.jsonl`. Claims: the lists S1 to S9 in `shape.md`.

## Pains this part ends
- A new user must fill ten fields before seeing anything. Ours: three fields, then company name and country, then you are in. All else can wait, and the home page says what comes next.
- Invites and passwords get stuck because no mail arrives. Ours: every invite and reset is a link that a person can copy and send by any means; mail is only one more way.
- "Who changed this?" has no answer. Ours: each record shows its own history, and the log shows old and new value side by side.
- To-dos live in a separate corner. Ours: one list "Today" holds to-dos, project tasks and things that wait for me, each with its one button.

## Step A: back end, accounts and companies (helper 1)
1. **Migration 0004**: helpers `arm_company_table(regclass)` and `arm_ledger_table(regclass)` (RLS on and forced, the policy, the grants), then the tables `person`, `session`, `password_reset`, `sign_in_attempt` (admin pool only), `company_profile`, `role`, `membership`, `invitation`, `event`, `file`, `notice`, `task`, `number_series`, `share_link`. `tenant` stays as it is.
2. **domain**: `rights/` (the catalogue of rights with what each needs, in groups; the 8 ready roles with their start rights from `shared.md`; rules: owner has all, owner role only renamed, a right that needs another; pages that a role can hide), `events/` (catalogue of event types: area, subject, label word, whether it is a start for an automation), `tasks/` (sections late, today, tomorrow, later, no date, done; who may do what), `account/` (password rule, email and phone identity).
3. **contracts + api + data repository + hooks** for:
   - `auth`: sign up (name, email or phone, password), sign in, sign out, sign out everywhere, me (person, companies, current membership, rights, hidden pages, pack version), switch company, devices (list, sign one out), forgot (always the same answer; with mail absent the answer says how else), reset by link, change password, act as a teammate and stop.
   - `company`: create (name, market), read and change profile (brand name, legal name, logo, colour, address by the market's form, tax registration checked against the pack, phone, email, zone, device limit, log keeping time 90 to 3650 days), download all data and delete the company (owner; 30 days to change their mind; typed name to confirm).
   - `team`: list, invite (name, role, email or phone; answer holds the link), pending invites, revoke, renew, read an invite by its link, accept (new person or signed-in person), change role, switch off and on, owner or admin makes a reset link, sign a person out everywhere, hand over ownership.
   - `role`: list with number of people, make from another, rename, change rights and hidden pages, reset to start, delete with "move people to".
   - `profile`: name, email, phone, photo, language, look (system, light, dark), menu look, lengths (metric, imperial), notices on or off for each kind, delete own account.
   - `file`: ask for an upload link (kind, name, size, checksum), confirm (read first bytes, real type), read link that runs out. Kinds with their limits in `domain`.
   - `notice`: list, count, read one, read all. `event`: list for a subject, list for the log (search, person, kind, area, dates, pages), export CSV. `task`: list (mine, given, team; section; subject), make, change, move day, done, reopen, delete, comment.
   - `search`: one route over registered sources (here: people, tasks, pages come from the app).
4. **common/**: actor and guard, `recordEvent`, listener registry + `businessEvent` workflow, clock registry + schedule, notice rules (event type → who gets a line), a mail port (SMTP from the environment; absent port when not set), cookies (httpOnly, SameSite=Lax, Secure in production), an Origin check on every write, limits on sign-in tries (by account and by address).
5. Clock jobs: due tasks (one notice, once), old log entries, invites that ran out, companies whose 30 days are over.

## Step B: market packs, conditions, facts (helper 2)
IN, DE, US authored with `formats`, `tax`, `address`, `identity`, `terms`, `channels`, `payments`; German joins the languages. `conditions/` and `facts/` in domain; `FactSource` registry; number series.

## Step C: web app, door, frame (helper 3)
`apps/web`: layout, theme, language, sign-up, sign-in, company, invite, reset, frame (menu, search, new, bell, company switch, account), profile, offline and error pages, new-version notice.

## Step D: home, to-dos, team, roles, company, log (helper 4)
Home with the first steps and then "Today", to-dos, team, roles in plain words, company with a live preview of the letterhead, log, deletion.

## Choices (the lead)
- No one-time codes, no bot slider: the owner's word, and limits on tries do the job.
- The country is asked with the company name; it can be changed until the first paper (quote, invoice) exists.
- Sample data: a button on the first page that fills an **empty** company with a small worked example and takes it all out again with one button. It is built at the end of part 3, when there is something to fill.
- An organisation's data is kept apart by three walls that exist already: guard, repository, row security.

## The general market pack "Another country" (point 10, written before it was built)
1. **The pack** is a fourth authored one, `packages/domain/src/packs/zz/`, market code `ZZ` (ISO 3166 leaves it to its users, and CLDR means "no known country" by it). It is published and versioned by `pack:publish` like the others, and `formats.isGeneral` marks it.
2. **Start values of a country** are in the pack too, in a new key `countries`: for each ISO 3166 country without a pack of its own its currency (ISO 4217, with its decimals), calling code, zones, first day of the week, clock, date form and units, from CLDR, the IANA zones and the ITU numbers. They are only a start for a choice. An older stored pack reads the key as empty.
3. **What the company chose lives with the company**: country and currency on `tenant` (`country_code`, `currency_code`), which stay from the first numbered paper on; tax name, tax rate, date form, units and zone on `company_profile`, which may change any day in the settings, with the version and the log of every other field. Migration 0010.
4. **One function of the domain**, `companyPack(pack, own)`, lays the choices over the pack. The api (`MarketPackService.packFor(company)`) and the browser (`useCompanyPack`) both read through it, so a later part never asks which market it is in. Of the other markets it gives the pack back as it is.
5. **Absent, not zero**: no tax name and no rate when the company gave none (`tax.rates` is empty, `terms.taxName` is not there), no terms of the country, no regions, no withdrawal days, no rule for an invoice's number, no keep times, no rules for adverts.
6. **Switched off by that**: subsidy, fixed papers, checks of tax and licence numbers (any text is taken), the pay code, adverts that go out by themselves, tax split by region.
7. **Still works**: everything that reads the pack by name. Ways to pay (transfer, card, cash), sources of leads and an account form with free text are in it, because none of them is law.
8. **Address** is four free lines, the first one is needed; they print as they are typed.
9. **It says so**: "General rules" where the country is chosen, in the company's details and beside the country in the settings, with what nobody checked. `sources.ts` lists each such fact as `unproven`.
10. **When a country gets its own pack** later, its companies go over by the same change of the market as today, before their first paper; after it by a job of its own, which is not built now.
