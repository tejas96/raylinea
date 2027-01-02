import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { TEMPORAL_WORKER_REGISTRATIONS } from './common/temporal/temporal.tokens';
import { TemporalWorkerHost } from './common/temporal/temporal.worker';
import { businessEventWorkerRegistration } from './modules/business-event/business-event.public';
import { clockWorkerRegistration } from './modules/clock/clock.public';
import { leadImportWorkerRegistration } from './modules/lead-import/lead-import.public';
import { outboxWorkerRegistration } from './modules/outbox/outbox.public';
import { platformWorkerRegistration } from './modules/platform/platform.public';

/**
 * Orchestration wiring — Temporal. Workflows and activities land per business area under
 * `src/modules/<area>/`. A module never constructs its own connection: the host below owns the
 * single one (`temporal-client-fenced`).
 */
@Module({
  imports: [LoggerModule.forRoot()],
  providers: [
    // The ROOT composes: it is the one file allowed to know which business areas exist, so
    // `common/` stays beneath the modules and a new area is one line here plus its own folder.
    {
      provide: TEMPORAL_WORKER_REGISTRATIONS,
      useValue: [
        platformWorkerRegistration,
        outboxWorkerRegistration,
        businessEventWorkerRegistration,
        clockWorkerRegistration,
        leadImportWorkerRegistration,
      ],
    },
    TemporalWorkerHost,
  ],
})
export class WorkerModule {}
