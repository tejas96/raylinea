# Journey 1, the EPC expert and the office person

Who looked: first an EPC expert (300 projects), then the office person who uses it all day.
How: three own companies, made by real clicks in the running app on 2 January 2027. India: owner, admin, sales, project manager, technician (phone 390), accountant, channel partner, all joined by invite links. Germany and USA: one owner each, a shorter day. Pictures: `/tmp/claude-0/s/934884919360/scratchpad/sides1/epc/`.

## Would I pay for it?

**Not yet, but the base is the right one.** Getting in, inviting, switching a person off and finding who changed what are better than what I know from this trade. Three things would stop me in the first week: the app writes a job on the wrong day, a job that I gave can be moved or deleted without a word to me, and it takes a tax number that does not fit my state.

## The findings, worst first

| # | Page | What happened | Why it hurts | The smallest repair | Weight |
|---|---|---|---|---|---|
| 1 | To-dos, the line to type in (IN, DE, US) | "DISCOM inspection **15/1** at 11 am" was saved for **today, 11:00**. Also wrong: `1/15 at 9am` (US) → tomorrow 9:00, `am 15.01.2027 um 9 Uhr` (DE) → today 9:00. "**Day after tomorrow**" → tomorrow, and the title became "Call Joe day after". Without an hour, `15/1` and `31.01.2027` give no day and no warning. "15 Jan", "in 2 days", "übermorgen" and "परसों" are right. | An inspection on the wrong day costs weeks at the grid company. People type 15/1 here, not "15 Jan". | Read the day as the market writes it, in `packages/domain/src/format/day-words.ts`. Add "day after tomorrow" for English (the calendar of the language has no word for it). If a figure looks like a date and is not understood, set **no** day and say so. | must |
| 2 | A to-do that I gave | The technician wrote "customer not at home" and moved my job to tomorrow. Then they **deleted** another job of mine ("gone for everybody"). My bell stayed silent each time. On my home both lines just went away. In the list nothing shows that there is a comment. | The owner believes that the visit was today. Work is lost and nobody knows. | Notices for "commented", "moved" and "deleted" to the giver (and a comment of the giver to the doer). Only the giver, or who manages to-dos, may delete a job that was given (`mayChangeTask`). A comment sign with a count in the list. | must |
| 3 | Company details, tax numbers (IN) | GSTIN `27…` (Maharashtra) with the state **Gujarat** and with the PAN of another company: "All saved". After typing the GSTIN I must still choose the state and type the PAN, though both stand in it. | The state decides CGST + SGST or IGST. Every invoice of journey 4 would carry the wrong tax. | GSTIN first. Fill PAN and state from it (facts: `tells: state, pan`). If they differ, say which one. Same place, US: the check knows that EIN `00-…` and `07-…` were never given out, but no screen asks (`isUnusual` is not used). | must |
| 4 | Channel partner | I can choose the partner for a to-do, also as the one who takes the work of a person who leaves. My home says "Green Dealers has it". Their home says "Nothing waits for you today". Their bell shows it, and a press gives "This page is not for your role". Their only big button "Write a to-do" **does nothing**. | The job lies in a hole, and the partner's first page is a dead button. | Offer only people who may use to-dos, in both lists. Show the button on the home only with that right. | must |
| 5 | Company details, the letterhead | I typed the Handelsregister (DE), the CIN (IN) and the contractor license (US). The letterhead shows none of them, only the tax numbers. There is no field for the managing directors of a GmbH. | Germany: a GmbH letter must carry legal form, seat, court, number and all managing directors (facts, § 35a GmbHG, proven). USA: our facts ask for the license number on quote, contract and ad in California and on the contract in Texas (the California line is marked "search summary", not proven). India: as far as I know the CIN belongs on every letterhead of a company; not in our facts, check it. | A mark "print on" for each number in the pack, read by the letterhead. One field "Managing directors" for Germany. | must |
| 6 | Company details, what the next journeys need | No place for the **bank account or UPI** that a customer pays to. One GSTIN only, though a firm that works in two states has two (as far as I know; ask the tax adviser). One license without an end date and without a state. No number of the vendor registration for the home scheme. | The first proposal and the first invoice stop here. A license that ran out would still stand in the offer. | Before journey 2: a part "How customers pay you" from `payments` of the pack, and a short list "Registrations and licenses" (kind, number, state, valid until). Several GSTINs can come later, but keep the table open for it. | should (must before the first invoice) |
| 7 | Data and limits, "Keep the log for" | Starts at **2 years**, can go down to 1, "older lines are deleted for good". | Invoices must be kept 8 years in Germany and GST books 72 months in India (facts). The proof who changed an invoice would be gone long before. | The pack gives the shortest time for lines about money, papers and their numbers. The choice counts for the rest only. | should (must before journey 4) |
| 8 | To-dos, who may give | Only owner, admin and project manager can give one. The accountant typed "Ask Priya for the delivery note … tomorrow": the line offers only "Tomorrow" and does not say that the job would be their own (typed, not added). Only the opened to-do says "Your role gives to-dos only to you". Sales cannot hand a signed customer to the project manager. Typing "for Priya" as the owner is not understood either. | In a firm of 5 to 20 everybody asks everybody, all day. So they go back to WhatsApp. | Start right "Give to-dos to others" for all office roles (not technician, not partner). Say "only for you" beside the line for the rest. Read "for Priya" and "@Priya". | should |
| 9 | Roles, the start rights | **Sales sees buying prices and can export all leads.** Sales, designer and project manager can delete proposals. The question "Who can delete leads, proposals or payments?" mixes three things, so it says that a designer can delete payments, or so it reads. Sales may "write invoices" and "record payments", but the pages are hidden for them. | The seller who leaves takes prices and customers along. This is a pain that we want to end. | Buying prices and export off for sales at the start. Three questions in place of one. Rights and pages of a role must fit each other. | should |
| 10 | Numbers on papers | `SURYODAYA/26-27/0001` is refused with "Your tax office does not take a number like this". It does not say **16 signs, this one has 20**. Invoices took the same start `QT/…` as quotes, so two papers can carry one number. Germany starts with INV, QT, PRO and CN. | The accountant tries blindly. Two papers with one number are a mess at the audit. | Say the rule with the count. Refuse a series that another kind uses. First letters from the pack (for example RE, AN). | should |
| 11 | Log, one line opened | "Numbers of papers changed: 1 → 188" does **not say which paper**. An address reads "Baner, Pune, GJ, Baner Road, Shop 4, Sai Plaza, 380015", the company numbers stand without names. A deleted to-do shows nothing of who had it. A search for "GSTIN" finds nothing. | "Who changed the invoice number?" is the one question of the auditor, and the line does not answer it. | Name the series as the record. Write the address as the market prints it, each number with its name. Let the search find the names of fields. | should |
| 12 | Accountant | The role "Accounts" opens neither "Numbers on papers" nor the tax numbers. The only way is the right "Change the company", which also opens all the rest. | The accountant is the one who sets the invoice numbers and the GSTIN, at the latest on 1 April. | A right of its own "Tax numbers and numbers on papers", on for Accounts. | should |
| 13 | Forgotten password | "We mail you a link" → after typing: "No mail can go out". The owner hears nothing of it. The link says "works until 2 Jan 2027", but it lives **one hour**. After the new password I must sign in once more. | At 6 pm I send it, at 8 pm it is dead and nobody knows why. | Without mail say at once "ask your company". A notice to owner and admin: "Anita needs a new password", with the button. Write the hour. Sign in after the new password. | should |
| 14 | To-do on the phone | The first job on the home cannot be opened, only "Done" and "Move to tomorrow". To write "gate locked" it takes 3 presses to reach it. A to-do takes **no photo and no file**. | On a roof the photo is the answer. So it goes into a private chat again. | Make the title on the home open the to-do. Add a file with the `FileSend` that is there. | should |
| 15 | Company details (US), time zone | Browser in Chicago, address Austin, Texas. The company stays on **America/New_York**, without a question. | "9:00 AM" rings at 8:00. Other side found it too (`sides-1-first-day.md`, 3). | Take the zone of the device when it lies in the country, and ask when the state does not fit. | should |

