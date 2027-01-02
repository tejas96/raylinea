# Found in part 1: settings and log (check 1b, 2 January 2027)

Companies: Surya1b Solar (India, 8 people, English and Hindi), Sonnen1b Solartechnik (Germany, German), Sunrise1b Solar (USA; phone width, dark).
One line each: id or page · what I did · what I saw · what it should be · how bad. "Code" means read, not seen.

## Wrong

- SETTINGS-4-072 · added German accounts with an IBAN of 21, 20 and 16 signs whose check digits fit (DE5137040044053201300, DE22370400440532) · all saved · a German IBAN has 22 signs (`facts/pack-de.md`: `^DE[0-9]{20}$`), the others must be refused · wrong
- SETTINGS-4-016 · New role, name "Sales", made from Sales · saved: two roles "Sales" in the list, in the role choice of a person and in "Who can delete a proposal?" · refused like a second own "Sales" is ("This name is in use"); the names of ready roles count too. The role has no note field either · wrong
- L-SELL-237, SETTINGS-4-017 · changed a role and gave a person another role while that person was signed in · the server refuses at once, but the menu and the role under the name stayed old: 70 seconds on an untouched page; on clicks still old after 6 seconds and new after 42 (code: read again after 30); a click on the hidden page shows the lock page · the menu changes at once · wrong
- APPROVAL-4-019, SETTINGS-4-005 · opened log lines "Bank account removed", "Work handed over", "Role deleted", "Tried something the role does not allow", "Log exported" · each says "Nothing in the record changed with this" and not which account, to whom, where the people went, what was tried; the facts are stored (`facts` of the event) · show them in the entry and in the file · wrong
- L-SELL-028 · exported the log for one person · row "Log exported", record "No name"; neither the filters nor the count; only the count is stored · the row says with which filters · wrong
- APPROVAL-4-018 · looked for today, last 7, last 30, this month, last month, money year; for a filter by action; for a sort · days has only "Any time" and a calendar, no action, no sort · as the line says · wrong
- APPROVAL-4-016 · opened the log · columns time, what, record, who; 25 a page; role and address only inside an entry · the line wants role, action, kind of record, address, and 25, 50 or 100 · wrong
- L-ALL-LOG · changed company details · the log has old and new value; the company page has only "Meera Joshi changed it last", no history (a to-do and a person have one) · history on the record, with old and new value · wrong
- SETTINGS-4-003 · as an admin set how long the log is kept · saved (2 years on the page, 90 days by request) · the line says the owner sets it; an admin can shorten the log that watches admins · wrong
- L-SELL-227 · code · the nightly job writes `log.cleared` with a count, but no screen prints the count · the count is shown · wrong
- SETTINGS-4-020 · ticked "Issue invoices", then unticked "See money" · the linked rights went on and off without a word, some outside the screen; only a fixed line "Needs: …" · it asks, and says which ones went · wrong
- SETTINGS-4-018 · deleted a role that one person has · "1 person has this role" · the dialog names the people · rough
- SETTINGS-4-023 · looked for a place to pick whom to work as · none: only the button on each person's page; nothing beside the own name, no word when nobody can be picked; the team search does not find a role ("accounts": nothing) · as the line says · wrong
- SETTINGS-4-024 · took the right away while a person worked as another, then sent a to-do from the still open page · the to-do was saved under the real person's own name, without a word · refuse the write and say that the acting ended · wrong
- SETTINGS-4-009 · wanted to add a person with a temporary password · only an invite link; a temporary password only for somebody who is already in · as the line says · wrong
- SETTINGS-4-004 · code of the site (its server was not running) · the privacy page says nothing about address, device and how long the log keeps them · a note there · wrong
- SETTINGS-4-005 · as admin tried six things against the owner (422 OWNER_STAYS), and a wrong own password · no line in the log; only a 403 makes "Tried something…" · refused tries stand in the log · wrong
- SETTINGS-4-073 · code · `company.registrationAdded/Changed/Removed` are not kept as proof, although licences stand on papers · keep them as long as `company.changed` · wrong
- SETTINGS-4-001 · USA: saved an address without a state · "All saved", the paper prints "Austin 78701"; the field State is not marked "may be empty" · ask for the state · wrong
- /settings/team/<id of another company or unknown> · opened it · "This person is not in the company", then "The fault is ours … try again in a minute" and a button "Try again" (seen in German) · only that the person is not here, with a way back to the team · wrong
- sign-in of a person who is switched off · signed in · "Your company / Open the company", no word that the access ended · say that the company has ended the access · wrong

## Rough

- APPROVAL-4-019 · PAN stands in full in the log, the request id is not shown · the line wants identity numbers masked and the request · rough
- APPROVAL-4-020 · opened the file · fields of accounts have code names (`ifsc`, `upiId`, `holder`, `accountNumber`), the screen has words; no time zone · words as on the screen · rough
- APPROVAL-4-021 · looked for the log in the menu and by search · only Settings, Log; the search finds no part of the settings ("Log", "Getting paid", "Roles": nothing) · open from the menu, and found by search · rough
- APPROVAL-4-022 · the page offers 1, 2, 3, 5, 10 years; the server takes 90 to 3650 days; a short choice is not refused, lines about money, tax and papers simply stay · the line says 90 to 3650 and refuse: change the line or the page · rough
- SETTINGS-4-013 · a device shows browser, system, last use and IP address · the line wants the place by region; "Sign out on every device" shows only from two devices on · rough
- SETTINGS-4-019 · locks exist only as "You can only give what you may do yourself", and the whole owner and partner role · no lock by base role or plan as the line says · rough
- SETTINGS-4-021 · five questions below the list, names as text, "Change" opens a panel (works, seen) · the line says three at the top with chips: change the line · rough
- SETTINGS-4-069 · the doubt about the USt-IdNr. stands under the field Steuernummer · under its own field · rough
- words · "Add a licence" beside "Contractor license" in the USA; "A EIN has 9."; "Rechnungen zeigen auch Steuernummer."; "Invoices also show … Udyam" while the typed Udyam is wrong · rough
- phone · a German number in an Indian company shows as "+91 +493023125014" in the field and "+493023125014" on the paper · own country code, in groups · rough
- date of a licence · a last day in three years takes 36 clicks, there is no choice of year · rough
- /settings/paid · two buttons "More for this account" have the same spoken name · name the account · rough

## Not proven

- SETTINGS-4-071 (only the notice before the last day), L-SELL-029, L-SELL-227 · the daily clock job has no script to start it, and no line is old enough. Sunrise1b has a licence that ends on 30 January 2027: after the next daily run (by its schedule about 00:00 UTC) Carla Diaz must have a line in the bell.
- SETTINGS-4-073 · needs lines that are years old.
- Waits for later parts: SETTINGS-4-001 (tax number before a tax invoice), 4-002 (proposal and customer pages as preview; the letterhead works), 4-005 and APPROVAL-4-017 (approve, reject, AI, customer by link, system), 4-012 (leads, jobs, automations; to-dos work), 4-015 (partner portal; the eight roles and their sentences work).
- APPROVAL-4-019 "money only for who may see money": no log line of this part holds an amount.
