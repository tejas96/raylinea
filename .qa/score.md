# Score, 0 to 10, strict

Theirs comes from our claims, notes and pictures. "not seen" = nobody here saw it work. Ours comes from the running app.
Lines: nothing missing · clicks · easy to understand · look · speed · links with other modules · automation and AI · works in every country.

## How to read this

- Scored on 2 Jan 2027, from the notes only. Nobody opened the reference for it. **Ours** is filled in for each part when it runs (part 1: 2 Jan 2027).
- Proof: `T-…` = a line in `.qa/clone/claims.jsonl` · `HR-2-…` = a line in `features/hr.jsonl` · `pic 192` = the file in `.qa/clone/shots/` that starts with 192 · "test notes" = the notes of 26 Dec 2026 in `.qa/clone/outside/`.
- "not seen" = we only have their word. It costs no point. A fault that we did see costs points.
- A click = one tap, or one choice in a list (open + pick = 2). Typed fields are counted apart. The count starts on the page that is named.
- Speed has no points: no clock was held to any page. The line only says what the notes show.
- The roof design tool (`T-201…`, `T-901…`) is a part of its own app and is not scored here.
- Modules: 1 platform, settings, to-dos, log · 2 lead, quote, catalog, proposal, discount approval, bill scan · 3 project, schedule, survey, stock, subsidy · 4 money, accounts, commissions · 5 customer page, service, monitoring · 6 staff and pay · 7 plans, connections, partner, chat inbox and bot, assistant, business studies, automations, lessons.

## 1 Door and home

| line | theirs | why and proof | ours | why |
|---|---|---|---|---|
| nothing missing | 8 | Eight ready roles and own roles, devices with sign-out, act as a teammate, a log with old and new value, to-dos and a search box are all there; missing are a country question, one person in two companies, and taking out all data or the account by oneself (T-341, T-5263, T-687, T-6315, T-7180; account only by mail T-7195; pic 051) | 7 | Country first, several companies for one person, all data in one file, own deletion, files on a to-do, licences with an end and "see the app as this role" are there, and theirs has none of the first four; but no mail goes out, so an only owner who forgot the password reads "Your team knows now" and is locked out (/forgot), there is no help page, no sample company, and no to-do on a lead or project (2A, 3A, end of part 3) |
| number of clicks | 7 | Invite and to-do take 3 clicks each, but the set-up has five pages and the menu is so long that Settings needs scrolling (pic 194, 080, 051) | 7 | In after 2 clicks with the country preset, a to-do from any page in 3 or by the key T in none; but an invite takes 5 from Team and 6 from elsewhere, and leaves the page one was on; giving a to-do to somebody opens a window first (4) |
| easy to understand | 6 | The five set-up steps are plain, but the home page says that nothing waits while a to-do is a day late, and the log shows addresses of the server and names of data fields (good: T-7133, pic 194; bad: pic 200 with 234, pic 502) | 8 | Home names the 29 late ones first, the log reads "Legal name: nothing → …", each step says the next one; but the search finds no settings page ("logo", "roles", "log", "bank account" = nothing), a to-do added on a long list lands far below without a word, and a seller reads "can create projects, record payments" where no such page is (/, /settings/log, /tasks) |
| look | 7 | Calm, tidy, one style on every page; a heavy dark menu, a to-do board whose fourth column is cut off at 1,100 px, and only the menu can be dark in the pictures, though their lessons speak of a dark look (pic 200, 234, 508; T-575) | 7 | One calm style, whole in light and dark, good on a phone, and a door of its own; but the count hides the bell, the team table is cut at 1,100 px, the table of notices folds its words into a third of the page, and after the door nothing is its own (/settings/team, /me/notices) |
| speed | not measured | Pages come in empty first and then fade in (pic 050, 228, 365) | 7 (not compared) | Production copy on this machine, no network between: api 9 to 27 ms (middle of 25), page to page 35 to 340 ms, first opening 0.1 s for the door and 0.5 to 0.6 s for the rest; but each page brings 630 to 815 KB, comes in empty as theirs does, and a slow phone (1.6 Mbit/s, processor 4 times slower) shows white for 5 s |
| links with other modules | 8 | One button and one search box make a lead, quote, job, ticket or invoice from any page, and the bell brings offers and tickets together; the home page does not count late to-dos (T-683, T-7180, pic 193, 195, 505, 506) | 3 | To-do, person, notice, log, search and home hang together and late ones are counted; but there is no lead, quote, job, ticket or invoice to link to, and "New" makes two things (2A to 2F, 3A to 3F, 4A, 5B) |
| automation and AI | 6 | Reminders, a sample company and a company text written by AI, and little more at the door (T-541, T-7132, T-7136; AI text not seen) | 4 | The bell rang at the minute a to-do was due, the GSTIN filled PAN and state, a typed "tomorrow at 10" becomes day and time; no AI anywhere, no ready rule, no sample company (AI with 2A on, flows 7B, assistant 7C) |
| works in every country | 2 | The sign-in page says that it is made for Indian firms; set-up asks for an Indian state and tax number, never for a country; the 8 languages are Indian ones and English (pic 192, 194, T-7134, T-343) | 7 | India, Germany and the USA each have their own numbers, address, money, days, bank account, law for the log and time zone, all seen; but a firm in any other country cannot open a company, there are 4 languages, and an American reads "Metres" and "colour" (/new-company, /settings/company) |

Clicks of the three most common jobs:

