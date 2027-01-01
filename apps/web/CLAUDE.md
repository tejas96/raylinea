# @raylinea/web — Next.js App Router, pure frontend/BFF (NO domain logic)

## Where files go

```
app/(<group>)/<route>/page.tsx  routing ONLY — reads params, renders one screen; the
                       group is the gate: (door) signed-out only · (open) anyone · (inside) signed in
                       with a company — its layout.tsx mounts the session gate once
app/                   layout · providers · not-found · globals.css · the tab's and the home screen's
                       icons (`icon.svg`, `icon1.png`, `apple-icon.png`)
features/<capability>/ <Name>Screen.tsx composes · components/ one per component ·
                       hooks/use-<thing>.ts the platform adapter only (DOM, router, clipboard) ·
                       <screen>.css token var() only · constants.ts · types.ts ·
                       shared/ when two SCREENS here share · index.ts the barrel
                       (the studio, the proposals, the customer's link, the catalog, branding and
                       payment terms are `@raylinea/studio`'s; `features/studio/` only mounts its host)
lib/                   app infrastructure and the web-only platform pieces two features share
public/<feature>/      static files a feature loads at run time (the studio's PDF decoders, and its roof
                       look maps, which the customer's 3D reads too), served from the site's root and
                       fetched only when a screen needs them
```

A feature is named for the CAPABILITY it owns.

## Rules

- Language comes from `@raylinea/i18n/react`; `app/providers.tsx` builds the runtime once per
  mount (`packages/i18n/CLAUDE.md`).
- A server component or action reaches data through `createServerDataContext`
  (`@raylinea/data/server`), called INSIDE the render.
- A list's pages come from its data hook (built on `packages/data`'s `usePaginatedList` or
  `usePagedList`); an app never imports React Query.
- Tailwind is for layout only (`flex`, `grid`, `min-h-dvh`), never a value.

## Traps

- A feature barrel that re-exports both a Server Component and a `'use client'` screen attaches the client chunk to EVERY page reaching the barrel, and tree-shaking cannot remove it; two routes reporting the same First Load JS is the sign → give the client screen its own barrel.
- `turbo build`, `pnpm check:all` or `rm -rf */dist` while `next dev` runs makes every chunk 404: unstyled HTML and `undefined (reading 'call')`, which looks like a code bug → stop `next dev` first.
- `"sideEffects": ["**/*.css"]` in `package.json` is load-bearing: without it webpack keeps every module a barrel names, and it holds only while every side-effect import here is CSS → keep it, and recheck it when a non-CSS side-effect import lands.
- `lib/env.ts` must write each `process.env.NEXT_PUBLIC_*` out literally: Next substitutes text, so `process.env[key]` or a spread reads `undefined` in the browser and falls back to the schema default with nothing failing → literal reads only.
- The stylesheet import order in `app/layout.tsx` is load-bearing → `@raylinea/theme/tokens.css`, then `base.css`, then `@raylinea/ui/styles.css`, then `globals.css`; keep it.
- `next dev` (Turbopack) ≠ `next build` (webpack): a page that works in dev can fail the build or look different there → judge speed and the build on `web-built`.
- `next dev` reads only `@raylinea/ui` and `@raylinea/studio` from source (their `exports` point at `src/`); `@raylinea/theme`, though in `next.config.ts`'s `transpilePackages`, and every other workspace package — `data`, `domain`, `i18n`, `contracts` — are read from their `dist/`, so a hook change does nothing on the running page and QA reads the old behaviour as a failed fix → `pnpm --filter <package> build` after the change, then reload.
