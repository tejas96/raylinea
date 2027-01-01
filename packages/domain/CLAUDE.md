# @raylinea/domain — the rules and the maths, pure TypeScript

- No framework, storage, network, environment or clock. Rules, catalogs and market values come in as parameters, never as a module global.
- A duration is written in its own unit. The caller turns it into a moment on the company's clock.
- A reducer is `(state, event) => state`: it decides. The hook in `packages/data` holds the timers and the calls.
- **A market fact is a value on `MarketPack` (`market/pack.ts`), never a constant.**
- A fact of a key that exists goes into that key: its `pack.ts`, its `pack-schema.ts` and each market's values.
- A new key comes with the module that needs it (Law 9): its folder beside `format/`, its property on `MarketPack`, its name in `PACK_KEYS`.
- Inside a key, import `MarketCode` from `market/code`, never from the market index.
- A stored pack is older than the code: a new field or a new key gets a `.default()`, or every stored pack is refused and nobody can sign in.
- Keep `format/pack.ts` flat: `MarketProvider` reads its fields as they are.
- A pack's label is a `PackLabel`: English required, the others optional. A company's own words are one plain `string`.
- An amount is `MinorUnits`, a rate is `BasisPoints`. Only `money/` rounds: `applyRate` and `amountForQuantity`.
