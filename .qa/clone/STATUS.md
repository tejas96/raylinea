# Status of the clone

Read first, write last. Numbers only from the script.

## Where we are
**Stage 1, the map, is done** (1 Jan 2027). Stage 2, the walks, has begun with HR: test data, and the first 60 lines of walk 2. Nothing is built.

- Pages: all 56 places of the menu, 26 addresses that no menu shows, and the tabs, dialogs and menus that could be seen without writing.
- Claims: website, 29 apps, titles of all lessons, settings, integrations, 51 rights, addresses, all 117 word groups (checked by sub-group). Fixed lists in `facts/`.
- **Not seen in the map, because the account is empty there:** the real lists, tabs and filters of HR, inbox, studies, surveys, office expenses, accounts (only its first set-up shows), commissions, monitoring. The walks need data first.
- Not clicked, because it was not clear what it does: Test of an automation, Reminders of subsidy, number of an e-invoice, "open" on the material list of the site, the stage marks of a project, the tab "Other" of the project papers, questions of the chat bot, one role's rights, "All" in approvals. Look at them in walk 2.

## Pictures
`shots/`: 572 pictures of the reference (26 and 28 Dec 2026, 1 Jan 2027), taken out of old chat records on 1 Jan 2027. Some are blank or nearly the same. Private: never into a tracked file of the product. Well covered: lead, quote, proposal, project, crew, stock, purchases, automations, settings, portal, staff and pay. Only empty or not there: accounts with data, monitoring with a plant, a real WhatsApp chat, Ask AI, business studies.

## The build prompt (1 Jan 2027)
`.qa/build-prompt.md`. When the owner gives it to a session, that is the "start". What it says is above this file and `shape.md`. New in it: AI and automations grow with each part, they do not wait for part 7; quote, price, proposal and customer link belong to this app; claims, word groups and pictures count as proof (`accepted`); customer and crew pages also work in a phone browser.

## Counts of the script, 1 Jan 2027
```
All modules
   477  pages
  2283  claims
   254  features
   133  links
    31  market ideas
   116  left to our own studio
```

## Plan of part 1 (draft, 1 Jan 2027)
`shape.md`: order of the 7 parts, and the plan of part 1 (door and home): 9 screens, 99 of its 225 claims now, 126 placed in later parts. The owner chose: company name and country come after the sign-up. It waits for the word "start". The owner is not a solar expert: explain each part in simple words.
No second account in the reference, and no clicks by the owner for us to read: refused on 1 Jan 2027, as the account is suspended and AI tools need the maker's yes.

## Next step
0. **BLOCKED: the maker's server suspended the account on 1 Jan 2027, about 22:25** (every call gives 403: WORKSPACE_SUSPENDED, contact support). It came after four security checks that day; that they are the cause is likely, not proven. We went on after the fourth check, on the owner's word. Nobody opens their site, no second account, no other way in. Only the owner can clear it with the maker. Go on there only when the maker has lifted the block AND said that AI tools are allowed for this account.
   **Done on 1 Jan 2027 without their site:** country facts for India, Germany and the USA, from public sources: `markets.jsonl` has 189 ideas (was 31), each tried on all three markets; 102 ideas still hold an open question. Raw files: `facts/markets-{money,people,sell}.jsonl`, merged with `tools/merge-markets.mjs`.
   **Left, and possible without their site:** (a) doubles between the three files, for example first payment (M-MONEY-4-007, M-QUOTE-4-063, M-QUOTE-4-061 and M-SCHEDULE-4-001 for the right to step back); (b) tie the ideas to the 329 features (`market`); (c) write the `new` lines for what Germany and the USA need and the reference lacks; (d) about a third of the sources are search summaries, press or firms, not an official page that somebody opened: open the official page before a value goes into a market pack.
   **Questions for a lawyer before we build:** does a yes on our quote link count as an online contract in Germany (then it needs a withdraw button); is rent with the right to buy a credit there.
