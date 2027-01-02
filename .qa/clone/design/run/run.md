# Money, care and team: the drawings of parts 4, 5 and 6

Drawings, not product code. People, companies, makes, numbers and prices are invented. Each `NN-name.html` opens by itself; add `#dark` for dark. `theme.css` and `work.css` are copies from `../work/`, `run.css` holds the new parts. `-dark.png` is the same page in dark.
All pages of Nila Solar tell one story: Tuesday, 2 February 2027, 13 people, 312 plants.

## 1. The plan
1. **The line is the ground.** What is there stands on it. What is missing is a hole in it, or an empty outline.
2. Each page opens with one sentence that says what to do next and why, and has one black button that does it.
3. Money: the first line says if the month was good, the headline says whom to ask, and the words to send are ready.
4. The week with no money is our roof upside down: a V at 45° under the ground, red, with its sum beside it.
5. Filled = real. Hollow = planned, still to come or missing. This needs no new colour.
6. Each cost names where we know it from, and the source is a link. A sum without a source is not shown as a fact.
7. A plant has four looks, told by shape first. Orange stays for "makes power"; a plant that stands still is the one solid black roof.
8. A ticket is a dip in the ground: the plant goes down, waits, climbs back, and the sun returns.
9. Hours come before pay. Nobody is paid on a guess: a day without hours is an empty red box until somebody fills it.
10. Our app pays only where the market pack knows the rules (India). In Germany and the USA it makes a clean file for the pay office.

## 2. The screens and their one act
| File | One act | States shown |
|---|---|---|
| 01-cash | Send it to Anand (asks Lotus Clinic for ₹2,70,000) | money ends in week 5; sure and likely money |
| 02-profit-project | Ask Shakti Steel for ₹9,200 | planned, spent, still to come |
| 02-profit-all | Ask Arkaya for it (the cracked panel) | one loss; one job not counted yet |
| 03-collect | It is from Sathe house (₹98,010 without a name) | late, stopped by a promise, stopped by our fault |
| 04-invoice-india | Send to Vaidehi, ₹39,204 | all 6 checks fine; CGST and SGST |
| 04-invoice-germany | Enter it and send ("Eintragen und senden") | one value missing; e-invoice |
| 04-invoice-usa | Send to Tessa, $6,439.00 | one thing to look at: a new district rate |
| 05-books | Ask for the 3 papers | missing papers; then one file goes out |
| 06-plants | Send Arif tomorrow | all four looks |
| 06-plant | Send Arif, 9:30 | stands still, two days without power |
| 06-plant-looks | None: a sheet for the builder | four looks, when each starts, whom it tells |
| 07-ticket | Look and send (the claim) | crew on the roof, claim not sent |
| 07-claim | Send Arif on Friday | the maker said yes |
| 07-done | Ask Voltan for it (₹2,400) | closed by itself after one full day of power |
| 08-care | Write to the 17 customers | routes proposed, contracts that end |
| 09-team | Call Ganesh | one person missing, leave to decide |
| 09-hours, 09-hours-narrow | Look at the 7 days | days without hours; names stay at 1024 wide |
| 09-pay-check | Fill the 7 days | 3 people have no hours |
| 09-pay-ready | Yes, pay them on Friday | complete, and the bank has enough |
| 09-payslip | Send to Ganesh | less than last month, with the reason |
| 09-pay-germany / 09-pay-usa | Send to the pay office / count them as overtime | file complete / 2 days to decide |
| 10-phones-1 | Start work / ask / (read) / send | check-in, leave, payslip, expense |
| 10-phones-2 | The same | too far away, no network, leave answered, day ends |
| 07-phones-customer | Say how it went | what the customer reads, three times |
| 11-motion | Press Play | six movements, calm switch |

## 3. Sizes
- Our frame: menu 248, bar 56, content 1118 at 1440. Headline `display` 24/32, name of a record `title` 20/26, groups `heading` 15/20.
- Cash: columns 24 wide, 14 of them on the same grid as the table under them (118 + 14 columns), so each column stands over its figures.
- Profit bar 28 high, parts 2 apart. All projects: bar from one zero line, loss to the left, a tick at the plan.
- To collect: name 200, days 500 (26 days), number of days 72, next step, sum 100. Steps on day 1, 7 and 14.
- Invoice, claim, payslip: words 392, paper on `canvas-sunken`. A4 794×1123 or Letter 816×1056, scaled, flags 12×24 on its edge.
- Plants: a street is 50 high, name 128, roofs on 990. Small roof = small plant. Above about 50 plants in one area the street wraps.
- Curve: 210 high, 0 to 5 kW, three days of equal width.
- Care: 8:30 to 17:30 on 900; distance on the line is time, not km.
- Team today: roof = people × 38 + 72 wide, 45°. Hours: names 176, 31 days of 26, rows 40. Names are `position: sticky`.
- Phone 390×844: button 72 high, rows 54 to 84, words 18/26, title 28/34, big number 72/72.

## 4. Charts and their colours
| Chart | Colours | Check |
|---|---|---|
| Money in the bank, by week | `chart` blue; below zero `danger` | the V hangs under the line, so it reads without colour |
| Planned against real | `chart-beside` grey = spent, hollow = to come, `chart` = left | blue and grey pass for colour-blind eyes and contrast, light and dark |
| What moved it | grey = cost more, blue = cost less, both from one line | side and sign say the same |
| To collect | `danger`, `chart`, `chart-beside`, words under each part | three parts at most |
| Curve | blue line on a grey band at 36% | no second axis, zero is the ground |
| Streets | thin grey roof with small `sun` disc; ink roof with half disc; dashed; solid ink | seen in grey and as a red-green blind eye: four shapes stay apart |
Cash stands on its own table. Each other chart needs one for a screen reader, and all need a figure on hover or press: the drawings do not show that.

