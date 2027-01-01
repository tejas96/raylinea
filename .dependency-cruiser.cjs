/**
 * Layer rules from CLAUDE.md, enforced as config-as-code.
 * Dependency direction: a web app → packages/data → packages/contracts → packages/domain. apps/{api,worker} skip data and reach contracts directly — data is the
 * FRONTEND SDK, and the server implements the contract rather than consuming it.
 * packages/domain is pure TS — it imports nothing from db/api/ui/react/nest.
 * Do not weaken these rules; a needed new edge is a conscious decision + commit note.
 *
 * A rule here is only real once you have injected the violation it names and watched it
 * fail. Match the RESOLVED node_modules path for installed packages AND the bare specifier
 * for ones the importer does not declare — a pattern covering only one form is inert in
 * exactly the case it exists to catch.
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

/* A web app of the product: any app but the two servers and the website, which has its own rules.
 * Its folders are app/ (routes), features/ (screens) and lib/ (what the app itself needs). */
const WEB_APP = '^apps/(?!api/|worker/|site/)[^/]+/';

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
        'types are installed. Isomorphic means it runs in a browser too.',
      from: { path: '^packages/domain/' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'domain-purity-no-layers',
      severity: 'error',
      comment:
        'packages/domain is pure isomorphic TS: no db, no contracts, no apps, no ui (packages/domain/CLAUDE.md)',
      from: { path: '^packages/domain/' },
      to: {
        path: '^(packages/(db|contracts|ui|i18n|theme|data|env)|apps)/',
      },
    },
    {
      name: 'domain-purity-no-frameworks',
      severity: 'error',
      comment:
        'domain may not import NestJS, React, zustand, fetch clients or storage (packages/domain/CLAUDE.md)',
      from: { path: '^packages/domain/' },
      to: {
        // 'npm-dev' is included on purpose: this package ships SOURCE (main → src/index.ts),
        // so a devDependency import reaches consumers exactly like a production one. With 'npm'
        // alone a react devDependency import passes the cruise clean.
        dependencyTypes: ['npm', 'npm-dev'],
        // pnpm resolves to node_modules/.pnpm/<pkg>@<ver>_<hash>/node_modules/<pkg>/… —
        // a bare '^react' anchor never matches. Always anchor on the node_modules segment.
        path: '(^|/)node_modules/(@nestjs|react|react-dom|zustand|axios|drizzle-orm)/',
      },
    },
    {
      name: 'contracts-lean',
      severity: 'error',
      comment: 'contracts depend on zod/ts-rest/domain types only — never db or apps',
      from: { path: '^packages/contracts/' },
      to: { path: '^(packages/(db|ui)|apps)/' },
    },
    {
      name: 'db-no-upward',
      severity: 'error',
      comment: 'db never imports contracts, ui or apps',
      from: { path: '^packages/db/' },
      to: { path: '^(packages/(contracts|ui)|apps)/' },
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
        path: ['^@raylinea/(db|ui|theme|i18n)', '^(packages/(db|ui|theme|i18n)|apps)/'].join('|'),
      },
    },
    {
      name: 'data-core-is-framework-free',
      severity: 'error',
      comment:
        'React Query is an ADAPTER over the repositories, confined to packages/data/src/react. Repositories that know no framework are what let the query library be replaced without touching a repository or a screen. The boundary is a DIRECTORY prefix on purpose — a filename pattern would rot.',
      from: {
        path: '^packages/data/src/',
        pathNot: '^packages/data/src/react/',
      },
      /*
       * Matches the RESOLVED node_modules path, like `no-raw-http-clients` below — not the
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
        'Screens reach the network through @raylinea/data and nothing else. One screen calling the ts-rest client directly "just this once" is how a layered data architecture erodes — so it is a build failure, not a review note. initClient is called exactly ONCE in this repository, in packages/data/src/client/client.ts.',
      from: { path: WEB_APP },
      /*
       * BOTH forms on purpose. The package is not in an app's manifest, so an import
       * resolves to nothing and appears in the graph as the bare specifier — that is the
       * `^@ts-rest/` half. One added to a manifest resolves to a real file
       * instead, which only the node_modules half catches.
       */
      to: {
        path: '(^|/)node_modules/@ts-rest/|^@ts-rest/',
      },
    },
    {
      name: 'theme-standalone',
      severity: 'error',
      comment: 'theme holds every visual value and depends on nothing in the workspace.',
      from: { path: '^packages/theme/' },
      // `[^/]+` after the lookahead is load-bearing: without it the pattern demands
      // `packages//` and matches nothing. It lists no package names, so it also holds for a
      // package that does not exist yet. Both forms, as data-lean. @raylinea/config is a
      // tsconfig preset — resolved by `extends`, never imported — so it needs no exemption.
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
      comment: 'a web app is frontend only — no direct db access, everything through contracts',
      from: { path: WEB_APP },
      /*
       * BOTH the bare workspace specifier and the on-disk path. A web app does not declare
       * @raylinea/db, so an import of it CANNOT resolve and sits in the graph as the
       * literal string `@raylinea/db` — a `^packages/db/` pattern never sees it, and a rule
       * written with only that pattern is inert.
       */
      to: { path: '^@raylinea/db|^packages/db/' },
    },
    {
      name: 'server-no-i18n-frontend-entries',
      severity: 'error',
      comment:
        "apps/api and apps/worker take @raylinea/i18n's React-free root alone — a notification's words rendered when it is written. ./react is the frontend's provider and hooks, which does not belong in a server. Both forms, as web-no-db: the specifier and the on-disk path.",
      from: { path: '^apps/(api|worker)/' },
      to: { path: '^@raylinea/i18n/react|^packages/i18n/(src|dist)/react/' },
    },
    {
      name: 'web-app-imports-feature-barrel-only',
      severity: 'error',
      comment:
        'A web app’s app/ is ROUTING ONLY. A page may import a feature through its ' +
        'index barrel, or through a SCREEN barrel one level down — never a deep path into the ' +
        'feature. A deep import re-creates the scattering the feature folder exists to remove, ' +
        'and makes the barrel a lie. The screen barrel is not a loophole, it is required: a ' +
        "barrel that re-exports both a Server Component and a 'use client' screen puts the " +
        "client one's whole chunk into every page reaching the barrel, " +
        'and no tree-shaking removes it. Two levels only — ' +
        '`<feature>/index` and `<feature>/<screen>/index`; `<screen>/components/index` and ' +
        'anything deeper stay internal.',
      from: { path: `${WEB_APP}app/` },
      to: {
        path: `${WEB_APP}features/([^/]+)/.+`,
        // Alternation, NOT `([^/]+/)?index` — a `+` nested inside a `?` is star-height 2 and
        // dependency-cruiser's safe-regex check refuses to run the whole ruleset over it.
        pathNot: `${WEB_APP}features/[^/]+/(index|[^/]+/index)\\.(ts|tsx)$`,
      },
    },
    {
      name: 'web-app-holds-no-components',
      severity: 'error',
      comment:
        'A web app’s app/ is ROUTING ONLY — no component, hook, or style may live under ' +
        'it. web-app-imports-feature-barrel-only (above) stops a page reaching INTO features/ ' +
        'the wrong way, but says nothing about a NEW satellite file created directly under app/ ' +
        'and imported locally. app/ may import from app/ ONLY the Next.js reserved files that ' +
        'legitimately live there.',
      from: { path: `${WEB_APP}app/` },
      to: {
        path: `${WEB_APP}app/`,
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
        path: `${WEB_APP}app/.+/page\\.tsx$`,
        pathNot: `${WEB_APP}app/\\((door|open|inside)\\)/`,
      },
      to: {},
    },
    {
      name: 'web-feature-no-cross-internals',
      severity: 'error',
      comment:
        "One feature may not reach INTO another. Import the other feature's index " +
        'barrel, or — if the thing is genuinely shared — move it to packages/ui (visual), ' +
        'packages/domain (logic) or the app’s own lib/ (app infrastructure).',
      // `pathNot` carries the $1 backreference, NOT a lookahead inside `path`: a backreference
      // inside a negative lookahead silently matches nothing.
      from: { path: `${WEB_APP}features/([^/]+)/` },
      to: {
        path: `${WEB_APP}features/[^/]+/.+`,
        pathNot: `${WEB_APP}features/($1/|[^/]+/index\\.(ts|tsx)$)`,
      },
    },
    {
      name: 'no-raw-http-clients',
      severity: 'error',
      comment:
        'A web app reaches the API through @raylinea/data ONLY — the sole ' +
        'initClient call is packages/data/src/client/client.ts. A third-party ' +
        'HTTP client bypasses the contract, so contract drift stops being a compile error ' +
        'and becomes a runtime surprise. Complements — does NOT replace — the Biome fetch ban ' +
        'in apps/** (noRestrictedGlobals): a native fetch() has no import for a bundler graph ' +
        'to catch. No exemptions.',
      from: {
        path: WEB_APP,
      },
      to: {
        // NO dependencyTypes filter, exactly like apps-never-touch-the-wire. None of these
        // clients is a dependency here, so the import cannot resolve and dependency-cruiser types it
        // `unknown` — a ['npm','npm-dev'] filter drops precisely the case this rule exists to
        // catch: with the filter, an injected `import axios from 'axios'`
        // in a web app cruises clean.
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
        'apps reach a package ONLY through a path its package.json `exports` declares — never a deep source path. theme is omitted: every one of its entry points is a declared subpath export. The `@raylinea/*/src/` arm is LOAD-BEARING: every package restricts its `exports`, so a deep source import does NOT resolve to a file — it stays the BARE SPECIFIER, which a `^packages/` regex can never match.',
      from: { path: '^apps/' },
      to: {
        path: [
          '^packages/ui/src/(?!index|styles\\.css$|tailwind\\.css$)',
          '^packages/(theme|db|domain)/src/(?!index)',
          '^packages/contracts/src/(?!index|workflows/index)',
          '^packages/data/src/(?!index|react/index)',
          '^packages/i18n/src/(?!index|react/index)',
          '^@raylinea/[^/]+/src/',
        ].join('|'),
      },
    },

    /* ---- Structure standard --------------------------------------------
     * Every rule in this file is `error`: a permanently-warning rule is one nobody acts on. */
    {
      name: 'db-access-in-repositories-only',
      severity: 'error',
      comment:
        'packages/db is importable ONLY by *.repository.ts (+ common/db, scripts). Services take repositories by DI and never see a tx or a table. This is what makes "every query path is tenant-scoped" a lint result instead of a hope.',
      from: {
        path: '^apps/(api|worker)/src/',
        pathNot: '(\\.repository\\.ts$|^apps/[^/]+/src/common/db/|^apps/[^/]+/src/scripts/)',
      },
      // `@raylinea/db/uuid` is exempt: uuidv7 is a pure randomBytes helper with no
      // connection, so importing it is not database access.
      to: { path: '^packages/db/', pathNot: '(^|/)uuid\\.' },
    },
    {
      name: 'drizzle-in-repositories-only',
      severity: 'error',
      comment: 'the ORM itself is fenced with the same boundary as packages/db.',
      from: {
        path: '^apps/(api|worker)/src/',
        pathNot: '(\\.repository\\.ts$|^apps/[^/]+/src/common/db/|^apps/[^/]+/src/scripts/)',
      },
      to: { dependencyTypes: ['npm'], path: '(^|/)node_modules/drizzle-orm/' },
    },
    {
      name: 'admin-pool-fenced',
      severity: 'error',
      comment:
        'the cross-tenant ADMIN pool bypasses RLS — only *.admin.repository.ts and common/db itself may reach it.',
      from: {
        path: '^apps/',
        pathNot: '(\\.admin\\.repository\\.ts$|^apps/[^/]+/src/common/db/)',
      },
      to: { path: '^apps/[^/]+/src/common/db/admin' },
    },
    {
      name: 'reference-pool-fenced',
      severity: 'error',
      comment:
        'the REFERENCE pool is the RLS-subject pool with no tenant pinned — correct for the tables no tenant owns (the market pack) and for nothing else. Only *.reference.repository.ts and common/db itself may reach it, so an unpinned read is always in a file whose name declares it, never a stray query inside a repository that is otherwise tenant-scoped.',
      from: {
        path: '^apps/',
        pathNot: '(\\.reference\\.repository\\.ts$|^apps/[^/]+/src/common/db/)',
      },
      to: { path: '^apps/[^/]+/src/common/db/reference' },
    },
    {
      name: 'api-module-boundary',
      severity: 'error',
      comment:
        'a module reaches another module ONLY through its <module>.public.ts — never a service class. This is the one-change-one-file property: a service signature change cannot ripple across modules because the caller only ever saw the public surface.',
      from: { path: '^apps/(api|worker)/src/modules/([^/]+)/' },
      to: {
        path: '^apps/[^/]+/src/modules/',
        pathNot: '(^apps/[^/]+/src/modules/$2/|\\.public\\.ts$)',
      },
    },
    {
      name: 'common-imports-no-modules',
      severity: 'error',
      comment:
        'common/ is framework plumbing beneath the modules — it may never import one. A guard that needs module behaviour depends on a PORT (token + interface in contracts) that the module implements.',
      from: { path: '^apps/(api|worker)/src/common/' },
      to: { path: '^apps/[^/]+/src/modules/' },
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
          '^(packages/(db|env|data|ui|theme)|apps/[^/]+/src/(config|common))/',
          '^@raylinea/(db|env|data|ui|theme)',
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
        'whether or not @types/node is installed (see domain-purity-no-core-modules).',
      from: { path: '\\.workflows\\.ts$' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'temporal-client-fenced',
      severity: 'error',
      comment:
        'The Temporal SDK is constructed in ONE place per app — apps/api/src/common/temporal ' +
        'and apps/worker/src/common/temporal. A feature module injects the gateway or the ' +
        'worker host; it never opens its own connection: a second connection is a second identity, a second reconnection policy ' +
        'and a second thing to shut down. Workflow and activity files are exempt for @temporalio ' +
        'PACKAGES they legitimately use (workflow/activity), which this pattern does not match.',
      from: {
        path: '^apps/(api|worker)/src/',
        pathNot: '^apps/[^/]+/src/common/temporal/',
      },
      to: { path: '(^|/)node_modules/@temporalio/(client|worker)/' },
    },
    {
      name: 'no-tests-outside-the-tests-tree',
      severity: 'error',
      comment:
        'One name, one place. A unit test is `*.test.*` under `<package>/tests/` of a package named in packages/config/unit-test-packages.json — anywhere else it is testing a layer this repo proves by running, or sitting inside src/ where the package build compiles it into dist/. Nothing runs a `*.spec.*`, so none may exist. `__tests__/` and `__mocks__/` are conventions this repo does not use. The rule judges the FILE, whatever it imports: a dependency-cruiser rule selects every module on a path by its dependents count, and "fewer than 100" is every test file, which nothing imports.',
      module: {
        path: MISPLACED_TEST,
        pathNot: '(^|/)(node_modules|dist|\\.next)/',
        numberOfDependentsLessThan: 100,
      },
      from: {},
    },

    {
      name: 'web-no-env-server',
      severity: 'error',
      comment:
        "a web app reads its environment only through lib/env.ts; @raylinea/env/server is Node's reader and would put the server's variables in a browser bundle. Both forms, as web-no-db: the specifier and the on-disk path.",
      from: { path: WEB_APP },
      to: { path: '^@raylinea/env/server|^packages/env/(src|dist)/server' },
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
        'A component is <Name>.tsx, never <Name>.web.tsx: webpack and Turbopack never look for .web.*, so a .web file fails at runtime.',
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
     * dist-shipping workspace package (web-no-db, contracts-lean)
     * unable to fire — they passed because their targets were invisible, not absent.
     */
    doNotFollow: { path: '(^|/)(node_modules|dist)/' },
    exclude: {
      path: '(^|/)(\\.next|\\.turbo)/',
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
