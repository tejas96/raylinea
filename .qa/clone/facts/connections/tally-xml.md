# Tally (TallyPrime, India): XML import

State: **read in the official document** (Tally Developer Reference: "Sample XML", "Pre-requisites for Integrations" of 22 Aug 2025) on 1 Jan 2027. The current release on the page is TallyPrime 7.2.1.

## What it gives us
A file with customers (ledgers) and vouchers (sales, receipts) that the accountant imports. No key, no cost on our side; the company has its Tally licence.

## Two ways
1. **File (we build this):** we make the XML; the person imports it in TallyPrime: first **masters**, then **transactions**. Menu **Import** (Alt+O) → **Masters** / **Transactions** (menu names **only known from other sources**).
2. **Direct:** Tally listens on the person's computer for `POST` of the same XML, e.g. `http://localhost:9000`. Switch on: **Exchange → Data Synchronization** → "TallyPrime act as" **Both** or **Server**, **Port** 9000; a company must be loaded. Our cloud cannot reach that computer: this way needs a small program there. Not now.

## Masters first: a customer

```xml
<ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
<BODY><IMPORTDATA>
 <REQUESTDESC><REPORTNAME>All Masters</REPORTNAME></REQUESTDESC>
 <REQUESTDATA><TALLYMESSAGE xmlns:UDF="TallyUDF">
  <LEDGER Action="Create"><NAME>Customer ABC</NAME><PARENT>Sundry Debtors</PARENT></LEDGER>
 </TALLYMESSAGE></REQUESTDATA>
</IMPORTDATA></BODY></ENVELOPE>
```
`NAME` and `PARENT` are needed. `PARENT` must exist in Tally.

## A sale

```xml
<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Import</TALLYREQUEST><TYPE>Data</TYPE><ID>Vouchers</ID></HEADER>
<BODY><DESC></DESC><DATA><TALLYMESSAGE>
 <VOUCHER>
  <DATE>20270115</DATE>
  <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
  <VOUCHERNUMBER>INV-1</VOUCHERNUMBER>
  <PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW>
  <ISINVOICE>Yes</ISINVOICE>
  <LEDGERENTRIES.LIST>
   <LEDGERNAME>Customer ABC</LEDGERNAME>
   <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><ISPARTYLEDGER>Yes</ISPARTYLEDGER>
   <AMOUNT>-11800.00</AMOUNT>
   <BILLALLOCATIONS.LIST><NAME>INV-1</NAME><BILLTYPE>New Ref</BILLTYPE><AMOUNT>-11800.00</AMOUNT></BILLALLOCATIONS.LIST>
  </LEDGERENTRIES.LIST>
  <LEDGERENTRIES.LIST><LEDGERNAME>Sales</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>10000.00</AMOUNT></LEDGERENTRIES.LIST>
  <LEDGERENTRIES.LIST><LEDGERNAME>CGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>900.00</AMOUNT></LEDGERENTRIES.LIST>
  <LEDGERENTRIES.LIST><LEDGERNAME>SGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>900.00</AMOUNT></LEDGERENTRIES.LIST>
 </VOUCHER>
</TALLYMESSAGE></DATA></BODY></ENVELOPE>
```
(Structure from the official sample; names and figures are ours.)

## Rules
- **Debit = negative amount and `ISDEEMEDPOSITIVE` `Yes`; credit = positive and `No`.** All amounts of a voucher add up to 0.
- `DATE` is `YYYYMMDD`. Amounts with a dot, two places, no grouping.
- Ledger names must be **the same** as in Tally, sign by sign. So the company tells us once its names for Sales, CGST, SGST, IGST, Round off, Bank.
- `BILLTYPE` `New Ref` opens a bill; a receipt closes it with `Agst Ref` (the last word **only known from other sources**).
- Items instead of plain amounts: `ALLINVENTORYENTRIES.LIST` with `STOCKITEMNAME`, `RATE` (`15000.00/nos`), `ACTUALQTY`, `BILLEDQTY`, `ACCOUNTINGALLOCATIONS.LIST`; the items must exist.
- Change or cancel: `<VOUCHER DATE="01-Apr-2026" TAGNAME="Voucher Number" TAGVALUE="1" Action="Alter" VCHTYPE="Sales">`; `Action="Cancel"`.
- The quotes on Tally's page are typographic: write plain `"`. Escape `&`, `<`, `>` in names.

## Not read
GST fields in detail (place of supply, HSN, GSTIN of the party). Way of Tally itself: make one voucher by hand, export it as XML, compare. Do this with a real company file before we call it finished.

## Errors
Direct way: answer `<RESPONSE>` with `CREATED`, `ALTERED`, `IGNORED`, `ERRORS`, `CANCELLED`, `LASTVCHID`. File way: Tally shows the count. Usual cause: a ledger name that does not exist.

## Limits, test mode
No limit named. Tally has an educational mode that takes only some dates (**only known from other sources**): test with a licensed copy.

## Documents
- https://help.tallysolutions.com/sample-xml/ · https://help.tallysolutions.com/pre-requisites-for-integrations/
- https://help.tallysolutions.com/integration-methods-and-technologies/
