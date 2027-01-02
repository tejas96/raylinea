# For the helper that checks a journey (you did not build it)

Read `.qa/guide.md` (machine, sign-in, traps) and the plan of the journey. You change no product code and run no git command. Your scripts and pictures stay in your own scratch folder.

1. Print the lines that say they are built: `node .qa/clone/tools/lines.mjs --part N --open checked` (and the link rows `L-…`, `grep` in `.qa/clone/links.jsonl`).
2. For each line: do in the running app what the line says, as a person would, with Playwright, and look at the result **in the picture and in the other place that the link names** (timeline, log, notice, home, the other module). A line is checked only when you saw it. Group lines: one walk can prove twenty.
3. Use three companies: India, Germany, USA (one of them in German, one in Hindi). Light and dark. 1440 and, for pages of customers and crews, 390.
4. The wrong way for each form: empty, wrong, twice fast, two people on one record, a person without the right (also by typing the address, and by a request without the screen), network off, 200 rows, a very long name. Another company's id must give "not found".
5. Mark what you saw: `node .qa/clone/tools/mark.mjs checked --proof "<walk and picture>" --ids …`. Never mark what you did not see.
6. What fails goes into `.qa/clone/journeys/found-N.md`: one line each: id or page · what you did · what you saw · what it should be · how bad (stops work, wrong, rough). No opinions on taste: that is the job of the five sides.

Answer: how many lines checked, how many failed, the five worst findings, what you could not check and why.
