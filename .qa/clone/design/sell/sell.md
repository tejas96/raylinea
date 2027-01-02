# Sell, and the plan pages: the drawings of part 2

Drawings, not product code. People, companies, makes, numbers and prices are invented. Each `NN-name.html` opens by itself; add `#dark` for dark. `theme.css`, `work.css` and `run.css` are copies from `../run/`, `sell.css` holds the new parts. `-dark.png` is the same page in dark.
One story: Nila Solar in Pune, Tuesday, 2 February 2027. Farhan Qureshi pays ₹4,200 a month, calls, sends photos, gets a quote, a discount and a proposal. Dhruva Solar in Nashik is on day 3 of its trial. Exceptions: 04-history plays on 9 February, 07-connect-broken on 3 February, 10-locked after 6 February.

## 1. The plan
1. **A guess is a wide roof on the line.** Each answer makes it narrower, until it is almost one price. Nobody has to understand "±12%".
2. The headline of the quick quote is the sentence to say aloud: "Tell Farhan: between … and …, with tax." One field is enough to get it.
3. A ring is our guess, a black pill with a tick is what the customer said. Nothing is asked that does not change the price, and each question says by how much.
4. A tariff is a flight of stairs, and the bill is the area under it. So one sees why the first panels save the most.
5. The catalogue is a real shelf. Solid = your own price, empty outline = a price from our library that you must not promise.
6. A flow is a sentence whose words can be pressed. The board shows the same sentence as an upright line, as thick as the number of people who went along it.
7. Nothing is turned on before it was tried on real customers of last month, and the try sends nothing.
8. A connection is a wire between two names: a gap, red dots where it broke, a green tick when a real test came through.
9. From lead to order is the same line lying down. It gets thinner where people stand still, and they fall to their reasons. What we do not know is written as missing, never as zero.
10. Four plans are four roofs, and only the largest plant decides. A locked function shows the person's own finished work, not an advertisement.

## 2. The screens and their one act
| File | One act | States shown |
|---|---|---|
| 01-quick-india | Send this to Farhan | only the bill is typed; three guesses |
| 01-quick-answer | The same | one answer pressed, range from ₹48,000 to ₹26,000 wide |
| 01-quick-why | Take 6 panels | "why this size?" open: careful and calculated, bill to units, what stops a bigger plant |
| 01-quick-photo | Use these values | photo read, one value not clear, one not needed |
| 01-quick-germany / 01-quick-usa | An Sabine Brandt senden / Send this to Marisol | kWh a year, 0% tax, feed-in on its own line / main panel, no tax credit, loan fee on top |
| 02-quote | Ask Farhan for it (photo of the main board) | one thing missing, three fine; parts open |
| 02-quote-roof | The same | roof typed by hand, the place for the design |
| 02-quote-discount | Ask Meera | 6% off, below the limit |
| 02-quote-yes | Yes, 6% | the owner's side, with "Yes, but 5%" and five like it |
| 02-quote-options | Put 6 panels first | three options side by side |
| 03-parts, 03-price | Ask Voltan | 113 days old, not on the list, library price |
| 03-tariff | They are right | new steps from 1 April |
| 03-tariff-kinds | None: a sheet for the builder | steps, one price, by the hour |
| 04-recipes | See the 7 people | nine sentences, on and off |
| 04-board | Try it on January | one step open, off |
| 04-dry-run | Turn it on | 12 people, what really happened to them |
| 04-history | Call Kavya | one customer, done and still to come |
| 04-phones | Try it on January | list, sentence, one word open, try |
| 05-assistant, -change, -done | Ask / Do it / Undo | answer with picture and sources; before and after; a refusal to write something untrue |
| 05-assistant-may-not, -no-key | Ask Meera for it / Connect it | no right to see it; not connected |
| 06-inbox | Send | four wait for you, five wait for them |
| 06-inbox-handover | Take over | the bot stops, its notes stand beside |
| 06-inbox-not-connected | Open it in my WhatsApp | no company number yet |
| 07-connections, 07-connect-broken | Sign in again | one broke, six messages wait |
| 07-connect-step, 07-connect-test | I pressed "Generate code" / Say who gets them | step 2 of 4; the test is green |
| 08-sales | Ask the 7 | three things missing |
| 09-partner | Send to Nila Solar | customers, money, new customer, its steps, a number we know already |
| 10-plans, 10-plan-change, 10-plan-down | See what changes / Pay ₹62,911 / Zu Basic wechseln | up today, down at the end of the month (German) |
| 10-trial, 10-payment-failed, 10-locked | Choose a plan / Use another card / Take Basic | day 3 of 7; 7 days to mend it; trial over |
| 11-motion | Press Play | eight movements, calm switch |