| job | theirs | ours |
|---|---|---|
| a · New company until a first quote can be made | 1 to sign up (not seen) + 2 of the 5 set-up pages = **3**; all five pages = 6 | Sign up + open the company = **2** + 4 fields, and one is in. **No quote can be made today** (comes with 2C and 2D). Address and tax number: 1 more click + 5 fields |
| b · Invite a colleague | in the set-up page **1** + 2 fields (role is preset; another role +2); from the user list 5 + 2 fields | From the list of people invite → role (2) → make → copy = **5** + 2 fields; from any other page **6** + 2. No page with 1 click |
| c · A to-do for tomorrow, from a lead | add → tomorrow → save = **3** + 1 field (pic 080) | From any page new → to-do → add = **3** + 1 field, the day is read from the words; by keys **0** (T, text, Enter). **From a lead: not there** (2A) |

What ours must do to be higher:
1. Ask the country with the company name, and set money, tax, address, phone and units from it. Let one person be in several companies.
2. One list on the home page: late, due today, waits for me. Each line with one button. It never says "nothing" while something is late.
3. A log in plain words, old value → new value, with no server address and no field name.
4. Invite in 3 clicks at most from any place, with a link to copy. A working quote after one set-up page.
5. Own button to take out all data and to delete the account.

### Round 1 of ours, 2 Jan 2027, save 4c9021f92

Five companies made through the app (one in India, two each in Germany and the USA), about 320 to-dos and four people in the Indian one, at 1440, 1100, 820 and 390 px. Not tried: the file of all data was made but not opened, deletion was seen and not pressed, no mail service, no real phone number. Sum without speed: theirs 44, ours 43. Clearly higher (2 points or more): easy to understand, every country. Not clearly higher, and what to do:

1. **Nothing missing (7 to 8):** connect a mail service (the owner chooses it), or give an only owner another way back; a help page with a way to write to us; the sample company at the end of part 3.
2. **Clicks (7 to 7):** the invite starts with the role used last (Sales the first time), "Make the invite" copies the link in the same press, and it opens over the page like a to-do: 3 from any page, 2 from Team. "For me" opens the list of people at once, with no window.
3. **Look (7 to 7):** the count beside the bell, not on it; the team table folds "Sign-in" and "Last here" under the name below 1,280 px; the table of notices takes the whole width; the roof line of the door goes on into the app.
4. **Speed (not compared):** the server draws the frame and the first list, `auth/me` and the page's data go out together, and the door loads under 200 KB. Goal: first words in 2 s on the slow phone.
5. **Links (3 to 8):** each later part adds its line to "New", the search, the bell, the home and "about" of a to-do. Score again after 2F.
6. **Automation and AI (4 to 6):** the text about the company written from three answers, a to-do line read by AI when the words alone do not tell, the week's late ones told to the owner on Monday, the sample company; ready flows with 7B.
7. Also, where we are ahead: settings pages into the search (`settingsParts` is not read there, though its note says so); "Added: tomorrow, open" on the page of to-dos; a role says only what has a page today; an own English for the USA; a plain pack for a country that has none yet.

### Round 2 of ours, 2 Jan 2027, save 6da8493a0

Fresh eyes: another helper than in round 1. Companies made through the app in India, Germany, the USA, Kenya and Brazil; in the Indian one three people and 260 to-dos. 20 pages of the app, sign-in and sign-up opened at 1440, 1100 and 390 px, light and dark; to-dos by day once at each width; forgot, invite and new company in light; five pages in German and in Hindi on the phone. Production build; slow phone as in round 1 (1.6 Mbit/s, processor 4 times slower). Not tried: a mail service, the finished file of all data, deletion to the end, a real phone number, two people in one form.

| line | theirs | round 1 | round 2 | why |
|---|---|---|---|---|
| nothing missing | 8 | 7 | 8 | New: a help page with ten answers, keys and a tour, a company in any country, to-dos by day, and a forgot page that tells the truth. Still missing: no mail goes out, so an only owner without the password reads "Ask whoever set Raylinea up for you" and stays out; no way to write to us from the help; no sample company (end of part 3); no to-do on a lead or project (2A, 3A) |
| number of clicks | 7 | 7 | 8 | Invite 3 from any page and 2 from Team (was 6 and 5), to-do 2 (was 3) or none by the key T. Not 9: "Add the address" opens the top of a form of 15 to 18 fields with nothing chosen, and the address stands 776 px (USA) to 1,137 px (Kenya) down; a to-do for somebody else takes 4, as the name in the typed line is not read; no quote can be made (2C, 2D) |
| easy to understand | 6 | 8 | 8 | Two of the three faults of round 1 are gone: the search finds "logo", "roles", "bank account", "log", and a new to-do says "Added under Tomorrow". The third stays and is worse to read: a seller's own first page says "Can have their own to-dos, see money, create projects, and record payments", about the reader as if about somebody else, and of pages that are not there. Also: "GSTIN" finds nothing; Home shows 28 and To-dos 22 with no word why; Esc on the bell and then at once Ctrl K opens a search that takes no letters |
| look | 7 | 7 | 8 | The three faults of round 1 are mended on the desk: the count stands beside the bell, the team table folds at 1,100 px, the table of notices has the whole width. The roof line of the door goes on into the first steps and the empty list, and there are six colours. Not 9: see the list below |
| speed | not measured | 7 (not compared) | 8 (not compared) | First words on the slow phone after 0.95 to 1.1 s on every page (was 5 s), on a desk 0.1 to 0.5 s; page to page 75 to 125 ms, to-dos 300 ms, a page of the settings 0.8 s the first time. Not 9: on the slow phone a button answers only after 3.0 to 3.9 s, and a page still brings 560 to 890 KB |
| links with other modules | 8 | 3 | 3 | Settings and help are in the search now, but there is still no lead, quote, job, ticket or invoice to link to, and "New" makes two things. Score again after 2A to 2F (lead, quote, offer), 3A to 3F (job, visit, stock), 4A (invoice), 5B (ticket) |
| automation and AI | 6 | 4 | 4 | Nothing new: GSTIN fills PAN and state and the typed day is read (seen again); the bell at the minute and the word about a licence that ends are in the code and were not tried again. No AI, no ready rule, no sample company. Score again after 2A (AI), part 3 (sample company), 7B (flows), 7C (assistant) |
| works in every country | 2 | 7 | 8 | Kenya and Brazil opened with their own currency, calling code, zone and date form, and the page says plainly what nobody checked; an American reads "color", "Meters", "license". Not 9: four languages, so a Brazilian works in English; outside India, Germany and the USA the address is "line 1 to 4" and no tax number is checked |

