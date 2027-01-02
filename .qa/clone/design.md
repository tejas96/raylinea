# How Raylinea looks, moves and speaks

For every builder of a screen. Root `CLAUDE.md` and `packages/theme` win where this file differs. Pictures: `design/01` to `design/14`, drawn in plain HTML with the real theme values. Their data is made up.

## 1. Point of view

1. Each customer walks one line from Lead to Service, and the app shows that line on every record.
2. The biggest words on a page say what to do next, not what the page is called.
3. The page is one sheet: space and one hairline part things, not boxes.
4. Ink and grey do the work; a colour always tells a fact, and orange means one thing only: **this plant makes power**.
5. Plain words, real names, real numbers: a new person in the office and a fitter on the roof understand it at the first look.

**Never:** a card in a card. A row of equal figure tiles. An icon before each label. All caps. Two facts joined by "·". A gradient. Centred text (button words, and the public column, are the only centred things). Two black buttons in view. A donut, a dial or a smiling drawing. A page that only says "No data". *He* or *she*.

## 2. Page skeletons

Same for all: the frame is `AppFrame`. The page starts `sp-6` under the bar, with `screen-pad-desktop` (32) at the sides, `screen-pad` narrow (20) under `md`. One page has **one primary button**. The bar's "New" is secondary.
Steps of space: in a pair of lines `sp-1`, label to field `sp-2`, field to field `sp-4`, part to part `sp-6`, block to block `sp-12`. Between rows: a hairline `line-soft`, no gap.

**Record page** (customer, project, ticket, order). Pictures 04, 07.
```
| Asha Kulkarni                                 (call)(write)(…)|  title; facts line: body, secondary
| ______________/\________________________o_____________________|  the line, full width, sp-6 under the head
| Lead     Quote       Proposal   Project    Power on   Service |
| Call Asha today. The proposal was            Another day [Call]|  next step: display, max-w-160
| Overview  Timeline  Papers                                    |  Tabs, sp-6 under the next step
| fluid column (talks, steps, rows)   | sp-12 | aside w-80      |  aside: picture r-card, then facts
```
- Head: name and one line of facts. At the end at most three secondary icon buttons; the rest is in "…".
- The aside holds facts only: label `secondary`, value `primary`, label column `w-30`, rows `sp-2` apart. No button there.
- At most seven tabs. Under `lg` the aside comes after the first block of the tab.

**List.** Pictures 11, 13.
```
| 14 papers on the way, 1 came back        (Filter)[New paper]  |  title = a sentence with the counts
| Paper            Project        Where it is        Waiting    |  DataTable: 4 to 6 columns
| Net meter form   Iyer house     (Sent back)                   |  name medium, the rest body
```
- Title and buttons stand on one line, buttons `sm`. Filters are in the `FilterBar` behind "Filter"; the chosen ones show as chips under the title.
- A page about money opens with its sum in `hero`, then one segmented bar (section 9), then groups in the order late, next.
- "New …" is primary only where people come to make one (leads, quotes, payments). Papers, tasks and orders come by themselves: there it is secondary.
- Pressing a row opens the **side panel** for a paper, a payment, a movement, a task; it opens the **page** for a customer, project, quote, ticket, person.

**Side panel** = `SidePanel`, 560 (`form`), 896 (`wide`) for a table or a comparison. Picture 11.
Head: title and what it belongs to, as a link. First block: what is wrong or asked, as a sentence in `heading`, with the facts that prove it. Then what happened. Foot: ghost at the start, one primary at the end. While it is open, the page's own primary button is secondary. Columns under it that no longer fit are hidden, not cut. Under `lg` it is the sheet from below.

**Board** = `Board`. Picture 03. Title and buttons as in a list, then columns `w-72` with a gap of `sp-3`, the last one cut by the window's edge so a person sees it goes on.
A card has three lines: name and face; one line of facts; one line that says how it waits. No price, tag or icon on a card, unless a person sets it in "Fields". Column head: name, count, sum.

**Editor beside its result** (quote, proposal, letter, task rule). Pictures 05, 06, 12.
```
| fields w-84..w-92 | result: fluid                             |
| label, field      | quote: figures on `surface`               |
| one section open  | paper or drawing on `canvas-sunken`       |
| [one act at foot] |                                           |
```
- Fields at the start, result at the end. Only the flow drawing turns it round: drawing first, the chosen step's fields at the end (`w-80`).
- A field changes the result while the person types. What changed is lit for a moment (`info-bg`). No "Calculate" and no "Preview" button.
- Paper stays white in dark. Sections of a paper are an `Accordion`, one open; a section with a problem says it on its closed row ("1 value to check").
- Under `lg`: two tabs, "Fields" and "Result". The act stays at the foot.

