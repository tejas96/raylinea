import type { DealFacts, LookedAt } from './facts';
import {
  addressStep,
  closedStep,
  dueTalkStep,
  firstTalkStep,
  nextTalkStep,
  ownerStep,
  silentStep,
  tryAgainStep,
  useStep,
  visitNowStep,
  visitStep,
} from './lead-steps';
import { type NextStep, type StepRule, stepOf } from './step';

/**
 * In this order, and the first one that answers is the next step. A later part puts its rules between
 * these: the quote after the visit, the offer after the quote.
 */
const RULES: readonly StepRule[] = [
  closedStep,
  ownerStep,
  silentStep,
  dueTalkStep,
  visitNowStep,
  firstTalkStep,
  tryAgainStep,
  useStep,
  addressStep,
  visitStep,
  nextTalkStep,
];

/** The one thing to do next, for the customer's page, the card on the board and the first page alike. */
export function nextStepOf(facts: DealFacts, at: LookedAt): NextStep {
  for (const rule of RULES) {
    const step = rule(facts, at);
    if (step !== null) return step;
  }
  return stepOf('date', 'now');
}
