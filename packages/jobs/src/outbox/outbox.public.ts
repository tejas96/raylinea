import { outboxSweepWorkflow } from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../temporal/temporal.tokens';
import * as outboxWorkflows from './outbox.workflows';

/** The name check — `jobs.workflows.ts` says why a rename must fail to compile. */
outboxWorkflows satisfies Record<typeof outboxSweepWorkflow.name, unknown>;

/**
 * The workflow alone: its one step runs in the api, beside the outbox table and the gateway, so
 * this registration carries no activities and this process polls no activity task on the queue.
 */
export const outboxWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: outboxSweepWorkflow.taskQueue,
};