**Settings.** Picture 09. Names `w-56` | form `form-max` (fields `max-w-100`) | what it changes, live, on `canvas-sunken`.
It saves while a person types, and one line at the foot says so, with the last change and by whom. No save button, except where a change costs money or sends something. No preview to show? Then the form stays at the start and the rest stays empty.

**Home.** Picture 02. Date as title, the company's line with counts, the first late thing as next step, rows in three groups (Late, Today, With others), aside with at most three things. Each row: what to do, why, how long, one secondary button. Ten rows at most, then "All 34".

**Empty page** (first time). Picture 10. The page's title; the line in `line-strong` with the roof at the part this page belongs to; one sentence in `display` on how the first one comes; one primary button, and a ghost one to bring in what exists. A page outside the line (stock, team) has the sentence and the button without the line. Nothing found by a search or filter: `EmptyScene`, one sentence, "Clear the filter".

**Phone page** (crew, customer, and each page under `md`). Picture 08.
```
| <  Kale house  …            |  bar 56, title in heading
| what is done: rows, ticked  |  text in `reading`, rows `min-h-13`
| THE OPEN STEP: title, one   |
| sentence, its photos        |  one step open at a time
| what comes: rows, secondary |
|-----------------------------|
| 3 photos wait on this phone |  what is not sent yet, always in view
| [ Take a photo of row 2   ] |  one primary, full width, size `prominent`, at the foot
```
- Pad 20. Secondary buttons in pairs side by side, 44 high. A table becomes rows: name, one fact, one value at the end.
- A tick on a crew page means the server has it. Before that the row says "waits on this phone".

**Public page** (`/c/<token>`: status, proposal, invoice; also the door). Pictures 01, 08.
- The company's logo and name at the top, a call button at the end. Our name only as one quiet line at the foot. The company's colour is in its logo and nowhere else.
- First the answer in `hero`, as a sentence ("Your panels go up on Monday at 8:30."), then the line, then the **one** thing we need from the customer, then rows.
- On a wide window: column `panel-w` (560), with the act at the end in `w-80` when there is a price to say yes to; both together are centred.
- The door: form `w-85` at the start, the house drawn with one line, and the sun in `logo-sun`. Under `lg` the house stands below the form if it has at least 220 px there, else only the ground line (seen in the running app: with the line alone the phone had nothing of our work).

## 3. The line

Part `WayLine`. Picture 14 shows every state. One per page, never two sizes together, never inside a card.

| | Full | Phone | In a row |
|---|---|---|---|
| Box | full width, 30 high | full width, 28 high | 72 by 16 |
| Stroke | 3 | 3 | 2 |
| Roof, half width and height | 18, 45° slopes | 15 | 5 |
| Ridge and feet, rounded by | 4 | 4 | 1 |
| Sun, radius | 8 | 7 | 3 |
| Words | names and facts under it | the present name and its fact | the name beside it, `body` |

- **Parts:** six equal columns, start-aligned: Lead, Quote, Proposal, Project, Power on, Service. The line lies 2 above the lower edge of its box; what stands over it may go out of the box. Ends and joins are round.
- **Done:** ink (`accent`). **Present:** the ink goes up and down once and makes a roof: the customer's roof stands there. **To come:** `line-strong`. No dots, ticks or numbers.
- **Names** in `body`, `sp-2` under the line: done `primary`, present medium, to come `tertiary`. **Facts** in `caption` `secondary`: a day, and money where it was decided ("8 Dec, ₹1,92,000"). Late: `danger` words with the number ("2 days longer than usual").
- **Places:** a part starts at its number times a sixth of the width, plus 2. The roof goes from there 18 up and 18 down; its ridge is the middle M.
- **The sun** belongs to Power on. Before: a half ring that sits on the line at M of Power on, stroke 2, `mark-subtle`. Project done and the meter missing: a whole ring beside the ridge, 20 after M and 19 above the line. The plant runs: a full disc in `sun`, in that same place while the roof stands here; in Service at M, its lower edge 7 above the line. A plant that stands still loses the disc and has the ring again.
- **Lost:** the line ends under the present part with a gap and a short upright tick. Nothing is drawn or named after it. Fact: "Lost 2 Jan: too expensive".
- **Press:** a done or present part is a link to its page; the whole column is the target, at least `touch-min` high, with the usual focus ring. A part to come is plain text.
- **Phone:** under the drawing "**Project** since 21 Dec" in `reading` and a chevron. It opens a sheet with the six parts as rows.
- **Row:** in a list of customers or projects only, before the name of the part. Not on board cards: the column already says it.
- **Company line** (home): all ink with the sun, no roof. Under each name the count in `figure` and one fact in `caption`, each a link to that list, filtered.
- **Several jobs:** one line for each job. A `Select` after the customer's name chooses the job. The open one with the oldest wait comes first.
- **Right to left:** the drawing is mirrored. **Spoken:** a list of six with "done", "now", "to come"; the drawing itself is hidden from a screen reader.
- **Long words:** a name or a fact is one line and is cut with a `Tip`. German and Hindi fit at 1000 wide. Under `md` use the phone form.

