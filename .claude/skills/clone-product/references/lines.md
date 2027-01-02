# The lines

One JSON object per line. Plain words, ours and not theirs.

**Ids** carry the module and a number for who wrote it (0 map, 1 code, 2 pages, 3 people, 4 later), so two walkers never take the same one: `STOCK-1-013`, `P-STOCK-2-02`, `L-STOCK-3-07`. Claims are `T-017`. An id is never used twice and never goes away: the script knows each id that was ever committed.

## pages.jsonl
```json
{"id":"P-STOCK-2-04","module":"stock","url":"/inventory/:id","name":"One item","kind":"page","from":"click on a row","walks":["pages"],"blocked":null}
```
- `kind`: page, tab, dialog, panel, menu, paper, portal (a page for the customer or a partner).
- `walks`: the walks (code, pages, people) that **opened** it. It needs `pages` and one more.
- A page of another module that you only need as the target of a link is a stub: `walks: []`. The same for a feature there: a short line with `seen: "no"`. Its own walk fills it later.
- `blocked`: why it cannot be opened, and who can open it. Never leave a page out because it is blocked.
- `accepted`: "owner, date", when the owner says that it is fine without a look. A feature can have it too.
- `ours`: only `"studio"`, for a page inside their design tool. Nobody walks it. A claim can have the same.

## claims.jsonl
```json
{"id":"T-017","module":"lead","source":"lesson","where":"/tutorials/leads","says":"Bring old leads in from a spreadsheet","features":["LEAD-1-031"]}
```
- `source`: lesson, app, price, site, guide, menu, search, help, words, right, address. `module`: where you think it belongs.
- One claim is one function. A word group with five functions is five claims; else one line would close them all. Each right and each address that no menu shows is a claim too.
- `features` stays empty until a line covers it. The script lists the empty ones, and the ones whose features nobody saw working. That list is what we missed.

## features/<module>.jsonl
```json
{"id":"LEAD-1-031","page":"P-LEAD-2-02","kind":"action","what":"Import leads from a spreadsheet","detail":"xlsx or csv; map columns; stage may be set; same mobile = skipped and counted","found":["code","pages","T-017"],"seen":"yes","links":["L-LEAD-2-04"],"ours":"better","why":"Theirs skips a bad row with no word. Ours shows each bad row and lets you fix it there","market":["M-LEAD-2-03"],"built":null,"checked":null}
```
- `kind`: action, field, view, status, rule, message, paper, right, setting, auto (happens by itself).
- `detail`: what you need to build it without seeing the reference: choices, default, limits, must or may, order of states, who may do it, what an error says and when. Write "not seen: …" for what you could not see. A guess is marked "guess".
- `found`: the walks (code, pages, people) and claims that found it.
- `seen`: `yes` when somebody did it in the app and saw the result; `part` when the form or button was seen and not used; `no` when only a text, a lesson or the code names it.
- `links`: ids from `links.jsonl`. For an action, status, auto, setting or right: `["none"]` after you looked, `[]` when nobody looked yet.
- `ours`: keep, better, new, studio, later, drop. Empty until judged. `keep` and `better` need `seen: "yes"`.
- `why`: a must for better, new, later and drop. For later and drop it starts with `Owner, 3 Feb 2027: …`, or with `Wrong: …` or `Same as STOCK-1-003`; those two need no yes of the owner.
- `market`: a list of ids from `markets.jsonl`, or `"all"` when it is the same in every country. Empty until judged.
- `built`: the PR or commit. `checked`, here and on a link: `{"on":"2027-02-03","markets":["IN","DE"],"proof":"what the checker did and saw"}`.

How small is one line? If one half can be built and the other forgotten, it is two lines. A form is one line for the form and one for each field with a rule of its own; plain fields can share a line that names them all.

## links.jsonl
```json
{"id":"L-LEAD-2-04","does":"LEAD-1-031","changes":"DASH-2-004","how":"the count of open leads goes up","when":"at once","tried":"journey 1","built":null,"checked":null}
```
- `does` and `changes` are feature ids. If the place has no line yet, write that line first.
- `when`: at once, after reload, next day, never (it should, and does not: that is a `better`), not tried.
- `tried`: the journey in which you saw it happen. Empty when you only read about it; stage 4 then tries it.

## markets.jsonl
```json
{"id":"M-LEAD-2-03","theirs":"GST split 70/30 at 5% and 18%","idea":"Tax on a sale: one or more rates, each on its share of the price","facts":["rates","share per rate","names on the paper","rounding"],"tried":{"IN":"2 rates","DE":"0% for small home systems, 19% else","US":"state and local rate, often only on goods"},"sources":["link, date"],"pack":"tax"}
```
- `tried`: what each test market puts in. If one does not fit, the idea is wrong: change the idea, not the market. Start a fact that you could not prove with `Question:`. The script counts it as open.
- `pack`: the key of the market pack that holds it, or "new key".
