import { notificationHorizonPurgeWorkflow } from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../../common/temporal/temporal.tokens';
import * as bundledWorkflows from '../../worker.workflows';
import * as notificationWorkflows from './notification.workflows';

/** The name check — `platform.public.ts` says why a rename must fail to compile. */
notificationWorkflows satisfies Record<typeof notificationHorizonPurgeWorkflow.name, unknown>;
// And the bundle's one entry re-exports it: an area left out there starts, then fails every task.
bundledWorkflows satisfies Record<typeof notificationHorizonPurgeWorkflow.name, unknown>;

/**
 * The notification job's workflow alone, on its queue: its step runs in the api, beside the
 * notification table, so this registration carries no activities and this process polls no
 * activity task on the queue.
 */
export const notificationWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: notificationHorizonPurgeWorkflow.taskQueue,
};
