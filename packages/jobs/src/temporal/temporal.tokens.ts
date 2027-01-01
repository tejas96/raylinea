import type { TaskQueue } from '@raylinea/contracts/workflows';
import type { TemporalWorkerEnv } from '@raylinea/env';

/**
 * What an area hands the worker host, so that the host never imports one: a new area is its own folder
 * and one line where the worker is put together.
 */
export interface TemporalWorkerRegistration {
  readonly taskQueue: TaskQueue;
  /**
   * The activity implementations for this queue — absent when the queue's steps run in the api
   * beside their data (the outbox sweep, the catalog import): this process then holds the workflow
   * alone and polls no activity task.
   *
   * `object` is what the SDK itself accepts, and narrowing it here would be a lie dressed as
   * safety: the real check is that each module's activities object is declared
   * `: <Module>Activities`, and that the workflow proxies THAT SAME interface. Forcing a
   * narrower shape here only produced an unsound `as` at the one call site.
   */
  readonly activities?: object;
  /**
   * How many of this queue's steps one process runs at once; absent, the SDK's default. Set it
   * where a step is heavy — a render holds a Chromium page of hundreds of MB — so a burst queues
   * at Temporal instead of running the process out of memory.
   */
  readonly maxConcurrentActivities?: number;
}

/** What a worker app is started with (`start-worker.ts`). */
export interface WorkerSetUp {
  readonly env: TemporalWorkerEnv;
  /** The app's own pre-built bundle, known to be there. */
  readonly bundlePath: string;
  /** One for each queue: a second one for the same queue is a second worker polling it. */
  readonly registrations: readonly TemporalWorkerRegistration[];
}

export const WORKER_SET_UP = Symbol.for('raylinea.WorkerSetUp');
