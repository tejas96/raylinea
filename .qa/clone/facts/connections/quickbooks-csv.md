# QuickBooks Online: invoice import by CSV

State: **read in the official document** (Intuit help page "Import multiple invoices", world edition, read through a reading service) on 1 Jan 2027. The US page was seen only in a web search.

## What it gives us
A file of invoices that the bookkeeper loads. No key, no app, no cost on our side.

## Steps for the person
1. First have customers and products in QuickBooks, or let the import add them.
2. **Settings (gear)** → **Import data** → **Invoices**.
3. **Browse** → our file → **Next**. Here boxes offer to add new contacts and products.
4. Match our columns to their fields. A star means "needed". Choose the **date format**. Choose whether amounts are **with or without tax**.
5. Match tax codes → **Start import**.

## The file
One line for **each item line**; the head data repeat on each line of the same invoice.

| Column (our heading = their name) | Needed | Form |
|---|---|---|
| Invoice number | yes | text |
| Customer | yes | exactly the name in QuickBooks |
| Invoice date | yes | one form in the whole file; we use the company's own form and tell the person which one to choose |
| Due date | yes | the same |
| Item amount | yes | dot, no grouping, **not negative** |
| Item tax code | yes outside the USA (world edition) | their code |
| Product/service, description, quantity, rate | no | names as in their own sample file (**not read**) |

Headings are matched by hand, so other names work too; the same names save work.

## Limits
**100 invoices** and **1,000 lines** a file. We cut a longer export into several files and say so.

## Traps
- **No negative lines**: no discount, no credit note. An invoice with a discount must go out with reduced amounts, or be entered by hand. Say which invoices we left out.
- USA: who has **sales tax** switched on **cannot** use this import (from the US help, seen in a search). Then only the API helps (not part of this file).
- Unknown products are put on a general item "sales".
- New customers get `$` if no currency is given.
- Payments are not in this import.

## Errors
Shown by QuickBooks after the import, line by line.

## Test
QuickBooks has a sample file: **Settings → Import data → Invoices → Download an example**. Load our file into a test company first.

## Documents
- https://quickbooks.intuit.com/learn-support/en-global/help-article/import-export-files/import-multiple-invoices/L7E9Xrd8l_ROW_en
- https://quickbooks.intuit.com/learn-support/en-us/help-article/import-export-data-files/import-multiple-invoices/L7E9Xrd8l_US_en_US