Sum without speed: theirs 44, ours 47 (round 1: 43). Clearly higher (2 points or more): easy to understand, every country.

Clicks counted again:

| job | theirs | round 1 | round 2 |
|---|---|---|---|
| a · New company until a first quote | 3, all five pages 6 | 2 + 4 fields, no quote | **2** + 4 fields, still no quote (2C, 2D). Address and tax number: 1 more + 4 or 5 fields, and a scroll to find them |
| b · Invite a colleague | 1 in the set-up page, 5 from the user list | 5 from Team, 6 from elsewhere | New → invite → make = **3** + 2 fields from any page, **2** from Team; the role used last is preset and the link is copied. To send it is 1 more, as no mail goes out |
| c · A to-do for tomorrow | 3 + 1 field, from a lead | 3 + 1 field, by keys 0 | To-do button → add = **2** + 1 field, by keys **0**, on a phone **3**. For somebody else **4**. From a lead: not there (2A) |

What keeps each page from a 9 in look (px at 1440, unless it says otherwise):

1. **To-dos by day**: the board is 896 px wide with 222 px empty beside it, so 3 of 11 columns show; the days stand twice, as two rows of small buttons and again as column heads. At 1100 the third column is cut, the fault we counted against theirs.
2. **Notices on a phone**: the dead column "Mail, Not connected" takes 80 px, the words get 90 px and fold into 3 lines, in German into 5. At 1100 half of the lines fold into two.
3. **Settings on a phone**: eight names in a strip that runs out on both sides, with no sign that there is more; the name in use stands against the edge; way back, strip and title say the same place three times.
4. **Logo and colour, dark**: the first colour dot cannot be seen (contrast 1.08 to 1), the other five have 1.7 to 2.2. They need a ring.
5. **Team**: the table is 18 px wider than its box and slides sideways, at 390 px by 12. On the phone four lines per person, all small and grey alike.
6. **Width and place differ from page to page**: content ends at 1,001, 1,177, 1,399 or 1,417 px; the main button stands right of the title on Team and Roles, under it on Getting paid, and on a phone here and there.
7. **Empty pages**: Getting paid, Devices, "no page here" and the first page of a new teammate are one line of text on a white page. The roof line is only on the first steps and the empty to-do list.
8. **Home in the first days**: with the steps open, the right third is empty and the team of today is hidden; without them the page is good.
9. **Message of a new to-do**: it covers "Settings" and the account at the foot of the menu while the panel is open.
10. **One size for nearly all**: title 20 px, all else 13 and 15 px in two weights; on a phone the choices ("Sales", "No limit") are larger (16 px) than the buttons beside them. Nothing on Roles, Log or Data is first. Roles shows 17 small buttons before the list of roles; the log says "To-do created" and beside it "Added, To-dos".
11. **To-dos at 1100 and 390**: the switch "As a list, By day" falls onto a line of its own, and so does "Days" on the log at 1100; on a phone three rows of controls stand before the first to-do.
12. **Door**: the best page, 9 in light and dark. With a country of the general rules the form pushes the house out of the picture at 900 px height.

What to do in the lines where we are not 2 points higher, what helps most first:

1. **Links (3 to 8):** part 2 first. Each later step adds its line to "New", search, bell, home, and "about" of a to-do.
2. **Automation and AI (4 to 8):** now, without a later part: the week's late ones told to the owner on Monday, the person read from the typed line ("Rohan: call Mrs Patil tomorrow"). With the AI key: the company text from three answers, a to-do line read by AI when the words alone do not tell. Later: sample company, flows, assistant.
3. **Look (8 to 9):** points 1 to 6 above, in that order. The board over the whole width with columns of 210 px and no second row of days; no Mail column until mail is connected; on a phone one button with the name of the page that opens the list of the settings.
4. **Nothing missing (8 to 10):** a mail service (the owner chooses it); until then a second way back for an only owner, such as a printed recovery code made in the first days; "Write to us" on the help page; the sample company.
5. **Clicks (8 to 9):** "Add the address" opens a panel over the page with only what the papers need; the name in the typed line gives the to-do to that person; the to-do button also in the bar of the phone.
6. **Speed (8 to 9):** buttons alive within 2 s on the slow phone. It brings 200 KB a second, so what a page needs before it answers must stay under about 250 KB of script (390 to 730 KB come today), and the rest may come after.
7. Also, where we are ahead: the first page speaks to the reader ("You can…") and names only what has a page today; the search finds the fields of the company page (GSTIN, PAN, address); the search takes the first letter also right after another panel closes.

