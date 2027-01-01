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
| Mobile: 015, 016, 017 | proven by search summary; the overview page opened does not print the ranges | https://www.bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Nummerierung/start.html |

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
| Money year | calendar year; another one only for a firm in the trade register and with a yes of the tax office | proven | https://www.gesetze-im-internet.de/estg/__4a.html (search summary) |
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
| Letters, mails and order forms of a GmbH: legal form, seat, register court, number, all managing directors | proven | https://www.gesetze-im-internet.de/gmbhg/__35a.html (read by the earlier research, 1 Jan 2027) |

### 1.6 Identity papers of a home customer

A German solar job needs **no identity paper**. Offer none by default.

| Paper | Needed? | May we store it? |
|---|---|---|
| Personalausweis | No. A lender or a video check asks for it itself | A copy only with the holder's consent, marked for good as a copy; only the holder may pass it on. Do not build an upload for it. **proven** by search summary that quotes the text: https://www.gesetze-im-internet.de/pauswg/__20.html |
| Letter of authority (Vollmacht) for grid company and register | Yes, when the installer files for the owner | Yes |
| Land register page or owner's consent | Only for tenants, flat owners' groups, listed houses | Yes |
| Electricity bill, meter number, MaLo-ID (11 digits) | Yes | Yes |
| IBAN of the owner for the feed-in pay | Given by the owner to the grid company; only keep it when we file for the owner | Yes, hidden |
| Steuernummer of the owner | Asked by the grid company for the feed-in pay (VAT status) | Only when we file |

MaLo-ID: 11 digits, `^[1-9][0-9]{10}$`, last one a check digit. MeLo-ID: `DE` + 31 signs, 33 in all. Mark: unproven (industry rule, not opened).


## 2. Tax on a solar sale

### 2.1 The rate

