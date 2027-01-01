import { z } from 'zod';
import { defineWorkflow } from './registry';

/** How often the clock comes round. Each has one schedule in the cluster. */
export const CLOCK_EVERY = ['minute', 'hour', 'day'] as const;
export type ClockEvery = (typeof CLOCK_EVERY)[number];

/**
 * One round of the clock: for every job of its pace, the companies that have something due, a few at a
 * time. A company that fails is logged and comes up again in the next round. The steps run in the api.
 */
export const clockWorkflow = defineWorkflow({
  name: 'clock',
  taskQueue: 'raylinea-clock',
  input: z.object({ every: z.enum(CLOCK_EVERY) }),
  result: z.object({ jobs: z.number().int() }),
  signals: {},
  queries: {},
  workflowId: (input) => `clock-${input.every}`,
});

export const clockScheduleId = (every: ClockEvery) => `clock-${every}`;

export interface ClockStep {
  readonly job: string;
  /** `null` for a job that is about the whole product and not about a company. */
  readonly tenantIds: readonly string[] | null;
}

export interface ClockActivities {
  /** What is due now, in portions of a size that one step finishes. */
  clockStepsDue(round: { readonly every: ClockEvery }): Promise<ClockStep[]>;
  runClockStep(step: ClockStep): Promise<void>;
}
