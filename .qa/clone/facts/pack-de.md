# Market pack: Germany (DE)

Written 1 January 2027. All links were read on 1 January 2027 unless a line says otherwise.
Marks: **proven** = law text, ministry, regulator, standards body. **unproven** = press, a firm, a private copy.
Order: 1 address, phone, money, numbers, papers · 2 tax · 3 incentives · 4 energy · 5 process · 6 products · 7 pay · 8 payments, leads, messages · 9 notes for the builder.

---

## 1. Address, phone, dates, money, numbers, identity papers

### 1.1 Address

```json
{
  "market": "DE",
  "lines": ["street", "houseNumber", "unit?", "sublocality?", "postCode", "locality"],
  "printed": ["{street} {houseNumber} // {unit?}", "{sublocality?}", "{postCode} {locality}"],
  "labels": {
    "street": "Straße", "houseNumber": "Hausnummer", "unit": "Wohnung / Zusatz",
    "sublocality": "Ortsteil", "postCode": "PLZ", "locality": "Ort", "state": "Bundesland"
  },
  "required": ["street", "houseNumber", "postCode", "locality"],
  "postCode": { "pattern": "^[0-9]{5}$", "placeholder": "50667", "length": 5, "place": "left of the locality" },
  "state": "never printed in the address; kept as a fact of the site (holidays, duty to build solar, building law)"
}
```

| Fact | Mark | Source |
|---|---|---|
| Street + number, then 5-digit post code LEFT of the town; flat after `//`; part of town on its own line; no `D-` in front | proven | https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/deuEn.pdf |
| Post codes can start with 0 (Saxony, Thuringia): keep as text, never as a number | proven by the format (5 digits) | same |
| No state line | proven (no state in any example) | same |
| House number can hold a letter or a range (`52a`, `12-14`): free text, 8 signs | proven for the letter | same |

### 1.2 Länder

`ags` = first two digits of the official municipality key (Amtlicher Gemeindeschlüssel). `iso` = ISO 3166-2.

```json
[
 {"ags":"01","iso":"DE-SH","name":"Schleswig-Holstein"},
 {"ags":"02","iso":"DE-HH","name":"Hamburg"},
 {"ags":"03","iso":"DE-NI","name":"Niedersachsen"},
 {"ags":"04","iso":"DE-HB","name":"Bremen"},
 {"ags":"05","iso":"DE-NW","name":"Nordrhein-Westfalen"},
 {"ags":"06","iso":"DE-HE","name":"Hessen"},
 {"ags":"07","iso":"DE-RP","name":"Rheinland-Pfalz"},
 {"ags":"08","iso":"DE-BW","name":"Baden-Württemberg"},
 {"ags":"09","iso":"DE-BY","name":"Bayern"},
 {"ags":"10","iso":"DE-SL","name":"Saarland"},
 {"ags":"11","iso":"DE-BE","name":"Berlin"},
 {"ags":"12","iso":"DE-BB","name":"Brandenburg"},
 {"ags":"13","iso":"DE-MV","name":"Mecklenburg-Vorpommern"},
 {"ags":"14","iso":"DE-SN","name":"Sachsen"},
 {"ags":"15","iso":"DE-ST","name":"Sachsen-Anhalt"},
 {"ags":"16","iso":"DE-TH","name":"Thüringen"}
]
```
Codes: common knowledge of the statistics office and ISO; the pages were not opened (ISO site refused). Mark: **unproven, low risk**.

### 1.3 Phone

```json
{ "dialCode": "+49", "nsnMin": 6, "nsnMax": 13, "usual": [10, 11],
  "mobile": "^1[5-7][0-9]{8,9}$", "trunkPrefix": "0",
  "show": "area code, space, number: 0221 1234567 or +49 221 1234567", "placeholder": "0171 2345678" }
```

| Fact | Mark | Source |
|---|---|---|
| Area code has 2 to 5 digits without the 0. New numbers have 11 digits since July 2011 (10 in Berlin, Hamburg, Frankfurt, Munich); old ones can be shorter than 10 | proven | https://www.bundesnetzagentur.de/865780 |
| At most 13 digits without the country code; the 0 in front is not part of the number | proven | https://www.bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Nummerierung/_DL/Nummernplan_nummernraum.pdf |
| Mobile: 015, 016, 017 | proven | https://www.bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Nummerierung/start.html |

**Trap for the builder:** the present type `PhoneFormats` has one `nsnLength` and fixed groups. Germany has no fixed length. Store E.164, check only min and max, and group by the area code or not at all.

### 1.4 Dates and money

| Fact | Value | Mark | Source |
|---|---|---|---|
| Money | `1.234.567,50 €` (no-break space, sign after); minus `-1.234.567,50 €` | proven | CLDR, printed with Node 22 Intl, `de-DE` |
| Short | `1,2 Mio. €`; thousands are not shortened (`52.345 €`) | proven | same |
| Percent | `8,9 %` with a no-break space | proven | same |
| Date | `31.01.2027`; `31. Januar 2027` in letters | proven | same |
| Clock | `15:05`, 24 h | proven | same |
| Week | starts Monday, weekend Saturday and Sunday, ISO week numbers ("KW 5") are used in site plans | proven (week), unproven (habit of KW) | same |
| Money year | calendar year; another one only for a firm in the trade register and with a yes of the tax office | proven | https://www.gesetze-im-internet.de/estg/__4a.html |
| Units | metre, mm², km, °C; area in m² | proven | — |
| Paper | A4, window envelope: address field 45 mm from the top (DIN 5008 form B) | unproven (standard not free) | — |