## 4. The next step

Part `NextStep`, on each record under the line, and on home for the first late thing. `domain/next-step` gives a kind and facts; the sentence is in `i18n`. A screen never makes its own.

- **Words:** first sentence = who does what, when. Second = why, with the number. At most 90 letters in English, two lines. "Call Asha today. The proposal was opened twice yesterday and has no answer yet."
- **A rule or a limit** comes below in `body` `secondary`: "The limit in the rule is 15 days."
- **Look:** `display`, `primary`, `max-w-160` (640), no box, no icon, no label above it. `sp-6` after the line.
- **Button:** primary, `lg`, at the end of the row, centred to the sentence. It does the thing or opens exactly where it is done. Its words repeat the verb of the sentence. One ghost button before it at most, "Another day": it asks for a day and writes it down.
- **Others hold it:** the sentence says who, since when, what is usual. The button asks them ("Open the letter"). Nothing to ask yet? No button: "MSEDCL has had the form for 4 days. 9 is usual."
- **Nothing to do:** one line in `body` `secondary`: "Nothing to do until the visit on 12 March." A lost customer: "Lost 2 Jan: too expensive", with a secondary "Open again".
- **Not allowed:** the person sees the sentence and who can do it, no button: "Meera or an admin must say yes to 6%."
- Under `md`: the sentence, then the button over the full width.

## 5. Type and numbers

| For | Name |
|---|---|
| A customer page's answer; the one sum a page is about | `hero` |
| The next step; the first sentence of an empty page; the door's title | `display` |
| A page's or a panel's title | `title` |
| A figure in an aside or under the company line | `figure` |
| A group, a block, a fact that decides (payback, size) | `heading` |
| Rows, fields, tabs, sentences | `body` |
| A name in a row, a label of a field | `label`, medium |
| A day, a source, a table's head, a unit beside an axis | `caption` |
| All running text on crew and customer pages | `reading` (new: Inter 16/24, −0.01em) |

- One `hero` or one `display` in view, not both. Medium is for names and figures that decide, never for a whole sentence in `body`. A line of text is at most 640 wide.
- Figures in a column: `tabular-nums` (only there, in a `figure` and in a `hero`: in running text it makes the hyphen of "E-Mail" as wide as a digit), at the end of the cell, one form for all (`amountPlain` with `beside`). Money of the day is whole; cents only on papers and in books.
- **Money:** `useFormat()`. Whole on a record ("₹1,92,000"), `compactMoney` on home and column heads ("₹26.4 L", "€1.2M"). Price first with its tax said. A subsidy stands below the price with its condition and is **never taken off it**.
- **Units:** `withUnit`. kW, kWh and kWp keep their letters in all languages. Panel power kWp, inverter kW. One decimal for kWp.
- **Days:** up to 2 days "Today", "Yesterday", "Tomorrow", with the hour. Then "18 Dec"; a year only when it is another one. A wait is in days ("11 days"), never "1w 4d". On papers `longDate`.
- **A number that we worked out** opens its steps when pressed: dotted underline in `line-strong`, `Explainer` with the steps and the source. A missing value is a word ("Not here yet"), never "-", "0" or "N/A".

## 6. Colour

| Name | Means |
|---|---|
| `accent`, `action-primary` | ink: the line, the one button, a chosen thing, how far something is |
| `link`, `focus-ring` | it opens something; it has the keyboard |
| `chart` / `chart-beside` | what the chart is about / what it is compared with |
| `danger` | late, wrong, sent back. Nothing else |
| `warning` | becomes late soon, or a person must check it |
| `success` | a check that passed and that somebody waited for. Not for "normal" |
| `info` | just changed |
| `neutral` | a state with no judgement: draft, paused |
| `sun` (new: `#F06000` light, `#FF6C03` dark) | a plant makes power. Only in the line and on the plant's own page |
| hues ocean, teal, plum | whose face it is |

