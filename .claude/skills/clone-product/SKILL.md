---
name: clone-product
description: How we rebuild the whole reference product (PitchSun) as Raylinea with no feature and no link between modules lost, its weak parts made better, and every country served, not only India. Use it in every session that studies PitchSun, writes or reads the feature list in `.qa/clone/`, plans or builds a module or a customer journey of the new app, or checks what was built against the list. Use it also when the owner says "clone", "start the clone", "next module", "next journey", "what is left" or "did we miss something", even if they do not name the skill.
---

# Clone the whole product, lose nothing, make it better, make it global

The reference product has about 55 menu pages, 29 apps, 153 lessons, 51 rights and 117 groups of words in its code. No session can hold that in its head, and a session that tries says "done" too early. So the truth lives in files, a script counts it, and the one who builds never ticks their own work.

Four promises to the owner, and what keeps each one:

| Promise | What keeps it |
|---|---|
| No feature is lost | Three different ways to look (the code, the pages, the people), and every outside claim (lesson, app, price table, website, menu page, word group) points to a line of the list |
| No link between modules is lost | After each real action, look at every place it can reach, and write a link line |
| No bug or weak screen comes along | Each line says `keep` or `better`, with our answer |
| It works in every country | Each country fact becomes a general idea, tried on three markets |

`CLAUDE.md` of the repository still rules how we design, code, prove and merge. This skill does not repeat it. The owner's word is above both.

## Where the truth lives

`.qa/clone/` in the redesign folder. Git ignores it there, because the repository is public. It is its own small git repository with no remote, so a bad edit can be undone. Never copy its text, the reference's name or its pictures into a tracked file, a commit or a PR.

| File | One line is |
|---|---|
| `STATUS.md` | Where we are, the next step, what waits for the owner. Read first, write last |
| `pages.jsonl` | One page, tab, dialog or paper of the reference |
| `claims.jsonl` | One thing the reference says it can do: a lesson title, an app's bullet, a price line, a sentence on its website |
| `features/<module>.jsonl` | One feature: the smallest thing a person can use, see or be stopped by |
| `links.jsonl` | One effect of a feature on another place |
| `markets.jsonl` | One country fact, as a general idea |
| `shared.md` | Facts of the whole product: rights, roles, statuses, word groups, pages that no menu shows |
| `faults.md` | What the checker found wrong in our app, open until it is fixed |

The fields, with examples, are in `references/lines.md`. Read it before you write a line.

`node <this skill>/scripts/check.mjs .qa/clone` finds broken and missing lines and prints the counts. In the first session make the folder: `mkdir -p .qa/clone/features && git -C .qa/clone init`. Run the script at the start and the end of each session, and put its counts in `STATUS.md`. Say a number to the owner only from this script.

**Nobody deletes a line.** A wrong or double one gets `drop`, with `Wrong: …` or `Same as <id>`. Else a lost feature looks like a clean list. The script finds deleted lines in the history.

**Seen is not the same as read.** A lesson or a code file says that a thing exists; only the app shows how it works. Each line says which one it was (`seen`), and the script counts the difference.

**Who may write what.** Walkers add lines. The judge fills `ours`, `why` and `market`. The builder fills `built`. Only the checker fills `checked`.

## The stages

Do them in order. `STATUS.md` says which one is on. Each ends with the script and a commit in `.qa/clone/`.

### 1. Map: how big is it?
Collect every page and every claim before you study one of them. This is the yardstick for all that follows, so it comes first. Fill `pages.jsonl` and `claims.jsonl` from:
- **the app**: the menu to its end, the "Create" menu, the search palette, the settings, the marketplace (each bullet), the title of every lesson;
- **the words file** in its code: one file holds every label and message, in groups. Each function that a group names is a claim. About 30 groups named a function that no menu shows (1 Jan 2027), so this is the best list of what we could miss. `references/deep.md` says how to find it. The file with the **rights** belongs here too: the whole table goes into `shared.md`, and each right is a claim;
- **the official website**: every address in `pitchsun.com/sitemap.xml`. The product pages and the whole price table are claims. The calculator and the guides explain the maths and the real steps of the work: note the facts for the walk, and give each its page address. There is no separate documents site (looked on 1 Jan 2027); look again each time you map.

**A head start** from the test of this skill, in `.qa/clone-skill/test/`: `site/` (202 claims and the facts of the website), `c/shared.md` (rights, roles, word groups, hidden addresses), `a/` and `c/` (page walk and code walk of stock). Bring them into `.qa/clone/` in the form of `lines.md` (the old letters A and C are `pages` and `code`), and do not study the same again. Stock still needs its walk by people.

What a company says in public and what its app does are not the same. A claim that the app does not keep is still a line for us: `new`, if customers need it.

### 2. Walk each module three times, each time in another way
The same way twice finds the same things. In our test on one module the code walk wrote 150 lines and the page walk 87; more than half of the code walk's lines were not in the page walk's list, and the page walk had some that the code did not show. So do all three, in this order:

