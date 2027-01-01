import { TemporalActivityHost } from '@raylinea/server/temporal/temporal.activity-host';
import { createApp } from './app';
import { ENV } from './env';

/** As Raylinea's: build the app, listen, then host the workflow steps of the studio's own job space. */
async function bootstrap() {
  const app = await createApp();
  await app.listen(ENV.API_PORT, '0.0.0.0');
  app.get(TemporalActivityHost).start();
}

void bootstrap();