- **A state is always words.** In a row: plain text if nobody must act ("At MSEDCL"); `Badge` with a tone, an icon and words if it is wrong or ready ("Sent back", "Ready to send"). Most rows have none. No red grounds, rows or borders.
- **Dark:** the same names, chosen values, nothing is turned round. Look at each screen in it. A shadow does not show there: a float needs its `line-soft` edge. Paper and customers' logos keep their own ground.
- `logo-sun` is for the logo and the door. `sun` is its own name, because on each light ground it must reach 3:1.

## 7. Motion

Five movements. Nothing else moves by itself, and nothing moves just because a page opened.

| Movement | When | How |
|---|---|---|
| **The roof walks** | a record comes to its next part while a person looks | ink is drawn behind the roof to the next column, then the words change. `data`, in-out |
| **The sun rises** | a plant gives power for the first time a person sees it; the door, once | the disc comes up from the line and fills. `scene`, enter |
| **It opens in place** | a section, a row, an error, a new line of a list | `Unfold`, `emphasised`. A row that is done closes the same way |
| **It comes from the side** | side panel, sheet, menu on a phone | from the end edge, or from below on a phone. `emphasised`, enter |
| **The number counts on** | a field changed the result | `RollingNumber`; bars go from the old height to the new one. `data`, standard |

Presses, tabs, menus and icons already move in `packages/ui`: add nothing to them.
**Calm** (`useReducedMotion`): all end states at once; only a fade of `fade` stays. No fact is told by motion alone.

## 8. Words

Tone: a good colleague. Short, warm, exact. Say the person's name. Say what is, then what to do. No "please", "oops", "sorry", "successfully", no exclamation mark.
- **Button** = verb and thing: "Send to Asha", "Add a payment". The same verb stays to the end: "Send" → "Sent to Asha". Never "Submit", "OK", "Yes", "Proceed".
- **Names from the market:** grid company, subsidy, tax number, allowed load come from `pack.terms` ("DISCOM", "Netzbetreiber", "utility"). "MSEDCL" is a company's name from the record.
- **One thing, one word:** customer, lead, quote, proposal, project, visit, paper, to collect. "Owner" is the company's owner only; a record is "handled by" somebody.
- **Error** = what happened, then the way out, at the field. What was typed stays.
- **Before something is lost:** the title says what goes, the button repeats it: "Delete the quote of 8 Dec?" "Delete the quote" / "Keep it".

| Bad | Good |
|---|---|
| No data available | A project starts by itself when a customer says yes to a proposal. |
| Invalid input | This number has 14 signs. A GSTIN has 15. |
| Submit | Send the price |
| Status: Pending (DISCOM) | MSEDCL has had the form for 11 days. 9 is usual. |
| Something went wrong. Please try again later. | The photo did not reach us. It is safe on this phone and goes out when you have network. |
| Are you sure you want to proceed? | Take the discount of 6% back? The price goes up to ₹2,04,000. |
| Lead updated successfully! | Saved |
| Net price after subsidy ₹1,14,000 | ₹1,92,000 with tax. A subsidy of ₹78,000 can come later, only if it is approved. |
| You do not have permission | Only Meera and admins can change prices. Ask Meera |
| 3 overdue follow-ups | Call Ravi Deshmukh. Ravi asked for a price 3 days ago and has no answer yet. |

## 9. Charts

The title of a chart is what it shows, as a sentence: "The bill falls from ₹4,200 to ₹480 a month". Only these kinds:
- **Columns** (`ColumnChart`): over time. One series in `chart`, or two: `chart-beside` then `chart`, 2 apart, with a legend at the end of the title row. Bars at most 24 wide, top corners 4, grid in `chart-gridline`, four lines at most, no frame. A figure on press or hover, not on each bar.
- **Past bars** (from `FigureTile`): 12 bars, 4 wide, 2 apart, 28 to 36 high, the last in `chart`. Beside a figure, without axis.
- **One segmented bar:** parts of one sum, 8 high, 2 apart, at most four parts, sum and words under each part. In place of every donut.
- **Ranked bars** (`RankedBars`): things beside each other, with the figure at the end.
- **Wait bar** (`WaitBar`): 4 high. Ink to today, `danger` beyond the usual day, a tick at the usual day, the end is the limit. Words above: "11 days", "limit 15". Only where a limit exists.
- **Progress** (`Progress`): done of all, in ink, with words: "₹1,90,800 of ₹3,18,000".
One scale, from zero. No lines for money, no donut, no dial, no second axis. Each chart has its table for a screen reader.

## 10. Missing parts, in the order the journeys need them

