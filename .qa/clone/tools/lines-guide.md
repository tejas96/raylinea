# From claims to build lines

Goal: each claim of your modules is covered by a feature line that a builder can build from, without seeing the reference product. Nothing is lost.

Read first: `.claude/skills/clone-product/references/lines.md` and `global.md`, `.qa/clone/architecture.md`, `.qa/clone/shape.md`, `.qa/clone/shared.md`, the `facts/` file of your modules, the features that already exist for them. Look at the pictures in `.qa/clone/shots/` only when a claim is not clear (they have numbers and times; the page list `pages.jsonl` helps).

Write one file for each module: `.qa/clone/features/<module>.jsonl`. If it exists, **never delete or renumber a line**: complete the empty fields of the old lines and add new ones at the end.

Each new line, one JSON object in one line:
`{"id":"LEAD-4-001","part":2,"page":"<id from pages.jsonl>","kind":"action","what":"…","detail":"…","found":["T-017","T-018"],"seen":"no","accepted":"owner, 1 Jan 2027","links":[],"ours":"better","why":"…","market":"all","built":null,"checked":null}`

- `id`: `<MODULE>-4-<three digits>`, module in capitals. `part`: 1 door and home, 2 sell, 3 do the job (with stock, purchases, papers, subsidy, survey, schedule), 4 money (payments, invoices, books, expenses, commissions), 5 after the job (portal, service, monitoring), 6 your team (HR), 7 extras (plans, studies for companies, connections, AI extras, marketplace, tutorials).
- `found`: every claim that the line covers. Group claims that are one thing for a person; split when one half could be forgotten. Aim at 1 line for 1 to 3 claims. Every claim id of your modules must stand in some line's `found`. If a claim is really about another module, still cover it here.
- `detail` is what matters: choices, defaults, limits, states and their order, who may do it, what an error says, what happens elsewhere. Use the numbers of `facts/`. Our own design where the how is not known: mark it "guess". Plain words, short. Never the words of the reference.
- `ours`: `keep`, or `better` with a `why` that says what is weak there (slow, hidden, unclear, only India, too many clicks, by hand) and what ours does. `new` with a `why` for what customers need and the reference lacks (Germany, USA, or a real pain): add the good ones, not many. Credit packs and sold credits: `drop`, why starts with `Owner, 1 Jan 2027: no credit packs`. Phone-only app screens: `later`, why starts with `Owner, 28 Dec 2026: web first`. A double: `drop`, why `Same as <id>`. Nothing else may be `later` or `drop`.
- `market`: `"all"`, or a list of ids from `markets.jsonl` that fit. India-only things (subsidy portal, GST, PF …) become the general idea: write how Germany and the USA use it, or that it is out of sight there.
- `page`: an existing page id. If none fits, take the nearest page of the module.
- `links`: leave `[]` for actions, statuses, autos, settings and rights that change another place, and write the effect at the end of `detail` as `Links: dashboard count, customer timeline, …`. Put `["none"]` when it changes nothing elsewhere.
- Old lines with `seen:"no"` or `"part"`: add `"accepted":"owner, 1 Jan 2027"`, `part`, `ours`, `why`, `market`.

Check at the end: `node .claude/skills/clone-product/scripts/check.mjs .qa/clone --module <module>` shows no broken line, and every claim id of your modules is in a `found` (write a small node command for that). Do not touch `claims.jsonl`, `links.jsonl` or another module's file. Edit nothing outside `.qa/clone/features/`. No git commands.

Answer: for each module the number of lines, and at most 10 lines on what a builder must not miss (the real links, the hard rules, the traps).
