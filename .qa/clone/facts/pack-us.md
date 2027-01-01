# Market pack: United States (US)

Written 1 January 2027. All links were read on 1 January 2027 unless a line says otherwise.
Marks: **proven** = law text, federal or state agency, regulator, standards body. **unproven** = press, a firm, a private copy.
Order: 1 address, phone, money, numbers, papers · 2 tax · 3 incentives · 4 energy · 5 process · 6 products · 7 pay · 8 payments, leads, messages · 9 notes for the builder.

**The US pack needs a second level.** Almost each fact of parts 2 to 8 hangs on the state, and some on the city or the utility. A pack key therefore holds `default` plus `byState`.

---

## 1. Address, phone, dates, money, numbers, identity papers

### 1.1 Address

```json
{
  "market": "US",
  "lines": ["streetAddress", "unit?", "city", "state", "postCode"],
  "printed": ["{streetAddress} {unit?}", "{city}, {state} {postCode}"],
  "labels": { "streetAddress": "Street address", "unit": "Apt, suite, unit", "city": "City", "state": "State", "postCode": "ZIP code", "county": "County" },
  "required": ["streetAddress", "city", "state", "postCode"],
  "postCode": { "pattern": "^[0-9]{5}(-[0-9]{4})?$", "placeholder": "94103", "place": "after the state" },
  "hidden": ["county"],
  "why": "county and city limits pick the sales tax, the permit office and some programmes; they come from the map, not from the person"
}
```

| Fact | Mark | Source |
|---|---|---|
| Last line: city, two-letter state, ZIP+4; one space at least, two preferred before the ZIP | proven | https://pe.usps.com/text/pub28/28c2_009.htm |
| Two-letter codes | proven | https://pe.usps.com/text/pub28/28apb.htm |
| ZIP can start with 0 (New England, New Jersey): text, never a number | proven by the format | same |
| A ZIP code can cross city, county and tax borders, so a ZIP alone never picks a tax rate | proven for California (rate by address) | https://www.cdtfa.ca.gov/taxes-and-fees/sales-use-tax-rates.htm |

### 1.2 States

```json
{
 "states": {"AL":"Alabama","AK":"Alaska","AZ":"Arizona","AR":"Arkansas","CA":"California","CO":"Colorado","CT":"Connecticut","DE":"Delaware","DC":"District of Columbia","FL":"Florida","GA":"Georgia","HI":"Hawaii","ID":"Idaho","IL":"Illinois","IN":"Indiana","IA":"Iowa","KS":"Kansas","KY":"Kentucky","LA":"Louisiana","ME":"Maine","MD":"Maryland","MA":"Massachusetts","MI":"Michigan","MN":"Minnesota","MS":"Mississippi","MO":"Missouri","MT":"Montana","NE":"Nebraska","NV":"Nevada","NH":"New Hampshire","NJ":"New Jersey","NM":"New Mexico","NY":"New York","NC":"North Carolina","ND":"North Dakota","OH":"Ohio","OK":"Oklahoma","OR":"Oregon","PA":"Pennsylvania","RI":"Rhode Island","SC":"South Carolina","SD":"South Dakota","TN":"Tennessee","TX":"Texas","UT":"Utah","VT":"Vermont","VA":"Virginia","WA":"Washington","WV":"West Virginia","WI":"Wisconsin","WY":"Wyoming"},
 "territories": {"AS":"American Samoa","GU":"Guam","MP":"Northern Mariana Islands","PR":"Puerto Rico","VI":"Virgin Islands"}
}
```
Time zones: a state can have two (Texas, Florida, Tennessee, Oregon and others), so the zone comes from the place on the map, not from the state.

### 1.3 Phone

```json
{ "dialCode": "+1", "nsnMin": 10, "nsnMax": 10, "nsnGroups": [3, 3, 4],
  "pattern": "^[2-9][0-9]{2}[2-9][0-9]{6}$", "show": "(415) 555-0132", "placeholder": "(415) 555-0132" }
```
**proven**: NXX-NXX-XXXX, N is 2 to 9. https://www.nanpa.com/about
A mobile number looks like a landline number: whether a text may go out cannot be read from the number. Area code does not tell where the person lives, so quiet hours use the site address (see 8).

### 1.4 Dates, money, units

| Fact | Value | Mark | Source |
|---|---|---|---|
| Money | `$1,234,567.50`; minus `-$1,234,567.50` | proven | CLDR, printed with Node 22 Intl, `en-US` |
| Short | `$1.2M`, `$52K` | proven | same |
| Percent | `8.9%` | proven | same |
| Date | `1/31/2027` month first; `Jan 31, 2027`; `January 31, 2027` in contracts | proven | same |
| Clock | `3:05 PM` | proven | same |
| Week | starts Sunday, weekend Saturday and Sunday | proven | same |
| Money year | calendar year, or a year the company chose | proven | https://www.irs.gov/businesses/small-businesses-self-employed/tax-years |
| Units | feet, inches, square feet, miles, °F, pounds; wire in AWG (kcmil above 4/0). Only the international foot, 0.3048 m | proven (foot), unproven (wire) | https://nist.gov/pml/owm/metric-si/us-metrication-frequently-asked-questions-faqs |
| Paper | Letter, 8.5 × 11 in (215.9 × 279.4 mm), wider and shorter than A4 | proven by size | https://learn.microsoft.com/en-us/globalization/locale/paper-size |
| kWp | Written `kW DC` for panels and `kW AC` for the inverter; the word kWp is rare | unproven (habit) | — |
| Price per size | US dollars per watt (`$3.10/W`), not per kW | unproven (habit) | — |

### 1.5 Company numbers

```json
[
 {"key":"ein","label":"EIN","pattern":"^[0-9]{2}-?[0-9]{7}$","show":"12-3456789","check":"none; first two digits from the list","secret":false},
 {"key":"ssn","label":"SSN","pattern":"^(?!000|666|9)[0-9]{3}-?(?!00)[0-9]{2}-?(?!0000)[0-9]{4}$","secret":true,"store":"encrypted, last 4 on screen, only for W-9 and payroll"},
 {"key":"sellerPermit","label":"Seller's permit / sales tax ID","perState":true,"pattern":null},
 {"key":"contractorLicense","label":"Contractor license","perState":true,"printOn":{"CA":["quote","contract","ad"]}},
 {"key":"salesperson","label":"Home improvement salesperson registration","perState":["CA","TX"]}
]
```