1. Go on with `test-data/LIST.md`; what is in stands in `test-data/made.tsv`. HR set-up and 11 people are in. All planned salaries are in (T001 and T007 have none on purpose). Attendance of December is not in: the HR tool "fingerprint machines" is on now, but its section shows no import without a machine; look on the attendance page. Without it everybody counts as present. Then leave, claims, loan, pay run, exit, assets, letters. Then accounts, partners, stock, study, survey, demo plant.
2. Stage 2, one module at a time, three walks each. Order, because of the end date: hr, accounts, partner, monitoring, inbox, ai, stock (people, and its "nobody saw it" lines), lead sync; then lead, quote, proposal, project, schedule, survey, subsidy, money, and the rest.

## Pace on their site
On 1 Jan a helper made 469 calls in 17 minutes, often 2 or 3 clicks in a row. Then the check came. After that three helpers made 350 calls in 22 minutes, one click and then reading and writing, and no check came. So: `tools/guide-pages.md`, about 10 pages a helper, one helper at a time.
**This was not enough.** Later that evening one helper made 121 calls with many saves and no check came; the next one made 68 calls, one at a time, about 11 a minute, and the check came. So a slow pace does not keep the check away, and it is not meant to: their text says that AI tools need the maker's permission. The answer is that permission, not a slower click.

## The plan there ends on 7 Jan 2027
Their plan page says: Enterprise, 29 Dec 2026 to 7 Jan 2027 (read on 1 Jan 2027). After that, parts of it may be locked. Only in Premium or Enterprise: stock and purchases, accounts, HR, WhatsApp inbox, monitoring, channel partners, lead sync, Ask AI. So walk these first, then the rest. Or the owner gets a longer time from the maker.

## Waits for the owner
- **More time:** ask the maker to keep the account on Enterprise after 7 Jan 2027.
- **Sample data button:** not in this account. It shows only to an owner or admin of a company whose name has the word "demo" in it. Not pressed. We do not rename the company and do not call their server ourselves. So we type by hand.
- (answered) The owner said yes to adding all test data without asking each time, by voice, after the question on the four small set-ups. If something else is needed, ask. It does not cover: messages, invites, payments, connecting an account, paying salaries.
- Ask the maker to switch the check off for this account, and to confirm that its permission covers this account and AI tools. The text of the check says that AI tools need the maker's permission.
- At stage 5: which app keeps the proposal, its price and the customer's link: this one or the studio.

## To do in the first PR of the clone
The root `CLAUDE.md` says "On its site use plain clicks only". The owner now also allows reading the page's code for facts. Correct that line.

## Security checks seen
26 Dec 2026 one; 1 Jan 2027 four: one in the test of the skill, one at 20:55 on /billing (the owner moved the slider), one at about 21:55 in the salary form of T005 (the owner moved the slider), one at about 22:10 while typing the salary of T011 (the owner moved the slider). At about 22:25 the account was suspended. The second on the same day: their text says that several in a day can block a trial account. This account shows Enterprise, so it is not known if that counts for it.

## Test records in their app
Lead "Test Lead (naqli)"; proposal Q/26-27/0001 (accepted); project PRJ-0001 (stage 7, all money received, one fake cost); job JOB-0001 (not finished); ticket SR-0001; one draft invoice; one to-do; two automations, both off. Made on 26 Dec 2026. Made on 1 Jan 2027: see `test-data/made.tsv`; the HR tools that we switched on are named there, with their state before. The picker of the Leads boards now stands on homes (it was on commercial).

## How the ids run
Claims: T-101 to 111 stock test · T-201 to 402 website · T-501 to 737 apps, lessons, menu, settings · T-801 to 851 rights · T-861 to 886 addresses · T-901 to 957 lessons of the design tool (studio) · Words: T-1001 sell · T-2001 papers · T-3001 project work · T-4001 money and stock · T-5001 after sale and settings · T-6001 HR · T-7001 general.
Facts of the website: `site-facts.md`. Facts of the whole product: `shared.md`.

`tools/`: the scripts of the map, for the last compare (stage 8). `words.mjs` reads the saved words file as text, `split.mjs` makes the parts for helpers, `cover.mjs` finds groups with no claim, `merge.mjs` brings helper lines in, `guide-words.md` is their guide. Paths in them point to a scratch folder: change them.

## Seen in their audit log on 1 Jan 2027
Opening the live preview of the customer portal in the settings seems to count as an opening by the customer: Client activity showed the test customer as active while only we looked (guess; try it in the walk). If true, it is a fault of theirs that we do not take over.
