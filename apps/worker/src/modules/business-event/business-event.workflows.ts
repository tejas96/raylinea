import type {
  BusinessEventActivities,
  businessEventWorkflow,
  WorkflowInput,
  WorkflowResult,
} from '@raylinea/contracts/workflows';
import { proxyActivities } from '@temporalio/workflow';

/** DETERMINISTIC CODE — replayed from history. Its steps run in the api, beside the listeners. */
const MINUTE_MS = 60_000;
/** A listener that fails is tried for about two hours, each time after a longer wait. */
const LISTENER_ATTEMPTS = 10;

const { listenersOf } = proxyActivities<BusinessEventActivities>({
  startToCloseTimeout: '30 seconds',
});

const stepOf = (minutes: number) =>
  proxyActivities<BusinessEventActivities>({
    startToCloseTimeout: minutes * MINUTE_MS,
    retry: { maximumAttempts: LISTENER_ATTEMPTS, maximumInterval: '30 minutes' },
  }).runListener;

export async function businessEvent(
  event: WorkflowInput<typeof businessEventWorkflow>,
): Promise<WorkflowResult<typeof businessEventWorkflow>> {
  const listeners = await listenersOf(event);
  const runs = await Promise.allSettled(
    listeners.map(({ name, minutes }) => stepOf(minutes)({ ...event, listener: name })),
  );
  // Each had its tries; one that never worked still makes the run read as failed.
  const failed = runs.find((run) => run.status === 'rejected');
  if (failed !== undefined) throw failed.reason;
  return { listeners: listeners.length };
}
