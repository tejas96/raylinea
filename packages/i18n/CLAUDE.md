# @raylinea/i18n — every word, in English, Hindi and Marathi

## Where files go

- `src/copy/<area>.ts`: every word a user sees. Plain data, no React, no JSX.
- `src/locales/<lang>/messages.po`: the translations. `messages.ts` is built from it and committed; never edit it.
- `.` has no React: `createI18nRuntime` for an app, `createTranslator` for the api. `./react` has the provider and the hooks.

## Commands

- `pnpm --filter @raylinea/i18n extract | build | typecheck`
- `pnpm check:catalogs`: finds a line with no translation.

## Local conventions

- **THE CONVENTION: `t(COPY.key, values)` with a descriptor from `src/copy/`.** Pass the descriptor, never its `.id`. The id is the English text.
- Store a message's id and its data, never a translated text.
- An app mounts `LanguageFollowsUser` once. A screen changes the language with `setLocale`.
- Make one instance for each mount and each request, never one for the module: the server shares a module between visitors.

## A new language

1. Add it to `LANGUAGES` in `packages/domain/src/format/languages.ts`, build, and add each loader the typecheck names.
2. Extract, translate every line, and add a font when no bundled one draws the script.