## 5. When a plant gets which look
- **Too little:** 11% or more under the expected band on 3 clear days, and the plants near by are fine. Opens a ticket with the likely reason.
- **Stands still:** sun for 20 minutes, the inverter answers, no power. Ticket and message to the customer in the same minute.
- **No data:** 24 hours of silence: the customer gets the router steps. After 4 days a ticket. The line in the curve ends, it never falls to zero.
- **No alarm** at night, under snow, when the maker's cloud is down, when the grid is off, or while our crew works there.
These limits are our proposal, not measured. Keep them in one place, for each company to change.

## 6. Empty, missing, broken
- No bank connected: Cash shows what we billed and what we owe, and the headline asks to bring the first bank file. No column is drawn.
- A cost without a bill: "Not counted yet", with "Left at most ₹58,400" and a button that asks for the bill. Never a zero.
- "Sure" money is billed and has a day the payer keeps. The rest is likely. Lotus Clinic and Deshpande house are not counted at all.
- A payment without a likely owner: the same place says "We do not know who sent ₹…", with a search in place of the black button.
- Two debts of the same sum: show both, with no black button. Never guess between two.
- No expected value for a plant (no roof data): the curve has no band and the page says so; it can only be "no data" or "stands still".
- No network on the phone: the time counts as pressed, one line says it waits on this phone. Too far away: the person can go closer, name another place, or start there with a photo.
- No right to see pay: the tab is not there. A person sees only their own payslip.
- After the 3 papers are in, 05-books has one act left: send the file. After that it says who got it and when.

## 7. Words
comes, goes, left, sure, still to come, to collect, late, asked, promised, stopped, stands still, makes too little, sends no data, care visit, hours over, taken off, to the bank, "where we know it from". A pay code or a tax name stays as the office writes it (PF, ESI, GSTIN, USt).
Not used: receivables, ageing, dunning, accrual, margin, downtime, fault event, SLA, regularisation, LOP, payroll run.

## 8. Movements (11-motion)
| What | How long | Calm |
|---|---|---|
| The hole closes: ground first, then the column | 850 in-out | the column is there, the words change |
| A payment lies down on its debt, the reminder stops | 280 standard | "Paid today" is there |
| The sun comes back, once for each person who looks | 1,200 enter | line whole, sun there |
| A stop changes its place, by pointer or arrow keys | 280 standard | new order at once |
| One yes for 13 people: a tick for each | 180 each, 30 apart | all ticks at once |
| Work starts: the circle closes, the button becomes the time | 280 standard, one buzz | the button has changed |
Calm is a fade of 120. Nothing else moves by itself.

## 9. Tried and thrown away
- A second, lighter grey for "still to come": it failed the colour check beside the first grey. Hollow says it better.
- Red for a plant that stands still: too close to orange, worst in dark. Now solid ink, red only in the words.
- A red line in the curve where the plant stopped: the drop shows it.
- A drawn connector between payment and debt: two short strokes with "The same sum" are enough.
- "Phone last seen at 21:40" beside a missing person: we promise to see the place only at start and end.
- Four figure tiles on top of Cash; a donut of costs; a menu entry "Costs" (it is a part of Profit).

## 10. Differs from design.md: needs a decision
1. **Menu:** Money = Cash, To collect, Profit, Books. Care = Service, Plants. Team stands at the foot, above Settings.
2. **A line chart:** section 9 has none. Proposal: one kind, "curve in its expected band", only for power.
3. **`sun` on lists:** section 6 allows it in the line and on the plant's page. Here also on Plants, the ticket and the customer's phone. It still means only "makes power".
4. **The hole** (V under the ground) is a new mark, only for money that is not there.
5. **Bars of 28** on the profit page; section 9 says 8 for a segmented bar.
6. **Hollow** as the sign for planned, to come and missing.
7. A record page shows `title` (its name) and `display` (what to do) together.
8. New parts: Ground, CostBar, MessageReady, ReminderLane, PlantRoof, Street, BandCurve, DipLine, RouteLine, CrewRoofs, HoursTable, CheckList, PaperStack.

## 11. Facts to check before building
- **India:** HSN 8541 and SAC 9954; the 70/30 split at 5% and 18%; PF as a duty from 20 people and ESI from 10 (Nila Solar has 13, so PF is by choice); the values of ESI and professional tax, which our pack marks as unproven; the ₹10,000 cash rule.
- **Germany:** whether the buyer's e-mail must be in the file for each kind of e-invoice; 0% up to 30 kWp and 19% for care in one invoice; the file format of the pay office.
- **USA:** the district rate is invented; whether California's rule of 8 hours a day holds for people of an Arizona company who work there; which lines are taxed.
- ₹7.6 for a kWh, 1,214 kW together, the usual days and the chance that a customer pays late are invented. The product needs its own source for each.
- Reading the place of a person at work needs their consent and differs by country. No lawyer has looked at the words.
- The German screens were not read by a native reader. Hindi and Marathi are only a switch on the payslip, not drawn.
- Not drawn: the map of Plants (it needs a map source), the tabs Leave, Contracts and Claims, phone sizes of the office pages.

## 12. Missing data
Bank lines with payer text · day each customer usually pays · hours by job, from check-in · planned cost for each cost group · serial number of each part with supplier's bill and day of start · expected power by hour from roof and weather · state of the maker's cloud · guarantee terms and claim address of each maker · travel time between stops · leave left · pay parts for each person · number of each person at the pay office.
