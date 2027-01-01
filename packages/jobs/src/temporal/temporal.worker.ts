import { Inject, Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { Worker } from '@temporalio/worker';
import { connectToTemporal, type WorkerConnection } from './temporal.connection';
import { WORKER_SET_UP, type WorkerSetUp } from './temporal.tokens';

/**
 * The worker's lifecycle, owned by Nest so shutdown is not a `process.on` afterthought.
 *
 * GRACEFUL SHUTDOWN is the reason this is a provider rather than a script. On SIGTERM — which
 * is what a deploy sends — `shutdown()` stops polling for NEW tasks and lets the in-flight
 * ones finish. Killing the process instead does not lose the workflows (they are durable) but
 * it does abandon activities mid-effect, and an activity is exactly the place where a side
 * effect is half-applied. The deploy's stop timeout must exceed the longest activity, or the
 * platform kills what this is trying to drain.
 *
 * ONE Worker per task queue, because a task queue is a scaling and isolation boundary: a slow
 * PDF render sharing a queue with lead assignment starves it. The registrations arrive from
 * the areas, which this file never imports (`common-imports-no-modules`).
 */
@Injectable()
export class TemporalWorkerHost implements OnModuleInit, OnApplicationShutdown {
  private connection?: WorkerConnection;
  private workers: Worker[] = [];
  private running: Promise<void>[] = [];

  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, `## Traps`).
  constructor(@Inject(WORKER_SET_UP) private readonly setUp: WorkerSetUp) {}

  async onModuleInit(): Promise<void> {
    const { env, bundlePath, registrations } = this.setUp;
    this.connection = await connectToTemporal(env);

    for (const registration of registrations) {
      const worker = await Worker.create({
        connection: this.connection.connection,
        namespace: env.TEMPORAL_NAMESPACE,
        taskQueue: registration.taskQueue,
        // The pre-built artifact, never `workflowsPath`: `workflow-bundle.ts` says why.
        workflowBundle: { codePath: bundlePath },
        activities: registration.activities,
        ...(registration.maxConcurrentActivities === undefined
          ? {}
          : { maxConcurrentActivityTaskExecutions: registration.maxConcurrentActivities }),
        // Names the worker holding this queue, the first question during a bad deploy.
        identity: `${env.TEMPORAL_NAMESPACE}-worker@${env.NODE_ENV}`,
      });
      this.workers.push(worker);
      // Deliberately NOT awaited: `run()` resolves only at shutdown, so awaiting it here would
      // block Nest's init and the process would never finish booting.
      this.running.push(worker.run());
    }
  }

  /**
   * Shutdown must never THROW. A hook that throws leaves Nest's shutdown sequence unfinished,
   * the process hanging and the platform eventually killing it — abandoning exactly the
   * in-flight activities this drain exists to protect.
   *
   * `Worker.shutdown()` raises `IllegalStateError: Not running. Current state: DRAINING` if it
   * is called when a drain is already under way, which happens on a second SIGTERM or when a
   * supervisor signals the group. Only RUNNING workers are asked to stop,
   * and the call is guarded anyway — a state machine read and then acted on is a race.
   */
  async onApplicationShutdown(): Promise<void> {
    for (const worker of this.workers) {
      try {
        if (worker.getState() === 'RUNNING') worker.shutdown();
      } catch {
        // Already stopping. Nothing to do, and nothing worth failing a shutdown over.
      }
    }
    this.connection?.stopTokenRefresh();
    await Promise.allSettled(this.running);
    await this.connection?.connection.close().catch(() => undefined);
  }
}
