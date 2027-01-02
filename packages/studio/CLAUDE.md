# @raylinea/studio — the 3D design studio and the proposal flow, as screens an app mounts

## What lives here / what must never live here

- `src/<area>/` — the screens of one capability: `studio` (its papers and print pages too),
  `proposals`, `proposal-builder`, `customer-link`, `catalog-settings`. An area is laid out as a web feature is (`apps/web/CLAUDE.md` *Where
  files go*) and reaches another only through its `index.ts`.
- `src/host/` — what the app gives the studio (`studio-host.tsx`), and the web pieces that the studio
  and the app both use and that need `@raylinea/data` or `@raylinea/i18n`. No screen, so a sign-in
  page that imports it loads no 3D code. A piece that needs neither is `@raylinea/ui/web`.
- `src/lib/` — what only this package's areas share. `scene/`: the three.js pieces that the studio's
  3D and the customer's share.
- NEVER an app, an app's environment or the database (`studio-knows-no-app`), a CRM or project
  screen, or a page's address written in a screen: an address is a field of `StudioPaths`.
- Next is the one framework it knows: the router, `notFound` and `dynamic`.

## What an app must give it

1. The data layer and `ReaderMount` (`src/host/reader-mount.tsx`: language, market, the shared words),
   as `apps/web/app/providers.tsx` and `apps/studio-web/app/providers.tsx` do.
2. `StudioHostProvider` round every signed-in page, as `apps/web/features/studio/StudioHostMount.tsx`
   does, and `LeaveGuardProvider` (`@raylinea/ui/web`): without it an unsaved change is not asked about.
   Its `product` holds the pages that the studio leads to and does not draw; `null` in the separate
   studio, where no screen offers a way to one. A way out asks `useWayOut`, never `product` itself.
3. As props, where a page has no host or needs a screen of the app: the map key (`studio/site-map`),
   the api's address (`customer-link`), the form for a new customer (`proposals/list`; left out, no
   new customer is offered).
4. The stylesheets in the order `apps/web/app/layout.tsx` imports them.
5. The files of `apps/web/public/studio`, served at `/studio` (`apps/studio-web` links to them).
6. `transpilePackages: ['@raylinea/studio']`: the package ships source.

## Traps

- A new `exports` entry is one `index.ts` with one screen or a set that always loads together: an
  entry that holds two screens puts both into every page that imports it.
- Every lint scope, import rule and copy check that names `apps/web/features` names `apps/studio-web` and
  `packages/studio/src` beside it (`biome.json`, `.dependency-cruiser.cjs`, `package.json`,
  `packages/i18n/lingui.config.js`). A scope that misses this package goes quiet and nothing fails →
  a new scope for web screens takes both.
- An app's Tailwind does not read this package: a utility class or a Tailwind variable written here
  has no rule, and nothing fails → style with the theme's tokens and the package's own classes.
