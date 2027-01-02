# @raylinea/studio-api — the separate studio's own server

It mounts the server code that Raylinea's api mounts too (`packages/server`, `packages/studio-server`)
and has six modules of its own in place of the CRM, the sign-in and the plans. How a route, a service
and a repository are written is in `apps/api/CLAUDE.md` *Local conventions*; it holds here too.

```
src/app.ts · main.ts      createApp() is the one boot path; main.ts listens
src/modules/cards/        what a product sends: a company with its people, its proposal defaults, a deal, a person who asks for a token
src/modules/reads/        what a product reads back: a deal, a design, a proposal, and their files; it writes nothing
src/modules/session/      makes and reads that token; AccessGuard holds the two rights and the pause
src/modules/deals/        the DealHost of a product's deals: the deal cards behind the studio's door
src/modules/company/      who a person is, for the shared code that asks
src/modules/usage/        the usage ledger's one step; the studio has no plans and no limits
src/scripts/              publish-rules (the country rules and the catalog) · add-product (a product's key)
```

## Commands

```
pnpm --filter @raylinea/studio-api dev | build | typecheck   # API_PORT 8085
pnpm --filter @raylinea/studio-api publish:rules             # at each release
pnpm --filter @raylinea/studio-api product:add "<name>" [<website that may show the studio>...]   # shows the key one time
```

## Local conventions

- **Two kinds of caller, never mixed.** A product's server sends its secret key and calls `/v1/…` only.
  A person sends a 15-minute token and calls the rest. No cookie.
- **Two rights only:** editor and viewer. There is no role. `AccessGuard` refuses every route that is
  not a `GET` to a viewer and to a paused company, unless the route is on one of its two lists.
- **A card tells the whole of a company or a deal.** An older card number is ignored, and the answer
  says which number the studio holds. Only the facts that differ from the LAST card are written, so
  what a person changed in the studio stays. The proposal defaults have a number of their own, and
  each call replaces them all.
- A lead, a project, a bill, the team, an invitation or a notice has no route here: 404.
- It reads `.env.local`, then `.env.studio.local`, which holds only what differs (`.env.example`).
