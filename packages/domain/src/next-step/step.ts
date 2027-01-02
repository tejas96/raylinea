import type { DealFacts, DueMoment, LookedAt } from './facts';

/**
 * The one thing to do next for a customer. Its sentence is the word `next.<name>`, its reason
 * `next.<name>.why`, and the web app names its one button (`stepActs`). A later part adds its names here
 * and its rules to `RULES` in `next-step.ts`, at the place where they belong.
 */
export const NEXT_STEPS = [
  'owner',
  'silent',
  'followUp',
  'visitNow',
  'firstTalk',
  'tryAgain',
  'use',
  'address',
  'planVisit',
  'visitAhead',
  'wait',
  'date',
  'won',
  'lost',
] as const;
export type NextStepName = (typeof NEXT_STEPS)[number];

/** `later`: nothing to do until then. `done`: nothing at all. */
export const STEP_URGENCIES = ['late', 'now', 'later', 'done'] as const;
export type StepUrgency = (typeof STEP_URGENCIES)[number];

export interface NextStep {
  readonly step: NextStepName;
  readonly urgency: StepUrgency;
  /** The day and the time it is for, where it has one. */
  readonly dueOn: string | null;
  readonly dueTime: string | null;
  /** The days that the reason counts: since the last word, since the enquiry, since it was due. */
  readonly days: number | null;
  /** How often somebody tried. */
  readonly times: number | null;
}

/** Answers for the facts that are its own, or says nothing. */
export type StepRule = (facts: DealFacts, at: LookedAt) => NextStep | null;

const DAY_MS = 86_400_000;
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

const NOTHING = { dueOn: null, dueTime: null, days: null, times: null } as const;
export const stepOf = (
  step: NextStepName,
  urgency: StepUrgency,
  more: Partial<Omit<NextStep, 'step' | 'urgency'>> = {},
): NextStep => ({ step, urgency, ...NOTHING, ...more });

/** How a day and a time stand to now. A day without a time is for the whole day. */
export function urgencyOf({ dueOn, dueTime }: DueMoment, { today, time }: LookedAt): StepUrgency {
  if (dueOn === null || dueOn > today) return 'later';
  if (dueOn < today) return 'late';
  return dueTime !== null && dueTime < time ? 'late' : 'now';
}
