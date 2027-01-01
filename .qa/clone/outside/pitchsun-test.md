# PitchSun end-to-end test (started 2026-12-26)

Trial ends 2027-01-01. Trial = Pro features, system up to 25 kW.
Fake customer: "Test Lead (naqli)", mobile 9999999999, Maharashtra, residential.
The owner wants it kept.

## Plan (owner agreed)

1. Dashboard baseline — done
2. Lead and pipeline — done
3. Quick Quote — done (seen live, not saved)
4. Roof design (Designer)
5. Proposal and customer link
6. Project, survey, crew, subsidy
7. Payment, invoice, expenses
8. Service and client portal
9. Marketplace and other features
10. Compare the dashboard again

The owner also wants: where each business number comes from, and the full project life cycle.

## Dashboard baseline

Open pipeline ₹0 · Collected this month ₹0 · Active projects 0.0 kW (0) · Subsidy receivable ₹0 ·
Leads 1, won 0 · Pipeline: New 1, all other stages 0 · Lead source: Website 1.

## Lead

- Board stages: New, Contacted, Survey scheduled, Survey done, Proposal sent, Negotiation, Won.
- Lead page steps: Contact, Documents, Consumption, Design, Site survey, Proposal, plus Notes.
- Has: to-dos, call log, timeline, WhatsApp button, bill scan, subsidy name check, loan flag,
  customer language (Marathi by default).
- Source was set to "Website" though nobody picked it.

## Quick Quote (bill ₹3,500 a month, MSEDCL residential, load 5 kW)

2.56 kWp · ₹1,58,720 with GST · subsidy ₹70,080 · customer pays ₹88,640 · payback 2.1 years ·
3,957 units a year. GST split 70% at 5% and 30% at 18%; the totals add up. Full bill of
materials with HSN codes. Rates are the app's defaults, not the owner's prices.
App warning: ALMM details are not recorded for the Adani 640 W module.

## Client portal (Admin > Client portal, seen 2026-12-26, nothing changed)

The customer's own web page, with an "Install app" button. Sign in by mobile and a 4-digit PIN,
or straight in after accepting a proposal. Pages: Home, Monitoring, Report, My project, My system,
Documents, Payments, Service, Refer a friend, Alerts. Feature switches: PIN, send-me-my-link,
bill check (off), service plan renewal, photos with a problem, who is coming, ask for more solar,
all papers in one PDF, family access, team's client activity page. Only the sign-in page previews
until a customer has a project, so test it again after step 6.

## Money: loans and online payment (seen 2026-12-26, nothing saved)

Loans & finance only holds EMI offers shown on quotes (preloaded: SBI Surya Ghar, up to 3 kW). The
customer applies for the loan outside PitchSun. Online payment is the EPC's own Razorpay account
(Integrations > Razorpay: key ID, key secret, webhook URL). Payment links for invoices and
milestones are marked paid by the webhook. Without it, receipts are recorded by hand on a project,
and bank and UPI details can be printed on invoices. To test, the owner enters Razorpay test keys.

## Website lead capture (Integrations > PitchSun Lead Capture, seen 2026-12-26, not saved)

Each company gets its own form address holding a secret-like key (`/api/public/leads/<key>`); it
takes JSON or a plain HTML form post. A ready HTML form is offered to paste into any site. A hidden
field traps spam bots, ad tags (utm, gclid, fbclid) are kept, and "Generate new key" replaces the
address. Assignment: pincode rule first, else round-robin among Sales users, territory holders
first. Shows as not Premium. Not tested: it needs "Save connection" and a test submit.

## Tally (seen 2026-12-26, not saved)

Not a live link. Integrations > Tally Prime only stores ledger and voucher names. The Invoices page
"Tally XML" button downloads sales, credit notes and receipts as a file that is imported into Tally
by hand. In the Pro and Premium plans, not Basic. Test after step 7 makes an invoice.

## Subsidy (Surya Ghar & DISCOM, seen 2026-12-26, empty)

