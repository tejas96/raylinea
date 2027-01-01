import { Controller, Inject, Req } from '@nestjs/common';
import { tenantContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf, setTokenCookie } from '@raylinea/server/auth/cookies';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import {
  actOf,
  productSessionOf,
  sessionIdOf,
  sessionOf,
  tenantIdOf,
} from '@raylinea/server/auth/session-context';
import { CompanyService } from '@raylinea/server/company';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { JoinRequestService } from './tenant.join-request.service';
import { TenantService } from './tenant.service';

@Controller()
export class TenantController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TenantService) private readonly tenants: TenantService,
    @Inject(CompanyService) private readonly company: CompanyService,
    @Inject(JoinRequestService) private readonly joins: JoinRequestService,
  ) {}

  @TsRestHandler(tenantContract)
  @RouteBillingMap(tenantContract, {
    create: 'ungated',
    updateMyMembership: 'ungated',
    assignRoles: 'ungated',
    deactivateMember: 'ungated',
    joinRequest: 'ungated',
  })
  @RouteAccessMap(tenantContract, {
    create: 'session',
    me: 'member',
    myMembership: 'member',
    updateMyMembership: 'member',
    owners: 'member',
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
          productSessionOf(req),
          sessionIdOf(req),
          body,
          headers,
          Date.now(),
        );
        setTokenCookie(res, created.token.token, created.token.expiresAt);
        return { status: 201, body: created.projection };
      },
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
        body: await this.joins.request(productSessionOf(req), body, new Date()),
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