About the other product's points: its "clicks" line says an invite takes 3, its own table says 1 in the set-up and 5 from the user list. By the table a 7 is kind. The other points fit the notes. None was changed.

### Round 3 of ours, 2 Jan 2027, save a48734580

Fresh eyes: another helper than in rounds 1 and 2. Companies made through the app in India, Germany, the USA and Spain (general rules); in the Indian one four people, three open invites and 270 to-dos. 21 pages opened at 1440, 1100 and 390 px, light and dark; eleven of them in German and in Hindi. Production build; slow phone as before (1.6 Mbit/s, processor 4 times slower). Done to the end: the recovery code (made, used at the door, asked for again), a message to us with its answer, the file of all data (opened: 14 tables), the week at a glance (by the nightly command as if it were Monday 4 Jan, not by the clock itself). Not tried: a mail service, deletion to the end, a real phone number, two people in one form.

| line | theirs | round 1 | round 2 | round 3 | why |
|---|---|---|---|---|---|
| nothing missing | 8 | 7 | 8 | 8 | New and working: a recovery code for the owner, "Write to us" with the answer in the bell, the file of all data. Not 9: no mail goes out at all (invite, new password, notice); an only owner who pressed "Later" at the code is still shut out; no example company (3H); no to-do on a lead or project (2A, 3A); no text about the company by AI (2I) |
| number of clicks | 7 | 7 | 8 | 8 | Better in each job: the address opens over the page with only what papers need and no scroll, the GSTIN fills the state; a to-do for somebody else takes 2 (was 4), on a phone 2 (was 3). Not 9: the address panel opens with no field chosen, so what is typed at once is lost (1 more click); after a press on "For Tarun Bhosale" the line loses its place and Enter does nothing (1 more); no quote can be made (2C) |
| easy to understand | 6 | 8 | 8 | 9 | The four faults of round 2 are gone: the first page of a seller says "You can keep a list of to-dos", the search finds "GSTIN", Home and To-dos both show 28, Ctrl K takes letters right after another panel (very fast typing still loses the first). Not 10: see the list below |
| look | 7 | 7 | 8 | 8 | Mended: the settings are a list on the phone, the dead Mail column is gone, the colour dots have a ring, all pages end at the same edge, the team table fits. Not 9: the board by day is new and not good yet, and a title is cut in German; see the list below |
| speed | not measured | 7 (not compared) | 8 (not compared) | 8 (not compared) | Slow phone: first words 1.0 to 1.1 s, a button answers after 2.3 to 2.6 s (was 3.0 to 3.9), new company 2.9 s. Desk: first words 0.1 to 0.5 s, page to page 60 to 105 ms, to-dos 190 to 230 ms. A page brings 550 to 785 KB, all counted 8 s after it was asked for (round 2: 560 to 890). Not 9: the goal was 2 s; a tap before about 2.5 s is lost without a sign; the first panel after a tap stands only 4.8 to 5.7 s after the page was asked for |
| links with other modules | 8 | 3 | 3 | 3 | Not changed. No lead, quote, job, ticket or invoice to link to, "New" makes two things. Score again after 2A (lead and customer in New, search, bell, "about" of a to-do), 2C to 2E (quote, offer, approval), 3A (project), 3D and 3E (visit, job), 4A (invoice), 5B (ticket) |
| automation and AI | 6 | 4 | 4 | 5 | New and seen: on the first working day whoever sees the team hears what is late, whose, and what is due; the person is read from the typed line, as the day is, also in German and Hindi lines. Not 6: no AI anywhere, no rule one can switch on, no example company. Score again after 2G (automations), 2I (AI: company text, typed lines, assistant), 3H (example company) |
| works in every country | 2 | 7 | 8 | 8 | Not scored again. Seen on the way: Spain opens with the euro preset and says plainly that nobody checked its rules; a Spaniard still works in English |

Sum without speed: theirs 44, ours 49 (round 1: 43, round 2: 47). Clearly higher (2 points or more): easy to understand, every country. Higher by one: clicks, look. Not higher: nothing missing (8 to 8), links (3 to 8), automation and AI (5 to 6).

Steps named in rounds 1 and 2 with old letters: automations are 2G, AI and assistant are 2I, the example company is 3H.

Clicks counted again:

| job | theirs | round 1 | round 2 | round 3 |
|---|---|---|---|---|
| a · New company until a first quote | 3, all five pages 6 | 2 + 4 fields, no quote | 2 + 4 fields, no quote | **2** + 4 fields, still no quote (2C, 2D). Address and tax number: 1 more, and 1 to choose the first field, + 4 fields in India, no scroll |
| b · Invite a colleague | 1 in the set-up page, 5 from the user list | 5 from Team, 6 from elsewhere | 3, from Team 2 | **3** + 2 fields from any page, **2** from Team and from the first steps, the same on a phone. To send it is 1 more, as no mail goes out |
| c · A to-do for tomorrow | 3 + 1 field, from a lead | 3 + 1 field, by keys 0 | 2, by keys 0, on a phone 3 | **2** + 1 field, by keys **0**, on a phone **2**. From a lead: not there (2A) |
| d · The same for somebody else | not seen | opens a window first | 4 | "…, Tarun" or "for Tarun: …" = **2**, by keys **0**; "Tarun: …" = **3**; in Hindi always 3 |

What keeps "easy to understand" from a 10:

