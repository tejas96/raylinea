# For every step builder

You are the only helper that writes product code at this moment. You build one step whole: domain, tables, contracts, api, data, screens, words (English only; the other languages are filled later by one helper, except `de`, `hi`, `mr` keys that the check demands: run `pnpm words`).

**Read first, and no more than this:** `.qa/guide.md` (all), `.qa/clone/architecture.md`, `.qa/clone/design.md` (for screens), your journey's plan, your brief, your lines (`node .qa/clone/tools/lines.mjs --part N --module x`), your link rows (`grep` the line ids in `.qa/clone/links.jsonl`), the pains named in the plan, and the one module of the code that is nearest to yours as a pattern.
**The bar is in `.qa/score.md`**, section of your part: the points of the other product, the clicks of its three most common jobs, and "what ours must do to be higher". Count the same jobs in your screens and beat them.
**The lines are the order.** Each one gets built as it is written, or better. A word "guess" in a line is ours: you may choose a simpler way for the same job. If a line cannot be built now, say which and why; never leave half of it on a screen.

**How to build**
- First the domain rules and types, pure. Then one migration. Then contract, api, data, screens. Write many files in one go, check by package, and keep reading short.
- Each action writes its event, and the links of that action work on the same day: the other screens, the timeline, the notice, home, the registries (search, "New", facts, listeners, clock, tiles). If the other side does not exist yet, write the event and its facts, so that the later part only has to listen.
- Market facts from the pack. A screen hides what the market does not have.
- Think of a day of the person who uses it: fewest clicks, one next step, a picture or a plain sentence before a form, defaults that are right nine times of ten, undo in place of "are you sure" where undo is possible.
- Load the skill `frontend-design` before the first edit of a screen and follow all of it. Look at the screens that exist and stay in the same hand.
- Everything is checked on the server too: rights, "only my own", the version, the sums.

**Check before you answer** (this is the proof, not a test suite): walk your own screens in the running app with Playwright at 1440 and, for pages for customers and crews, at 390; a company in India, one in Germany, one in the USA; light and dark; one long name, one empty list, one list with 200 rows; the wrong way (empty, twice, in the wrong order, a person without the right, two people on one record, network off). Open your pictures and judge them hard; repair what you see. Look into the api log for errors.
Then: typecheck of what you touched, `npx biome check` on your files, dependency-cruiser (`pnpm exec depcruise` as in `package.json`), and the static invariants.
Mark each line that truly works: `node .qa/clone/tools/mark.mjs built --where "…" --ids …` (lines and `L-…` rows).

**Leave behind:** api, web and worker running on the last code (tell their job ids). No commit.
**Answer** (short): what works, what does not and why, decisions you made, what the next step must know (names of hooks, services, events, registries), lines not built with the reason, five picture paths.

## Learned from the reviews of journey 1 (do these from the start)
- **Two people, one record**: a save sends only the fields that were changed, with the version that typing began on; a different base is asked about, never overwritten, also for text that was kept on the device. Lists (rights, lines, members) go as changes, not as a whole.
- **Two windows**: each call carries the member id it was drawn for (the transport does it). Do not go round the transport.
- A screen offers an act only when the **same right** that the api checks is there. Take the right's name from one place.
- A server that does not answer is never shown as "it is gone" or "you may not".
- Dates in words, file names and logs are days of the **company's zone**.
- One act on many records makes **one notice**, not thirty.
- Each list query has an index that fits its order; a picker finds people after the hundredth by search.
- Secrets of links stand behind `#`, never in a path or query. A file for download dies after a day.
- Say what a button does: "Mark as done", not "Done". Nothing floats over a form.
- Do not use real-looking phone numbers in tests: a made-up number can belong to somebody. Use the numbers that a country keeps for films and tests where there are some (USA 555-0100 to 0199, Germany 030 23125 xxx), and for India let nothing be sent.
- **A line is built only when every half-sentence of its `detail` works**, and its links show at the other end. The check of journey 1 found 17 of 36 lines that said more than the app did. Read each line again, word for word, before you mark it. If a part waits, leave the line open and say which part.
- A log or timeline entry names the thing itself (which account, from whom to whom, what was tried), never only "something was removed".
