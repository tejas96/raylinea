import type {
  LeadImportActivities,
  LeadImportResult,
  leadImportWorkflow,
  WorkflowInput,
} from '@raylinea/contracts/workflows';
import { proxyActivities } from '@temporalio/workflow';

/** DETERMINISTIC CODE — replayed from history. Its steps run in the api, beside the leads. */
const { runLeadImportRound } = proxyActivities<LeadImportActivities>({
  startToCloseTimeout: '5 minutes',
  // Somebody looks at the screen and waits: a round that fails again and again is said soon.
  retry: { maximumAttempts: 4, maximumInterval: '10 seconds' },
});
const { failLeadImport } = proxyActivities<LeadImportActivities>({
  startToCloseTimeout: '30 seconds',
});

export async function leadImport(
  step: WorkflowInput<typeof leadImportWorkflow>,
): Promise<LeadImportResult> {
  let rounds = 0;
  try {
    for (let isDone = false; !isDone; rounds += 1) ({ isDone } = await runLeadImportRound(step));
  } catch (error) {
    await failLeadImport(step);
    throw error;
  }
  return { rounds };
}
