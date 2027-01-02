/**
 * Layer rules from CLAUDE.md, enforced as config-as-code.
 * Dependency direction: apps/{web,mobile} → packages/data → packages/contracts →
 * packages/domain. apps/{api,studio-api,worker,studio-worker} skip data and reach contracts directly — data is the
 * FRONTEND SDK, and the server implements the contract rather than consuming it.
 * packages/domain is pure TS — it imports nothing from db/api/ui/react/nest.
 * Do not weaken these rules; a needed new edge is a conscious decision + commit note.
 *
 * A rule here is only real once you have injected the violation it names and watched it
 * fail. Match the RESOLVED node_modules path for installed packages AND the bare specifier
 * for ones the importer does not declare — a pattern covering only one form is inert in
 * exactly the case it exists to catch. Four rules in this file were inert on that basis.
 */
/* The packages a unit test may live in, from the one file that states the corpus — so this rule
 * cannot fence a different set than the runner collects or the guard admits. */
const UNIT_TEST_PACKAGES = require('./packages/config/unit-test-packages.json').packages;
if (UNIT_TEST_PACKAGES.length === 0) throw new Error('unit-test-packages.json names no package');
/* A test file outside the one place for its kind: anything under a `__tests__` or `__mocks__`
 * folder; a `*.test.*` outside a listed package's `tests/`; any `*.spec.*`. */
const MISPLACED_TEST = [
  '(^|/)__(tests|mocks)__/',
  `^(?!(${UNIT_TEST_PACKAGES.join('|')})/tests/).*\\.test\\.[^/]*$`,
  '\\.spec\\.[^/]*$',
].join('|');

/* Where server code lives: the Nest apps and the packages they stand on. */
const SERVER_CODE =
  '^(apps/(api|studio-api|worker|studio-worker)|packages/(server|studio-server|jobs))/src/';

