import { Controller, Inject, Req } from '@nestjs/common';
import { settingsInForceContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { readerOf } from './internal/reader';
import { SettingsService } from './settings.service';

/** The settings in force, for every member: a paper that is drawn on the screen reads the company here. */
@Controller()
export class SettingsInForceController {
  constructor(@Inject(SettingsService) private readonly settings: SettingsService) {}

  @TsRestHandler(settingsInForceContract)
  @RouteAccessMap(settingsInForceContract, { effective: 'member' })
  handler(@Req() req: Request) {
    return tsRestHandler(settingsInForceContract, {
      effective: async () => ({
        status: 200,
        body: await this.settings.effective(tenantIdOf(req), readerOf(req)),
      }),
    });
  }
}
