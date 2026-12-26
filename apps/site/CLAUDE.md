# Raylinea public website

The public website started from the official `create-next-app@15.5.21` empty App Router template.
It needs no login, API, database or environment file. It has 13 pages in three languages.

Keep the site's design, colors, copy, components, assets and TypeScript settings local.
Do not import from other apps or workspace packages, including shared configuration.
The workspace supplies package management and quality checks only.

## Brand and metadata

Use `app/_brand/site.ts` for the product name and public URL.
Render `Logo` from `app/_brand/Logo.tsx` with a width in pixels. Use the default navy
on light surfaces, `tone="white"` on dark ones, and `tone="ink"` to take the colour of the text. The artwork is local to this site.
The share image uses the same component. Next.js discovers the browser and Apple icons
in `app/`. Keep canonical URLs on individual pages so each route points to itself.

## Localized routes and publication

- English starts at `/` in `app/(default)`. The `app/[locale]` entries serve the same content
  for every other published pack. Keep the slugs identical. Use `routing/links.ts` for the
  catalog, valid anchors and query rules. `Caddyfile` fixes a published language's casing
  and the trailing slash in one redirect and keeps the query. It imports the locale rules that
  `app/redirects.caddy` writes from the packs, so a new language needs no Caddy change. Pass a locale returned by `languages(page)` to
  `href`. Use real links and keep only approved public selections on language changes.
  Push deliberate changes once, restore on Back and keep drag state local until release.
- Copy `i18n/messages/en.json` to a canonical locale filename, translate the values, set the native
  label and direction, then rebuild. Draft packs stay private. Set status to `published` after
  review. A pack may list unavailable non-home page keys in `locale.unavailable` and omit
  their message groups. Check new scripts, long labels and RTL in both themes.
- `i18n/catalog.ts` validates the packs on the server. Use its translator for the current
  language and pass only the labels needed by client controls. Keep the English message
  keys and ICU arguments consistent. `words()` in `i18n/words.ts` gives a page one whole group. A list
  is one text: one item on each line, with `: ` or `|` inside. The check compares its shape too. A new file requires a build or dev server restart.
- Add approved page entries in both route trees, using the same content and `pageMetadata`.
  A placeholder stays non-indexable. A release requires both a ready page and a verified
  production origin in `routing/release.json`. Keep approvedOrigin null for all previews.
  Check the actual host for 404 status, canonical paths, case handling, redirects and XML
  language alternates before going live. Recheck dependency advisories before release.

## Appearance

Use `app/tokens.css` for both palettes, sizing, spacing, radii, shadows and motion.
Error text uses `destructive-foreground`; `destructive` is for icons, borders and fills.
Light `muted-foreground` is one step darker than the design system's grey, so small text
passes 4.5:1 on every surface.
Use neutral primary actions and prices. Reserve the original orange for the sun and selected
handles with a contrasting edge. Match the white hero to the card surface in light mode.
Use the existing next-themes provider for System, Light and Dark. Keep the URL theme-free.
Use `components.json` for shadcn's Base UI style. Add primitives with their first
approved consumer. An icon is a small inline `svg` beside its button. Review the generated imports, utilities and dependencies
inside this site. Keep simple feedback in CSS. Measure additional client bytes before adopting
Animate UI and Motion. Respect reduced motion in JavaScript as well as CSS.

## Typography

Inherit the stack in `app/typography.css`. English page and section titles use Geist Sans
Regular. Body text uses SF Pro on Apple devices and Inter elsewhere.
Devanagari text uses Noto Sans Devanagari. All web fonts ship with the site.
Set the correct language on translated content for assistive technology.

## The hero

`app/_sections/hero/` holds two scenes. `residential/` and `commercial/` are plain TypeScript that
draws, `scene/` is what both share, and the React files beside them hold the buttons and words.
A scene writes positions and numbers to the page itself, so React renders only when a state changes.
Drawing is full of places, times and strengths, so `biome.json` lets these three folders and
`app/_earth/globe.ts` write plain numbers. The React files still name theirs.

- Pictures live in `public/scenes/v1/`, one set for wide screens and one for tall ones. The browser
  keeps them for a year. A changed picture goes into a new folder, `v2`, with `scene/files.ts`.
- `measured/*.json` are the places of the roofs and panels in those pictures. Blender makes them
  together with the pictures. Change both or none.
- The header is one dark bar in the day and at night. The logo and the globe have no surface: they
  are dark or white by the picture behind them (`data-header-mark`, `header-tone.ts`). On other pages the
  globe has the dark ground of the bar. `app/_header/menu-pages.ts` lists what its panels show;
  the pictures are in `public/menu/v2/`. At 920 px wide or less, or 500 px high or less, the menu and the languages open from one button.
