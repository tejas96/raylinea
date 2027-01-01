import { Controller, Inject, Req } from '@nestjs/common';
import { leadMessagesContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { CrmMessagesService } from './crm.messages.service';

/**
 * Compose message: the add-and-edit grant's. Composing writes a timeline entry, so
 * it is a record edit in the billing matrix.
 */
@Controller()
export class CrmMessagesController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(CrmMessagesService) private readonly messages: CrmMessagesService) {}

  @TsRestHandler(leadMessagesContract)
  @RouteBillingMap(leadMessagesContract, { compose: 'create_edit_records' })
  @RouteAccessMap(leadMessagesContract, { compose: { capability: 'crm.add_edit_leads' } })
  handler(@Req() req: Request) {
    return tsRestHandler(leadMessagesContract, {
      compose: async ({ params, body, headers }) => ({
        status: 201,
        body: await this.messages.compose(readerOf(req), params.id, body, headers, actOf(req)),
      }),
    });
  }
}
