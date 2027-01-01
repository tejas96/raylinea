import { catalogWorkerRegistration } from './catalog/catalog.public';
import {
  documentRenderWorkerRegistration,
  proposalDocumentWorkerRegistration,
} from './documents/documents.public';
import { outboxWorkerRegistration } from './outbox/outbox.public';
import { cadPlanWorkerRegistration, studioWorkerRegistration } from './studio/studio.public';
import type { TemporalWorkerRegistration } from './temporal/temporal.tokens';
import { usageWorkerRegistration } from './usage/usage.public';

export { startWorker } from './start-worker';
export type { TemporalWorkerRegistration } from './temporal/temporal.tokens';

/** The queues the studio's work runs on. A worker polls all of them, beside its product's own. */
export const studioJobs: readonly TemporalWorkerRegistration[] = [
  outboxWorkerRegistration,
  catalogWorkerRegistration,
  proposalDocumentWorkerRegistration,
  documentRenderWorkerRegistration,
  usageWorkerRegistration,
  studioWorkerRegistration,
  cadPlanWorkerRegistration,
];
