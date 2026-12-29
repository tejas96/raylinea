import { z } from 'zod';
import type { PrintedDocument, RecordToPrint } from './invoice-document';
import { defineWorkflow, type WorkflowResult } from './registry';

/**
 * The picture of one sheet of a design's drawings, made the first time a person asks for it and then kept: the way of
 * a paper's PDF (`design-paper.ts`), from the same print page. Its id is the paper's and the sheet's, so one sheet
 * gets one run and one picture.
 */
export const designSheetWorkflow = defineWorkflow({
  name: 'designSheet',
  taskQueue: 'raylinea-studio',
  input: z.object({
    tenantId: z.string().uuid(),
    paperId: z.string().uuid(),
    /** Its place in the set, from 1. */
    sheet: z.number().int().positive(),
  }),
  /** The kept picture; null when the paper is not there. A sheet that the paper has not fails the run. */
  result: z.object({ fileId: z.string().uuid().nullable() }),
  signals: {},
  queries: {},
  workflowId: (input) => `design-sheet-${input.paperId}-${input.sheet}`,
  startsAgainAfterFailure: true,
});

/** Which sheet of whose paper, by id. */
export interface DesignSheetStepInput {
  readonly tenantId: string;
  readonly paperId: string;
  readonly sheet: number;
}

export type DesignSheetStepResult = WorkflowResult<typeof designSheetWorkflow>;

/** The api's two steps, as a paper's PDF has them. */
export interface DesignSheetActivities {
  designSheetPage(input: DesignSheetStepInput): Promise<RecordToPrint>;
  keepDesignSheet(input: DesignSheetStepInput & PrintedDocument): Promise<DesignSheetStepResult>;
}
