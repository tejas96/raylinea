import type { NotificationHorizonPurgeActivities } from '@raylinea/contracts/workflows';
import { proxyActivities } from '@temporalio/workflow';

/**
 * DETERMINISTIC CODE — replayed from history (`platform.workflows.ts` says what that forbids).
 *
 * The notification job. Its step is typed against the contract, type-only: it runs in the api,
 * beside the notification table, and this process never loads it.
 */

const { purgeNotificationsPastHorizon } = proxyActivities<NotificationHorizonPurgeActivities>({
  // A run deletes a bounded number of batches; past this it is stuck.
  startToCloseTimeout: '10 minutes',
  // Bounded: tomorrow's run deletes whatever this one left.
  retry: { maximumAttempts: 3 },
});

/** The notices past the centre's horizon. The exported name IS the workflow type. */
export async function notificationHorizonPurge(): Promise<{ purged: number }> {
  return purgeNotificationsPastHorizon();
}
