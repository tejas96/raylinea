# Market pack: India (IN)

Written 1 January 2027. All links were read on 1 January 2027 unless a line says otherwise.
Marks: **proven** = read in a law, a regulator, a ministry or a standards body. **unproven** = only press, a firm or a private copy. Nothing unproven goes into a pack without its mark.
Order: 1 address, phone, money, numbers, papers · 2 tax · 3 incentives · 4 energy · 5 process · 6 products · 7 pay · 8 payments, leads, messages · 9 notes for the builder.

---

## 1. Address, phone, dates, money, numbers, identity papers

### 1.1 Address

```json
{
  "market": "IN",
  "lines": ["premise", "street", "subLocality", "locality", "district?", "state", "postCode"],
  "printed": ["{premise}, {street}", "{subLocality}", "{locality} {postCode}", "{district?}", "{state}"],
  "labels": {
    "premise": "Flat / house no., building",
    "street": "Street",
    "subLocality": "Area",
    "locality": "City / town / village",
    "district": "District",
    "state": "State",
    "postCode": "PIN code"
  },
  "required": ["premise", "locality", "state", "postCode"],
  "postCode": { "pattern": "^[1-9][0-9]{5}$", "placeholder": "411038", "length": 6, "place": "right of or below the locality" },
  "extra": [{ "key": "digipin", "pattern": "^[2-9CFJKLMPT]{3}-?[2-9CFJKLMPT]{3}-?[2-9CFJKLMPT]{4}$", "required": false }],
  "regionSource": "regions"
}
```

| Fact | Value | Mark | Source |
|---|---|---|---|
| Post code | 6 digits, right of or below the locality name | proven | https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/indEn.pdf |
| Parts | premise + street, sub-locality, locality, state, post code; district and taluk in rural addresses | proven | same |
| First digit never 0 | 1 to 8 are regions, 9 is the army | unproven (common knowledge, no page opened) | — |
| DIGIPIN | 10-sign position code of the post office, beside the PIN. May-field | proven that it exists; sign set from the open technical paper, not re-read; the page did not open | https://www.indiapost.gov.in/digipin (not opened) |

### 1.2 States and union territories

`gst` = first two digits of the GSTIN and the "state code" on an invoice. `iso` = ISO 3166-2. `zone` = special category for the home solar subsidy (see 3.1).
The list of names is proven (36 = 28 states + 8 union territories). The GST codes agree in all private lists read; the official page of the e-invoice site did not open, so mark **gst: unproven until compared with the portal's master list**.

```json
[
 {"gst":"01","iso":"IN-JK","name":"Jammu and Kashmir","ut":true},
 {"gst":"02","iso":"IN-HP","name":"Himachal Pradesh"},
 {"gst":"03","iso":"IN-PB","name":"Punjab"},
 {"gst":"04","iso":"IN-CH","name":"Chandigarh","ut":true},
 {"gst":"05","iso":"IN-UK","name":"Uttarakhand"},
 {"gst":"06","iso":"IN-HR","name":"Haryana"},
 {"gst":"07","iso":"IN-DL","name":"Delhi","ut":true},
 {"gst":"08","iso":"IN-RJ","name":"Rajasthan"},
 {"gst":"09","iso":"IN-UP","name":"Uttar Pradesh"},
 {"gst":"10","iso":"IN-BR","name":"Bihar"},
 {"gst":"11","iso":"IN-SK","name":"Sikkim"},
 {"gst":"12","iso":"IN-AR","name":"Arunachal Pradesh"},
 {"gst":"13","iso":"IN-NL","name":"Nagaland"},
 {"gst":"14","iso":"IN-MN","name":"Manipur"},
 {"gst":"15","iso":"IN-MZ","name":"Mizoram"},
 {"gst":"16","iso":"IN-TR","name":"Tripura"},
 {"gst":"17","iso":"IN-ML","name":"Meghalaya"},
 {"gst":"18","iso":"IN-AS","name":"Assam"},
 {"gst":"19","iso":"IN-WB","name":"West Bengal"},
 {"gst":"20","iso":"IN-JH","name":"Jharkhand"},
 {"gst":"21","iso":"IN-OD","name":"Odisha"},
 {"gst":"22","iso":"IN-CG","name":"Chhattisgarh"},
 {"gst":"23","iso":"IN-MP","name":"Madhya Pradesh"},
 {"gst":"24","iso":"IN-GJ","name":"Gujarat"},
 {"gst":"26","iso":"IN-DH","name":"Dadra and Nagar Haveli and Daman and Diu","ut":true},
 {"gst":"27","iso":"IN-MH","name":"Maharashtra"},
 {"gst":"29","iso":"IN-KA","name":"Karnataka"},
 {"gst":"30","iso":"IN-GA","name":"Goa"},
 {"gst":"31","iso":"IN-LD","name":"Lakshadweep","ut":true},
 {"gst":"32","iso":"IN-KL","name":"Kerala"},
 {"gst":"33","iso":"IN-TN","name":"Tamil Nadu"},
 {"gst":"34","iso":"IN-PY","name":"Puducherry","ut":true},
 {"gst":"35","iso":"IN-AN","name":"Andaman and Nicobar Islands","ut":true},
 {"gst":"36","iso":"IN-TS","name":"Telangana"},
 {"gst":"37","iso":"IN-AP","name":"Andhra Pradesh"},
 {"gst":"38","iso":"IN-LA","name":"Ladakh","ut":true}
]
```

Trap: 25 (old Daman and Diu) and 28 (old Andhra Pradesh) still stand on old GSTINs. Accept them when READING an old number, never offer them. 97 = "Other Territory", 96 = foreign country on export papers.

### 1.3 Phone

```json
{ "dialCode": "+91", "nsnMin": 10, "nsnMax": 10, "nsnGroups": [5, 5],
  "mobile": "^[6-9][0-9]{9}$", "landline": "^[1-9][0-9]{9}$", "trunkPrefix": "0", "placeholder": "98450 27746" }
```

| Fact | Mark | Source |
|---|---|---|
| National number has 10 digits; area code (2 to 4) + subscriber number together also 10 | proven | https://www.trai.gov.in/sites/default/files/2025-02/Recommendation_06022025.pdf |
| The regulator advised in Feb 2025 a 10-digit closed plan for landlines and a 0 before each landline call; no order that puts it in force found | proven (advice), open (in force) | https://pib.gov.in/PressReleasePage.aspx?PRID=2100279 |
| Advert calls by voice come only from 140 numbers, service calls from 1600 numbers | see part 8 | — |

### 1.4 Dates and money

| Fact | Value | Mark | Source |
|---|---|---|---|
| Money | `₹12,34,567.50`; minus `-₹12,34,567.50` | proven | CLDR, printed with Node 22 Intl, `en-IN` |
| Short | `₹12L`, `₹1.2Cr` | proven | same |
| Percent | `8.9%` | proven | same |
| Date | `31 Jan 2027`; short `31/01/2027`; `31 January 2027` on papers | proven | same |
| Clock | CLDR writes `3:05 pm`. The present pack says `24h`: the owner's own choice, leave it | proven | same |
| Week | starts Sunday; weekend Sunday only | proven | same |
| Money year | 1 April to 31 March. The income tax law calls it **tax year** since 1 April 2026 (Act of 2025, section 3); "assessment year" is gone | proven | https://www.incometaxindia.gov.in/w/section-3-1 (search summary; the page answers 403) |
| Units | metre, mm², km; area in sq ft is what home owners say | sq ft: unproven (habit) | — |
| Paper | A4 | proven | ISO 216 use |

### 1.5 Company numbers

```json
[
 {"key":"gstin","label":"GSTIN","pattern":"^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$","length":15,"check":"mod36-luhn","tells":["state","pan"],"printOn":["quote","invoice"],"secret":false},
 {"key":"pan","label":"PAN","pattern":"^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$","length":10,"check":"last letter, rule not public","tells":["kind of holder: 4th letter"],"secret":"only when 4th letter is P"},
 {"key":"tan","label":"TAN","pattern":"^[A-Z]{4}[0-9]{5}[A-Z]$","length":10,"neededWhen":"company holds tax back from others"},
 {"key":"cin","label":"CIN","pattern":"^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$","length":21,"neededWhen":"company, not a one-person firm"},
 {"key":"udyam","label":"Udyam number","pattern":"^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$","neededWhen":"small firm that wants payment in 45 days"}
]
```

GSTIN check digit (tested here on `27AAPFU0939F1ZV`): for the first 14 signs take the value 0–35 (0-9, A-Z); multiply by 1, 2, 1, 2 …; add quotient and rest of a division by 36; check = (36 − sum mod 36) mod 36.

| Fact | Mark | Source |
|---|---|---|
| PAN: 3 letters AAA–ZZZ, 4th = kind of holder (P person, F firm, C company, H family, A group, T trust, B, L, J, G), 5th = first letter of the surname, 4 digits, check letter | proven | https://www.incometaxindia.gov.in/w/how-pan-is-formed-and-how-it-gets-its-unique-identity- (search summary) |
| GSTIN shape: 2 state, 10 PAN, 1 entity, Z, 1 check | proven by CGST rule 10; the sum rule itself is **unproven** (used in all tools, no public page) | https://cbic-gst.gov.in/gst-rules.html (index page opened; the text of rule 10 only as a search summary) |
| TAN, CIN, Udyam shapes | unproven (shapes from common use) | — |

