# Shared facts

Read on 1 Jan 2027. Facts in our words.

## What is loaded again after a save (the links in the code)

| After | Loaded again |
|---|---|
| Any stock act (in, move, correct, repair, scrap) | purchases and deliveries (all), stock, serials, movements, the open project, the list of projects |
| Warehouse added, changed, deleted | warehouses, stock, purchases and deliveries (all) |
| Dispatch stages saved | purchases and deliveries (all) |
| Minimum of an item saved or deleted | purchases and deliveries (all) |
| Purchase orders made from the plan | purchases and deliveries (all) |
| E-way bill facts or number saved | purchases and deliveries (all) |
| Purchase settings saved | purchases and deliveries (all) |
| Supplier saved or deleted, quote saved or deleted, draft order deleted, invoice put on a receipt | purchases and deliveries (all) |
| Order saved, submitted, approved, sent back, sent, revised, cancelled, closed, deleted | purchases and deliveries (all). Not stock, not projects |
| Goods received on an order | the same as a stock act: purchases, stock, serials, movements, project, projects |
| Invoice put on a receipt | purchases and deliveries (all). Not the accounts: a page of accounts that is open shows it only after its own reload (guess) |

An error of a save shows as a short message with the text of the server.

## Rights (51 of them)

Source: the shared file of rights. It is the usual setting of each role.

| Right | Owner | Admin | Sales | Designer | Project manager | Field technician | Accounts | Channel partner |
|---|---|---|---|---|---|---|---|---|
| **Leads and quotes** | | | | | | | | |
| See all leads, not only own | yes | yes |  | yes | yes | yes | yes | yes |
| Assign leads | yes | yes |  | yes | yes | yes | yes | yes |
| Import leads | yes | yes | yes |  |  |  |  |  |
| Export leads | yes | yes | yes | yes | yes |  |  |  |
| Delete leads | yes | yes |  |  |  |  |  |  |
| Delete proposals | yes | yes | yes | yes | yes |  |  |  |
| See the cost card of a quote | yes | yes |  | yes | yes |  | yes |  |
| Unlock a locked design | yes | yes |  |  | yes |  |  |  |
| Approve discounts | yes | yes |  |  |  |  |  |  |
| Edit the lead boards | yes | yes |  |  |  |  |  |  |
| **Money** | | | | | | | | |
| See money at all | yes | yes | yes | yes | yes |  | yes | yes |
| See money on the dashboard | yes | yes |  |  | yes |  | yes | yes |
| See buying prices | yes | yes | yes | yes | yes |  | yes |  |
| Record payments | yes | yes | yes |  | yes |  | yes |  |
| Delete payments | yes | yes |  |  |  |  | yes |  |
| Edit the money of a project | yes | yes |  |  | yes |  | yes |  |
| Project expenses | yes | yes |  |  | yes |  | yes |  |
| Office expenses | yes | yes |  |  |  |  | yes |  |
| Draft invoices | yes | yes | yes |  | yes |  | yes |  |
| Issue invoices | yes | yes |  |  |  |  | yes |  |
| Pay partners | yes | yes |  |  |  |  | yes |  |
| See the books | yes | yes |  |  |  |  | yes |  |
| Keep the books | yes | yes |  |  |  |  | yes |  |
| **Projects and stock** | | | | | | | | |
| Create projects | yes | yes | yes | yes | yes |  | yes |  |
| Move a project back a stage | yes | yes |  |  | yes |  |  |  |
| Edit the project boards | yes | yes |  |  | yes |  |  |  |
| Edit checklists | yes | yes |  |  |  |  |  |  |
| Change stock | yes | yes |  |  | yes |  | yes |  |
| Manage monitoring of plants | yes | yes |  |  | yes |  |  |  |
| **To-dos and automation** | | | | | | | | |
| Use to-dos | yes | yes | yes | yes | yes | yes | yes |  |
| Give to-dos to others | yes | yes |  |  | yes |  |  |  |
| See the to-dos of the team | yes | yes |  |  |  |  |  |  |
| Manage to-dos | yes | yes |  |  |  |  |  |  |
| See automations | yes | yes |  |  |  |  |  |  |
| Switch automations on and off | yes | yes |  |  |  |  |  |  |
| Edit automations | yes | yes |  |  |  |  |  |  |
| **People** | | | | | | | | |
| See employees | yes | yes |  |  |  |  | yes |  |
| Edit employees * | yes | yes |  |  |  |  |  |  |
| Manage attendance * | yes | yes |  |  |  |  |  |  |
| Approve HR requests * | yes | yes |  |  |  |  |  |  |
| Manage HR * | yes | yes |  |  |  |  |  |  |
| Manage assets | yes | yes |  |  |  |  |  |  |
| Manage hiring | yes | yes |  |  |  |  |  |  |
| Manage reviews | yes | yes |  |  |  |  |  |  |
| Manage the HR helpdesk | yes | yes |  |  |  |  |  |  |
| HR reports * | yes | yes |  |  |  |  | yes |  |
| HR settings | yes | yes |  |  |  |  |  |  |
| See salaries * | yes | yes |  |  |  |  | yes |  |
| Run payroll ** | yes | yes |  |  |  |  | yes |  |
| Approve payroll ** | yes | yes |  |  |  |  | yes |  |
| Act as another user | yes |  |  |  |  |  |  |  |

