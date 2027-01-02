# Found in part 1: platform and to-dos (check 1a, 2 January 2027)

Companies: Suryapath Energy 1a (India, 6 people, English, Hindi, Marathi), Nordlicht Solartechnik 1a (Germany, German, 210 to-dos), Front Range Solar 1a (USA).
One line each: id or page · what I did · what I saw · what it should be · how bad. "Code" means read, not seen.

## Stops work

- PLATFORM-4-008 · bell, tab "New", in all three companies, desk and phone, with and without notices · the whole page is gone: "This page broke" · the unread notices (code: `packages/data/src/react/event.ts`, the count and the list share the cache key `['notice','unread']`) · stops work
- PLATFORM-4-083, PLATFORM-4-004 · a person who is in two companies forgot the password, no mail service · both companies get the notice, but "Make a link" and "Set a password" are refused: "This person also works in another company, so only they can change this" · one way in that is safe; now nobody can help and the person stays locked out · stops work

## Wrong

- PLATFORM-4-083 · the only owner of a company asked for a new password, no help address is set · "Your team knows now. Ask one of them for the link"; nobody was told · say that nobody else can help here, and what to do · wrong
- TODO-4-031, PLATFORM-4-016 · chose a good photo together with a text file, a 16 MB file and a false PNG · the good one is added, the area closes, the three others are gone without a word · each refused file keeps its reason on the screen, as it does when sent alone · wrong
- TODO-4-030 · "I cannot do this" with a reason · the history says only "To-do given back, Person: Priya became Kavita"; the reason is in the notice alone · the reason stands in the history (code: `RecordHistory.tsx` shows the text only for `task.commented`) · wrong
- PLATFORM-4-017 · "New link" for an invite, and a second password link for the same person · a new link comes at once, no word that the first one is dead; the first one then says "This invite has run out" · says first that the old link stops working · wrong
- PLATFORM-4-007 · searched logo, GST, log, numbers, roles, password · "Nothing found"; only own profile pages, Team and Dark look are found · the parts of the company settings are found too (code: `settingsParts` is not read by the search). Passing a question to Ask AI is not there either · wrong
- TODO-4-032 · typed "Call Joe 03/04 about the permit" (USA), the same in India and "Maier 03/04 anrufen" in Germany · "03/04 is not a day that I know"; "Call 03/04" and "on 03/04" are read · also read in the middle of the line, as the line says · wrong
- TODO-4-010 · quick line "Visit today at 1am" after 1am · saved without a hint · says before saving that the time is over, as the full form does · wrong
- TODO-4-014 · looked for the to-do button on home, to-dos, team, log, settings, profile · it stands on none of them, only on "There is no page at …"; the setting says "To-do button on every page" · on each office page, or other words (T and New do open the panel everywhere) · wrong
- TODO-4-011 · a to-do given by the owner came due, an admin sees the team · only the giver and the assignee get a notice; the switch is called "A to-do I gave is due" · the line says: for those who see the team · wrong
- TODO-4-009 · made a to-do for another person as sales · it works; by code designer and accounts may too · line and `shared.md` say owner, admin and project manager. Also not there: a limit to named roles, and a link from the page to the roles · wrong
- TODO-4-005 · looked for dragging and day columns · none; moving works by menu, keys and the day field · the line says drag a card to another day · wrong
- PLATFORM-4-051 · deleted an own account, and a company · nothing says what the law keeps, no download is offered first, and the company dialog says "every record goes"; deleting an own account writes no row in the log · the line asks for all three · wrong

## Rough

- PLATFORM-4-013 · the list of to-dos failed to load (503) · six times "The list did not come", and "Try again" must be pressed six times · one press for the page. A chip has no own cross: it goes away only by "Everybody" in its list or "Clear filters" · rough
- PLATFORM-4-011 · changed the role of a person · changed at once, without a question and without Undo · Undo, as for to-dos · rough
- PLATFORM-4-001 · signed in as a person of two companies · the last company opens, the choice "Where do you work today?" is never shown at sign-in; switching in the frame works · the line says the person picks · rough
- PLATFORM-4-021 · tour as owner, sales, technician · six steps, not five, and none for Ask AI; sales and technician hear of settings and inviting, which they do not have · words that fit the role · rough
- PLATFORM-4-052 · side menu always dark · kept with the person for every device; only the colour is per browser · the line says per device · rough
- PLATFORM-4-008 · list of notices · no split between notices to me and general ones · as the line says · rough
- TODO-4-006 · groups of the page · no group "coming up"; Done shows 25 first, the line says 20 · line or page · rough
- TODO-4-010 · full form with a time that is over · says "This time is over already", not that no reminder comes · say it · rough
- TODO-4-032 · "25/12/26" is called "not a day" though it is a past one; "Visit 15th January roof" is not read and gives no hint; a Hindi or Marathi time word typed by a person with English sets the day and drops the time in silence · say what was not read · rough
- PLATFORM-4-080 · two texts in one field, and a save after the session ended · the toast covers "Save mine" and the failure line; after signing in again the panel still says "You were signed out" until the next save · rough
- PLATFORM-4-015 · opened a file link after 17 minutes · a bare XML page, "Request has expired" · plain words · rough
- TODO-4-031 · removed a file from a to-do · gone at once, no question, no Undo · rough
- TODO-4-007 · technician without the right to give · still has the view "Given to others", always empty · rough
- PLATFORM-4-038 · notices of a project manager · switches for things that never reach this role (new password, licence, download) · only what can come · rough

## Left open, no fault seen

- PLATFORM-4-002 (trial of the plan), PLATFORM-4-019 (tariffs, price list, trial days, quick quote), PLATFORM-4-006 (customer filled in), PLATFORM-4-048 (only the example line has lengths), PLATFORM-4-052 (reports), TODO-4-001 (lead or project, project tasks): a part of the line comes later, but `STATUS.md` does not name them. What is there works.
- PLATFORM-4-003: link once, the newer link ends the older, others signed out: seen. Not seen: the end after one hour, the 7 days of an invite, the mail.
- PLATFORM-4-038: bell and browser seen (browser with a stand-in for the system notice). Mail says "Not connected".
- L-SELL-154: session and membership end after 30 days; only the date, "Keep" and the banner were seen.
- TODO-4-010: the reminder at 9:00 for a to-do without a time was not waited for.
