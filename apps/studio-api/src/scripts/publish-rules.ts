import 'reflect-metadata';
import { runCommand } from '@raylinea/server/run-command';
import { publishCountryRules } from '@raylinea/studio-server/catalog';
import { AppModule } from '../app.module';

/** `pnpm --filter @raylinea/studio-api publish:rules` — the country's rules and its catalog; no plan prices. */
runCommand(AppModule, async (app) => {
  for (const line of await publishCountryRules(app, new Date())) console.log(line);
});