## Clicks and typed fields

Counted in the app with the mouse. A field that is filled already is not counted. Three rows are a counted part plus the way there, added by me: new password (2 + Copy), who changed (3 + Settings and Log), the sign in after a new password.

| Job | Clicks | Fields | My word |
|---|---|---|---|
| **Finish what is due today** (from the home) | 1 | 0 | Cannot be better |
| **Write my own to-do** (home, "Write a to-do", Add) | 2 | 1 | Good. With the keyboard 0 clicks: `T`, type, Enter |
| **Give a to-do with day and hour** (page To-dos) | 3 | 1 | Good; 5 clicks by "New" from another page. "for Priya" in the line would save 2 |
| **Say why and move it a day** (phone, from the home) | 6 | 1 | Too many: menu, To-dos, open, send, close, move. With finding 14: 4 |
| **Invite a person and send the link** (from the step on the home, with WhatsApp) | 5 | 2 | Good. The next person also 5. The invited person: 1 click, 1 field |
| *Less often:* | | | |
| Open a company (sign up to home) | 2 | 4 | Very good |
| Company details, India, without logo | 2 | 15 | 2 fields less with PAN and state from the GSTIN |
| Somebody leaves, the work goes to Priya (from Team) | 5 | 0 | Very good |
| Hand the company over (from Team) | 3 | 1 | Right: asks for the password |
| New password for a colleague (from Team, with Copy) | 3 | 0 | The colleague: 2 clicks and 3 fields, because of the second sign in |
| Who changed the company details? (from any page) | 5 | 0 | Good: Settings, Log, Part, Company, the line |