1. "Tarun: call Mrs Kale tomorrow" and Enter: the to-do is **mine**, and the message says "Added under Tomorrow", not for whom. The day is taken by itself, the person only offered.
2. Home of an owner whose first steps are open says "One more step, and … is ready for work" while 22 to-dos are late. A seller's home says it ("18 things are late").
3. The way out with the code: the address typed on "Get a new password" is gone on "Use your recovery code"; after "Ask for a link" the page still speaks of the code, but the button to use it is gone.
4. A line of the log: "Tried something that was not allowed: give a to-do to a teammate (Nandini Rao), they may not give to-dos to this person", then the name once more, and as part "Sign-in".
5. The week at a glance is one block of four lines with names in brackets. Two short lists (late, due) would be read in a second.
6. The role page still says "create projects, record payments" where no such page is (ends with 3A and 4A).
7. The example in the line is stiff in two languages: "Kunden anrufen morgen um 10 Uhr", "ग्राहक को फ़ोन करना कल 10 बजे". The natural order is read just as well: show that one.

What keeps "look" from a 9 (px at 1440, unless it says otherwise):

1. **Board by day**: eight columns of 128 px, so a title has 56 px: 177 of 255 titles are cut ("Check the earthing at…", "sanction ed loa…"). At 1100 the columns are 144 px and 34 of 262 are cut, so the wide screen is the worse one. The goal of round 2 was 210 px. In German the sign of the person falls over the edge of the card under "Später".
2. **The board at 1100**: five columns fit exactly, and nothing says that three more (Wednesday, Later, No day) stand to the right.
3. **The board in dark**: "4 days late" is dark red on grey, contrast 2.4 to 1. The list beside it has the right, lighter red.
4. **A role on a phone, in German**: the title is cut through a letter ("Vert", 40 of 72 px) by the button beside it. "Einstellungen" in the bar misses 3 px, "Wiederherstellungscode" in the first steps 9 px.
5. **The log at 1100 and 390**: four lines for each entry, with the role on a line of its own; four to five entries fill the screen and the right half is empty.
6. **Logo and colour at 1100 and 390**: the paper stands under the fold, so one picks a colour without seeing what it does.
7. **The sign of an empty page**: a thin grey line with a small half circle is meant as the sun at the horizon, but looks like a slider one can pull. The door has the orange sun and the roof: use those.
8. **Message on a phone**: a new to-do's message covers the head of the panel; opened at once, the menu loses the name of the company and "Home" under it.
9. **One size for nearly all** (from round 2): title 20 px, the rest 13 and 15. Roles, Log and Data have nothing that is first.
10. By keyboard: closing the address panel after the last field shows "Go to the page" over the name of the company.

What to do, what helps most first:

1. **Links (3 to 8):** only the next parts do it: 2A, 2C to 2E, 3A, 3D, 3E, 4A, 5B. Each adds its line to "New", search, bell, home and "about" of a to-do.
2. **Automation and AI (5 to 8):** 2G brings ready rules one switches on, 2I the company text, lines read by AI and the assistant (a key is needed to prove it), 3H the example company. None of it can be done now in part 1.
3. **Nothing missing (8 to 9):** a mail service (the owner chooses it; no later step does this by itself). Until then: the step of the code cannot be put off without one plain sentence on what happens, and it comes back after a week. To 10: 2A, 3A, 3H, 2I.
4. **Look (8 to 9):** the board first (columns of 200 px that slide, a shade at the edge where more stands, the lighter red in dark), then the cut titles, the log in two lines, the sign of an empty page.
5. **Clicks (8 to 9):** the first field of the address panel is chosen when it opens; the line keeps its place after a press on a day or a person; "Tarun: …" counts like "…, Tarun", also in Hindi. To 10: the quote (2C).
6. **Speed (8 to 9):** a tap is kept until the page is alive, or the page is alive within 2 s; the code of the panel behind the main button comes with the page. The script is 490 KB at the door and 650 to 715 KB on each page inside: that is what the phone waits for.

## 2 Sell

| line | theirs | why and proof | ours | why |
|---|---|---|---|---|
| nothing missing | 9 | From import, map and call log to six offer designs, versions, several options on one link, loans, an output guarantee and a design made from an own PDF; little is missing for a home seller (T-1012, T-2193, T-265, T-1177, T-2196, T-1213) | | |
| number of clicks | 8 | A lead needs a name and a number only, and a quote can be saved from its first page (pic 016, 027) | | |
| easy to understand | 7 | After each step the page offers the next one, but there are many short forms of Indian offices, the lead source was set by itself, and an empty roof design got a green tick (pic 020, 026, 104, 490; test notes) | | |
| look | 8 | The offer and the customer's link look rich and warm, and a live picture stands beside each change; the work pages are plain and crowded with small boxes (pic 089, 098, 092, 396) | | |
| speed | not measured | The live picture of the quote shows a spinner at first (pic 196); a PDF may take up to a minute (T-1179); "about 60 seconds for a quote" is their claim (T-239) | | |
| links with other modules | 8 | Opening and accepting the offer rings the bell, and the accepted offer makes project, payment plan and partner pay in one window; the average bill that was typed on the lead was not used in the quote (pic 220, 104, 105; test notes) | | |
| automation and AI | 7 | Bill scan with a sure/unsure mark for each value, data sheets read by AI, leads given out by rule, follow-ups by themselves, sharing locked until a discount is allowed; but in our test the scan left consumer number, load, bill and units empty on the lead (T-1147, T-5283, T-1060, T-5309, T-6304; test notes) | | |
| works in every country | 2 | Phone fixed to +91 and ten digits, 91 Indian tariffs, Indian tax split and subsidy in every quote; only one flat own tariff would work elsewhere (pic 016, 490, 396; T-1020, T-241) | | |

