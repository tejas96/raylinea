import { Controller, Inject, Req } from '@nestjs/common';
import { studioSessionContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { studioSessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { ProductOriginsAdminRepository } from './session.product-origins.admin.repository';

@Controller()
export class StudioSessionController {
  constructor(
    @Inject(ProductOriginsAdminRepository) private readonly products: ProductOriginsAdminRepository,
  ) {}

  @TsRestHandler(studioSessionContract)
  @RouteAccessMap(studioSessionContract, { frameOrigins: 'public', session: 'member' })
  handler(@Req() req: Request) {
    return tsRestHandler(studioSessionContract, {
      frameOrigins: async () => ({ status: 200, body: { origins: await this.products.all() } }),
      session: async () => ({ status: 200, body: studioSessionOf(req) }),
    });
  }
}
