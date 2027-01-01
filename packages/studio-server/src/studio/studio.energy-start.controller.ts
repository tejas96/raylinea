import { Controller, Inject, Req } from '@nestjs/common';
import { energyStartContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioEnergyStartService } from './studio.energy-start.service';

/** The losses of a year that every new design of a company starts with; a change pauses with the plan. */
@Controller()
export class StudioEnergyStartController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioEnergyStartService) private readonly starts: StudioEnergyStartService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(energyStartContract)
  @RouteBillingMap(energyStartContract, { save: 'studio_design_edit' })
  @RouteAccessMap(energyStartContract, {
    read: { capability: 'studio.create_edit_designs' },
    save: { capability: 'studio.create_edit_designs' },
  })
  handler(@Req() req: Request) {
    return tsRestHandler(energyStartContract, {
      read: async () => ({
        status: 200 as const,
        body: await this.starts.start(tenantIdOf(req)),
      }),
      save: async ({ body }) => {
        await this.starts.save(tenantIdOf(req), body, actOf(req));
        return { status: 204 as const, body: undefined };
      },
    });
  }
}
