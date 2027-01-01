# Starting catalogue of products

`library.jsonl`: 114 products, one per line. Read on 2027-01-01 from the makers' own datasheets; where there was none, from the maker's manual or product page (the `note` says so). A value that the sheet does not show is left out.

## How many

A product sold in more than one market is counted in each, so the columns add up to more than the total.

| Kind | India | Germany | USA | Products |
|---|---|---|---|---|
| Panels | 23 (4 DCR) | 13 | 6 | 42 |
| String inverters | 14 | 4 | 1 | 16 |
| Hybrid inverters | 4 | 8 | 7 | 18 |
| Micro inverters | 3 | 3 | 4 | 10 |
| Batteries | 3 | 10 | 6 | 18 |
| Optimisers, rapid shutdown | 2 | 4 | 3 | 5 |
| Cable, connector, surge protector, combiner | 2 | 3 | 2 | 5 |

## How to read the values

- Inverter currents, short-circuit currents and strings are for one MPPT. Where the MPPTs differ, the value is the lowest one and the `note` gives the other.
- `maxDcPowerW` is the largest panel power the maker allows, not the usable DC power. For a micro inverter it is for one input.
- `mpptMinV` and `mpptMaxV` are the working range. SMA's German hybrid shows only the range at rated power.
- `efficiencyPct` is the maximum; `cecEfficiencyPct` is extra for the USA. `batteryV` is a range [lowest, highest].
- `nominalKwh` is there when the sheet gives no usable energy, or gives both.
- `dcr: true` only where the maker says DCR. `approved` only where the exact model stands in an ALMM List-I document.

## India: ALMM and DCR

- Found in ALMM List-I (8): Waaree BiN-21-615 and BiN-08-585, Adani AB-G12R-132-620, Vikram VSMDH.66.630.05, Premier PE-132-620, RenewSys R-620 DCR, Havells GS12R-T132-GF-620 (listed for Goldi), Rayzon RS590144TGC.
- The documents hold only the additions since September 2025 (revisions XLII to LII). A model without `approved` was not found there. It can still be on the older part of the list, so never show it as "not approved".
- BiN-08-585 was found under Sangam Solar One, not under Waaree. Check the factory of the delivered lot.
- DCR (4): Waaree Bi-55-540-DCR, RenewSys 585 and R-620, Gautam G2X1620-UHAD. Only the R-620 was also found in ALMM.

## Makers that could not be read

- Refused (403), not tried another way: SolarEdge. It matters for the USA and Germany and is missing here.
- No answer, or no official sheet found: Jakson, Navitas, Goldi (own files have no data page), Emmvee, Saatvik, Mission Solar, Maxeon/SunPower, Exide, Amaron, Livguard, UTL, Amaze, Polycab inverters.

## Check again

1. ALMM: get the full List-I and check the 15 Indian panels without `approved`.
2. Waaree 585 W DCR: the shop page contradicts itself, so it is not in the list. The sheet of the 540 W DCR is a dead link; its values are from the Bi-55 sheet.
3. ReNew 620: no model code on the sheet. Premier PEI-144-550: one sheet for DCR and non-DCR.
4. Pylontech US5000: the sheet prints 8 V, an error; voltage left out.
5. Market is my reading, not the sheet's, for Pylontech US5000, GoodWe ET-L-G10, and the Tigo and Stäubli parts.
6. Enphase for Germany was read from the pages for Great Britain. Check the German ones.
7. Old sheets: JA Solar (05/2023), Jinko for Germany (2023), APsystems DS3 (02/2023).
8. Few panels for the USA (6) and few batteries for India (3).

## How often to renew

- ALMM: every month. In 2026 a new revision came on 7 Feb, 1 Mar, 1 May, 6 Jul, 3 Aug, 16 Sep and 27 Nov. Watch the end dates too.
- Panels: every 6 months; power classes move fast. Inverters, batteries and parts: every 6 to 12 months.
- At each renewal open every `source` link: several links of the old list were dead. The ALMM rhythm is read from its dates; the other two are my proposal.
