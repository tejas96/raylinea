import { Controller, Inject, Req } from '@nestjs/common';
import { designProposalContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioDesignHouseService } from './studio.design-house.service';
import { StudioDesignProposalService } from './studio.design-proposal.service';

/**
 * The proposal of a design. `member` at the door: whether the design is in reach is read first, so a person out
 * of its reach meets a 404 and one who may not make proposals a 403, both from the service.
 */
@Controller()
export class StudioDesignProposalController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDesignProposalService) private readonly proposals: StudioDesignProposalService,
    @Inject(StudioDesignHouseService) private readonly houses: StudioDesignHouseService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(designProposalContract)
  @RouteBillingMap(designProposalContract, {
    make: 'create_edit_records',
    keepHouse: 'create_edit_records',
    keepSun: 'create_edit_records',
    keepHouse3d: 'create_edit_records',
  })
  @RouteAccessMap(designProposalContract, {
    read: 'member',
    make: 'member',
    keepHouse: 'member',
    keepSun: 'member',
    keepHouse3d: 'member',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(designProposalContract, {
      read: async ({ params }) => ({
        status: 200 as const,
        body: await this.proposals.read(readerOf(req), params.id),
      }),
      make: async ({ params, body }) => ({
        status: 200 as const,
        body: await this.proposals.make(readerOf(req), params.id, body, actOf(req)),
      }),
      keepHouse: async ({ params, body }) => {
        const on = { designId: params.id, versionId: params.versionId };
        return {
          status: 200 as const,
          body: await this.houses.keep(readerOf(req), on, body, actOf(req)),
        };
      },
      keepSun: async ({ params, body }) => {
        const on = { designId: params.id, versionId: params.versionId };
        return {
          status: 200 as const,
          body: await this.houses.keepSun(readerOf(req), on, body, actOf(req)),
        };
      },
      keepHouse3d: async ({ params, body }) => {
        const on = { designId: params.id, versionId: params.versionId };
        return {
          status: 200 as const,
          body: await this.houses.keep3d(readerOf(req), on, body, actOf(req)),
        };
      },
    });
  }
}
