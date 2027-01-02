# Papers, template builder, job card: the drawings of part 3

Nothing here is product code. Each `NN-name.html` opens by itself; add `#dark` for dark. `theme.css` is a copy of our theme's values, `work.css` the parts, `forms/` the blank official pages.

## The plan
1. People in an office know a paper by its look. So the screen shows the real sheet, never a list of file names.
2. The one bold thing is **the flag**: a tab on the edge of a sheet. One flag is one thing to do. A sheet without flags is ready.
3. Red flag: wrong. Ink flag: needed from us. Grey flag: somebody signs here later. No other state has a colour.
4. What we wrote is in pen blue on the form; what the office printed stays black. One sees at once what is ours.
5. Every screen starts with one sentence that says what to do next, and has one black button that does it.
6. Words of a rule are a sentence with words to press, never a form with menus.
7. Waiting is a distance: each pack is a small paper that goes one step each day, toward the line of the usual days.
8. To-dos that wait stand one step down from what blocks them, on a 45° line like our roof.
9. The crew's phone has one big thing on each screen: the gate code, the count, the measured value.
10. Orange is nowhere here: no plant makes power yet.

## The screens and their one act
| File | One act | States shown |
|---|---|---|
| 01-papers | Mend the name | draft, wrong, missing, signed, sent back, accepted |
| 01-pack | Download the pack (panel 560) | all ready, order by hand, number of the office |
| 01-sent | None today: wait, 6 days of 9 usual, 15 at most | sent; came back; accepted |
| 02-paper-name | Write Sathe V. N. on 3 papers | two names, one value missing |
| 02-paper-sign | Sign with the seal | where a value comes from, customer has signed |
| 02-paper-germany | Ask the electrician 3 questions | UI in German, VDE F.9 |
| 02-paper-usa | Put the new number in | fact changed after the paper was made |
| 03-start | Choose a file | 9 ready forms, own file, empty page |
| 03-blanks | Use this one, Enter | 31 of 40 sure, question 1 of 9 |
| 03-letter | Use this letter | 8 blocks, "only if" with its result |
| 03-rules | Ask MSEDCL for the amount | 6 sentences, one answer missing |
| 04-waiting | Open the 3 letters | on time, late, near the limit, reasons, checks |
| 05-stages | Ask Rohan | late, waits, done, not needed any more |
| 05-task-rule | Turn it on | dry run on January, never twice |
| 06-phones-1 | Drive / take photo / next panel | the day, one job, camera, numbers |
| 06-phones-2 | Add to the bill / measure again / finish | extra work, over the limit, end of the day |
| 06-phones-3 | Back to the job / call | no network, number twice, closed gate, Hindi |
| 07-phones-sun | The same | four screens in sunlight |
| 08-motion | Press Play | six movements, calm switch |

## Sizes
- Office: our frame (menu 248, bar 56, page pad 24/32). Editor: words 392, sheet 604 wide on `canvas-sunken`, 150 for flags.
- Pack: 7 sheets of 136, gap 26, flag 12×24. More than 7: wrap to a second row. Below 1100: 4 in a row.
- Editor below 1100: the sheet first, the words as a sheet from below. The flags lose their words and keep the shape.
- Flag in the editor: shape 12×24, words 13/18 beside it. Two flags closer than 26: move the second down and draw a line to its place.
- Phone: button 72, other targets 60, rows 60 to 76, words 18/26, title 28/34, big thing 72/72, pad keys 60 with 8 between.
- Sunlight: pure black on white, all words medium, lines 2 and 3, no grey, wrong = a filled block. Turned on by one press in the menu of the phone; by the light sensor where the phone allows it.

## The sheet
- The blank is the office's own PDF page; values stand at the places of its map (`.qa/papers/maps`), with the same rules as the printed file: middle of the box, 1.15 line, shrink to 6 pt, then it is a flag "does not fit".
- The screen must use the same placing code as the PDF. Two codes will drift, and the office gets another paper than the one on the screen.
- Point at a value or reach it with Tab: who gave it, when, and the way there. On touch: press.
- Zoom fills the width first. Below 13 px of text a press on a value opens it large.

