# @raylinea/ui — the parts every screen is made of

**Load the `frontend-design` skill before any edit here** (root `CLAUDE.md`, "The design").

## Where files go

- `src/shadcn/`: shadcn's parts on Base UI, moved by Animate UI, and `cn`.
- `src/components/<Name>/`: our part on top of it. This is what the apps use, through its `index.ts`.
- `<Name>.types.ts`: the one prop contract. `<Name>.tsx`: the part. `<Name>.logic.ts`: what is not markup.
- `src/index.ts`: what the apps import. `src/index-menu-beside.ts` is a second door, for the one part that an app brings by itself.
- `src/motion/`: what stands in for `motion/react` until its code is there (`small.ts`; `MotionLater` brings it). The web app gives the alias, and a new name from `motion/react` is added there too.
- `src/primitives/`: the atoms. `src/tailwind.css`: the class names. `src/utils/`: helpers with no markup.

## The parts that exist

- The frame round a page: `AppFrame`, which is given the menu beside it (`@raylinea/ui/menu-beside`), as a phone never draws that one; and `AppFrameWait` until the person is known. The top of a page: `PageHead`. The parts of a settings page: `PartsPage` (its menu in groups, and room for one thing `beside` the form), its lines `SettingRow`, its foot `SaveBar`, or `SavedFoot` when it saves by itself. The same names as a page, for a phone: `PartsList`. A page with something beside it, under one `head`: `PageColumns`.
- Before the app: `DoorFrame` with the house (`DoorScene`), `PasswordField`. In place of a whole page: `StatePage`. What to do next: `NextStep`, `FirstPage`. Steps that tick themselves: `StepsLine`. A walk over the real screen: `Tour`. Notices: `NoticeBell`, `NoticeList`. Keys: `ShortcutList`. A link or a small act in a line of text: `TextLink`, `TextAct`. The way from lead to power on: `WayLine`, `WayMark`. The same line at rest: `RestLine`, on a free day and in `FirstPage`, and nowhere for decoration.
- The page of one record, with its line, its one next step and its parts: `RecordPage`. Facts that are changed where they stand: `FactList`. Pins on a map: `SignalMap` for many, `PinMap` to set one. `SignalMap` says `onAway` when its pictures cannot load, and the caller shows a list in its place. Months side by side: `MonthBars`. Conditions of a column or a rule: `Conditions`. Rows in an order that one drags or moves by keys: `OrderList`.
- Search over everything: `SearchPalette`. Round the app, inside a `Suspense`: `LanguageProvider`, or `useT` and `useFormat` throw.
- A list of records: `DataTable`; a column that a narrower window has no room for `folds` under the name. The same list by stage: `Board` (`fits` for a few columns that share its width). One row with a mark: `ListRow`. Work to tick off, each with its one act: `WorkList`. People with one fact each: `PeopleList`. Lines under the name of their day, in columns from `xl:`: `DayList`, with `PagerFoot`. Old beside new: `CompareTable`. Ticks in rows and columns: `TickTable`. A face: `Avatar`.
- To choose: a few, all in view: `RadioGroup` for one, `CheckboxGroup` for many. One of a short list: `Select`. Found by typing, in a long list or at the server: `Combobox`, `MultiCombobox`, and `ChipMenu` in a line of chips.
- When: `DatePicker` (`far` for a day years from now), `DateRangePicker`, `TimeField`. A colour: `ColourChoice` for one of ours, `ColourField` for any. Files: `Dropzone` to send, `FileList` with `FileRow` for what is stored. The head of a company's papers: `Letterhead`. A name under a paper: `SignaturePad`; a paper prints it with `strokePath`.
- What a list is asked, over it: `FilterBar`, with `other` for a field of its own (`DateRangePicker` with `inBar`). Its foot, with the pages (`sizes` where the reader chooses how many): `Pagination`, which `DataTable` has.
- What was just done: `useToast` (one `ToastHost` round the app; it goes beside an open `SidePanel`, never over it). What stands until it is settled: `Banner`. How far a thing has come: `Progress`. A part that comes into the page and leaves it: `Unfold`.
- The parts of one thing, one in view: `Tabs`; two looks of one list: `SegmentedControl`. Rows that open in place: `Accordion`. A way walked in order: `Stepper`.
- What happened, newest first: `Timeline`. Photos: `PhotoGallery`, and `PhotoRow` for a few in a line; both open the same full window.
- Waiting, empty or failed: `ReadFrame`. A waiting box: the class `rl-skeleton`. An empty place: `EmptyScene`. The next part of a long list: `MoreButton`.
- To read or choose: `Dialog`. Before something is lost: `ConfirmDialog`. A form beside the page: `SidePanel`; a name that is changed where it stands is its `head`, a `TitleField`. Over the whole window: `DialogScreen` (`shadcn/dialog.tsx`). Behind an "i": `Explainer`.
- Over time: `ColumnChart`. Side by side: `RankedBars`. One figure: `FigureTile`.
- Our logo: `Wordmark`. A company's: `TenantMark`, with `isSquare` where a wide one would be cut. Why a control is off, or its name: `Tip`, which `Button`, `IconButton` and an icon-only `SegmentedControl` already have.
- The fill that slides along a list: `Glide`. A scrolling box whose children move: `SlideBox`. A list or bubble over the page: `shadcn/float.ts`.

