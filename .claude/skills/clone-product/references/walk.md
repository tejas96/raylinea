# Walk 2 (pages), walk 3 (people) and the links

## Before the first page
Read the module's lessons and claims, so that you know what to look for. Look if the account has test records for it. Without stock there is no dispatch, and without a project no job. Make one record for each case you need: smallest, usual, every field filled, very long text, late, done, cancelled. Their settings have a button that fills empty modules with sample data: a quick help, but it writes, so ask the owner first.

## One page, all of it
1. Open it. Read it to the end: scroll every list, side menu and panel.
2. Open every tab, menu, filter, sort, "more" button, dialog and side panel. Each one is a page line of its own.
3. Read every form before you cancel it: fields, must or may, default, choices, limits, help text. Type a wrong value and leave the field, to see the messages. Save it once empty, when the button lets you.
4. A status filter shows all states, also in an empty account: read it. See the page's states: empty, one record, many, waiting, failed, not allowed, done. Make test data for what you need, when writing is allowed.
5. Look for what has no button: a number that is worked out, a colour that warns, a limit, a reminder, a thing that happens by itself. These are missed most.
6. Papers, exports, links for the customer, messages: open each and list what is in it.
7. Write the lines now, then open the next page.

Then go back over the module's claims. Each must have a line that somebody saw working. If you cannot find what a lesson names, open the lesson and read its steps.

A form with a long product list fills your head when you read the whole page: read the form's own part (`find`, or `read_page` with its `ref_id`).

**Change one thing at a time**, and look what follows: 0, 1, many, the biggest; yesterday, today, next year; the same thing twice; two windows at once; undo.

## Walk 2, by page
Follow `pages.jsonl` of the module, in order. New pages you meet go into the file first. Then take each line of walk 1 that nobody saw, and try it.

## Walk 3, by person
Do not open `features/`. Take one person and ask: what do they do on a normal day, on a bad day, in their first hour, at the end of the month? Do each thing, and write a line for what you used or needed. Add `"people"` to the `walks` of each page you opened. Only add lines: another agent does the merge, because you have not read the others.

Good questions for a bad day: a customer cancels, a payment comes half, a part is broken, a worker is ill, two people change the same thing, a date slips, a paper has a mistake after it was sent.

## Links
Before an action, note what these places show. After it, look again, and reload once:

- the record itself, its timeline and its status
- the customer, the project and the lead it belongs to
- the dashboard, the bell, the to-dos, the calendar
- money: dues, receipts, profit, accounts, commission
- stock and purchases
- the customer's own page, and a partner's page
- papers that hold the same value, and papers already sent (they must not change)
- lists, counts, reports and filters that count it
- rights: who sees it, who may undo it
- the audit log: it names what was touched, so it finds links that you did not think of

Write a link for each place that changed, and one with `never` for each place that should have changed.

Then the way back: undo, cancel, delete, or a change after the next step is done. What follows along, and what is left wrong? Most bugs of a linked product live here.