```json
{
  "tax": {
    "name": "USt", "strategy": "document_level",
    "rates": [
      { "id": "solar_zero", "rate": 0, "since": "2023-01-01", "until": null, "law": "§ 12 Abs. 3 UStG", "showLineWithZero": true },
      { "id": "standard", "rate": 19, "since": "2007-01-01", "until": null, "law": "§ 12 Abs. 1 UStG" },
      { "id": "reverse_charge", "rate": null, "law": "§ 13b UStG", "note": "Steuerschuldnerschaft des Leistungsempfängers" },
      { "id": "small_business", "rate": null, "law": "§ 19 UStG" }
    ],
    "zeroRateTest": {
      "buyerIsOperator": true,
      "and_one_of": [{ "grossPowerKwpAtMost": 30, "powerSource": "register entry, per unit" }, { "buildingKind": ["home", "flat", "public", "common_good"], "place": "on or near" }],
      "noProofUpToWatt": 600
    }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| 0 % on modules sold to the **operator** of the system, with the parts needed to run it, the battery, and the installation. Since 1 Jan 2023, no end date | proven | https://www.gesetze-im-internet.de/ustg_1980/__12.html ; ministry letter of 27 Feb 2023: https://www.lfst.bayern.de/fileadmin/RESSOURCEN/INFORMATIONEN/Steuerinfos/Weitere_Themen/Photovoltaikanlagen/27.02.2023-Nullsteuersatz-fuer-bestimmte_Photovoltaikanlagen.pdf |
| Operator = the one who must enter the system in the Marktstammdatenregister. Need not be a business | proven | same letter |
| Place: on or near a private home, a flat, a public building or a building for the common good. "Near" = same plot (garage, shed, fence) or a link in use | proven | same letter |
| A mixed building counts too, unless the favoured part is under 10 % of the floor area | proven | same letter |
| Up to **30 kWp** of gross power by the register the building test counts as met. It is tested per unit. An extension adds to the old unit; when it goes above 30 kWp, only the new part loses this short cut | proven | same letter |
| The 30 kWp limit does not replace the operator test. A sale to a lessor, a dealer or a main contractor is not 0 % | proven | same letter |
| The Jahressteuergesetz 2026 changes other parts of the UStG and leaves § 12 Abs. 3 as it is, so 0 % goes on in 2027 | proven (text of the act) | https://dserver.bundestag.de/brd/2026/0693-26.pdf |

### 2.2 What is 0 %, what is 19 %

| 0 % with the system | 19 % |
|---|---|
| Modules from 300 W (taken as fixed systems without proof) | Maintenance and cleaning |
| Inverter, mounts, energy manager, solar cable, feed-in socket, ripple-control receiver, backup box | Getting a permit, insurance |
| Battery, also bought later (taken as solar battery from 5 kWh usable) | Wallbox and other charging gear |
| Spare parts of these, also later | Heat pump, hydrogen store that gives no power back |
| Mounting, wiring, AC connection, scaffold, fixing material | Roof or ground work by another firm, or in a contract of its own |
| Meter cabinet renewed because of the solar system, also alone | Loose screws and cable bought alone |
| Stronger rafters under the system, bird guard | Asbestos work, change of the lightning protection |
| Entry in the register, monitoring software | Frame of a carport or terrace roof (the modules with their holder: 0 %) |
| Roof, ground and cabinet work **inside one package** with the system | Rent of a system |

Sources: the letter above and the second letter of 30 Nov 2023, https://www.lfst.bayern.de/fileadmin/RESSOURCEN/INFORMATIONEN/Steuerinfos/Weitere_Themen/Photovoltaikanlagen/30.11.2023_Einzelfragen_PV-Anlagen.pdf . **proven**

Builder rules from it:
- Each line of a quote needs `taxRole`: `system`, `needed_by_system`, `own_service`. Only the first two may be 0 %.
- **Paper to keep:** a line in the contract where the buyer says "I run the system" and either "≤ 30 kWp" or "favoured building". It may stand in the contract text. Keep it also for a later battery or spare part. Not needed up to 600 W.
- **Lease and hire purchase:** rent is 19 %. When the buyer becomes owner at the end for a token price (example of the ministry: 26,000 € in instalments, option of 1 €), it is a sale: 0 % on the system and 19 % on the services; a flat split of **90 % system / 10 % service** is accepted.
- **Subcontractor to us:** no VAT on the bill, § 13b, when we hold the certificate USt 1 TG (at most 3 years, valid on the day of the work). https://www.gesetze-im-internet.de/ustg_1980/__13b.html (read by the earlier research)
- **Small business (§ 19):** no VAT line; turnover at most 25,000 € last year and 100,000 € this year. https://www.gesetze-im-internet.de/ustg_1980/__19.html (read by the earlier research, 1 Jan 2027)
- Income tax: income from a system up to 30 kWp per home or business unit, 100 kWp per person, is free (§ 3 Nr. 72 EStG). https://www.gesetze-im-internet.de/estg/__3.html (read by the earlier research)

### 2.3 The invoice

Must stand on it (§ 14 Abs. 4 UStG, https://www.gesetze-im-internet.de/ustg_1980/__14.html , **proven**): full name and address of both · Steuernummer **or** USt-IdNr. of the seller · date · running number, given once · kind and amount · time of the work, or day the money came for a part payment · net per rate and agreed price cuts · rate and tax, or the reason for no tax. For 0 % the rate "0 %" and the tax "0,00 €" are shown.

| Rule | Value | Mark | Source |
|---|---|---|---|
| Last day to issue | 6 months after the work; also to a private person when the work is on a building | proven | § 14 Abs. 2 UStG, link above |
| Sentence for a private person with work on a building | keep the invoice for 2 years | proven (earlier research) | https://www.gesetze-im-internet.de/ustg_1980/__14b.html |
| Small invoice, fewer fields | up to 250 € with tax | proven (earlier research) | https://www.gesetze-im-internet.de/ustdv_1980/__33.html |
| Part payments | each one is its own invoice with tax; the last invoice lists and takes off every part payment and its tax | proven | § 14 Abs. 5 UStG |
| Keep invoices | 8 years | proven (earlier research) | § 14b UStG, link above |

### 2.4 E-invoice (E-Rechnung)

```json
{
  "eInvoice": {
    "model": "sent_to_buyer", "authority": null,
    "syntax": ["XRechnung (UBL or CII)", "ZUGFeRD 2.x, profile EN 16931 or higher"],
    "receiveFrom": "2025-01-01",
    "sendFrom": [
      { "from": "2027-01-01", "if": "turnover of the year before > 800000 EUR" },
      { "from": "2028-01-01", "if": "everyone" }
    ],
    "free": ["private buyer", "gross total up to 250 EUR", "small business § 19", "sales free of tax under § 4 Nr. 8 to 29"],
    "grace": { "workDoneIn": [2025, 2026], "paperOrPdfUntil": "2027-06-30", "mark": "unproven" }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| Company-to-company inside Germany: a file by EN 16931, or another format both agreed on that can be turned into it | proven | § 14 Abs. 1 UStG |
| Paper, or PDF with the yes of the buyer, was allowed until 31 Dec 2026. In 2027 only for a seller with at most 800,000 € turnover in 2026. EDI until 31 Dec 2027 | proven | § 27 Abs. 38 UStG, https://www.gesetze-im-internet.de/ustg_1980/__27.html ; chambers: https://www.dihk.de/de/serviceportal/fuer-gewerbetreibende-unternehmer/recht-regeln-und-sicherheit/e-rechnung-2027-endet-fuer-groessere-betriebe-die-allgemeine-uebergangsfrist--194590 (search summary) |
| Work of 2025 and 2026 billed late may still be on paper or PDF until 30 Jun 2027 | **unproven** (tax firm that names a letter of the ministry) | https://www.ebnerstolz.de/de/unser-angebot/leistungen/steuerberatung/umsatzsteuer/e-rechnung-ab-2027-116871.html |
| A sale at 0 % to a **business** buyer is a taxed sale, so it needs an e-invoice too | reading of the law, not a quote | § 14 Abs. 2 UStG |
| Peppol is one way to send; the law names no channel. Mail is enough | **unproven** | — |

### 2.5 Other tax facts for the money part

| Fact | Value | Mark | Source |
|---|---|---|---|
| VAT report | by the 10th after the period. Quarter is the rule; month when last year's tax was above 9,000 €; none up to 2,000 € on request. New companies report monthly again from 2027 (the relief of 2021 to 2026 ended) | proven (earlier research) | https://www.gesetze-im-internet.de/ustg_1980/__18.html |
| Tax owed by money received (Ist) instead of by work done (Soll) | on request up to 800,000 € turnover last year; part payments always when the money comes | proven (earlier research) | https://www.gesetze-im-internet.de/ustg_1980/__20.html |
| Tax on building work kept back by a business customer | 15 % of the gross sum, unless our certificate (Freistellungsbescheinigung) is there, or at most 5,000 € a year (15,000 € for a pure landlord) | proven (earlier research) | https://www.gesetze-im-internet.de/estg/__48.html , https://www.gesetze-im-internet.de/estg/__48b.html |
| Keep papers | books 10 years, invoices and vouchers 8, business letters 6, from the end of the calendar year | proven (earlier research) | https://www.gesetze-im-internet.de/ao_1977/__147.html |
| Write-off for a firm | falling, at most three times the straight rate and at most 30 %, for goods bought 1 Jul 2025 to 31 Dec 2027. With 20 years of life: 15 % a year | proven (earlier research) | https://www.gesetze-im-internet.de/estg/__7.html |
| Most before the end, consumer building contract | 90 %, and 5 % security with the first payment. A normal roof job is no such contract: part payments up to the worth of work done | proven (earlier research) | https://www.gesetze-im-internet.de/bgb/__650m.html , https://www.gesetze-im-internet.de/bgb/__632a.html |

## 3. Incentives

### 3.1 Energy pay by the EEG 2027 (in force since 1 January 2027)

```json
{
  "incentives": [{
    "id": "eeg-2027-fixed", "kind": "pay_per_kwh", "years": "20 + rest of the start year", "paidBy": "grid company",
    "if": { "sizeKw": "< 20", "startFrom": "2027-01-01", "startUntil": "2030-12-31" },
    "ctPerKwh": {
      "onBuilding": [{ "startFrom": "2027-01-01", "startUntil": "2027-07-31", "ct": 7.00 }],
      "otherPlace": [{ "startFrom": "2027-01-01", "startUntil": "2027-07-31", "ct": 5.80 }]
    },
    "stepDown": { "everyMonths": 6, "pct": 1, "first": "2027-08-01" },
    "fullAndPartFeedIn": "same rate",
    "condition": "paid only after the European Commission approves (§ 104)"
  }, {
    "id": "eeg-2027-market-premium", "kind": "market_price_plus_topup", "needs": "a market firm",
    "anzulegenderWertCt": {
      "below20kW_building": { "2027": 8.00, "2028": 8.00, "2029": 7.50, "from2030": 6.40 },
      "to750kW_building": 6.20, "other": 6.20
    }
  }, {
    "id": "eeg-2027-market-value-passed-on", "kind": "month_market_value_less_fee", "if": { "sizeKw": "20 to < 50" }, "feeCt2027": 0.601, "feeHalvedWithSmartMeter": true
  }, {
    "id": "eeg-2027-free-take-off", "kind": "zero_pay", "if": { "sizeKw": "< 75" }
  }],
  "feedInCap": [
    { "sizeKw": "<= 2", "capPct": null },
    { "sizeKw": "> 2 to < 20", "capPct": 50, "until": "smart meter and control box work and are tested" },
    { "sizeKw": "20 to < 100", "capPct": 50, "until": null },
    { "sizeKw": ">= 100", "capPct": null, "needs": "remote control" }
  ],
  "negativePriceHours": { "pay": 0, "timeAddedAtEnd": true, "below100kW_from": "the year after the smart meter came" }
}
```

| Fact | Mark | Source |
|---|---|---|
| 7.00 ct/kWh on a building and 5.80 ct elsewhere, below 20 kW, start 1 Jan to 31 Jul 2027; market premium values as in the block | proven | regulator, https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/ErneuerbareEnergien/EEG_Foerderung/start.html |
| From 20 kW **no fixed pay** any more: market value passed on (20 to < 50 kW), sale through a market firm with a top-up, or given for nothing (< 75 kW) | proven | § 21 EEG, https://www.gesetze-im-internet.de/eeg_2014/__21.html |
| 1 % less every six months from 1 Aug 2027, counted on the unrounded value | proven | § 49 EEG, https://www.gesetze-im-internet.de/eeg_2014/__49.html |
| By year of start 7.0 / 7.0 / 6.5 / 6.0 ct (2027, 2028, 2029, 2030); from a start in 2031 the market value of the sun (4.51 ct for 2025) | proven by the consumer advice centre; the regulator prints only the first half of 2027 | https://www.verbraucherzentrale.de/wissen/energie/erneuerbare-energien/eeg-2027-was-ab-januar-fuer-photovoltaikanlagen-gilt-75401 |
| **Nothing may be paid out yet.** The grid company pays only after the yes of the European Commission; no notice of it by 1 Jan 2027. Pay for the time back to 1 Jan is possible, not promised | proven | regulator page above; § 104 EEG |
| Full and part feed-in get the same rate; the steps by 10 and 40 kW are gone | proven | consumer advice centre, above |
| Cap of 50 % on the power sent out; free of it up to 2 kW | proven | § 9 EEG (earlier research), https://www.gesetze-im-internet.de/eeg_2014/__9.html ; consumer advice centre |
| The cap is on what goes **out**, after own use and battery, not on what the panels make | proven | consumer advice centre |
| No pay in hours with a negative market price; the lost time is added at the end | proven (earlier research) | §§ 51, 51a EEG, https://www.gesetze-im-internet.de/eeg_2014/__51.html |
| Tenant power add-on for starts 1 Aug 2026 to 31 Jan 2027: 2.51 ct (to 10 kW), 2.33 (to 40), 1.57 (to 1,000) | proven | regulator page above |
| Plug-in set (to 2 kW DC and 800 VA): no fixed pay | proven | § 21 EEG |

**Systems that started before 1 Jan 2027 keep the old law.** For a start from 1 Aug to 31 Dec 2026 (unproven, press): part feed-in 7.70 / 6.66 / 5.44 ct (to 10 / 40 / 100 kW), full feed-in 12.22 / 10.24 / 10.24 ct. https://www.stuttgarter-zeitung.de/wirtschaft/einspeiseverguetung-sinkt-im-august-das-sind-die-neuen-betraege-79346699.html . The regulator keeps the archive; take it from there before a saving sheet for an old system uses it.

Builder rule: the size that counts is the **start day**, not the contract day. Two switches in the saving maths: "pay approved by the Commission: yes / not yet" and "smart meter with control box: yes / no".

### 3.2 Loan of the state bank, KfW 270

| Fact | Value | Mark | Source |
|---|---|---|---|
| Who | private persons too, when they send part of the power out. No plug-in sets | proven | https://www.kfw.de/inlandsfoerderung/Privatpersonen/Bestehende-Immobilie/F%C3%B6rderprodukte/Erneuerbare-Energien-Standard-(270)/ |
| How much | up to 100 % of the cost, also with a battery and a roof repair; no least sum; top 150 million € | proven | same |
| Time | 2 to 30 years; rate fixed up to 20 years; 1 to 5 years free of paying back | proven | same |
| Rate | set by the customer's own bank by price class. The page shows it only with a script: **not read**. Keep it as a field with a date, never as a fixed value | open | same |
| Order | ask the bank **before** a binding contract is signed | proven | same |
| Fee for money kept ready | 0.15 % a month, from six months after the yes | proven | same |

Builder rule: a quote with "KfW 270" must carry the note "sign only after the bank has asked KfW", or a contract with a condition.

### 3.3 Regions

Money of Länder and towns is small, short and often empty. Keep it as a table that the company fills itself, with `open / paused / closed`, dates and a link. Read for real: Cologne takes no applications since 28 Sep 2026 (https://www.stadt-koeln.de/photovoltaik-klimafreundliches-wohnen). KfW itself sends people to the state's own bank and to the search page of the ministry, https://www.foerderdatenbank.de (not opened). A full list of the 16 Länder **stays open**.

### 3.4 Duty to build solar

| Where | Rule | Mark | Source |
|---|---|---|---|
| Whole country | from 1 Jan 2027: new business buildings above 250 m² and new public buildings; new homes from 2030 | proven by the law text read earlier, § 106 GEG | https://www.gesetze-im-internet.de/geg/__106.html |
| North Rhine-Westphalia | 30 % of the roof, or 3 kWp for a house with at most 2 flats; since 1 Jan 2026 also when the roof skin is renewed | unproven (press with law numbers) | https://www.cleanthinking.de/solarpflicht/ |
| Baden-Württemberg / Lower Saxony | 60 % of the fit roof / 50 % | unproven | same |

---

## 4. Energy

### 4.1 Price of power for a home

```json
{
  "energy": {
    "homePrice": { "model": "flat", "billEvery": "year", "askFor": "kWh per year", "avgCtPerKwhInclVat": 37.3, "year": 2026, "atKwhPerYear": 3500 },
    "parts2026Ct": {
      "purchaseAndSales": 15.41, "gridFee": 9.24, "vat": 5.95, "powerTax": 2.050, "concession": 1.666,
      "surchargeSpecialGridUse": 1.559, "offshoreLevy": 0.941, "chpLevy": 0.446
    },
    "levies2027CtNet": { "offshoreLevy": 1.143, "chpLevy": 0.451, "surchargeSpecialGridUse": 2.027 },
    "powerTaxCt": [ { "from": "2026-01-01", "to": "2026-12-31", "ct": 2.05 }, { "from": "2027-01-01", "to": "2027-12-31", "ct": 0.1 }, { "from": "2028-01-01", "ct": 2.05 } ],
    "ownUse": { "levies": 0, "powerTax": "free on the site up to 2 MW" },
    "netMetering": false
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| Average home price 2026: 37.3 ct/kWh with VAT at 3,500 kWh a year; the parts as above (they add up to 37.3) | proven by the trade body of the energy firms (October 2026) | https://www.bdew.de/media/documents/BDEW_Strompreisanalyse_102026_1.pdf |
| On 1 April 2026 the average was 37.96 ct (40.05 ct a year before), homes with 2,500 to 5,000 kWh | proven by the regulator's yearly report; figure read in a summary | https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20261125_Monitoringbericht.html |
| New contracts are dearer than a year ago: cheapest offers 33.2 ct in December 2026 after 23.8 ct in January 2026 | unproven (price portal) | https://www.stromauskunft.de/service/energienachrichten/19822318.strompreise-2027-prognose/ |
| Levies 2027 net: offshore 1.143, CHP 0.451, special grid use 2.027 ct/kWh. Together 3.621 (2026: 2.946) | unproven (law firm and chambers; they name the grid companies). The third one was published **with a reserve** | https://www.roedl.com/insights/stromumlagen-2027-industrie-besondere-ausgleichsregelung/ |
| Power tax 0.1 instead of 2.05 ct/kWh **only from 1 Jan to 31 Dec 2027** | proven (earlier research, law of 21 Dec 2026) | § 9b and § 3 StromStG, https://www.gesetze-im-internet.de/stromstg/ |
| Each supplier must offer a price that moves with the market to customers with a smart meter, since 1 Jan 2025 | proven (earlier research) | § 41a EnWG, https://www.gesetze-im-internet.de/enwg_2005/__41a.html |
| Smart meter must for a generator from 7 kW or a use above 6,000 kWh; yearly price for 2 to 15 kW 130 €, of this 50 € paid by the customer; control box + 50 € | proven (earlier research) | §§ 29, 30 MsbG, https://www.gesetze-im-internet.de/messbg/__30.html |
| From 1 Jan 2029 homes with their own solar pay a higher fixed grid fee; plug-in sets are free of it. Decided 23 Dec 2026, amounts not set | proven | https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20261223_Agnes.html |

Builder rules:
- The saving sheet over 20 years must **not** carry the tax rate of 2027 on. Take 0.1 ct for 2027 and 2.05 ct from 2028.
- Two prices, always apart: what own use saves (the price per kWh, without the fixed yearly part) and what sent-out energy earns (part 3.1). They never meet: there is no net metering.
- Ask for kWh per year. A German bill comes once a year; the monthly amount is only a down payment.
- Own use without a battery: 20 to 30 % for a home with 5 kWp; with a battery 50 to 60 %. Source (consumer advice centre, 23 Dec 2026): https://www.verbraucherzentrale.de/wissen/energie/erneuerbare-energien/photovoltaik-was-bei-der-planung-einer-solaranlage-wichtig-ist-5574

### 4.2 Yield by Land (kWh per kWp and year, south, 35°, 14 % loss)

```json
{ "yieldKwhPerKwp": { "BW":1123,"BY":1123,"BE":1055,"BB":1052,"HB":991,"HH":985,"HE":1079,"MV":1022,"NI":1017,"NW":1035,"RP":1100,"SL":1089,"SN":1067,"ST":1074,"SH":983,"TH":1041 },
  "directionFactor": { "S":1.0,"SW":0.95,"SE":0.95,"W":0.8,"E":0.8,"NW":0.65,"NE":0.65,"N":0.55 } }
```

Mark: values of the EU tool PVGIS, printed by the non-profit co2online, https://www.co2online.de/modernisieren-und-bauen/photovoltaik/pv-ertrag/ . The EU service itself (https://re.jrc.ec.europa.eu/pvg_tools/en/) was **closed for repair on 1 Jan 2027**, so the values could not be checked at the source. The direction factors are a rule of thumb of the same page. The consumer advice centre counts with a careful 900.

Builder rule: these values are only the first guess before the roof is drawn. The real value comes from PVGIS for the address (free, no key; its manual sets a limit of calls and bars calls straight from a browser: read it before you build, it could not be opened today). The service can be down, as today: keep the table as a fallback and show "estimate".

### 4.3 CO2 of the grid

| Fact | Mark | Source |
|---|---|---|
| 344 g CO2 per kWh used in 2025 (estimate), 353 g in 2024 (first value), 379 g in 2023; page of 23 March 2026 | proven | environment agency, https://www.umweltbundesamt.de/themen/co2-emissionen-pro-kilowattstunde-strom-2025-nur |

An older page of the same agency prints other values for 2023 and 2024 (386 and 363 g): values are corrected later. Store the value with its year and the day it was read.

---

## 5. Process: from order to power on

### 5.1 Home system to 30 kW

```json
{
  "process": { "home_to_30kW": [
    { "key": "loan_ask", "who": "customer", "optional": true, "rule": "before a binding contract" },
    { "key": "contract", "who": "both", "withdrawDays": 14, "note": "contract at home or online" },
    { "key": "grid_request", "who": "installer, with the customer's letter of authority", "forms": ["F.1", "F.2", "site plan", "wiring plan"] },
    { "key": "grid_answer", "who": "grid company", "limit": "1 month", "late": "may be connected by the rules" },
    { "key": "scaffold_and_roof", "who": "installer" },
    { "key": "electric_work", "who": "firm in the installer list of a grid company" },
    { "key": "startup_record", "who": "that electrician", "forms": ["F.9"] },
    { "key": "meter", "who": "meter company or grid company" },
    { "key": "register", "who": "the one who runs the system", "limit": "1 month after the start", "where": "Marktstammdatenregister", "units": ["solar", "battery"] },
    { "key": "acceptance", "who": "customer", "silenceCounts": "only after a fair time was set and the consumer was told in text what silence means" },
    { "key": "handover", "who": "installer", "papers": ["test report and data by DIN EN 62446-1", "data sheets", "string plan", "register number"] },
    { "key": "final_invoice", "who": "installer", "limit": "6 months after the work" }
  ] }
}
```

| Fact | Mark | Source |
|---|---|---|
| To 30 kW on a house with a connection: answer within 1 month. No time plan in that month = the system may be connected by the rules. Others: result of the check within 8 weeks | proven | § 8 EEG, https://www.gesetze-im-internet.de/eeg_2014/__8.html |
| Work behind the house fuse only by a firm in the list of installers of a grid company | proven | § 13 NAV, https://www.gesetze-im-internet.de/nav/__13.html |
| Register: within 1 month of the start; panels and battery each as a unit | proven | § 5 MaStRV, https://www.gesetze-im-internet.de/mastrv/__5.html |
| Late entry: 10 € per kW and month, 2 € once it is put right | proven | § 52 EEG, https://www.gesetze-im-internet.de/eeg_2014/__52.html |
| From 1 April 2027 the certificate number (ZEREZ) of the inverter goes into the register | unproven (trade paper) | https://www.pv-magazine.de/2026/10/23/zerez-ids-werden-ab-april-2027-pflichtangabe-im-marktstammdatenregister/ |
| Forms of the technical rule VDE-AR-N 4105, edition March 2026; the old edition until about 1 March 2027 | forms proven, date unproven | https://www.vde.com/resource/blob/1785304/f23a9f50f050aaad54dc4a280aa82377/vde-ar-n-4105-formulare-anhang-e-data.pdf |
| Silence as acceptance: fair time + notice in text to a consumer. With the acceptance the warranty of the law starts: 5 years for work on a building, 2 years for other work | proven | §§ 640, 634a BGB, https://www.gesetze-im-internet.de/bgb/__640.html |
| Plug-in set to 2 kW DC and 800 VA: no request to the grid company, only the register | proven | § 8 EEG, above |
| On a roof mostly no building permit; a listed house needs a yes. By the building law of each Land | **open**: no official page read | the building office of the town |

Usual times from order to power on are not fixed by law. Large sellers speak of weeks for the meter: a company value, not a fact of the pack.

Builder rules:
- The one who runs the system (the customer) owns the register entry. The installer may help but needs the customer's login or a letter of authority: make it a step with an owner, not a check mark.
- The **start day** (Inbetriebnahme) fixes the energy pay for 20 years. It is the day the system first makes power at its place after it is ready to run, not the day of the meter. Keep it as its own field with the paper F.9.
- Above 2 kW and below 20 kW the system may send out only 50 % until the smart meter and control box work; from 20 to below 100 kW the 50 % stay (part 3.1). Write the limit that was set into the handover.

---

## 6. Products: which parts are allowed

```json
{
  "products": {
    "lists": [
      { "id": "zerez", "what": "inverter, battery inverter, grid protection", "keeper": "FGW (ZEREZ)", "proof": "certificate number", "needFrom": "2025-02-01" },
      { "id": "ce", "what": "all parts", "keeper": "maker's own statement", "proof": "CE mark and statement" }
    ],
    "need": [
      { "when": "connected to the low voltage grid", "lists": ["zerez", "ce"], "rule": "VDE-AR-N 4105" },
      { "when": "plug-in set to 2 kW DC and 800 VA", "lists": ["ce"], "gridRequest": false }
    ],
    "originRule": null,
    "approvedPanelList": null
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| No state list of allowed panels; no rule on the origin for a roof system | no rule found in the law texts read | EEG, https://www.gesetze-im-internet.de/eeg_2014/ |
| Inverter and battery need a certificate in the central register ZEREZ since 1 Feb 2025. The customer hands the number to the grid company, which reads the data there | proven | https://www.bundeswirtschaftsministerium.de/Redaktion/DE/Dossier/NetzeUndNetzausbau/zerez.html |
| The grid company writes this number into the state register from 1 April 2027, for systems since 1 Jan 2026 | unproven (trade paper) | https://www.pv-magazine.de/2026/10/23/zerez-ids-werden-ab-april-2027-pflichtangabe-im-marktstammdatenregister/ |
| Technical rule for low voltage VDE-AR-N 4105 in the edition of March 2026; the old one until about 1 March 2027 | edition proven by its forms; end date unproven | https://www.vde.com/resource/blob/1785304/f23a9f50f050aaad54dc4a280aa82377/vde-ar-n-4105-formulare-anhang-e-data.pdf |
| From 100 kW the grid company must be able to steer the system from afar | proven | § 9 EEG, https://www.gesetze-im-internet.de/eeg_2014/__9.html |
| Steerable home devices above 4.2 kW (heat pump, wall box, battery that loads from the grid): the grid company may turn them down and gives a lower grid fee | proven | § 14a EnWG, https://www.gesetze-im-internet.de/enwg_2005/__14a.html |
| Papers for the customer by DIN EN 62446-1 | standard proven, its list is not free to read | https://www.vde-verlag.de/standards/0100516/din-en-62446-1-vde-0126-23-1-2019-04.html |

Builder rules:
- The product card of an inverter and a battery has the field "ZEREZ number". Without it the grid request is not complete: warn in the design, not on the roof.
- Show no "approved list" and no origin field to a German company.

---

## 7. Pay (2027)

### 7.1 Mode: hand over, do not work out

Only a program tested for the health insurers may send the reports, so the app **collects** (hours, leave, sick days, extras, expenses, changes of a person) and hands over to the tax adviser or a payroll program. The values below are for checks and for the cost of an hour, not for a payslip.

```json
{
  "pay": {
    "mode": "hand_over", "targets": ["DATEV text file", "CSV"],
    "minimumWage": [ { "from": "2026-01-01", "eur": 13.90 }, { "from": "2027-01-01", "eur": 14.60 } ],
    "tradeMinimum": { "roofer_helper": 14.96, "roofer_trained": 17.10, "electrical": { "eur": 15.49, "unproven": true } },
    "miniJob": { "eurPerMonth": 633, "from": "2027-01-01" },
    "social": [
      { "id": "pension", "pct": 18.6, "ceilingMonth": 8850, "split": "half" },
      { "id": "unemployment", "pct": 2.6, "ceilingMonth": 8850, "split": "half" },
      { "id": "health", "pct": 14.6, "extraPctAverage": 2.9, "ceilingMonth": 6375, "split": "half" },
      { "id": "care", "pct": 3.6, "childlessExtraWorkerPct": 0.9, "ceilingMonth": 6375, "split": "half; Saxony other" },
      { "id": "accident", "pct": null, "payer": "employer", "by": "risk class of the trade insurer" }
    ],
    "yearLeave": { "daysOn6DayWeek": 24, "daysOn5DayWeek": 20, "fullAfterMonths": 6, "halfDaysRoundUp": true },
    "sickPayWeeks": 6, "sickPayAfterWeeksInJob": 4,
    "hours": { "day": 8, "dayMaxWithBalance": 10, "restHours": 11, "breaks": [[6, 30], [9, 45]] }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| Minimum wage **14.60 €** since 1 January 2027, mini job to **633 €** a month on the average of the year | proven | https://www.bundesregierung.de/breg-de/aktuelles/mindestlohn-2391010 |
| Roofers: 14.96 helper, 17.10 trained | proven (earlier research; check the first day of each value) | https://www.gesetze-im-internet.de/tvmindestlohndachd_13/BJNR14D0B0025.html |
| Electrical trade 15.49 (one union page says 14.90) | unproven | https://lohn-info.de/mindestlohn_elektrohandwerk.html |
| Ceilings 2027: 8,850 € pension and unemployment, 6,375 € health and care | proven | https://www.bundesregierung.de/breg-de/service/newsletter-und-abos/newsletter-verbraucherschutz/beitragsbemessungsgrenzen-2027-2454638 |
| Care 3.6 %, 0.9 % more for people without children, less from the second child under 25 on | proven (a health insurer) | https://www.tk.de/firmenkunden/versicherung/jahreswechsel/jw-beitraee-und-rechengroessen/pv-beitrag-2027-2148006 |
| Leave: 24 days on a 6-day week; to 31 March only for a good reason; it is lost only when the employer told the worker in time | proven (law); the duty to tell by court, from a firm's page | BUrlG, https://www.gesetze-im-internet.de/burlg/BJNR000020963.html |
| Hours: 8 a day, 10 with balance, 11 hours of rest, breaks of 30 and 45 minutes | proven | ArbZG, https://www.gesetze-im-internet.de/arbzg/BJNR117100994.html |
| Start, end and length for all staff; building work within 7 days, kept 2 years. A new law on digital records is planned, not in force | proven | § 17 MiLoG, https://www.gesetze-im-internet.de/milog/__17.html |
| Notice of a job end only on paper with a real signature | proven | § 623 BGB, https://www.gesetze-im-internet.de/bgb/__623.html |
| A works council must agree to tools that can watch people (check-in, place, lists of best sellers) | proven | § 87 BetrVG, https://www.gesetze-im-internet.de/betrvg/__87.html |
| Which trade minimum counts for a solar installer (roofer, electrician, building) | **open** | tax adviser or the trade body |

### 7.2 Holidays 2027

In all Länder: 1 January, 26 March, 29 March, 1 May, 6 May, 17 May, 3 October, 25 and 26 December.

```json
{
  "holidays": { "2027": { "DE": ["01-01", "03-26", "03-29", "05-01", "05-06", "05-17", "10-03", "12-25", "12-26"],
    "extra": {
      "BW": ["01-06", "05-27", "11-01"], "BY": ["01-06", "05-27", "11-01"], "BE": ["03-08"], "BB": ["03-28", "05-16", "10-31"], "HB": ["10-31"], "HH": ["10-31"],
      "HE": ["05-27"], "MV": ["03-08", "10-31"], "NI": ["10-31"], "NW": ["05-27", "11-01"], "RP": ["05-27", "11-01"], "SL": ["05-27", "08-15", "11-01"],
      "SN": ["10-31", "11-17"], "ST": ["01-06", "10-31"], "SH": ["10-31"], "TH": ["09-20", "10-31"]
    },
    "byTown": { "BY": ["08-15 in mostly Catholic towns", "08-08 in Augsburg"], "SN": ["05-27 in some towns"], "TH": ["05-27 in some towns"] } } }
}
```

Mark: **unproven**. Moving days worked out from Easter 2027 (28 March); the list by Land from common knowledge, not read in the 16 holiday laws. Check once against the laws before use.

Builder rules:
- A mini job limit is an average of the year: the app adds up the months and warns before the limit, and the value changes each time the minimum wage does.
- Never show one person's check-in place or sales rank by default. Each such function is off until the company says the works council agreed or there is none.

---

## 8. Payments, lead places, messages

### 8.1 Payments

```json
{
  "payments": {
    "ways": [
      { "id": "transfer", "needs": ["IBAN", "name on the account"], "code": "EPC QR, version 002" },
      { "id": "direct_debit", "needs": ["signed mandate", "creditor id"], "backWeeks": 8 },
      { "id": "card" }, { "id": "online_wallet" }, { "id": "loan", "note": "the bank pays the customer" }, { "id": "cash" }
    ],
    "account": { "fields": ["name", "IBAN"], "iban": "^DE[0-9]{20}$", "check": "mod 97" },
    "extraFeeForWayToPay": false,
    "cash": { "maxEurFrom": { "2027-07-10": 10000 }, "note": "EU rule, also linked parts" },
    "late": { "baseRate": [ { "from": "2026-07-01", "pct": 1.52 }, { "from": "2027-01-01", "pct": 2.02 } ], "addConsumer": 5, "addCompany": 9, "companyFlatEur": 40, "byItselfAfterDays": 30, "consumerOnlyIfToldOnInvoice": true }
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| **Base rate 2.02 % since 1 January 2027** (1.52 before): late interest 7.02 % for a consumer, 11.02 % between companies | proven | https://www.bundesbank.de/de/presse/pressemitteilungen/bekanntgabe-des-basiszinssatzes-zum-1-januar-2027-anpassung-auf-2-02--1019710 ; § 288 BGB, https://www.gesetze-im-internet.de/bgb/__288.html |
| Late by itself 30 days after due day and invoice; a consumer only when the invoice says so | proven | § 286 BGB, https://www.gesetze-im-internet.de/bgb/__286.html |
| No extra price for a SEPA transfer, SEPA debit or consumer card | proven | § 270a BGB, https://www.gesetze-im-internet.de/bgb/__270a.html |
| Since 9 October 2025 the payer's bank compares name and IBAN before a transfer | search summary (trade body) | https://www.ihk.de/darmstadt/servicemarken/news/service/neuerungen-im-sepa-ueberweisungsverkehr-6718556 |
| EU limit of 10,000 € in cash from 10 July 2027 | search summary (copy of the regulation 2024/1624, article 80) | https://www.springlex.eu/en/packages/aml/amlr-regulation/article-80/ |
| QR code for a transfer | search summary (standard) | https://europeanpaymentscouncil.eu/sites/default/files/kb/file/2022-09/EPC069-12%20v3.0%20Quick%20Response%20Code%20-%20Guidelines%20to%20Enable%20the%20Data%20Capture%20for%20the%20Initiation%20of%20an%20SCT_0.pdf |
| Direct debit can be taken back for 8 weeks | from common knowledge, unproven | https://www.bundesbank.de/ |

Builder rule: the name on the invoice must be **letter for letter** the name on the bank account, else the payer sees a warning. Ask for it in the set-up.

### 8.2 Lead places

Own site, call, referral, trade fair, bought leads from a portal, energy adviser, housing firm. Bought leads: the yes must name **our** company, and the first message says where the data came from (part 8.3).

### 8.3 Messages

```json
{
  "channels": {
    "order": ["mail", "phone", "letter", "whatsapp"],
    "advert": { "callConsumer": "express yes", "callCompany": "yes that one may assume", "mail": "express yes, or own customer with the same kind of goods", "sms": "express yes", "whatsapp": "express yes", "letter": "allowed until a no" },
    "proofYears": 5, "proofFrom": "the yes and each use", "askAgainAfterYearsUnused": 2,
    "recordCall": "yes of all sides before the start",
    "dataNotice": { "own": "at the time of asking", "bought": "first message, at most 1 month" }, "answerMonths": 1
  }
}
```

| Fact | Mark | Source |
|---|---|---|
| Advert call to a consumer only after an express yes, also to an old customer; mail and text the same, with one way out for own customers | proven | § 7 UWG, https://www.gesetze-im-internet.de/uwg_2004/__7.html |
| Proof of the yes to calls is kept 5 years from the yes and from each use | proven | § 7a UWG, https://www.gesetze-im-internet.de/uwg_2004/__7a.html |
| Fines up to 300,000 €; on 12 January 2026 the head of a solar company got 41,398.50 € | proven (earlier research) | https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20260126_UEW.html |
| A yes not used for 2 years should be asked again | proven (advice of the data offices, not law) | https://datenschutzkonferenz-online.de/media/oh/OH-Werbung_Februar%202022_final.pdf |
| To record a call without the right is a crime | proven | § 201 StGB, https://www.gesetze-im-internet.de/stgb/__201.html |
| Fixed hours for advert calls | none found in the law | company value |
| WhatsApp in a company and data protection | **open** | data protection officer |

---

## 9. Notes for the builder

1. **Energy pay from 2027 waits for the EU.** Until the Commission says yes, a start from 1 January 2027 on can have the right but no money. Show the savings of own use first, and the pay as "after approval".
2. Values that change twice a year: base rate (1 January, 1 July), energy pay (by the steps of the law). Values that change yearly: wages, social insurance, levies, grid fees.
3. Hand over pay and the yearly books to the tax adviser (DATEV); do not build a payslip.
4. Before first use a lawyer should confirm: withdrawal notice for a contract at home, the text on silence as acceptance, WhatsApp; a tax adviser: part 2 (0 % and what counts as a part of the system).
