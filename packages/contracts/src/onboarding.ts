import {
  ONBOARDING_STEPS,
  PROMPT_POINT_FACTS,
  PROMPT_POINT_STATES,
  STEP_STATES,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from './error';

const c = initContract();

/**
 * The setup corridor: where a returning owner resumes, and the
 * one prompt-point each skipped fact is owed. The vocabularies are domain's
 * (`tenancy/onboarding-steps.ts`), derived here.
 */

export const onboardingStepSchema = z.enum(ONBOARDING_STEPS);
export type OnboardingStep = z.infer<typeof onboardingStepSchema>;
export const stepStateSchema = z.enum(STEP_STATES);
export type StepState = z.infer<typeof stepStateSchema>;
export const promptPointFactSchema = z.enum(PROMPT_POINT_FACTS);
export type PromptPointFact = z.infer<typeof promptPointFactSchema>;
export const promptPointStateSchema = z.enum(PROMPT_POINT_STATES);
export type PromptPointState = z.infer<typeof promptPointStateSchema>;

/** Where setup stands: the step to resume at, each step's answer, each prompt-point's state. */
export const onboardingProgressSchema = z.object({
  resumeStep: onboardingStepSchema.nullable(),
  steps: z.record(onboardingStepSchema, stepStateSchema),
  promptPoints: z.record(promptPointFactSchema, promptPointStateSchema),
  /** The skipped facts still owed their one prompt-point. */
  pendingPromptPoints: z.array(promptPointFactSchema),
});
export type OnboardingProgress = z.infer<typeof onboardingProgressSchema>;

const conflict = errorEnvelope(baseError('CONFLICT'));
const guarded = { 401: unauthenticatedEnvelope } as const;

export const onboardingContract = c.router({
  progress: {
    method: 'GET',
    path: '/onboarding/progress',
    summary: 'Where setup stands: the step to resume at and every prompt-point’s state',
    responses: { 200: onboardingProgressSchema, ...guarded },
  },
  recordStep: {
    method: 'PUT',
    path: '/onboarding/progress/:step',
    pathParams: z.object({ step: onboardingStepSchema }),
    body: z.object({ state: stepStateSchema }),
    summary: 'A step answered — completed or skipped; answering again replaces the answer',
    responses: { 200: onboardingProgressSchema, ...guarded },
  },
  promptPoint: {
    method: 'PUT',
    path: '/onboarding/prompt-points/:fact',
    pathParams: z.object({ fact: promptPointFactSchema }),
    body: z.object({ state: promptPointStateSchema }),
    summary:
      'A prompt-point’s one life: fired once, then completed or declined — a second fire is refused',
    responses: {
      200: onboardingProgressSchema,
      ...guarded,
      /** Already fired, already answered, or answered before it fired. */
      409: conflict,
    },
  },
});
