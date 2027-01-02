# @raylinea/i18n — every word the product says

## Where files go

- `words/<code>.json`: one file for each language, by area and name (`list.failed`). `en.json` is the source.
- `tool/`: checks the files and makes `src/made/` from them. That folder is git-ignored, and each build makes it.
- `src/log/refused-text.ts`: what a refused try is called in the log. A new route that can be refused adds its line.
- `.` has no React: a server takes `createTranslator(language, market)`. `./react`: `areaWords`, and `useT`, `useRich`, `useReader` for the common words alone.
- A web app's provider is `LanguageProvider` of `@raylinea/ui`, which puts the language on the page too.

## Commands

- `pnpm words`: after each change to a word file. It tidies the files and lists what is missing, old or not used.
- `pnpm words checked <language|all> <name…>`: the English changed, and the old translation is still right.
- `pnpm check:words`: what CI runs. A missing translation never stops a build; a wrong one does: it cannot be read, has a value the English has not, or lost one.

## A page loads only its own words

The tool cuts each language into packs: the common words, which every page has, and one pack for each other area. A new area (the part of a name before the point) is a pack of its own by itself.

- A feature asks for its packs once, in its `words.ts`: `export const { useT, useReader, useRich } = areaWords('lead');`. Its parts take their hooks from there. A part that asks for a word of another pack does not compile.
- Two areas that are always read together share a pack (`TOGETHER` in `tool/packs.ts`). An area that every page says is common (`ON_EVERY_PAGE`): add one only for what the frame, `packages/ui` or `features/shared` says on most pages.
- A single word of another area that the frame or a shared part says (a menu line, the title of a page) goes to the common ones by itself: `everywhere.json` lists them. `pnpm words` writes it, `pnpm check:words` refuses an old one.
- A list that is handed a translator (`(t: Translate<'lead'>) => t('lead.new')`) names the packs of its words in the type. Plain `Translate` is the common words.
- The server waits for the packs of a page and sends their words along in it. A panel that comes later brings its own.

## A word

- `t('list.failed')`, `t('board.more', { count })`. A wrong name or a missing value does not compile.
- Write the name in full. One put together in code reads as not used.
- One line, one meaning. Never join two lines, or a line and a plural, in code: word order changes with the language.
- A count is `{count, plural, one {# file} other {# files}}` and goes in as a number. Money, a unit, a date or a time goes in as text, from the market's format.
- Bold or a link inside a line: a tag in the text, and `useRich()`.
- Translate what the person reads, never their own data. Store a word's name and its values, never its text.
- `list.failed@phone` is another line for a phone. The tool checks it, and no app reads it yet.
- The tool writes `from`, the English that each translation was made from. Never write it by hand.
- A market's label (`market.…`) has its English in the market pack. Its translation is here.

## A new language

1. One line in `LANGUAGES` (`packages/domain/src/format/languages.ts`), as `draft`.
2. One file, `words/<code>.json`. What it does not have shows in English.
3. Turn `draft` to `live`, and every reader can choose it.
4. One line in `WordsAhead.tsx` of the web app, so its words come beside the code and not after it. Next wants each file written out.

Nothing else changes. If something else must, that is a bug in the system: fix it there.

**A kind of a language** (`en-US` over `en`) has `over` in its line, and its file holds only the lines that differ. The tool makes one whole file of both, so an app still loads one. Who chose English reads it where the company's market has it in `formats.languages`, and anybody can choose it. So after a change of an English line look whether `en-US.json` has it too: the tool says so ("to check again").
