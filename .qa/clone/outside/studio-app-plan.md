# The studio as a separate app: the plan

**Status: waits for the owner's yes.** Written 31 December 2026. No code is changed yet. It replaces the older doc
"Studio as its own product" (6 December 2026).

**Review:** three reviewers checked the plan against the code and scored it about 8 out of 10. A second, deeper look at features,
input and output gave 6, and at the separation of the code 7. Those gaps are repaired here.

**Design test, 31 December 2026:** the full picture is in `.qa/studio-hld/index.html` (the HLD). Three reviewers ran the scenarios
through it, against the real code. What did not hold is repaired by the rules in **section 13**. Where section 13 and another
section differ, section 13 wins.


> **Changed 1 January 2027 (built):** colour, cover, about, pages, terms, timeline and payment plans come from the product by API. The
> studio has no settings page for them; only *Catalog* stays. Where a line below says that the studio's people set them, this note wins.
> Details: `.qa/studio-settings-by-api-plan.md`, sections 9 and 11.
> **For step 3:** email and website are in the company card, and no paper prints them (`assemble.ts:158`). Print them, or take them out.

## 1. The goal

One studio app. Each product connects to it with the same small plug.

**In your words:** the studio is ready. We take it out of this code as a proper app. Inputs come by API. Outputs go out as API
answers or webhooks (messages that we send). Any system can connect. No feature and no speed is lost.

**Your rulings, 31 December 2026**

1. We do not connect it to the Raylinea of today. We connect it to the product that we will build ("the new product").
2. The database keeps the design of today, with small changes.
3. The studio is a separate app in **this** repository. Its own repository can come later.
4. Keep it simple, easy and standard. No over-engineering.
5. The focus now: features, what goes in and out, and a clean separation. Extra security work comes later.

**Who uses it:** sales reps, design engineers and owners, on a computer or on a phone at the site. They draw the roof, get the
design and send the proposal. They must not see a second login, a slower studio, a lost feature or a lost design.

**Rules**

1. No feature is lost. We check the list in section 10 on the running app.
2. The studio does not know what a lead or a project is.
3. A new product needs no change in the studio.
4. A company sees only its own data.
5. We move code. We do not copy it.
6. The studio looks the same as today.
7. We build a part only when a step needs it.

## 2. A product does three things

| # | The product | How |
|---|---|---|
| 1 | **Sends the cards:** company with its people, prices, customer with the site | API calls |
| 2 | **Opens the studio** in its page | The plug: a few lines of code |
| 3 | **Gets the news:** design signed, proposal accepted | One address that receives messages |

```mermaid
flowchart LR
  P[A product: the new one, OneOhm, website] -->|1 cards| API[Studio server]
  P -->|2 open| WEB[Studio pages in the product's page]
  WEB --> API
  API --> DB[(Studio database and files)]
  API --> WRK[Studio worker: PDF, weather, news]
  WRK -->|3 news| P
```

**Example**

1. A rep opens Ramesh Patil in the product and presses *Design*. The product sends the card.
2. The studio opens in the page. The place is there already, and the bill too if the product has it. The rep draws. The studio
   saves by itself.
3. The rep makes the proposal and sends the link. Ramesh accepts on a phone.
4. The product gets the news "accepted". It reads the price, tax, payment parts and BOM of that version, and starts the project.

**The pages that a product can open**

| Page | What a person does there |
|---|---|
| **One deal** | Its designs and proposals: new, copy, mark as recommended, start a proposal with or without a design |
| One design | The studio, from Site to Result |
| One proposal | The builder, the preview, share, track |
| All proposals | The list of today. *New proposal* and *Copy for another customer* show the deals that the studio has. A new customer is made in the product |
| Company settings | Catalog, prices, brand, template, terms, timeline, payment parts. Steel frames and start losses stay inside the studio, as today |

- *Design* in the product opens the deal's newest design. If there is none, the studio makes it.
- The page **One deal** takes the parts that are on the lead page of today. *Link items* (section 4) is
  the only other new page. Before we build these two, you see three samples of each and pick one.

**What the product must do itself.** Today the CRM does these around a proposal. The news tells the product when:

| When | The product |
|---|---|
| Proposal sent | Moves its lead, makes the follow-up |
| Accepted | Shows "Confirm won", starts the project |
| Question, or "call me" | Makes the call task |
| Sign asked, signed, sent back | Tells the person |
| Work starts on a sleeping lead | Wakes the lead |
| A customer has two open proposals | Decides which one is right |
| Always | Bell and phone notices, and the limits of its plans |

