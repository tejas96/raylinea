# DATEV Buchungsstapel (EXTF file, Germany)

State: **read in the official document** (DATEV Developer Portal, "DATEV Format": getting started, character set, header, booking batch) on 1 Jan 2027. Header version **700**, batch version **13**.

## What it gives us
One CSV file with all bookings of a period. The tax adviser loads it in DATEV Rechnungswesen. No key, no account, no cost for the file. (Sending by API needs a DATEV app and the adviser's permission: not needed now.)

## What the company gives us once (from its tax adviser)
Adviser number (**Beraternummer**), client number (**Mandantennummer**), start of the fiscal year, **length of G/L accounts** (4 to 8), chart of accounts (03 or 04), revenue accounts per tax rate, first customer account number. Ask the adviser; never guess accounts.

## The file
- Name **`EXTF_Buchungsstapel….csv`** (must begin with `EXTF_`).
- Line 1 header · line 2 headings · from line 3 the bookings. One file for each month is advised.
- Separator `;` · each line ends with CR LF · text in `"…"`, a `"` inside is doubled, no line break inside · decimal **comma**, no thousands sign.
- Characters: **Windows-1252 / ISO-8859-1**. UTF-8 only with BOM and only by hand import or API. We write Windows-1252 and replace what it lacks.

## Line 1, 31 fields

| # | Field | Value |
|---|---|---|
| 1 | Kennzeichen | `"EXTF"` |
| 2, 3, 4, 5 | version, category, name, format version | `700` `21` `"Buchungsstapel"` `13` |
| 6 | Erzeugt am | `YYYYMMDDHHMMSSFFF` |
| 7 | Importiert | empty |
| 8, 9, 10 | Herkunft (2 letters), Exportiert von, Importiert von | `"RE"`, `""`, `""` |
| 11 | Beraternummer | 1001 to 9999999 |
| 12 | Mandantennummer | 1 to 99999 |
| 13 | WJ-Beginn | `YYYYMMDD` |
| 14 | Sachkontenlänge | 4 to 8 |
| 15, 16 | Datum von, bis | `YYYYMMDD` |
| 17 | Bezeichnung | up to 30 signs |
| 18 | Diktatkürzel | `""` or two capitals |
| 19 | Buchungstyp | `1` |
| 20 | Rechnungslegungszweck | `0` |
| 21 | **Festschreibung** | `0` = not fixed, `1` = fixed (**1 is the default**: always write it; we send `0` so that the adviser can still correct) |
| 22 | WKZ | `"EUR"` |
| 23 to 26 | reserved | empty, `""`, empty, empty |
| 27 | Sachkontenrahmen | `"03"` or `"04"` |
| 28, 29, 30, 31 | | empty, empty, `""`, `""` |

Official sample:
`"EXTF";700;21;"Buchungsstapel";13;20240130140440439;;"RE";"";"";29098;55003;20240101;4;20240101;20240831;"Buchungsstapel";"WD";1;0;0;"EUR";;"";;;"03";;;"";""`

## Booking line: 125 fields, always all of them, most empty

| # | Heading | Rule |
|---|---|---|
| 1 | Umsatz (ohne Soll/Haben-Kz) | above 0, `1234,56` |
| 2 | Soll/Haben-Kennzeichen | `"S"` debit or `"H"` credit, seen from field 7 |
| 3 to 6 | WKZ, Kurs, Basis-Umsatz, WKZ Basis | only for foreign money; then 4, 5 and 6 together |
| 7 | Konto | digits; a person account is **one digit longer** than a G/L account |
| 8 | Gegenkonto (ohne BU-Schlüssel) | digits |
| 9 | BU-Schlüssel | 4 digits in quotes; empty with automatic accounts |
| 10 | Belegdatum | **`DDMM`**, year from header field 13 |
| 11 | Belegfeld 1 | invoice number, up to 36: letters, digits, `_ $ & % * + - /` only. **No blank, dot, comma, umlaut** |
| 12 | Belegfeld 2 | due date `DDMMYY` or a second number, up to 12 |
| 13 | Skonto | only for payments |
| 14 | Buchungstext | up to 60 |
| 20 | Beleglink | link to the paper |
| 37, 38 | KOST1, KOST2 | cost centre, up to 36 |
| 40, 41 | EU VAT number, EU rate (destination) | only EU cases |
| 95 | Auftragsnummer | project number, up to 30 |
| 96 | Buchungstyp | `"AA"` asked part payment, `"AG"` paid part payment, `"SR"` final invoice … |
| 114 | Festschreibung | `0`; one line with `1` fixes the **whole** batch |
| 115, 116 | Leistungsdatum, Datum Zuord. Steuerperiode | `DDMMYYYY`, always both |
| 117 | Fälligkeit | `DDMMYYYY`; then not in field 12 |
| 118 | Generalumkehr | `"1"` reverses a booking |
| 119, 120 | Steuersatz, Land | only with keys that need a rate |

Example, invoice of 1,190.00 € to customer 10001, revenue account 8400 (automatic 19 %):
`1190,00;"S";"";;;"";10001;8400;"";1501;"RE2027-001";"";;"Solaranlage Muster";` … then empty fields up to 125.

## For our kind of business
Solar plants for homes are often sold at **0 % VAT** in Germany, and part payments come before the final invoice: both need own accounts or fields 96 to 101. The adviser names them; we only offer the boxes.

## Errors
DATEV checks at import, not us. Typical: wrong account length (header 14), date outside 15 and 16, signs that field 11 does not allow. Check all three before we write the file.

## Test
DATEV's sample file on the page "Sample data". Ask one friendly adviser to load a test file before we call it finished.

## Documents
- https://developer.datev.de/en/file-format/details/datev-format/getting-started
- `…/datev-format/format-description/header` · `…/format-description/booking-batch` · `…/character-set` · `…/sample-data` (open in a browser; the page is built by script)
