import { Controller, Inject, Req } from '@nestjs/common';
import { auditContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../auth/access';
import { tenantIdOf } from '../auth/session-context';
import { AuditService } from './audit.service';

@Controller()
export class AuditController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(AuditService) private readonly audit: AuditService) {}

  @TsRestHandler(auditContract)
  // The log is for "a tenant administrator", and in Raylinea's matrix exactly one preset holds this
  // row. The separate studio gives the row to more people, and its own guard keeps the log narrower.
  @RouteAccessMap(auditContract, {
    entries: { capability: 'onboarding.manage_tenant_settings' },
  })
  handler(@Req() req: Request) {
    return tsRestHandler(auditContract, {
      entries: async ({ query }) => ({
        status: 200,
        body: await this.audit.list(tenantIdOf(req), query),
      }),
    });
  }
}
