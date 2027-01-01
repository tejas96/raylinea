import type { StepperStep } from './Stepper.types';

export type StepStand = 'done' | 'now' | 'later';

/** How each step stands, from where the work is. */
export function standsOf<Key extends string>(
  steps: readonly StepperStep<Key>[],
  at: Key | null,
): readonly StepStand[] {
  const here = at === null ? steps.length : steps.findIndex((step) => step.key === at);
  return steps.map((_, index) => (index < here ? 'done' : index === here ? 'now' : 'later'));
}

/** The least room a step's words take beside the next one's, in px. */
const STEP_ROOM = 112;

/** Whether the wire runs down the page: there is no room for every step's words on one line. */
export const runsDown = (width: number, count: number): boolean => width < count * STEP_ROOM;
