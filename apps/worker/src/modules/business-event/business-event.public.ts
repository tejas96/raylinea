import { businessEventWorkflow } from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../../common/temporal/temporal.tokens';
import * as bundledWorkflows from '../../worker.workflows';
import * as businessEventWorkflows from './business-event.workflows';

/** The name check — `platform.public.ts` says why a rename must fail to compile. */
businessEventWorkflows satisfies Record<typeof businessEventWorkflow.name, unknown>;
bundledWorkflows satisfies Record<typeof businessEventWorkflow.name, unknown>;

/** The sequence alone: every step runs in the api, where the modules registered their listeners. */
export const businessEventWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: businessEventWorkflow.taskQueue,
};
