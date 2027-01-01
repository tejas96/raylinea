import 'reflect-metadata';
import { runCommand } from '@raylinea/server/run-command';
import { AppModule } from '../app.module';
import { ProductsService } from '../modules/cards/cards.public';

/**
 * `pnpm --filter @raylinea/studio-api product:add "<name>" <web address>...` — a product that may
 * connect, with the addresses that may show the studio, and a secret key. The key is printed this one
 * time, as only its hash is kept. Run again with the same name, it adds a key beside the old one.
 */
runCommand(AppModule, async (app) => {
  const [name = '', ...addresses] = process.argv.slice(2);
  const key = await app.get(ProductsService).addKey(name, addresses, new Date());
  console.log(`${name}: this key is shown one time. Keep it on the product's server.\n${key}`);
});
