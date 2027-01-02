/** The one next step of a deal, and the line it stands on: pure rules over the facts of all parts. */
export type { DealFacts, DueMoment, LeadFacts, LookedAt } from './facts';
export { nextStepOf } from './next-step';
export {
  daysBetween,
  NEXT_STEPS,
  type NextStep,
  type NextStepName,
  STEP_URGENCIES,
  type StepUrgency,
  urgencyOf,
} from './step';