The buttons that belong to a CRM ("Confirm won", "Open lead", billing) are hidden inside a product.

## 3. How we separate it

**We start from `main`.** It has the newest studio and all proposal screens. The redesign branch has an older copy. We read the
159 studio files that it changed and take only what is still needed. The two copies need no large join (259 conflicts).

| Part | What it is |
|---|---|
| `apps/studio-web` | Studio pages, print pages, customer link |
| `apps/studio-api` | The studio server, with its own database |
| `apps/studio-worker` | PDF, weather, news |
| `packages/studio` | The screens, moved from `apps/web/features`: studio, proposals, customer link, catalog, brand, payment parts. The static files (3D objects, looks, 8.8 MB) stay in `apps/web/public/studio` and are copied into both apps at the build |
| `packages/studio-server` | The server code of the studio, proposal, saved parts, link and catalog, and the settings code for the template, timeline, payment parts and brand. Moved from `apps/api/src/modules` |
| `packages/server` | The base that both servers use, with no business words: login check, errors, database pools, files, log, call count, country rules, "save, then send", PDF maker, import helper. Each app gives it its own settings |
| `packages/studio-connect` | The plug, new and small. We make it only in step 3 |

The other packages (`domain`, `contracts`, `db`, `data`, `ui`, `theme`, `i18n`, `env`, `forms`, `config`) stay where they are. Small web
helpers that both web apps use (save a file, copy text, "leave the page?") go to `packages/ui`.

**Why we move and do not copy:** this repository refuses copied code (limit 1%, `.jscpd.json`), and a copy needs each repair two
times.

**The Raylinea of today** keeps its studio built in. Its screens, rights and results stay the same, on the web and in the phone
app. But its code changes inside. We check both after each part of step 1.

### The one door between the studio and its host

This is the hardest part. Today the studio does not only ask the CRM. It also locks the lead, moves it, and writes tasks, all in
one database transaction ("all or nothing"). So we make one door with four acts, and it works inside that transaction:

1. **Read or lock** the deal: its state, who may see it, its customer, contacts and site. For lists, the host gives a ready set of
   deals that this person may see, and the studio joins it.
2. **Save** what a person changed: site, bill, home or business.
3. **Tell** what happened (sent, accepted, asked, signed). It also gives back what must run after the save, such as a phone notice.
4. **Read** the people, and what is allowed. Also about other people: who holds a right and may see this deal, and who is the owner.

The door also works the other way. The host tells the studio **"this deal is closed"**, and the studio takes its proposals off the
link. The host reads studio facts in its own transaction (the won version, the proof of the acceptance, search, forecast).

- In the Raylinea of today, the door writes the lead, the tasks and the timeline, as now.
- In the studio app, the door writes the deal and one line in the "save, then send" list. That line becomes the news.
- Company settings, prices, country rules, the log and the call count are not in the door. Their tables are in both databases, so
  the studio reads them itself.
- One type describes the door for both hosts. If one host forgets a new field, the code does not build.
- The four small registries of today (proposal designs, proposal links, file kinds, customer projects) stay.
- The CRM's own lists (forecast, search, projects) stay in `apps/api`.

### The wall

- An import rule stops the studio parts from taking anything of the CRM. Studio code takes its tables only from one entry,
  `@raylinea/db/studio`, so it cannot read the lead table.
- The safety rules of today (database only in repository files, the all-companies pool, module borders) look only at `apps/`.
  The same PR makes them look at the new packages too. We plant one mistake for each rule, and each must fail.

**Where a new feature goes**

| New | Where |
|---|---|
| A step | The studio only. No app and no door changes |
| A paper or a file | The studio, and one thin print page in each web app |
| A field that a product sends | The card, the door and both hosts |

**Later, its own repository:** the wall prepares it. Before that move, the Raylinea of today must stop its built-in studio or use
the plug, or we publish the shared packages.

**Why a page in the product's page, and not a code library:** a page has its own code. So one release reaches all products and
breaks none.

## 4. The data

| Data | Owner |
|---|---|
| Customer, site, bill, people, project, payments | The product. The studio keeps a copy of what it needs |
| Company name, address, logo, GST, bank, phone | The product sends them |
| Proposal template, terms, timeline, payment parts, brand colour, margin | The studio. A person edits them there |
| Prices | The product sends them, or a person types them |
| Technical details of panels, inverters, batteries, and a company's own items | The studio |
| Design, BOM, papers, proposal, customer link | The studio |

