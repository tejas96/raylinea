# Facts from the words file (papers)

## Which paper each doc sub-group seems to belong to
- Customer proposal (link and PDF): headline, materials, sunMap, roofTable, accuracy, photoMockup, scope, steps, warranty, p90, monthlyRange, summary, design, site, view3d, shadeMap, energy, fin, inv, subsidySec, env, about, process, warrantySec, docs, faq, terms, cover, comp, item (price lines), letter, letterhead, extra, connections, society, and the plain doc.* keys (cover, savings, price, notes).
- Business (C&I) proposal or study: ciLoad (load study page), ci (after-tax returns, metering, open access, cash flow).
- Pay-per-unit (PPA) proposal: opex.
- Lender paper (bank loan appraisal): bank.
- Report-style pages, likely the Landscape and Portrait looks: rep (metrics, production, savings, monthly technical data, segments, shadow, losses, no-solar cost, team, projects, thanks).
- Guarantee page in the proposal: guarantee.doc (group guarantee).

## Fixed lists, in order
- Estimate note variants: net billing, no export, off-grid, default net metering.
- Site height sources: Google height map, site survey, site levels, Google bare-ground model, team visit.
- Compass: N, NE, E, SE, S, SW, W, NW. Tracker axes: N-S, E-W, NE-SW, NW-SE.
- Grid steps: apply, feasibility, installation, net meter, subsidy. Off-grid: order and site check, commissioning and handover. Plant: build, grid connection, testing.
- Step durations: off-grid order day 1, handover same day; apply day 1; feasibility 7–15 days; installation 2–3 days (step text says 1–2 days); net meter 15–30 days; subsidy about 30 days.
- Documents, home: bill, Aadhaar, PAN, cancelled cheque/passbook, photo, property paper or owner NOC. Society: registration, resolution, common-area bill, PAN, cheque, signatory Aadhaar and photo.
- FAQ: power cut, monsoon, maintenance, subsidy time, metering (net billing / gross / net), lifetime, depreciation.
- Terms defaults: validity, scope, roof or site, DISCOM fees, subsidy, delay, jurisdiction.
- Components groups: panels, inverter, battery, structure, cables, protection and earthing, installation and service, other. Columns: component, make, details, warranty.
- Item units: pcs, kW, m, set, pair, pairs, job, visit. System title types: rooftop, ground, mixed, floating, canal-top; each on-grid or off-grid.
- Structure finishes: pre-galvanised Z275, zinc-magnesium, anodised aluminium, painted mild steel.
- Payment milestones: booking, material delivery, commissioning, after net meter. Default line: 20 / 70 / 10.
- Payment models: CAPEX, OPEX, HYBRID. Compare options: buy, buy with loan, PPA, group captive, open access (third party).
- Metering: NET_METERING, NET_BILLING, GROSS_METERING, NO_EXPORT.
- Open access charges: generation with losses, banking, wheeling, transmission, cross-subsidy surcharge, additional surcharge, electricity duty.
- Bank sensitivity cases: as quoted P50, P90 every year, 10% less generation, 10% costlier, 10% lower grid rate.
- Customize tabs: savings, proof, items, look (design), cover, letter, pages, price (charges and payment), warranty, pricing, letterhead.
- Looks: classic, vivid (Bright), premium (Business), elegant, landscape, portrait.
- Proposal length units: metres, feet.
- Guarantee basis: KWH, PR, BOTH. Reference: P50, P90. Exclusions: GRID_OUTAGE, CURTAILMENT, DISCOM_DOWNTIME, FORCE_MAJEURE, NEW_SHADING. Track states: below, on track, too early; also waiting, ended; periods settled / in progress.

## Numbers and formulas
- Savings period 25 years. Default tariff rise 3% a year. Panel ageing: first-year % then yearly %.
- India tax: 70% goods at 5% + 30% services at 18% (about 8.9% effective); battery and extras at own rate (18%), or inside the 70:30 split.
- PM Surya Ghar home: ₹30,000/kW to 2 kW, ₹18,000 for 3rd kW, cap ₹78,000. Special states: ₹33,000, ₹19,800, cap ₹85,800.
- Society: ₹18,000/kW (special ₹19,800) for common facilities, up to 500 kW and 3 kW per house, counting residents' own plants. Cap text: 3 kW × houses.
- Subsidy reaches bank about 30 days after DISCOM inspection.
- Upkeep: free 5 years (home), then amount a year +5% a year; new inverters year 12. OPEX assumption: output falls about 0.5% a year.
- Warranty defaults: modules 12-year product, 30-year linear (at least 87% in year 30); inverter 8–10 years; structure 10 years rust (another line says structure and workmanship 5 years); workmanship 5 years; CMC 5 years.
- Panel shade: sun traced every 10 minutes for a year; "clear" is under 3% loss.
- P90 = typical × (1 − 1.282 σ), less site allowance (3% usual). Beaten about 9 years of 10. Monsoon month ±20–30%, other months about 10%.
- Environment: 0.71 kg CO2/unit (CEA); coal about 1.5 kg CO2/kg; petrol about 2.31 kg CO2/litre; forest about 0.85 t CO2/acre/year.
- DSCR = cash freed before loan (savings less O&M, insurance, inverters, tax) ÷ (interest + principal). SBI minimum is a variable; World Bank line asks average; IREDA 1.25.
- Loan: equal monthly instalments; moratorium months pay interest only.
- C&I tax: income tax and depreciation % on written-down value; half rate in year 1 if commissioned after September (under 180 days). AD note gives WDV rate and tax rate; FAQ says 40% WDV.
- Open access needs at least 100 kW contract demand (Green Energy Open Access Rules 2022).
- Direction: 180° south, 90° east, 270° west. Shadow dates 21 June and 21 December.
- Guarantee: year-1 units = level% × reference year units; falls by a yearly %; weather factor = actual sunlight ÷ typical (4% less sun owes 4% fewer units); penalty = shortfall × rate, capped yearly at cap% of contract value; both basis takes the larger shortfall; bonus = share% of extra units × same rate. Year 1 = 12 months from commissioning.
