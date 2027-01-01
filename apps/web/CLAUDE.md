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
- Its line in `menuGroups` or `menuFoot` (`features/shell/menu/entries.ts`), on the day the page works. Search finds it from there.
- What can be made from anywhere: a line in `makeEntries`. A record with a page: a line in `recordPlaces` (`menu/records.ts`), and search and notices open it.
- In `features/shared`: a list, `useRecords` with `RecordList` (search, filters and order stand in the address). A form that saves, `useDraft` with `SaveFailure` (somebody else changed it). Files, `FileSend`. What happened to a record, `RecordHistory`.
- Anything typed and not sent asks before it is lost: `useHold`. Move with `AppLink` or `useGo`, never with the router, or nobody is asked.

## Traps

- The browser asks `/api/*` here, and `next.config.ts` sends it on. Next adds no address of the caller and passes on the one it was given, a forged one too. So a live web app stands behind a proxy that writes `X-Forwarded-For` itself, and the api's `TRUSTED_PROXY_HOPS` is 1, or all people share one limit of tries.
- Look, language and the folded menu are in cookies, so the first page is drawn right by the server. Write one only through `lib/keep.ts`.
- After a build of `i18n` start `next dev` again: it keeps the old words on the server and reports a hydration error that is not there.
- `features/shell/providers` and `features/shell/broken` are apart from the frame, so the door does not load the frame.
- A part with a side effect at import needs its file in `sideEffects` of its `package.json`, or a build leaves it out.
