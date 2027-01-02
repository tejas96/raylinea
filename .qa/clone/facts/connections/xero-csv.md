# Xero: invoice import by CSV

State: **only known from other sources.** Xero's help page ("Import sales invoices") now asks for a **login**; the template can be loaded only inside Xero. The columns below are the ones commonly known of Xero's template; on 1 Jan 2027 we could confirm only two things: `*ContactName` (a user's post in Xero's community) and that a star means "needed" (Xero's help on bank files).

## Before building
Somebody with a Xero account (the free trial is enough; the owner decides) loads the template: **Sales overview / Invoices → Import → Download template file**, and gives us the first line. **Our headings must be the same, sign by sign, star included.** It can differ by country.

## The file as commonly known (check against the template)

| Column | Needed |
|---|---|
| `*ContactName` | yes |
| `EmailAddress`, `POAddressLine1` … `POCountry` | no |
| `*InvoiceNumber` | yes; lines with the same number make one invoice |
| `Reference` | no |
| `*InvoiceDate`, `*DueDate` | yes, in the form of the company's country |
| `InventoryItemCode`, `*Description`, `*Quantity`, `*UnitAmount`, `Discount` | the starred ones |
| `*AccountCode`, `*TaxType` | yes; names exactly as in the company's Xero |
| `TrackingName1`, `TrackingOption1`, `Currency`, `BrandingTheme` | no |

## What the company tells us once
Account code for sales, name of each tax rate as written in its Xero.

## Traps
- Invoices come in as **drafts** to be approved (commonly known, to check).
- **Payments cannot be imported** this way (users ask Xero for it).
- Sales invoices and bills have different templates.

## Limits, errors
Number of invoices a file: not known to us. Errors are shown before the import ("contact name is required on this line" is common).

## Other way
The Xero API (OAuth 2) has an open document and could send invoices directly. Not part of this task; needs an app of ours at Xero and the company's "allow".

## Documents
- https://central.xero.com/s/article/Import-sales-invoices (login)
