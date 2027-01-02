# The offer, and the customer's page behind the link

Drawings, not product code. All people, companies, makes and numbers are invented. `design.md` and `packages/theme` win where this differs; the differences are in section 11.
HTML: `line-pune-en`, `line-pune-hi`, `photo-kassel-de`, `photo-without-photo`, `figures-phoenix-us`, `figures-company-in`, `phone-1` to `phone-6`, `charts`, `motion` (press "Play it"), `test-colour-and-logo`. Pictures `00` to `16`; each paper page alone in `pages/`.

## 1. The plan

One question = one page. Its title is the answer, in the customer's words. Under it stands the proof.
One line runs through all: on paper it is the ground, in the photo look it cuts the picture, on the phone it shows where you read. At the end you sign on it. After the yes it becomes the way of the job.
Every money or power figure has two cases with the same two names everywhere: **careful** and **calculated**. Nowhere one sure number.

| Look | For | What leads | Boldness is spent on |
|---|---|---|---|
| **Line** | a family | type and the line | the line at one height (566 of 1123) on all ten pages, see picture 03 |
| **Photo** | a family with a good photo | their own roof | the paper rises into the picture as a roof, which walks to the right page by page |
| **Figures** | companies, people who compare | page one decides, later pages prove | "Proof: page 3" beside each figure; the chart stands on its own table, column on column |

## 2. Sizes

| | Line | Photo | Figures |
|---|---|---|---|
| Side margin | 72 | 56 | 48 |
| Title, first page / others | 44/50, 32/39 | 36/42, 28/34 | 27/33, 20/26 |
| Text | 13/20, lists 14 to 15 | 13/20 | 11.5/16, long tables 10.5/14 |
| Foot | 10.5, `text-tertiary` | same | same |

A4 794 x 1123, Letter 816 x 1056, in CSS px at 96 dpi. Letter is laid out for itself, never a scaled A4. Keep 30 px free at each edge; only pictures and the line go out of the page.
Geist for titles and large figures, Inter for the rest, Noto Sans Devanagari for Hindi: tracking 0, titles about 7% smaller, lines 20% higher. Weights 400 and 500. Only a text that the law wants bold is 700.

## 3. Order of the pages

| The customer asks | Line (10) | Photo (9) | Figures, home (7) | Figures, company (4) |
|---|---|---|---|---|
| What do I get? | 1 | 1, 2 | 1, 2 | 1, 3 |
| What does it cost, when do I pay? | 2 | 4 | 1, 2 | 1, 3 |
| How much power? | 3 | 3 (day), 6 (months) | 3 | 3 |
| What do I save, how sure is it? | 4 | 5 | 1, 4 | 1, 2 |
| State money | 5 | 6 | 2 | none here |
| What is on my roof, guarantee | 6 | 2, 3 | 2 | 3 |
| What next, how long? | 7 | 7 | 5 | 1, 3 |
| Who are you? | 8 | 7, 9 | 5 | 4 |
| What do you assume, not in the price, good to know | 9 and 2 | 8 and 4 | 5 and 2 | 4 |
| Sign | 10 | 9 | 6, form on 7 | foot of 1 |

A market pack can add pages (the US form on page 7, the German annex). It never changes the order.
A page whose question has no answer in this market is left out, and the page numbers follow.

## 4. The company's colour and logo

- The pure colour is in the logo and nowhere else. Not in text, buttons, charts or lines.
- The panels in our drawings wear a **deep step** of it: same hue, OKLCH lightness 0.30, chroma at most 0.045; cell lines 0.43 and 0.045. Lime becomes dark olive glass, pink dark plum (picture 16). On dark screens a lighter step, as in `phone-1`.
- Logo: always on white, at most 40 high and 240 wide (Figures 26 high). A wide logo is 60% of that height, so that all logos have about the same area. The name stands beside it only if the logo does not hold it.
- Orange only when this plant makes power. An offer has a grey half ring where the sun will be.

## 5. Charts

- Blue is from your roof, grey is what it is compared with. Full blue: careful. Light blue: the part that only comes if it goes as calculated.

| | now / careful | through the battery | sent out / more | grid / still to earn back | lighter grey |
|---|---|---|---|---|---|
| light | `#0F67E0` | `#083E8C` | `#8DB8F5` | `#8A8A8A` | `#C9C9C9` |
| dark | `#297CEF` | `#A9CCFF` | `#24508F` | `#747474` | `#454546` |

- Checked with the dataviz script: the blue steps pass as an ordered ramp, also for colour-blind eyes. Printed in grey they stay apart (picture 14, right).
- Columns only. Money: what is missing hangs under the ground, what is earned stands on it. The ground makes a roof between the two payback years.
- Title = the answer. Key above the chart, left. Numbers: the first and the last column and the axis, not every column. One axis, from zero. 1.5 px of paper between two parts of a column.
- Money that is not sure is a dashed, empty column (Line, page 5). Never taken off the price, never in the payback. Its own case where it decides: "Ohne Vergütung", page 5 of Photo.
- "What moves the result" (Figures): one bar for each doubt, all on one scale of years.
- On a phone: the same chart at 350 wide, months as one letter. Press a column: month, both numbers. Every chart has its table one tap away ("How we worked it out").

