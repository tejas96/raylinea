# @raylinea/site — the public website, live at raylinea.com

13 pages in three languages, built to plain files. No login, api, database or environment file.
It stands alone: import nothing from another app or package, not even its config.

## Run and go live

- `pnpm --filter @raylinea/site dev`, or the `site` launch configuration. Reuse http://localhost:3003 when it runs.
- The dev server does not read `Caddyfile`. To check redirects, headers and the 404 page, run the image that goes live:

```bash
pnpm --filter @raylinea/site build && docker build --tag raylinea-site apps/site && docker run --rm --publish 127.0.0.1:3003:8080 raylinea-site
```

- A merge to `main` that changes this folder puts it live (`.github/workflows/deploy-site.yml`, `infra/server/`).
- No route may need a server (`output: 'export'`).

## What the site may say

- A feature that does not work today says "Soon", with no date.
- No customer, review, award or number that is not real. An example says "Example".
- The box only reads. Never write that it controls or switches an inverter.
- The steel and the electrical part are for an engineer to check.

## Where facts live: change one only there

- `app/_brand/site.ts`: the name and the address. `facts.ts`: contact, legal name, sign-up; an empty value hides its line.
- `app/_brand/plans.ts`: the prices. `example.ts`: the example house. The words take them as `{planFrom}`, `{exampleSize}` and so on (`i18n/words.ts`).
- `app/_header/menu-pages.ts`: the menu's pages, and which are "Soon".
- `app/tokens.css`: colours, sizes, spacing, corners, motion. `app/typography.css`: the fonts.
- A step's colour is `data-tint="visit"` with `var(--tint)`. Never make a second map.
- `app/_brand/Logo.tsx`: the logo. Navy on light, `tone="white"` on dark, `tone="ink"` for the text's colour.

## Pages and languages

- One file for each page in `app/_pages/`. Both route trees, `app/(default)` (English) and `app/[locale]`, import it with the same slugs.
- `PageShell` adds the header and the footer. `Home` has its own header. `app/global-not-found.tsx` is the 404 page.
- A section's part, styles and logic stay together in `app/_sections/<name>/`. What two sections share goes to `app/_ui/`.
- Links and anchors come from `routing/links.ts`. Use real links.
- A new language: copy `i18n/messages/en.json`, translate, set its label and direction, set `published` after a review, rebuild.
- A page a language lacks goes into that pack's `locale.unavailable`.
- Keep the same keys and `{placeholders}` in every language. A list is one text with one item on each line; keep its `: ` and `|`.
- A new page is hidden from search until it is ready and `routing/release.json` has the checked address. Keep `approvedOrigin` null for a preview.

## Looks

- Main buttons and prices are neutral. Orange is only for the sun and a selected handle.
- Error text uses `destructive-foreground`; `destructive` is for icons, edges and fills.
- Light and dark follow `next-themes`. In the hero the picture decides, not the page: a part there also takes `data-tone`.
- An icon here is an inline `svg` in `app/_ui/icons.tsx`. Do not add Lucide.
- Words stay on the server. Only an interactive piece is a client component.
- Every part moves, and still works with motion off. Use a part of the site first, then Animate UI, Arc UI for ideas, then Animate UI's skill.
- After a change you can see, look at a phone and a computer, in light and dark.

## Pictures and scenes

- A browser keeps a picture for a year: a changed one goes into a new folder (`v2`), with its path in `scene/files.ts`, `films.ts`, `menu-pages.ts` or `Device.tsx`.
- `measured/*.json`, `places.json`, `points.json`, `house-panels.json`, `shade.json` and the chimney in `StepMarks.tsx` are places in the pictures. Change both or none.
- `app/_sections/hero/`: `residential/` and `commercial/` draw in plain TypeScript, `scene/` is what both share, React holds the buttons and words.
- If the house cannot run, `still.webp` shows. If the campus cannot load, the house stays and a message says so. Keep both working.
- `app/_film/` shows pictures by the scroll place. `films.ts` says how many a film has.
- `app/_screens/` are live screens inside the frames of `app/_devices/`. They size by `--pt`, and each says "Example".
