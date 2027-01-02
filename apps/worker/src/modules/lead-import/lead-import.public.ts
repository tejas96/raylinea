import { leadImportWorkflow } from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../../common/temporal/temporal.tokens';
import * as bundledWorkflows from '../../worker.workflows';
import * as leadImportWorkflows from './lead-import.workflows';

/** The name check — `platform.public.ts` says why a rename must fail to compile. */
leadImportWorkflows satisfies Record<typeof leadImportWorkflow.name, unknown>;
bundledWorkflows satisfies Record<typeof leadImportWorkflow.name, unknown>;

/** The sequence alone: every step runs in the api, where the leads are. */
export const leadImportWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: leadImportWorkflow.taskQueue,
};
