import { z } from 'zod';
import type { PrintedDocument, RecordToPrint } from './invoice-document';
import { defineWorkflow, type WorkflowResult } from './registry';

/**
 * The PDF of a paper of a design, made the first time a person asks for it and then kept. The way of
 * a proposal's (`proposal-document.ts`): the api answers the web's own print page, the worker prints it
 * and puts the bytes in the store, the api keeps them against the paper. A set of papers has no page: the
 * api's first step joins the PDFs of its papers and answers the kept file. Its id is the PAPER's, so one
 * paper gets one run and one PDF; ids alone ride here, and nothing of what the paper says.
 *
 * A render is tried twice, then the run fails and nobody is told: the person who asked is still
 * looking, and their next ask starts it again.
 */
export const designPaperWorkflow = defineWorkflow({
  name: 'designPaper',
  taskQueue: 'raylinea-studio',
  input: z.object({ tenantId: z.string().uuid(), paperId: z.string().uuid() }),
  /** The kept PDF; null when the paper is gone. */
  result: z.object({ fileId: z.string().uuid().nullable() }),
  signals: {},
  queries: {},
  workflowId: (input) => `design-paper-${input.paperId}`,
  startsAgainAfterFailure: true,
});

/** Whose paper, by id. */
export interface DesignPaperStepInput {
  readonly tenantId: string;
  readonly paperId: string;
}

export type DesignPaperStepResult = WorkflowResult<typeof designPaperWorkflow>;

/** The api's two steps, called by name from the worker's workflow: a renamed one fails to compile on both sides. */
export interface DesignPaperActivities {
  designPaperPage(input: DesignPaperStepInput): Promise<RecordToPrint>;
  /** Fails for good when the store does not hold what was printed, so the run ends as failed. */
  keepDesignPaper(input: DesignPaperStepInput & PrintedDocument): Promise<DesignPaperStepResult>;
}
