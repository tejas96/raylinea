import { Controller, Inject, Req } from '@nestjs/common';
import { billingUsageContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { BillingUsageService } from './billing-usage.service';

@Controller()
export class BillingUsageController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(BillingUsageService) private readonly usage: BillingUsageService) {}

  @TsRestHandler(billingUsageContract)
  // Which meter is at its cap is everyone's; the figures and the events are the Owner's.
  // Every route is a read, so no billing state refuses one.
  @RouteAccessMap(billingUsageContract, {
    usage: { capability: 'billing.view_usage_and_invoices' },
    signals: 'member',
    events: { capability: 'billing.view_usage_and_invoices' },
  })
  handler(@Req() req: Request) {
    return tsRestHandler(billingUsageContract, {
      usage: async () => ({
        status: 200,
        body: await this.usage.usageOf(tenantIdOf(req), Date.now()),
      }),
      signals: async () => ({
        status: 200,
        body: await this.usage.signalsOf(tenantIdOf(req), Date.now()),
      }),
      events: async ({ query }) => ({
        status: 200,
        body: await this.usage.eventsOf(tenantIdOf(req), query, Date.now()),
      }),
    });
  }
}
