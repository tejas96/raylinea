# @raylinea/ui — the web component package

## What lives here / what must never live here

- **`src/shadcn/` — the base of every control**: shadcn's part, on Base UI where it has one (the
  calendar is on React DayPicker, the code field on `input-otp`), moved by Animate UI's.
  `src/components/<Name>` puts our contract, words and rules on it and is what the apps use;
  nothing outside this package imports `src/shadcn/`. A style outside reaches a part by its `data-slot`,
  or by the `hg-` class an earlier part keeps: search the studio's CSS before renaming one, as nothing
  fails. A part not yet built on it still has its own
  CSS file, which goes when the part moves. A button sinks under a
  press only through `Press` (`shadcn/press.tsx`), never by a rule of its own.
- **A class is a name from `src/tailwind.css`**, which maps shadcn's names to our tokens and
  switches Tailwind's own colours, text sizes, corners and shadows off; its 4 px spacing steps stay.
  Never a raw value in a class; a `calc` of tokens is fine. A new text size or spacing name also joins
  `shadcn/cn.ts`, or `cn` takes the text size for a colour and keeps two heights at once.
- `src/primitives/` — the atoms every component is built from. **Every field draws its box through
  `FieldBox`** — the card colour inside a strong hairline, the accent edge and glow on focus,
  decided there once; a field that paints its own background, shadow or ring is drift. **Every
  other control takes its fill from `Ground`** — the opposite of what holds it:
  `var(--hg-control-fill)`. On the page (the canvas) a
  control is the card colour; inside a card or tile it is `--fill`. A surface that holds controls
  joins `Ground.css`'s list. **A tile is
  drawn only by `Ground`**: the card colour, a hairline and the faintest shadow. Its class joins the
  tiles' list in `Ground.css`; a tile keeps only its radius, padding and ring states, and nothing on
  it lifts under the pointer. A page's large title is `LargeTitle`; a moment
  that matters is `LottieMoment`; a place with nothing in it is `EmptyScene`'s grey line drawing.