### 1.6 Identity papers of a home customer

| Paper | Number and pattern | Who asks | May we store the number? | May we store a copy? |
|---|---|---|---|---|
| Aadhaar | 12 digits, first 2–9, check digit (Verhoeff). `^[2-9][0-9]{11}$` | subsidy portal (the customer logs in there), some banks, some grid companies | **No.** Keep the last 4 digits only | Only a copy with the first 8 digits masked, so that no one, also not we, can bring them back |
| PAN card | see above | bank above ₹2 lakh loan, tax held back | Yes, as a personal number: hidden on screen, never in a link or a mail | Yes, when a purpose is named |
| Voter card, driving licence, passport | free text | instead of Aadhaar | Only when a grid company form asks | same |
| Electricity bill in the customer's name | consumer number, per grid company | everyone | Yes | Yes |
| Bank proof (cancelled cheque or passbook) | IFSC `^[A-Z]{4}0[A-Z0-9]{6}$` + account 9–18 digits | subsidy | Yes, hidden | Yes |
| Proof of ownership or owner's consent | — | grid company, when the bill is in another name | Yes | Yes |

Rules to build in:
- "Do not collect, use or store Aadhaar number" after an offline check; a stored copy must be masked and not recoverable. Offer another paper instead; refusing Aadhaar must not stop the service. **proven**: https://www.uidai.gov.in/images/DosandDon_ts_for_Offline_Verification_Seeking_entities.pdf
- A private company must be registered as an offline verification entity before it checks Aadhaar at all, and cannot do it for somebody else. So our product stays out of it: **no Aadhaar field, a masked upload only.** **proven**: https://www.uidai.gov.in/ovse-faq
- Test number for the pattern: `9999 4105 7058` (published test number).


## 2. Tax on a solar sale (GST)

### 2.1 The rate