Clicks of the three most common jobs:

| job | theirs | ours |
|---|---|---|
| a · New lead, from any page | create → lead → save = **3** + 2 fields (pic 193, 016) | |
| b · From the saved lead to an offer that is sent | quote → system → price → save → send = **5** + 1 or 2 fields; shortest way 3; then one more tap in the chat app (pic 020, 027, 396, 089) | |
| c · From the accepted offer to a project | won → create = **2** (pic 104, 105) | |

Also: log a call 3; the customer accepts in 3 taps + a signature (test notes).

What ours must do to be higher:
1. Lead, quote and send in 4 clicks or fewer, with the same flow for a German, a US and an Indian bill, tariff and subsidy.
2. The scan fills every value it read into the lead and the quote, and names each one it could not read.
3. If the typed bill and the worked-out bill differ, show both and ask which one counts.
4. An offer and a customer link at least as beautiful, in the languages and the paper size of each market.
5. Nothing is set or ticked that nobody did: no source by itself, no green tick for an empty design.

## 3 Do the job

| line | theirs | why and proof | ours | why |
|---|---|---|---|---|
| nothing missing | 9 | Boards for four kinds of job, papers filled in, a 21-point job card, survey without network, stock with serial numbers, buying plan, checks before the office refuses; missing is extra work that the customer signs with its price (T-3018, T-3132, T-317, T-4165, T-306, pic 128, 398; no claim found for extra work) | | |
| number of clicks | 7 | The next step and a planned job are quick; the job card is long by nature, about 25 taps and more (pic 116, 124, 128) | | |
| easy to understand | 6 | Each step says who acts and the usual days, and names what is missing; but one may go on without giving a reason, the save button of the signature hides behind the bar at the foot, the card counts "21" and "17" for the same checks, and tabs are cut off (pic 107, 116, 128, 418; test notes) | | |
| look | 7 | The project page is clear, with a bar of four parts and a list of what needs a look; ten sections with up to ten tabs each make it crowded, and the board runs out of the page (pic 402, 409, 418, 107) | | |
| speed | not measured | After "create" the project page stayed on a spinner until it was opened again, and the material tab went on loading on 26 Dec; it opened on 1 Jan (pic 109, 112, 413; test notes) | | |
| links with other modules | 8 | Serial numbers go from stock to the project, the card writes back to it, a failed check makes a defect, a ticket stands in the planner's list; but no step made a to-do, and the subsidy page said that no complaint deadline is near while the bell said 26 hours (T-4211, T-305, T-3106, pic 437, 445 with 505; test notes) | | |
| automation and AI | 7 | Warnings for a missing place on a photo or a value out of limits, clocks of the scheme, reminders to the customer, a morning notice to project managers, a list from the state's site read in; no AI in this part (T-3122, T-3218, T-3230, T-3231, T-3238, pic 149, 445) | | |
| works in every country | 2 | The main board, the checks and the papers follow one Indian scheme, and without a position the sun is that of central India; stock, crew plan and the boards without subsidy could be used elsewhere (pic 405, 398, T-3182) | | |

Clicks of the three most common jobs:

| job | theirs | ours |
|---|---|---|
| a · Move a project to its next step, from the board | open → move = **2**; 3 when checks fail (pic 107, 116) | |
| b · Plan a job with a crew, from the project | execution → plan → crew (2) → save = **5**, 0 fields, times are preset (pic 124); from the planner's list 1 drag (pic 437) | |
| c · Fill in the job card on site | start + 21 checks + signature + save + finish = about **25**, photos and numbers not counted (pic 128, 149) | |

Also: send material to a site = 6 (pic 296, 301; not seen to the end, stock was empty).

What ours must do to be higher:
1. A finished step makes the to-dos of the next one, for the right person, with the usual days of that market.
2. Going on with a failing check needs a reason, and the reason stays on the project.
3. Steps, papers and limits come from the market pack: a German and a US job feel as complete as an Indian one.
4. Job card for one hand: works without network, one count, photos in a row, the signature button always in view.
5. Extra work on the roof: photo, price, signature of the customer, and it is on the next invoice.

## 4 Money

| line | theirs | why and proof | ours | why |
|---|---|---|---|---|
| nothing missing | 9 | Three payers on one job, age of debts, three kinds of invoice, tax held back, budgets, bank statement, profit per job, balance sheet and partner pay; missing are a look ahead at cash by week and a live link to a bookkeeping program (T-318, T-4003, T-4009, T-4053, T-4104, T-4117, T-4133; file only: test notes) | | |
| number of clicks | 8 | A payment is 3 clicks with the amount filled in; an invoice needs 6 but no typing (pic 151, 154, 162) | | |
| easy to understand | 8 | It says why an invoice cannot go out yet, shows the tax while you work, warns when a profit looks too high, and starts the books with three answers; hard are the note on who gets the subsidy and amounts without grouping while you type (pic 159, 162, 420, 454; bad: pic 151, 154) | | |
| look | 7 | Clear big figures and a good payment page; the lists are plain tables, and the last column of the partner list is cut off (pic 151, 444, 453) | | |
| speed | not measured | No note on waiting; after a cost was added, the new profit came only when the page was loaded again (test notes) | | |
| links with other modules | 7 | Milestones become dues, receipts stand on invoice and project, and stock, pay, claims and partner pay meet in one list; the profit did not follow a new cost at once (T-4004, T-4035, T-4088; books not seen with data) | | |
| automation and AI | 7 | Card and link payments mark the invoice as paid and bank lines find their entry; payments from phone to phone are typed by hand, and there is no AI (T-4040, T-4104; not seen) | | |
| works in every country | 1 | Indian tax split, tax codes, tax held back, bank codes, a year from 1 April and rupees are built in; nothing here is ready for another country (pic 162, 454, T-4080) | | |

