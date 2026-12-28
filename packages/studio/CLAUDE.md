# @raylinea/studio — the 3D design studio, as a package an app mounts

## What lives here / what must never live here

- The studio's screens, parts, hooks, workers, styles and run-time files. Its reads and rules are
  `@raylinea/data/react` and `@raylinea/domain`; its words are `@raylinea/i18n`.
- NEVER: Next.js, an app, `@raylinea/env` or an address of a page (`studio-knows-no-app` refuses the
  imports). What the studio needs of the app around it is a field of `StudioHost`
  (`src/host/studio-host.tsx`), and nothing else.

## Entries

- `.` — `DesignScreen`.
- `./site-details` — `SiteDetailsScreen`, the form a design starts with; its page loads no 3D code.
- `./host` — what the app mounts and reads: `StudioHostProvider`, the tab's kept things,
  the phone web view's token. It holds no screen, so a sign-in page that imports it
  loads no 3D code.
- `./print` — `PrintPaperScreen`, the page the api's document renderer prints a paper's PDF from; the
  app mounts it at `/print/paper/<paperId>`, with `@raylinea/theme/print.css`.
- `./site-map` — the map page a phone's web view shows. It stands alone: its route hands it the key.

## What an app must give it

1. The providers `apps/studio/app/providers.tsx` mounts: data, language, market, portal host,
   the shared words, and `BillingDenialHost`: a save the billing gate refuses is said nowhere else.
2. `StudioHostProvider` (the moves and the map key), as
   `apps/studio/features/designs/DesignsHost.tsx` does.
3. The stylesheets, in the order `apps/studio/app/layout.tsx` imports them, the last with Tailwind and
   `@raylinea/ui/tailwind.css`, or the parts have no look. The studio brings its own.
4. This package's `public/` folder at `/studio` (`STUDIO_ASSETS` in `src/assets.ts`):
   `apps/studio/public/studio` is a link to it.
5. A bundler that compiles this source and follows `new Worker(new URL(…, import.meta.url))`: in
   Next, `transpilePackages`.

A new app copies those five from `apps/studio`. A new need of the app is a new `StudioHost` field.

## Traps

- `StudioHostProvider`'s `value` made anew on each render redraws the whole studio → hold it in `useMemo`.
- The scene is a `lazy` part and is drawn only after the design is read in the browser; imported directly, the 3D library joins the first load → reach it only through `components/studio-scene-loading.tsx`.
