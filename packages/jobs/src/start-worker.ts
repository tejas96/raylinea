import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { TemporalWorkerEnv } from '@raylinea/env';
import { Logger, LoggerModule } from 'nestjs-pino';
import {
  type TemporalWorkerRegistration,
  WORKER_SET_UP,
  type WorkerSetUp,
} from './temporal/temporal.tokens';
import { TemporalWorkerHost } from './temporal/temporal.worker';
import { builtWorkflowBundle } from './temporal/workflow-bundle';

@Module({})
class WorkerModule {}

/**
 * A worker app, whole: a NestJS standalone application context with no HTTP surface, that polls the
 * queues it is given until it is told to stop.
 *
 * `enableShutdownHooks()` is load-bearing, not hygiene: it is what turns the SIGTERM a deploy
 * sends into `TemporalWorkerHost.onApplicationShutdown`, which stops polling for new tasks and
 * drains the in-flight ones. Without it the process dies mid-activity, and an activity is
 * exactly where a side effect is half-applied.
 */
export async function startWorker({
  loadEnv,
  appDir,
  registrations,
}: {
  /** The app's own loader from `@raylinea/env/server`. */
  readonly loadEnv: () => TemporalWorkerEnv;
  /** The folder the app's `main` runs from, `dist` or `src`: its bundle is found from there. */
  readonly appDir: string;
  readonly registrations: readonly TemporalWorkerRegistration[];
}): Promise<void> {
  const env = envOrExit(loadEnv);
  const setUp: WorkerSetUp = { env, bundlePath: builtWorkflowBundle(appDir), registrations };
  const app = await NestFactory.createApplicationContext(
    {
      module: WorkerModule,
      imports: [LoggerModule.forRoot()],
      providers: [{ provide: WORKER_SET_UP, useValue: setUp }, TemporalWorkerHost],
    },
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  app
    .get(Logger)
    .log(
      `worker up — Temporal ${env.TEMPORAL_ADDRESS} namespace=${env.TEMPORAL_NAMESPACE} ` +
        `queues=${registrations.map((registration) => registration.taskQueue).join(',')}`,
    );
}

/**
 * The READ and the validation live in @raylinea/env; what a failure MEANS here is: do not boot.
 *
 * console.error, not the Nest logger: this runs before the app is made. exit(1) rather than a thrown
 * stack trace, because the operator needs the bad keys, not our call stack.
 */
function envOrExit(loadEnv: () => TemporalWorkerEnv): TemporalWorkerEnv {
  try {
    return Object.freeze(loadEnv());
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