A tracker: it does not apply or pay. Stages Application, Execution, DISCOM, Subsidy; subsidy
receivable; deadlines and reminders; links to government portals; "Import portal list"; complaints
and defects; DISCOM registrations; vendor health against MNRE rules. The quote works out CFA as
₹30,000/kW to 2 kW and ₹18,000 for the third, cap ₹78,000. The lead records the name check and the
Aadhaar-seeded account. Check the Payments "Subsidy" tab after step 6.

## Crew schedule (seen 2026-12-26, empty)

Field teams' job calendar: week or day view by crew, drag to move a job, "To schedule" fills from
project stages that need a site visit, a Crews tab. Statuses: scheduled, dispatched, in progress,
on hold, done, cancelled. Test it after step 6 makes a project.

## Scan bill (lead page and Quick Quote, seen 2026-12-26)

AI. The window says it reads DISCOM, consumer number, load and consumption history from a photo or
PDF (JPG, PNG, WebP, PDF, 10 MB each, many at once), and that the bill goes to Anthropic's API.
"Save the bill to this customer's documents" is on by default. Not tested yet: the owner has a bill.

## Trial limits (pitchsun.com/pricing table, 2026-12-26)

Trial = 7 days, everything in Pro, systems up to 25 kW, no card. After it, data stays but new
proposals need a plan. Premium only: inventory with DCR serials, IndiaMART/Meta/JustDial sync (the
app also locks Google Ads), WhatsApp inbox, channel partners, inverter monitoring, HRMS, accounts.
Enterprise only: Ask AI, custom integrations, white-label, SLA, dedicated manager.

## Lead steps 1 and 2 (walked 2026-12-26)

Contact: saved with email, alternate mobile, Aadhaar name, bank name and Aadhaar-seeded left empty;
it saved and "Next" did not block. A picked address fills city, pincode and map pin. "Wants a loan"
adds a "Bank / lender" box. Test Lead's site is now the owner's test building in India.
Documents: 17 items (5 KYC, 11 photos, 1 other), upload each, "Share client portal", "Ask for a
document". Nothing uploaded.

## Not in the trial (Premium), needs a demo

Inventory and purchases, WhatsApp inbox, HR and payroll, accounts, inverter monitoring,
channel partners.

