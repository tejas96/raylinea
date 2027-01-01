# @raylinea/domain — the rules and the maths, pure TypeScript

- No framework, storage, network, environment or clock. Rules, catalogs and market values come in as parameters, never as a module global.
- **A market fact is a value on `MarketPack` (`market/pack.ts`), never a constant.**
- A fact of a key that exists goes into that key: its `pack.ts`, its `pack-schema.ts` and each market's values.
- A new key comes with the module that needs it: its folder beside `format/`, its property on `MarketPack`, its name in `PACK_KEYS`.
- A stored pack is older than the code: a new field or a new key gets a `.default()`, or every stored pack is refused and the app stops.
- Keep `format/pack.ts` flat: `MarketProvider` reads its fields as they are.
- An amount is `MinorUnits`, a rate is `BasisPoints`. Only `money/` rounds: `applyRate` and `amountForQuantity`.
