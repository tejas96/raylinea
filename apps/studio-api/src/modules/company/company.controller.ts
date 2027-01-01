import { Controller, Inject, Req } from '@nestjs/common';
import { studioCompanyContract, studioUserContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { sessionOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { CompanyService } from '@raylinea/server/company';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';

/** The company and the person, as Raylinea's own routes of the same names answer them. */
@Controller()
export class StudioCompanyController {
  constructor(@Inject(CompanyService) private readonly company: CompanyService) {}

  @TsRestHandler(studioCompanyContract)
  @RouteAccessMap(studioCompanyContract, {
    me: 'member',
    myMembership: 'member',
    updateMyMembership: 'member',
    owners: 'member',
  })
  ofCompany(@Req() req: Request) {
    return tsRestHandler(studioCompanyContract, {
      me: async () => ({ status: 200, body: await this.company.me(tenantIdOf(req)) }),
      myMembership: async () => ({
        status: 200,
        body: await this.company.myMembership(tenantIdOf(req), sessionOf(req).actor.userId),
      }),
      updateMyMembership: async ({ body }) => ({
        status: 200,
        body: await this.company.updateMyMembership(
          tenantIdOf(req),
          sessionOf(req).actor.userId,
          body,
        ),
      }),
      owners: async () => ({ status: 200, body: await this.company.owners(tenantIdOf(req)) }),
    });
  }

  @TsRestHandler(studioUserContract)
  @RouteAccessMap(studioUserContract, { updateMe: 'member' })
  ofUser(@Req() req: Request) {
    return tsRestHandler(studioUserContract, {
      updateMe: async ({ body }) => ({
        status: 200,
        body: await this.company.updateProfile(sessionOf(req).actor.userId, body),
      }),
    });
  }
}
