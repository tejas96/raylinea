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
| SSN of the customer | Only the lender's credit check | **Never.** No field for it. California bars posting, printing and mailing it: https://codes.findlaw.com/ca/civil-code/civ-sect-1798-85/ |
| Utility bill, account number, meter number | Yes, all grid requests | Yes |
| Proof of ownership (title, tax record) | Lease, loan, some cities | Yes; the county record is public |
| HOA approval letter | Where an owners' association exists | Yes |

