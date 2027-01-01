import {
  CAD_PLAN_READ_QUEUE,
  coastlineLoadedWorkflow,
  designPlanReadWorkflow,
  stormsLoadedWorkflow,
  stormsRefreshedWorkflow,
} from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../temporal/temporal.tokens';
import { cadPlanActivities } from './studio.activities';
import * as studioWorkflows from './studio.workflows';

/** The name check — `jobs.workflows.ts` says why a rename must fail to compile. */
type StudioWorkflowName =
  | typeof designPlanReadWorkflow.name
  | typeof stormsLoadedWorkflow.name
  | typeof stormsRefreshedWorkflow.name
  | typeof coastlineLoadedWorkflow.name;
studioWorkflows satisfies Record<StudioWorkflowName, unknown>;

/**
 * A CAD plan's read and the weather tables' loads: their steps run in the api, on this queue.
 */
export const studioWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: designPlanReadWorkflow.taskQueue,
};

/**
 * Plans read at once: one. A large DWG's reader holds hundreds of MB, beside the renders and every
 * workflow the worker also runs; a second plan waits its turn in seconds.
 */
const PLANS_AT_ONCE = 1;

/** The CAD reader's queue: only a worker app polls it, since only its image carries the reader. */
export const cadPlanWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: CAD_PLAN_READ_QUEUE,
  activities: cadPlanActivities,
  maxConcurrentActivities: PLANS_AT_ONCE,
};