### 1.5 Company numbers

```json
[
 {"key":"ustIdNr","label":"USt-IdNr.","pattern":"^DE[1-9][0-9]{8}$","check":"iso7064-mod11-10","printOn":["invoice"],"lookup":"BZSt online check / VIES","secret":false},
 {"key":"steuernummer","label":"Steuernummer","pattern13":"^[0-9]{4}0[0-9]{8}$","printed":"by state, see table","printOn":["invoice when no USt-IdNr."],"secret":false},
 {"key":"wIdNr","label":"W-IdNr.","pattern":"^DE[0-9]{9}-[0-9]{5}$","check":"iso7064-mod11-10 on the 9 digits","required":false},
 {"key":"handelsregister","label":"Handelsregister","fields":["court","HRB or HRA number"],"requiredWhen":"GmbH, UG, KG, AG"},
 {"key":"idNr","label":"Steuer-ID (person)","pattern":"^[1-9][0-9]{10}$","check":"iso7064-mod11-10","only":"payroll","secret":true}
]
```

Check digit of USt-IdNr. and Steuer-ID: start product = 10; for each digit: sum = (digit + product) mod 10, 0 becomes 10; product = 2 × sum mod 11; check = 11 − product, 10 becomes 0. The routine for the Steuer-ID is printed by the tax offices; tested here on their examples `86095742719` and `65929970489`, and with the same routine on `DE136695976`.

**Steuernummer as printed on letters** (F = office, B = district, U = number, P = check). **proven**, tax offices' own paper of 16 November 2026: https://download.elster.de/download/schnittstellen/Pruefung_der_Steuer_und_Steueridentifikatsnummer.pdf

| State | Printed | Pattern |
|---|---|---|
| BW | FFBBB/UUUUP | `^\d{5}/\d{5}$` |
| BY, BB, MV, SL, SN, ST, TH | FFF/BBB/UUUUP | `^\d{3}/\d{3}/\d{5}$` |
| BE, HH, NI, RP, SH | FF/BBB/UUUUP | `^\d{2}/\d{3}/\d{5}$` |
| HB | FF BBB UUUUP | `^\d{2} \d{3} \d{5}$` |
| HE | 0FF BBB UUUUP | `^0?\d{2} \d{3} \d{5}$` |
| NW | FFF/BBBB/UUUP | `^\d{3}/\d{4}/\d{4}$` |
| all, electronic | FFFF0BBBUUUUP, NW: FFFF0BBBBUUUP | `^\d{4}0\d{8}$` |

Accept spaces and slashes in any place, keep what was typed and a digits-only copy. Advisers often drop the leading 0 in Hesse.

| Fact | Mark | Source |
|---|---|---|
| W-IdNr. = `DE` + 9 digits + `-` + 5 digits; who had a USt-IdNr. on 30 Nov 2024 has the same digits with `-00001`. Given out without a request in three steps; companies under corporation tax since Q4 2026, the last ones from Q4 2027. So it stays a may-field in 2027 | proven | https://www.bzst.de/DE/Unternehmen/Identifikationsnummern/Wirtschafts-Identifikationsnummer/wirtschaftsidentifikationsnummer_node.html |
| An invoice carries the Steuernummer or the USt-IdNr. of the seller; the W-IdNr. is not in the list | proven | https://www.gesetze-im-internet.de/ustg_1980/__14.html |
| Letters, mails and order forms of a GmbH: legal form, seat, register court, number, all managing directors | proven | https://www.gesetze-im-internet.de/gmbhg/__35a.html |

### 1.6 Identity papers of a home customer

A German solar job needs **no identity paper**. Offer none by default.

| Paper | Needed? | May we store it? |
|---|---|---|
| Personalausweis | No. A lender or a video check asks for it itself | A copy only with the holder's consent, marked for good as a copy; only the holder may pass it on. Do not build an upload for it. **proven**: https://www.gesetze-im-internet.de/pauswg/__20.html |
| Letter of authority (Vollmacht) for grid company and register | Yes, when the installer files for the owner | Yes |
| Land register page or owner's consent | Only for tenants, flat owners' groups, listed houses | Yes |
| Electricity bill, meter number, MaLo-ID (11 digits) | Yes | Yes |
| IBAN of the owner for the feed-in pay | Given by the owner to the grid company; only keep it when we file for the owner | Yes, hidden |
| Steuernummer of the owner | Asked by the grid company for the feed-in pay (VAT status) | Only when we file |

MaLo-ID: 11 digits, `^[1-9][0-9]{10}$`, last one a check digit. MeLo-ID: `DE` + 31 signs, 33 in all. Mark: unproven (industry rule, not opened).