**Typed twice:** PAN and state (they stand in the GSTIN); email and password right after a new password.

## Market facts checked against `facts/`

| Fact | Result |
|---|---|
| GSTIN: 15 signs, check sign | right, wrong sign refused; state and PAN not compared (3) |
| Invoice number India: 16 signs, only letters, digits, `-` and `/`, money year 26-27, next number 188 in the middle of the year | right; `.` and `_` and 17 signs refused; the sentence does not say why (10) |
| PAN, TAN, CIN, Udyam | right shapes taken; wrong ones not tried |
| USt-IdNr. with check digit, spaces and small letters | right; the letterhead shows small letters until a reload, same for the GSTIN |
| Steuernummer | the shape is checked, a wrong check digit was not tried on purpose |
| W-IdNr. | a may-field in the facts; the form does not say so |
| EIN | shape right, impossible beginnings not asked (3) |
| Address: PIN after the town (IN), post code before the town with its 0 kept (DE), "Austin, TX 78704" (US) | right |
| Money, dates, phone: ₹1,25,000 · 125.000 € · $125,000 · 02.01.2027 · Jan 1, 2027 · (512) 555-0147 | right |

## Each person sees only what they may

Sales, project manager, accountant and partner opened company, log, roles and data by the address: all refused, with a clear sentence. A switched-off person was out at once. After the handover the old owner no longer sees "Download all data" and "Delete". One doubt: every colleague, also the technician, sees the sign-in name of everybody and when the boss was "last here". In Germany I would not show "last here" to colleagues (could).

## Three things that must stay

1. **Somebody leaves:** one window, "They are signed out on every device now", and in the same window "Who takes 3 open to-dos?". Name and history stay.
2. **The invite link** with "Copy" and "Send by WhatsApp", the number and the text already in it. The new person types one password and is in. No mail is needed.
3. **Roles in plain words**, "See the app as this role", and a log that puts before and after side by side, with the role that the person had then.

## Not checked

- A to-do that is late for a day, an invite that ran out, the yearly restart of the numbers (needs time to pass). The reminder at the hour came to the minute.
- One person in two companies, two windows at once (another helper repairs that now), the content of the downloaded file, mail (not connected).
- For some minutes api and web were down while the other helper worked. I do not count that. Seen then: one outage shows "The list did not come. Check your internet" **six times** on one page, though the fault was ours (could).