Clicks of the three most common jobs:

| job | theirs | ours |
|---|---|---|
| a · Record a payment, from the project | money → record → save = **3**, 0 fields, a reference may be typed (pic 151, 154) | |
| b · Invoice a project | money → invoices → new → save draft → send out → yes = **6**, 0 fields (pic 157, 162, 159; the last two not seen, as the tax number was missing) | |
| c · Add a cost to a project | money → costs → add → save = **4** + 1 or 2 fields (pic 155) | |

Also: remind a payer = about 3 (T-4005, not seen).

What ours must do to be higher:
1. Each new cost, receipt or delivery changes the profit and the debts at once, with no reload.
2. A step that is done drafts its invoice; sending it is one click from the project.
3. Tax, invoice form and number rules per market: German e-invoice, US sales tax, Indian split, all from the pack, each with its start date.
4. Cash for the next 13 weeks: what comes, what goes, and the first week with a hole.
5. Reminders in three steps that stop when the money is in, and a clean file for the bookkeeper of each market.

## 5 After the job

| line | theirs | why and proof | ours | why |
|---|---|---|---|---|
| nothing missing | 9 | A full customer page (steps, papers, payments, visits, bill check, sharing with friends), paid care, 18 clouds of inverter makers, neighbour comparison and a page on how right the offers were; missing are taking over a system that another firm built, and asking the customer if all is well (T-5036, T-5014, T-5019, T-5173, T-720 to T-737, T-5129; no claim found for both gaps) | | |
| number of clicks | 8 | The customer needs one tap to see where the job stands; a ticket is 3 clicks and a title (pic 175, 165, 167) | | |
| easy to understand | 8 | The customer reads the own language, sees five steps, who acts now and what to do next; the staff page is full of Indian short forms (pic 173, 175; pic 167, 171) | | |
| look | 8 | The customer page is the best-looking part of the product, and its set-up shows each change on a phone beside it; the staff pages are bare (pic 175, 478, 480; pic 170, 171) | | |
| speed | not measured | The customer page starts with a moving logo over an empty page (pic 168); plants are read every 15 minutes in daylight (T-5123) | | |
| links with other modules | 9 | A plant alert opens a ticket that closes when the plant is well again, and our ticket was at once in the planner's list and in the customer's calendar; our own look at the page seemed to count as a visit of the customer (T-5111, pic 437, 174, 170; the last is a guess in STATUS) | | |
| automation and AI | 9 | Each night real output against the promise and the weather, one ticket per case, five years of visits planned by themselves, a monthly report by chat, bills read by AI (T-363, T-5144, T-323, T-5143, T-5014; not seen) | | |
| works in every country | 3 | Some inverter clouds have servers for Europe, Australia and China, but the page speaks of Indian schemes and offices, in Indian languages and English, and the complaint clock is the Indian one (T-5153, pic 167, 173, 505) | | |

Monitoring has no picture at all: every word on it is their claim.

Clicks of the three most common jobs:

| job | theirs | ours |
|---|---|---|
| a · Open a ticket, from the project | service → new → open = **3** + 1 field (pic 165, 167) | |
| b · Send somebody to the customer | service → person (2) → on the way = **4** (pic 171, T-5168) | |
| c · The customer sees where the job stands | open the link = **1** (pic 175); ask for service = about 4 + text (T-5100, not seen) | |

What ours must do to be higher:
1. A customer page as warm as theirs, in the languages and with the steps and offices of every market. It says who holds the job, since when, and the next date.
2. Alert → ticket → visit → message → closed with no hand on it, and two different alarms: "no data" and "too little".
3. Care rules, complaint clocks and warranty rules per market from the pack.
4. "Take over a system" of a firm that is gone: devices, photos, first visit, care contract.
5. Ask the customer how it went; a low mark opens a ticket. Our own look at the page never counts as a visit.

## 6 Your team

| line | theirs | why and proof | ours | why |
|---|---|---|---|---|
| nothing missing | 8 | From check-in, leave and shifts to pay runs, state returns, letters, hiring, tools given out and a helpdesk; goals and reviews are written but switched off for everybody (T-6001 to T-6297; `shared.md`) | | |
| number of clicks | 6 | A whole team comes in by one sheet, but each salary is set alone, 3 more clicks and a figure for each person (pic 526, 529, 538) | | |
| easy to understand | 5 | A refused row is named in plain words and empty fields are listed; but a salary was refused three times with only an error number, a person who had left came in as active without a word, and a stopped account shows an endless wait (pic 529, 528; pic 541, HR-2-060, HR-2-048, HR-2-075) | | |
| look | 6 | The person's page is neat, but the name slides out of the salary table, the joining date is cut, and the settings are a list of sixteen sections and more (pic 528; pic 549, 531, 523) | | |
| speed | not measured | The endless spinner on attendance was a stopped account, not a slow page (pic 567, HR-2-075) | | |
| links with other modules | 8 | A claim becomes a project cost, leave warns of planned jobs, work on a site counts as present, a pay run goes into the books (T-6176, T-6130, T-6109, T-6078; not seen) | | |
| automation and AI | 7 | Leave is given by itself, late raises are paid with the next run, and the return files are made; joining and leaving lists must be started by hand, and there is no AI (T-6136 and HR-2-037 seen, T-6086, T-6199; HR-2-043) | | |
| works in every country | 1 | Only Indian states for an office, three Indian holidays, Indian pay parts, funds and tax forms (pic 510, 518, 528, T-6199) | | |