```json
{
  "tax": {
    "name": "GST", "strategy": "per_line_rate", "split": { "sameState": ["CGST", "SGST"], "otherState": ["IGST"], "unionTerritoryWithoutAssembly": ["CGST", "UTGST"] },
    "compositeSolar": {
      "since": "2025-09-22",
      "parts": [
        { "share": 70, "of": "gross contract value", "kind": "goods", "rate": 5, "hsn": "chapter 84, 85 or 94 (the line names the device, not one code)" },
        { "share": 30, "of": "gross contract value", "kind": "service", "rate": 18, "sac": "9954" }
      ],
      "blended": 8.9
    },
    "history": [
      { "from": "2022-07-18", "to": "2025-09-21", "goods": 12, "service": 18, "blended": 13.8 },
      { "from": "2025-09-22", "to": null, "goods": 5, "service": 18, "blended": 8.9 }
    ]
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| Solar devices and their parts went from 12 % to 5 % on 22 Sep 2025 | proven | https://pib.gov.in/PressReleasePage.aspx?PRID=2167486 ; rate notification 9/2025, Schedule I no. 437 (state copy): https://www.mahagst.gov.in/public/uploads/mvatservices/1760688140Notification%20No.%209_2025-State%20Tax%20(Rate).pdf |
| When one supplier sells goods **and** work, 70 % of the gross price counts as goods and 30 % as work. The law fixes it; the real cost does not matter | proven (explanation to no. 437) | same notification |
| The rate has no test on the customer: homes and firms pay the same | proven | same |
| Battery (8507) and inverter (8504) sold **alone**: 18 % | proven | same, Schedule II |
| Battery **inside** one contract with the system: 70/30 or 18 % on the battery | **stays open**: no circular found. Trade guides write 18 % for hybrid packs | tax adviser |
| Roof raising structure in the same contract | **stays open** as above; the product must let the company choose "in the system" or "own line, 18 %" | tax adviser |
| The 57th Council (8 Oct 2026) changed processes, not these rates | proven | https://gstcouncil.gov.in/sites/default/files/2026-10/press_release_0.pdf |
| The subsidy is paid to the home later and does not lower the taxed price | proven by the scheme's pay way; § 15(2)(e) leaves out only subsidies by the state that go to the seller (reading of the law) | https://cbic-gst.gov.in/gst-invoice-rules.html , pack part 3 |
| The 12 % pair stays in the history: a credit note for a bill of before 22 Sep 2025 uses the old rate | reading of the law | — |

Worked sum for ₹1,80,000 before tax, same state: goods 1,26,000 → CGST 3,150 + SGST 3,150; work 54,000 → CGST 4,860 + SGST 4,860; tax 16,020; total 1,96,020. (Checked: 1,80,000 × 8.9 % = 16,020.)

**Place of supply:** goods with fitting at a site: the place of the site. Work on a building: where the building stands. So the state of the **site** and the state of our GSTIN decide the split, not the state of the customer's post address. https://cbic-gst.gov.in/ (IGST Act, s. 10(1)(d) and 12(3)) — **unproven** here: known law, page not opened today.

### 2.2 The invoice (rule 46)

Name, address and GSTIN of the seller · number, at most 16 signs (letters, digits, `-`, `/`), once per money year · date · buyer, and GSTIN when registered · buyer not registered and value from ₹50,000: name, address, place of delivery, state and its code · HSN or SAC · words · quantity and unit · value, and value after price cut · rate and amount of CGST, SGST/UTGST, IGST · place of supply with the state's name · reverse charge yes or no · signature or digital signature. Goods: 3 marked copies; services: 2.
**proven** (text of 2017): https://cbic-gst.gov.in/gst-invoice-rules.html ; number rule by search summary: https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter6/rule46_v1.00.html

| Rule | Value | Mark | Source |
|---|---|---|---|
| HSN digits | 4 up to ₹5 crore turnover (for registered buyers), 6 above | unproven today | — |
| Advance for goods | no GST until the invoice | proven by search summary | https://gstcouncil.gov.in/sites/default/files/2024-05/notfctn-66-central-tax-english.pdf |
| Advance for work | GST at once, with a receipt voucher. So the advance on a solar job is split 70/30: GST now on the 30 % part only | reading of both rules; **ask the tax adviser** | — |
| Credit note | counts for tax only until 30 November after the money year, or the yearly return if sooner | proven by search summary | https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter7/section34_v1.00.html |
| Price cut given after the sale without an earlier deal | credit note with GST allowed since 1 Nov 2026 when the buyer gives back the credit | unproven (press; names notification 03/2026) | https://calcguru.in/tax-updates/gst-post-sale-discount-credit-note-refund-amendments-1-november-2026/ |

### 2.3 E-invoice and e-way bill

```json
{
  "eInvoice": {
    "model": "cleared_by_state", "thresholdTurnover": 50000000, "thresholdLooksAt": "any money year since 2017-18, all GSTINs of one PAN",
    "buyers": ["registered", "export"], "notFor": ["private person"],
    "reportWithinDays": { "fromTurnover": 100000000, "days": 30 },
    "cancelWithinHours": 24,
    "since2027": ["self-invoice for reverse charge (unregistered supplier)", "import of services"],
    "returns": ["IRN 64 hex signs", "signed QR", "Ack no."]
  },
  "eWayBill": { "aboveValue": 50000, "numberDigits": [12, 14], "fourteenFrom": "2027-01-01" }
}
```

| Fact | Mark | Source |
|---|---|---|
| The limit is still ₹5 crore (notification 10/2023, since 1 Aug 2023). No cut to ₹2 crore | unproven (firm that read the Gazette on 28 Dec 2026) | https://ecorpit.com/gst-e-invoice-limit-applicability-2027/ |
| From ₹10 crore the invoice must be reported within 30 days | unproven (names the advisory of the GST network of 5 Nov 2024) | https://taxguru.in/?p=1089104 |
| From 1 Jan 2027 our own invoices under reverse charge need an IRN too (notification 04/2026 of 26 Oct 2026) | unproven (two firms, same number and date) | https://ecorpit.com/gst-e-invoice-limit-applicability-2027/ , https://taxguru.in/goods-and-service-tax/gst-invoicing-rcm-invoices-1-january-2027-28-faqs.html |
| E-way bill number grows from 12 to 14 digits on 1 Jan 2027: keep it as text, take both | unproven (copy of the GST network's notice of 4 Nov 2026) | https://www.caalley.com/gst26/gst_advisory1104.pdf |
| E-invoice to private persons: not a duty. A free-will pilot is talked about; no order found | unproven (press) | search of 1 Jan 2027 |
| Write-to-the-rupee: tax rounds to the whole rupee, from 50 paise up (s. 170) | proven by search summary | https://navimumbai.icai.org/detail/28307.aspx |
| Keep GST books and invoices 72 months from the due day of the yearly return | proven by search summary | https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter8/section36_v1.00.html |

## 3. Incentives

### 3.1 PM Surya Ghar: Muft Bijli Yojana (home, country-wide)

```json
{
  "incentives": [{
    "id": "pmsg-residential", "kind": "cash_after_work", "paidTo": "customer_bank", "from": "2024-02-13", "workSentInBy": "2027-03-31",
    "formula": {
      "type": "steps_by_kwp", "round": "part of a kWp counts by share",
      "general":  [{ "uptoKwp": 2, "perKwp": 30000 }, { "uptoKwp": 3, "perKwp": 18000 }], "capGeneral": 78000,
      "special":  [{ "uptoKwp": 2, "perKwp": 33000 }, { "uptoKwp": 3, "perKwp": 19800 }], "capSpecial": 85800
    },
    "specialStates": ["UK", "HP", "JK", "LA", "AR", "AS", "MN", "ML", "MZ", "NL", "SK", "TR", "AN", "LD"],
    "onePer": "connection",
    "status": { "2026-12-18": "paused", "2027-01-04T16:00:00+05:30": "open", "2027-04-01": "closed" }
  }, {
    "id": "pmsg-society", "kind": "cash_after_work", "perKwp": { "general": 18000, "special": 19800 },
    "use": "common facilities incl. EV charging", "capKwp": 500, "alsoCap": "3 kWp per house"
  }]
}
```

| Fact | Mark | Source |
|---|---|---|
| 30,000 per kWp for the first 2, 18,000 for the third, nothing above; 78,000 is the top | proven | guidelines: https://cdnbbsr.s3waas.gov.in/s3716e1b8c6cd17b771da77391355749f3/uploads/2025/07/202507081690964295.pdf ; https://pib.gov.in/PressReleasePage.aspx?PRID=2010130 |
| Special states 33,000 and 19,800 (sum for 3 kWp: 85,800). List: Uttarakhand, Himachal Pradesh, J&K, Ladakh, the North East with Sikkim, Andaman & Nicobar, Lakshadweep | proven | same guidelines (note on benchmark cost) |
| Society or RWA: 18,000 (special 19,800) per kWp for common use, to 500 kWp, at 3 kWp per house, with homes' own systems counted in | proven | same guidelines |
| Panels must be made here with cells made here (DCR). A home that **gives the subsidy up** may use other panels, until 31 Mar 2027 | proven: guidelines; the second by the order of 16 Dec 2026, point 11, only when asked for on the national portal | https://mnre.gov.in/static/uploads/2026/12/73b53fd0821e88221b88f0d1e32eb0e8.pdf |
| Money comes about 15 days after the request for it | proven | https://pib.gov.in/PressReleasePage.aspx?PRID=2244670 |
| Loan: no security, at most ₹2,00,000, repo rate + 0.5 points = **5.75 %**, 10 years, 6 months without payment | proven (annual report, July 2026); the rate moves with the repo rate | https://cdnbbsr.s3waas.gov.in/s3716e1b8c6cd17b771da77391355749f3/uploads/2026/07/20260723515585394.pdf |
| The installer promises 5 years of care, gives a bank guarantee of ₹2.5 lakh per state or ₹25 lakh for the whole country | proven | same report, 3.1.6 |
| The number of 1 crore cases was reached: **no new applications since 18 Dec 2026**; the portal opens again on **4 Jan 2027, 16:00** | unproven (press on a ministry paper of 21 Dec 2026; the paper itself is not on the site) | https://mercomindia.com/pm-surya-ghar-revises-timelines-portal-to-reopen-on-january-4-2027 , https://www.theweek.in/wire-updates/business/2026/12/24/pm-surya-ghar-portal-to-reopen-on-january-4-mnre-secy.html |
| Clocks since 22 Dec 2026: vendor chosen in **7 days**, signed agreement up in **7 days**, details of the finished work in **30 days** from the choice; loan asked in 7 days, bank answers in 15, work details 30 days after the first loan money. Late = taken off each week, may apply again; another vendor gives no new time | unproven (same press) | https://solarquarter.com/2026/12/23/mnre-tightens-pm-surya-ghar-deadlines-introduces-weekly-application-archiving-ahead-of-2027-target/ |
| No new vendor since 22 Dec 2026; open cases at most **25 %** of the vendor's finished ones; none finished = no case; loan cases waiting above 5 % = stop; old records (serials, photos) must be filled by **15 Jan 2027** | unproven (same press) | same |
| No new loan request from 28 Feb 2027 | unproven (same press) | same |
| **After 31 March 2027:** nothing decided. Press: a longer time of 3 to 4 months and a next phase are talked about | open | https://www.business-standard.com/india-news/govt-weighs-industry-proposals-for-next-phase-of-rooftop-solar-scheme-126080501770_1.html ; who can answer: the ministry (MNRE) |

Builder rule: a quote made after 1 Mar 2027 must not take the subsidy for sure. Show it as "if the work is sent in by 31 March 2027". After the date: the default is **no subsidy** until the pack gets a new version.

### 3.2 State money on top (official table of July 2026)

Source for all rows: MNRE annual report 2025-26, 3.1.6 (f), https://cdnbbsr.s3waas.gov.in/s3716e1b8c6cd17b771da77391355749f3/uploads/2026/07/20260723515585394.pdf — **proven** as of July 2026. Budgets run out: check the state before a quote.

```json
{
  "stateTopUps": {
    "UP": { "perKw": 15000, "maxKw": 2 },
    "HR": { "perKw": 25000, "maxKw": 2, "only": "poor families", "upTo": true },
    "GA": { "percentOfCost": [{ "uptoKw": 10, "pct": 50 }, { "uptoKw": 30, "pct": 10 }] },
    "DH": { "perKw": 10000, "maxKw": 3 },
    "LA": { "steps": [{ "uptoKw": 2, "perKw": 20000 }, { "uptoKw": 3, "perKw": 10000 }] },
    "DL": { "perKw": 10000, "maxKw": 3, "cap": 30000 },
    "AS": { "perKw": 15000, "maxKw": 3, "cap": 45000 },
    "OD": { "steps": [{ "uptoKw": 2, "perKw": 25000 }, { "uptoKw": 3, "perKw": 10000 }], "cap": 60000 },
    "JK": { "perKw": 3000, "maxKw": 3 },
    "LD": { "steps": [{ "uptoKw": 2, "perKw": 45000 }, { "uptoKw": 3, "perKw": 27000 }] },
    "AN": { "steps": [{ "uptoKw": 2, "perKw": 45000 }, { "uptoKw": 3, "perKw": 27000 }] },
    "MZ": { "perKwByDistance": { "city area": 12000, "to 100 km": 14000, "to 200 km": 16000, "above": 18000 }, "maxKw": 10 },
    "RJ": { "perSystem": 17000, "maxKw": 5 },
    "NL": { "perSystem": 50000, "maxKw": 3 },
    "CG": { "bySize": { "1": 15000, "2": 30000 } }
  }
}
```

| Newer, only in the press | Mark | Source |
|---|---|---|
| Gujarat: top-up for small systems up to 2.18 kW (Oct 2026); one firm writes 10,000 per kW, at most 20,000 | unproven | https://mercomindia.com/gujarat-announces-top-up-subsidy-for-smaller-pm-surya-ghar-consumers |
| Bihar: 10,000 per kW, at most 20,000 | unproven | https://mercomindia.com/bihar-offers-rooftop-solar-subsidy-top-up-of-%E2%82%B910000-kw-under-pm-surya-ghar |
| Maharashtra, Tamil Nadu: reports of state money for small users; no amount found that two sources share | open | the state energy office |

**Haryana lends the rest of the price without interest** (proven for the southern company: circular D-09/2026 of 30 July 2026, https://dhbvn.org.in/staticContent/saleregulation/salecircular/circular2026/SC_D_2026-09.pdf ; the same scheme for the northern company not read):

```json
{ "HR": { "supplierLoan": {
    "basis": { "pricePerKw": 55000, "customerPaysFirstPct": 10 },
    "interestFree": { "perKw": 19500, "maxKw": 5 },
    "examples": { "1": [5500, 30000, 19500, 0], "2": [11000, 60000, 39000, 0], "3": [16500, 78000, 58500, 12000], "4": [22000, 78000, 78000, 42000], "5": [27500, 78000, 97500, 72000] },
    "exampleColumns": ["paid first", "national subsidy", "lent without interest", "rest paid by the customer"],
    "paidBack": "with 24 monthly or 12 two-monthly electricity bills",
    "who": ["home that paid its last bill in time and owes nothing on any connection", "staff of the state", "poor family 1.8 to 3 lakh a year: 10000 per kW state money and 9500 per kW lent, to 2 kW", "poor family to 1.8 lakh: 25000 per kW or 40 % of the real cost, the lower, to 2 kW"],
    "moneyComes": "after the national subsidy came, to the customer's account" } } }
