# Paper maps

One JSON file for each official paper: where every value goes, who signs, what goes with it. The app fills the official file with it, so no paper is drawn again. Read on 2027-01-01 from the files in `../files/`.

Each map was filled with made-up values by a pdf-lib script, turned into a picture and looked at: `proof/<paper>.png`. Blue or black = our values, red dashes = places for signature and seal (not part of the paper). A second fill with every rule switched off proved the places that the sample does not show.

## The maps

| Paper | Name | Kind | Values | Signers | Language |
|---|---|---|---|---|---|
| `DE-ENERCITY-E8` | E.8.1 Inbetriebsetzungsprotokoll | form fields | 25 | company, customer | de |
| `DE-TEN-AN002` | AN002 Inbetriebsetzungsprotokoll bis 30 kW | form fields | 46 | customer, company | de |
| `DE-TEN-AN003` | AN003 Inbetriebsetzungsprotokoll größer 30 kW | form fields | 52 | customer, company | de |
| `DE-VDE-F1` | F.1.1 Antragstellung (Standardverfahren) | form fields | 30 | customer | de |
| `DE-VDE-F2` | F.2 Datenblatt für Erzeugungsanlagen und/oder Speicher | form fields | 59 | nobody | de |
| `DE-VDE-F9` | F.9 Inbetriebsetzungsprotokoll für Erzeugungsanlagen und/oder Speicher | form fields | 39 | customer, company | de |
| `IN-DHBVN-APP` | Rooftop solar application (Format 1) | places | 16 | customer | en |
| `IN-DHBVN-WCR` | Work completion report (Format 5) | places | 60 | customer, company | en |
| `IN-GOA-APP` | Rooftop solar application | places | 21 | customer | en |
| `IN-JBVNL-NMA` | Inter-connection agreement (Annexure VI) | blocks | 44 blocks | customer, gridCompany | en |
| `IN-MSEDCL-COMM` | Commissioning report (Annexure I) | places | 17 | nobody | en |
| `IN-MSEDCL-DCR` | Domestic content (DCR) undertaking | places | 21 | company | en |
| `IN-MSEDCL-GUARANTEE` | Guarantee certificate, 5 years of full maintenance | places | 1 | company, customer | en |
| `IN-MSEDCL-JIR` | Joint inspection report (Proforma A of the SoP) | places | 22 | gridCompany, company, customer | en |
| `IN-MSEDCL-NBA` | Net billing connection agreement (Annexure 4) | places | 13 | customer, gridCompany | en |
| `IN-MSEDCL-NMA-APP` | Net metering / net billing application (Annexure 2) | places | 17 | customer | en |
| `IN-MSEDCL-NMA` | Net metering connection agreement (Annexure 3) | places | 13 | customer, gridCompany | en |
| `IN-MSEDCL-PROV-COMM` | Provisional commissioning report (Proforma A of the faceless pack) | places | 8 | customer, company, gridCompany | en |
| `IN-MSEDCL-WCR` | Work completion report with structure and islanding undertaking | places | 24 | company, customer | en |
| `IN-PMSG-MODEL-NMA` | Model net metering agreement (Annexure 4) | blocks | 50 blocks | customer, gridCompany, witness | en |
| `IN-PMSG-VENDOR-AGREEMENT` | Model agreement between consumer and vendor (Annexure 2) | places | 14 | customer, company | en |
| `IN-TNPDCL-FORM-1` | Application, high-tension (Form 1) | places | 19 | customer | en |
| `IN-TPCODL-JIR` | Joint inspection report | places | 22 | gridCompany, company, customer | en |
| `IN-TPSODL-APP` | Net metering application (Form 5) | places | 16 | customer | en |
| `IN-WBSEDCL-S1` | Application for rooftop solar (Form S1) | places | 14 | customer | en |
| `US-CA-ELIG` | Eligibility checklist for fast solar permits | places | 30 | nobody | en |
| `US-FERC-10KW-APP` | 10 kW inverter process: application | places | 49 | customer, gridCompany | en |
| `US-FERC-10KW-COC` | 10 kW inverter process: certificate of completion | places | 25 | inspector | en |
| `US-IOWA-L1` | Level 1 application and agreement | form fields | 92 | customer | en |
| `US-NC-20KW-COC` | Certificate of completion, 20 kW or less | form fields | 19 | customer, gridCompany | en |
| `US-SB-PV2` | Eligibility checklist and application PV2 | form fields | 52 | company | en |

