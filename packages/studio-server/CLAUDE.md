# @raylinea/studio-server — the server side of the design studio and its proposals

## What lives here / what must never live here

- `src/<module>/`: `studio`, `proposals`, `customer-link`, `saved-parts`, `catalog`, `settings` and
  `deal`, each laid out as an api module is (`apps/api/CLAUDE.md` *Folder shape*). One module
  reaches another through its `<module>.public.ts`; an app reaches it as `@raylinea/studio-server/<module>`,
  and nothing deeper is exported.
- NEVER an app, and never a lead, a task, a notice or a role of the product around it.

## The deal door

The studio works for any product that keeps deals. It reads a deal through `deal/deal.public.ts`
(`dealRows()` joined with `itsDeal`, `dealInReach`, `dealOfReader`), and locks it, saves it and says
what happened through `dealHost()`, on its own transaction. Two hosts answer: Raylinea's CRM
(`apps/api/src/modules/crm/crm.deal-host.repository.ts`), which writes its tasks, history and
notices, and the separate studio's deal cards (`apps/studio-api/src/modules/deals/`).
The studio asks for rights (`may`, `mayFully`), never for a role. `studio-side-knows-no-host`,
`studio-side-reads-no-host-table` and the Biome plugin `rights-not-roles` hold this.

## What an app must give it

1. `attachDealHost(…)` and `attachCompanyPeople(…)` (`@raylinea/server/db/company-people`) before it
   starts: with no host behind the door `DealModule` stops the boot.
2. `CommonModule`, `TemporalModule`, `MarketModule` and `FileModule` of
   `@raylinea/server`, and `SessionGuard` as its guard. Where the company's own people change its colour,
   terms and payment plans, `SettingsRoutesModule` too; a product that sends them goes through
   `settings.defaults.admin.repository.ts`.
3. Two global answers: `SESSION_RESOLVER` (who is asking) and `PLAN_LIMITS` (what the plan allows).

## Traps

- The servers read this package's `dist`: an edit here changes nothing in a running one until
  `pnpm --filter @raylinea/studio-server build`; its watch then restarts by itself.
- `dealRows()` is a set made of SQL, so `select()` with no columns on it reads an empty row, and the type still shows every column → name the columns, or use `dealOfCompany`.