Valid first two digits of an EIN (**proven**, https://www.irs.gov/businesses/small-businesses-self-employed/how-eins-are-assigned-and-valid-ein-prefixes):
`01–06, 10–16, 20–27, 30–48, 50–68, 71–77, 80–88, 90–95, 98, 99`. Warn, do not block: the list grows.

There is **no** national VAT or sales tax number. A label "Tax number" in the US means EIN.
The same number of a one-person firm can be the owner's SSN: then it is secret (form W-9, https://www.irs.gov/pub/irs-pdf/fw9.pdf).

### 1.6 Identity papers of a home customer

| Paper | Needed? | May we store it? |
|---|---|---|
| Photo ID (driver license) | Not for a cash sale. A lender or lease company checks it in its own flow | Do not ask. If a lender wants it, send the person to the lender's page |
| SSN of the customer | Only the lender's credit check | **Never.** No field for it. California bars posting, printing and mailing it: https://codes.findlaw.com/ca/civil-code/civ-sect-1798-85/ (search summary; the state page answers 403) |
| Utility bill, account number, meter number | Yes, all grid requests | Yes |
| Proof of ownership (title, tax record) | Lease, loan, some cities | Yes; the county record is public |
| HOA approval letter | Where an owners' association exists | Yes |


## 2. Tax on a solar sale

### 2.1 How sales tax works here

```json
{
  "tax": {
    "name": "Sales tax", "strategy": "document_level", "federal": null,
    "levels": ["state", "county", "city", "district"], "rateByAddress": true, "rateSource": "state table or a rate service, never the ZIP code",
    "lineRoles": {
      "fixture": "we sell it on: tax on its stated price, or on our cost when the contract states no price",
      "material": "we use it up: we pay the tax when we buy, the customer sees no line",
      "labor": "free in many states when it fixes finished parts to a building"
    },
    "exemption": { "kind": "certificate", "examples": { "NY": ["ST-121", "ST-120.1"], "NJ": ["ST-4"], "MN": ["ST3"] } },
    "inputTaxCredit": false
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| No tax of the country on a sale. 45 states and DC have one; AK, DE, MT, NH and OR have none (Alaska towns have: 1.82 % on average) | unproven by our rule (tax body, not an office), widely used | https://taxfoundation.org/data/all/state/sales-tax-rates/ |
| No credit for tax paid on purchases: it is a cost of the job | proven for California | https://www.cdtfa.ca.gov/lawguides/vol1/sutr/1521.html |
| California: 7.25 % for the whole state, district taxes of 0.10 % to 2.00 % each on top, rate by address | proven, rates of 1 Jan 2027 | https://www.cdtfa.ca.gov/taxes-and-fees/sales-use-tax-rates.htm |
| California: panels on racks, inverters, batteries and disconnects are fixtures; wire, pipe, racks and solar roof tiles are materials | proven | https://www.cdtfa.ca.gov/industry/green-technology/solar.htm |
| California: a rebate of the utility that the customer hands over does not lower the taxed price (20,000 $ panels, 5,000 $ rebate: tax on 20,000 $) | proven | same page |
| New York: only solar on a **home** is free by bulletin ST-776; business premises by a memo of 2012 (m12_14s) | proven (bulletin updated 16 Oct 2026), memo by the earlier research | https://www.tax.ny.gov/pubs_and_bulls/tg_bulletins/st/solar_energy_equipment.htm , https://tax.ny.gov/pdf/memos/sales/m12_14s.pdf |
| Is a battery "solar equipment"? NJ: yes. CO, WI: no. WA, NY, MA, FL: not stated in the text read | proven for NJ, CO; by search summary for WI | links in the table |

### 2.2 All states

Rates: table of the Tax Foundation as of **1 January 2026** (the newest one; a new table comes each January or February). "Average" is weighted by people. **Never bill by the average**: it is for an estimate only. All rates here are `unproven` by our rule; before a company sells in a state, take the rate from the state's own table.
"Exempt" = solar parts for a home. "no" with "-" = no exemption found in DSIRE lists and a trade list of 5 March 2026 (`unproven`); "no" or "yes" with a law link = read today.

| State | Code | State rate | Average local | Together | Solar exempt | Source and terms |
|---|---|---|---|---|---|---|
| Alabama | AL | 4.00% | 5.46% | 9.46% | no | - |
| Alaska | AK | 0.00% | 1.82% | 1.82% | no state tax | - |
| Arizona | AZ | 5.60% | 2.92% | 8.52% | yes | A.R.S. 42-5061(M), seller registers as solar retailer: https://www.azleg.gov/ars/42/05061.htm . The contractor line in 42-5075 ended on 1 Jan 2017; contracts for work at a home fall under the rule "tax at purchase", so the gain sits at the purchase |
| Arkansas | AR | 6.50% | 2.96% | 9.46% | no | - |
| California | CA | 7.25% | 1.74% | 8.99% | no | https://www.cdtfa.ca.gov/industry/green-technology/solar.htm (farms: 5.00 points off when half of the power runs farm machines) |
| Colorado | CO | 2.90% | 4.99% | 7.89% | yes, state part | Modules, trackers, racks, inverters, wiring. **Not** batteries, labour, monitoring. Cities and counties tax it unless they adopted the exemption: https://tax.colorado.gov/sites/default/files/2026-10/SUTT_Renewable_Energy_Components_Oct_2026.pdf |
| Connecticut | CT | 6.35% | 0.00% | 6.35% | yes, with work | § 12-412(117): https://www.cga.ct.gov/current/pub/chap_219.htm |
| Delaware | DE | 0.00% | 0.00% | 0.00% | no state tax | - |
| District of Columbia | DC | 6.00% | 0.00% | 6.00% | no | - |
| Florida | FL | 6.00% | 0.98% | 6.98% | yes | § 212.08(7)(hh), list kept by the Florida Solar Energy Center: http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0200-0299/0212/Sections/0212.08.html |
| Georgia | GA | 4.00% | 3.49% | 7.49% | no | - |
| Hawaii | HI | 4.00% | 0.50% | 4.50% | no | General excise tax on the seller, not a sales tax |
| Idaho | ID | 6.00% | 0.03% | 6.03% | no | - |
| Illinois | IL | 6.25% | 2.71% | 8.96% | no | - |
| Indiana | IN | 7.00% | 0.00% | 7.00% | no | - |
| Iowa | IA | 6.00% | 0.94% | 6.94% | yes | § 423.3(90): https://www.legis.iowa.gov/docs/code/423.3.pdf |
| Kansas | KS | 6.50% | 2.19% | 8.69% | no | - |
| Kentucky | KY | 6.00% | 0.00% | 6.00% | no | big plants and makers only (DSIRE, search summary) |
| Louisiana | LA | 5.00% | 5.11% | 10.11% | no | - |
| Maine | ME | 5.50% | 0.00% | 5.50% | no | - |
| Maryland | MD | 6.00% | 0.00% | 6.00% | yes | Tax-General § 11-230: https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gtg&section=11-230&enactments=false |
| Massachusetts | MA | 6.25% | 0.00% | 6.25% | yes, principal home only | c. 64H § 6(dd): https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter64H/Section6 |
| Michigan | MI | 6.00% | 0.00% | 6.00% | no | power for sale only: https://www.michigan.gov/taxes/rep-legal/rab/2026-revenue-administrative-bulletins/revenue-administrative-bulletin-2026-6 |
| Minnesota | MN | 6.875% | 1.26% | 8.14% | yes | § 297A.67 subd. 29, form ST3, no end date: https://www.revisor.mn.gov/statutes/cite/297A.67 |
| Mississippi | MS | 7.00% | 0.06% | 7.06% | no | - |
| Missouri | MO | 4.225% | 4.22% | 8.44% | no | - |
| Montana | MT | 0.00% | 0.00% | 0.00% | no state tax | - |
| Nebraska | NE | 5.50% | 1.48% | 6.98% | no | only some projects (DSIRE, search summary) |
| Nevada | NV | 6.85% | 1.39% | 8.24% | no | home exemption marked as ended (DSIRE, search summary) |
| New Hampshire | NH | 0.00% | 0.00% | 0.00% | no state tax | - |
| New Jersey | NJ | 6.625% | -0.02% | 6.60% | yes, with battery | Form ST-4: https://www.nj.gov/treasury/taxation/pdf/pubs/sales/su6.pdf ("including … devices for storing solar generated energy") |
| New Mexico | NM | 4.875% | 2.79% | 7.67% | yes, sale and work | Gross receipts tax deduction § 7-9-112, signed statement of the buyer (search summary): https://www.srca.nm.gov/parts/title03/03.002.0247.html |
| New York | NY | 4.00% | 4.54% | 8.54% | yes, state part | 4 % and the 3/8 % MCTD are free; the county or city part is free only where it chose so (Pub. 718-S). Forms ST-121 (owner), ST-120.1 (contractor): https://www.tax.ny.gov/pubs_and_bulls/tg_bulletins/st/solar_energy_equipment.htm |
| North Carolina | NC | 4.75% | 2.25% | 7.00% | no | - |
| North Dakota | ND | 5.00% | 2.09% | 7.09% | no | - |
| Ohio | OH | 5.75% | 1.54% | 7.29% | no for homes | § 5739.02(B)(40): only gear of a provider of power for others: https://codes.ohio.gov/ohio-revised-code/section-5739.02 |
| Oklahoma | OK | 4.50% | 4.56% | 9.06% | no | - |
| Oregon | OR | 0.00% | 0.00% | 0.00% | no state tax | - |
| Pennsylvania | PA | 6.00% | 0.34% | 6.34% | no for homes | only power made for sale (law firm): https://mpl-law.com/?p=60926 |
| Rhode Island | RI | 7.00% | 0.00% | 7.00% | yes, named parts | § 44-18-30(57), modules, inverters for the grid, racks made for it: http://webserver.rilegislature.gov/Statutes/TITLE44/44-18/44-18-30.htm |
| South Carolina | SC | 6.00% | 1.49% | 7.49% | no | - |
| South Dakota | SD | 4.20% | 1.91% | 6.11% | no | - |
| Tennessee | TN | 7.00% | 2.61% | 9.61% | no for homes | business credit only (DSIRE, search summary) |
| Texas | TX | 6.25% | 1.95% | 8.20% | no | - |
| Utah | UT | 6.10% | 1.32% | 7.42% | no | - |
| Vermont | VT | 6.00% | 0.39% | 6.39% | yes | 32 V.S.A. § 9741(46), net metering systems: https://legislature.vermont.gov/statutes/section/32/233/09741 |
| Virginia | VA | 5.30% | 0.47% | 5.77% | no | no state exemption in § 58.1-609.1: https://law.lis.virginia.gov/vacode/title58.1/chapter6/section58.1-609.1/ |
| Washington | WA | 6.50% | 3.01% | 9.51% | yes up to 100 kW AC, with work | 100 % at the sale when the seller meets the terms; 100–500 kW: 50 % back; above: 50, 75 or 100 % back. Ends 31 Dec 2029. RCW 82.08.962: https://app.leg.wa.gov/rcw/default.aspx?cite=82.08.962 |
| West Virginia | WV | 6.00% | 0.59% | 6.59% | no | - |
| Wisconsin | WI | 5.00% | 0.72% | 5.72% | yes, not batteries | § 77.54(56): https://docs.legis.wisconsin.gov/statutes/statutes/77/iii/54/56 ; bulletin 209 (search summary): cells, inverter, wiring yes; battery and concrete base no |
| Wyoming | WY | 4.00% | 1.56% | 5.56% | no | - |

### 2.3 Invoice and e-invoice

| Fact | Mark | Source |
|---|---|---|
| No law of the country on the fields of an invoice. The state rules the contract of a home job, not the bill | nothing found | search of 1 Jan 2027 |
| California: when tax is charged on fixtures, their price should stand in the contract | proven | https://www.cdtfa.ca.gov/industry/green-technology/solar.htm |
| E-invoice between companies: **no duty**, neither country nor state. A free network exists (DBNAlliance). Federal offices use their own portal | unproven (maker of a program) | https://www.avalara.com/us/en/learn/guides/dbna-guide.html |
| Number of an invoice: free | nothing found | — |
| California home job: first payment at most **1,000 $ or 10 %, whichever is less**; later ones never above the worth of work done and parts brought; each one in dollars and cents in the contract | proven (earlier research) | https://www2.cslb.ca.gov/Resources/IndustryBulletins/2020/20-22_solar_contracts.pdf |
| New York home job above 500 $: money received before the end goes to a trust account, or the contractor gives a bond | proven (earlier research) | https://www.nysenate.gov/legislation/laws/GBS/771 |
| California, private non-home jobs signed from 1 Jan 2026: at most 5 % may be kept back | proven (copy of the code) | https://california.public.law/codes/civil_code_section_8811 |
| Keep papers: federal mostly 3 years, payroll tax 4; California sales tax 4 | search summary | https://irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records |

### 2.4 Property tax of the customer

| State | Rule | Mark | Source |
|---|---|---|---|
| California | the exclusion for new solar **ended**: a system finished from 1 Jan 2027 counts as new building value (about 1.1 % a year). Systems finished before keep it until the house is sold | proven (earlier research), the 1.1 % is press | https://boe.ca.gov/proptaxes/active-solar-energy-system/ , https://www.pv-magazine.com/2026/12/16/california-to-tax-new-solar-and-batteries/ |
| New York | 15 years free, but a town can opt out | open: law text not read | — |
| Maine | exemptions for net-billing gear changed by an act of 13 Apr 2026 | unproven (press) | https://news.bloombergtax.com/daily-tax-report-state/maine-amends-code-on-net-energy-billing |

## 3. Incentives

### 3.1 The country: what is left

```json
{
  "incentives": [{
    "id": "us-25D", "kind": "tax_credit", "for": "home owner who buys", "pct": 30, "status": "ended", "lastInstallDone": "2025-12-31"
  }, {
    "id": "us-48E-solar", "kind": "tax_credit", "for": "company that owns the system (also a leasing company for a home)",
    "pctBase": 6, "pct": 30, "pct30If": "below 1 MW AC, or wage and training rules kept",
    "endsWhen": { "constructionBegan": "<= 2026-07-04", "then": "in service within 4 calendar years", "else": "in service by 2027-12-31" },
    "foreignEntityTest": { "constructionBeganAfter": "2025-12-31", "nonPfeShareAtLeastPct": { "2026": 40, "2027": 45, "2028": 50, "2029": 55, "from2030": 60 } }
  }, {
    "id": "us-48E-storage", "kind": "tax_credit", "pct": 30, "solarEndDateApplies": false,
    "foreignEntityTest": { "constructionBeganAfter": "2025-12-31", "nonPfeShareAtLeastPct": { "2026": 55, "2027": 60, "2028": 65, "2029": 70, "from2030": 75 } }
  }]
}
```

| Fact | Mark | Source |
|---|---|---|
| Home credit 25D: work **finished** after 31 Dec 2025 gets nothing, also when it was paid before | proven | tax office FAQ 7, https://www.irs.gov/newsroom/faqs-for-modification-of-sections-25c-25d-25e-30c-30d-45l-45w-and-179d-under-public-law-119-21-139-stat-72-july-4-2025-commonly-known-as-the-one-big-beautiful-bill-obbb |
| Business credit 48E and its twin per kWh, 45Y: solar whose building work began after 4 Jul 2026 must be in service by **31 Dec 2027** | proven | https://www.law.cornell.edu/uscode/text/26/48E ; Notice 2025-42, https://www.irs.gov/pub/irs-drop/n-25-42.pdf |
| "Began": real work on or off site that goes on. The way by 5 % of the cost is only open to solar of at most **1.5 MW AC**. In service within four calendar years after the year of the start | proven | Notice 2025-42, sections 2, 3, 6 |
| 30 % without wage rules below 1 MW AC; else 6 %, or 30 % with wage and training rules | proven | 26 USC 48E(a)(2) |
| A leasing company gets **no** credit for a leased home system of the kinds named in 25D(d)(1) and (4): solar **water heaters** and small wind. Solar **power** on a lease is not in this list | proven (law text 48E(i)); the reading "solar power leases keep it" is a reading | same law page |
| No credit when the work began after 31 Dec 2025 and parts from a "prohibited foreign entity" are above the limit. Share of cost from others must reach the values in the block | proven | 26 USC 7701(a)(52)(B), https://www.law.cornell.edu/uscode/text/26/7701 ; way to count until the tables come: Notice 2026-15, https://www.irs.gov/pub/irs-drop/n-26-15.pdf |
| Extra 10 points for parts made here (share for a start after 2026: 55 %) | proven (share) | 26 USC 48E(a)(3)(B) |
| Storage has no end date of 2027 | proven (the end date names wind and solar facilities only) | 26 USC 48E(e)(4) |
| Solar as 5-year property in the write-off when building began after 2024; full write-off in the first year | **stays open** | tax adviser |

Builder rules: a cash or loan quote to a home owner must show **0 $** of federal credit. A lease or power contract may show a lower price, never "your tax credit". For a company that owns: keep `constructionBeganOn`, `inServiceOn`, `proofOfStart` and the maker's paper on foreign parts on the project.

### 3.2 States

| State | Programme | Value | State on 1 Jan 2027 | Mark | Source |
|---|---|---|---|---|---|
| CA | SGIP, Residential Solar and Storage Equity | battery 1,100 $/kWh, solar 3,100 $/kW, low income only; 280 million $; one year to finish | the other parts were "through 2025"; is this one open? See the programme's home page | proven (values), open (state) | https://www.cpuc.ca.gov/sgip |
| CA | DAC-SASH, homes of low income in listed areas | one state-wide partner runs it, 10 million $ a year to end of 2030 | running | search summary | https://www.cpuc.ca.gov/industries-and-topics/electrical-energy/demand-side-management/customer-generation/solar-in-disadvantaged-communities |
| NY | Income tax credit | 25 % of the cost, at most 5,000 $; bought, leased or power contract of 10 years or more; main home; not paid out, carried on for 5 years. Form IT-255 | open (page of 28 Oct 2026) | proven | https://tax.ny.gov/pit/credits/solar_energy_system_equipment_credit.htm |
| NY | NY-Sun cash | low to middle income homes 0.60 $/W upstate, 0.40 in the New York City area and on Long Island, 0.20 more when the house was insulated before; business 0.45 (Con Edison area), 0.40 upstate to 1 MW AC, 0.25 Long Island | home blocks open about 19 Jan 2027 | unproven (trade press of 17 Nov 2026) | https://pv-magazine-usa.com/2026/11/17/nyserda-outlines-new-ny-sun-solar-incentive-blocks-delays-upstate-nonresidential-rate-for-projects-between-1-and-5-mw/ |
| NJ | Successor programme, SREC-II for homes | 77 $ per MWh for systems listed from 27 Jul 2026 (85 $ before), 15 years; 300 MW for the energy year 2027 | open | unproven (a broker) | https://www.xpansiv.com/blogs/new-jersey-srec-ii-price-change-what-the-latest-bpu-decision-means-for-homeowners |
| IL | Illinois Shines, small systems to 10 kW AC | 70.37 $ (group A) and 80.77 $ (group B) per REC, 15 years of make counted; 20 $ more when the customer owns it, only in the year June 2026 to May 2027 | open to 31 May 2027 | search summary of the official price paper | https://illinoisshines.com/wp-content/uploads/2026/05/Final-2026-27-REC-Prices-Applicable-for-the-Program-Year-starting-June-1-2026.pdf |
| MA | SMART 3.0, programme year 2027 | values not read | requests from 4 Jan to 31 Dec 2027 | search summary of the state's paper; it answers 403 | https://www.mass.gov/doc/smart-30-py27-annual-report/download |
| MD, CT, DC, others | SRECs, RRES | — | — | **stays open** | the state office; DSIRE, https://programs.dsireusa.org |

Builder rule: cash of a programme is reserved **before** the work in NY, NJ, IL, MA and CA. Keep `reservedOn`, `blockOrYear`, `finishBy`.

---

## 4. Energy

### 4.1 Average home price by state (cents per kWh)

`avg` = January to October 2026, `oct` = October 2026. The country: avg 18.22, October 18.64.

```json
{ "energy": { "homePriceCents": {
  "avg": {"AL":16.55,"AK":27.48,"AZ":15.32,"AR":13.85,"CA":32.4,"CO":16.93,"CT":27.27,"DE":18.21,"DC":25.09,"FL":15.26,"GA":15.54,"HI":46.97,"ID":13.15,"IL":19.28,"IN":17.13,"IA":14.58,"KS":15.34,"KY":14.12,"LA":13.3,"ME":30.34,"MD":21.4,"MA":30.33,"MI":21.95,"MN":16.48,"MS":15.01,"MO":14.41,"MT":14.35,"NE":13.08,"NV":13.38,"NH":27.28,"NJ":24.09,"NM":15.59,"NY":29.12,"NC":15.14,"ND":12.68,"OH":18.91,"OK":14.06,"OR":15.56,"PA":21.31,"RI":29.54,"SC":16.05,"SD":14.83,"TN":13.68,"TX":16.03,"UT":13.18,"VT":24.17,"VA":17.09,"WA":14.52,"WV":15.72,"WI":19.08,"WY":14.22},
  "oct": {"AL":16.8,"AK":28.54,"AZ":15.46,"AR":13.84,"CA":32.78,"CO":17.04,"CT":25.26,"DE":19.9,"DC":26.66,"FL":15.38,"GA":15.11,"HI":49.68,"ID":13.25,"IL":19.95,"IN":18.14,"IA":14.45,"KS":15.45,"KY":14.17,"LA":13.5,"ME":30.44,"MD":22.2,"MA":30.94,"MI":22.84,"MN":15.8,"MS":15.34,"MO":13.46,"MT":15.12,"NE":13.73,"NV":13.77,"NH":29.24,"NJ":23.36,"NM":16.15,"NY":28.59,"NC":16.77,"ND":13.42,"OH":19.77,"OK":14.66,"OR":16.37,"PA":22.14,"RI":34.22,"SC":16.95,"SD":15.75,"TN":13.21,"TX":16.17,"UT":12.78,"VT":25.77,"VA":17.89,"WA":15.04,"WV":16.76,"WI":18.94,"WY":15.75}
} } }
```

Mark: proven. Source: the energy statistics office of the country, Electric Power Monthly, table 5.6.B (year to date) https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_06_b and table 5.6.A (month) https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a . New each month, first values are corrected later.

Builder rule: the state average is a first guess only. The quote needs the **rate plan** of the home. Hawaii is 3.5 times Utah: never use one price for the country.

### 4.2 Price by time of day: the three big California utilities

```json
{
  "timeOfUse": {
    "PGE": { "from": "2027-01-01", "summer": "Jun 1 - Sep 30", "baseChargePerDay": 0.79343, "baseChargeLowIncomePerDay": [0.19713, 0.39688],
      "plans": {
        "E-ELEC":  { "peak": "16-21 every day", "partPeak": "15-16, 21-24", "summer": { "peak": 0.55, "part": 0.38, "off": 0.33 }, "winter": { "peak": 0.31, "part": 0.29, "off": 0.28 } },
        "E-TOU-C": { "peak": "16-21 every day", "summer": { "peak": 0.52, "off": 0.40 }, "winter": { "peak": 0.39, "off": 0.36 }, "belowBaseline": "about 0.08 less" },
        "E-TOU-D": { "peak": "17-20 weekdays", "summer": { "peak": 0.48, "off": 0.34 }, "winter": { "peak": 0.39, "off": 0.35 } },
        "EV2-A":   { "peak": "16-21 every day", "summer": { "peak": 0.53, "part": 0.42, "off": 0.22 }, "winter": { "peak": 0.40, "part": 0.39, "off": 0.22 } }
      } },
    "SCE": { "from": "not printed on the page; read 2027-01-01", "summer": "Jun - Sep", "baseChargePerDay": 0.79,
      "plans": {
        "TOU-D-4-9PM": { "summer": { "weekdayPeak": 0.57, "weekendMid": 0.43, "off": 0.32 }, "winter": { "mid": 0.49, "off": 0.35, "superOff 8-16": 0.31 }, "baselineCredit": 0.09 },
        "TOU-D-5-8PM": { "summer": { "weekdayPeak": 0.69, "weekendMid": 0.50, "off": 0.33 }, "winter": { "mid": 0.54, "off": 0.36, "superOff 8-17": 0.31 }, "baselineCredit": 0.09 },
        "TOU-D-PRIME": { "summer": { "weekdayPeak": 0.59, "weekendMid": 0.39, "off": 0.26 }, "winter": { "mid": 0.43, "off": 0.29, "superOff 8-16": 0.24 }, "baselineCredit": 0 }
      } },
    "SDGE": { "from": "2027-01-01", "baseChargePerDay": 0.79343, "baseChargeLowerPerDay": 0.39688,
      "plans": {
        "TOU-DR1":  { "summer": { "peak": 0.68196, "off": 0.48115, "superOff": 0.40170 }, "winter": { "peak": 0.61421, "off": 0.53985, "superOff": 0.45727 }, "creditTo130PctBaseline": 0.10917 },
        "TOU-ELEC": { "summer": { "peak": 0.68863, "off": 0.39066, "superOff": 0.35146 }, "winter": { "peak": 0.49409, "off": 0.38000, "superOff": 0.34435 } },
        "EV-TOU-5": { "summer": { "peak": 0.75609, "off": 0.48576, "superOff": 0.14560 }, "winter": { "peak": 0.51013, "off": 0.45870, "superOff": 0.13890 } }
      } }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| PG&E prices "effective January 1, 2027", rounded to a cent by the utility | proven | https://www.pge.com/assets/pge/docs/account/rate-plans/residential-electric-rate-plan-pricing.pdf.coredownload.pdf |
| PG&E base charge a day by income step | proven | https://www.pge.com/tariffs/assets/pdf/tariffbook/ELEC_SCHEDS_E-ELEC.pdf |
| SCE prices, base charge, credit | proven, but the page prints no start date | https://www.sce.com/residential/rates/Time-Of-Use-Residential-Rate-Plans and https://www.sce.com/residential/rates/electric-vehicle-plans |
| SDG&E prices from 1 January 2027 | proven | https://www.sdge.com/sites/default/files/regulatory/1-1-27%20Schedule%20TOU-DR1%20Total%20Rates%20Table.pdf ; the same path with TOU-ELEC and EV-TOU-5 |
| All three now take a fixed base charge of about $24 a month. Solar cannot lower it | proven | the same |

### 4.3 What energy sent out is worth

| State | Rule for a new home today | Mark | Source |
|---|---|---|---|
| California | Net billing: money credit by the hour at the avoided cost, mostly far below the buying price, high on late summer evenings. Hourly values fixed for 9 years only if the request is in by **31 Dec 2027**; later requests get values that change each year. Size up to 150 % of the last 12 months of use. Yearly statement; kWh above the own use of the year get a low price | proven (earlier research) | https://www.pge.com/tariffs/assets/pdf/tariffbook/ELEC_SCHEDS_NBT.pdf and https://www.cpuc.ca.gov/industries-and-topics/electrical-energy/demand-side-management/customer-generation/net-energy-metering-and-net-billing |
| New York | One for one (or the "value stack" by choice) plus a monthly charge by kW of panels: Con Edison 2026 $1.29 per kW. Homes to 25 kW, 20 years | proven (earlier research) | https://www.nyserda.ny.gov/-/media/Project/Nyserda/Files/Programs/NY-Sun/VDER-Frequently-Asked-Questions.pdf and https://www.coned.com/-/media/files/coned/documents/rates/electric/psc-10/other/customer-benefit-contribution/cbc-202601.pdf |
| Illinois | Since 1 Jan 2025 credit for the **supply part only**, not for the wires. In exchange a payment of at least $300 per kW (and $300 per kWh of battery). Older systems keep the full credit, but lose it when they take the payment | proven (state programme) | https://illinoisshines.com/wp-content/uploads/2024/10/FAQs-Related-to-Changes-in-Net-Metering-In-Illinois-Consumers-26July2024-4OctUpdate.pdf |
| New Jersey | Full price up to the use of the year; the rest at the end at the avoided cost of wholesale power. A reform is being studied | unproven (calculator site); study proven | https://cleanenergycalc.com/blog/how-net-metering-works-2026 ; the study is the survey linked at Arizona |
| Massachusetts | Credit made of supply, grid and transmission parts; to 25 kW no place in the cap needed | proven (search summary) | https://www.mass.gov/info-details/net-metering-guide |
| Florida | One for one by month, credits roll on; what is left in December is paid at the utility's low rate. Size up to 115 % of the use | proven | https://www.fpl.com/clean-energy/net-metering/faq.html (rule 25-6.065) |
| Arizona | Net billing: a fixed export price that is set new each year and may fall at most 10 % a year; the price of the start year holds for 10 years. APS about 5.5 cents since September 2026 | rule proven in the New Jersey study, price unproven (press) | https://nj.gov/bpu/pdf/publicnotice/19.11.2024%20Jurisdictional%20Survey%20of%20NEM%20Reforms%20-%20Stakeholder%20Workshop%201%5b1%5d%20%20-%20%20Read-Only.pdf ; price: https://www.pv-tech.org/acc-cuts-arizona-solar-export-rate/ (only the headline) |
| Maryland | One for one; the rest once a year (end of April) at the supply part | rule draft seen; unproven | https://psc.maryland.gov/wp-content/uploads/2026/06/Proposed-Regulations-RM-56.pdf |
| Texas | No state rule. Each power seller sets its own plan for sent-out energy, from about 3 cents to the full price | proven (state guide, search summary) | the Public Utility Commission's solar guide of March 2026, copy of a city: https://www.cityofbellville.com/upload/page/0201/PUC%20Solar%20Guide%20for%20Consumers_March%202026.pdf |
| Nevada | Credit as a share of the price (75 % in the present step); since 2025/2026 settling by 15 minutes for new homes in the north | unproven | https://www.westernenergyboard.org/inventory/nevada-distributed-energy-policy-net-metering/ and https://nccleantech.ncsu.edu/ (search summaries) |
| All others | **open**: take the rule from the utility's tariff | open | - |

Builder rule: `exportRule` is one of `one_for_one`, `supply_part_only`, `share_of_price`, `hourly_money_credit`, `fixed_export_price`, `seller_plan`, `none`, with `setOn` (the date that fixes the rule) and `years`. It hangs on the **utility**, not on the state.

### 4.4 Yield (kWh AC per kWp and year, south, 20°, 14 % loss)

<!-- yield -->
```json
{ "yieldKwhPerKwp": {
  "CA": {"place": "Los Angeles", "year": 1677, "months": [110, 110, 141, 155, 153, 163, 171, 173, 152, 134, 115, 100]},
  "TX": {"place": "Dallas", "year": 1506, "months": [101, 98, 123, 134, 142, 151, 155, 150, 136, 118, 98, 99]},
  "FL": {"place": "Orlando", "year": 1544, "months": [117, 109, 146, 148, 153, 129, 132, 134, 125, 134, 112, 106]},
  "AZ": {"place": "Phoenix", "year": 1755, "months": [118, 122, 154, 171, 180, 173, 156, 153, 148, 141, 123, 117]},
  "NV": {"place": "Las Vegas", "year": 1753, "months": [111, 119, 152, 170, 180, 175, 161, 161, 157, 142, 116, 108]},
  "NY": {"place": "New York City", "year": 1291, "months": [79, 91, 111, 125, 136, 138, 141, 129, 115, 93, 70, 63]},
  "NJ": {"place": "Newark", "year": 1305, "months": [74, 92, 114, 117, 135, 139, 138, 135, 115, 102, 77, 68]},
  "MA": {"place": "Boston", "year": 1302, "months": [81, 90, 124, 124, 139, 128, 143, 131, 116, 95, 71, 59]},
  "IL": {"place": "Chicago", "year": 1308, "months": [66, 84, 109, 127, 139, 145, 158, 139, 120, 94, 70, 57]},
  "CO": {"place": "Denver", "year": 1595, "months": [100, 112, 146, 148, 155, 160, 158, 149, 140, 123, 108, 96]},
  "NC": {"place": "Charlotte", "year": 1446, "months": [94, 101, 120, 135, 147, 138, 144, 140, 128, 112, 101, 87]},
  "GA": {"place": "Atlanta", "year": 1402, "months": [92, 95, 118, 134, 144, 132, 134, 131, 120, 119, 96, 87]},
  "VA": {"place": "Richmond", "year": 1344, "months": [86, 95, 114, 126, 129, 137, 140, 132, 108, 107, 92, 78]},
  "MD": {"place": "Baltimore", "year": 1392, "months": [90, 99, 123, 132, 141, 140, 149, 136, 116, 105, 85, 77]},
  "PA": {"place": "Philadelphia", "year": 1359, "months": [80, 98, 126, 134, 136, 139, 146, 135, 112, 104, 78, 72]},
  "OH": {"place": "Columbus", "year": 1310, "months": [72, 78, 104, 128, 142, 143, 144, 133, 124, 100, 80, 61]},
  "MI": {"place": "Detroit", "year": 1291, "months": [65, 84, 108, 128, 141, 144, 152, 139, 120, 92, 66, 51]},
  "MN": {"place": "Minneapolis", "year": 1333, "months": [79, 93, 132, 129, 133, 140, 157, 137, 118, 90, 66, 59]},
  "WA": {"place": "Seattle", "year": 1088, "months": [40, 55, 82, 116, 137, 131, 143, 142, 102, 68, 38, 33]},
  "OR": {"place": "Portland", "year": 1128, "months": [35, 65, 87, 115, 133, 132, 155, 136, 114, 77, 45, 34]},
  "UT": {"place": "Salt Lake City", "year": 1484, "months": [75, 92, 128, 136, 159, 166, 166, 159, 135, 118, 82, 67]},
  "NM": {"place": "Albuquerque", "year": 1779, "months": [121, 127, 160, 171, 180, 173, 162, 155, 151, 143, 124, 112]}
} }
```

Mark: proven. Source: the calculator PVWatts (version 8) of the national laboratory, asked on 1 January 2027 by its API for one large town per state; weather file: NSRDB typical year. https://pvwatts.nlr.gov/ , API https://developer.nlr.gov/docs/solar/pvwatts/v8/

The free demo key gives about 10 calls an hour from one place, so these states could not be asked in this session. Missing: CT, SC, HI, LA, MO, AL, AK, AR, DE, DC, ID, IN, IA, KS, KY, ME, MS, MT, NE, NH, ND, OK, RI, SD, TN, VT, WV, WI, WY.

**The laboratory has a new name and a new address.** The old host `developer.nrel.gov` did not answer on 1 January 2027; `developer.nlr.gov` did. Software with the old host in its code is broken.

Builder rule: the value is only the first guess before the roof is drawn. Ask PVWatts for the address with the real tilt and direction, keep the answer with its date. A production key is free, one key for the whole system, on the server only.
<!-- yield -->

### 4.5 CO2 of the grid

| Fact | Mark | Source |
|---|---|---|
| Country: 767.2 lb CO2 per MWh = **0.348 kg per kWh** (data of 2023, second revision of June 2025) | proven | https://www.epa.gov/system/files/documents/2025-06/summary_tables_rev2.pdf |
| By grid area, lb per MWh: California CAMX 428.5 · Texas ERCT 733.9 · Florida FRCC 782.3 · New England NEWE 539.3 · New York City NYCW 864.5 · Northwest NWPP 631.7 · Southwest AZNM 703.7 · East RFCE 596.9 · Ohio valley RFCW 911.4 · South SRSO 842.3 · Virginia and Carolina SRVC 593.4 | proven | same |

Use the grid area of the post code, not the state. 1 lb = 0.45359237 kg.

---

## 5. Process: from order to power on

### 5.1 Home system (general path; days by state and utility)

```json
{
  "process": { "home": {
    "default": [
      { "key": "contract", "who": "both", "cancelBusinessDays": { "signedAtHome": 3, "TX": 5 } },
      { "key": "site_survey", "who": "installer" },
      { "key": "design_and_stamp", "who": "installer", "note": "an engineer's stamp where the town asks" },
      { "key": "interconnection_request", "who": "installer, in the customer's name", "papers": ["one-line drawing", "site plan", "data sheets"] },
      { "key": "building_permit", "who": "city or county" },
      { "key": "install", "who": "licensed contractor" },
      { "key": "inspection", "who": "city or county" },
      { "key": "permission_to_operate", "who": "utility", "needs": ["signed agreement", "passed inspection"] },
      { "key": "start", "who": "installer and customer", "rule": "never before permission_to_operate" },
      { "key": "incentive_claim", "who": "by programme" }
    ],
    "byState": {
      "CA": { "permit": "online and at once for standard home systems in cities and counties of some size", "permission_to_operate": { "limit": "30 working days from the full file" }, "shortFormToKw": 30, "papers": ["signed contract", "signed consumer guide of the state", "one-line drawing", "permit"] },
      "NY": { "toKw": 50, "application_check": "10 working days", "customer_fills_gaps": "30 working days", "meter": "10 working days", "acceptance_letter": "5 working days", "outOfQueueAfterMonths": 12 }
    }
  } }
}
```

| Fact | Mark | Source |
|---|---|---|
| California: the utility lets the system run within 30 working days of the full file | proven (copy of the law) | Public Utilities Code 2827, https://california.public.law/codes/public_utilities_code_section_2827 |
| California: cities and counties of some size must run an online permit that answers by itself (SB 379) | proven | https://www.energy.ca.gov/programs-and-topics/programs/residential-solar-permit-reporting-program-sb-379 |
| New York to 50 kW: days as above | unproven (reading help to the state rules) | https://sites.google.com/view/nys-sir-navigator/i-application/i-b-50-kw-or-less ; the rules: https://dps.ny.gov/distributed-generation-information |
| PG&E asks for application, one-line drawing, final permit, signed agreement | search summary | https://www.pge.com/en/clean-energy/solar/getting-started-with-solar.html |
| California: a contractor needs licence class A, B, C-10 or C-46; the number stands on the contract | search summary | same; licence office https://www.cslb.ca.gov/ |
| New York: no state licence for home work; counties and cities have their own | proven (earlier research), list **open** | the county or city |
| No law on a formal acceptance was found; the passed inspection and the letter of the utility are the turning points | open | lawyer |
| California: papers of a job are kept 5 years after its end | proven (copy of the law) | https://california.public.law/codes/business_and_professions_code_section_7111 |

Builder rules:
- Two outside clocks run at once: the town (permit, inspection) and the utility (request, permission). Both can send the job back. The job board needs two lanes, not one list.
- The town and the utility are found by the **address**, not by the state. Keep a list of both with own days, learned from own jobs.
- The app must block "system is on" before the utility's permission. Running before it is against the agreement.
- For a firm that buys: the day of `placed in service` decides the tax credit (by 31 December 2027 when the work began after 4 July 2026). It needs its own field and papers (part 3.1).

---

## 6. Products: which parts are allowed

```json
{
  "products": {
    "lists": [
      { "id": "ul61730", "what": "panels", "keeper": "test lab accepted by OSHA", "proof": "mark" },
      { "id": "ul1741sb", "what": "inverters", "keeper": "test lab accepted by OSHA", "proof": "mark, supplement SB (IEEE 1547-2018)" },
      { "id": "ul9540", "what": "battery systems", "keeper": "test lab accepted by OSHA", "proof": "mark", "unproven": true },
      { "id": "ul3700", "what": "plug-in sets", "keeper": "UL", "proof": "mark", "unproven": true },
      { "id": "cec", "what": "panels, inverters, batteries, meters, power controls", "keeper": "California Energy Commission", "states": ["CA"], "changes": "3 times a month" }
    ],
    "foreignEntity": {
      "for": "company that claims 48E or 45Y", "notFor": "home that buys",
      "needShareNotFromBarredMakersPct": { "system": { "2026": 40, "2027": 45, "2028": 50 }, "battery": { "2026": 55, "2027": 60, "2028": 65 } },
      "yearIs": "the year the building work began", "freeWhenBegunBefore": "2026-01-01"
    },
    "domesticContentBonus": { "points": 10, "sharePctBegunAfter2026": 55 }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| California's equipment list: panels, inverters, batteries, meters, power controls. Changed about the 1st, 11th and 21st of each month. By law free, but utilities and towns use it | proven | https://www.energy.ca.gov/programs-and-topics/programs/solar-equipment-lists |
| From **1 July 2027** a power control system needs UL 3141 to get on the list; the old list is frozen | proven | same page |
| Inverters: UL 1741 with supplement SB for the three large utilities of California | search summary of the state's form | https://www.energy.ca.gov/sites/default/files/2025-08/Inverter_Listing_Request_Instructions_ada.pdf |
| Share of cost not from a "prohibited foreign entity": 40 % (work began 2026), **45 % (2027)**, 50 % (2028); batteries 55, **60**, 65 % | proven | 26 USC 7701(a)(52)(B), https://www.law.cornell.edu/uscode/text/26/7701 |
| How the share is counted, and which paper the maker signs | proven (notice 2026-15) | https://www.irs.gov/pub/irs-drop/n-26-15.pdf |
| Shut-off on the roof: to 80 V within 30 seconds inside the field. California uses its code of 2025 since 1 January 2026 | search summary (code publisher, trade blog) | https://shop.iccsafe.org/2025-california-electrical-code-title-24-part-3.html |
| **Plug-in sets**: ten states have a law: UT, CA, CO, CT, ME, MD, NH, NJ, VT, VA. Those of CA, CO, NH, NJ and VA start in 2027. Most allow 1,200 W, Colorado 1,920 W. New York's governor said no. The full mark UL 3700 is asked for in CA, ME and VT; no set had it at the end of 2026 | unproven (two press articles of Dec 2026 agree) | https://www.canarymedia.com/articles/balcony-solar/balcony-plug-in-solar-panels-us-states ; https://www.pv-magazine.com/2026/12/29/how-plug-in-solar-captured-the-american-imagination-in-2026/ |

Builder rules:
- "FEOC" matters only when a **company** owns the system and claims the credit: a firm that buys, or a leasing company behind a home. For a home that pays cash the field is off.
- The share is counted per project and per year of the begin of the work, with signed papers of the makers. Store: maker, share or safe-harbor table used, paper, signer, date. Never let the app say "compliant": it says "share by the papers: 47 %, needed: 45 %".
- The electric code in force is a fact of the **town**, with an edition and a date, not of the country.

---

## 7. Pay (2027)

### 7.1 Mode: hand over, with the federal values for checks

The app collects hours, kinds of hours and extras, and hands over to a payroll company. States and cities add own taxes, so a full payslip is not made here.

```json
{
  "pay": {
    "mode": "hand_over", "targets": ["link to a payroll company", "CSV with earnings codes"],
    "federal": {
      "socialSecurity": { "workerPct": 6.2, "employerPct": 6.2, "yearCeiling": 192300 },
      "medicare": { "workerPct": 1.45, "employerPct": 1.45, "extraWorkerPctAbove": { "usd": 200000, "pct": 0.9 } },
      "futa": { "employerPct": 6.0, "creditUpToPct": 5.4, "base": 7000 },
      "withholding": {
        "form": "W-4 (2020 or later), Step 2 box not ticked", "table": "annual percentage method, standard schedule",
        "jobAdjustment": { "marriedJoint": 12900, "other": 8600 },
        "marriedJoint": [[0, 0], [20300, 10], [45900, 12], [124350, 22], [238550, 24], [436950, 32], [549400, 35], [813950, 37]],
        "single": [[0, 0], [8000, 10], [20800, 12], [60025, 22], [117125, 24], [216325, 32], [272550, 35], [669375, 37]],
        "headOfHousehold": [[0, 0], [16325, 10], [34575, 12], [85975, 22], [125425, 24], [224625, 32], [280875, 35], [677675, 37]]
      },
      "overtime": { "afterHoursPerWeek": 40, "factor": 1.5 },
      "contractorPaper": { "form": "1099-NEC", "fromUsd": { "2026": 2000, "2027": 2100 } }
    },
    "byState": {
      "CA": { "minimumWage": 17.40, "overtime": [ { "afterDay": 8, "factor": 1.5 }, { "afterDay": 12, "factor": 2 }, { "afterWeek": 40, "factor": 1.5 }, { "seventhDay": true, "factor": 1.5 } ], "disabilityWorkerPct": 1.4, "unemploymentBase": 7000, "lastPay": { "fired": "same moment", "left": "72 hours" }, "sickHoursPerYear": 40 },
      "TX": { "incomeTax": false, "lastPay": { "fired": "6 days", "left": "next pay day" }, "workersCompensation": "the company may go without" }
    },
    "federalHolidays2027": ["01-01", "01-18", "02-15", "05-31", "06-18", "07-05", "09-06", "10-11", "11-11", "11-25", "12-24", "12-31"]
  }
}
```

The brackets read: [wage of the year from, percent above it]. The adjusted year wage is the pay of the period times the periods, less the job adjustment (only when the Step 2 box is not ticked), less other amounts of the W-4.

| Fact | Mark | Source |
|---|---|---|
| Social Security to **192,300 $** in 2027, Medicare, extra 0.9 % above 200,000 $ | proven | Publication 15 (2027), https://www.irs.gov/pub/irs-pdf/p15.pdf |
| Withholding tables 2027, 12,900 $ and 8,600 $ | proven | Publication 15-T (2027), https://www.irs.gov/pub/irs-pdf/p15t.pdf |
| FUTA 6.0 % on the first 7,000 $, credit to 5.4 % (less in states that owe the federal fund, California among them in past years) | proven (rate, credit); states for 2026 open | https://www.irs.gov/taxtopics/tc759 |
| **Paper for contractors only from 2,000 $ (paid in 2026) and 2,100 $ (paid in 2027)**; it was 600 $ | proven | Publication 15 (2027), "What's new" |
| Overtime: federal above 40 hours a week 1.5 times | proven (earlier research) | https://www.dol.gov/agencies/whd/flsa |
| California: overtime by day, last pay, sick hours, 17.40 $ an hour since 1 January 2027 (cities higher) | proven (earlier research) | https://www.dir.ca.gov/dlse/FAQ_Overtime.htm ; https://www.dir.ca.gov/dlse/faq_paydays.htm ; https://www.dir.ca.gov/DLSE/LCO-Letter-to-Employers-New-Laws-2027.pdf |
| California: disability 1.4 % from the worker on all wages, unemployment base 7,000 $ | proven (earlier research) | https://edd.ca.gov/en/Payroll_taxes/Rates_and_Withholding/ |
| Federal holidays 2027: 4 July is a Sunday (Monday off), 19 June a Saturday and 25 December a Saturday (Friday off). Private firms need not give them | proven (days to July read; later ones worked out by the same rule) | https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/ |
| Part of overtime pay is free of federal income tax for the worker to 2028 (the worker claims it in the return; the year form W-2 shows the amount) | proven that it is in Publication 15; details not read | Publication 15 (2027) |
| A business project of 1 MW AC or more that wants the 30 % credit needs prevailing wage and apprentice hours, with records | proven (earlier research) | https://www.irs.gov/credits-deductions/prevailing-wage-and-apprenticeship-requirements |
| Lowest wages and sick leave of the other states | not collected | https://www.dol.gov/agencies/whd/minimum-wage/state (refused today) |

Builder rules:
- Overtime is a rule list per state: by day, by week, by seventh day. Work out the hour **kinds**, not the money, and hand them over.
- Ask the contractor for form W-9 before the first payment. Add up by calendar year of **payment**, and use the limit of that year.

---

## 8. Payments, lead places, messages

### 8.1 Payments

```json
{
  "payments": {
    "ways": [
      { "id": "check", "needs": ["check number"] },
      { "id": "ach", "needs": ["routing number", "account number", "kind of account", "written permission for a debit"] },
      { "id": "card" }, { "id": "wire" }, { "id": "lender", "note": "pays by milestone, may keep a dealer fee" }, { "id": "owner_company", "note": "lease or power contract" }, { "id": "cash" }
    ],
    "account": { "routing": "^[0-9]{9}$", "check": "weights 3-7-1, sum divisible by 10" },
    "code": null,
    "cardFee": { "default": "by state", "NY": "to the cost, full card price shown", "CA": "no added fee, a discount for cash is the safe way" },
    "cashReport": { "aboveUsd": 10000, "form": "8300", "days": 15, "customerLetterBy": "01-31" }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| More than 10,000 $ in cash in one or linked payments goes on form 8300 within 15 days, letter to the customer by 31 January | search summary of the tax office | https://www.irs.gov/instructions/i8300 |
| Check of the routing number | unproven (no page of the bank body found) | https://commons.apache.org/validator/apidocs/org/apache/commons/validator/routines/checkdigit/ABANumberCheckDigit.html |
| New York: card price only up to the cost, and the full card price is shown | search summary | https://www.governor.ny.gov/news/governor-hochul-announces-new-law-clarify-disclosure-credit-card-surcharges-goes-effect-sunday |
| California: a price holds all fees that must be paid (since 1 July 2024) | search summary | https://oag.ca.gov/system/files/attachments/press-docs/SB%20478%20FAQ%20%28B%29.pdf |
| First payment to a home contractor, trust account, lien notices | see part 2 and open-questions.md | |

### 8.2 Lead places and the right to sell

Own site, door to door, referral, bought leads, store stand, portal. Selling at the door brings a right to cancel (3 business days by the federal rule; states can give more).

```json
{
  "channels": { "sellerRegister": { "byState": {
    "TX": { "who": ["solar retailer", "each salesperson"], "office": "TDLR", "from": "2026-09-01", "cancelBusinessDays": 5,
            "contractMust": ["install by a licensed electrical contractor, name and number", "who gets permit and utility approval", "a linked loan ends when the contract is cancelled", "right to cancel"] },
    "CA": { "who": ["contractor", "home improvement salesperson"], "office": "CSLB" }
  } } }
}
```

| Fact | Mark | Source |
|---|---|---|
| **Texas: since 1 September 2026 each home solar seller and each salesperson needs a state registration.** The customer may cancel until the **fifth business day** after signing | proven | https://www.tdlr.texas.gov/media/pdf/RSR-at-a-glance.pdf ; Occupations Code 1806, https://statutes.capitol.texas.gov/Docs/OC/pdf/OC.1806.pdf |
| People employed by a licensed electrical contractor are mostly free of it | search summary | https://capitol.texas.gov/tlodocs/89R/analysis/html/SB01036F.htm |
| California: a home improvement salesperson is registered with the licence board | from common knowledge, unproven | https://www.cslb.ca.gov/ |

### 8.3 Messages

```json
{
  "channels": {
    "order": ["sms", "mail", "call"],
    "advert": { "callOrTextByMachine": "written yes with signature (electronic counts), number in it, not a condition of buying", "mail": "no yes needed, a way out is a must" },
    "hours": { "default": ["08:00", "21:00"], "clock": "place of the customer", "byState": { "TX": { "monSat": ["09:00", "21:00"], "sun": ["12:00", "21:00"] } } },
    "stopWords": ["stop", "quit", "end", "revoke", "opt out", "cancel", "unsubscribe"], "stopWithinBusinessDays": 10,
    "doNotCall": { "list": "national", "maxAgeDays": 31, "ownListYears": 5, "enquiryMonths": 3, "purchaseMonths": 18 },
    "mail": { "stopWithinBusinessDays": 10, "linkWorksDays": 30, "streetAddress": true, "finePerMailUsd": 53088 },
    "textRegister": "brand and campaign with the carriers' register (10DLC)",
    "whatsappAdverts": false,
    "recordCall": { "default": "one side knows", "CA": "all sides agree" }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| Written yes for adverts by dialling machine or recorded voice; hours 8 to 21; list not older than 31 days; stop within 10 business days; own list 5 years | proven | 47 CFR 64.1200, https://www.law.cornell.edu/cfr/text/47/64.1200 |
| **Since 25 November 2026** the company may name fixed ways to stop; a stop to an advert covers all adverts of that company, a stop to an order message only that kind | unproven for the day (law firm); the rule itself is in the federal register | https://public-inspection.federalregister.gov/2026-21821.pdf ; https://www.nelsonmullins.com/insights/alerts/fcc-download/all/fcc-adopts-overhaul-of-tcpa-consent-revocation-rules-revoke-all-narrowed-exclusive-opt-out-methods-permitted-and-fraud-alert-exemption-expanded |
| Mail: way out, street address, 10 business days, up to 53,088 $ for each wrong mail | proven | https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business |
| Texts from a normal number need brand and campaign in the carriers' register | unproven (seller of text services) | https://www.twilio.com/docs/messaging/compliance/a2p-10dlc.md |
| WhatsApp does not deliver adverts to US numbers | proven (rules of the platform) | https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/marketing-templates/per-user-limits/ |
| California: all sides must agree to a recording | proven (copy of the law) | https://california.public.law/codes/ca_penal_code_section_632.7 |

Builder rule: the rule follows the **customer's** place, not the company's. A Texas company that calls a Californian follows California on recording and the Pacific clock.

---

## 9. Notes for the builder

1. The pack is `default` + `byState`; towns and utilities are data under the state. A function without a value for the state says "not checked for this state" and does not guess.
2. Remove the 25D home credit from every calculation for work finished after 31 December 2025. A screen that still shows "30 % back" to a home buyer is wrong and can be a false promise in a sale.
3. In Texas the contract needs the licence number of the electrical contractor, the text on the linked loan and five business days to cancel; in California the state's guide and the licence number. Keep the contract text per state.
4. Before first use a lawyer of the state should confirm: contract text, right to cancel, lien notices, call and text rules; a tax adviser: sales tax on panels, 48E for a leased home system, foreign-entity papers.
