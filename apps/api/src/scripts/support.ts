import 'reflect-metadata';
import { parseArgs } from 'node:util';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { OutboxDispatcher } from '../common/temporal/outbox.dispatcher';
import { SupportAdminRepository } from '../modules/support/support.public';
import { redactCredentials } from './redact-credentials';

/**
 * `pnpm --filter @raylinea/api support`: what people wrote and nobody answered yet. With
 * `--answer <id> --text "..."` one gets its answer, and the person a notice.
 */
async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { answer: { type: 'string' }, text: { type: 'string' } },
  });
  const text = values.text?.trim() ?? '';
  if (values.answer !== undefined && text === '') throw new Error('--text takes the answer');
  // `abortOnError: false` hands a failed start to the handler below, which redacts it.
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    const messages = app.get(SupportAdminRepository, { strict: false });
    if (values.answer === undefined) {
      const open = await messages.listOpen();
      for (const { sentAt, ...message } of open) {
        console.log(JSON.stringify({ ...message, sentAt: sentAt.toISOString() }, null, 2));
      }
      console.log(`${open.length} without an answer`);
      return;
    }
    const waiting = await messages.answer(values.answer, text);
    if (waiting === null) throw new Error('no message with that id waits for an answer');
    const dispatcher = app.get(OutboxDispatcher, { strict: false });
    for (const id of waiting) await dispatcher.dispatchNow(id);
    console.log('answered');
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(redactCredentials(error instanceof Error ? error.message : String(error)));
  process.exit(1);
});
