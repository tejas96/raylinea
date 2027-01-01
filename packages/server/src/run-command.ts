import type { INestApplicationContext, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { redactCredentials } from './redact-credentials';

/**
 * A command on the application context that the server itself runs, so its writes go through their own
 * modules and no second wiring exists.
 *
 * `abortOnError: false` is what lets a failure be SEEN. Nest's default is to log a boot error through
 * its own logger and exit, and `logger: false` sends that log nowhere. The logger stays off because it
 * does not redact: a driver puts the connection string in its own message, password and all, and a
 * command's stderr is what an operator pastes into a chat window. So only the message is printed, redacted.
 */
export function runCommand(
  appModule: Type,
  work: (app: INestApplicationContext) => Promise<void>,
): void {
  const run = async () => {
    const app = await NestFactory.createApplicationContext(appModule, {
      logger: false,
      abortOnError: false,
    });
    try {
      await work(app);
    } finally {
      await app.close();
    }
  };
  run().catch((error: unknown) => {
    console.error(redactCredentials(error instanceof Error ? error.message : String(error)));
    process.exit(1);
  });
}