1. **`TopBar` "New"** (1): `MakeNew` becomes secondary. So the page's own act is the only black one.
2. **Theme: `reading` and `sun`** (1): text role Inter 16/24 and the colour of section 6 with its contrast pair (3:1 on `surface`, `canvas`, `canvas-sunken`). Add `reading` to `shadcn/cn.ts` and to `Text`.
3. **`WayLine`** (1): section 3. Kinds `full`, `phone`, `row`, `company`, `empty`; takes parts with name, fact, state, link, and the sun's state.
4. **`NextStep`** (1): section 4. Takes the sentence, a note, one primary act, one ghost act; draws the quiet form without acts.
5. **`FirstPage`** (1): the empty page of section 2, made of `WayLine` `empty` and `NextStep`.
6. **`RecordPage`** (2.1): head, line, next step, tabs, fluid column and aside as slots. It owns all spaces and the change under `lg`.
7. **`FactList`** (2.1): label and value, source behind a press, "Not here yet" with its act, change in place.
8. **`WaitBar`** (2.1): section 9. Also as words only, for cards and rows.
9. **`SplitPage`** (2.3): fields beside a result, foot for the act, tabs under `lg`. Used by quote, proposal, company, rules, letters.
10. **`Derived`** (2.3): a number that opens its steps. Underline, `Explainer` with lines "what, value, source".
11. **`PaperView`** (2.4): a paper on `canvas-sunken`: page number, zoom, paper or phone, and the lit part of the field in hand.
12. **`FlowDrawing`** (2.8): steps on one upright line of 3, a branch leaves at 45°, "+" at each end, counts of the dry run beside it. Picture 12.
13. **`StepCard`** (3.2, 3.5): one check of a crew: title, sentence, photo places with names, state "waits on this phone".
14. **`CrewPage`** (3.2): the phone page of section 2: bar, body, line of unsent things, fixed act.
15. **`DayBoard`** (3.5): crews as rows, days as columns, jobs as bars that can be moved by pointer and keys. No colour by crew.
16. **`NameCheck`** (3.6): one fact as each paper has it, side by side, the odd part underlined in `danger` with words.
17. **`SumBar`** (4.1): the segmented bar of section 9.
18. **`SignalMap`** (2.1, later 5.3): places on a map in ink; a late one in `danger` with its words in the list beside it. Needs a map source: ask the lead first.

## 11. Look at your own pictures: ten questions

Take them at 1440 and 390, in light and dark, with real data, with no data and with one very long name. Each answer must be yes.
1. Can a person who never saw the app say in three seconds what to do next?
2. Is there one black button, or none?
3. Do the biggest words tell something that only this record can say?
4. Is each box, hairline, icon and colour needed? Cover it with a finger: do you miss it?
5. Does everything start on the same line at the start, and do figures end on one line at the end?
6. Is each red thing late or wrong, and does it say so in words with a number?
7. If orange is there, does a plant make power?
8. Does each wait say who holds it, since when, and what is usual?
9. Does it hold in German, in Hindi and with text twice as long, with nothing cut that decides?
10. Did you take one thing away after the first picture?

## New since 2 January (the lead's decisions; they stand above the older text)
Four sets of drawings show the hand at its best, and a builder reads the one of their step first: `design/offer/` (offer and customer page), `design/work/` (papers, template builder, stages, job card), `design/run/` (money, service, plants, team), and the first fourteen pictures. Each has its guide (`offer.md`, `work.md`, `run.md`) with sizes, states, words and movements. What they decided:
- One sentence on top says what to do next and why, with one black button. Nothing floats over a page.
- The line may be the ground of a picture (people under roofs, plants in streets, money on the ground, a hole where it is missing). It is never decoration: it always carries a fact.
- Filled = real, hollow = planned, to come or missing. Shape says it first, colour second.
- Red ground only for a flag on a paper, the hole in the money, and a measured value over its limit.

## Decided on the drawings of selling (`design/sell/`, 2 January 2027)
- Menu: Parts and prices, and Tariffs = tabs of Quotes. Sales figures = tab of Leads. Connections, Plan and payment = in Settings. Inbox under Home.
- A bar that does not start at zero is allowed once: the price bar of the quote (from our cost), with its two ends in words.
- The line may be as thick as the number of people, only in automations and from lead to order.
- The assistant stands beside the page from 1280 wide, and lies over it on smaller ones.
- Plans are called Homes, Business, Industry and Any size. Our own names, in the plan data.
- New parts: RangeRoof, AnswerPills, QuoteSection, PriceBar, PartShelf, TariffStairs, FlowSentence, FlowLine, TryStrip, ChangeCard, SourceList, Wire, StepGuide, PeopleLine, PlanRoofs, DayRow.
