import {
  DOCUMENT_RENDER_QUEUE,
  type designPaperWorkflow,
  type designSheetWorkflow,
  proposalDocumentWorkflow,
} from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '../temporal/temporal.tokens';
import { documentRenderActivities } from './documents.activities';
import * as documentsWorkflows from './documents.workflows';

/** The name check — `jobs.workflows.ts` says why a rename must fail to compile. */
documentsWorkflows satisfies Record<
  | typeof proposalDocumentWorkflow.name
  | typeof designPaperWorkflow.name
  | typeof designSheetWorkflow.name,
  unknown
>;

/**
 * A proposal version's PDF: its steps run in the api, beside the version. A design's papers are on the
 * studio's queue. A product with jobs of its own on this queue adds no second registration for it.
 */
export const proposalDocumentWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: proposalDocumentWorkflow.taskQueue,
};

/**
 * Renders one machine runs at once: each holds a Chromium page of
 * 300–500 MB, beside every workflow the worker also runs.
 */
const RENDERS_AT_ONCE = 2;

/** The renderer's queue: only a worker app polls it, since only its image carries Chromium. */
export const documentRenderWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: DOCUMENT_RENDER_QUEUE,
  activities: documentRenderActivities,
  maxConcurrentActivities: RENDERS_AT_ONCE,
};
