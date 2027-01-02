# @raylinea/web — the app a company works in

Next.js App Router on port 3002. The door (`app/(door)`), the frame with every page in it (`app/(app)`).

**Load the `frontend-design` skill before any edit of a screen or a word** (root `CLAUDE.md`, "The design").

## Where files go

- `app/`: addresses only. A `page.tsx` takes the address apart and draws one part of a feature.
- `features/<name>/`: the screens of one job. Another feature or a page reaches it only through its `index.ts`.
- `features/shared/`: what two features need. It knows no feature. `features/shell/`: the frame, its menu, search and bell.
- `lib/`: what the server reads before the first page: the environment, the cookies, the build.
- No `fetch`, no query and no rule of the business here: a hook of `@raylinea/data` has it.

## A new page

- A route under `app/(app)/`, its screen in a feature, and `<Page>` round it (`features/shell`): title, way back, acts.
- Its words: `words.ts` in the feature, `export const { useT, useReader, useRich } = areaWords('<area>');`, and every part takes its hooks from there. `useT` of `@raylinea/i18n/react` knows only the common words (`packages/i18n/CLAUDE.md`).
- Its line in `menuGroups` or `menuFoot` (`features/shell/menu/entries.ts`), on the day the page works. Search finds it from there, also by the other names in `finds`.
- What can be made from anywhere: a line in `makeEntries`. A record with a page: a line in `recordPlaces` (`features/shared/records/places.ts`), and search and notices open it.
- A page of the settings: a line in `settingsPlaces` (`features/shared/settings-places.ts`), and what it draws in `features/settings/parts.ts`. It is in the menu, in the search and behind any one of its `rights` at once.
- On the first page: a step of the first days in `stepFaces`, what a line of the day says and does in `useDayLines`, something beside the day in `homeTiles` (`features/home`), with the `page` that it needs. A tile draws nothing while it has nothing to say.
- In `features/shared`: a list, `useRecords` with `RecordList` (search, filters, conditions for each column and order stand in the address). A form with a button, `useDraft` with `SaveFailure` (somebody else changed it). A form that saves as one types, `useDraft` with `useAutosave` and `SavedLine` (`features/settings`). Files, `FileSend`. What happened to a record, `RecordHistory`. A stored file opens at `/files/<id>`, which asks for a fresh link each time: never keep the link of the store.
- `useDraft` holds only what was typed, each field with the value that it started from. A save sends only the fields that were turned. An address and the like go in `inParts`. `keepAs` keeps the text on the device for when the session ends: name each password in `secret`.
- When somebody else changed the same field meanwhile, nothing goes out by itself, also after a reload or a day later: the person sees both values and chooses. A list of ticks goes as "these on, these off", never whole.
- A question that the page raises: a line in `helpQuestions` (`features/shared/help-questions.ts`), with the right it needs. It is on `/help` ("?" and the account menu) and in the search at once.
- Anything typed and not sent asks before it is lost: `useHold` (`isKept` when it stays on the device). Move with `AppLink` or `useGo`, never with the router, or nobody is asked. An act in `leave` that can fail answers whether it worked, or the text is given up for nothing.
- A country, or a currency beside one: `CountryChoice` and `useCountryName` (`features/shared/country`). `useCompanyPack` has the company's own choices in it already; a part that writes as another market does stands in `MarketSample`.
- A day, an hour or "today" on a screen: `useMoment`, in the company's zone. Steps of the first days end in `StepFoot`.
- What opens over any page (the quick to-do, an invite, the company's address, a letter to us) is a name in `OVER_PAGES` (`features/shared/frame-context.ts`), opened with `useOverPage(name)` and drawn in `app/(app)/layout.tsx`. One is open at a time. Nothing floats over a page. A message keeps off the foot of a page or panel that carries `data-foot`, and says nothing that the page shows already.
- An act whose failure has no place on the page: `useSayFailure`. A `void call.run()` alone says nothing.
- One browser has one session: another window can change the company, the person or end it. `Elsewhere` (`features/shell/frame`) says so and follows, and waits while something typed is held. So a part that lets somebody type must hold it.
- A form is `method="post"`: pressed before the page is alive, it goes out by itself, and its fields would stand in the address.
- An address that somebody else can write goes through `ownAddress`. The secret of a link stands behind the `#` (`useHash` in `features/door`), never in a path or a query.

## The customer page

`features/customer` is the page that later parts hang into. What `domain` names (`packages/domain/CLAUDE.md`) gets its look here:

- A next step: its sentence and its reason in `useNextWords` (`features/shared/deal`), its one button in `stepActs` (`customer/next/step-acts.ts`). The sentence stays under 90 letters in every language.
- What stands under a part of the line: its sentence in `useWayFacts` (`features/shared/deal`).
- A tab (a quote, a project, the money): a line in `Parts` (`CustomerPage.tsx`), its code `dynamic`. What opens beside the page: a name in `CUSTOMER_PANELS` and the panel in `CustomerPanels`; one that the list of leads opens too, in `LeadPanels`.
- An entry of the timeline: its words in `useTimelineEntry`.
- `useCustomerPage()` has the customer, the sale in view, the open panel and the one fact that is being changed in place.
- The same way and the same step stand on a card of the board and on the first page. Never work one out on a screen.
- To-dos about a record are linked by themselves when they are written on its page (`recordAt`), and stand on the customer's page (`CustomerTasks`). The title of a next call or a visit is empty: `useNamedTask` says it.

## The first opening

The server draws every page with its words in it, and a page carries only its own code. A new page has both when it keeps to this:

- Read through the hooks of `@raylinea/data`. On the server they wait for the answer with the person's own cookie, and the page brings the answers along. Nothing is set up for a page, and no answer is kept on the server.
- So every part is also drawn on the server: no `window`, `document`, clock or chance while it draws. What only the browser knows comes through `useSyncExternalStore` with a value for the server (`useMedia`, `useWindowStep`), or in an effect. A day or an hour is the company's, through `useMoment` and `useFormat`.
- A page with parts of its own (the settings, one's profile) names each with `dynamic(() => nextTurn(import('./part')…))`, written out, inside one `<Suspense>`.
- The words of an area come with the page that says them (`CarriedWords`), and those of a panel with its code. Ask for a pack of another area only in the part that says it.
- A panel, a dialog, a palette: `later(() => import('./Panel')…)`. It comes in a quiet moment, or when it is opened before that. So does a second look of a page that few choose (the board of the to-dos).
- What the layout of `app/(app)` names is on every page: it takes only small `index.ts` files, whose panels are `later`.
- `motion/react` is a small stand-in here (`SMALL_MOTION` in `next.config.ts`): parts are drawn at once, and what moves them comes after the page (`packages/ui/src/motion`).
- `lib/first-files.ts` puts what every page needs into two files. On a slow line thirty small files wait for each other, and their number counts as much as their weight.
- A page of the door imports from the `index.ts` of its own folder in `features/door`, and from nothing that holds the frame.
- What comes in with a fade does not on the first draw (`<AnimatePresence initial={false}>`), or the server's words stay unseen until the script runs.
- To weigh it: `next build` in a copy of the repository, never beside a running `next dev`. "First Load JS" leaves out the code of the layouts. Measured with them, gzip, before the page answers: a door page 256 KB (with the country field 350), a page of the app 250 to 310 KB. A page that goes over 330 KB has something in it that can come later.

## Traps

- An old `.next/cache` keeps how a package was found before: delete `.next` after a change of a package's `exports`, before you weigh anything.
- Next's own copy of React has no `useEffectEvent`: keep the newest function in a ref.

- The browser asks `/api/*` here, and `next.config.ts` sends it on. Next adds no address of the caller and passes on the one it was given, a forged one too. So a live web app stands behind a proxy that writes `X-Forwarded-For` itself, and the api's `TRUSTED_PROXY_HOPS` is 1, or all people share one limit of tries.
- Look, language and the folded menu are in cookies, so the first page is drawn right by the server. Write one only through `lib/keep.ts`.
- After a build of `i18n` start `next dev` again: it keeps the old words on the server and reports a hydration error that is not there.
- `features/shell/providers` and `features/shell/broken` are apart from the frame, so the door does not load the frame.
- A part with a side effect at import needs its file in `sideEffects` of its `package.json`, or a build leaves it out.