The main README marks no "first ten". The first papers of its India table that can be filled came first, then Germany, then the USA. `notes` in each map holds its traps: read them before use.

## How to read a map

- **Coordinates** are PDF points from the lower-left corner of the page. `page` is the page in the official file, and `pages` lists the pages that make the paper (some papers are a few pages of a big circular).
- **`kind`**: `form fields` = the PDF has fields, `field` is the name; `places` = no fields, write at the place; `blocks` = only an official text, see below.
- **Form fields too**: the box in the map wins over the field where they differ. A value without `field` in such a PDF is written at its place.

Keys beyond the plain ones:

| Key | Meaning |
|---|---|
| `format` | `DD` `MM` `MMM` `MMMM` `YYYY` `YY` for dates, `UPPER` for block letters. Without it a date is `DD/MM/YYYY` in India; the German and US maps always say theirs |
| `words` | what the paper calls each value of a fact: `{"YES":"Y"}` |
| `unit` | the unit printed on the paper (`kW`, `kWp`, `kVA`, `W`, `kWh`), or `money` = the currency grouping of the market |
| `row`, `part` | the n-th entry of a list fact, and its part: `system.inverters`, row 1, `kw` |
| `text` | fixed words instead of a fact |
| `option` | the state of a radio button or tick field in the PDF |
| `pad` | space at the left and right inside the box |
| `signers[].who` | also `inspector` (the local electrical inspector, USA) |
| `seal[].who` | whose seal |
| `stampPaper` | `null` = the paper does not say. `value: 0` = the paper says plain paper |
| `terms` (blocks) | years, days of notice, witnesses: they differ from state to state |
| `edition`, `lastDay`, `projectTypes` | from the index |

**Rules**: `show only if <fact> = VALUE`, also `!=` `<` `>` `<=` `>=` and `<fact> is known`, joined with ` and ` or ` or ` (`and` binds first). The right side may be another fact (`site.streetLine != customer.streetLine`).

**Placing**: the text stands in the middle of the box height, line height 1.15 × size, baseline 0.25 × size above the bottom of its line. It goes on two or more lines if the box is high enough; else the size falls in steps of 0.25 down to 6 pt. If it still does not fit, tell the person: never cut it.

**Empty values**: a fact that is not known leaves its line empty and goes on the list of missing things. Names of officers, sanction numbers and dates of receipt are often known only at the grid company.

## Blocks

`blocks` is a list in the order of the paper: `title`, `center`, `paragraph`, `heading` (with `no`), `clause` (`no`), `item` (`no`), `signatures` (columns with `who`, `text`, `lines`). The words are the official ones: a script compared the letters and digits of each piece with the source file and found all of them. `page` or `part` says where each block stands. Blanks are `{{fact}}`; dates may have a format: `{{agreement.signedOn|MMMM}}`. Signers point to a block, not to a place. Do not correct the words, not even the odd ones.

## Traps with pdf-lib

1. A text field without `/DA` stops `setFontSize`: first `acroField.setDefaultAppearance('/Helv 0 Tf 0 g')`.
2. Take out signature fields before `form.flatten()`, and switch off rich text.
3. `form.flatten()` stops on a field whose parent has no name (the VDE file has one): make the removal tolerant, then copy the pages into a new document and delete `/Annots`. Copy only after flattening.
4. Do not trust the tick of the PDF: its font is not embedded and some viewers draw rubbish. Draw the cross as two lines in the box.
5. Two boxes with one field name show the same value twice (Iowa), and two boxes on the same spot print it bold. The maps go round both.
6. Field names lie: in the VDE data sheet F.2 several stand one place off. Trust the map, not the name.
7. Encrypted and XFA files cannot be filled with pdf-lib.

## Letters

The standard fonts of a PDF have no ₹ and no Indian script. Values in Hindi and Marathi need **Noto Sans Devanagari**; others: Noto Sans Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Gurmukhi, Oriya. For ₹ and Latin: Noto Sans. All are free (SIL Open Font License) and are embedded with `@pdf-lib/fontkit`. No font was added to the repository. Devanagari was **not** tried here: its joined letters need a check by eye before the first use. The India papers mapped here are printed in English.

