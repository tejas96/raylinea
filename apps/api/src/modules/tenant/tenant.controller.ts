import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { tenantContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { responseOf, setTokenCookie } from '../../common/auth/cookies';
import { actOf, sessionIdOf, sessionOf, tenantIdOf } from '../../common/auth/session-context';
import { JoinRequestService } from './tenant.join-request.service';
import { TenantService } from './tenant.service';

@Controller()
export class TenantController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(TenantService) private readonly tenants: TenantService,
    @Inject(JoinRequestService) private readonly joins: JoinRequestService,
  ) {}

  @TsRestHandler(tenantContract)
  @RouteAccessMap(tenantContract, {
    create: 'session',
    me: 'member',
    members: { capability: 'onboarding.manage_team' },
    similar: 'session',
    joinRequest: 'session',
    assignRoles: { capability: 'onboarding.manage_team' },
    deactivateMember: { capability: 'onboarding.manage_team' },
  })
  handler(@Req() req: Request) {
    const res = responseOf(req);
    return tsRestHandler(tenantContract, {
      create: async ({ body, headers }) => {
        const created = await this.tenants.create(
          sessionOf(req),
          sessionIdOf(req),
          body,
          headers,
          Date.now(),
        );
        setTokenCookie(res, created.token.token, created.token.expiresAt);
        return { status: 201, body: created.projection };
      },
      me: async () => {
        const body = await this.tenants.me(tenantIdOf(req));
        if (body === null) throw new NotFoundException('This company no longer exists.');
        return { status: 200, body };
      },
      members: async ({ query }) => ({
        status: 200,
        body: await this.tenants.members(tenantIdOf(req), query),
      }),
      similar: async ({ query }) => ({
        status: 200,
        body: { items: await this.tenants.similar(query.companyName, query.city) },
      }),
      joinRequest: async ({ body }) => ({
        status: 200,
        body: await this.joins.request(sessionOf(req), body, new Date()),
      }),
      assignRoles: async ({ params, body }) => ({
        status: 200,
        body: await this.tenants.assignRoles(
          tenantIdOf(req),
          params.membershipId,
          body,
          actOf(req),
        ),
      }),
      deactivateMember: async ({ params }) => ({
        status: 200,
        body: await this.tenants.deactivateMember(tenantIdOf(req), params.membershipId, actOf(req)),
      }),
    });
  }
}
