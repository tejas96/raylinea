import { clockWorkflow } from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../../common/temporal/temporal.tokens';
import * as bundledWorkflows from '../../worker.workflows';
import * as clockWorkflows from './clock.workflows';

/** The name check — `platform.public.ts` says why a rename must fail to compile. */
clockWorkflows satisfies Record<typeof clockWorkflow.name, unknown>;
bundledWorkflows satisfies Record<typeof clockWorkflow.name, unknown>;

/** The sequence alone: the jobs run in the api, and the api makes the schedules. */
export const clockWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: clockWorkflow.taskQueue,
};