## Not mapped, and why

| Paper | Why |
|---|---|
| `IN-MSEDCL-FACELESS-NMA` | Prints one town as the place, names the rules of 2015 and puts the vendor on the consumer's line. Use `IN-MSEDCL-NMA` |
| `IN-PMSG-PORTAL-INSTALL`, `US-SCE-14-957` | Exist only inside an online tool |
| `IN-PMSG-DCR-NISE` | An undertaking of the module maker, not of the installer |
| `IN-HPSEBL-PCR`, `IN-MPERC-*` | Scans: no text to measure against |
| `DE-NETZEBW-*` | XFA forms, two of them also encrypted |
| `DE-SNB-ANMELDUNG` | Encrypted, changes not allowed |
| `IN-JBVNL-APP`, `-FEAS`, `-LOA`, `-REG`, `IN-MSEDCL-VNM` | Word files: make a clean PDF first |
| `IN-TPCODL-WCR` | The grid company fills it, not the installer |
| `IN-MSEDCL-NBA` and others with a blank for the officer | Mapped, but the officer's name stays empty |

Not tried for lack of time, and they look good: `US-PSEG-L1` (fields, long), `DE-RHEINNETZ-IBS` (fields, for the meter), `DE-SNB-ANLAGE`, `IN-APCPDCL-APP` and `-WCR`, `IN-TPCODL-DCR`, the Tamil Nadu agreement.

## All facts the maps use

284 facts. Only the ones in bold are in the fact catalogue of `packages/domain` today. The number is how many papers use it.

