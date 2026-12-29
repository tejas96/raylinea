import { Controller, Inject, Req } from '@nestjs/common';
import { designProposalContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { RouteBillingMap } from '../../common/auth/route-billing';
import { actOf } from '../../common/auth/session-context';
import { readerOf } from '../crm/crm.public';
import { StudioDesignProposalService } from './studio.design-proposal.service';

/**
 * The proposal of a design. `member` at the door: whether the design is in reach is read first, so a person out
 * of its reach meets a 404 and one who may not make proposals a 403, both from the service.
 */
@Controller()
export class StudioDesignProposalController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDesignProposalService) private readonly proposals: StudioDesignProposalService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(designProposalContract)
  @RouteBillingMap(designProposalContract, { make: 'create_edit_records' })
  @RouteAccessMap(designProposalContract, { read: 'member', make: 'member' })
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
    });
  }
}
