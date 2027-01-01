/**
 * `@raylinea/contracts/workflows` — the Temporal message surface.
 *
 * A SEPARATE entry point from `.`: this is a process-to-process contract between the API and
 * the worker, not part of the HTTP API, and it must never reach the OpenAPI artifact or a
 * frontend bundle. `package-index-only` names it explicitly; nothing else in the tree may be
 * imported.
 */

export type {
  InviteMessageActivities,
  InviteMessageStepInput,
  InviteMessageStepResult,
} from './invite-message';
export { inviteMessageWorkflow } from './invite-message';
export type { NotificationHorizonPurgeActivities } from './notification-horizon-purge';
export {
  NOTIFICATION_HORIZON_PURGE_SCHEDULE_ID,
  notificationHorizonPurgeWorkflow,
} from './notification-horizon-purge';
export type { OutboxActivities } from './outbox';
export {
  OUTBOX_SWEEP_SCHEDULE_ID,
  OUTBOX_WORKFLOW_NAMES,
  outboxSweepWorkflow,
  outboxWorkflowNamed,
} from './outbox';
export { platformHealthcheckWorkflow } from './platform';
export type {
  TaskQueue,
  WorkflowDefinition,
  WorkflowInput,
  WorkflowResult,
} from './registry';
export { defineWorkflow, TASK_QUEUES } from './registry';