Clicks of the three most common jobs:

| job | theirs | ours |
|---|---|---|
| a · Add a person | staff → add → by form → save = **4** + 2 or 3 fields (pic 526, T-6030) | |
| b · Ask for leave | my page → ask → kind (2) → send = **5** + 2 dates; the yes of the boss 2 (T-6004, T-6127; not seen) | |
| c · Monthly pay run | pay → new → work out → lock → yes of a second person → paid = about **6** (T-6067, T-6074; not seen) | |

Also: the first salary = 5 clicks + 1 field, each next person 3 + 1 (pic 538).

What ours must do to be higher:
1. Every refusal names the field and the reason in plain words. No error number ever, no row changed without a word.
2. Salaries of the whole team from one sheet, with a preview of what will change.
3. Hours, leave, holidays and pay parts from the market pack, or a clean monthly file for the pay office where we do not work out pay.
4. Before a pay run, a check by itself: who has no salary, no hours, a strange jump. One list, one click each.
5. The name stays in view in every wide table, also on a phone.

## 7 Extras

| line | theirs | why and proof | ours | why |
|---|---|---|---|---|
| nothing missing | 8 | 29 apps, most of them with a switch, nine ready flows and an own builder, chat inbox with a quoting bot, studies for firms, a partner page, an assistant and 152 lessons; missing are mail as a step in a flow, a second payment service, and one button that takes out everything (pic 176, 184, 202, T-7063, T-7074, T-5187, T-7001, T-4149) | | |
| number of clicks | 7 | A ready flow is on in 4 clicks; a connection takes 4 clicks, 3 keys and work at the other firm (pic 184, 183, 039) | | |
| easy to understand | 7 | Each flow is told in one sentence, can be tried with nothing sent, and says why it stopped; but the bot shows a green "on" while no chat is connected, and many connections are locked behind a higher plan (pic 183, 187, T-7089; pic 497, 037) | | |
| look | 7 | The flow pictures and the apps page are good; the connection list cuts off names and every line of explanation, and the rest is plain forms (pic 184, 176; pic 037) | | |
| speed | not measured | The chat inbox showed grey bars in place of the chats (pic 364) | | |
| links with other modules | 8 | Flows start from leads, offers, jobs, debts and tickets; a bot chat becomes a lead and a quote; a study goes into the offer (pic 184, T-5187, T-5196, T-7001; not seen working) | | |
| automation and AI | 8 | Builder with test and history, a bot that asks for the bill and quotes, an assistant that changes data only after a yes and can undo; the assistant is on the top plan only, and drawing a flow needs a computer (T-7063, T-7116, T-284, T-7065; answers of the assistant not seen) | | |
| works in every country | 2 | Lead portals, payment service and plan prices are Indian and the assistant speaks English or Hindi; ad forms of the two big networks and an open web address for leads work anywhere (pic 037, 456, T-7114, T-273) | | |

Clicks of the three most common jobs:

| job | theirs | ours |
|---|---|---|
| a · Switch on a ready flow | ready-made → pick → save → on = **4**; a test first +3 (pic 184, 183, 187) | |
| b · Connect an outside account | connections → pick → save → test = **4** + 3 fields, and work at the other firm (pic 039, T-7147) | |
| c · Ask the assistant to change something | open → send → yes = **3** + the question; a question only = 2 (T-7113, T-7116, not seen) | |

What ours must do to be higher:
1. The assistant on every plan, in every language of the app, with a yes before each change and an undo after it.
2. Flows with a mail step and the chat channels of each market, and a flow can be changed on a phone.
3. "On" is shown only when it truly works; else the page says what is missing, with the button that mends it.
4. A connection is tested when it is saved, and a failure says in plain words which key is wrong.
5. Prices in the currency of the company, and one button that takes out all data.

## All parts in one table (theirs)

| part | nothing missing | clicks | easy | look | speed | links | automation and AI | every country | sum of 70 |
|---|---|---|---|---|---|---|---|---|---|
| 1 Door and home | 8 | 7 | 6 | 7 | not measured | 8 | 6 | 2 | 44 |
| 2 Sell | 9 | 8 | 7 | 8 | not measured | 8 | 7 | 2 | 49 |
| 3 Do the job | 9 | 7 | 6 | 7 | not measured | 8 | 7 | 2 | 46 |
| 4 Money | 9 | 8 | 8 | 7 | not measured | 7 | 7 | 1 | 47 |
| 5 After the job | 9 | 8 | 8 | 8 | not measured | 9 | 9 | 3 | 54 |
| 6 Your team | 8 | 6 | 5 | 6 | not measured | 8 | 7 | 1 | 41 |
| 7 Extras | 8 | 7 | 7 | 7 | not measured | 8 | 8 | 2 | 47 |

Strongest, so we must work hardest here:
1. **After the job**: the customer page, and the plant that opens and closes its own tickets. Monitoring is only their word.
2. **Sell**: from the bill to a signed, beautiful offer and a project, in a few clicks. Seen working.
3. **Money**: a payment in 3 clicks, the tax worked out while you look, and a plain reason when something cannot go out. Extras has the same sum, but nearly all of it is their word; the job is one point behind, and its depth of papers, checks and serial numbers is as hard to beat.

Weakest in every part: other countries (1 to 3).
