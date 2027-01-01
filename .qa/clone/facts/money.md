# Facts from money words

## Money
- Invoice types: tax invoice, proforma, credit note. Statuses: draft, issued, partly paid, paid, cancelled. Basis: contract value, payment milestone, accepted proposal.
- Seller fields needed to issue: GSTIN, state, address, pincode.
- Payment dues ageing: 0-15, 16-45, 45+ days. Invoice ageing: not due, 1-30, 31-60, 61-90, 90+.
- Payment link statuses: active, part paid, paid, cancelled, expired. Providers: Razorpay, UPI.
- Solar system tax split: 70% goods at 5%, 30% services at 18%, effective 8.9% (Notification 9/2025 Central Tax Rate).
- Numbers like INV/26-27/0001, restart 1 April; prefix up to 5 letters. HSN/SAC 4, 6 or 8 digits; SAC starts 99. IRN 64 characters; IRN cancel within 24 h.
- Expense categories (project): material, materials, labour, subcontractor, transport, DISCOM fees, net meter, civil, miscellaneous. Claim states: waiting for manager, waiting for finance.
- Material cost source: issue cost, average purchase, catalogue price. Commission state: not yet due, payable, paid.
- Amount per kW expense = rate per kW x system size.
- Tally naming: per customer, customer + project code, one common.

## Accounts
- Modes: UPI, NEFT, RTGS, IMPS, cheque, cash, card, bank transfer, net banking, other.
- Account groups: bank and cash, project costs, running costs, equipment, deposits and TDS, sales, other income, loans, other dues, owner, GST, customers, suppliers, stock.
- TDS types: contractor person/HUF, contractor company/firm, professional, technical/call centre, rent land/building, rent machines, goods above 50 lakh a year, no PAN.
- TDS thresholds named: contractors over 30,000 a bill or 1 lakh a year; professionals over 50,000 a year.
- Cash limits: over 10,000 paid to one person a day may not count as cost; 2 lakh or more received from one customer may be penalised equal amount.
- GST filing: monthly due 20th; quarterly (up to 5 crore) pay 25th for first two months, 22nd or 24th for third, by state.
- Money other-in: other income, owner capital, loan, bank interest, supplier refund, deposit returned, staff dues, TDS refund. Other-out: drawings, loan principal, GST paid, TDS deposited, customer refund, deposit given, staff dues.
- Sources: invoice, credit note, customer payment, invoice receipt, project expense, office expense, commission, commission TDS, stock, opening, supplier bill, expense, supplier payment, entry, salaries, salaries cash, staff loan, loan back, salary TDS, staff claim.
- Account types: bank, cash, credit card. Bill statuses: paid, part paid, to pay, overdue.
- Periods: this year (April on), this month, last month, this quarter, last quarter, last year, custom.
- Reports: P&L, profit by project, cash flow, balance sheet, ledger, trial balance, journal. CA files: day book, purchase register, Tally XML.
- Office categories: purchases, rent, salaries, electricity, phone/internet, fuel, travel, office supplies, food, repairs, marketing, professional fees, software, bank charges, taxes/licences, other.

## Partner
- Partner types: dealer, sub-installer, referrer.
- Lead steps shown to partner: added, contacted, site survey, quote sent, booked, installed, commissioned, did not go ahead.
- Commission states: not yet due, payable/due, paid.
- TDS 194H 2% after 20,000 commission in a financial year (catch-up on earlier); no or inoperative PAN 20% (206AA); GST 18% paid on top, TDS on amount before GST.
- Portal blocked reasons: not linked, partner paused, plan lacks portal.
- Partner files up to 25 MB: PDF, photo, Word, Excel.

## Stock
- PO statuses: draft, awaiting approval, approved, sent, partly received, received, closed, cancelled.
- Challan statuses: draft, dispatched, received, cancelled.
- PO events: created, edited, submitted, approved, sent back, sent, reopened, received, closed, cancelled.
- E-way bill: needed above 50,000 (Rule 138); sub-supply types supply, job work, own use, others, SKD/CKD/lots, line sales, recipient unknown, exhibition; modes road, rail, air, ship; vehicle regular or over-dimensional; distance 0-4000 km; doc number up to 16 chars; transport doc up to 15; transporter name up to 100.
- GST rate on PO 0-40%; HSN 4-8 digits; discount 0-100%.
- Adjust reasons: count, damaged, lost/stolen, opening correction, other. Return condition: good, damaged, scrap.
- Requirement = BOM of accepted proposals (projects before installation) - issued; shortage = requirement - stock - open POs.
- A compared price older than 90 days is old; freight excluded.

## Plan
- Credits: 1 up to 50 kW, 2 up to 500 kW, 3 up to 5 MW; last 12 months; GST added at checkout.
- Credit history reasons: bought, proposal, extra, admin grant, admin revoke, refund, expired, design, customer.
- Agreed cycles: weekly, monthly, quarterly, half-yearly, yearly, every N weeks or months.
- Plan locks: letterheads, BOM and structure steel, engineering checks, customer 3D link and shade map, sloped roofs, ground mount, WhatsApp Business API, lead sync, inverter monitoring, HR and payroll, Ask AI; inverters per design.
- workspaceSuspended group is one sentence stored letter by letter: suspended workspace, reason, contact support.