## The blanks: keys
Enter takes the marked answer and goes on. 1 to 5 choose. ↑ ↓ move. Backspace goes one back. Esc stops and keeps all. Ticks that answer one fact are one question: 56 places on this form are 40 blanks. Sure = the same words were confirmed before on a form of this market; all else is a question.

## Movements (08-motion)
| What | How long | Calm |
|---|---|---|
| Flag goes into the sheet, right name appears | 280 standard, name 180 | changed at once |
| Papers slide to one pile | 850 in-out, 40 apart | one pile, fade 120 |
| Frame walks to the next blank | 280 standard | stands there |
| Photo flies to its place, next drawing ready | 280 enter | is there |
| Ground turns red with the last key | 120 | the same |
| Papers go one day on, once each morning | 500 in-out | stand on the new day |
Nothing else moves by itself. Nothing shakes.

## Empty, waiting, broken
- No paper yet: "MSEDCL wants 7 papers when the work is done. They make themselves." with the 7 blank sheets.
- Nobody knows what the office wants: "Bring the form of your grid company" leads to 03-start.
- A sheet loads: a white page of the right size, no spinner. It fails: the sheet stays, one line says what to press.
- A signed paper never changes. A new fact makes version 2, and the old one stays to read.
- No right to private papers: the sheet of the ID card is closed and says who may open it. Only the last 4 digits ever show.
- Two people on one template: the second reads, and sees who writes.

## Words
mend, pack, sheet, flag (never shown as a word), to-do, "ask", "came back", "usual 9 days", "15 days at most", "to make it count", "goes with it", "only if", "somebody writes it by hand". Names of papers: our short name on the shelf, the office's own title on the sheet. Not used: template field, mapping, workflow, compliance, pending, overdue.

## Tried and thrown away
- Coloured badges for five states on each sheet: nobody read them. Only the words under the sheet are left.
- Flags with words inside, in red and orange: louder than the button. Now a small shape, the words beside it.
- The limit of 15 days as a second line in 04: two lines made people ask which one counts.
- A headline above the task rule: it said the same as When, If, Then.
- A bar of 40 steps in the blanks: the flags on the sheet show it already.
- A table of papers, a percent for "ready", a ring, a menu at the foot of the crew's phone.

## Differs from design.md: needs a decision
1. Red ground: the flag (12×24) and the block "Too high" on the phone. design.md has no red grounds. In the sun red words alone cannot be read.
2. Pen blue `#1B2F86` on paper only. It is no value of the theme. Proposal: `paper-ink`, the same in light and dark.
3. A paper stays white in dark.
4. Words of 18, buttons of 72 and the 72 figure on the crew's phone are larger than the phone page of design.md. Proposal: a size set `crew`, only for the job card.
5. The sunlight version is a third look beside light and dark.
6. A headline of the editor is `display` in a column of 392 and may take 3 lines.
7. New parts: Sheet, Flag, NameMatch, PressSentence, DayLanes, TodoStairs, PhotoRow, BigKeys.

## Facts to check before building
- "MSEDCL goes by the name on the bill" is our assumption; it must be a rule in the market pack for each grid company.
- The usual days (9, 21, 12) and the number of papers that came back are invented. The product counts them from the company's own papers, and says nothing before 10 are back.
- "15 days at most" and "6 months after the sanction" come from our notes and the map; they need their source beside them in the pack.
- MSEDCL names no amount for the stamp paper. The form does not name copies or enclosures of the agreement either: those in 03-rules are the company's own choice.
- Whether an office takes a signature made on a phone, or a picture of a seal, differs. "Print it" must always be there. An own letter on two names may have to be a sworn one.
- One signature at the day's end covers the job sheet and the photos. It must not be copied to other papers; each of them asks by itself.
- “HPD” on the work completion report is not explained by MSEDCL. It stays empty and is no flag, until the company knows what to write.
- The order of the 7 papers is a proposal; the map does not state it.
- The Hindi screen was not read by a native reader, the German one neither.

## Missing data
Time of entry and person for each value · the name as on the bill, the ID card and the bank, as three facts · number and day of handing in · reason of each return · usual days for each office and paper · what each photo must show, as a drawing · limits of tests for each market · gate code, parking, who is at home · price list for extra work.

People, companies, numbers and prices are invented. The forms and the offices are real.
