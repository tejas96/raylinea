# Journey 1, seen by the UX designer

Looked at on 2 January 2027 in the running app, with three companies made through the door: India (owner, three people who joined, two invited, 19 to-dos), Germany in German, USA on a phone. Sizes 1440, 1024 to 1366, 820 and 390; light and dark; en, de, hi; keyboard alone; calm mode; movements frame by frame.
Pictures: `/tmp/claude-0/s/934884919360/scratchpad/sides1/ux/pics/` (names in brackets).

**In one sentence:** the frame, the door and the words are far above a template, but the thing people do forty times a day (write a to-do, tick it, open it) answers wrongly in three places, and the first hour of a new person is cold.

## Findings, worst first

1. **Home and To-dos, ticking a to-do · must**
   - *What happened:* I pressed the circle. The circle stays empty to the end. Beside it "Move to tomorrow" turns into a spinner, then the row fades. At the end the group under it jumps up 32 px in one frame (`s-vtick`, `s-vtick2`).
   - *Why it hurts:* it looks as if the other button was hit and the work was put off. The one happy moment of the page is missing.
   - *Smallest repair:* the circle fills at the press and stays filled while the row closes. Each button waits only for its own act (`isOut` in `use-task-do.ts` is one answer for both). The space above a group closes together with the group.

2. **The typed line of a to-do · must**
   - *What happened:* "Check the crew for Monday" became "Check the crew for". "Gerüst für Montag bestellen" became "Gerüst für bestellen". A text over 150 signs is cut without a word: "… the whole south roof on M", and its day was lost with it (`tasks-full-page`, `de-tasks`).
   - *Why it hurts:* the to-do no longer says what to do. The person saw the day under the line, but not that words were taken out.
   - *Smallest repair:* take the day out only when it stands with one of the small words (on, by, at …) or alone at an end, and never after another small word ("for", "für"): then set the day and keep the whole text. Say at the field when the text is too long.

3. **Messages cover the main button of the panel · must**
   - *What happened:* write a to-do, then open it from the list. "To-do written" lies over "Done" for 9.9 seconds. After "Save changes" the word "Saved" covered "Done" for all the 6.6 seconds that I measured. The same on the phone (`z-covered`, `z-covered-m`). Several messages pile up, each with a green line that runs.
   - *Why it hurts:* the only black button of the panel cannot be seen or pressed, just after the person did something right.
   - *Smallest repair:* no message when the result is in view (the new row, the saved panel: one quiet word in its foot). Else the message stands above the foot of an open panel. Take the running line away: nothing moves by itself.

4. **Home between 1024 and 1200 wide · must**
   - *What happened:* the big sentence gets 53 px at 1024, 129 at 1100 and 209 at 1180: "Collect / ₹38,400 / from / the / Joshi / family", one word on each line, beside two buttons and a team list (`t-home`, `w-in-1100`).
   - *Why it hurts:* small laptops and tablets lying down are normal in an office. The most important words of the product look broken there.
   - *Smallest repair:* in `NextStep` the buttons go under the sentence when it has less than about 400 px. The list beside the day comes only from 1280.

5. **Company details: is it saved? And the tick in the corner · must**
   - *What happened:* 18 fields in one column for India. "All saved" stands 2,313 px down the page (phone: 2,504; the paper that shows the result: 2,982). The only thing in view that looks like "save" is a big tick in the corner, and it opens the to-dos (`co-mid`, `co-done`, `m-settings-company`). On the phone this tick also stands over rows, counts and "Delete" while one scrolls (`m-me`, `m-settings-log`), and "+" in the bar already does the same.
   - *Why it hurts:* a new owner types the tax number and does not know if it stays. Then the tick is pressed "to save".
   - *Smallest repair:* the saved line stays in view at the foot of the form, as picture 09 has it. Take the corner button away: `T` and "New" do its work. If it must stay: with the word "To-do", and not under `md`.

6. **"Move to tomorrow" on every row · should**
   - *What happened:* four to seven equal buttons under each other on home and in To-dos. They are the loudest thing after the black one. On the phone each takes a line of its own: 121 px for a row in place of 68, so three to-dos fill the screen (`home4-in`, `m-home`, `z-phone-tasks`). In "Given to others" the one fact that counts, who has it, is two letters (`tasks-given`).
   - *Why it hurts:* dull, crowded, and the page tells people to put work off.
   - *Smallest repair:* put it into the "…" of the row (home has none: add it). Keep it beside the first big one only. Write the name under a to-do that somebody else has, as home does.

7. **The first minute of an invited person · should**
   - *What happened:* name, password, "Join", then an empty white page: the date, "Nothing waits for you today.", "Write a to-do" (`joined-venkat`, `joined-sanjay`). No company, no role, nobody's name. "Show me around" is hidden in the menu under their own name.
   - *Why it hurts:* most users of the product come in this way, and they do not learn where they are or what they are here for.
   - *Smallest repair:* the first time, the sentence says: "You are in the team of Suryodaya. Kavita will give you work here", with what the role can do as the note and "Show me around" as the one button. The invite page shows the logo of the company, if it has one.

8. **Log · should**
   - *What happened:* a wall of the same rows: "To-do created", the same name, the same full date thirteen times. What it was about is cut after 20 letters, while the first column stands half empty (`log`). At 390 and at 1024 "Who" and "When" are outside the picture (`m-settings-log`, `t-settings-log`).
   - *Why it hurts:* the page promises "Who changed what, and when", and on a phone it answers neither.
   - *Smallest repair:* group by day ("Today"), only the hour in the row, the widest column for the record. Under `lg` a row of two lines: what and about what, then who and the hour. Team and Log lose their box and "1–1 of 1": one sheet, as Roles already has it.