- **agreement**: signedOn 5, place 4, witness1Address 1, witness1Name 1, witness2Address 1, witness2Name 1
- **company**: **name** 10, **phone** 8, **email** 7, streetLine 7, signatoryName 6, **city** 4, licenceNumber 4, **postCode** 4, state 4, cityLine 3, signatoryRole 3, contactName 2, electricianName 2, eveningPhone 2, installerNumber 2, installerRegisteredAt 2, licenceIsActive 2, nameAndCity 2, address 1, fax 1, fullAddress 1, hasEmployees 1, nameAndAddress 1, workersCompInsurer 1, workersCompPolicy 1
- **connection**: consumerNumber 16, applicationNumber 7, gridCompanyShort 5, gridOffice 5, phase 5, category 4, gridOfficerName 4, meterNumber 4, metering 4, sanctionedLoadKw 4, supplyVoltageV 4, gridCompany 3, gridCompanyAddress 3, appliedOn 2, busbarAmps 2, existingSolarKw 2, feeReference 2, hasTwoWayMeter 2, sanctionedCapacityKw 2, sanctionedOn 2, tie 2, agreedFeedKw 1, existingCaseNumber 1, existingKvaL1 1, existingKvaL2 1, existingKvaL3 1, gridAdminOffice 1, gridDivision 1, gridDivisionNumber 1, gridDivisionPlace 1, gridDivisionShort 1, gridOfficerRole 1, groupMembers 1, hasSmartMeter 1, isExtension 1, meterBoughtBy 1, meterCapacity 1, meterCtRatio 1, meterMake 1, meterModel 1, meterOperatorId 1, meterOperatorName 1, meterStandards 1, meterTestedOn 1, mvParameterSet 1, needsGroupStudy 1, newServiceAmps 1, receivedOn 1, removedKw 1, requestKind 1, sanctionNumber 1, serviceAmps 1, sourceKind 1, stateRules 1, supplyKind 1, useKind 1
- **customer**: name 24, phone 13, email 12, streetLine 6, address 4, contactName 4, city 3, cityLine 3, eveningPhone 3, idNumber 3, postCode 3, postalAddress 3, state 3, signatoryRole 2, fatherName 1, phoneAndEmail 1, sector 1
- **document**: buildingPermit 2, roofPlan 2, singleLineDiagram 2, sitePlan 2, standardPlan 2, structuralCriteria 2, dataSheet 1, insurance 1, meterCabinetPhoto 1, protectionTestReport 1
- **job**: installedOn 5, asApplied 4, batteryDirectionTestDone 4, commissionedOn 4, inspectedOn 4, plannedOn 4, remoteReductionInstalled 4, naCentralCircuitTested 3, naCentralTripTestDone 3, pavTestDone 3, meterExportKwh 2, meterImportKwh 2, plannedInServiceOn 2, remoteReductionReported 2, acBoxSerial 1, cautionSigns 1, dcBoxSerial 1, earthPointInverter 1, earthPointModules 1, earthResistanceOhm 1, earthings 1, firstParallelOn 1, gridSafetyManagementDone 1, inspectorName 1, inverterSerials 1, lightningArrester 1, manualGiven 1, meterTestDone 1, naRemoteSenseTest 1
- **paper**: date 14, placeAndDate 5, place 2, remarks 1, showIdNumber 1
- **permit**: authority 2, fireAccessPathways 2, fireClassProvided 2, labelsProvided 2
- **quote**: customerShare 2, total 2, paymentTerms 1
- **serials**: modules 1
- **site**: address 14, streetLine 9, cityLine 6, fullAddress 4, city 2, landParcel 2, district 1, hasControllableLoad 1, hasUnpermittedStructure 1, isInCoastalZone 1, latitudeLongitude 1, ownerName 1, ownership 1, postCode 1, state 1, tenantName 1, withinHeightLimit 1
- **subsidy**: amount 2
- **system**: acKw 22, dcKwp 13, acKva 5, moduleCount 5, hasBattery 4, inverterCount 4, inverterZerezId 4, moduleW 4, pavZerezId 4, symmetry 4, batteryCoupling 3, cosPhi 3, inverterKw 3, inverterMake 3, inverterMakeModel 3, mounting 3, naKind 3, pavSetKw 3, reactiveMode 3, source 3, antiIslanding 2, batteryCosPhi 2, batteryKva 2, batteryKw 2, batteryKwh 2, batteryReactiveMode 2, hasGenerationMeter 2, inverterListed 2, inverterModel 2, inverterOutputV 2, moduleMake 2, moduleModel 2, naCentralOverVoltage 2, naIntegratedOverVoltage 2, naProtectionZerezId 2, ownerInstalled 2, registryNumber 2, acBoxBreakers 1, acBoxMake 1, acBoxSizeType 1, acBoxStandards 1, acCableMake 1, acCableSizeType 1, acCableStandards 1, acKwWithUnit 1, acSurgeDevice 1, backupMode 1, batteries 1, batteryMode 1, batteryOption 1, capacityType 1, cellInvoiceNumber 1, cellMaker 1, certifiedParts 1, chargeController 1, combinersPerInverter 1, dcBoxBreakers 1, dcBoxMake 1, dcBoxSizeType 1, dcBoxStandards 1, dcCableMake 1, dcCableSizeType 1, dcCableStandards 1, dcKwpPerInverter 1, dcSurgeDevice 1, dcW 1, earthWireSize 1, earthingSizeType 1, earthingStandards 1, faces 1, feedKind 1, fusesMatchModule 1, generationMeter 1, groundKw 1, hasBatteryOrTracker 1, heightAboveRoofIn 1, inverterDcLimited 1, inverterEfficiency 1, inverterHpd 1, inverterKind 1, inverterMakeModelKw 1, inverterMakerAddress 1, inverterPowerFactor 1, inverterStandards 1, inverterYear 1, inverters 1, isHybridOrBipolar 1, islandMode 1, kvaL1 1, kvaL2 1, kvaL3 1, moduleCountPerInverter 1, moduleIscA 1, moduleMakeModel 1, moduleMakerAddress 1, moduleStandards 1, moduleWarranty 1, operatorCityLine 1, operatorName 1, operatorPhoneAndEmail 1, operatorStreetLine 1, ownerAndUtilityShare 1, ownership 1, roofKw 1, safetyRulesMet 1, stringsAreCombined 1, stringsPerMppt 1, switches 1, totalAcKw 1, tracking 1

Care with these:

- `customer.idNumber` (Aadhaar): keep only the last four digits, and leave it empty where the paper says "optional".
- `connection.metering`, `system.source`, `system.symmetry` and the like are fixed lists: each map says in `rule` or `words` which values it knows.
- `system.inverters`, `system.batteries`, `system.faces`, `connection.groupMembers` are lists.
- `document.*` is known when the paper lies in the project: it ticks "attached" boxes.
- `…AndCity`, `…AndAddress`, `…AndEmail`, `placeAndDate`, `acKwWithUnit`, `inverterMakeModel` are joined from other facts. Do not ask a person for them.
