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
| DIGIPIN | 10-sign position code of the post office, beside the PIN. May-field | proven that it exists; sign set from the open technical paper, not re-read | https://www.indiapost.gov.in/digipin |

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
| Money year | 1 April to 31 March. The income tax law calls it **tax year** since 1 April 2026 (Act of 2025, section 3); "assessment year" is gone | proven | https://www.incometaxindia.gov.in/w/section-3-1 |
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
| PAN: 3 letters AAA–ZZZ, 4th = kind of holder (P person, F firm, C company, H family, A group, T trust, B, L, J, G), 5th = first letter of the surname, 4 digits, check letter | proven | https://www.incometaxindia.gov.in/w/how-pan-is-formed-and-how-it-gets-its-unique-identity- |
| GSTIN shape: 2 state, 10 PAN, 1 entity, Z, 1 check | proven by CGST rule 10; the sum rule itself is **unproven** (used in all tools, no public page) | https://cbic-gst.gov.in/gst-rules.html |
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

