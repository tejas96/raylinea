import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { OnboardingProgress } from '@raylinea/contracts';
import {
  type OnboardingStep,
  type PromptPointFact,
  type PromptPointState,
  pendingPromptPoints,
  promptPointTransition,
  recordStep,
  resumeStep,
  type StepState,
} from '@raylinea/domain';
import { SettingsService } from '@raylinea/studio-server/settings';
import { OnboardingRepository, type ProgressRow } from './company-settings.onboarding.repository';

const FRESH: ProgressRow = { resumeStep: resumeStep({}), stepStates: {}, promptPointStates: {} };

/**
 * The setup corridor: where a returning owner resumes, and the one life of
 * each prompt-point. The transitions are domain's; this reads the row, applies them, and writes
 * the row back with its resume step kept in step.
 */
@Injectable()
export class OnboardingService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(OnboardingRepository) private readonly scoped: OnboardingRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  async progress(tenantId: string): Promise<OnboardingProgress> {
    return this.projection(tenantId, (await this.scoped.progress(tenantId)) ?? FRESH);
  }

  async recordStep(
    tenantId: string,
    step: OnboardingStep,
    state: StepState,
    now: number,
  ): Promise<OnboardingProgress> {
    const row = (await this.scoped.progress(tenantId)) ?? FRESH;
    const stepStates = recordStep(row.stepStates, step, state);
    const saved = await this.scoped.saveProgress(
      tenantId,
      { ...row, stepStates, resumeStep: resumeStep(stepStates) },
      now,
    );
    return this.projection(tenantId, saved);
  }

  async promptPoint(
    tenantId: string,
    fact: PromptPointFact,
    state: PromptPointState,
    now: number,
  ): Promise<OnboardingProgress> {
    const row = (await this.scoped.progress(tenantId)) ?? FRESH;
    const transition = promptPointTransition(row.promptPointStates, fact, state);
    if (transition.outcome !== 'done') {
      throw new ConflictException(REFUSALS[transition.outcome]);
    }
    const saved = await this.scoped.saveProgress(
      tenantId,
      { ...row, promptPointStates: transition.states },
      now,
    );
    return this.projection(tenantId, saved);
  }

  /** The row as the wire carries it, with the prompt-points still owed judged from the settings themselves. */
  private async projection(tenantId: string, row: ProgressRow): Promise<OnboardingProgress> {
    return {
      resumeStep: row.resumeStep,
      steps: { ...row.stepStates },
      promptPoints: { ...row.promptPointStates },
      pendingPromptPoints: [
        ...pendingPromptPoints(row.promptPointStates, await this.settings.absentFacts(tenantId)),
      ],
    };
  }
}

const REFUSALS = {
  'already-fired': 'This prompt has already been shown once.',
  'already-answered': 'This prompt was already answered.',
  'not-fired': 'This prompt has not been shown yet.',
} as const;
