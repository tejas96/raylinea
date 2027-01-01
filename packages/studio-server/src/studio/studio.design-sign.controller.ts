import { Controller, Inject, Req } from '@nestjs/common';
import { designSignContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { actorNameOf, readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioDesignSignService } from './studio.design-sign.service';

/**
 * The two signs of a design. `member` at the door: whether the design is in reach is read first, so a person out
 * of its reach meets a 404 and one who may not sign a 403, both from the service. A sign changes nothing of the
 * design, so a plan that is not paid or a closed deal stops none: a won design is signed before it is built.
 */
@Controller()
export class StudioDesignSignController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(StudioDesignSignService) private readonly signs: StudioDesignSignService) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(designSignContract)
  @RouteBillingMap(designSignContract, { sign: 'ungated', ask: 'ungated' })
  @RouteAccessMap(designSignContract, {
    signs: 'member',
    sign: 'member',
    ask: 'member',
    versionDrawing: 'member',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(designSignContract, {
      signs: async ({ params }) => ({
        status: 200 as const,
        body: await this.signs.read(readerOf(req), params.id),
      }),
      sign: async ({ params, body }) => ({
        status: 201 as const,
        body: await this.signs.sign(readerOf(req), actorNameOf(req), params.id, body, actOf(req)),
      }),
      ask: async ({ params, body }) => ({
        status: 201 as const,
        body: await this.signs.ask(readerOf(req), actorNameOf(req), params.id, body, actOf(req)),
      }),
      versionDrawing: async ({ params }) => {
        // As the drawing of today: nothing of a design is kept on the device.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const body = await this.signs.versionDrawing(readerOf(req), params.id, params.number);
        return { status: 200 as const, body };
      },
    });
  }
}
