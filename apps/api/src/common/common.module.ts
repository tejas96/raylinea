import { Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerErrorInterceptor } from 'nestjs-pino';
import { AccessGuard } from './auth/access.guard';
import { CreationReplies } from './creation-key';
import { dbProviders, dbProviderTokens } from './db/db.providers';
import { EnvelopeExceptionFilter } from './filters/envelope-exception.filter';

/**
 * Cross-cutting plumbing, registered DECLARATIVELY — `main.ts` is bootstrap only, so a
 * filter/interceptor can inject dependencies and nothing is wired imperatively behind
 * Nest's back.
 */
@Global()
@Module({
  providers: [
    ...dbProviders,
    CreationReplies,
    { provide: APP_GUARD, useClass: AccessGuard },
    { provide: APP_FILTER, useClass: EnvelopeExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggerErrorInterceptor },
  ],
  // Repositories across every module inject the pools; nothing else should. A create route answers a
  // retried send through `CreationReplies`.
  exports: [...dbProviderTokens, CreationReplies],
})
export class CommonModule {}