```

In the same state the cost of the net meter and the load deposit can go on the first bill after the start (circular D-10/2026 of 10 August 2026, https://dhbvn.org.in/staticContent/saleregulation/salecircular/circular2026/SC_D_2026-10.pdf , proven). Builder rule: this is a **kind of help the pack needs**: money lent by the supplier and paid back with the bill, beside "subsidy" and "bank loan".

State money comes through the national portal too and only when all rules of the scheme are kept (guidelines, above).

---

## 4. Energy

### 4.1 Home tariff by state

`slabs`: [to unit, INR per unit]; the last slab has no end. `telescopic`: each unit pays the rate of its own slab. `nonTelescopic`: all units pay one rate.
Rates are before duty and before the monthly fuel surcharge. They are for one month.

```json
{
  "energy": { "homeTariff": {
    "MH": { "supplier": "MSEDCL", "from": "2026-04-01", "to": "2027-03-31", "slabs": [[100, 5.56], [300, 12.40], [500, 16.64], [null, 19.13]], "includes": "energy 3.96 / 10.80 / 15.03 / 17.53 + wheeling 1.60",
            "fixed": { "single": 130, "three": 435, "per": "connection" }, "bpl": { "rate": 1.48, "fixed": 35 }, "dutyPct": 16,
            "next": { "from": "2027-04-01", "slabs": [[100, 5.43], [300, 12.28], [500, 16.44], [null, 19.01]], "fixedSingle": 135 } },
    "GJ": { "supplier": "DGVCL, MGVCL, PGVCL, UGVCL (town)", "from": "2026-04-01", "slabs": [[50, 3.05], [100, 3.50], [250, 4.15], [null, 5.20]],
            "fixedByLoadKw": [[2, 15], [4, 25], [6, 45], [null, 70]], "fuelPerUnit": 2.45, "dutyPct": 15 },
    "RJ": { "supplier": "Jaipur, Ajmer, Jodhpur", "from": "2026-04-01", "slabs": [[50, 4.75], [150, 6.00], [500, 7.00], [null, 7.50]], "fixedByUse": [[150, 150], [300, 300], [500, 500], [null, 800]] },
    "UP": { "supplier": "five companies under UPPCL (town)", "orderOf": "2026-07-02", "slabs": [[150, 5.50], [300, 6.00], [null, 6.50]], "fixedPerKw": 110, "village": { "slabs": [[100, 3.35], [150, 3.85], [300, 5.00], [null, 5.50]], "fixedPerKw": 90 }, "smallest": { "when": "1 kW and at most 100 units a month", "slabs": [[100, 3.00]], "fixedPerKw": 50 }, "dutyPct": 5 },
    "KA": { "supplier": "BESCOM and others", "from": "2026-04-01", "slabs": [[null, 5.80]], "fixedPerKw": 150, "surchargesPerUnit": { "pension": 0.35, "trueUp": 0.56 }, "solarRebatePerKw": 25, "dutyPct": 9 },
    "TN": { "supplier": "TNPDCL", "from": "2026-07-01", "billEveryMonths": 2, "fixed": 0,
            "fullRatesForTwoMonths": [[400, 5.10], [500, 6.90], [600, 9.10], [800, 10.30], [1000, 11.45], [null, 12.60]],
            "paidByHomeForTwoMonths": { "to500": [[200, 0], [400, 4.70], [500, 6.30]], "above500": [[100, 0], [400, 4.70], [500, 6.30], [600, 8.40], [800, 9.45], [1000, 10.50], [null, 11.55]] } },
    "TS": { "supplier": "TGSPDCL, TGNPDCL", "from": "2026-04-01", "to": "2027-03-31", "byMonthlyUse": {
            "0-100": [[50, 1.95], [100, 3.10]], "101-200": [[100, 3.40], [200, 4.80]], "201+": [[200, 5.10], [300, 7.70], [400, 9.00], [800, 9.50], [null, 10.00]] }, "fixedPerKw": 10, "fixedPerKwAbove800": 50 },
    "AP": { "supplier": "APSPDCL, APCPDCL, APEPDCL", "from": "2026-04-01", "slabs": [[30, 1.90], [75, 3.00], [125, 4.50], [225, 6.00], [400, 8.75], [null, 9.75]], "fixedPerKw": 10 },
    "KL": { "supplier": "KSEB", "from": "2025-04-01", "to": "2027-03-31", "telescopicTo": 250, "slabs": [[50, 3.35], [100, 4.25], [150, 5.35], [200, 7.20], [250, 8.50]],
            "nonTelescopic": [[300, 6.75], [350, 7.60], [400, 7.95], [500, 8.25], [null, 9.20]],
            "fixedSingle": { "50": 50, "100": 85, "150": 105, "200": 140, "250": 160, "300": 220, "350": 240, "400": 260, "500": 285, "more": 310 },
            "fixedThree": { "50": 130, "100": 175, "150": 205, "200": 215, "250": 235, "300": 240, "350": 250, "400": 260, "500": 285, "more": 310 }, "dutyPct": 10 },
    "MP": { "supplier": "east, west and central company", "from": "2026-04-01", "slabs": [[50, 4.71], [150, 5.67], [300, 7.05], [null, 7.24]], "fixed": "81 to 50 units, 134 to 150 units, above that 30 for each 15 units begun; village 67, 111 and 28", "smartMeterTo10kW": { "from": "09:00", "to": "17:00", "pct": -20 }, "prepaidPerUnit": -0.25, "dutyPct": 9 },
    "DL": { "supplier": "BRPL, BYPL, TPDDL, NDMC", "from": "2021-10-01", "slabs": [[200, 3.00], [400, 4.50], [800, 6.50], [1200, 7.00], [null, 8.00]], "fixedPerKwByLoad": [[2, 20], [5, 50], [15, 100], [25, 200], [null, 250]], "surchargePct": 8, "dutyPct": 5 },
    "HR": { "supplier": "UHBVN, DHBVN", "from": "2026-04-01", "to2kWAndMonthly100": [[50, 2.20], [100, 2.70]], "to5kW": [[150, 2.95], [300, 5.25], [500, 6.45], [null, 7.10]], "above5kW": [[500, 6.50], [1000, 7.15], [null, 7.50]], "fixedPerKw": { "to5kW": "50 when the use is above 300 units, else 0", "above5kW": 75 } },
    "PB": { "supplier": "PSPCL", "from": "2026-04-01", "to": "2027-03-31", "byLoadKw": { "2": [[300, 3.85], [null, 7.05]], "7": [[300, 4.25], [null, 7.05]], "20": [[300, 5.00], [null, 7.05]] }, "fixedPerKw": { "2": 50, "7": 70, "20": 100 }, "freeUnitsPerMonth": 300 }
  } }
}
```

| State | Mark | Source |
|---|---|---|
| Maharashtra | rates **proven**; duty 16 % and three-phase 435 unproven | order of 25 March 2026 in case 75 of 2025, table for 2026-27, pages 94 to 96, https://www.mahadiscom.in/wp-content/uploads/2026/07/Tariff-Order_Case-No.-75-of-2025-dated-25th-March-2026.pdf |
| Kerala | rates **proven** (text of the official circular, private copy); duty unproven | https://anwarbio.github.io/kseb-bill-calculator/Tariff%20Revision%20Circular%202025-2027-17429697391004759589.pdf |
| Delhi | rates proven for the order of 30 Sep 2021 (copy of an institute); still in force by press of 2026. A new order can come | https://cer.iitk.ac.in//cer_docs_uploaded/DL_DR_TRF_TR_2021-09-30_Original_430.pdf ; https://www.derc.gov.in/ |
| Telangana | search summary of the official schedule; the site asked for a login | https://www.tgsouthernpower.org/resources/PDF/Tariffs/69tarifffile.pdf |
| Gujarat | first slabs (3.05, 3.50, 4.15) in a search summary of the official schedule; the last slab, the fixed charge and the duty unproven | https://gercin.org/wp-content/uploads/2026/03/Tariff-Schedule-of-DGVCL-MGVCL-PGVCL-UGVCL-w.e.f.-01.04.2026.pdf (could not be opened) |
| Karnataka | unproven (two firms agree) | https://www.vaultproptech.com/tools/bescom-bill-calculator ; the regulator: https://kerc.karnataka.gov.in/ |
| Haryana | **proven**: circular D-06/2026 of the southern company, 13 May 2026, in force from 1 April 2026 | https://dhbvn.org.in/staticContent/saleregulation/salecircular/circular2026/SC_D_2026-06.pdf |
| Uttar Pradesh | **proven**: order of 2 July 2026, rate schedule LMV-1, pages 417 to 422. It starts seven days after the newspaper notice; the rates did not change. Duty unproven | https://pvvnl.org/uploads/pdf_file/1783407079.pdf |
| Madhya Pradesh | **proven**: order for 2026-27, schedule LV 1.2, pages 200 to 202, sun hours page 219 and 220. Duty unproven | https://mperc.in/uploads/petition_order_document/MPERC_Pno_140_2025_State_DISCOMs_ARR_RST__ORDER_FY_2026_27_FINAL_ORDER.pdf |
| Punjab | unproven (a guide and a calculator agree; press confirms 3.85). An appeal against the cut is open | https://www.aaptaxlaw.com/online/punjab-bijli-bill-pspcl-naya-connection-hindi.html |
| Andhra Pradesh | **proven** for the southern company: its filing for 2027-28 prints the rates now charged (order of 25 March 2026; 120 per kW a year) | https://www.apspdcl.in/files/regulatory/ARR27-28/APSPDCL%20ARR%20%26%20Tariff%20Proposals%20for%20FY%202027-28.pdf |
| Rajasthan | unproven: **one** calculator site. Its values for six other states are the same as the official ones, which speaks for it. By press a surcharge of 0.70 a unit to 100 units and 1.00 above comes on top | https://electricbilltool-com.pages.dev/jvvnl-unit-rate-calculator ; https://www.pinkcitypost.com/rajasthan-electricity-rates-unchanged-for-2026-27-ev-charging-fixed-charge-abolished/ |
| Tamil Nadu | full rates **proven**: order 7 of 2026, dated 7 December 2026, in force back from 1 July 2026, page 38. What the home pays after the money of the state is **unproven** (calculator site and press): 200 units free in two months for homes up to 500 units (since 10 May 2026), and the state also pays the rise of July 2026. Bills every two months, no fixed charge | https://www.tnpdcl.org/static/tnpdcl/assets/files/tariff/2026/TO122026.pdf ; https://electricbilltool-com.pages.dev/tangedco-unit-rate-calculator ; https://www.dtnext.in/news/tamilnadu/tnerc-clears-348-power-tariff-hike-but-tamil-nadu-govt-to-absorb-rs-1054-crore-burden |

Builder rules:
- A tariff is **data with a date**, entered by the company or by an import, never in code. Each state issues a new one most years from 1 April. The last day of the present ones is 31 March 2027: warn from February on.
- In Madhya Pradesh the fixed charge follows the units **bought**, so solar lowers it too (regulation 8A (5)); the same must be checked for Rajasthan and Kerala.
- Solar takes away the **dearest** units first when the slabs are telescopic. In Kerala a home that falls below 250 units changes to another table: count both bills in full and take the difference, never "units x average price".
- The fixed charge stays. It hangs on the contract load (KA, UP, AP, DL, HR, PB, TS), on the use (RJ, KL, MP) or on the connection (MH).
- Homes with free units (Punjab 300 a month, Tamil Nadu 200 in two months, Karnataka to 200 a month, Delhi to 200; all by press) save **nothing** on these units. Ask for the free scheme before you show a saving.
- Maharashtra: above 100 units the price more than doubles. A home with 90 units has a weak case for solar, one with 350 units a strong one.

### 4.2 Price by time of day

| Fact | Mark | Source |
|---|---|---|
| Country rule of 2023: in the sun hours (8 hours) 10 to 20 % below the normal price, in the peak 10 to 20 % above for homes and 20 % for firms; firms above 10 kW since 1 Apr 2024, all others but farms from 1 Apr 2025, at the latest with a smart meter | proven (earlier research) | https://pib.gov.in/PressReleasePage.aspx?PRID=1934673 |
| Kerala: homes above 250 units a month are billed by time; 10 % off in the day | proven (circular above) | same as Kerala above |
| Madhya Pradesh: 20 % off the unit price from 9 to 17 h for homes to 10 kW with a smart meter; homes above 10 kW also pay 10 % more from 6 to 9 h and 17 to 22 h. So solar power used at home in these hours saves **20 % less** | proven | order for 2026-27, pages 219 and 220 (link in the table above) |

### 4.3 Energy sent out: rule by state

```json
{
  "energy": { "export": {
    "MH": { "kinds": ["net", "net_billing", "gross", "behind_meter"], "settle": [ { "toKw": 3, "every": "year", "windows": 1 }, { "belowKw": 10, "every": "month", "windows": 1 }, { "belowKw": 100, "every": "month", "windows": 4, "from2030-04": 8 } ], "restInr": 2.82, "restYear": "2026-27", "restFrom3kWHome": "12 % of the average green price", "newRuleFrom": "2026-12-21" },
    "GJ": { "kinds": ["net", "net_billing", "gross", "group", "virtual"], "minKw": 1, "maxKw": 1000, "home": { "settle": "full, by bill, no banking charge", "restInr": 2.25 }, "other": { "settleMaxPctOfImport": 30, "rest": "lost" }, "newRuleFrom": "2026-10-30" },
    "RJ": { "kinds": ["net", "net_billing"], "netRestInr": 3.26, "netBillingInr": 3.65 },
    "KA": { "kinds": ["net", "gross"], "exportInr": { "noSubsidy": 3.89, "withSubsidyFrom": 1.96 }, "years": 25, "startFrom": "2026-08-25", "startTo": "2029-06-30" },
    "KL": { "kinds": ["net", "net_billing", "gross", "group", "virtual"], "homeMaxKw": 20, "batteryPctOfYield": [ { "aboveKw": 10, "toKw": 15, "pct": 10 }, { "aboveKw": 15, "toKw": 20, "pct": 20 }, { "aboveKw": 5, "toKw": 10, "pct": 10, "forRequestsFrom": "2027-04-01" } ], "industryMaxKw": 500, "farmMaxKw": 3000, "rest": "paid by 30 April at a price set by the regulator" },
    "UP": { "kinds": ["net", "gross"], "minKw": 1, "maxKw": 2000, "restInr": 2.00 },
    "TS": { "kinds": ["net", "gross", "group", "virtual"], "restInr": 2.57 },
    "AP": { "kinds": ["net", "gross"], "settle": "month" },
    "DL": { "kinds": ["net", "group", "virtual"], "rest": "average buying price of the supplier at the end of the year", "statePayPerUnit": [ { "toKw": 3, "inr": 3 }, { "toKw": 10, "inr": 2 } ], "statePayYears": 5 },
    "HR": { "kinds": ["net", "gross"], "maxKw": 500 },
    "PB": { "kinds": ["net", "group", "virtual"], "maxKw": 500 },
    "TN": { "kinds": ["net", "net_feed_in", "gross"], "networkChargePerUnit": 1.27, "homeShareOfCharge": { "to10kW": 0.20, "above10kW": 0.75 } },
    "MP": { "kinds": ["net", "gross", "group", "virtual"], "minKw": 1, "maxKw": { "net": 500, "gross": 1000, "group": "below 100", "virtual": "below 100" }, "maxShareOfLoadPct": 100, "settle": { "every": "month", "carryOver": true, "yearStarts": "10-01", "sameTimeBlockFirst": true }, "rest": "lowest price won in a solar tender of the state in the year before, paid by 15 November", "fixedChargeOn": "units bought from the grid", "feeInr": 1000, "feeUnderHomeScheme": 0 }
  } }
}
```

| State | Mark | Source |
|---|---|---|
| Kerala | **proven** (regulations of 2025, rules 6.2 to 6.4, private copy of the gazette) | Kerala State Electricity Regulatory Commission (Renewable Energy and Related Matters) Regulations, 2025; copy read: https://simpliance.in/download/file/dXBsb2Fkcy9nb3Z0bm90aWZpY2F0aW9uL05vdGlmaWNhdGlvbiBvbiB0aGUgS2VyYWxhIFN0YXRlIEVsZWN0cmljaXR5IFJlZ3VsYXRvcnkgQ29tbWlzc2lvbiAoUmVuZXdhYmxlIEVuZXJneSBhbmQgUmVsYXRlZCBNYXR0ZXJzKSBSZWd1bGF0aW9ucywgMjAyNS5wZGY= |
| Uttar Pradesh | proven for the rule of 2019 (summary of an official body); three changes since, the last of 3 June 2025 not read | https://www.cbip.org/RegulationsData/UP/Net%20Metering%202019/UPERC%20RSPV-2019%20Summary.pdf |
| Delhi | state pay per unit **proven**; the rest price from the supplier's question page (search summary). To 10 kW: no study, no fee, all done in 10 days, above 10 kW in 25 days (**proven**) | https://solar.delhi.gov.in/page/about-delhi-solar-energy-policy ; https://www.derc.gov.in/sites/default/files/Net%20Metering%20Second%20Amendment%20Final.pdf (16 July 2026) |
| Maharashtra | 2.82 by trade press of two houses; the rules of 21 Dec 2026 by one trade paper | https://mercomindia.com/maharashtra-tariff-for-surplus-rooftop-solar-power-in-fy-2027 ; https://powerpeakdigest.com/merc-seven-renewable-energy-regulations-maharashtra/ |
| Gujarat | unproven (two trade papers agree) | https://solarquarter.com/2026/11/02/gerc-notifies-2026-distributed-renewable-energy-regulations-introduces-five-metering-options-and-bess-requirements-in-gujarat/ |
| Karnataka | unproven (one firm on the order of 25 Aug 2026); the order itself did not open | https://srtpv.bescom.org/document/KERC%20Tariff%20Order%20from%2025.08.2026.pdf |
| Rajasthan | unproven (trade press, Nov 2025); the value for 2026-27 was not found | https://solarquarter.com/2025/11/04/ |
| Telangana | search summary of the official order of 29 Dec 2025 | https://www.tgerc.telangana.gov.in/file_upload/uploads/Regulations/Final/tserc/2025/Proceeding%20Solar.pdf |
| Andhra Pradesh | monthly settling by order of the regulator (search summary) | https://www.aperc.gov.in/admin/upload/PressNoteDirectionsonMonthlyEnergySettlementandBillingforSRTProsumers.pdf |
| Andhra Pradesh, **asked for from 1 April 2027, not decided** | the suppliers want homes with solar or a battery billed **without slabs**: all bought units at the rate of the highest slab reached. Also 2 lakh of fees for systems that send nothing out. Proven as a request (pages 87 to 91), open as a rule | https://www.apspdcl.in/files/regulatory/ARR27-28/APSPDCL%20ARR%20%26%20Tariff%20Proposals%20for%20FY%202027-28.pdf ; who can answer: the regulator's order, expected in March 2027 |
| Haryana, Punjab | size limit by state bodies (search summary). Rest: drafts name 75 % of a set solar price; the final text was not read: **open** | https://herc.gov.in/ ; https://www.peda.gov.in/roof-top-solar-power-projects |
| Tamil Nadu | unproven; values of an order of 22 Oct 2021, later changes not found | https://www.dtnext.in/amp/story/news/tamilnadu/tnerc-hikes-tariff-for-rooftop-solar-systems |
| Madhya Pradesh | **proven**: regulations RG-39(II) of 2024, parts 4, 6 and 8A, with the first change of 19 June 2026. To 10 kW no study; above, 15 days or it counts as yes; agreement, meter and start within 15 days of the installation paper; the supplier owes 500 a day when late. Under the home scheme since 19 June 2026: no fee, no meter test fee, the agreement is signed online inside the application. The money value of the rest price was not looked up | https://mperc.in/uploads/regulation_document/MPERC-RG-39-2024-English.pdf ; https://mperc.in/uploads/regulation_document/mperc_arg_39_ii_i_2026_gazztte_notification_19_06_2026.pdf |
| Country | where a state has no rule: net metering to 500 kW or the contract load. To 10 kW no study and the load goes up by itself; above that the answer within 15 days; meter within 15 days | proven (earlier research), https://pib.gov.in/PressReleasePage.aspx?PRID=2008289 |
| Country, **draft of 23 November 2026, not law** | planned from 1 April 2027: the states may take a charge from net-metered systems above a size they set. Planned from 1 April 2028: a battery for at least 20 % of the daily solar power above a size the state sets, else above 10 kW. Price by time of day pushed back to April 2028 (above 10 kW) and April 2029 (others) | unproven (trade press) , https://solarquarter.com/2026/11/24/ministry-of-power-proposes-major-changes-to-electricity-consumer-rules-with-new-solar-storage-and-billing-provisions/ ; who can answer: the Ministry of Power |

Builder rule: the "rest" (units left at the end of the settling time) is worth 2 to 4 INR, a used unit 5 to 19 INR. A design that makes more than the home uses in a year must show a warning, not a bigger saving.

### 4.4 Yield (kWh AC per kWp and year, south, tilt = latitude, 14 % loss)

<!-- yield -->
```json
{ "yieldKwhPerKwp": {
  "MH": {"place": "Pune", "year": 1569, "months": [147, 140, 153, 142, 145, 110, 104, 104, 121, 136, 130, 138]},
  "GJ": {"place": "Ahmedabad", "year": 1552, "months": [140, 131, 151, 141, 143, 122, 104, 98, 123, 142, 127, 131]},
  "RJ": {"place": "Jaipur", "year": 1580, "months": [128, 129, 150, 143, 140, 129, 117, 117, 136, 137, 130, 124]},
  "UP": {"place": "Lucknow", "year": 1545, "months": [117, 120, 154, 147, 147, 128, 114, 117, 133, 133, 116, 120]},
  "KA": {"place": "Bengaluru", "year": 1517, "months": [148, 141, 159, 148, 133, 109, 112, 109, 103, 115, 119, 121]},
  "TN": {"place": "Chennai", "year": 1483, "months": [145, 141, 160, 150, 134, 117, 109, 108, 109, 110, 84, 116]},
  "TS": {"place": "Hyderabad", "year": 1461, "months": [144, 137, 150, 130, 137, 108, 101, 101, 91, 117, 109, 136]},
  "AP": {"place": "Vijayawada", "year": 1442, "months": [139, 133, 152, 142, 131, 107, 95, 99, 102, 118, 102, 121]},
  "KL": {"place": "Kochi", "year": 1199, "months": [130, 111, 144, 131, 114, 93, 54, 52, 92, 116, 65, 98]},
  "MP": {"place": "Bhopal", "year": 1563, "months": [149, 137, 166, 150, 149, 119, 83, 74, 117, 143, 138, 138]},
  "DL": {"place": "New Delhi", "year": 1442, "months": [108, 116, 140, 140, 132, 114, 104, 117, 123, 128, 111, 109]},
  "HR": {"place": "Hisar", "year": 1464, "months": [108, 114, 141, 139, 131, 112, 113, 127, 133, 128, 110, 109]},
  "PB": {"place": "Ludhiana", "year": 1438, "months": [108, 107, 138, 136, 135, 112, 113, 121, 127, 123, 114, 106]}
} }
```

Mark: proven as a calculation. Source: PVWatts version 8 of the United States' national laboratory, which has weather files for India, asked on 1 January 2027 for one large town per state. https://developer.nlr.gov/docs/solar/pvwatts/v8/

The EU tool PVGIS, which also covers India, was closed for repair on 1 January 2027. The ministry speaks of "over 300 units a month" for 3 kW (about 1,200 a year per kW), a careful value: https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/mar/doc2025313520001.pdf .

Builder rule: dust, heat and shadow take more away in India than the 14 % used here. Show the calculated value and a careful value (minus 15 %) side by side.
<!-- yield -->

### 4.5 CO2 of the grid

| Fact | Mark | Source |
|---|---|---|
| **0.675 t CO2 per MWh** for 2025-26 (average of all stations with renewable power); 0.710 for 2024-25, 0.727 for 2023-24. Version 22, August 2026 | proven | central electricity authority, https://cea.nic.in/api/cdm-report-version/view-pdf/en/82 |
| For a claim under a carbon project another value counts: combined margin 0.705 | proven | same |

Much software still shows 0.82: this was the value without renewable power of older versions.

---

## 5. Process: from order to power on

### 5.1 Home system with the national scheme (PM Surya Ghar)

`who`: customer, seller (the installer), supplier (the DISCOM), bank, state. `limitDays` = by rule. `usualDays` = company value, not a law: fill from own jobs.

```json
{
  "process": { "home_with_scheme": [
    { "key": "apply", "who": "customer", "where": "national portal", "needs": ["phone", "consumer number", "bill of the last 6 months"] },
    { "key": "feasibility", "who": "supplier", "auto": "to 10 kW: counts as given, load goes up by itself", "limitDays": { "above10kW": 15 }, "late": "counts as given" },
    { "key": "choose_seller", "who": "customer", "limitDays": 7, "from": "apply" },
    { "key": "agreement_upload", "who": "customer", "limitDays": 7, "from": "choose_seller" },
    { "key": "loan_ask", "who": "customer", "optional": true, "limitDays": 7 },
    { "key": "loan_answer", "who": "bank", "optional": true, "limitDays": 15 },
    { "key": "install", "who": "seller" },
    { "key": "work_details_upload", "who": "seller", "limitDays": 30, "from": "choose_seller", "orFrom": "first loan money", "needs": ["photos with place", "serial numbers", "proof of Indian cells"] },
    { "key": "inspection_meter_start", "who": "supplier", "limitDays": 15, "from": "work_details_upload" },
    { "key": "subsidy_ask", "who": "customer", "needs": ["bank account", "cancelled cheque"] },
    { "key": "subsidy_paid", "who": "state", "limitDays": 15, "from": "subsidy_ask" },
    { "key": "free_service", "who": "seller", "years": 5 }
  ] }
}
```

| Fact | Mark | Source |
|---|---|---|
| No study to 10 kW, load goes up by itself; above 10 kW the answer comes in 15 days, else it counts as yes; meter and start within 15 days; to 5 kW the supplier pays for a stronger line | proven | https://pib.gov.in/PressReleasePage.aspx?PRID=2008289 |
| Delhi: to 10 kW all steps of the supplier in 10 days, above it 25 days | proven | https://www.derc.gov.in/sites/default/files/Net%20Metering%20Second%20Amendment%20Final.pdf |
| Since 22 Dec 2026: 7 days to choose the seller, 7 days for the agreement, 30 days for the details of the finished work. Too late = the case is taken out each week without a notice. Another seller gives no new time | unproven (two trade papers; the order of 21 Dec 2026 was not found) | https://solarquarter.com/2026/12/23/mnre-tightens-pm-surya-ghar-deadlines-introduces-weekly-application-archiving-ahead-of-2027-target/ |
| Money about 15 days after the request | proven | https://pib.gov.in/PressReleasePage.aspx?PRID=2244670 |
| The seller repairs and looks after the system free for 5 years, worn parts included | proven (state office) | https://solar.delhi.gov.in/page/operation-and-maintenance-procedure |
| Maharashtra: the supplier pays the customer 500 INR for each day it is late | unproven (trade paper) | https://powerpeakdigest.com/merc-seven-renewable-energy-regulations-maharashtra/ |
| An electrical inspector before the first run above a size that each state sets (10 kW in one state, 50 kW in an older rule) | unproven | state electrical inspectorate |

### 5.2 Home or firm without the scheme

Same steps through the supplier's own portal, without the 7 and 30 day clocks. For a firm add: change of contract load (if the size is above it), electrical inspector, insurance. Size limit = contract load in most states (part 4.3).

### 5.3 Papers

| Paper | Made by | When |
|---|---|---|
| Agreement customer and seller (model text of the scheme) | seller, both sign | after the choice of the seller |
| Net metering agreement with the supplier | supplier, customer signs (several states: digital) | with the request |
| Report of the finished work, photos with place, serial numbers of panels and inverter, proof of Indian cells | seller | within the 30 days |
| First-run report | supplier | at the start |
| Warranty papers with serial numbers, user book | seller | handover; PDF, not photos of papers |

Builder rules:
- Each step holds `limitDays`, `from` and `onMiss` (removed, counts as yes, money per day). The clock shows the day, warns 3 days before, and the job list sorts by it.
- The scheme's own state is a **second** line beside the job state. A job can be built while the case was thrown out of the portal: show both.
- All steps of the scheme must be done by **31 March 2027**. Work back from it: a system sold after about 20 February has no slack.

---

## 6. Products: which parts are allowed

### 6.1 Lists and key dates

```json
{
  "products": {
    "lists": [
      { "id": "almm_1", "what": "panels", "keeper": "MNRE", "proof": "model on the list on the day of supply" },
      { "id": "almm_2", "what": "cells inside the panel", "keeper": "MNRE", "proof": "panel made with cells of a listed plant" },
      { "id": "almm_3", "what": "wafers and ingots", "keeper": "MNRE", "from": "2028-06-01", "unproven": true },
      { "id": "dcr", "what": "panel and cell made in India", "keeper": "NISE portal", "proof": "certificate by serial number" },
      { "id": "bis", "what": "panels, inverters, batteries", "keeper": "BIS", "proof": "registration number and mark" }
    ],
    "need": [
      { "when": "home with subsidy", "lists": ["almm_1", "dcr", "bis"] },
      { "when": "home, subsidy given up on the national portal, started to 2027-03-31", "lists": ["almm_1", "bis"] },
      { "when": "connected to the grid (net, gross, net billing, group, virtual), started after 2026-12-31", "lists": ["almm_1", "almm_2", "bis"] },
      { "when": "same, with an exemption certificate", "lists": ["almm_1", "bis"], "validTo": "2027-03-31" },
      { "when": "behind the meter, own use, private", "lists": ["bis"] },
      { "when": "behind the meter, state body, started after 2026-12-31", "lists": ["almm_1", "almm_2", "bis"] }
    ],
    "exemption": { "portal": "https://solardcrportal.nise.res.in/", "askBy": "2027-01-15",
      "case1": "all panels on the roof by 2026-12-31, not yet started",
      "case2": "net metering asked for and all panels ordered, paid in full and invoiced by 2026-12-31" }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| **List II (cells) counts for every net-metered system started after 31 December 2026**, no matter which kind of metering | proven | order of 16 Dec 2026, points 4 and 5, https://mnre.gov.in/static/uploads/2026/12/73b53fd0821e88221b88f0d1e32eb0e8.pdf |
| Exemption case by case: ask on the NISE portal by **15 January 2027**; for net metering it ends on 31 March 2027, no longer time after that | proven | same, points 4, 5 and 9 |
| State energy secretary decides for systems to 10 MW | proven | same, point 8 |
| A home that gives up the subsidy **on the national portal** is free of List II until 31 March 2027, without a request | proven | same, point 11 |
| List I and List II do not count for a system behind the meter for own use, except for state bodies | proven | same, point 13 |
| The DCR rule of the home scheme stays, whatever the ALMM orders say | proven | same, point 12 |
| List II was at revision 14 or 15 in November 2026: it changes about each month | proven (paper of Nov 2026 on the site) | https://mnre.gov.in/static/uploads/2026/11/b52514ff612b849ab830d15cc86a8e53.pdf |
| List III (wafers) from 1 June 2028 | search summary (state radio) | https://www.newsonair.gov.in/ministry-of-new-and-renewable-energy-extends-almm-framework-to-cover-solar-ingots-and-wafers-from-june-1-2028 |
| Panel safety standard: edition 2016 runs beside edition 2023 until **15 February 2027** only | proven | https://www.crsbis.in/BIS/app_srv/tdc/gl/docs/issue_mod_SPV_changeover_guidelines_61730.pdf |
| State mark for panels, inverters and batteries by the order of 2025; lowest panel efficiency 18 % (17 % for poly) | search summary | https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2097219 |
| A serial number that shows up twice on the portal needs a signed statement of the seller | proven | https://solardcrportal.nise.res.in/assets/images/DCRCertMemo.pdf |

Builder rules:
- "ALMM" and "DCR" are **two different marks**. A List II panel can hold a cell made here from a foreign wafer, and a listed model is not a DCR certificate. Two fields on the product, two checks on the project.
- The check runs on the **planned start day**, not on the day of the quote. A quote of December with panels without listed cells can be wrong in January: recheck open jobs when a rule version starts.
- Lists are data with a revision and a date, loaded by import. An entry can leave the list: keep the revision that was used on the job.

---

## 7. Pay (financial year 2026-27, April to March)

### 7.1 Schemes and tax on salary

```json
{
  "pay": {
    "mode": "worked_out_here",
    "schemes": [
      { "id": "pf", "workerPct": 12, "employerPct": 12, "employerSplit": { "pensionPct": 8.33, "restToFund": true }, "ceilingByDate": [ { "to": "2026-09-16", "inr": 15000 }, { "from": "2026-09-17", "inr": 25000 } ], "due": "15th of the next month" },
      { "id": "esi", "workerPct": 0.75, "employerPct": 3.25, "ceiling": 21000, "ceilingDisability": 25000, "due": "15th of the next month" }
    ],
    "salaryTax": {
      "default": "new",
      "new": { "slabs": [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [null, 30]], "standardDeduction": 75000, "rebate": { "toIncome": 1200000, "max": 60000 }, "cessPct": 4 },
      "monthly": "tax of the year divided by the months left",
      "statements": { "form": "138", "due": ["07-31", "10-31", "01-31", "05-31"] }, "yearPaper": "130"
    },
    "bonus": { "who": "wage to 21000 a month, 30 days worked in the year", "countOn": "7000 or the lowest wage, the higher one", "minPct": 8.33, "maxPct": 20 },
    "gratuity": { "formula": "last wage x 15 / 26 x years", "afterYears": 5, "afterYearsFixedTerm": 1, "cap": 2000000, "payWithinDays": 30 },
    "lastPayWorkingDays": 2, "monthlyPayBy": 7,
    "overtime": { "factor": 2, "maxHoursPerQuarter": 144, "needsYes": true }, "hours": { "day": 8, "week": 48 },
    "yearLeave": { "daysWorkedForOneDay": 20, "afterDaysWorked": 180, "carry": 30 },
    "nationalHolidays": ["01-26", "08-15", "10-02"]
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| **PF wage ceiling 25,000 since 17 Sep 2026** (15,000 before). Workers between the two now must be in. September 2026 has two values | proven | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2314111 |
| PF 12 % and 12 %, of it 8.33 % to the pension, at most on the ceiling | proven (pension part: same release) | same |
| ESI 0.75 % and 3.25 %; ceiling 21,000, 25,000 with a disability; set again under the new code on 20 Nov 2026 without a change. 30,000 is only a proposal | unproven (law publisher, S.O. 6339(E)) | https://www.scconline.com/blog/post/2026/11/23/esi-wage-ceiling-social-security-code-2026/ |
| Slabs of the new regime, no tax to 12 lakh, 75,000 off for staff | proven for 2025-26 | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2098406 ; https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1 |
| Same slabs in 2026-27 (the budget of Feb 2026 changed none) | unproven (many papers agree) | https://www.moneylife.in/article/budget-202627-no-change-in-incometax-slabs-fm-offers-compliance-relief-for-individuals/79540.html |
| **New law since 1 April 2026:** Income-tax Act 2025. Slabs in section 202 (was 115BAC), rebate in section 156 (was 87A), year name "tax year 2026-27". Salary statement is Form 138 (was 24Q), year paper Form 130 (was 16) | forms proven (earlier research); section numbers unproven (firms) | https://www.incometaxindia.gov.in/documents/d/guest/form-138-faqs (refused today) |
| Bonus: who earns to 21,000; counted on 7,000 or the lowest wage (notices of 25 Aug 2026) | unproven (law publisher) | https://www.scconline.com/blog/post/2026/08/26/bonus-rules-under-code-on-wages-eligibility-calculation/ |
| Gratuity: 15/26 of the last monthly wage for each year, after 5 years, after 1 year for a fixed term, cap 20 lakh | unproven (press; the code itself not opened) | https://www.businesstoday.in/personal-finance/news/story/new-labour-codes-2025-who-will-now-qualify-for-gratuity-after-one-year-of-service-instead-of-five-503630-2025-11-25 |
| Leaving: wages within 2 working days. Monthly wages by the 7th | proven (earlier research) | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2193095 |
| 8 hours a day, 48 a week, overtime twice the pay | proven (earlier research) | https://www.pib.gov.in/FactsheetDetails.aspx?Id=150475 |
| 144 hours of overtime a quarter; leave 1 day for 20 worked, after 180 days | unproven (law firm on the central rules; states have own rules) | https://acuitylaw.co.in/md/faqs/faqs-on-the-occupational-safety-health-and-working-conditions-code-2020-and-the-occupational-safety-health-and-working-conditions-central-rules-2026/ |
| **"Wage" is a defined word** in the new codes: what is left out (rent, travel and so on) may be at most half of the pay; what is above counts as wage | unproven (from common knowledge; the law text, Code on Wages 2019, section 2, was not opened) | https://labour.gov.in/ |

### 7.2 Professional tax by state

All **unproven**: two firms' pages of 2026; where they differ both values stand. Top in all states: 2,500 INR a year for one person (article 276 of the constitution). The state of the **work place** counts.

```json
{
  "pay": { "professionalTax": {
    "MH": { "every": "month", "men": [[7500, 0], [10000, 175], [null, 200]], "women": [[25000, 0], [null, 200]], "february": 300 },
    "KA": { "every": "month", "slabs": [[24999, 0], [null, 200]], "february": 300 },
    "GJ": { "every": "month", "slabs": [[12000, 0], [null, 200]] },
    "TS": { "every": "month", "slabs": [[15000, 0], [20000, 150], [null, 200]] },
    "AP": { "every": "month", "slabs": [[15000, 0], [20000, 150], [null, 200]] },
    "MP": { "every": "month", "slabs": [[18750, 0], [25000, 125], [33333, 167], [null, 208]], "lastMonth": 212 },
    "TN": { "every": "half_year", "note": "set by each town; Chennai in one source", "slabs": [[21000, 0], [30000, 180], [45000, 425], [60000, 930], [75000, 1025], [null, 1250]] },
    "KL": { "every": "half_year", "note": "set by each town", "slabs": null },
    "WB": { "every": "month", "slabs": null },
    "none": ["DL", "HR", "UP", "RJ", "UK", "HP", "JK", "LA", "CH", "AR", "GA", "OD"]
  } }
}
```

- Differences: Gujarat (one page still shows 80 and 150 for pay from 6,000), Tamil Nadu (135 / 315 / 690 in one page), West Bengal (two tables), Karnataka (one page shows 150 from 25,001 to 41,666). **Ask the tax adviser of the company before the first run.**
- **Odisha** ended the tax on 1 April 2026. **Karnataka** starts at 25,000 since 1 April 2025 with 300 in February.
- **Punjab** has its own "development tax" of 200 a month (from common knowledge, not found at a source): open.
- Other states with the tax: AS, BR, JH, ML, TR, SK, CG, PY. Values not collected.

Builder rules:
- Every value has a first and last day. A run of a past month takes the values of that month.
- The company can change each rate and says who confirmed it. The run shows the source and the date of the value beside the number.
- "PF on the full wage" or "PF on the ceiling" is a choice of the company for each person; the ceiling change of September 2026 makes old settings of 1,800 INR wrong (now 3,000).

---

## 8. Payments, lead places, messages

### 8.1 Payments

```json
{
  "payments": {
    "ways": [
      { "id": "upi", "needs": ["payee id"], "code": "upi://pay?pa=&pn=&am=&cu=INR&tn=", "daily": 100000, "fee": { "from": "2026-10-15", "aboveInr": 2000, "pct": 0.4, "maxInr": 300, "payer": "seller", "mayPassOn": false } },
      { "id": "imps" }, { "id": "neft" }, { "id": "rtgs", "minInr": 200000 }, { "id": "cheque", "needs": ["cheque number", "bank", "date"] }, { "id": "card" }, { "id": "loan", "payer": "bank" }, { "id": "cash" }
    ],
    "account": { "fields": ["name", "account number", "IFSC"], "ifsc": "^[A-Z]{4}0[A-Z0-9]{6}$" },
    "cash": { "receiveBelowInr": 200000, "per": ["person and day", "sale", "event"], "costAboveInrPerDayNotCounted": 10000 },
    "late": { "small_supplier": { "maxDays": 45, "interest": "3 x bank rate, each month on top" } }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| **UPI is no longer free for the seller:** since 15 Oct 2026 0.4 % on payments above 2,000 INR, at most 300 INR (from 75,000). Free: small sellers to 1 lakh a month (one paper). The customer pays nothing | unproven (many papers agree; the notice of 14 Sep and the circular of 15 Sep 2026 were not found) | https://www.moneylife.in/article/upi-charges-on-transactions-over-2000-from-15th-october-what-new-mdr-framework-means-for-consumers-and-merchants/81663.html ; https://www.policyedge.in/p/india-sets-04-upi-merchant-fee-above-2000 |
| UPI to a shop: 1 lakh a day as the rule, more for some checked trades | search summary (state radio) | https://www.newsonair.gov.in/npci-announces-new-upi-p2m-transaction-limit-to-take-effect-september-15 |
| IFSC: 4 letters, a 0, 6 signs | search summary | https://www.rbi.org.in/scripts/faqview.aspx?id=60 |
| RTGS from 2 lakh up | from common knowledge, unproven | https://www.rbi.org.in/ |
| Cash of 2 lakh or more from one person a day, for one sale or one event is forbidden; the penalty is the same sum. New number: section 186 (was 269ST) | search summary of the tax office | https://www.incometaxindia.gov.in/w/section-186-41 |
| Cash above 10,000 a day to one person is no cost for tax. New number: section 36(4) (was 40A(3)) | unproven (firm) | https://calcguru.in/cash-transaction-limits-269st-40a3-penalty/ |

Builder rules:
- A UPI payment of 1,80,000 costs the seller 300. Book the fee as an own cost line; the receipt of the customer shows the full sum.
- Refuse a cash receipt that brings the **day, the sale or the event** to 2 lakh, also in parts.

### 8.2 Lead places

Own site, call, walk-in, referral, channel partner, chat, social media form, trade portal, national portal of the scheme (the customer picks the seller there). No law on a licence for home sellers of solar was found. Partners get a fee with tax kept back (part 2 and the rules on commission).

### 8.3 Messages

```json
{
  "channels": {
    "order": ["whatsapp", "sms", "call", "mail"],
    "register": { "sms": "sender name and each text with the phone company (DLT)", "advertCallsFrom": "140", "serviceCallsFrom": "1600", "machineCalls": "told to the phone company before" },
    "advertHours": { "from": "10:00", "to": "21:00" },
    "enquiryWindowDays": 7, "enquiryForm": "in writing or digital, kept as proof",
    "askAgainAfterStopDays": 90,
    "whatsapp": { "needYes": true, "freeWindowHours": 24, "after": "approved texts only" },
    "dataLaw": { "mainDutiesFrom": "2027-05-13", "answerDays": 90 }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| **An enquiry allows adverts by phone and text for 7 days only** (change of 18 Sep 2026), and the enquiry must be in writing or digital and kept | proven | TRAI release 119 of 2026, https://www.trai.gov.in/sites/default/files/2026-09/PR_No119of2026.pdf ; rule text to Nov 2026: https://trai.gov.in/sites/default/files/2026-11/CR_10112026.pdf |
| 3 different complaints in 10 days are enough for action when the phone company's own system also marks the sender (else 5) | proven | same release |
| Calls made by software must be told before, else they are spam | proven | same release |
| Old permissions count only when they can be proved and are put into the register | proven | same release |
| Adverts only from 10 to 21 unless the person opened other hours; after a stop ask again only after 90 days | proven (earlier research, rule text) | rule text above |
| Data law: main duties from about 13 May 2027, answer to a request in at most 90 days | proven (rules of Nov 2025) | https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf |
| WhatsApp: a yes that names the company; outside 24 hours only approved texts | proven (rules of the platform) | https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in |

Builder rules:
- A new lead has a clock of 7 days for adverts by phone and text. On day 7 the app asks for a real yes; after that only news about an order that runs.
- Keep for each yes: person, channel, purpose, words shown, day, place, proof.

---

## 9. Notes for the builder

1. All market values above are data with `from`, `to`, `source`, `readOn`, `unproven`. A value marked unproven is shown to the company with a "please check" line and can be changed by it.
2. Three end dates meet on **31 March 2027**: the home scheme, the state tariffs and the financial year. Plan a pack version for 1 April 2027.
3. The laws have new names and numbers since 1 April 2026 (Income-tax Act 2025) and 21 November 2025 (labour codes). Print the new ones on papers of periods after these days and the old ones on older periods.
4. Before first use by a real company a tax adviser should confirm: part 2 (70/30 and the battery), 7.2 (professional tax), and 8.1 (UPI fee).
