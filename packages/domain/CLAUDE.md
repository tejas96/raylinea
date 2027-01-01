# @raylinea/domain — pure isomorphic domain logic, the bottom layer

## What lives here / what must never live here

- `src/authz/` is the whole permission model (presets, capability matrix, OR across held roles,
  widest-wins visibility per domain). It takes ROLES in and never reads a session, tenant or
  request.
- Rules, catalogs and market config arrive as INJECTED parameters. A module-level global is the
  specific anti-pattern this package exists to prevent.
- **Two entries: the index every device bundles, and `./server` (`src/server.ts`) for `apps/api`,
  `packages/server` and `packages/studio-server` alone** (no device computes a money figure). A function that works
  out a NEW money figure goes on `./server` only, even one that returns just a verdict about it
  (`clearsCogsFloor`), and so does a business-identifier formatter when one is written. Its TYPES
  stay on the index, because a screen renders what the server sent. Minting the brand, reading a
  figure out of a pack and labelling a figure one is handed compute nothing and stay on the index.
- **A third entry, `./studio-kernel` (`src/studio-kernel.ts`), holds the design studio's roof
  geometry, its site maths** (the height map, the fit, the skyline, the sunlight), **the panel fill
  and what a hand does to a row, the steel maker, the wiring maker with its cables, the count of the BOM,
  what a person changes of it, each line as the thing that is bought, what a proposal takes of the
  design (`proposedOf`), the maker of its drawings (`drawingPagesOf`, `drawingsFramed`), what of them is not as it was in
  the version that the crew built from (`drawnSetOf`), the pictures of the 3D that
  they need (`viewsAskedOf`), their CAD file (`drawingsDxf`), the design as files for other programs (`programAskOf`, then `programModelOf`,
  `programGroupsOf` and `programDae` or `programGlb`; `programStd`; `programPvsyst`, whose missing datasheet numbers are `program-numbers.ts` on the index), the design basis report (`basisOf`), the papers
  for after the build (`handoverOf`) and the steps a server works out for them (`stepsWorkedOf`)**, and the one shape library it hides (`polygon-clipping`). Nothing
  the index exports reaches it, and the phone app never imports it (dependency-cruiser `roof-kernel-has-its-own-entry`).

## Local conventions

- Reducers are `(state, event) => state` — total and synchronous; the reducer owns the decision,
  `packages/data`'s hook its timers and I/O.
- Capability rows live in `authz/<area>.ts`, one file per product area named for what it holds
  (`survey.ts`, never `m04.ts`), joined in `capabilities.ts` and `visibility.ts`. Write every
  cell; never add a default.
- Keep `format/pack.ts` flat: the design system's `MarketProvider` reads its fields as they stand.
- **A market fact is a key on `MarketPack` (`market/pack.ts`), never a constant.** A new key adds
  its folder beside `format/`, its property on `MarketPack` and India's values on `IN_PACK`, and
  imports `MarketCode` from `market/code` by path, never the market index.
- **A fact that belongs to a key that exists goes INSIDE that key** — its `pack.ts`, its
  `pack-schema.ts` and India's values — never a ninth key (`PACK_KEYS` is closed). Its schema gives
  it a `.default()` for a row stored before it existed, and a reader says what that absence means;
  a required field with no default refuses every stored pack until the next publish.
- `commerce/` holds packaging every market prices against — never a market fact — so it is not a
  `MarketPack` key. A capacity change reaches a company at once only when it takes nothing away;
  otherwise it waits for the company's next paid period.
- This package has no clock, so a billing fact is authored in its own unit, never as an instant:
  the trial is in DAYS, and the soft-block matrix is keyed by PHASE. Turning one into a moment
  needs the tenant's clock.
- `WorstCaseCogs` sits on each `UnitRate` and `ChannelRate`, never in a separate table, and never
  gains a `verified` field.
- **A ruleset item declares `floor()` or `tenantDefault()`** (`calling/`), so an unclassified one
  is a compile error rather than a silent default-to-editable. A time of day is
  `ClockTime`, minutes past midnight, carrying no zone — every comparison is on the
  TENANT's clock and the caller holding the tenant applies it. `packages/ui`'s `TimeField` keeps
  its own parser: that one reads what a person types, not what the platform authors.
- A pack label is a `PackLabel`: `en` required, other languages optional (an unauthored Hindi
  label falls back to English). Labels live on the pack, not in `packages/i18n`, so
  `UI_LANGUAGES` is authored here. Stage, blocker, checklist and payment-mode keys are open-set
  strings checked against the pack: a reader returns `null` for an unknown key. A tenant's own
  words are one `string` (or one `RichTextValue`), shown as written — never a `PackLabel`.
  The platform's document defaults are catalog copy, passed in as `DocumentDefaults`.
- **An amount is `MinorUnits` and a rate is `BasisPoints`** (`money/`), brands with one constructor
  each, and `money/` is the ONLY slice that rounds — `applyRate` for a fraction of an
  amount, `amountForQuantity` for a quantity at a per-unit price — so BOM, proposal and invoice can
  only agree. `tax/breakdown.ts` is the one tax computation and `subsidy/amount.ts` the one incentive
  computation: a module that needs either calls it and never multiplies a rate itself.
