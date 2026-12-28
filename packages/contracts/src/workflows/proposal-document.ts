import { z } from 'zod';
import type { PrintedDocument, RecordToPrint } from './invoice-document';
import { defineWorkflow, type WorkflowResult } from './registry';

/**
 * A proposal version's PDF: made the first time someone asks for it —
 * the rep after Generate, the customer on the link — then kept on the version and handed out again.
 * The code on the paper opens one link, so each link has a copy of its own. The run's id is the
 * version's and that link's token's: however often a copy is asked for, it gets one run and one PDF.
 *
 * Three steps, as a receipt's, with two differences. The page is not HTML the api writes but the
 * web's own print page, drawn from the same parts as the preview and the customer's link, so the
 * PDF cannot differ from them. And the PDF never rides the workflow: the api answers the
 * page's address, the origins it may load from and a signed store address; the worker prints the
 * page and PUTs the bytes there; the api checks the store holds what was printed and keeps it
 * against the version. Ids and small facts only (`infra/temporal/README.md` §4).
 *
 * A render is tried twice, then the run FAILS and the operator is told; the customer's
 * page still reads every figure. A failed run's id may start again, so the next ask prints anew.
 */
export const proposalDocumentWorkflow = defineWorkflow({
  name: 'proposalDocument',
  taskQueue: 'raylinea-projects',
  input: z.object({
    tenantId: z.string().uuid(),
    versionId: z.string().uuid(),
    /** The token of the link that the paper's code opens; a copy without a code has none. */
    tokenId: z.string().uuid().optional(),
  }),
  /** The kept PDF; null when the version is gone. */
  result: z.object({ fileId: z.string().uuid().nullable() }),
  signals: {},
  queries: {},
  workflowId: ({ versionId, tokenId }) =>
    ['proposal-document', versionId, ...(tokenId === undefined ? [] : [tokenId])].join('-'),
  startsAgainAfterFailure: true,
});

/** Whose version, by id, and the token of the link that this copy's code opens. */
export interface ProposalDocumentStepInput {
  readonly tenantId: string;
  readonly versionId: string;
  readonly tokenId?: string;
}

export type ProposalDocumentStepResult = WorkflowResult<typeof proposalDocumentWorkflow>;

/**
 * The api's two steps, as both processes see them: the workflow (worker) calls them by NAME and
 * the api registers them by name, so a renamed step is a compile error on both sides.
 */
export interface ProposalDocumentActivities {
  proposalDocumentPage(input: ProposalDocumentStepInput): Promise<RecordToPrint>;
  /** Fails for good when the store does not hold what was printed, so the run ends as failed. */
  keepProposalDocument(
    input: ProposalDocumentStepInput & PrintedDocument,
  ): Promise<ProposalDocumentStepResult>;
  /** Tells the operator the PDF could not be made; once while the last notice is unread. */
  proposalDocumentFailed(input: ProposalDocumentStepInput): Promise<void>;
}