\* needs "see employees" too. \** needs "see employees" and "see salaries" too.

- The owner may do everything, always. "Act as another user" is at the start for the owner only.
- **Each person has one role, and the company can change a role or add its own.** A new role copies an old one and then differs. The server sends the list of rights that comes out; it wins over the table. So the table is only the start value.
- Some rights cannot be given to some roles, some need another right or a page first, and some belong to a plan.
- **Pages can be hidden for a role**, apart from rights; the server then refuses them too. Never for the owner.
- A person for whom leads, projects, payments and invoices are off and HR is on is treated as an HR-only person.
- Dispatch stages of stock look at the role (owner, admin, project manager) and not at a right, so a changed role does not change them (guess: a new role counts as the one it was copied from).

## Roles (8)

Owner, admin, sales, designer, project manager, field technician, accounts, channel partner. The channel partner uses a portal of its own. New roles are made by the company from one of these.
"Act as another user": a right that at the start only the owner has. Not as the owner, and not as somebody with pay rights that one lacks. The log names both.

## Who sees which page (the menu)

- Everybody: dashboard, getting started, tutorials, own HR pages.
- Marketplace, plan and usage: owner and admin.
- Inbox: also sales, project manager. Leads, quick quote, designer, proposals: also sales, designer, project manager, channel partner. Studies for companies: the same without partner.
- Projects: also all others. Crew schedule: also project manager, field technician, sales, designer. Surveys: the same four. Subsidy: also project manager, accounts, sales.
- **Inventory, purchases, payments, invoices, commissions: also project manager, accounts.**
- Service: also project manager, field technician, sales. Monitoring: also project manager, field technician. Client activity: also sales, project manager.
- To-dos, automations, office expenses, accounts: by right, not by role.

## Switches

- A company can switch whole modules off: projects, schedule, surveys, subsidy, accounts, payments, invoices, partners, inventory, purchases, HR, governance (approvals, log), automations, inbox, service, monitoring, studies.
- There are two price lists, and the same function can belong to another plan in each. Inventory and purchases: third plan (Premium) in both.
- HR: goals and reviews are switched off in the code for everybody, though words and a right exist.
- Settings has a button that fills each empty module with sample data, purchases and stock too. It shows only to an owner or admin, and only when the company name has the word "demo" in it, so it is a tool for demo companies. This account does not have it (looked on 1 Jan 2027).

## The security check (said by the words file)

When the app thinks that a bot is at work, changes wait until somebody of the company moves a slider. After several times in one day a **trial account is blocked** until the maker opens it again. So do not go on after the first one.

## The words file

One file with all English words: **117 groups, 21,979 texts**. I read fully the groups of stock, and only the first words of 44 others. Group and number of texts:

- **In the menu:** dashboard 172, leads 205, leadDetail 197, quote 271, designs 30, designer 5933, designer2 239, proposals 48, ci 481, projects 25, projectDetail 113, projectBoard 212, projectNav 57, surveys 10, surveyForm 76, fieldSurvey 303, subsidy 169, stock 114, inventory 30, procurement 547, payments 35, finance 430, accounting 577, officeExpenses 63, commissions 72, billing 182, hr 2966, service 26, monitoring 426, clientActivity 30, whatsapp 16, waReq 47, todos 80, automations 370, marketplace 84, onboarding 65, settings 852, integrations 27, messaging 196, leadCapture 66, waBot 47, approvals 55, governance 24, audit 53, loans 44, proposalTemplate 198, support 36, installApp 49, execution 734 (crew jobs).
- **A function that no menu entry names** (look for each): copilot 110 (a button "Ask AI" on each page), actAs 10 (beside the own name), customerApp 597 (app of the customer), statusPage 121, publicProposal 50, portal 178 and partnerPayout 12 and partnerDocs 15 (portal of the channel partner), siteSurvey 67 and selfSurvey 18 (the customer sends facts of the house by a link), billScan 96 (reads a bill from a photo), guarantee 128 (promised yearly energy with a penalty), amc 24 (maintenance contracts), almm 39 (approved lists per item), photoPack 15, siteList 38 (material list for the crew), customerPapers 30, portals 100 (files to and from government sites), portalJourney 61, society 15 and connections 22 (many meters), designImport 98 (own PDF as proposal), looks 24 (designs of a proposal), projectBom 62, returns 26, damaged 14, stages 7, moneyTab 10, checks 54, alerts 18, quoteNotice 64, offline 55 (work without network on the phone), documents 5.
- **Plan and account:** trial 47, upgrade 15, planLock 19, workspaceSuspended 1, humanCheck 17.
- **General and small:** common 124, nav 104, enums 275, doc 990 (papers), proposalContent 247, proposalUnits 4, canvas2d 92, view3d 171, subsidyRule 13, months 1, language 5, charts 5, whatsappModal 20, auth 50, table 62, palette 14, create 10, notifications 48, profile 13, media 5, errors 11, confirm 34, theme 17, today 20, mobile 239, appUpdate 7, installSheet 4, customerPicker 3, partnerPicker 4, password 23.

Old words without a page exist (the group "inventory" holds forms that the page no longer has). A word is a hint, not a proof.

## Pages that no menu shows (from the list of addresses)

- For the customer, by a link: proposal and its 3D view, 3D view inside another website, sign, invoice, pay, automatic payment, order state, app of the customer, report of the plant, pack of papers, invite a friend, facts of the house.
- For a partner: the portal.
- For the team: boards of leads and of projects (set-up), one job card, one plant, one study, team progress in tutorials, upgrade page per module.
- Purchases has the addresses list, "new" and one order. An old address for deliveries sends on to Inventory.
- An area for the maker itself: not ours, not opened.


## Added by the map, 1 Jan 2027

Fixed lists, formulas and numbers from the words file are in `facts/`: `sell`, `papers`, `work`, `money`, `after`, `hr`, `general` (this one holds all shared lists: states, roles, sources, statuses). Read the one of your module before its walk.

**HR pages and who sees them.** My HR: who is in the employee list. Overview and employees: who sees everyone, or is somebody's manager. Attendance: the same, or who manages time. Leave and expense claims: everybody. Payroll and compliance: who sees salaries. HR approvals: managers, approvers, payroll. Joiners and leavers: HR admin. Assets, hiring, reports: by their own right. Hiring, goals, joiners, assets, compliance, reports and helpdesk are extras that a company switches on one by one; here hiring, compliance and helpdesk are off. Goals and reviews are off for everybody in the code.

**Client activity** shows when projects or monitoring is on. **Ready-made automations** need the right to edit automations.

**Lessons by role at the start.** Sales: start, to-dos, leads, quote, proposals, inbox. Designer: start, to-dos, designer, proposals, studies. Project manager: start, to-dos, projects, field, subsidy, service. Field technician: start, to-dos, field, projects. Accounts: start, to-dos, money, accounts, stock. Owner and admin: all.

**Things that their own words say in two ways** (ask, or check with the official source):
- Warranty of the frame: 10 years in one text, 5 in another. Work on the roof: 1 to 2 days, or 2 to 3.
- Complaint clock: answer in 7 days with reminder on day 8 and last warning on day 15; or 8 days and then 15 after a reminder.
- Plans: by system size, and next to it an older or second way with credits per customer, a monthly kW amount, and agreed prices.
- PF pay ceiling reads 25,000 rupees a month.

**An own AI key** of the company appears in the words of the bill scan, next to the text that the product brings the AI itself. Old word, or an option: look in the walk.