- **One part per job, never a copy.** A list's or a chart's read — waiting, none, failed, and the last value
  kept while the next is out — is `ReadFrame` (a roomy surface's centred form `StateRegion`); a waiting box is the class
  `hg-skeleton` (`primitives/Skeleton`); a tone's tint and
  ink is the class `hg-tone` beside `data-tone` (`primitives/Tone`), never a map of a component's own; an overline is
  `Text variant="overline"`, or the class `hg-overline` on an element that cannot be a Text; a
  control's undrawn words, and why it is off, are a `Tip`, which `Button`, `IconButton` and an icon-only
  `SegmentedControl` carry already; a list or a bubble over the page is a float
  (`shadcn/float.ts`); a share
  of a whole round a centre is `ProgressRing`, in a row `SegmentBar`; a list row with a mark is `ListRow`. A type size is a
  screen role (`TYPE_ROLES`), the nearest one that does the same job.
- **A size and a corner are the theme's** (`LAYOUT`, `RADIUS`): a control's height is `control-h-*` and
  its corner `r-control`, a row inside a control or a menu `r-md`, a card or a menu `r-card`, a sheet
  or a dialog `r-panel`; a badge is `r-sm`. Round (`r-pill`) is only a chip that is not a `pick`, a count, an avatar,
  a dot, a line's end and a thumb. A press takes at least `touch-min`, which grows under a finger
  (`LAYOUT_TOUCH`), so an offset round a press is a `calc` from it, never a number.
- **NEVER product logic, policy or money maths** (that is domain). `utils/format.ts` only binds a pack
  to domain's maths; it implements nothing.
- **Navigation chrome is drawn here; routing is not.** No router import: a component takes its
  items and an onNavigate from the app.
- **What stands round a page is `AppFrame`**: the side menu, the bar with the page's trail, and the
  page. A page draws no menu, bar or search of its own; the one search over everything is
  `SearchPalette`. The fill that slides from line to line of a list is `Glide` (`shadcn/glide.tsx`).
- **Records of one kind are a `DataTable`; by stage, a `Board`.** They are two views of one list, so a
  module gives both the same reads and words. A person's face is `Avatar`. A box that scrolls, and whose
  children slide to new places in it, is `SlideBox` (`primitives/SlideBox.tsx`), or they also slide when
  something above it comes or goes.
- **Figures over time are a `ColumnChart`, things beside each other `RankedBars`, one figure a
  `FigureTile`.** Bars only, on one scale from zero, in one ink with one quiet ink beside it; a colour
  never says what a name does not.
- **What opens over the page, besides a menu or a list, is one of these**: a `Dialog` to read or to
  choose; a `ConfirmDialog` before something is lost; a `SidePanel` for a form beside the page that
  opened it; an `Explainer` behind an information control. Never a per-screen one; only the bigger
  map takes the whole window (`DialogScreen`). A part mounted only while it is open stands under
  `AnimatePresence`, or it leaves with no motion.

## Folder shape — a closed set; never invent a folder

```
src/components/<Name>/
  <Name>.types.ts     THE shared prop contract — the component implements it (Law 7)
  <Name>.tsx          the component
  <Name>.css          web styles, of a part not yet built on src/shadcn
  <Name>.logic.ts     anything that is not markup — kept beside it, or handed to the app
                      through the index
  <Part>.tsx          a sub-part of <Name>, kept beside it
  <Name>.<concern>.ts a pure helper split from .logic.ts (.words.ts, .shapes.ts …)
  <helper>.ts         a pure helper named for what it does (time-parse.ts, commit-draft.ts)
  moments/            LottieMoment's JSON files
  <Name>.parts.types.ts  the inner parts' contracts, only when <Name>.types.ts would pass 300 lines
  use-<thing>.ts      a hook only this component uses
  index.ts            the only thing outside imports
src/shadcn/           the base parts and `cn`
src/tailwind.css      the class names, each a token
src/primitives/       the atoms every component is built from
src/utils/            shared helpers with no markup (format.ts, qr-encode.ts …)
```

## Local conventions

- **An icon is Lucide's, drawn only by name with `ShellGlyph`**: `SHELL_GLYPHS`
  (`AppShell/ShellGlyph.icons.ts`) maps each name to a Lucide icon, one name per meaning, reused
  before a new one joins; the two Lucide lacks (`alert`'s bare mark, `inverter`) are drawn there in
  its style, and so is `check`, whose line must start at the short arm. Size is a `ShellGlyphSize`
  step (12 · 14 · 16 · 18 · 20 · 24 · 32; 18, `nav`, is the side menu row's), the stroke Lucide's 2
  at every size; colour is `tone`, `current` (the holder's) or a chosen `ink`.
- **An icon moves by itself**: once, as the pointer, a finger or the keyboard comes to the button, row
  or tab that holds it, and a tick as it appears (`AppShell/use-glyph-motion.ts`). A holder adds
  nothing; a press laid empty over a row stands for the row. A new icon gets its line in
  `GLYPH_MOVES` (`ShellGlyph.motion.ts`), made of the moves in `ShellGlyph.moves.ts`: what the thing
  drawn does, from rest to rest (a line that is drawn starts unseen). `still` is only for one its
  holder moves already.
- **No English lives here**: every copy prop takes `TranslatedText` with no default,
  and words a component says itself — a counter, an announcement, an error line — arrive as a
  `<Name>Words` prop built in `packages/i18n/src/copy/`. A fact keeps `string` with a
  `biome-ignore` that names it.
- **A control that removes itself takes a required `focusAfter`** (`primitives/FocusAfter/`) and
  wraps its press with `useFocusAfter`; a part its component outlives (a mark, a toast, a clear)
  wraps its closing press with `closingPress`. A component that draws its own retry passes its own
  frame (`tabIndex={-1}`, class `hg-focus-target`), which stays while it reloads.

## Traps

- `GLYPH_MOVES` names a line by its place in Lucide's drawing, so a Lucide upgrade that redraws an icon moves the wrong line, and nothing fails → after an upgrade, look at each icon whose `node` changed.
- `Press` writes the element's own `transform` and leaves `none` there, so a button placed by a `transform` rule jumps at its first press and stays → place it by `translate` and `rotate` (`.hg-roof-at > *`), or on a holder.
- Animate UI's own button rests at `transform: scale(1)`, which makes every button the box its fixed children are placed by → press through `Press`, which rests at none.
- A float is drawn on the page's root, so a rule scoped to a screen never reaches it, and a press or the focus in it is outside the part that opened it → style it by its own classes, and let an "outside" check pass `.hg-float` by (`usePressAway`).
- A native `<dialog>` shown by `showModal()` stands over the page's root, so a float of a control inside it opens unseen behind it → wrap the controls in `FloatHost` with the dialog's own ref (`StudioBomPaper`).
- `Button`'s `ref` is a focus handle, not the element, so a menu or a bubble that opens from it by `ref` stands in the window's corner → hand it the layer's props through `opener`.
- Classes sit in Tailwind's layer, and the CSS files and the studio's CSS sit in none, so a rule there that sets a part's `background` or `color` also beats its hover and off looks → end the rule with `:not(:disabled, [aria-disabled="true"])`, or say the hover again beside it.
- The word guards read types and JSX only, so English a `.ts` helper builds — a counter, a plural, `` `${n} dates` `` — passes them and reaches a Hindi reader → build it in `packages/i18n` and take it as a words function, as the import's `ofRows` does.
- On touch a tap on a button never leaves the focused field first, so a field that commits on blur has not reported its edit when a ✕, *Cancel*, Back or *Save* in the same press reads the draft, and the edit is lost with no ask → a field in a form with a way out commits as typed (`NumberField` `commits="as-typed"`, `Input` `onChange`).
- A web layout sized from the window (`vw`, `@media` widths) assumes it owns the page, but inside the shell a side list or a panel takes part of it, so a two-column component squeezes a column to nothing at mid widths → size it from its own room (`container` + `cqw`, `@container`).
- A page's `data-layout="narrow"` holds every width under its wide breakpoint (a 673 px editor at 1280), not only 375, so a squeeze written for 375 under it — 2 px segment sides — shows on a roomy editor once the part stops stretching → size a tight-room rule from the part's own room (`@container`).
- A category wash with its words (a hue tile, a kind badge, a face) mixed by hand is a pair `ui-colour-pairs` cannot measure and a colour dark mode cannot follow → take the token pair: `hg-hue` with `data-hue` (`Avatar.css`).
- An ask stands beside the panel it covers, not inside it, so Android's Back still reaches the panel under it, which then closes or asks again → open and close a layer through `useOverlay`, where the top one answers.
- A focus handle that returns what it calls (a timer id, `focus()`'s result) becomes an effect's cleanup when a caller writes `useEffect(() => ref.focus())`, and React crashes the page on unmount (the merge's done page) → a focus handle returns nothing.
- `backdrop-filter`, a `transform` or a `filter` on a host — even for the length of an entrance animation — makes it the box every `position: fixed` part inside it is placed by, so the part moves with it (a dialog, a panel and a float do not: they are drawn on the page's root) → put the blur on a `::before` layer, and animate the host by opacity only.
- A hand-written arrow-key walk in a one-tab-stop group (radios, tabs, chips) is too short for jscpd to catch, and five copies had drifted on Home, End and disabled options → walk the keys through `rovingTargetOf` (`primitives/press-keys.ts`); a `Pressable` option joins the group through `focusGroup`.
- A press that unmounts a field's step (a builder's Next, Back or ✕) leaves before the field blurs, so a field that commits on blur drops its edit even outside a form → hold it with `useCommitOnUnmount` (`primitives/use-commit-on-unmount.ts`), as `NumberField` does.