## 6. When data is missing

| Missing | Line | Photo | Figures |
|---|---|---|---|
| Photo of the roof | not used | the home's own roof plan, huge, in the deep colour (picture 05) | not used |
| Photo after the work | not used | leave page 2's picture, show the plan; say "drawn", never a made photo without that word | not used |
| Roof plan | page 6 keeps the table, no drawing | panels in their rows, without roof edges | the same |
| Use by month | the year as two columns, and "We know your use for the year only" | the same | the month table has no "You use" row |
| Hour values | no day chart; the text stays | the same | the same |
| State money unknown | "We do not know yet. We write to you by …", no number | the same | the same |
| Finance | no word about it | the same | the table keeps the cash column alone |
| Finished homes near by | years and number of roofs, no distance | no address offer | the same |
| Logo | the name in Geist 500, 19 px | the same | the same |
| Only one case can be worked out | do not send: "The careful case is missing" on the editor's closed row | the same | the same |

## 7. The page on the phone

- 390 wide, pad 20, text 16/24, hero 32/39. **One structure for all looks.** Only the opening differs: the drawn house, the photo, or the two cases with the money chart.
- Order as on paper. Long lists are closed rows with a count ("What is not in the price: 4 things"). Nothing that costs money or can stop the plan is only behind a row: power cut, dust and fixed charge stand open.
- At the foot, always: price, "Ask", "Say yes". The price is that of the chosen option.
- Options: rows with a round mark, two or three, never four. What it means for the bill comes before kWp. At most one is suggested, with the reason.
- A question belongs to a part ("About: What you pay"). An answer that changes the offer makes a new version and says what changed.
- The yes: five lines (what, how you pay, what is not sure, until when you can step back, when we come) → ticks from the market pack → sign by finger or typed name → "We order on 23 January", one thing to do, the signed paper.
- German offer: after the yes the page has "Vertrag widerrufen" until the last day; one step, then a receipt by e-mail.
- Ended offer: one sentence, "Ask for it again". The old one stays readable.
- From 1024: column 560, and 320 beside it for price and yes, sticky. No bar at the foot.

## 8. The customer's page while the job runs

- First words: who has the job, since when, what the limit is. Then the line, then the one thing we need, or "Nothing to do for you" and who acts next, when.
- Then rows: next date, paid, papers, state money, photos.
- Names for the customer: Your yes, Papers, On the roof, Meter, Power on, Care.
- When the plant runs: today's power, then each month against the range of the offer. A month under the range says why and who looks at it.

## 9. Movement (`motion.html`, picture 15)

| What | When | How long | Calm |
|---|---|---|---|
| The line draws the house, panels land | first opening on this device, once | 1200: line 750 in-out, panels 240 each, 50 apart, enter | the finished house |
| Panels land or leave, price counts on, columns change height | another option | 850, standard | new numbers at once |
| The roof walks with the reading | scrolling; a tap on a part | tied to the finger; 850 in-out | jumps to the part |
| The signed line becomes the way | the server has the yes, not before | 850, in-out | the next page at once |
| The half ring rises and turns orange | first power, once | 1200, enter | the full sun |

Calm = the end state and a fade of 120. Charts do not grow when they come into view. Paper never moves: print always takes the end state.

## 10. Tried and thrown away

- One big percent or "you save" figure in a ring on the cover: says less than the sentence, and sounds sure.
- The company's colour on titles, bars and buttons: lime and pink made each page unreadable, and blue bars then lied about meaning. Also a stronger tint on the panels: a red company got a brick-brown roof.
- All 41 finished homes within 5 km as small roofs: a saw-tooth. Nine within 2 km, each with its true distance, can be read.
- Payment columns 150 wide, all black: as heavy as a warning. Now 56.
- Logo and title on the photo: fails on a bright sky. All words stand on paper.
- A line with a roof above each part of the phone page: eight lines. One line that stays and walks is enough.
- A cost figure with the state money taken off; the word "sure" for the careful case; "what we promised" for the range: each says more than we know.

## 11. For the builder

**Differs from `design.md`, please decide:** the customer's line has its own six names; the first opening moves by itself once; the public page has a bar with price and two buttons; bold 700 for US notices.

**Open. Not proven by our facts, a lawyer or the company must check:**
- German order button: § 312j BGB probably wants "zahlungspflichtig bestellen" in place of "Ja sagen" on the last button. The Widerruf box here is a short form; the full legal text must be printed from the pack.
- US: the wording of the cancellation notice and form, the fire setback, wind speed, licence class and Arizona's own tax credit are from general knowledge, not from `pack-us.md`. Arizona notices beside the federal one: not checked.
- The tax on the battery in option 3 (18%) and the price of that option.
- The Hindi was not read by a native reader.
- Statutory texts are data of the market pack with a source and a date, never words of a template.

**Watch:** sums on paper come from one calculation; round only when you print, and let the rows add up to the total. Print from the same HTML with `print-color-adjust: exact`. Photos at 200 dpi for the printed width (A4 full width: 1650 px). Keep a table row, a title and its first lines, and the signature block together over a page break. Test each look with the longest German title, Hindi, no photo and a 430 wide logo.
