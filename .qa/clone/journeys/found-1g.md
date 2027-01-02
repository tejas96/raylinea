# Found in part 1 after the repairs (check 1g, 2 January 2027)

Companies: Vayu1g Solar (India), Sonnenhof1g Solartechnik (Germany, German), Prairie1g Solar and Log1g USA (USA), Savanna1g Solar (Kenya). First on 3002, then on the frozen copy (3202).
One line each: id or page · what I did · what I saw · what it should be · how bad. Worst first.

## Wrong

- SETTINGS-4-001 · USA, `/settings/company`: a whole address with Texas, then took the state out again · under the address "Saved, but your papers still need: State", at the foot "Not saved: something above needs another look"; the state is still TX on the server, the page keeps the empty field as a draft also after a reload, and every later change on the page waits with it · an empty state is either saved (as the line under the address says) or refused with one clear sentence at the field. Cause as read: `addressProblems` calls an empty `region` a wrong one, `missingAddressParts` calls it only missing (`apps/web/features/settings/company/use-company-form.ts`) · wrong
- APPROVAL-4-022 · `/settings/data`, "Keep the log for", "Another number of days": typed 45, then 5000 (seen in two companies; 500 works) · "Saved" both times, but the request carries the OLD value (730, then 500) and the typed number is gone without a word · under 90 or over 3650 is refused with the reason, as the line says; the server does it, the number field gives the old value back before it asks · wrong
- SETTINGS-4-005, order point 15 · as admin tried four things against the owner: take the company over, shorten the log, switch the owner off, make a link for the owner · the log has two lines "Tried something that was not allowed: only the owner may do it" and two "… it would have changed the owner"; also the opened entry names only the reason, and as record the admin himself · say what was tried and with whom ("hand over the company", "switch off Kavita Rao") · wrong
- `/settings/team/<person>` of somebody who deleted the own account (after the 30 days, by the nightly command) · the page says only "No access since it was switched off" and offers "Switch the access on, with the same role and the same sign-in as before"; pressed it: "This person has no access now. Switch the access on first." · say that the person deleted the account, no button; the way back is a new invite · wrong
- `/invite` · Priya, already in the company as sales, opened an invite that was made for somebody else (first as sales, then as admin) and pressed "Join as Priya Shah" · her role stays, which is right, but the invite is used up: gone from the list, the invited person reads "This invite has run out", the log says "Joined the company: Priya Shah" a second time and the owner gets the notice "Priya Shah joined the company" · "You are in this company already", no join button, and the invite stays for the one it was made for · wrong

## Rough

- Order point 5 · first sign-in of Priya (sales), Meera (project manager) and Arjun (admin) · the welcome says "Can have their own to-dos, see money, create projects, and record payments": no page for projects or payments exists today, and it speaks of "their" to the person herself · names only what works today, and says "you" · rough
- Role page, "Set back as it came" · pressed it on a role with own ticks · all ticks are gone at once, without a question and without Undo ("The role is as it came") · Undo, as for a changed role · rough
- `/me/sign-in`, Change, Phone (USA) · typed a number that is too short ("+1 (12"), saved · one line under the form: "Something here cannot be read. Check what you typed and try again."; the field is not marked · say it at the phone field, as the company details do · rough
- The same with a good number · "You sign in with the new address now", though a phone number was added and the email stays · say what changed · rough
- SETTINGS-4-001 · typed +49 30 23125014 as the company's phone · shown as "+49 302 312 5014", on the paper too · groups of the country (+49 30 23125014), or no groups · rough
- `/settings/team/not-an-id` (a broken address) · "The list did not come. The fault is ours, not your internet", with a "Try again" that never helps · "This person is not in the company", as with an unknown id · rough
- TODO-4-032 · India, quick line "Order 10/12 mm cable" · becomes the day 10 Dec without a question, while "Pay 1/2 of the bill" asks "“1/2” may be a day. If it is, press it." · ask here too · rough
- SETTINGS-4-016 · New role "Inhaber" in an Indian company · saved; only the exact ready word ("Inhaber/in") is refused, so a German colleague sees two owners · count the halves of such a word too · rough
- PLATFORM-4-007 · searched "create", "hindi", "English", "terms", "delete account", "erase company" · nothing found, though New, the language, the terms of the papers and the own deletion are there ("delete company", "language", "add" work) · give them as other words · rough
- Kenya, `/settings/company` · tax name "VAT" with an empty rate · accepted without a word, though the hint says to leave both empty · say that the rate is missing · rough
- Log of a person · somebody at the door asked for a new password for Priya · the history says "Asked for a new password, By itself" · nobody did it "by itself": "at the sign-in page" · rough
- Log · lines "Joined the company" · the column "Who" names no role · the role of the person, as on every other line · rough

## Words of a line to change, our way is better

- PLATFORM-4-011 · "with a way into the log" · the record shows its own history under "What happened": say "with what happened on the record itself; the same lines stand in the log"
- PLATFORM-4-012 · "per column: contains, is exactly, starts with, empty, not empty, number range" · the lists have one search, filters to pick from and days; say that, and add the number range with the first list that has numbers
- SETTINGS-4-013 · "place by IP region" · works only where the edge names the region (`EDGE_COUNTRY_HEADER`, `EDGE_REGION_HEADER`), without them the address alone: add "where the host gives it"
- PLATFORM-4-021 · five steps with Ask AI · today five without it, four on the phone; say "Ask AI when it is there"

## Left open only because a half comes with a later part (what is there works)

- PLATFORM-4-002 trial of the plan · 4-006 lead, quote, job and the other new records, customer filled in · 4-007 customers, projects, question to the assistant · 4-019 tariffs, price list, trial days, quick quote · 4-020 sample projects, nothing there yet · 4-021 Ask AI · 4-047 language of the customer · 4-048 design, quote and survey screens · 4-052 reports
- SETTINGS-4-002 proposal and customer pages in the preview · 4-012 leads, jobs, automations · 4-014 and 4-019 limits and rights by plan (7A) · 4-015 partner portal
- APPROVAL-4-016, 4-017, 4-019 leads, approvals, amounts, the assistant, customers by link
- TODO-4-001, 4-012, 4-013, 4-014 leads and projects
