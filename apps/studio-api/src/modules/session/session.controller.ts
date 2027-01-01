import { Controller, Req } from '@nestjs/common';
import { studioSessionContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { studioSessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';

@Controller()
export class StudioSessionController {
  @TsRestHandler(studioSessionContract)
  @RouteAccessMap(studioSessionContract, { session: 'member' })
  handler(@Req() req: Request) {
    return tsRestHandler(studioSessionContract, {
      session: async () => ({ status: 200, body: studioSessionOf(req) }),
    });
  }
}