## Rules

- Sizes and corners come from the theme: control `control-h-*` and `r-control`, a side menu's line `r-md`, card or menu `r-card`, sheet or dialog `r-panel`, a badge is a pill. A press is at least `touch-min`, which grows under a finger.
- Lint stops a value typed by hand, in a part and on a screen: a colour, a size, a corner, a weight, a time, a layer (`z-50`), or one inside a class (`p-[13px]`). If a name is missing, add it to the theme.
- A page is never wider than `max-w-page-wide`, a form than `max-w-form`. Over the page: `max-w-dialog`, `max-w-panel`. A layer is `z-bar`, `z-over`, `z-float`, `z-toast`. The window's steps are `md:`, `lg:` and `xl:` (any other, as `sm:`, does nothing and says nothing), and `useWindowStep` in code.
- Write `start` and `end`, never `left` and `right` (`ms-`, `text-start`), so a language read from the right works. An icon that points along the line joins `GLYPH_TURNS`. Code that counts from a side or hears a side arrow asks `primitives/along-line.ts`. A phone, a code or keys take `dir="ltr"`.
- A field's box is `FieldBox`. Every other control takes its fill from `Ground` (`--rl-control-fill`): the card colour, so a hairline must draw its edge (`ring-edge`).
- An icon is a name in `SHELL_GLYPHS`, drawn by `ShellGlyph`. Its move is in `GLYPH_MOVES`.
- No router: a part takes its items and `onNavigate` from the app.
- Arrow keys in a group: `rovingTargetOf` (`primitives/press-keys.ts`).
- A tone is the class `rl-tone` with `data-tone`, and a message's own icon is `TONE_GLYPH`. A category colour is `rl-hue` with `data-hue`.
- No English here. A word that a part always says: `useT()`, its text in `packages/i18n/words/en.json`. A word about the caller's own thing: a `TranslatedText` prop. A fact is a `string` with a `biome-ignore` that says so.
- Figures have one width only in a table, a `figure` and a `hero`. In running text the theme leaves them alone: a hyphen would be as wide as a digit.
- A number, money or a date: `useFormat()`. In a word, a count goes in as a number and a date as text.
- A part that closes or removes itself says where the focus goes: `focusAfter` with `useFocusAfter`. A row that its own menu deletes: `useFocusWhenLeaving`.

## What comes after the page

Base UI's floating parts are heavy, and nobody needs them in the first second. So a part that opens something is two files (`Menu.tsx`, `OpenedMenu.tsx`), joined by `primitives/late.tsx`:

- `late(load, Before)`: `Before` is the closed part, drawn by the server, with the same look and the same size. The whole one takes its place in a quiet moment, never while the keyboard is on it. A press before that is kept, and opens it (`startsOpen`).
- `lateOver(load)`: a layer that is not on the page until `open` (`Dialog`, `SidePanel`, `ConfirmDialog`).
- The caller sees none of it, and no screen wraps a part of this package once more.
- `whenQuiet` and `whenSpare` (not on a thin line) fetch something else of that kind.
- A drawing that needs its own width keeps its height before it knows it, or the page jumps.

## Traps

- `cn` knows the class names from `tailwind.css`: the build writes them to `src/made/` (git-ignored). After a new name there, build this package again. Only a new layer also joins `cn.config.mjs`, or the next class drops it with no error.
- A new surface or a new tile joins the list in `Ground.css`, or a tint on it takes the page's colour.
- Before you rename an `rl-` class, search the apps' CSS: nothing fails when one breaks.
- A Lucide upgrade can change the lines of an icon, and `GLYPH_MOVES` then moves the wrong one. Look at each changed icon.
- `Press` writes the button's `transform`. Place a button by `translate` and `rotate`, or on a holder.
- Animate UI's own button rests at `scale(1)`, which breaks fixed children. Use `Press`.
- A float is drawn on the page's root: style it by its own classes, and let an "outside" check pass `.rl-float`.
- The line under a tab is a copy of the tab with `data-active` and no `aria-selected`: write the chosen look with `data-active:`.
- Inside a native `<dialog>` a float opens behind it: wrap the controls in `FloatHost` with the dialog's ref.
- `Button`'s `ref` is only a focus handle. Open a menu from it through `opener`.
- A plain CSS rule beats the Tailwind classes, hover and off looks too. End it with `:not(:disabled, [aria-disabled="true"])`.
- A field that reports on blur loses its edit when the same press closes the form. Commit as typed (`NumberField` `commits="as-typed"`, `Input` `onChange`).
- A step that unmounts its field loses the edit too: hold it with `useCommitOnUnmount`.
- Size a part from its own room (`@container`, `cqw`), never from the window: a side panel takes part of the page.
- Open and close a layer through `useOverlay`, or Back closes the one under it. A layer with a field that takes the keyboard also needs `finalFocus={useOpener(open)}`, or the focus returns to an older place.
- A focus handle returns nothing, or React takes its answer for a cleanup and crashes.
- A `transform`, `filter` or `backdrop-filter` on a host moves every `position: fixed` part in it. Put the blur on `::before` and animate by opacity.
