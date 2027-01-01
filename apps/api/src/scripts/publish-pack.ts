import 'reflect-metadata';
import { IN_PACK } from '@raylinea/domain';
import { MarketPackService } from '@raylinea/server/market';
import { runCommand } from '@raylinea/server/run-command';
import { publishCountryRules } from '@raylinea/studio-server/catalog';
import { AppModule } from '../app.module';
import { PlanPriceService } from '../modules/billing/billing.public';

/**
 * `pnpm --filter @raylinea/api pack:publish` — the country's rules and its catalog
 * (`publishCountryRules`), then the plan prices and their gateway plan objects: one per sold tier and
 * cycle whose collected amount changed, none on a repeat run.
 */
runCommand(AppModule, async (app) => {
  const now = new Date();
  for (const line of await publishCountryRules(app, now)) console.log(line);
  // The stored pack, so each plan price pins the revision it was first sold in.
  const stored = await app.get(MarketPackService).currentPackOf(IN_PACK.market);
  const prices = await app.get(PlanPriceService).sync(stored, now.getTime());
  console.log(`IN plan prices: ${prices.written} written`);
});
