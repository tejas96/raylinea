import {
  type creditNoteDocumentWorkflow,
  type handoverPackWorkflow,
  invoiceDocumentWorkflow,
  type paymentReceiptWorkflow,
} from '@raylinea/contracts/workflows';
import type { TemporalWorkerRegistration } from '@raylinea/jobs';
import * as bundledWorkflows from '../../worker.workflows';
import * as documentsWorkflows from './documents.workflows';

/** The name check — `platform.public.ts` says why a rename must fail to compile. */
type DocumentWorkflowName =
  | typeof invoiceDocumentWorkflow.name
  | typeof creditNoteDocumentWorkflow.name
  | typeof handoverPackWorkflow.name
  | typeof paymentReceiptWorkflow.name;
documentsWorkflows satisfies Record<DocumentWorkflowName, unknown>;
// And the bundle's one entry re-exports it: an area left out there starts, then fails every task.
bundledWorkflows satisfies Record<DocumentWorkflowName, unknown>;

/** The invoice and credit note PDFs' sequences alone: their page and attach steps run in the api. */
export const invoiceDocumentWorkerRegistration: TemporalWorkerRegistration = {
  taskQueue: invoiceDocumentWorkflow.taskQueue,
};

/*
 * A project's handover pack and a payment's receipt have no registration here: their queue is the
 * proposal PDF's, which `@raylinea/jobs` registers, and a second one would be a second worker polling it.
 */