**One rule when both sides change the same thing** (bank, price): the last change wins. The studio keeps the last card that it
received. It takes over only the fields that differ from that card. So a card that repeats an old value changes nothing.

### The database: same design, small changes

| Tables | Number | Change |
|---|---|---|
| Design, versions, papers, signs, pictures | 13 | Only `design`: `lead_id` becomes `deal_id` |
| Steel frames, BOM items and rates, start losses | 5 | None |
| Catalog, price book, imports | 12 | None |
| Proposal, saved parts | 4 | Only `proposal`: `lead_id` becomes `deal_id` |
| Customer link | 6 | `lead_id` becomes `deal_id`. Contact and task stay as a plain id, with no link to another table |
| Company settings: profile, tax, branding, proposal template, timeline, payment parts | 7 | The profile gets phone, email and website |
| Company, person, membership | 3 | The phone of a person becomes optional, and two persons can have the same phone |
| Weather, storms, coast, energy | 6 | None |
| Country rules, number counter, call count, log, files, "save, then send" | 7 | "Save, then send" gets a "delivered" time |

These are 63 tables. **New, and only in the studio database:** `product`, `product_key`, `deal_card` (customer and site),
`company_card` (the last card we received), `person_card` (rights, what this person may see, phone, the product's id; one for each
company and person), `item_link` (the product's item code to our item, with the last price and card number that we received). `deal` is new in both.

- **`deal`** holds almost nothing: an id and the product's own id. In the Raylinea of today it has the same id as the lead, and
  the lead stays the one true place for the site. The same id also keeps each customer link that is already on a paper.
- **A person** belongs to one product. The same person in two products is two persons, and their data does not mix.
- One definition of each table, two databases. The studio database has its own list of migrations and its own check that the
  tables match.
- No customer uses the product yet, so there is no real data to move.

### The prices

- **The price is what the company pays, before tax.** The studio adds the margin. If a product sends its selling price, the margin
  counts two times. The guide says this in bold.
- The call can also carry the tax of an item, the margin and the steel rate for each kg.
- Our items have a brand and a model, but no code. So there is one new small screen, **Link items**: a person joins the product's
  code to our item one time.
- If one part has no price, the proposal has no price, as today. Cables and small parts are often not in a product's list. A person
  types them one time for the company.
- An item with no price shows "no price", never 0. A design keeps its own copy of the technical details.

### The cards

| Card | Must have | Optional. If it is empty |
|---|---|---|
| Company | id, name, country, city, time zone, language, paid or paused | Address, postal code, logo (a link that we copy), bank, phone, email, website: the paper leaves the line out. Usual system size: a quick proposal starts empty. **GST: without it, the tax that the company paid is a cost, so the price changes** |
| Person | id, name, editor or viewer, sees all deals or only the named ones | Phone, language: the customer sees the company's phone (a small change to the customer page) |
| Deal | id, customer's name | **Phone: a proposal needs it.** If it is empty, the studio says so at the start, and the person adds it in the product. **Address and area: a proposal needs them too.** Place: the studio asks. Site name, city, language, home or business, do-not-call, other contacts, the person who has the deal, the other persons who may see it, address, area code, district, power company, phase, load, roof type, consumer number, application number, bill: the studio shows an empty field, and a person can type it |

The guide has the lists of area codes, power companies and languages, and the units (kW, money in the smallest coin).

A **deal** is one site of one customer. Its id never changes. A customer with two sites has two deals.

## 5. The plug

### Keys and rights

- **Secret key:** only on the product's server.
- **Short token:** for one person in one company, and for one deal or for all that this person may see. It works for 15 minutes
  and renews by itself.
- **Who sees which deal:** a person sees all deals, or only the deals whose card names them. One rule of today stays:
  a person who is asked to sign can open that one design.
- **Two roles and no other (the owner's word, 1 January 2027):** an *editor* does everything in the studio, a *viewer* looks and
  downloads. Details: `.qa/studio-step-2-plan.md`, "Only two roles".
- The server reads the rights from its database at each call. So a right that is taken away stops at once.

### Input: what a product sends

All use the secret key.

| Call | Does |
|---|---|
| `PUT /v1/companies/{ref}` | Company card and people |
| `PUT /v1/companies/{ref}/items` | Prices, and own items |
| `PUT /v1/companies/{ref}/deals/{ref}` | Deal card: customer, site, state (open, closed, won with its proposal version). After the win also stages, payments, receipts and files for the customer's page |
| `POST /v1/sessions` | A short token for one person and one page |
| `POST /v1/designs/{id}/files` | Make the files of a finished version. It names the person, for "made by" |

### Output: what a product reads

| Call | Gives |
|---|---|
| `GET /v1/companies/{ref}` | Bank, logo and prices, as they are now |
| `GET /v1/companies/{ref}/deals/{ref}` | Site, bill and numbers as they are now · designs with size, picture and recommended mark · proposals with their states · questions and call requests with their time |
| `GET /v1/designs/{id}` | Size, state, versions, year energy · who must sign, who gets it back and why · drawing stage and site changes · BOM as the person left it, with the product's item codes and cost · links to files |
| `GET /v1/proposals/{id}` | Number, size, last valid day · price, cost, margin, tax, discount, subsidy, payment parts · the customer's words · PDF link · who accepted, when, by which link · its design version · if a newer version waits for an answer |

A wrong key gets 401. A record of another company or product gets 404. The studio pages use the calls of today with the short
token, and a missing right gets 403.

**Files:** the person's device counts the design, takes the 3D pictures and writes the BOM rows, as today. So the server makes files
only of a version that a person finished. **New:** the device sends the BOM rows when the person finishes, so the server can make the
BOM paper later too. A roof certificate is made only in the studio, because an engineer fills it.

**What stays inside the studio:** the customer link and its address, and how long a customer read each part.

### Output: the news (webhooks), six messages

| Message | When |
|---|---|
| `design.changed` | Saved (at most one each minute), sign asked, signed, sent back |
| `files.done` | Ready, or failed with a reason |
| `proposal.changed` | Ready, sent, opened, accepted, declined, change asked, taken back, replaced, thrown away |
| `customer.asked` | A question, or "call me" |
| `deal.changed` | A person changed the site, the bill, home or business, or the consumer number |
| `company.changed` | A person changed the bank, the logo or a price |

- A message holds the ids, the new state, and a number that goes up for each record. It holds no customer data.
- The product then reads the record. It trusts the record, not the message. So old news cannot replace new news.
- We send again for 3 days. After that the message is kept, we get an alarm, and we can send it again. With `GET` of the deal the
  product can always find what it missed.

### The standards

| Topic | Standard |
|---|---|
| News | Standard Webhooks: id, time, signature |
| API guide | An OpenAPI file, made from the code. A breaking change fails the check, as today |
| Errors | RFC 9457: one form for all errors |
| Repeat of a call | `Idempotency-Key`, as today |
| Who may show the studio | `frame-ancestors`: only the product's addresses. Print pages and customer links: nobody |
| Messages between the two pages | Each side checks the other's exact address. A token never goes to an unknown address |
| Company walls | Row-level security in the database, as today |

### The plug on a phone

The proposal and site pages open in the same web view for other products. Today Raylinea's phone app has its own screens for them,
and it keeps them. The plug has a phone part: token, back button, save and share of files. Each product must release its own app
one time.

## 6. Edge cases

Most cases work today, and we must only keep them. **New** = we must build it.

### Login and rights
| Case | What happens |
|---|---|
| The token ends during work | It renews by itself. If it cannot, the change waits in the tab |
| A right is taken away during work | The next save is refused with a clear text. Today the change goes away without a word, so this text is new |
| A person leaves the company | The product sends the new people list. Old papers keep the name |
| The deal gets a new person | The new card names them. The customer sees the new name and phone |
| Another company's id is used | 404 |
| A person without `see costs` makes files | The files have no costs |
| The person who must sign is away | Another person with `sign` can sign, as today |
| The company did not pay the product | **New:** the card says "paused". Designs open to read, and files can be downloaded |

### Data between the two sides
| Case | What happens |
|---|---|
| A message arrives two times, or late | It has an id and a number. The product counts it one time and reads the record |
| Cards arrive in the wrong order | **New:** each card has a number. An older one is ignored |
| The product is down | We send the news again |
| The studio is down | The product shows a clear text. The product saves each card and sends it until it gets an answer |
| The customer's name changes | New papers have the new name. Old papers keep the old one |
| Two customers are joined in the product | The deals keep their ids. The product sends their cards again |
| The product moves the place, and a roof is drawn | The studio keeps the old place and asks the next person. Only a person can move it, because the drawing moves with it |
| Price for an unknown item | It waits in *Link items* |
| Price in a wrong currency, or an own item without size or volts | Refused, and the answer names the item |
| A price changes after the proposal was sent | The sent version keeps its price. A new version takes the new one |
| A country that we have no rules for | The company card is refused |
| The deal is lost or closed | The design opens to read only |

### Design and files
| Case | What happens |
|---|---|
| Two people, or two tabs, edit one design | One at a time. An older save is refused, as today |
| The internet stops | The change waits in the tab and is saved later, as today |
| The device cannot show 3D | A clear text, as today |
| We release a new studio while a person draws | **New:** the old page works with the new server, then asks for a reload |
| The design changes while files are made | The files are of the version that was asked |
| The design changes after the customer accepted | The accepted proposal names its own design version. The product takes the BOM of that version |
| A file fails | A reason and a button to press again. No half file |
| Many PDFs at once | Two are made at a time. **New:** a PDF that waits long asks for a new pass, so it does not fail |
| Hindi or very long names | We check each paper with such a name |

### Proposal and customer link
| Case | What happens |
|---|---|
| The product has its own quotation (OneOhm) | A switch for each company: with our proposal, or without |
| A proposal without a design | Works, as today |
| The customer presses accept two times | One acceptance for each version, as today |
| The customer opens an old or taken-back version | They cannot accept it |
| The customer accepts while the product is down | The answer is locked in the studio. The news arrives later |
| After the win | The link shows the project if the product sends stages, payments and receipts. If not, it shows the accepted proposal |

### Browser and phone
| Case | What happens |
|---|---|
| Safari stops cookies in a page inside a page | We use no cookies there, only the token |
| Copy, share, full screen, download | **New:** the plug gives the page these permissions. We test each one |
| The person presses Back, or leaves with unsaved work | On a phone the studio closes its open window first. The product asks the plug before it leaves (`canLeave`) |

### Safety and load
| Case | What happens |
|---|---|
| A strange website shows the studio, or sends it a token | **New:** the browser refuses the first, and the studio ignores the second |
| Both apps take the same job | **New:** the studio has its own Temporal space (Temporal runs our background jobs). The setting for it exists |
| Test data and real data | A test key makes test companies only |
| Google is down | The person draws by hand, as today |
| The database is lost | **New:** see step 4 |

**Security: what stays now.** Each of these is small, and it is part of the design: a secret key, a short token, the company walls
of today, and the check of the page's address.

**Security: what comes later,** in step 4, before the first real customer: two keys at one time · a limit for each key · separate
secrets · the check of news addresses · a job that erases a customer · a daily limit for Google.

The payment cases come with step 7: paid but the file fails · paid two times · late payment news · a design that changes after
the payment.

## 7. The steps

Each row is one PR or a few small PRs. After each row both apps work, and you can stop there.

| # | Step | What you see | Proof |
|---|---|---|---|
| 0 | **"Before" picture:** we use the test designs of the earlier test round again (`.qa/studio-full-qa/designs-two.json`). We save their files and the speed of today. No code changes. **Files done 31 Dec 2026** (936 files, 11 designs). The owner left out the browser speed test | `.qa/studio-before/LIST.md` | `.qa/studio-before/` |
| 1a | **Move the screens** (built 31 Dec 2026; [PR 615](https://github.com/tejas96/raylinea/pull/615), open, green) | Nothing new | Section 10 in Raylinea, web and phone |
| 1b | **Built 1 Jan 2027, PR 622.** **Make the one door,** inside the server of today. The studio asks for rights, not for roles. Files that mix CRM and studio are split here, in place: proposal list, facts and share, forecast, the lead page's proposals, customer link, settings, file, PDF jobs | Nothing new | Same files as in step 0. Sent, accepted and asked still make the same tasks |
| 1c | **Built 1 Jan 2027, same PR as 1b.** **The deal replaces the lead** | Nothing new | Same lists for all 12 roles. Another company gets 404. Links on old papers open |
| 1d | **Built 1 Jan 2027, same PR as 1b; the worker is not moved, and `lead_id` goes in a later PR (section 15).** **Move the server code,** one module in each PR: base, catalog and saved parts, settings and proposals, customer link, studio, worker. The last two PRs take `lead_id` away | Nothing new | Each planted mistake fails the check. Same files |
| 2 | **Own database built 1 Jan 2027, kept as a patch (section 15). Plan of the rest: `.qa/studio-step-2-plan.md`, waits for a yes.** **The studio app starts:** own server, database, job space. Also the token with its hand-over, and the calls for company, items, deal and session. Migrations and checks for each database. A loader for country rules and catalog | The studio in one bare test page, on this computer | Section 10 with Raylinea off, and again with both on. The parts "after the win" and "new, copy and recommended design" come in step 3, with *One deal* |
| 3 | **The plug:** the other calls, the news, the page *One deal*, the phone part, *Link items* | The studio inside one small test page | The example in section 2 on Chrome, Safari, iPhone and Android. Each input and each output of section 5, one by one |
| 4 | **Go live:** (a) servers, (b) backup and alarms, (c) the security work of section 6 | The studio is on the internet | A restore that worked, and one alarm of each kind |
| 5 | **Connect the new product** | *Design* button in it | The example, on both real apps |
| 6 | **OneOhm** | *Design* button in OneOhm | The same example, until its project starts |
| 7 | **The website:** design, pay, download. Starts with three samples of the look | Pay for each export | A test payment, and each payment case |

- **1a and 1b** can run at the same time.
- **New studio features wait** only for two PRs: the one that moves the studio screens, and the one that moves the studio server.
- **Steps 5, 6 and 7** do not need each other. You can change their order.
- **The way back:** we can revert each PR. In step 1c `lead_id` stays filled next to `deal_id`. The last two PRs of 1d take it away, because
  the studio database has no lead table. After that, the way back is a new migration that fills it again.
- **Step 4 backup:** each change goes to a second place all the time, for the database, the files and the job space. Our goal: we
  lose 5 minutes of work at most, and the studio runs again in 2 hours.
- **Step 4 alarms:** server down · disk full · job failed · news not delivered (the oldest one) · backup too old.
- **Step 6 needs work in OneOhm:** it saves our accepted proposal as its own quotation, because its project must have one. Its lead
  needs a customer and a site before *Design* opens. Its phone app needs a web view.

## 8. Speed and new features

- The 3D work is on the person's device, so it stays as fast as today. The first open has one more page to load. We measure in
  step 0 and after steps 2 and 3. If opening is more than 10% slower, the step is not done.
- A new feature goes into the studio one time. All products get it, with no new plug.
- More customers: we run more copies of the server and the worker.

## 9. What we do not build now

- Our own repository for the studio.
- The plug in the Raylinea of today.
- A new look, or new studio features.
- A list of all designs that wait for a sign. The news tells the person, as the notice does today.
- A site with many parts for very large plants. The limits of today stay (200 roofs, 2,000 rows).
- Open sign-up for outside developers. We make each product by hand.

## 10. The feature list that we check

- **Steps:** Site · Roof · Objects · Panels · Structure · Wiring · Result.
- **Site and pictures:** place search, pin, sky picture, own picture, drone picture, CAD plan, height scan (LiDAR), street view,
  measure, sun and shade by hour, weather.
- **Result:** year energy, losses, shade, BOM with rates and own items, steel cost, 21 drawings (G-01 to G-06, E-01 to E-08,
  S-01 to S-07), fabrication, approval with two signs, ask to sign, send back, version compare.
- **Papers:** drawings, BOM (PDF and Excel), energy report, design basis, roof certificate, O&M manual, test report, completion
  report, paper sets for customer, DISCOM, crew, workshop, engineer, all.
- **Files:** PDF, DXF, PNG of a sheet, SketchUp, 3D viewer, STAAD.Pro, PVsyst, all in one ZIP.
- **After the build:** drawing stage, site changes, "As built".
- **Company:** own steel frames, start losses, own BOM items, prices.
- **Designs of a customer:** new, copy, recommended.
- **Proposal:** from a design, update from the design, with no design, same as an earlier one, copy for another customer, 11 steps,
  saved parts, template, brand, letterhead text, versions, PDF, share, withdraw, reset, throw away, track, thank-you message, a new
  version after the win.
- **Customer link:** open, 3D house, accept, decline, ask for a change, question, call, PDF, more links, new address, rename, turn off, after
  the win.
- **Catalog:** both lists, add, change, archive, hide, prefer, Excel import, price book, releases.
- **Not in the separate app:** the message to the crew. It reads the project, so it stays with the product.
- **All of it:** light and dark, English, Hindi and Marathi, computer and phone, 12 roles, no internet for a short time.

## 11. What costs money

I stop and ask you before each of these: servers and backup space for step 4 · `studio.raylinea.com` and its Google Maps key · the
payment account for the website, and GST (Raylinea has no GST number yet).

## 12. What you decide

**Now:** is this plan right, and may step 0 start?

| Later | Question | My advice |
|---|---|---|
| Before step 4 | The customers of OneOhm get a link on a Raylinea address. Is that right? | Yes for now. A company's own address can come later |
| Before step 5 | Which product is the first one? | The product that you will build next |
| Before step 6 | Does OneOhm use our proposal or its own quotation? | Ours for new designs |
| Before step 7 | What does one export cost, and what is in it? | One price for all files of one design version |

## 13. The rules from the design test

Each rule repairs one scenario that did not hold. The step says when we build it.

**Step 1a, the screens**
1. The app gives the studio its exits (home, leads, a lead, *New customer*). Studio screens name no address of the CRM.
2. The same PR moves every path in the settings: text extraction (`packages/i18n/lingui.config.js`), 18 lines in `biome.json`,
   the copy check, the import rules, and what starts `pnpm check`. If not, Hindi and Marathi texts are lost, and most checks stop
   without a word. Proof: the same number of texts before and after, and one planted mistake for each rule.

**Step 1b, the door**
3. *Deal closed* is one studio function. The CRM calls it today, and the deal card calls it in the studio app. If not, a deal that
   opens again brings an old price back to life.
4. *Tell* gives facts, not words. The host writes the notice in its own words and quiet hours. *Tell* gives back the new state of
   the deal, and *Read* says if a "call me" is still open.
5. *Read* also gives what is allowed: paused or not, plan limits, storage.
6. The ready set of deals for lists also has won, name, phone, city and site, because the list filters and counts on them.
7. Studio code on the server and in `packages/data` asks for rights, never for roles. Since 1 January 2027 a product names only
   *editor* or *viewer* (section 5). An import rule stops role names in studio code.
8. A save of the company profile locks the company row first. Today two saves at the same time can lose one.
9. (Built in step 3.) Each record that the news names has a number. It goes up under the lock of the record, and it is never lower than the clock in
   milliseconds. So it also goes up after a restore.
10. (Built in step 1d.) `apps/api/src/common/db/proposal-on-link.repository.ts` holds proposal rules. It goes to
    `packages/studio-server`, not to `packages/server`.

**Step 1c, the deal**
11. `deal_id` starts empty-allowed. The door makes the `deal` row if it is missing. We fill the old rows, then we make it required.
12. The API keeps `leadId` and adds `dealId`. So old phone apps still work.

**Step 1d, the server code**
13. The names of the background jobs do not change. A job that runs during a release goes on.
14. Two PRs take `lead_id` away, before the first studio database exists: first no code uses it, then the column goes.

**Step 2, the studio app**
15. The migration tool takes a folder. The table check and the company-wall check run for each database with its own table list.
16. One publish command loads country rules and catalog without the plan prices of billing. It runs at each release.
17. The hand-over of the token, and one bare test page that shows the studio, are made here and not in step 3.
18. A request for a token has four answers: a token, "signed out", "no right", "not now". "Not now" is like no internet: the
    change waits. "No right" shows a clear text and closes the design.
19. Without a product around it (signed out, copied address, new tab) the studio shows one page: "Open it again from your product".
20. A card has a number. The studio compares it under the lock, and the answer says which number it has.
    The studio keeps the last received card, and takes over only the fields that differ from it.
    Each item has its own number, so a late card for one item never stops another.
21. No `people` in the card = no change. An empty list = nobody. A session for an unknown person = 404, "send the person first".
22. *Design* is "open or make" under the lock of the deal. So two people who press at the same time get one design.
23. A PDF job that waits long asks for a new page pass. One large design has 144 sheet pictures, about 4 minutes of work.
24. A small call gives "the deals that I may see", for *New proposal* and *Copy for another customer*.
25. The leave question ("you have unsaved work") is mounted in the studio app too.

**Step 3, the plug**
26. Each message is its own job in its own queue, with 10 seconds for each try. A dead product stops nobody else.
27. A message has a "delivered" time. *Send again* makes a new job with the same message id, for
    one message or for all that one product did not get. Each try has a new signature time.
28. The last save is always told. "One each minute" removes only the ones before it.
29. A failed design paper tells `files.done: failed`. Today only a proposal has this step.
30. After the win, the customer's link shows the won version, and there is no *Accept* button, also without stages.
31. A new version after the win: the product puts it in force and sends the card with the new won version. The studio hides its own
    button for that.
32. Two more news states: "work started" for a design and a proposal. The product also closes its follow-up when the customer
    answers or the proposal is taken back.
33. In a frame: each side checks the address of the other. The plug puts the focus in the frame, and sends the theme, the visible
    height (phone keyboard) and `canLeave`. WhatsApp opens from a button *Open chat*, because Safari stops it after a wait.
34. The studio first looks for a product around it, then for a phone app. The phone message list is public, so each app can use it.
35. One list of the addresses of all products says who may show the studio. Print pages and customer links: nobody.

**Step 4, live**
36. The restore guide: (a) the job space goes back to the same moment, or it starts empty. If not, an old job says "already done"
    and the PDF never comes. (b) Messages without a "delivered" time go again. (c) Each paper number moves up. (d) A made file
    without its file is made again. (e) The product sends its cards again and reads every open deal again. If the product says
    "accepted" and the studio does not, a person decides. (f) An open tab with a newer drawing than the server may save it.
37. (Part of the step 4 alarms: the oldest message that is not delivered.)
38. The job that erases a customer also erases a company, its files and its versions. A late card cannot bring them back.
39. The coast file (930 MB) and the weather are loaded before the first customer.

**In the guide for products (step 3)**
40. The product saves each card first, and sends it until it gets an answer. So no "closed", "won" or price is lost.
41. `PUT items` names the person who changed the price, because each price keeps "entered by".
42. The answer about a deal always has "accepted by, when", also when the deal is closed after that. So a yes that comes just
    before the close is not lost: the product tells a person.

**Second walk, 31 December 2026:** a fresh reviewer took 8 long stories through the repaired design and gave **8 of 10**. What was
found is repaired in the rules above. Nobody has scored this last repair.

## 14. What was decided in step 1a

- **Shared helpers that need the data or text package are in `@raylinea/studio/host`.** `packages/ui` may not import those two.
  The four that need neither (copy, save a file, open a tab, the leave question) are in `@raylinea/ui/web`.
- **Next stays inside `packages/studio`.** Both web apps are Next.
- **The app gives the studio its addresses and its map key** through `StudioHost`. The studio never writes an address.
- **The form for a new customer comes from the app** as a part of the proposal list. The new product gives its own.
- **The files in `apps/web/public/studio` stay there** until step 1b. The new app must serve the same files at `/studio`.
- **For step 1b:** an app's Tailwind does not read `packages/studio`. So the package uses only theme values and its own classes.

## 15. What was decided in steps 1b to 2 (1 January 2027)

**Where each piece is**

| Piece | Where | When |
|---|---|---|
| 1b + 1c + 1d + the host tables cut out | [PR 622](https://github.com/tejas96/raylinea/pull/622), into `feat/studio-separate` | After PR 615 |
| `lead_id` leaves the database (the next free migration number then; 0094 is taken by 2A) | `.qa/studio-later/2b-drop-lead-id.patch` | Second PR, only when every server older than the first PR is gone |
| The studio's own database | `.qa/studio-later/2c-own-database.patch`, on top of 2b | Third PR |

**Decisions**

- **One PR for 1b, 1c and 1d.** They change the same files. Never release 1c or 1d without the last part: an older model still names `lead_id`.
- **A trigger keeps `lead_id` and `deal_id` equal** while both exist (in place of rule 11). An old server and a new server can then run together.
- **A retry's fingerprint keeps the name `leadId`.** A retry sent to an old server and then to a new one gives the same answer.
- **`dealId` is not on the wire yet** (differs from rule 12). Nothing reads it. It comes with its first reader.
- **Plan limits come from the host** through `PLAN_LIMITS`. Login is `AuthModule` in `packages/server`.
- **Settings are split:** the papers read profile, tax, branding, templates and payment steps in the studio; the product sends them. Holidays (since 2A), quiet hours, collections and first steps are the product's.
- **File names come from a namer** that each module registers. The file module reads no other module's table.
- **The studio's tables come from `@raylinea/db/studio`:** 65 tables, no CRM table. An import rule stops every other table.
- **Two histories:** `packages/db/migrations` and `packages/db/studio-migrations`. The same checks run on both databases.

**Left in step 2:** `apps/studio-api` with its token and the calls for company, person, deal and items · `apps/studio-worker` · one bare test page ·
the "call count" (`usage_event`), which the product's billing writes today. Its short plan names, for each new call, who may use it.

## 16. One feature branch (the owner, 1 January 2027)

- **All separation work goes into `feat/studio-separate`** (made from `main` at `e626b3a26`). Each piece has its own PR into it.
- **At the end, one PR takes that branch to `main`.** The repository only squashes, so `main` gets one commit. One revert takes it back.
- **In the branch since 1 January 2027:** PR 615 (screens) and PR 622 (server code). The checks of PR 622 still ran when it was merged: read run 53107652338.
- **Bring `main` into the branch often,** so that the last merge is small.
- **Not in that one merge: `lead_id` leaves the database (2b, migration 0094).** An old server still needs the column while the release rolls.
  After 0094, a revert of the code would also break. So 2b is its own PR to `main`, after the big one is live.
  2c (own database) sits on top of 2b today: take it off 2b before it goes into the branch.
