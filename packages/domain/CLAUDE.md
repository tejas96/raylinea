# @raylinea/domain — the rules and the maths, pure TypeScript

- No framework, storage, network, environment or clock. Rules, catalogs and market values come in as parameters, never as a module global.
- **A market fact is a value on `MarketPack` (`market/pack.ts`), never a constant.**
- A fact of a key that exists goes into that key: its `pack.ts`, its `pack-schema.ts` and each market's values (`packs/<code>/<key>.ts`).
- **Each value has a line in `packs/<code>/sources.ts`**: where it was read and when, or why it is `unproven`. `factsToConfirm` lists those.
- A new market is a folder in `packs/`, its line in `ALL_PACKS` (`@raylinea/domain/packs`, an entry of its own, so that no browser gets every market) and its code in `market/code.ts`, then `pack:publish`. Its labels are English in the pack, and their translations words (`packLabels`).
- **The general market, `ZZ`** ("Another country"): its pack has the lists of countries and currencies (`packs/zz/`, from ISO and CLDR), and the company says its country, currency, tax, date form and units itself (`OwnRules`, kept with the company). `companyPack` (`countries/`) lays them over the pack, so a reader of a pack sees one shape in every market. What nobody told us is absent there (`null` or an empty list), never zero: a reader of a fact says what it does without it. `formats.isGeneral` is only for a sentence that says so, never for a rule.
- An official number's name is printed as the office writes it (GSTIN). Where it is a plain word (`isWord`), it is translated: show it with `marketWords(name, `market.<type>.name`)`, which does both.
- A new key comes with the module that needs it: its folder beside `format/`, its property on `MarketPack`, its name in `PACK_KEYS`.
- A stored pack is older than the code: a new field gets a `.default()`, a new key `orStart` (`market/stored-values.ts`), or every stored pack is refused and the app stops.
- A number that an office gave (`identity/`): its form, its check digit, what else it tells (`tells`: a state, another number) and where it is printed (`printedOn`) stand in the pack. `checkOfficialNumber`, `numberDoubts` and `toldByNumbers` read them for the company now, and for customers and suppliers later: never write a second check. A doubt needs a clear yes before it is saved.
- Words for days that people say or write (`format/spoken-days.ts`) and dates in figures (`format/figure-date.ts`, in the market's order) serve every typed line. A figure that looks like a date and is none sets no day, and the line says so.
- Who may be given work: `WORK_NEEDS` (`rights/work.ts`), a right and a page for each kind. The picker and the server read the same line.
- Keep `format/pack.ts` flat: `useFormat` of `packages/ui` and every stored pack read its fields as they are.
- A catalogue is a list of permanent names, and each module adds its lines: rights and pages (`rights/`), events (`events/<area>-events.ts`), notices (`notices/`), file kinds (`files/kinds.ts`), facts (`facts/<area>-facts.ts`), kinds of numbered papers (`numbers/kinds.ts`). Each line has a word in `packages/i18n`.
- **The customer page is where all parts of a sale meet, and it asks `domain` what to show.** A part that joins in:
  1. its facts are a property on `DealFacts` (`next-step/facts.ts`), filled in the api by a `DealSources` entry;
  2. its reader takes the place of `null` in `READERS` (`way/way.ts`): how far the part is, and the key of the small line under it (`WAY_SAID`);
  3. its steps are names in `NEXT_STEPS` and rules in `RULES` (`next-step/`), at the place where they belong: the first rule that answers is the one next step;
  4. its events say `shows` in their line (`events/`), and stand on the timeline of the customer.
  The web app then asks for the words and the acts by type error (`apps/web/CLAUDE.md`, "The customer page").
- A new language is one line in `LANGUAGES` (`format/languages.ts`) and its word file (`packages/i18n/CLAUDE.md`). A kind of one (`en-US` over `en`) names it in `over`; the market that reads it has it in `formats.languages`.
- A rule that a company writes is a `Condition` (`conditions/`). It is stored as data and can be newer than the code: an unknown fact or test answers `cannotTell`, and never `yes`. Check one with `conditionProblems` before it is saved.
- An amount is `MinorUnits`, a rate is `BasisPoints`. Only `money/` rounds: `applyRate` and `amountForQuantity`.
