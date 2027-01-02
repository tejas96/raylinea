import { z } from 'zod';
import { defineWorkflow, type WorkflowInput, type WorkflowResult } from './registry';

/** What is done with a sheet, each asked for by a person, except the first check after reading. */
export const LEAD_IMPORT_STEPS = ['read', 'check', 'save', 'undo'] as const;
export type LeadImportStep = (typeof LEAD_IMPORT_STEPS)[number];

/** One step of an import, in rounds: each round is a transaction, and a run that dies goes on where it was. */
export const leadImportWorkflow = defineWorkflow({
  name: 'leadImport',
  taskQueue: 'raylinea-imports',
  input: z.object({
    tenantId: z.string().uuid(),
    eventId: z.string().uuid(),
    importId: z.string().uuid(),
    step: z.enum(LEAD_IMPORT_STEPS),
  }),
  result: z.object({ rounds: z.number().int() }),
  signals: {},
  queries: {},
  workflowId: (input) => `lead-import-${input.eventId}`,
});

/** They run in the api, beside the leads. */
export interface LeadImportActivities {
  runLeadImportRound(
    step: WorkflowInput<typeof leadImportWorkflow>,
  ): Promise<{ readonly isDone: boolean }>;
  /** After the last try, so that nobody waits for it in vain. */
  failLeadImport(step: WorkflowInput<typeof leadImportWorkflow>): Promise<void>;
}
export type LeadImportResult = WorkflowResult<typeof leadImportWorkflow>;
