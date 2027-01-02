# Journey 3: do the job

Lines: `node .qa/clone/tools/lines.mjs --part 3 --module <module>`. Pains: section 3 of `pains.md`, and 1.1, 2.3, 2.8, 6.2, 6.3, 7.1, 7.2. Official papers: `.qa/papers/index.jsonl`.

One sentence: **after the yes, the project runs itself: each stage puts the right task, paper and part in front of the right person, and everybody sees who holds it.**

## Pains this part ends
- Grid company takes months (3.1): each step has its limit from the pack, who holds it, real waiting days per grid company, and a letter when late.
- Papers come back (3.2): "Check before you send" compares name, device, serial, kW, address and meter number over all papers. A return reason becomes a new check for that grid company.
- Names differ (3.5), subsidy stuck (3.4), scheme deadlines (3.3): own track with countdown and the next act.
- No proof from the site (3.6), serials missing or used twice (3.7): photo list per step; one number exists once.
- Lost material (3.9), late material (3.10): planned, given out, used, brought back; the day is red while parts are missing.
- Crews do not use the app (1.1): "My jobs today", one big photo button, works without network.
- The crew arrives and cannot work (6.2): a "ready to build" light.

## Steps, one helper each
**3.1 Project and tasks** (`project` board, stages, page, notes, import; `todo`; `settings` 031, 032; `automation` of part 3; `platform` 032 to 036)
Made by `proposal.accepted`. Boards and stages from the pack's `process`, own stages allowed. Task templates, rules (same builder as automations), proof closes a task, "wait for", stage page with tasks, who is late, what blocks it.
**3.2 Site survey** (`survey`)
Crew page (phone, offline queue), roof sketch, photos with place, customer link, suggestion of the size, writes back to customer and site.
**3.3 Catalogue of stock, store, purchases** (`stock` 1-001 to 1-043, 1-076 to 1-145, 2-…, 4-003 to 4-009; `approval` 1-001, 4-023)
Warehouses, movements as a ledger, serials, damaged goods, minimums, buying plan, suppliers, prices, orders, receipts.
**3.4 Deliveries and material of a project** (`stock` 1-044 to 1-075, 4-001, 4-002; `project` material list 1-…, 2-…, 4-061 to 4-065, 4-089 to 4-095)
Trips, goods paper, road permit from the pack, received at site, returns, balance of a project.
**3.5 Crews and jobs** (`schedule`; `platform` 072 to 075)
Calendar, crews, job types with checklists from the pack, job card for the phone, customer signature, defects, "ready to build" light, offline queue (shared with the survey).
**3.6 Papers** (`project` 073 to 114; the order's PAPERS section)
Library by country, grid company, kind and stage; official PDF filled by fields; own templates with blocks; fact book with the source of each value; missing list; rules (sign, seal, stamp paper, copies, enclosures, last day); check before sending; one pack; draft at the stage; follow each paper; waiting days.
**3.7 Grid, permit and incentive tracks** (`subsidy`)
Two tracks (grid approval, state money) from the pack, each step with limit, holder, number, next act; health of the installer's registration; import of the official list; case kinds with clocks.
**3.8 Reports and sample data** (`project` 110, 111 reports are part 4; platform 020)
Ready reports of this part; the sample company.

Order: 3.1 → 3.3 → 3.4 → 3.2 → 3.5 → 3.6 → 3.7 → 3.8. Check after 3.4, after 3.6 and at the end.

## Rules
- A project page has one picture on top: the line, and below it the stage with "who holds it, since when, usual days". Tabs: Overview, Tasks, Papers, Material, Visits, Money, Timeline.
- The pack gives the process for each country: India 14 stages in 5 phases, Germany and the USA their own. Stage facts: owner (us, customer, grid company, state, bank), usual days, legal limit, must checks, papers, tasks, message to the customer.
- Stock is a ledger: a movement is never changed, only corrected by another one. Free = in store − held by drafts − reserved.
- Crew pages save first on the phone, then send. "Done" shows only when the server has it. Each unsent thing is visible.
- A paper is built from a template version and a frozen set of values. Signed = frozen for ever. A changed source marks a draft "facts changed".
- Identity and bank papers are kind `private`: owner, admin, accounts, and only inside the pack that asks for them.