## 3. Sizes
- Our frame: menu 248, bar 56, content 1118 at 1440. Quick quote: fields 392, answer the rest. Bill field 56 high with `display` inside, answers as pills 32 high.
- Range: 728 wide, slope 45°, 46 high, each later answer 30 higher. Scale is the same for all steps, so narrower means narrower.
- Quote: sections 774, result 288 and always in view. A closed section is 53 high: name 132, its result, where from. Price bar 28 high, and it starts at **our cost**, not at zero.
- Shelf: name 134, parts 164 apart. Panel, inverter and battery are drawn in the size they have beside each other, not to scale. More than 6 in a row: the shelf scrolls sideways or "12 more".
- Board: step 312×58, gap 34, settings 336. Line 0.55 px for a person, at least 2, at most 24 px. Sales line: 1.35 px for a person at 64 leads; the thickest is always 86.
- Assistant 560 wide, over the page. Inbox: list 300, thread 570, customer 312. Under 1280 the customer becomes a button.
- Plans: roofs 24, 46, 74 and 110 high. They show order, not kW, because 100 kW and 10 MW do not fit one scale.
- Phone 390×844: button 72, rows 54 to 92, words 18/26, title 28/34.

## 4. Charts and their colours
| Chart | Colours | Check |
|---|---|---|
| Bill today and with solar | `chart-beside` grey, `chart` blue; careful to calculated as blue outline | blue passes light and dark. Grey is context and is under the chroma floor on purpose; blue against grey is far enough apart for colour-blind eyes (19.8 light, 19.3 dark), both 3:1 on the surface |
| What is left of the price | blue = left, hollow = taken off, ink mark = limit | the mark has words |
| Tariff | blue area, ink stairs | each step has its price |
| Price history | blue, dots after 90 days without a new price | starts at zero |
| From lead to order | ink line, `line-strong` for those who stand still, grey for the largest group | each number is written |
| Source: cost and what stayed | two bars from one zero, hollow = cost not typed | the table is the chart |
| Assistant | blue only, hollow = no source | sum beside each bar |
Each chart needs its figure on hover, press and keyboard, and a table for a screen reader where none stands beside it. The drawings do not show that.

## 5. Rules the pictures follow
- State money stands on its own line, with its condition and its end date. It is never in a price, a saving, or "paid back".
- Two cases: careful and calculated. The range of a price and the range of a saving are two things and never mixed.
- Discount: a person may give 4%. Under 10% left, the button turns into "Ask Meera". Nobody says yes to their own request.
- "Left for us" is never in an option that the customer sees. Sales sees it only if the company allows it.
- The bot says that it is a bot, names no price, and hands over at the first wish. While it has the thread nobody else writes in it.
- A flow stops for a person who answers, says yes or wants no messages. Only from 9:00 to 20:00, one message a day, not on Sunday.
- The assistant does nothing before "Do it", says what it looked at, and sees only what the person may see.
- A partner sees only their own customers, no cost, and never who brought a number first.

## 6. Empty, missing, broken
- No bill yet: the answer side shows the empty line with "Type a bill. You have a price in a second", no zeros and no example.
- Tariff unknown: ask for the price of one unit. Photo not readable: the field opens with the cursor in it.
- No own price for a part: the quote may be made, not sent. Price older than 90 days: a warning, not a stop. Part not on the list: a stop for homes that want state money.
- First month without data: 04-dry-run says "No proposal went out in January" and offers the last 90 days.
- No key: the button for the assistant stays, search works without it. No answer from it in 20 seconds: say so, keep the question.
- Source with under 10 leads: no verdict on it. Google cost missing: "cost missing", and a button to type it.
- Partner without network: the customer waits on the phone, one line says so.
- Payment: the bank said no, we try again after 3 and 7 days, then nothing new can go out. All data and all links of customers stay.

