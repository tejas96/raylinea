import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ALL_PACKS } from '@raylinea/domain/packs';
import { AppModule } from '../app.module';
import { MarketPackService, type PublishOutcome } from '../modules/market/market.public';
import { redactCredentials } from './redact-credentials';

/**
 * `pnpm --filter @raylinea/api pack:publish` — publishes the typed pack of every market as the
 * next revision there: revision 1 on an empty market, the next number when the literal
 * differs from the stored row, nothing when it does not. A rate change is this command, not a
 * deploy. It boots the application context the API itself runs, so the write takes the admin path
 * through its own module and no second wiring exists.
 */
function describe(market: string, { current, written }: PublishOutcome): string {
  if (written === null) {
    const revision = current === null ? 'none' : String(current.revision);
    return `${market}: no difference from revision ${revision}; nothing written`;
  }
  const seeded = current === null ? ' (the seed)' : '';
  return `${market}: published revision ${written.revision}${seeded} at ${written.publishedAt}`;
}

async function main(): Promise<void> {
  /*
   * `abortOnError: false` is what lets the failure be SEEN. Nest's default is to log a boot
   * error through its own logger and exit — and `logger: false` sends that log nowhere, so the
   * command died with an empty stdout AND an empty stderr, telling an operator nothing at all.
   * Throwing instead hands the error to the handler below, which is the one that redacts the
   * connection string. The logger stays off for exactly that reason: Nest's own writer does not
   * redact, and a command's stderr is what an operator pastes into a chat window.
   */
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    const now = new Date();
    for (const pack of ALL_PACKS) {
      const outcome = await app.get(MarketPackService).publish(pack, now.toISOString());
      console.log(describe(pack.market, outcome));
    }
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  /*
   * The MESSAGE, redacted — never the error object. A Postgres driver puts the connection string
   * in its own message, password and all, and a command's stderr is exactly what an operator
   * pastes into a chat window when asking for help. The stack goes with it: it names this file,
   * which the message above already says.
   */
  console.error(redactCredentials(error instanceof Error ? error.message : String(error)));
  process.exit(1);
});