1. **code**: read what the browser got for the module's pages. It is quick, and it tells the next walk what to look for. `references/deep.md`.
2. **pages**: open each page in all its states and use each control, with the lines of walk 1 in hand. Each of them becomes *seen*, or its `detail` says why not. Write what the code did not say. `references/walk.md`.
3. **people**: a new agent that has **not** read the lines plays each person (owner, sales, designer, installer, accountant, HR, customer, partner) through their day. `references/walk.md`.

### 3. Merge
Same feature = one line, with all walks in `found`. Look again in the app at what only one walk found. If walk 3 gave a module new lines, look once more in another way, until a look adds nothing.

### 4. Links
Run whole journeys with test data, from first enquiry to service after handover. After each action look at every place it can reach, and write what changed there. `references/walk.md` has the places.

### 5. Judge
For each line that somebody **saw working** choose `ours`. A line that nobody saw stays empty, and goes back to a walk:
- `keep`: the same function, in our design.
- `better`: same function, but theirs is a bug, slow, hidden, unclear, too long or only for one country. `why` says what is wrong and what ours does. **Better may change how it works. It never loses what it does.**
- `new`: theirs has nothing, but our customers need it (most come from other countries).
- `studio`: it belongs to the design tool. See below.
- `later` or `drop`: only with the owner's yes, noted in `why` (not for a wrong or double line). Phone-only screens are `later` (owner, 28 Dec 2026: web first).

Then make each country fact general. `references/global.md` says how. Do not skip it: the reference is made for India only, so a faithful copy is the wrong product.

**Their design tool is not cloned** (owner, 1 Jan 2027). Ours is ready: a separate app that plugs into this one. So do not walk the inside of their designer. Its pages, lessons and word groups get `"ours": "studio"` in the map, and the script leaves them out. What we do need is the **plug**, and it is easy to forget, because it sits in other modules: everything that goes into the designer (customer, address, bill, products, prices) and everything that comes out and is used elsewhere (size, panels, parts list, yearly energy, pictures, drawings, "design changed after the quote"). Write each as a normal line and link of the module that gives or takes it. What our studio takes and gives is in section 5 of `.qa/clone/outside/studio-app-plan.md` (read only, another session works there). Compare each line with it. That plan also lets our studio make the proposal, its price and the customer's link. The owner spoke only of the design tool, so walk their quote and proposal modules in full like any other, and at this stage ask the owner which app keeps which part. If a module needs something that the plug does not have, tell the owner.

### 6. Shape and order
From the links, draw the shared base: the records that many modules use (company, person, customer, site, project, money, file, task, event). Build these once. Then order the journeys so that each one stands on what is already there. Write both in `.qa/clone/shape.md`.

**Stop here.** Show the owner the size, the `later` and `drop` lines, and the order. Building starts only when they say "start" in plain words. An order about how to work is not a start. Once they say it, go on without waiting for a yes, except for what `CLAUDE.md` leaves to the owner.

### 7. Build one journey, then check it
A journey crosses modules (enquiry → quote → signed proposal → project). That is how links get built and not left "for later". `references/build.md` says how to build, and how the checker works. One journey per session keeps the head clear.

### 8. Last compare
Map the reference again, because it changes each week. New pages and claims get lines. The clone is done when `check.mjs --done` passes and a new walk by people on **our** app finds nothing that is missing.

## In the reference product

The owner has the maker's permission, gave their own account for this, and is there to help. The rest keeps the account alive and real people undisturbed:

- Use the built-in browser, in a tab you open yourself. Click, and read what the page and the browser got. Run no script of your own in their page, and never call their server yourself.
- **The security check.** When a slider or any bot check shows: stop, touch nothing, tell the owner, wait until they passed it. Never work round it and never act as if you were a person. The owner moves the slider (their word, 1 Jan 2027). Their code says that several checks in one day can block a trial account. So when a second one comes on the same day, say this before you go on. Best is that the maker switches the check off for this account.
- One walker at a time. One action per call, then look at the result. Many clicks in one batch hide what each one did, and they load their server.
- Write only test data, with "Test" in the name. Note each record in `STATUS.md`.
- Never send a message, an invite or a payment to anyone. Never connect an account, switch on an automation, issue an invoice, change the plan, or change company settings. An automation has a dry run: use that. What can only be seen by such an act, the owner does while you watch, or the owner says that the code is proof enough (`accepted`).
- Many pages save by themselves. Reload to see what your visit changed.
- Write what a thing does in your own words. Reading their code is for facts. Their code, words and pictures never go into our product.

## Long work

- Walks are long and fill the head. Give each module to a helper with this skill, the module's name and its claims, and let it write lines after **each page**, not at the end. Read its counts, not its story.
- A helper's "all done" is a claim. The script, and one page that you open yourself, are the proof.
- When a session gets long, write `STATUS.md`, commit, and tell the owner to open a new session with: `Use the clone-product skill and go on.`
- To the owner: short, simple words, numbers from the script, one decision at a time.

## Where this comes from

The way to study a product (test records, one change at a time, evidence, a list on disk as the memory) follows `res` by alextnetto, MIT licence, https://github.com/alextnetto/res. We added the code walk, the links, the better and country steps, the word groups as proof, and the separate checker.
