import type {
  ClockActivities,
  ClockStep,
  clockWorkflow,
  WorkflowInput,
  WorkflowResult,
} from '@raylinea/contracts/workflows';
import { proxyActivities } from '@temporalio/workflow';

/** DETERMINISTIC CODE — replayed from history. Its steps run in the api, beside the jobs. */
/** How many portions run side by side: more would only queue on the api's connections. */
const SIDE_BY_SIDE = 4;

const { clockStepsDue } = proxyActivities<ClockActivities>({
  startToCloseTimeout: '1 minute',
  // Bounded: the next round asks again.
  retry: { maximumAttempts: 3 },
});

const { runClockStep } = proxyActivities<ClockActivities>({
  startToCloseTimeout: '30 minutes',
  retry: { maximumAttempts: 2 },
});

export async function clock(
  round: WorkflowInput<typeof clockWorkflow>,
): Promise<WorkflowResult<typeof clockWorkflow>> {
  const steps = await clockStepsDue(round);
  for (let at = 0; at < steps.length; at += SIDE_BY_SIDE) {
    const portion: ClockStep[] = steps.slice(at, at + SIDE_BY_SIDE);
    // A step that failed is in the api's log and is due again next round; it holds up no other.
    await Promise.allSettled(portion.map((step) => runClockStep(step)));
  }
  return { jobs: steps.length };
}
