import { Controller, Inject, Req } from '@nestjs/common';
import { myDayContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { readerOf } from '@raylinea/server/auth/reader';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { CrmMyDayService } from './crm.my-day.service';

/**
 * My Day: every member reads their own tasks through their lead scope — a preset
 * that reaches no lead reads an empty day — and no read is billing-gated.
 */
@Controller()
export class CrmMyDayController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(CrmMyDayService) private readonly myDay: CrmMyDayService) {}

  @TsRestHandler(myDayContract)
  @RouteAccessMap(myDayContract, { read: 'member' })
  handler(@Req() req: Request) {
    return tsRestHandler(myDayContract, {
      read: async () => ({ status: 200, body: await this.myDay.read(readerOf(req), Date.now()) }),
    });
  }
}