9. **A day is written in five ways · should**
   - *What happened:* the search shows the raw "2026-12-22" (`search-joshi`). The log: "2 Jan 2027, 06:10", on that same day. Notices: "06:08". Team: "2 minutes ago". Home: "Invited on 2 Jan 2027", also on that day (`bell`, `team-full`, `home4-in`).
   - *Why it hurts:* the raw form looks like a fault, also to a German. The others make one count days that the app knows.
   - *Smallest repair:* the one rule of `design.md` part 5 everywhere: Today, Yesterday with the hour, then "18 Dec", a year only when it is another one. The search first: the api sends the bare day (`task.links.ts`) and the web prints it.

10. **The paper beside the company's details · should**
    - *What happened:* the address takes nine short lines, "Pune" stands twice (town and district), and the page reports two children with the same key. In German long words break in the middle without a hyphen: "Photovoltaikanlage / nbau", "Donaudampfschifffahrtsstra / ße". While one scrolls, the bar cuts off the top of the paper (`co-done`, `de-co`, `co-gst`).
    - *Why it hurts:* this is the first proof that papers of Raylinea look good, and it looks like a label printer.
    - *Smallest repair:* the address in lines as a letter has them (house and street; area; town, code, state), a place once, `hyphens` with the language, a wider address column, and `sp-6` above the paper when it sticks.

11. **The panel of a to-do is a form · should**
    - *What happened:* the head says "To-do". The thing itself stands in a field, then an empty note, "For", day, time, comment (`z-covered`, `sj-task`). "What happened" and "Today" stick together.
    - *Why it hurts:* people open it to read and to finish. The installer with one to-do from the boss gets a form, and "For" in grey.
    - *Smallest repair:* the to-do is the title of the panel and is changed in place. Under it one line: "Today, 16:00. From Kavita". The note field opens at "Add a note". Somebody who may not give work sees the name as text.

12. **The first days lead nowhere by themselves · should**
    - *What happened:* the address is done, and the page says nothing: one must find the way back to Home to see the next step. After the fourth step the line vanishes, and the reward is "Nothing waits for you today." (`corner-added`, `home3-in`). The sentence says "Give your papers an address", the button "Open company details".
    - *Why it hurts:* the best idea of the home page, a company that walks the line, ends without its end.
    - *Smallest repair:* when a step is done, the foot of that page says "Address done. Next: logo and colour". After the last one the line stands once in full ink with "Suryodaya is ready for work". The button repeats the verb: "Add the address".

13. **The company's own mark · should**
    - *What happened:* a wide logo becomes an unreadable line in the small tile of the menu, in place of the clear "SR" (`home4-in`). In dark the logo on "Logo and colour" stands straight on the dark ground, about 2.9 to 1 (`dd-settings-look`). After a logo is set its two buttons slip under the text, out of line.
    - *Why it hurts:* the owner sees this tile all day, and it got worse by adding a logo.
    - *Smallest repair:* a logo more than 1.5 times as wide as high keeps the letters in the menu, in the company's colour. Logos always stand on their own light ground.

14. **Dangerous and main buttons have no fixed place · should**
    - *What happened:* on "You" the words "Delete Suryodaya Rooftop Energy" are a blue link right beside "New company", and "Delete my account" is red below (`e-me`, `m-me`). In the panels for an invite, a role and numbers the black button is first at the start. In the to-do panel and in all dialogs it is last at the end (`inv-empty`, `late-form`, `look-logo`).
    - *Why it hurts:* the hand learns one place and finds another. The worst act of the app looks like a harmless link.
    - *Smallest repair:* take that link away ("Data and limits" has it already). All panels: quiet button at the start, the one black at the end, as `design.md` part 2 says.

15. **Words and small breaks · could**
    - New company: "You then write ₹1,25,000, 2 Jan 2027 and 10 m, and charge GST." Nobody reads that at once; German ends in "MwSt..", English has "charge Sales tax" (`nc-in-full`, `nc-de-full`, `nc-us-full`). Better: "Money as ₹1,25,000, lengths in metres, tax: GST".
    - Forgotten password: the page says "We mail you a link", and after the press "No mail can go out from here yet" (`forgot-sent`). Say it before the person types.
    - GSTIN too short: the red words are the same as the grey hint. Say what is wrong: "This has 12 signs. A GSTIN has 15."
    - Role: an empty field with "Empty is the name it came with" (`role`). Put the name in, and "Back to Sales" beside it.
    - States of India stand in the order of their tax codes, not of the alphabet (`co-state`).
    - Sign-up opened by its address shows the panel on the roof, then takes it away (`s-load`). The page not found is a centred icon, text and button (`p404`), the one screen that looks like a template.

## What must stay
1. **The door.** One line, a house, the sun at the place of the hour, and the panel that lies down on the roof as the company gets its name. It holds in dark, in three languages and on the phone. Nobody else has it.
2. **Home's order.** The date, one sentence with one black button, then Late, Today, With others. In three seconds I knew what to do. Red is only for late, with the number of days.
3. **The plain words for dull things.** "Can … / Cannot …" on a role, "Three questions owners ask", "Day: nothing became 30 Dec 2026", before and after side by side in a log line.

Also good: the whole journey works by keyboard (way to the page first, a clear ring on all I reached, `T`, `G H`, `?`), and calm mode closes rows at once without losing a fact.

## Not checked
A screen reader. Contrast by measure, except the logo in dark. "Look as" and "Work in their place" in use. Two companies for one person. The offline page. Members switched off. The 500 that I saw once on the phone came while another helper was at work; I did not see it again.
