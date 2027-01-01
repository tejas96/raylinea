# @raylinea/ui — the parts every screen is made of

## Where files go

- `src/shadcn/`: shadcn's parts on Base UI, moved by Animate UI, and `cn`. Nothing outside this package imports it.
- `src/components/<Name>/`: our part on top of it. This is what the apps use, through its `index.ts`.
- `<Name>.types.ts`: the one prop contract (Law 7). `<Name>.tsx`: the part. `<Name>.logic.ts`: what is not markup.
- `<Name>.css`: only for a part not yet built on `src/shadcn`. It goes when the part moves.
- `src/primitives/`: the atoms. `src/tailwind.css`: the class names. `src/utils/`: helpers with no markup.
- Make no other kind of folder.

## Which part to use (one part per job, never a copy)

- The frame round a page: `AppFrame`. Search over everything: `SearchPalette`. A page draws no menu, bar or search of its own.
- A list of records: `DataTable`. The same list by stage: `Board`. One row with a mark: `ListRow`. A face: `Avatar`.
- Waiting, empty or failed: `ReadFrame`. A waiting box: the class `hg-skeleton`. An empty place: `EmptyScene`.
- To read or choose: `Dialog`. Before something is lost: `ConfirmDialog`. A form beside the page: `SidePanel`. Behind an "i": `Explainer`.
- Over time: `ColumnChart`. Side by side: `RankedBars`. One figure: `FigureTile`. A share: `ProgressRing`, in a row `SegmentBar`. Bars only, in one ink, from zero.
- A page's large title: `LargeTitle`. A big moment: `LottieMoment`. Why a control is off, or its name: `Tip`, which `Button`, `IconButton` and an icon-only `SegmentedControl` already have.
- The fill that slides along a list: `Glide`. A scrolling box whose children move: `SlideBox`. A list or bubble over the page: `shadcn/float.ts`.

## Rules

- A class is a name from `src/tailwind.css`, never a raw value. A `calc` of tokens is fine. A new text size or spacing name also joins `shadcn/cn.ts`.
- Sizes and corners come from the theme: control `control-h-*` and `r-control`, row in a menu `r-md`, card or menu `r-card`, sheet or dialog `r-panel`, badge `r-sm`.
- Round (`r-pill`) is only for a chip that is not a `pick`, a count, a face, a dot, a line's end and a thumb.
- A press is at least `touch-min`, which grows under a finger.
- A text size is a screen role from `TYPE_ROLES`.
- Every field draws its box with `FieldBox`. Every other control takes its fill from `Ground` (`--hg-control-fill`).
- A new surface that holds controls joins the list in `Ground.css`, or its controls are white on white.
- A tile is drawn only by `Ground`. Its class joins the list in `Ground.css`, and it does not lift under the pointer.
- A tone is the class `hg-tone` with `data-tone`. A category colour is `hg-hue` with `data-hue`. Never mix one by hand.
- A button sinks only through `Press` (`shadcn/press.tsx`).
- No product logic, no money maths, no router. A part takes its items and `onNavigate` from the app.
- No English here: a word is a `TranslatedText` prop, or a `<Name>Words` prop built in `packages/i18n`. A fact is a `string` with a `biome-ignore` that says so.
- An icon is drawn only by name with `ShellGlyph`. `SHELL_GLYPHS` holds the names: use one before you add one.
- A new icon gets its move in `GLYPH_MOVES`: what the real thing does, from rest to rest. The button that holds it adds nothing.
- A part that closes or removes itself says where the focus goes: `focusAfter` with `useFocusAfter`, or `closingPress`.
- A part that is mounted only while open stands under `AnimatePresence`.
- Before you rename an `hg-` class, search the apps' CSS: nothing fails when one breaks.

## Traps

- A Lucide upgrade can change the lines of an icon, and `GLYPH_MOVES` then moves the wrong one. Look at each changed icon.
- `Press` writes the button's `transform`. Place a button by `translate` and `rotate`, or on a holder.
- Animate UI's own button rests at `scale(1)`, which breaks fixed children. Use `Press`.
- A float is drawn on the page's root: style it by its own classes, and let an "outside" check pass `.hg-float`.
- Inside a native `<dialog>` a float opens behind it: wrap the controls in `FloatHost` with the dialog's ref.
- `Button`'s `ref` is only a focus handle. Open a menu from it through `opener`.
- A plain CSS rule beats the Tailwind classes, hover and off looks too. End it with `:not(:disabled, [aria-disabled="true"])`.
- The word checks do not read a `.ts` helper: build a counter or a plural in `packages/i18n`.
- A field that reports on blur loses its edit when the same press closes the form. Commit as typed (`NumberField` `commits="as-typed"`, `Input` `onChange`).
- A step that unmounts its field loses the edit too: hold it with `useCommitOnUnmount`.
- Size a part from its own room (`@container`, `cqw`), never from the window: a side panel takes part of the page.
- Open and close a layer through `useOverlay`, or Back closes the one under it.
- A focus handle returns nothing, or React takes its answer for a cleanup and crashes.
- A `transform`, `filter` or `backdrop-filter` on a host moves every `position: fixed` part in it. Put the blur on `::before` and animate by opacity.
- Arrow keys in a group go through `rovingTargetOf` (`primitives/press-keys.ts`), never a copy.
