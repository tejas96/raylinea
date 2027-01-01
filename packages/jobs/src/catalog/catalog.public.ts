import { catalogImportWorkflow } from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../temporal/temporal.tokens';
import * as catalogWorkflows from './catalog.workflows';

/** The name check — `jobs.workflows.ts` says why a rename must fail to compile. */
catalogWorkflows satisfies Record<typeof catalogImportWorkflow.name, unknown>;

/**
 * The workflow alone: its steps run in the api, beside the catalog's tables, so this registration
 * carries no activities and this process polls no activity task on the queue.
 */
export const catalogWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: catalogImportWorkflow.taskQueue,
};
