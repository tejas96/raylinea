# @raylinea/domain — pure isomorphic domain logic, the bottom layer

## What lives here / what must never live here

- `src/authz/` is the whole permission model (presets, capability matrix, OR across held roles). It
  takes ROLES in and never reads a session, tenant or request.
- Rules, catalogs and market config arrive as INJECTED parameters. A module-level global is the
  specific anti-pattern this package exists to prevent.
- This package has no clock: a duration is authored in its own unit, and the caller turns it into a
  moment on the company's own clock.

## Local conventions

- Reducers are `(state, event) => state` — total and synchronous; the reducer owns the decision,
  `packages/data`'s hook its timers and I/O.
- Capability rows live in `authz/capabilities.ts`. Write every cell; never add a default.
- Keep `format/pack.ts` flat: the design system's `MarketProvider` reads its fields as they stand.
- **A market fact is a value on `MarketPack` (`market/pack.ts`), never a constant.** One that belongs to
  a key that exists goes INSIDE that key: its `pack.ts`, its `pack-schema.ts` and each market's values.
  A new key joins with the module that needs it (Law 9): its folder beside `format/`, its property on
  `MarketPack`, its name in `PACK_KEYS`, and `MarketCode` imported from `market/code` by path, never
  from the market index.
- **A stored pack is older than the code that reads it**, so a new field or key gets a `.default()` in
  its schema, and its reader says what that absence means; a required one with no default refuses
  every stored pack until the next publish.
- A pack label is a `PackLabel`: `en` required, other languages optional (an unauthored Hindi
  label falls back to English). Labels live on the pack, not in `packages/i18n`, so
  `UI_LANGUAGES` is authored here. A company's own words are one `string`, shown as written — never a
  `PackLabel`.
- **An amount is `MinorUnits` and a rate is `BasisPoints`** (`money/`), brands with one constructor
  each, and `money/` is the ONLY slice that rounds — `applyRate` for a fraction of an amount,
  `amountForQuantity` for a quantity at a per-unit price — so two totals of one sale can only agree.