- The picture sets light or dark in the hero, not the theme of the page. A part with its own
  `color-scheme` also takes `data-tone`, or its colours stay with the page.
- When the house cannot run, `still.webp` shows. When the campus cannot load, the house stays and
  a message says so. Keep both working.

## Where things live

- `app/_pages/` holds one file for each page. Both route trees import it. `PageShell` adds the header
  and the footer. `Home` has its own header, because the hero changes it.
- `app/_header/` is the bar and its menus. `menu-pages.ts` lists their pages, and which ones are "Soon".
  `app/_footer/` is the foot. `app/global-not-found.tsx` is the 404 page of all languages.
- `app/_brand/facts.ts` holds what only the owner knows: contact, legal name, sign-up. An empty value
  hides its line. `plans.ts` holds the prices, and `example.ts` the numbers of the example house.
  Change them there and nowhere else. The messages take them as `{planLimit}`, `{planFrom}`,
  `{examplePanels}`, `{exampleSize}`, `{exampleBattery}` and `{exampleYear}`, which `i18n/words.ts` fills.
- `app/_film/` shows rendered pictures by the scroll place. `films.ts` says how many pictures a film
  has. The files are in `public/scenes/film/v1/<name>/{wide,tall}/`, and single pictures in
  `public/scenes/still/v1/`. `places.json` and `points.json` in a section are places in those pictures.
  So are `house-panels.json` here, `shade.json` of the seasons and the chimney in `StepMarks.tsx`.
  Change both or none.
- `app/_earth/` is the turning Earth of the Operations page.
- `app/_devices/` holds the phone and the tablet. Each is a rendered frame with a hole, in
  `public/devices/v1/`. `app/_screens/` holds the live screens behind the hole. They use `--pt`, one
  point of the real screen, so their words stay sharp and translatable. Every one shows "Example".
- `app/_ui/` holds what many parts share: `Part`, `Section`, `Facts`, `Banner`, `icons.tsx`.

## What the site may say

- A feature that does not work today has the word "Soon". It has no date.
- No customer, review, award or number that is not real. An example job says "Example".
- The box only reads. Never write that it controls or switches an inverter.
- The steel and the electrical part are for an engineer to check.

## Colour of a step

A job has six steps, and each step has one colour on every page: `--lead`, `--visit`, `--proposal`,
`--installation`, `--utility`, `--handover`. Put `data-tint="visit"` on an element and use
`var(--tint)` in its styles. Do not make a second map of these colours.

## Adding a screen

- Agree on the screen and design before implementation. Create folders only as needed.
- Share `app/_document-shell.tsx` across both root layouts. Each `page.tsx` only renders its
  file in `app/_pages/`, which composes the sections.
- Keep a section's component, styles and interaction logic together in a private folder
  beside its page, for example `app/_sections/hero/`. Name files after their purpose.
- Search the site before adding a component. When two sections share the same behavior,
  extract it to their nearest common owner inside this app.
- Keep static content in Server Components. Put client boundaries around interactive
  pieces such as a draggable sun so the rest of the page can stay server-rendered.
- Update this guide when structure or commands change. Verify the running site at phone
  and desktop widths after visual changes.

## Motion for every component

Design a smooth visual response for every component. Reuse existing site controls first.
For a new interaction, check these sources in order before writing custom motion.

1. [Animate UI](https://animate-ui.com/docs) — look for a matching animated primitive compatible with the chosen base.
2. [Arc UI](https://uiarc.dev/) — check its interaction and motion if the first option is missing or unsuitable. Keep Raylinea styling and check dependencies before adopting code.
3. [Animate UI's official skill](https://animate-ui.com/docs/skills) — follow its current guidance for custom motion if neither library fits.

Use consistent easing, spacing and visual depth. Give press, selection, expansion and dismissal distinct feedback where applicable. Keep reading text still, keyboard focus immediate and transitions interruptible. Verify both themes, touch, keyboard, rapid reversal and reduced motion on phone and desktop. Preserve the interaction when motion is disabled.

## Running locally

Use the `site` configuration in `.claude/launch.json` or run `pnpm --filter @raylinea/site dev`
from the repository root. Reuse http://localhost:3003 when the site is already running.
The dev server does not read `Caddyfile`. To check redirects, headers and the 404 page, build
and run the image that goes live:

```bash
pnpm --filter @raylinea/site build && docker build --tag raylinea-site apps/site && docker run --rm --publish 127.0.0.1:3003:8080 raylinea-site
```

## Going live

The build is plain files (`output: 'export'`), so no route may need a server. A merge to `main`
that changes this folder runs `.github/workflows/deploy-site.yml`, and `infra/README.md` says
how the server takes the image.
