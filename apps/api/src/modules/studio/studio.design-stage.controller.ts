import { Controller, Inject, Req } from '@nestjs/common';
import { designStageContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { RouteBillingMap } from '../../common/auth/route-billing';
import { actOf } from '../../common/auth/session-context';
import { readerOf } from '../crm/crm.public';
import { StudioDesignStageService } from './studio.design-stage.service';

/**
 * What the drawings of a design are for. `member` at the door, as the signs: a person out of the design's reach meets a
 * 404 and one who may not say it a 403, both from the service. It changes nothing of the design, so a plan that is not
 * paid or a closed lead stops none: a won design is built after its lead is closed.
 */
@Controller()
export class StudioDesignStageController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDesignStageService) private readonly stages: StudioDesignStageService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(designStageContract)
  @RouteBillingMap(designStageContract, { say: 'ungated', siteChanges: 'ungated' })
  @RouteAccessMap(designStageContract, { read: 'member', say: 'member', siteChanges: 'member' })
  handler(@Req() req: Request) {
    return tsRestHandler(designStageContract, {
      read: async ({ params }) => ({
        status: 200 as const,
        body: await this.stages.read(readerOf(req), params.id),
      }),
      say: async ({ params, body }) => ({
        status: 200 as const,
        body: await this.stages.say(readerOf(req), params.id, body, actOf(req)),
      }),
      siteChanges: async ({ params, body }) => ({
        status: 200 as const,
        body: await this.stages.siteChanges(readerOf(req), params.id, body, actOf(req)),
      }),
    });
  }
}