## 7. Words
careful, calculated, taken off, left for us, can come later, goes until, stands still, try, turn on, take over, ready words, wait for you, wait for them, sign in again, your price, library price, your largest plant.
Not used: pipeline, funnel, conversion, lead score, margin, SKU, trigger, node, workflow, webhook, API key, churn, upgrade, paywall, "AI-powered". "Push API" and "listener URL" stand only in the picture of the other company's page.

## 8. Movements (11-motion)
| What | How long | Calm |
|---|---|---|
| The range gets narrower after an answer | 850 in-out, sums 180 | new range there, sums change |
| A bar goes to its new length, from the old one | 280 standard | new length |
| The limit changes the button | follows the hand, words 120 | the same |
| A new step opens the line | 280 standard, step 180 | the step is there |
| The try lands on its days | 180 each, 30 apart, 12 at most one by one | all there |
| The test closes the wire, then the tick | 850 in-out, then 180 | whole, with its tick |
| Do it becomes Done and Undo | 120 fade | the same |
| Going up a plan, once after the payment | 1,200 enter | the line is there |
Calm is a fade of 120. Nothing moves because a page opened.

## 9. Tried and thrown away
- A price bar that starts at zero: our cost took 86% of it and the part that matters was a sliver. Its start is written under it.
- Coloured columns for lead to order: five heavy blue boxes that said less than the line.
- The photo of the bill as a full-height column; years in groups under the quick quote; cut names on the shelf.
- "Parts", "Tariffs" and "Sales figures" in the menu: it ran over at 900 high. They are tabs now.
- A free canvas with boxes to drag and wires to pull: an owner who never drew a flow makes none. Steps have one place.
- A lock over a blurred page; four figure tiles on top of Sales figures; a ranking of people.

## 10. Differs from design.md: needs a decision
1. **Menu:** Parts and prices, Tariffs = tabs of Quotes. Sales figures = tab of Leads. Connections, Plan and payment = under Settings.
2. **A bar that does not start at zero** (price, from our cost). It has its start and end in words. Nowhere else.
3. **Line as thick as the number of people:** a new use of the line, only in automations and in lead to order.
4. **Names, sizes and Indian prices of the plans** are the start value of our plan rules and very close to what others in this market use. The owner should say if we keep them or take our own. Nothing on the pages depends on the names.
5. **The assistant** lies over the page and covers the bar. The black button under it cannot be reached while it is open.
6. New parts: RangeRoof, AnswerPills, QuoteSection, PriceBar, PartShelf, TariffStairs, FlowSentence, FlowLine, TryStrip, ChangeCard, SourceList, Wire, StepGuide, PeopleLine, PlanRoofs, DayRow.

## 11. Facts to check before building
- **India:** 18% GST on a battery sold with a plant; 16% duty on power; MSEDCL steps from 1 April 2027; lists I and II and the dates from when they bind; end of the state programme on 31 March 2027; whether power above own use earns ₹2.82.
- **Germany:** the feed-in rate waits for a yes of the EU. Yield of 1,079 kWh for a kWp is one place. **USA:** price for exported power (5.5 ¢) and the main panel rule of this utility.
- **Connections:** the picture of the IndiaMART page is drawn from its help text, not from a real account. How long WhatsApp keeps what came while we were signed out is not proven, so the page promises nothing.
- **Plans:** prices for Germany and the USA, 7 days to mend a payment and the days on which we try again are our proposals.
- 90 days for a price, 4% and 10%, 2 hours to call, 3% for a partner: start values, each company changes its own.
- No native reader has read the German pages. Not drawn: phone sizes of the office pages, other tabs, the price list import, an empty company.

## 12. Missing data
What each answer does to the price (roof, floors, wires), for each market · own price of each part, with day and source · who may give how much · tariff steps with source, day and "checked by" · when a proposal was opened, by link · consent for each way to write · cost of each source in a month · why a lead stands still, as a choice · first call by a partner · for each connection: last sign of life, what waits, who signed in · largest plant on panel size (kWp), for the plan.
