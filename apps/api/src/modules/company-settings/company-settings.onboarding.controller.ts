import { Controller, Inject, Req } from '@nestjs/common';
import { onboardingContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { OnboardingService } from './company-settings.onboarding.service';

const MANAGE = { capability: 'onboarding.manage_tenant_settings' } as const;

@Controller()
export class OnboardingController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(OnboardingService) private readonly onboarding: OnboardingService) {}

  @TsRestHandler(onboardingContract)
  // The corridor is the owner's (`F2.M01`): the steps are theirs to answer, and a prompt-point
  // asks for a setting only they may give.
  @RouteBillingMap(onboardingContract, { recordStep: 'ungated', promptPoint: 'ungated' })
  @RouteAccessMap(onboardingContract, { progress: MANAGE, recordStep: MANAGE, promptPoint: MANAGE })
  handler(@Req() req: Request) {
    return tsRestHandler(onboardingContract, {
      progress: async () => ({
        status: 200,
        body: await this.onboarding.progress(tenantIdOf(req)),
      }),
      recordStep: async ({ params, body }) => ({
        status: 200,
        body: await this.onboarding.recordStep(
          tenantIdOf(req),
          params.step,
          body.state,
          Date.now(),
        ),
      }),
      promptPoint: async ({ params, body }) => ({
        status: 200,
        body: await this.onboarding.promptPoint(
          tenantIdOf(req),
          params.fact,
          body.state,
          Date.now(),
        ),
      }),
    });
  }
}
