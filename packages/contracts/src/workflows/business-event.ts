import { z } from 'zod';
import { defineWorkflow, type WorkflowInput } from './registry';

/**
 * What follows from one written event: every listener of its type runs as its own step, so one that
 * fails is tried again without the others. The steps run in the api, beside the modules that own them.
 */
export const businessEventWorkflow = defineWorkflow({
  name: 'businessEvent',
  taskQueue: 'raylinea-events',
  input: z.object({ tenantId: z.string().uuid(), eventId: z.string().uuid() }),
  result: z.object({ listeners: z.number().int() }),
  signals: {},
  queries: {},
  workflowId: (input) => `business-event-${input.eventId}`,
});

export interface ListenerStep {
  readonly name: string;
  /** How long one run may take before it is tried again. */
  readonly minutes: number;
}

export interface BusinessEventActivities {
  listenersOf(event: WorkflowInput<typeof businessEventWorkflow>): Promise<ListenerStep[]>;
  runListener(
    event: WorkflowInput<typeof businessEventWorkflow> & { readonly listener: string },
  ): Promise<void>;
}
