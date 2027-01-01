# From "Links: …" to link rows

Each feature line of the kinds action, status, auto, setting, right must say what it changes in another place. The effect stands at the end of its `detail` as `Links: …`. Turn that into rows, so that a builder builds each link with its action and a checker can test it.

Print your lines: `node .qa/clone/tools/lines.mjs --part <n>`. Only lines with `"links":[]` and one of those five kinds need work. Read `links.jsonl` (rows that exist: reuse them) and `.qa/clone/architecture.md` (event spine: log, timeline, notices, automations all read one event).

Write two files in `.qa/clone/` (not in features/):
- `links-<group>.jsonl`, one row for each **real effect in another place**: `{"id":"L-<GROUP>-001","does":"<the action's line id>","changes":"<the line id of what changes>","how":"what a person sees there, with the value","when":"not tried","tried":"","built":null,"checked":null}`
- `uses-<group>.jsonl`, one row for each feature line of your parts that needs it: `{"id":"LEAD-4-001","links":["L-SELL-001","L-ALL-LOG"]}`

Rules
- A real effect crosses to another screen or module and could be forgotten: stock goes down, a task appears, a due step becomes payable, a board card moves, a customer link stops working, a dashboard number changes. `changes` must be an existing line id: search all feature files for the best one.
- General effects have shared rows that the lead adds; use their ids and write no row: `L-ALL-LOG` (the change stands in the log and on the record's history), `L-ALL-TIMELINE` (on the customer's timeline), `L-ALL-NOTICE` (a notice reaches the right person), `L-ALL-HOME` (home and its figures show it at once), `L-ALL-AUTO` (an automation or task rule can start on it), `L-ALL-RIGHT` (menu, page, search, export and server all obey the right).
- If an action truly changes nothing elsewhere: `["none"]`.
- Aim: at most 2 own rows for an action, only the effects that matter. Quality over number.
- Words short and plain. No name of the reference product needed.
- Check by a small script in your own scratch folder `/tmp/claude-0/s/934884919360/scratchpad/links-<group>/`: every line of your parts with an empty `links` and one of the five kinds stands in `uses`; every id exists; no id twice.
- Touch no other file. No git commands.

Answer: the counts, and at most 8 lines on links between parts that are easy to miss.