module.exports = {
  forbidden: [
    {
      name: 'domain-purity-no-core-modules',
      severity: 'error',
      comment:
        'packages/domain may not import a Node builtin. `node:fs`/`node:crypto` looked gated ' +
        'but were caught only by the ACCIDENTAL absence of @types/node — adding that one ' +
        'devDependency (i18n and contracts both have it) would have made them compile clean. ' +
        'dependencyTypes core is the one matcher that fires on a builtin whether or not its ' +
        'types are installed. Isomorphic means it runs in a browser and on RN too.',
      from: { path: '^packages/domain/' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'domain-purity-no-layers',
      severity: 'error',
      comment:
        'packages/domain is pure isomorphic TS: no db, no contracts, no apps, no ui (CLAUDE.md hard rule)',
      from: { path: '^packages/domain/' },
      to: {
        path: '^(packages/(db|contracts|ui|i18n|adapters|theme)|apps)/',
      },
    },
    {
      name: 'domain-purity-no-frameworks',
      severity: 'error',
      comment:
        'domain may not import NestJS, React, zustand, fetch clients or storage (CLAUDE.md hard rules — domain purity)',
      from: { path: '^packages/domain/' },
      to: {
        // 'npm-dev' is included on purpose: this package ships SOURCE (main → src/index.ts),
        // so a devDependency import reaches consumers exactly like a production one. With 'npm'
        // alone a react devDependency import passes the cruise clean.
        dependencyTypes: ['npm', 'npm-dev'],
        // pnpm resolves to node_modules/.pnpm/<pkg>@<ver>_<hash>/node_modules/<pkg>/… —
        // a bare '^react' anchor never matches. Always anchor on the node_modules segment.
        path: '(^|/)node_modules/(@nestjs|react|react-dom|react-native|zustand|axios|drizzle-orm|@powersync)/',
      },
    },
    {
      name: 'studio-knows-no-host',
      severity: 'error',
      comment:
        'The design studio is a box other products can use: ' +
        'its wire shapes and its pure logic name no lead, customer, proposal or ' +
        'project. So its two folders may import only themselves, the market formats ' +
        '(domain) and the shared wire conventions (contracts) — an allowlist, because a ' +
        'host module added later must be refused without this rule learning its name. The ' +
        'host turns its own records into the studio’s shapes; the studio never imports them.',
      from: { path: '^packages/(domain|contracts)/src/studio/' },
      to: {
        path: '^packages/(domain|contracts)/src/',
        pathNot: [
          '^packages/(domain|contracts)/src/studio/',
          '^packages/domain/src/format/',
          '^packages/contracts/src/(common|error)\\.ts$',
        ],
      },
    },
    {
      name: 'studio-side-knows-no-host',
      severity: 'error',
      comment:
        'packages/studio-server works for any product that keeps deals, and packages/server under it ' +
        'for any server. What the studio reads, saves and tells of a deal goes through ' +
        'deal/deal.host.ts, which the product fills (crm.deal-host.repository.ts today); what it asks ' +
        'of a plan goes through PLAN_LIMITS. packages/jobs, the workflows of the studio, works for any ' +
        'worker. So none of the three imports an app, and the base knows no studio. Both match forms, ' +
        'as web-no-db.',
      from: { path: '^packages/(server|studio-server|jobs)/' },
      to: {
        path: '^apps/|^@raylinea/(api|studio-api|worker|studio-worker|web|studio-web|mobile|site)($|/)',
      },
    },
    {
      name: 'server-base-knows-no-studio',
      severity: 'error',
      comment:
        'packages/server is the base that packages/studio-server stands on, never the other way.',
      from: { path: '^packages/server/' },
      to: { path: '^@raylinea/studio-server|^packages/studio-server/' },
    },
    {
      name: 'frontends-import-no-server',
      severity: 'error',
      comment:
        'The server packages hold database doors, secrets and a browser engine. Nothing a browser or a phone ' +
        'bundles may import them. Both match forms, as web-no-db.',
      from: {
        path: '^(apps/(web|studio-web|mobile|site)|packages/(ui|studio|forms|i18n|theme|contracts|data|env|domain|db))/',
      },
      to: {
        path: '^@raylinea/(server|studio-server|jobs)($|/)|^packages/(server|studio-server|jobs)/',
      },
    },
    {
      name: 'studio-knows-no-app',
      severity: 'error',
      comment:
        'packages/studio is screens that more than one app mounts. What a screen needs of the app ' +
        'around it — an address, the map key — arrives through StudioHost ' +
        '(packages/studio/src/host/studio-host.tsx). An import of an app, of its environment or of ' +
        'the database would tie it to one app again. Both match forms, as web-no-db.',
      from: { path: '^packages/studio/' },
      to: { path: '^apps/|^@raylinea/(env|db)($|/)|^packages/(env|db)/' },
    },
    {
      name: 'studio-connect-stands-alone',
      severity: 'error',
      comment:
        'packages/studio-connect runs in the page of any product, so it brings nothing with it. ' +
        'Only the types of the frame messages come from packages/contracts, and a type leaves no code.',
      from: { path: '^packages/studio-connect/' },
      to: { pathNot: '^packages/studio-connect/', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'studio-area-no-cross-internals',
      severity: 'error',
      comment:
        'One area of packages/studio reaches another only through its index barrel; what all of ' +
        'them share is in lib/ and host/.',
      from: { path: '^packages/studio/src/([^/]+)/' },
      to: {
        path: '^packages/studio/src/[^/]+/.+',
        pathNot: '^packages/studio/src/($1/|(lib|host)/|[^/]+/index\\.ts$)',
      },
    },
    {
      name: 'studio-ties-to-no-new-area',
      severity: 'error',
      comment:
        'The design studio asks the catalog alone of the other areas of packages/studio. The list ' +
        'only gets shorter.',
      from: { path: '^packages/studio/src/studio/' },
      to: {
        path: '^packages/studio/src/',
        pathNot: '^packages/studio/src/((studio|lib|host)/|catalog-settings/index\\.ts$)',
      },
    },
    {
      name: 'studio-shared-below-areas',
      severity: 'error',
      comment:
        'lib/ and host/ of packages/studio know no area: an app page that needs only host/, as the ' +
        'sign-in, would load the 3D with it.',
      from: { path: '^packages/studio/src/(lib|host)/' },
      to: { path: '^packages/studio/src/', pathNot: '^packages/studio/src/(lib|host)/' },
    },
    {
      name: 'contracts-lean',
      severity: 'error',
      comment: 'contracts depend on zod/ts-rest/domain types only — never db or apps',
      from: { path: '^packages/contracts/' },
      to: { path: '^(packages/(db|ui|adapters)|apps)/' },
    },
    {
      name: 'db-no-upward',
      severity: 'error',
      comment: 'db never imports contracts, ui or apps',
      from: { path: '^packages/db/' },
      to: { path: '^(packages/(contracts|ui|adapters)|apps)/' },
    },
    {
      name: 'data-lean',
      severity: 'error',
      comment:
        'packages/data is the frontend SDK, not a dumping ground: it owns transport, the ts-rest client, repositories, session and cache and NOTHING else. Blocking the visual and persistence layers structurally is what stops "it is shared, put it in data" turning it into a God package — the failure mode this architecture is most likely to die of.',
      from: { path: '^packages/data/' },
      /*
       * BOTH the workspace SPECIFIER and the on-disk path. A package data does not depend
       * on cannot resolve, so it sits in the graph as the bare `@raylinea/ui` string and a
       * `^packages/ui/` pattern never sees it — which is precisely the case this rule
       * guards (someone reaching for a layer that is not a declared dependency yet).
       * Verified by probe: matching the path alone left this rule inert.
       */
      to: {
        path: [
          '^@raylinea/(db|ui|theme|i18n|adapters)',
          '^(packages/(db|ui|theme|i18n|adapters)|apps)/',
        ].join('|'),
      },
    },
    {
      name: 'data-core-is-framework-free',
      severity: 'error',
      comment:
        'React Query is an ADAPTER over the repositories, confined to packages/data/src/react. Repositories that know no framework are what let the query library be replaced without touching a repository or a screen. The boundary is a DIRECTORY prefix on purpose — a filename pattern would rot.',
      from: {
        path: '^packages/data/src/',
        pathNot: '^packages/data/src/(react|server)/',
      },
      /*
       * Matches the RESOLVED node_modules path, like `no-raw-http-clients` above — not the
       * bare specifier. Two ways this rule was silently inert before it was probed:
       * `dependencyTypes: ['npm']` skipped React Query (a dev + peer dependency here), and
       * `'^@tanstack/react-query$'` never matches an INSTALLED package, whose graph path is
       * the file it resolved to. A rule that matches nothing is worse than no rule.
       */
      to: {
        path: '(^|/)node_modules/(react|react-dom|@tanstack/react-query)/',
      },
    },
    {
      name: 'apps-never-touch-the-wire',
      severity: 'error',
      comment:
        'Screens reach the network through @raylinea/data and nothing else. One screen calling the ts-rest client or an auth client directly "just this once" is how a layered data architecture erodes — so it is a build failure, not a review note. initClient is called in packages/data/src/client/client.ts alone.',
      from: { path: '^(apps/(web|studio-web|mobile)|packages/studio)/' },
      /*
       * BOTH forms on purpose. These packages are no longer in either app's manifest, so an
       * import resolves to nothing and appears in the graph as the bare specifier — that is
       * the `^(@ts-rest/|better-auth)` half. If one is ever re-added to a manifest it would
       * resolve to a real file instead, which only the node_modules half catches. Matching
       * one form alone leaves the rule inert in exactly the case that matters.
       */
      to: {
        path: '(^|/)node_modules/(@ts-rest|better-auth)/|^(@ts-rest/|better-auth)',
      },
    },
    {
      name: 'forms-through-raylinea-forms',
      severity: 'error',
      comment:
        'Screens build form state through @raylinea/forms and nothing else. A screen importing react-hook-form directly re-opens per-screen form wiring — the drift the package exists to end. Both match forms for the same reason as apps-never-touch-the-wire.',
      from: { path: '^(apps/(web|studio-web|mobile)|packages/studio)/' },
      to: {
        path: '(^|/)node_modules/(react-hook-form|@hookform)/|^(react-hook-form($|/)|@hookform/)',
      },
    },
    {
      name: 'theme-standalone',
      severity: 'error',
      comment:
        'theme is GENERATED from the live design system and depends on nothing in the workspace. Renamed from tokens-standalone; the v1 packages/tokens was deleted with the v1 design system.',
      from: { path: '^packages/theme/' },
      // `[^/]+` after the lookahead is load-bearing. The obvious `^(packages/(?!tokens)|apps)/`
      // is DEAD: its first branch already ends in `/`, so the trailing `/` demanded
      // `packages//` and the rule matched nothing for years. Unlike its sibling layer rules
      // this one lists no package names — "depends on nothing in the workspace" must keep
      // holding for packages that do not exist yet.
      //
      // The single-form pattern WAS
      // inert for the likely violation: an import of a workspace package theme does not
      // declare cannot resolve, so it sits in the graph as the bare `@raylinea/…` specifier
      // the packages/ pattern never sees (the same class data-lean documents). Both forms,
      // like every proven rule in this file. @raylinea/config stays a dev-only tsconfig
      // preset — resolved by `extends`, never imported, so it needs no exemption here.
      to: {
        path: ['^@raylinea/(?!theme($|/))', '^(packages/(?!theme/)[^/]+|apps)/'].join('|'),
      },
    },
    {
      name: 'site-isolated',
      severity: 'error',
      comment: 'The public site owns its design and code independently of the product.',
      from: { path: '^apps/site/' },
      to: { path: '^(@raylinea/|packages/|tests/)' },
    },
    {
      name: 'no-app-to-app',
      severity: 'error',
      comment: 'apps never import other apps; shared code lives in packages',
      from: { path: '^apps/([^/]+)/' },
      to: { path: '^apps/', pathNot: '^apps/$1/' },
    },
    {
      name: 'web-no-db',
      severity: 'error',
      comment:
        'apps/web and apps/studio-web are frontend only — no direct db access, everything through contracts',
      from: { path: '^apps/(?:studio-)?web/' },
      /*
       * BOTH the bare workspace specifier and the on-disk path. apps/web does not declare
       * @raylinea/db, so an import of it CANNOT resolve and sits in the graph as the
       * literal string `@raylinea/db` — a `^packages/db/` pattern never sees it, and a rule
       * written with only that pattern is inert.
       * The uuid subpath exemption is retired (no app ever imported it; node:crypto is
       * Node-only and cannot resolve in a browser/Metro bundle). UUID generation from the
       * frontend is not a use-case; IDs are generated server-side or in repositories.
       */
      to: { path: '^@raylinea/db|^packages/db/' },
    },
    {
      name: 'server-no-i18n-frontend-entries',
      severity: 'error',
      comment:
        "the server apps and the server packages take @raylinea/i18n's React-free root alone — a notification's words rendered when it is written. ./react is the frontend's provider and hooks, ./rn installs Hermes globals; neither belongs in a server. Both forms, as web-no-db: the specifier and the on-disk path.",
      from: {
        path: '^(apps/(api|studio-api|worker|studio-worker)|packages/(server|studio-server|jobs))/',
      },
      to: { path: '^@raylinea/i18n/(react|rn)|^packages/i18n/(src|dist)/(react|rn)/' },
    },
    {
      name: 'web-app-imports-feature-barrel-only',
      severity: 'error',
      comment:
        'apps/web/app, and apps/studio-web/app with it, is ROUTING ONLY. A page may import a feature through its ' +
        'index barrel, or through a SCREEN barrel one level down — never a deep path into the ' +
        'feature. A deep import re-creates the scattering the feature folder exists to remove, ' +
        'and makes the barrel a lie. The screen barrel is not a loophole, it is required: a ' +
        "barrel that re-exports both a Server Component and a 'use client' screen puts the " +
        "client one's whole chunk into every page reaching the barrel (/design was 147 kB " +
        'instead of 102 kB), and no tree-shaking removes it. Two levels only — ' +
        '`<feature>/index` and `<feature>/<screen>/index`; `<screen>/components/index` and ' +
        'anything deeper stay internal.',
      from: { path: '^apps/(?:studio-)?web/app/' },
      to: {
        path: '^apps/(?:studio-)?web/features/([^/]+)/.+',
        // Alternation, NOT `([^/]+/)?index` — a `+` nested inside a `?` is star-height 2 and
        // dependency-cruiser's safe-regex check refuses to run the whole ruleset over it.
        pathNot: '^apps/(?:studio-)?web/features/[^/]+/(index|[^/]+/index)\\.(ts|tsx)$',
      },
    },
    {
      name: 'web-app-holds-no-components',
      severity: 'error',
      comment:
        'apps/web/app is ROUTING ONLY — no component, hook, or style may live under ' +
        'it. web-app-imports-feature-barrel-only (above) stops a page reaching INTO features/ ' +
        'the wrong way, but says nothing about a NEW satellite file created directly under app/ ' +
        'and imported locally — the old one-folder-per-route shape (page.tsx + components.tsx + ' +
        'styles.css) degraded silently exactly that way once already (388-line ' +
        'app/login/page.tsx) before this repo had a mechanism to stop it re-forming. This rule ' +
        'is that mechanism: app/ may import from app/ ONLY the Next.js reserved files that ' +
        'legitimately live there.',
      from: { path: '^apps/(?:studio-)?web/app/' },
      to: {
        path: '^apps/(?:studio-)?web/app/',
        pathNot:
          '(^|/)(layout|providers|error|loading|not-found|template)\\.tsx$|(^|/)route\\.ts$|(^|/)globals\\.css$',
      },
    },
    {
      name: 'web-page-sits-in-a-session-group',
      severity: 'error',
      comment:
        'A page lives in one of the three session groups — (door) signed-out only, (open) ' +
        'anyone, (inside) signed in with a company — and the group layout is its gate, mounted ' +
        'once. A page anywhere else under app/ has no gate: a signed-out visitor would see it. ' +
        'app/page.tsx is the redirect stub and the one page outside a group.',
      from: {
        path: '^apps/(?:studio-)?web/app/.+/page\\.tsx$',
        pathNot: '^apps/(?:studio-)?web/app/\\((door|open|inside)\\)/',
      },
      to: {},
    },
    {
      name: 'web-feature-no-cross-internals',
      severity: 'error',
      comment:
        "One feature may not reach INTO another. Import the other feature's index " +
        'barrel, or — if the thing is genuinely shared — move it to packages/ui (visual), ' +
        'packages/domain (logic) or apps/web/lib (app infrastructure).',
      // `pathNot` carries the $1 backreference, NOT a lookahead inside `path`. This mirrors the
      // proven `no-app-to-app` rule twenty lines up. A backreference inside a negative lookahead
      // is the shape that silently matches nothing — a rule on a renamed package dies of exactly
      // that class of reason, so verify this one fires (Step 3a) rather than
      // assuming it does.
      from: { path: '^apps/(?:studio-)?web/features/([^/]+)/' },
      to: {
        path: '^apps/(?:studio-)?web/features/[^/]+/.+',
        pathNot:
          '^(apps/(?:studio-)?web/features/$1/|apps/(?:studio-)?web/features/[^/]+/index\\.(ts|tsx)$)',
      },
    },
    {
      name: 'mobile-no-db',
      severity: 'error',
      comment: 'apps/mobile data access goes through repository interfaces, never packages/db',
      from: { path: '^apps/mobile/' },
      // Same two-form match as `web-no-db` above — a single-form rule is inert for the same
      // reason. The uuid subpath exemption is retired alongside web-no-db.
      to: { path: '^@raylinea/db|^packages/db/' },
    },
    {
      name: 'devices-never-compute-money',
      severity: 'error',
      comment:
        'every money figure is computed on the server. The computations live on @raylinea/domain/server, and no package a phone or a browser bundles may import it — the two apps and every shared package they carry, WHOLE: data/server is what a Next server component in apps/web imports, so a server half of a shared package is still a device path. the server apps are the only callers. Listing every device package rather than following imports matters: packages resolve through dist/, which is never followed, so a transitive rule would not see a shared package reaching the entry.',
      from: {
        path: '^(apps/(web|studio-web|mobile)|packages/(ui|studio|forms|i18n|theme|contracts|data|env))/',
      },
      // Same two-form match as `web-no-db`: the bare specifier before a build, the dist path after.
      to: { path: '^@raylinea/domain/server|^packages/domain/(src|dist)/server\\.' },
    },
    {
      name: 'roof-kernel-has-its-own-entry',
      severity: 'error',
      comment:
        'the design studio’s roof geometry (the wavefront, the faces, the shape library it hides) and its site maths (the height map, the fit, the skyline, the sunlight) are on @raylinea/domain/studio-kernel alone. The panel fill, its shade and its checker are there too, and the steel maker, its cut plan, the weight on its feet, its checker, the wind zones along a roof’s edges (`roof-zones`) and the walkways it offers with the reach they bring (`steel-walks-offers`, `steel-walks-reach`), the kilos they put on the legs (`steel-walks-loads`), and the wiring maker, the places of its inverters and the ways of its cables, what stands on each of them (`wiring-parts`), the count of the BOM (`bom-`), the maker of the drawings (`drawing-`, but for the shapes of its marks, its words, the kinds of its sheets, who a set is for, what its electrical parts are and how a kept set is known and copied) with their CAD file (`dxf-write`), the design basis report (`drawing-basis`) and the papers after the build (`drawing-handover`), but for their words, and what a server works out of the steps for them (`steps-worked`). The index is what every device bundles, the phone included, and the phone opens the studio as a page of the web app: nothing the index exports may reach the kernel, and the phone app never imports its entry. The hook that asks the kernel is on @raylinea/data/react/studio, so @raylinea/data and @raylinea/data/react, which the phone bundles, never reach it either.',
      from: {
        path: '^packages/domain/src/index\\.ts$|^packages/data/src/(index|react/index)\\.ts$|^apps/mobile/',
      },
      to: {
        path: 'polygon-clipping|^@raylinea/domain/studio-kernel|^packages/domain/(src|dist)/studio-kernel\\.|^packages/domain/src/studio/(wavefront-|roof-(faces|forms|profile|polygons|cuts|face-outline)\\.|site-(grid|plane|roof-fit|roof-reads|ground|outline|eaves|shift|skyline|sunlight|groups|read)\\.|panel-(room|fill|lay|sides|tight|way|sun|offers|work|faults|pick|stays|stand|model|winter-gap|empty-site)(-|\\.)|steel-(maker|counted|cuts|feet|faults|legs|list|holes|corners|kernel|kept|build-(does|joints|order)|walks-(loads|offers|reach))(-|\\.)|roof-zones\\.|wiring-(kernel|legs|maker|offers|stands|wall-spots|ground|lay|answer|wants|homes|box-place|board-stands|row-place|pose|parts)(-|\\.)|cable-|bom-|drawing-(?!(basis-words|build-words|built-words|copied|electric|electric-words|handover-words|joints-words|kinds|known|legs-words|marks|readers|safety-words|shop-words|steel-words|steps-words|words)\\.)|dxf-write\\.|steps-worked\\.)',
        reachable: true,
      },
    },
    {
      name: 'no-raw-http-clients',
      severity: 'error',
      comment:
        'apps/web and apps/mobile reach the API through @raylinea/data ONLY — the sole ' +
        'initClient call is packages/data/src/client/client.ts. A third-party ' +
        'HTTP client bypasses the contract, so contract drift stops being a compile error ' +
        'and becomes a runtime surprise. Complements — does NOT replace — the Biome fetch ban ' +
        'in apps/** (noRestrictedGlobals): a native fetch() via an untyped api<T>() has no ' +
        'import for a bundler graph to catch. No exemptions: the four app-local ' +
        'client files this rule once anchored were deleted (better-auth is ' +
        'banned outright by apps-never-touch-the-wire, not exempt).',
      from: {
        path: '^(apps/(web|studio-web|mobile)|packages/studio)/',
      },
      to: {
        // NO dependencyTypes filter, exactly like apps-never-touch-the-wire. None of these
        // clients is a dependency of web or mobile (undici is the api's alone, for the weather
        // sources' connect wait), so the import cannot resolve and dependency-cruiser types it
        // `unknown` — a ['npm','npm-dev'] filter drops precisely the case this rule exists to
        // catch: with the filter, an injected `import axios from 'axios'`
        // in apps/web cruises clean.
        //
        // BOTH path forms for the same reason: an unresolvable import stays a bare specifier
        // the node_modules half never sees, while an installed one resolves to
        // node_modules/.pnpm/<pkg>@<ver>/node_modules/<pkg>/… and only the first half sees it.
        path:
          '(^|/)node_modules/(axios|node-fetch|undici|superagent|got|ky)/' +
          '|^(axios|node-fetch|undici|superagent|got|ky)($|/)',
      },
    },
    {
      name: 'package-index-only',
      severity: 'error',
      comment:
        'apps reach a package ONLY through a path its package.json `exports` declares — never a deep source path. Generalises the former ui-index-only. theme is omitted deliberately: every one of its entry points is a declared subpath export. @raylinea/ui declares a `./styles.css` subpath export (resolved to `src/styles.css`) a `./print` one (`src/print.ts`, the web print parts) and a `./web` one (`src/web.ts`, what a page asks of the browser), so the three are permitted alongside index. @raylinea/i18n declares `.`, `./react` and `./rn` — `./rn` is separate because importing it installs global Intl polyfills that must never enter a web bundle. `packages/contracts/src/locale.ts` needs no subpath: it is re-exported from index, which is how `lingui.config.js` reads the language set. The `@raylinea/*/src/` arm is LOAD-BEARING, not belt-and-braces: every package restricts its `exports`, so a deep source import does NOT resolve to a file — `resolved` stays the BARE SPECIFIER and a `^packages/` regex can never match it. With only the path arms this rule was INERT in exactly the case it exists to catch (found by injection, Track 9) — the same failure mode as the old `bullmq-fenced`.',
      from: { path: '^(apps|packages/(studio|server|studio-server|jobs))/' },
      to: {
        path: [
          '^packages/ui/src/(?!index|print\\.ts$|web\\.ts$|styles\\.css$)',
          '^packages/(theme|db|domain|adapters)/src/(?!index|styles\\.css$)',
          '^packages/contracts/src/(?!index|workflows/index)',
          '^packages/data/src/(?!index|react/index|react/studio\\.ts$|server/index)',
          '^packages/i18n/src/(?!index|react/index|rn/index)',
          '^@raylinea/[^/]+/src/',
        ].join('|'),
      },
    },

    /* ---- Structure standard --------------------------------------------
     * Every rule in this file is `error`. The former `warn` tier — "a rule today's code
     * still violates, flipping to error in the slice that fixes it" — is gone: the
     * restructure landed, and a permanently-warning rule is one nobody acts on. */
    {
      name: 'db-access-in-repositories-only',
      severity: 'error',
      comment:
        'packages/db is importable ONLY by *.repository.ts (+ packages/server/src/db, scripts). Services take repositories by DI and never see a tx or a table. This is what makes "every query path is tenant-scoped" a lint result instead of a hope.',
      from: {
        path: SERVER_CODE,
        pathNot: '(\\.repository\\.ts$|^packages/server/src/db/|^apps/[^/]+/src/scripts/)',
      },
      // `@raylinea/db/uuid` is exempt: uuidv7 is a pure randomBytes helper with no
      // connection, so importing it is not database access.
      to: { path: '^packages/db/', pathNot: '(^|/)uuid\\.' },
    },
    {
      name: 'studio-side-reads-no-host-table',
      severity: 'error',
      comment:
        'the studio side and the server base under it take their tables from @raylinea/db/studio, which has no table of the product around the studio. A deal, its customer and its contacts are joined through dealRows() and dealContactRows(), or asked of dealHost() (deal.public.ts); the base asks a registry the host fills.',
      from: { path: '^packages/(server|studio-server)/src/' },
      to: { path: '^@raylinea/db$|^packages/db/(src|dist)/', pathNot: '/(studio|uuid)\\.[a-z.]+$' },
    },
    {
      name: 'drizzle-in-repositories-only',
      severity: 'error',
      comment: 'the ORM itself is fenced with the same boundary as packages/db.',
      from: {
        path: SERVER_CODE,
        pathNot: '(\\.repository\\.ts$|^packages/server/src/db/|^apps/[^/]+/src/scripts/)',
      },
      to: { dependencyTypes: ['npm'], path: '(^|/)node_modules/drizzle-orm/' },
    },
    {
      name: 'admin-pool-fenced',
      severity: 'error',
      comment:
        'the cross-tenant ADMIN pool bypasses RLS — only *.admin.repository.ts and packages/server/src/db itself may reach it. Both match forms, as web-no-db.',
      from: {
        path: SERVER_CODE,
        pathNot: '(\\.admin\\.repository\\.ts$|^packages/server/src/db/)',
      },
      to: { path: '^@raylinea/server/db/admin|^packages/server/(src|dist)/db/admin' },
    },
    {
      name: 'reference-pool-fenced',
      severity: 'error',
      comment:
        'the REFERENCE pool is the RLS-subject pool with no tenant pinned — correct for the tables no tenant owns (the market pack) and for nothing else. Only *.reference.repository.ts and packages/server/src/db itself may reach it, so an unpinned read is always in a file whose name declares it, never a stray query inside a repository that is otherwise tenant-scoped.',
      from: {
        path: SERVER_CODE,
        pathNot: '(\\.reference\\.repository\\.ts$|^packages/server/src/db/)',
      },
      to: { path: '^@raylinea/server/db/reference|^packages/server/(src|dist)/db/reference' },
    },
    {
      name: 'api-module-boundary',
      severity: 'error',
      comment:
        'a module reaches another module ONLY through its <module>.public.ts — never a service class. This is the one-change-one-file property: a service signature change cannot ripple across modules because the caller only ever saw the public surface.',
      from: { path: '^apps/(api|studio-api|worker)/src/modules/([^/]+)/' },
      to: {
        path: '^apps/[^/]+/src/modules/',
        pathNot: '(^apps/[^/]+/src/modules/$2/|\\.public\\.ts$)',
      },
    },
    {
      name: 'server-package-module-boundary',
      severity: 'error',
      comment:
        'api-module-boundary for the modules that live in the server packages: one reaches ' +
        'another only through its <module>.public.ts.',
      from: {
        path: '^packages/(server/src/(?:audit|company|file|health|market)|studio-server/src/[^/]+|jobs/src/(?!temporal/)[^/]+)/',
      },
      to: {
        path: '^packages/(server/src/(audit|company|file|health|market)|studio-server/src/[^/]+|jobs/src/(?!temporal/)[^/]+)/',
        pathNot: '(^packages/$1/|\\.public\\.ts$)',
      },
    },
    {
      name: 'common-imports-no-modules',
      severity: 'error',
      comment:
        'packages/server outside its five modules, and the temporal/ of packages/jobs, is framework plumbing beneath the modules — it may never import one. A guard that needs module behaviour depends on a PORT (token + interface in contracts) that the module implements.',
      from: {
        path: '^packages/(server/src|jobs/src/temporal)/',
        pathNot: '^packages/server/src/(audit|company|file|health|market)/',
      },
      to: {
        path: '^(apps/[^/]+/src/modules|packages/(server/src/(audit|company|file|health|market)|jobs/src/(?!temporal/)[^/]+))/',
      },
    },
    {
      name: 'workflows-are-deterministic',
      severity: 'error',
      comment:
        'A workflow file is REPLAYED from history every time a worker picks it up, so anything ' +
        'that could answer differently on a second run corrupts it. `*.workflows.ts` may ' +
        'therefore import only @temporalio/workflow and pure types — no Node builtin, no Nest, ' +
        'no database, no HTTP client, no env. This is the IMPORT half; no check ' +
        'replays a recorded history, so logic the import graph cannot see is for review. ' +
        'The activity TYPES are imported type-only from a types-file that has no runtime graph, ' +
        'which is why *.activities.types.ts is the seam and *.activities.ts is not.',
      from: { path: '\\.workflows\\.ts$' },
      to: {
        path: [
          '(^|/)node_modules/(@nestjs|drizzle-orm|axios|node-fetch|undici|got|ky|pino)/',
          '^packages/(db|env|data|ui|theme|server|studio-server)/',
          // The workflows of packages/jobs alone: its index starts a worker.
          '^packages/jobs/(src|dist)/(index|start-worker|temporal/)|^@raylinea/jobs$',
          '^@raylinea/(db|env|data|ui|theme|server|studio-server)',
          '\\.activities\\.ts$',
        ].join('|'),
      },
    },
    {
      name: 'workflows-take-no-core-modules',
      severity: 'error',
      comment:
        'The same rule as workflows-are-deterministic, for Node BUILTINS specifically. ' +
        '`dependencyTypes: core` is the one matcher that fires on `node:fs`/`node:crypto` ' +
        'whether or not @types/node is installed — the exact class of inertness that made four ' +
        'rules in this file silently match nothing (see domain-purity-no-core-modules).',
      from: { path: '\\.workflows\\.ts$' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'temporal-client-fenced',
      severity: 'error',
      comment:
        'The Temporal SDK is constructed in ONE place per kind of app — packages/server/src/temporal ' +
        'and packages/jobs/src/temporal. A feature module injects the gateway or the ' +
        'worker host; it never opens its own connection. Same shape as bullmq-fenced, and the ' +
        'same reason: a second connection is a second identity, a second reconnection policy ' +
        'and a second thing to shut down. Workflow and activity files are exempt for @temporalio ' +
        'PACKAGES they legitimately use (workflow/activity), which this pattern does not match.',
      from: {
        path: SERVER_CODE,
        pathNot: '^packages/(server|jobs)/src/temporal/',
      },
      to: {
        path: '(^|/)node_modules/@temporalio/(client|worker)/|^@temporalio/(client|worker)($|/)',
      },
    },
    {
      name: 'no-bullmq',
      severity: 'error',
      comment:
        'BullMQ is REMOVED (Track 7) — orchestration is Temporal. This replaced ' +
        '`bullmq-fenced`, which confined queue construction to processors and common/queue. ' +
        'That rule went inert the moment the packages were uninstalled: it filtered on ' +
        "dependencyTypes 'npm', and an uninstalled import resolves to nothing, so the one case " +
        'that matters — someone re-adding it — would have cruised clean. This matches BOTH the ' +
        'resolved path and the bare specifier, with no dependencyTypes filter, for exactly ' +
        'that reason. The compatibility `@raylinea/contracts/jobs` export is GONE (Track 9).',
      from: { path: '^(apps|packages)/' },
      to: {
        path: '(^|/)node_modules/(bullmq|@nestjs/bullmq)/|^(bullmq|@nestjs/bullmq)($|/)',
      },
    },
    {
      name: 'mobile-app-entry-thin',
      severity: 'error',
      comment:
        'App.tsx composes providers and renders RootNavigator — it never imports a screen. This single rule permanently stops App.tsx regrowing a hand-rolled router.',
      from: { path: '^apps/mobile/App\\.tsx$' },
      to: { path: '^apps/mobile/src/screens/' },
    },
    {
      name: 'mobile-shared-parts-are-screens-only',
      severity: 'error',
      comment:
        "apps/mobile/src/screens/shared/ holds the door's inset wrapper two phone screens share, the leave ask Branding and Proposal template share, and the boot screen's placeholder scaffold. A part both platforms draw is a packages/ui component. Only a screen may reach the folder — navigation, auth and the app entry must not, or it becomes the app's second component tree.",
      from: { path: '^apps/mobile/src/', pathNot: '^apps/mobile/src/screens/' },
      to: { path: '^apps/mobile/src/screens/shared/' },
    },
    {
      name: 'no-tests-outside-the-tests-tree',
      severity: 'error',
      comment:
        'One name, one place. A unit test is `*.test.*` under `<package>/tests/` of a package named in packages/config/unit-test-packages.json — anywhere else it is testing a layer this repo proves by running, or sitting inside src/ where the package build compiles it into dist/. Nothing runs a `*.spec.*`, so none may exist. `__tests__/` and `__mocks__/` are conventions this repo does not use. The rule judges the FILE, whatever it imports: a dependency-cruiser rule selects every module on a path by its dependents count, and "fewer than 100" is every test file, which nothing imports.',
      module: {
        path: MISPLACED_TEST,
        pathNot: '(^|/)(node_modules|dist|\\.next|ios|android)/',
        numberOfDependentsLessThan: 100,
      },
      from: {},
    },
    {
      name: 'adapters-no-domain-internals',
      severity: 'error',
      comment:
        'adapters implement ports (contracts/src/ports) and may use domain only through its index — never reach into an engine. INERT until the adapters package exists: it is created by the first module that needs a provider adapter. Kept so the rule lands with the package rather than after it.',
      from: { path: '^packages/adapters/' },
      to: { path: '^packages/domain/src/(?!index)' },
    },

    {
      name: 'web-no-env-server',
      severity: 'error',
      comment:
        "apps/web and apps/studio-web read their environment only through lib/; @raylinea/env/server is Node's reader and would put the server's variables in a browser bundle. Both forms, as web-no-db: the specifier and the on-disk path.",
      from: { path: '^apps/(?:studio-)?web/' },
      to: { path: '^@raylinea/env/server|^packages/env/(src|dist)/server' },
    },
    {
      name: 'mobile-i18n-rn-one-importer',
      severity: 'error',
      comment:
        'Only apps/mobile/src/i18n.ts imports @raylinea/i18n/rn: it installs the Hermes Intl polyfills once, before any screen formats a word.',
      from: { path: '^apps/mobile/', pathNot: '^apps/mobile/src/i18n\\.ts$' },
      to: { path: '^@raylinea/i18n/rn|^packages/i18n/(src|dist)/rn/' },
    },
    {
      name: 'mobile-no-expo',
      severity: 'error',
      comment:
        'apps/mobile is bare React Native: no expo package, and no AsyncStorage (auth tokens go through src/auth/keychain-storage.ts).',
      from: { path: '^apps/mobile/' },
      to: {
        path: '^(expo($|[-/])|@expo/|@react-native-async-storage/)|node_modules/(expo($|[-/])|@expo/|@react-native-async-storage/)',
      },
    },
    {
      name: 'ui-web-half-no-react-native',
      severity: 'error',
      comment:
        'A packages/ui file that is not a .native half never imports react-native: webpack and Turbopack would bundle it into the web, and no typecheck refuses it.',
      from: { path: '^packages/ui/src/', pathNot: '\\.native\\.tsx?$' },
      to: { path: '^react-native($|/)|node_modules/react-native/' },
    },
    {
      name: 'ui-primitives-below-components',
      severity: 'error',
      comment:
        'A primitive is built before any component, so primitives/ never imports components/.',
      from: { path: '^packages/ui/src/primitives/' },
      to: { path: '^packages/ui/src/components/' },
    },
    {
      name: 'no-web-suffix',
      severity: 'error',
      comment:
        'A web half is <Name>.tsx, never <Name>.web.tsx: Metro resolves .native.tsx ahead of .tsx with no config, while webpack and Turbopack never look for .web.* — a .web file fails at runtime.',
      from: { path: '\\.web\\.tsx?$' },
      to: {},
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    /*
     * doNotFollow vs exclude — this distinction is load-bearing, do not collapse it.
     * `exclude` deletes the module from the graph, so NO rule can ever match it;
     * `doNotFollow` keeps it as a node (rules match) but does not traverse into it.
     * node_modules and dist were previously EXCLUDED, which silently made every
     * npm-targeting rule (domain-purity-no-frameworks) and every rule aimed at a
     * dist-shipping workspace package (web-no-db, mobile-no-db, contracts-lean)
     * unable to fire — they passed because their targets were invisible, not absent.
     */
    doNotFollow: { path: '(^|/)(node_modules|dist)/' },
    exclude: {
      path: '(^|/)(\\.next|\\.turbo)/|^apps/mobile/(ios|android|vendor)/',
    },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};