## Lead step 3: Consumption (2026-12-26)
- User uploaded one document by hand. Documents step then shows a green tick.
- Fields: Tariff (prefilled "Maharashtra · MSEDCL LT-I(B) Residential (FY26-27)"), Consumer number, Sanctioned load (kW), Phase (Single/Three), Average bill per month, Average monthly units (kWh), switch "Average / Month by month".
- "Scan bill" button (AI). Page says these values drive sizing, savings and feasibility checks.
- Scan bill test (2026-12-26, user's real bill): the AI (model "claude-sonnet-5" in the reply) read consumer number, sanctioned load, phase, bill amount and 12 months of units. It warned that the Marathi text was garbled.
- After the scan, the lead had the bill's name, address and pincode. Consumer number, sanctioned load, average bill and units stayed EMPTY. Cause not found.
- The map pin did not move when the address changed. Check the pin before roof design.
- Filled by hand: consumer number, sanctioned load 4.77, average bill, 12 months of units (page showed 2,231 kWh a year). Save works.
- To-do: saved "Test to-do (naqli)" for self, Tomorrow. Works.
- Timeline: tabs Call / Note / Visit, call results (Talked, No answer, Busy call later, Wants a quote, Not interested), call-back default 3 days. Saving one fake call moved the lead New -> Contacted. Timeline also logs: documents asked, customer sign-in from the link, WhatsApp "sent", bill scanned.
- The small label beside DISCOM is the "next step" hint (Log a call -> Start design -> Schedule survey).
- "New rooftop design" opens the designer (15-step tour, map choice Google / Esri / Microsoft). A blank design (0 panels) already gives Design a green tick.

## Proposal from Quick Quote (2026-12-26)
- "Save as proposal" made Q/26-27/0001 v1, status Draft, valid till 10 Jan, 1.635 kW, total ₹1,01,370, subsidy ₹49,050, customer pays ₹52,320. Nothing sent.
- 3 x Adani 545 W + 2 APsystems DS3 microinverters. Recommended size 1.5 kW for 2,231 units a year. Loan preset 90%, 7%, 7 years. Payment schedule 20 / 70 / 10.
- Proposal is 11 pages, in the customer's language (Marathi).
- Buttons: Send on WhatsApp, Send PDF on WhatsApp, Copy link, PDF, Customer view, Customize, New version, Status.
- Customize: Design (Classic, Bright, Business, company), Price, Items, Savings, Cover, Letterhead, Letter & signature, Pages, Reviews & FAQ, Charges & payment, Warranty & terms.
- Quote computes today's bill from units and tariff (₹2,032 a month). It did not use the ₹4,370 typed as average bill. ₹4,370 is probably the total with arrears (not verified).
- Customer link: /p/<token>. "Customer view" adds ?preview=1 (no Accept button, not counted). The real link has: language list (9), PDF, Call, "Accept proposal".
- Opening the real link: status Draft -> Viewed, "Opened 1x · first 26 Dec 2026 10:36 pm", a notification on the bell.
- Accept button NOT pressed yet.
- Accept: button on the real link -> full name + signature (draw or type) -> "Sign and accept". No OTP asked. Signed as "Test Lead (naqli)" (typed).
- After accept the customer gets an offer to open the portal (send documents, see stages, payments, invoices, warranty).
- Staff side: proposal status "Accepted", bell shows 2, banner "Mark won & start project". Project is NOT made yet.

## Project (2026-12-26)
- "Mark won & start project" asks: accepted proposal, "Funded by solar loan" (ticked from the lead), bank (SBI Surya Ghar). Made PRJ-0001.
- After create, the project page stayed on a spinner until opened again from the Projects list.
- Board "Home · PM Surya Ghar", 14 stages: Application (Booked, Applied on portal, DISCOM feasibility, Agreement uploaded, Customer approving), Execution (Material, Installation, Installation details on portal), DISCOM (Net meter applied, Inspection, Meter installed, PCR), Subsidy (Requested, Credited & handed over). Each stage shows who acts and usual days.
- Project menu: Overview, To-dos, Portal & checks, Execution (field jobs, snag list, DISCOM paperwork, handover), Materials (kept loading), Money (payment plan, receipts, invoices, costs & profit, expenses), Documents, Notes, Service & CMC, Timeline.
- Portal & checks: copy-ready Surya Ghar portal details, name match check (bill / Aadhaar / bank), Aadhaar-seeded, ALMM/DCR check, 15-day and 45-day portal limits.
- Money: margin ₹10,137 due today, bank loan ₹91,233.
- Project flow test (2026-12-26): moved PRJ-0001 from stage 1 to 7 (Installation) with "Move to <stage>". No hard block. A warning lists failing checks and offers "Move anyway". Stage 1 -> 2 gave no warning.
- No to-dos are made automatically (Open 0). The work list of each stage is the form in Portal & checks (Installation: installer, team, date, earthing <= 5 ohm, DCR certificate, module serials, inverter serial, 7 photos on the next stage).
- Execution > Schedule job: job type, crew, kW workload, start, end, address, instructions. Not saved.
- Test job JOB-0001 saved (Installation, Sun 27 Dec, Unassigned). Crew list is empty: Crew schedule > Crews > Add crew (teams and sub-installers, people, daily capacity).
- Job card (/jobs/<id>): Call / WhatsApp / Directions, GPS site check-in, Start job, 21 checks (structure, modules, DC side, earthing and protection, inverter, metering, handover), photos, number limits (clearance >= 0.3 m, torque 8-25 Nm, insulation >= 1 Mohm, each earth pit <= 5 ohm, 3 pits), serial scan, technician notes, customer signature.
- Crew schedule: week/day board, drag to reschedule, "To schedule" list of stages that need a visit.
- Job run test (2026-12-26): Start job -> "In progress", "Started ... without GPS" (no location asked). Low clearance 0.1 m gives an orange warning; "No" marks the check red "Marked not done"; tilt 15 and "Yes" get green ticks. The finish button stays grey ("14 pending") until required checks are done. Job left unfinished (photos and customer signature needed).
- Job card filled with fake data and one fake picture: all required checks done, button said "Customer signature needed". Job NOT completed: signature not saved.
- Findings: every photo warns "no GPS location - portal may reject it"; module serial count is matched to the design ("3 of 3 designed"); on desktop the "Save signature" button sits behind the fixed bottom bar (seen at 768 and 1100 px height).
- STOP (2026-12-26): PitchSun showed "AI bot activity detected ... changes are paused until you confirm it's you" with a slider, and "AI tools and bots aren't allowed without our permission." The slider was NOT touched. Do not drive PitchSun with browser tools again unless PitchSun gives permission.
- 2026-12-26 later: owner said PitchSun gave permission; testing resumed with plain clicks only (no script tricks). Bot slider stays for the owner.
- Money (2026-12-26): tabs Summary, Payment plan (milestones, add more), Receipts, Invoices, Costs & profit, Project expenses. Owner recorded UPI Rs 10,137; I recorded loan Rs 91,233 (fake ref TEST-UTR-001, no send option) -> 100% collected. Fake labour expense Rs 5,000 -> gross margin Rs 93,085 -> 88,085 (94.6%); Costs & profit showed the new number only after a page reload. Warns "no material cost yet".
- Invoice: tax invoice prefilled, GST 70% goods @5% + 30% service @18%, CGST+SGST, Rs 1,01,370 includes GST. Saved as draft (not issued, not sent). Cannot issue until company GSTIN and state are set in Settings > Company. Number is given only at issue.
- Service (2026-12-26): project tab Tickets + AMC/CMC ("5-year CMC visits are scheduled automatically at commissioning"; New AMC is paid work after that). New ticket: type, priority, title; MNRE clock "respond in 7 days, reminder day 8, show-cause day 15". Made fake SR-0001. /service page: open, SLA breached, CMC visits, resolved; assign person, status, "On the way", WhatsApp. /client-activity: last opened, waiting, payment due.
- Customer portal /my/<id> (from the proposal link, button in Marathi): home with 5-step progress and go-live month, "what you must do" (upload Aadhaar, PAN), payments, my system (panels, inverter, units, savings, bill before/after), documents, service calendar showing SR-0001 and its status, AMC enquiry, refer a friend, alerts, 4-digit PIN sign-in (not created).
- Marketplace (2026-12-26): 29 apps, 20 in trial. Locked: Accounts, Channel partners, Inventory, Purchases, HRMS, WhatsApp inbox, Inverter monitoring, Lead sync (all Premium), Ask AI (Enterprise). An app can be switched off (hidden from menus, data kept).
- Surya Ghar & DISCOM tracker: stage counts, subsidy receivable, "Portal app no. Missing", deadlines (install 60 days), vendor health (MNRE 2026 rules), DISCOM responsiveness, import portal list, reminders.
- Site Surveys: empty; survey is scheduled from the lead page. C&I studies: empty; 12 months bills or 15-min meter data, ToD savings, battery, IRR, CAPEX/RESCO/open access.
- Payments: due now, ageing 0-15/16-45/45+, customers vs bank loans, recent receipts. Office expenses: rent, salary, fuel (not tied to a project).
- Automations (2026-12-26): 9 ready-made flows (Leads 3, Proposals 3, After sale 3), open switched off. Two added, both OFF. "Proposal not opened": Proposal sent -> wait 2 days -> opened? -> No: WhatsApp link (9am-8pm, once a day; "WhatsApp is not in your plan") -> To-do to salesperson. Stops if customer replies, accepts or is lost. "Test" button is a dry run ("Nothing is sent or changed"): for Test Lead it waits till 28 Dec, opened = Yes, so it stops. Editor: drag steps (wait, to-do, notification, give/move lead, note, WhatsApp, questions).
## Dashboard after the walk (2026-12-26)
Open pipeline Rs 0 (+1 lead) · Collected this month Rs 1.0 L · Active projects 1.6 kW · Subsidy receivable Rs 49.0 K · Won 1 (Rs 1.0 L), win rate 100% · Project pipeline: Installation 1 · dues Rs 0 · Lead source Website 1.
Charts: money received, sales won, leads & wins, kW sold (6 or 12 months). No profit card: profit is only per project (Money > Costs & profit); company accounts are Premium.
Still not tested: roof design / 3D / SLD (blank design only), site survey, C&I study, PDF download, DISCOM and subsidy stages 8-14.
